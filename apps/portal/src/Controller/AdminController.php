<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Audit\AuditLog;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\SupportTicketRepository;
use Grichard\Portal\Repository\UserRepository;
use Grichard\Portal\Setup\MigrationRunner;
use Grichard\Portal\Setup\MySqlSwitch;
use Grichard\Portal\Setup\SwitchRefused;
use Grichard\Portal\Support\TicketStatus;
use Psr\Log\LoggerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\RedirectResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Réservé aux administrateurs (access_control de security.yaml). */
final class AdminController extends AbstractController
{
    #[Route('/admin', name: 'app_admin', methods: ['GET'])]
    public function index(UserRepository $users, SupportTicketRepository $tickets): Response
    {
        return $this->render('admin/index.html.twig', [
            'userCount' => $users->countAll(),
            'openTickets' => $tickets->countByStatus(TicketStatus::Open),
        ]);
    }

    #[Route('/admin/maintenance', name: 'app_admin_maintenance', methods: ['GET', 'POST'])]
    public function maintenance(
        Request $request,
        MigrationRunner $migrations,
        MySqlSwitch $mysql,
        AuditLog $audit,
    ): Response {
        if ($request->isMethod('POST')) {
            if (!$this->isCsrfTokenValid('maintenance', (string) $request->request->get('_token'))) {
                return new Response('Jeton de sécurité invalide.', Response::HTTP_FORBIDDEN);
            }
            $applied = $migrations->migrate();
            if ($applied > 0) {
                $admin = $this->getUser();
                $audit->record(AuditAction::Migrated, actor: $admin instanceof User ? $admin->getId() : null, detail: \sprintf('%d migration(s)', $applied));
            }
            $this->addFlash('success', 0 === $applied ? 'La base est déjà à jour.' : \sprintf('%d migration(s) appliquée(s).', $applied));

            return new RedirectResponse($this->generateUrl('app_admin_maintenance'));
        }

        return $this->render('admin/maintenance.html.twig', [
            'pending' => $migrations->pending(),
            'current' => $migrations->currentVersion(),
            'mysql_active' => $mysql->isActive(),
            'mysql_configured' => $mysql->isConfigured(),
            'mysql_problem' => $mysql->isConfigured() && !$mysql->isActive() ? $mysql->connectionProblem() : null,
        ]);
    }

    /** Copie des données vers MySQL, comparaison, puis bascule (Setup\MySqlSwitch). */
    #[Route('/admin/maintenance/mysql', name: 'app_admin_mysql', methods: ['POST'])]
    public function switchToMySql(
        Request $request,
        MySqlSwitch $mysql,
        #[Autowire(service: 'monolog.logger.portal')]
        LoggerInterface $logger,
    ): Response {
        if (!$this->isCsrfTokenValid('mysql', $request->request->getString('_token'))) {
            throw $this->createAccessDeniedException('Jeton de sécurité invalide.');
        }
        try {
            $copied = $mysql->run();
            $logger->info('bascule vers MySQL faite', $copied);
            $this->addFlash('success', \sprintf('L\'espace client utilise maintenant MySQL. Lignes copiées et comparées : %d.', array_sum($copied)));
        } catch (SwitchRefused $refused) {
            $this->addFlash('error', $refused->getMessage() . ' L\'espace client reste sur SQLite.');
        } catch (\Throwable $error) {
            $logger->error('bascule vers MySQL en échec', ['erreur' => $error->getMessage()]);
            $this->addFlash('error', 'La copie a échoué (détail dans le journal). L\'espace client reste sur SQLite.');
        }

        return $this->redirectToRoute('app_admin_maintenance');
    }
}
