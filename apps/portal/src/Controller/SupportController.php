<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Catalog\Catalog;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\LicenceRepository;
use Grichard\Portal\Repository\SupportMessageRepository;
use Grichard\Portal\Repository\SupportTicketRepository;
use Grichard\Portal\Support\SupportNotifier;
use Grichard\Portal\Support\TicketStatus;
use Grichard\Portal\Support\TicketText;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\RateLimiter\RateLimiterFactory;
use Symfony\Component\Routing\Attribute\Route;

/** Support, côté client : ouvrir une demande, suivre l'échange, répondre, clore. Chacun ne voit que ses demandes. */
#[Route('/support')]
final class SupportController extends AbstractController
{
    private const TOO_MANY = 'Trop de messages envoyés en peu de temps. Réessayez dans une heure : votre texte est resté ci-dessous.';

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly SupportTicketRepository $tickets,
        private readonly SupportNotifier $notifier,
        private readonly RateLimiterFactory $supportMessageLimiter,
    ) {}

    #[Route('', name: 'app_support', methods: ['GET'])]
    public function index(): Response
    {
        return $this->render('support/index.html.twig', ['tickets' => $this->tickets->forUser($this->user())]);
    }

    #[Route('/nouvelle', name: 'app_support_new', methods: ['GET', 'POST'])]
    public function new(Request $request, LicenceRepository $licences, Catalog $catalog): Response
    {
        $user = $this->user();
        $topics = $this->topics($user, $licences, $catalog);
        $subject = $body = $about = '';
        $errors = [];
        if ($request->isMethod('POST')) {
            $this->requireCsrf('support_new', $request);
            $subject = TicketText::cleanSubject($request->request->getString('subject'));
            $body = TicketText::clean($request->request->getString('body'));
            $about = $request->request->getString('about');
            $errors = array_filter([
                'subject' => TicketText::subjectError($subject),
                'about' => '' === $about || isset($topics[$about]) ? null : 'Choix inconnu.',
                'body' => TicketText::bodyError($body),
            ]);
            if ([] === $errors && !$this->allowed($user)) {
                $errors = ['form' => self::TOO_MANY];
            }
            if ([] === $errors) {
                $ticket = new SupportTicket($user, $subject, $topics[$about] ?? null);
                $this->entityManager->persist($ticket);
                $this->entityManager->persist(new SupportMessage($ticket, SupportMessage::CUSTOMER, $body));
                $this->entityManager->flush();
                $this->notifier->customerWrote($ticket, true);
                $this->addFlash('success', 'Votre demande est enregistrée. Vous recevrez un e-mail à chaque réponse.');

                return $this->redirectToRoute('app_support_show', ['id' => $ticket->getId()]);
            }
        }

        return $this->render('support/new.html.twig', [
            'topics' => $topics,
            'subject' => $subject,
            'about' => $about,
            'body' => $body,
            'errors' => $errors,
            'subject_max' => TicketText::SUBJECT_MAX,
            'body_max' => TicketText::BODY_MAX,
        ], new Response(status: [] !== $errors ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK));
    }

    #[Route('/{id}', name: 'app_support_show', requirements: ['id' => '\d{1,9}'], methods: ['GET', 'POST'])]
    public function show(int $id, Request $request, SupportMessageRepository $messages): Response
    {
        $ticket = $this->owned($id);
        $body = '';
        $error = null;
        if ($request->isMethod('POST')) {
            $this->requireCsrf('support_reply_' . $id, $request);
            $body = TicketText::clean($request->request->getString('body'));
            $error = TicketText::bodyError($body);
            if (null === $error && !$this->allowed($this->user())) {
                $error = self::TOO_MANY;
            }
            if (null === $error) {
                $ticket->customerReplied();
                $this->entityManager->persist(new SupportMessage($ticket, SupportMessage::CUSTOMER, $body));
                $this->entityManager->flush();
                $this->notifier->customerWrote($ticket, false);
                $this->addFlash('success', 'Votre réponse est envoyée.');

                return $this->redirectToRoute('app_support_show', ['id' => $id]);
            }
        }

        return $this->render('support/show.html.twig', [
            'ticket' => $ticket,
            'messages' => $messages->visibleToCustomer($ticket),
            'body' => $body,
            'error' => $error,
            'body_max' => TicketText::BODY_MAX,
        ], new Response(status: null !== $error ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK));
    }

    #[Route('/{id}/resoudre', name: 'app_support_resolve', requirements: ['id' => '\d{1,9}'], methods: ['POST'])]
    public function resolve(int $id, Request $request): Response
    {
        $ticket = $this->owned($id);
        $this->requireCsrf('support_resolve_' . $id, $request);
        $ticket->setStatus(TicketStatus::Resolved);
        $this->entityManager->flush();
        $this->addFlash('success', 'Demande marquée comme résolue. Un nouveau message la rouvrira.');

        return $this->redirectToRoute('app_support_show', ['id' => $id]);
    }

    /** @return array<string, string> choix proposés : les licences du client, puis les produits du catalogue */
    private function topics(User $user, LicenceRepository $licences, Catalog $catalog): array
    {
        $names = [];
        foreach ($catalog->all() as $product) {
            $names[$product->slug] = $product->name;
        }
        $topics = [];
        foreach ($licences->forUser($user) as $licence) {
            $topics['licence-' . $licence->getId()] = \sprintf('%s, licence %s', $names[$licence->getProduct()] ?? $licence->getProduct(), $licence->getKey());
        }
        foreach ($names as $slug => $name) {
            $topics['produit-' . $slug] = $name;
        }

        return $topics;
    }

    private function allowed(User $user): bool
    {
        return $this->supportMessageLimiter->create((string) $user->getId())->consume()->isAccepted();
    }

    private function owned(int $id): SupportTicket
    {
        $ticket = $this->tickets->find($id);
        if (null === $ticket || $ticket->getUser()->getId() !== $this->user()->getId()) {
            throw $this->createNotFoundException(); // la demande d'un autre client n'existe pas pour vous
        }

        return $ticket;
    }

    private function user(): User
    {
        $user = $this->getUser();
        \assert($user instanceof User);

        return $user;
    }

    private function requireCsrf(string $id, Request $request): void
    {
        if (!$this->isCsrfTokenValid($id, $request->request->getString('_token'))) {
            throw $this->createAccessDeniedException('Jeton de sécurité invalide.');
        }
    }
}
