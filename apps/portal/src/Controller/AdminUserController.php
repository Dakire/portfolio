<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Account\AccountMailer;
use Grichard\Portal\Account\TokenService;
use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Entity\UserToken;
use Grichard\Portal\Repository\UserRepository;
use Grichard\Portal\Repository\UserTokenRepository;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;

/**
 * Administration des utilisateurs : liste, création par invitation, désactivation, déverrouillage, rôle administrateur.
 * L'administrateur ne choisit ni ne voit jamais un mot de passe. Il ne peut ni se désactiver ni retirer son propre rôle : il reste
 * donc toujours un administrateur actif.
 */
#[Route('/admin/utilisateurs')]
final class AdminUserController extends AbstractController
{
    private const PAGE_SIZE = 50;

    public function __construct(
        private readonly UserRepository $users,
        private readonly EntityManagerInterface $entityManager,
        private readonly TokenService $tokens,
        private readonly UserTokenRepository $userTokens,
        private readonly AccountMailer $mailer,
        private readonly RateLimiterFactory $accountMailLimiter,
        private readonly AuditLog $audit,
        #[Autowire(service: 'monolog.logger.portal')]
        private readonly LoggerInterface $logger,
    ) {}

    #[Route('', name: 'app_admin_users', methods: ['GET', 'POST'])]
    public function index(Request $request, UserPasswordHasherInterface $hasher): Response
    {
        $error = null;
        $email = '';
        if ($request->isMethod('POST')) {
            $this->requireCsrf('admin_user_create', $request);
            $email = strtolower(trim($request->request->getString('email')));
            if (false === filter_var($email, \FILTER_VALIDATE_EMAIL) || \strlen($email) > 180) {
                $error = 'Adresse e-mail invalide.';
            } elseif (null !== $this->users->findByEmail($email)) {
                $error = 'Cette adresse a déjà un compte.';
            } else {
                $user = new User($email, '');
                $user->setPassword($hasher->hashPassword($user, bin2hex(random_bytes(32)))); // inconnu de tous, remplacé par l'invité
                $this->entityManager->persist($user);
                $this->entityManager->flush();
                $this->record(AuditAction::AccountCreated, $user);
                $this->invite($user);

                return $this->redirectToRoute('app_admin_users');
            }
        }
        $total = $this->users->countAll();
        $pages = max(1, (int) ceil($total / self::PAGE_SIZE));
        $page = min($pages, max(1, (int) $request->query->getString('page', '1')));

        return $this->render('admin/users.html.twig', [
            'users' => $this->users->page($page, self::PAGE_SIZE),
            'total' => $total,
            'page' => $page,
            'pages' => $pages,
            'email' => $email,
            'error' => $error,
        ], new Response(status: null !== $error ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK));
    }

    #[Route('/{id}/inviter', name: 'app_admin_user_invite', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function resendInvitation(int $id, Request $request): Response
    {
        $user = $this->target($id, 'admin_user_invite_', $request);
        if ($user->isVerified() || $user->isDisabled()) {
            $this->addFlash('error', 'Ce compte est déjà actif, ou désactivé : aucune invitation envoyée.');
        } else {
            $this->invite($user);
        }

        return $this->redirectToRoute('app_admin_users');
    }

    #[Route('/{id}/desactiver', name: 'app_admin_user_disable', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function disable(int $id, Request $request): Response
    {
        $user = $this->target($id, 'admin_user_disable_', $request);
        if ($user === $this->getUser()) {
            $this->addFlash('error', 'Vous ne pouvez pas désactiver votre propre compte.');

            return $this->redirectToRoute('app_admin_users');
        }
        $user->disable();
        $this->entityManager->flush();
        $this->userTokens->deleteAllFor($user); // aucun lien déjà envoyé ne doit rouvrir le compte
        $this->record(AuditAction::AccountDisabled, $user);
        $this->addFlash('success', \sprintf('Compte %s désactivé.', $user->getEmail()));

        return $this->redirectToRoute('app_admin_users');
    }

    #[Route('/{id}/reactiver', name: 'app_admin_user_enable', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function enable(int $id, Request $request): Response
    {
        $user = $this->target($id, 'admin_user_enable_', $request);
        $user->enable();
        $user->unlock();
        $this->entityManager->flush();
        $this->record(AuditAction::AccountEnabled, $user);
        $this->addFlash('success', \sprintf('Compte %s réactivé.', $user->getEmail()));

        return $this->redirectToRoute('app_admin_users');
    }

    /** Verrou posé après trop d'essais faux (Security\AccountLock) : le lever sans attendre l'heure. */
    #[Route('/{id}/deverrouiller', name: 'app_admin_user_unlock', requirements: ['id' => '\d+'], methods: ['POST'])]
    public function unlock(int $id, Request $request): Response
    {
        $user = $this->target($id, 'admin_user_unlock_', $request);
        $user->unlock();
        $this->entityManager->flush();
        $this->record(AuditAction::AccountUnlocked, $user);
        $this->addFlash('success', \sprintf('Compte %s déverrouillé.', $user->getEmail()));

        return $this->redirectToRoute('app_admin_users');
    }

    /**
     * Donner ou retirer le rôle administrateur : page de confirmation, et mot de passe de l'administrateur qui agit (une session
     * laissée ouverte ne suffit pas). La personne concernée est déconnectée : Symfony refuse une session dont les rôles ont changé.
     */
    #[Route('/{id}/role', name: 'app_admin_user_role', requirements: ['id' => '\d+'], methods: ['GET', 'POST'])]
    public function role(int $id, Request $request, UserPasswordHasherInterface $hasher): Response
    {
        $user = $this->users->find($id) ?? throw $this->createNotFoundException();
        $admin = $this->getUser();
        \assert($admin instanceof User);
        $refusal = match (true) {
            $user === $admin => 'Vous ne pouvez pas changer votre propre rôle.',
            !$user->isAdmin() && ($user->isDisabled() || !$user->isVerified()) => 'Seul un compte actif peut devenir administrateur.',
            default => null,
        };
        if (null !== $refusal) {
            $this->addFlash('error', $refusal);

            return $this->redirectToRoute('app_admin_users');
        }
        $grant = !$user->isAdmin();
        $error = null;
        if ($request->isMethod('POST')) {
            // Le sens de l'action est dans le jeton : une page restée ouverte ne peut pas faire l'inverse de ce qu'elle annonce
            $this->requireCsrf('admin_user_role_' . ($grant ? 'donner_' : 'retirer_') . $id, $request);
            if (!$hasher->isPasswordValid($admin, $request->request->getString('current_password'))) {
                $error = 'Votre mot de passe est incorrect.';
            } else {
                $user->setRoles($grant ? ['ROLE_ADMIN'] : []);
                $this->entityManager->flush();
                $this->record($grant ? AuditAction::AdminGranted : AuditAction::AdminRevoked, $user);
                $this->addFlash('success', \sprintf($grant ? '%s est maintenant administrateur.' : '%s n\'est plus administrateur.', $user->getEmail()));

                return $this->redirectToRoute('app_admin_users');
            }
        }

        return $this->render(
            'admin/role.html.twig',
            ['user' => $user, 'grant' => $grant, 'error' => $error],
            new Response(status: null !== $error ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK)
        );
    }

    private function invite(User $user): void
    {
        if (!$this->accountMailLimiter->create(hash('sha256', $user->getEmail()))->consume()->isAccepted()) {
            $this->addFlash('error', 'Trop d\'e-mails envoyés à cette adresse depuis une heure. Réessayez plus tard.');

            return;
        }
        $raw = $this->tokens->issue($user, UserToken::INVITE);
        try {
            $this->mailer->invitation($user, $this->generateUrl('app_invitation', ['token' => $raw], UrlGeneratorInterface::ABSOLUTE_URL));
        } catch (TransportExceptionInterface $exception) {
            $this->logger->error('invitation non envoyée', ['user' => $user->getId(), 'erreur' => $exception::class]);
            $this->addFlash('error', 'Le compte existe, mais l\'e-mail n\'est pas parti. Renvoyez l\'invitation depuis la liste.');

            return;
        }
        $this->addFlash('success', \sprintf('Invitation envoyée à %s (lien valable 7 jours).', $user->getEmail()));
    }

    private function target(int $id, string $csrfPrefix, Request $request): User
    {
        $this->requireCsrf($csrfPrefix . $id, $request);

        return $this->users->find($id) ?? throw $this->createNotFoundException();
    }

    private function requireCsrf(string $id, Request $request): void
    {
        if (!$this->isCsrfTokenValid($id, $request->request->getString('_token'))) {
            throw $this->createAccessDeniedException('Jeton de sécurité invalide.');
        }
    }

    private function record(AuditAction $action, User $user): void
    {
        $admin = $this->getUser();
        $this->audit->record($action, $user->getId(), $admin instanceof User ? $admin->getId() : null);
    }
}
