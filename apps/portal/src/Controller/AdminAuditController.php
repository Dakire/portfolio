<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Grichard\Portal\Audit\AuditAction;
use Grichard\Portal\Repository\AuditEventRepository;
use Grichard\Portal\Repository\UserRepository;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Journal d'audit, en lecture seule. Les adresses viennent des comptes au moment de l'affichage : le journal n'en contient pas. */
final class AdminAuditController extends AbstractController
{
    private const PAGE_SIZE = 50;

    #[Route('/admin/journal', name: 'app_admin_audit', methods: ['GET'])]
    public function index(Request $request, AuditEventRepository $events, UserRepository $users): Response
    {
        $action = AuditAction::tryFrom($request->query->getString('action'));
        $subject = (int) $request->query->getString('compte') ?: null;
        $total = $events->countMatching($action, $subject);
        $pages = max(1, (int) ceil($total / self::PAGE_SIZE));
        $page = min($pages, max(1, (int) $request->query->getString('page', '1')));
        $rows = $events->page($page, self::PAGE_SIZE, $action, $subject);

        $ids = [$subject];
        foreach ($rows as $row) {
            array_push($ids, $row->getSubjectId(), $row->getActorId());
        }

        return $this->render('admin/audit.html.twig', [
            'events' => $rows,
            'emails' => $users->emailsById(array_values(array_unique(array_filter($ids)))),
            'actions' => AuditAction::cases(),
            'action' => $action,
            'subject' => $subject,
            'total' => $total,
            'page' => $page,
            'pages' => $pages,
        ]);
    }
}
