<?php

declare(strict_types=1);

namespace Grichard\Portal\Controller;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Repository\LicenceRepository;
use Grichard\Portal\Repository\SupportAttachmentRepository;
use Grichard\Portal\Repository\SupportMessageRepository;
use Grichard\Portal\Repository\SupportTicketRepository;
use Grichard\Portal\Support\Attachments;
use Grichard\Portal\Support\SupportNotifier;
use Grichard\Portal\Support\TicketStatus;
use Grichard\Portal\Support\TicketText;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;

/** Support, côté administrateur : file des demandes, réponse, note interne, statut. Réservé par access_control (^/admin). */
#[Route('/admin/support')]
final class AdminSupportController extends AbstractController
{
    private const PAGE_SIZE = 50;

    public function __construct(
        private readonly EntityManagerInterface $entityManager,
        private readonly SupportTicketRepository $tickets,
        private readonly SupportMessageRepository $messages,
        private readonly LicenceRepository $licences,
        private readonly Attachments $attachments,
        private readonly SupportAttachmentRepository $files,
    ) {}

    #[Route('', name: 'app_admin_support', methods: ['GET'])]
    public function index(Request $request): Response
    {
        $status = TicketStatus::tryFrom($request->query->getString('statut'));
        $total = $this->tickets->countByStatus($status);
        $pages = max(1, (int) ceil($total / self::PAGE_SIZE));
        $page = min($pages, max(1, (int) $request->query->getString('page', '1')));
        $counts = [];
        foreach (TicketStatus::cases() as $case) {
            $counts[$case->value] = $this->tickets->countByStatus($case);
        }

        return $this->render('admin/support.html.twig', [
            'tickets' => $this->tickets->page($status, $page, self::PAGE_SIZE),
            'statuses' => TicketStatus::cases(),
            'status' => $status,
            'counts' => $counts,
            'total' => $total,
            'page' => $page,
            'pages' => $pages,
        ]);
    }

    #[Route('/{id}', name: 'app_admin_support_show', requirements: ['id' => '\d{1,9}'], methods: ['GET', 'POST'])]
    public function show(int $id, Request $request, SupportNotifier $notifier): Response
    {
        $ticket = $this->ticket($id);
        if (!$request->isMethod('POST')) {
            return $this->page($ticket);
        }
        if (Attachments::isTruncated($request)) {
            return $this->page($ticket, replyError: 'Envoi trop lourd : rien n\'est arrivé. Réduisez les pièces jointes et recommencez.');
        }
        $this->requireCsrf('admin_support_reply_' . $id, $request);
        $files = Attachments::from($request);
        $body = TicketText::clean($request->request->getString('body'));
        $visible = $this->messages->visibleToCustomer($ticket);
        $last = [] !== $visible ? (string) end($visible)->getId() : '';
        $error = TicketText::bodyError($body) ?? $this->attachments->error($files, null);
        if (null === $error && $last !== $request->request->getString('last')) {
            $error = 'Un message est arrivé pendant que vous écriviez. Relisez l\'échange, puis envoyez votre réponse : elle est restée ci-dessous.';
        }
        if (null !== $error) {
            return $this->page($ticket, reply: $body, replyError: $error, lostFiles: [] !== $files);
        }
        $ticket->supportReplied('resolve' === $request->request->getString('action'));
        $this->attachments->save(new SupportMessage($ticket, SupportMessage::SUPPORT, $body), $files);
        if ($notifier->supportReplied($ticket)) {
            $this->addFlash('success', 'Réponse envoyée, le client est prévenu par e-mail.');
        } else {
            $this->addFlash('error', 'La réponse est enregistrée, mais l\'e-mail qui prévient le client n\'est pas parti.');
        }

        return $this->redirectToRoute('app_admin_support_show', ['id' => $id]);
    }

    #[Route('/{id}/note', name: 'app_admin_support_note', requirements: ['id' => '\d{1,9}'], methods: ['POST'])]
    public function note(int $id, Request $request): Response
    {
        $ticket = $this->ticket($id);
        $this->requireCsrf('admin_support_note_' . $id, $request);
        $body = TicketText::clean($request->request->getString('body'));
        $error = TicketText::bodyError($body);
        if (null !== $error) {
            return $this->page($ticket, note: $body, noteError: $error);
        }
        $this->entityManager->persist(new SupportMessage($ticket, SupportMessage::NOTE, $body));
        $this->entityManager->flush();
        $this->addFlash('success', 'Note interne ajoutée.');

        return $this->redirectToRoute('app_admin_support_show', ['id' => $id]);
    }

    /** Changement de statut sans message : le client n'est pas prévenu. */
    #[Route('/{id}/statut', name: 'app_admin_support_status', requirements: ['id' => '\d{1,9}'], methods: ['POST'])]
    public function status(int $id, Request $request): Response
    {
        $ticket = $this->ticket($id);
        $this->requireCsrf('admin_support_status_' . $id, $request);
        $status = TicketStatus::tryFrom($request->request->getString('status')) ?? throw $this->createNotFoundException();
        $ticket->setStatus($status);
        $this->entityManager->flush();
        $this->addFlash('success', \sprintf('Statut : %s.', $status->adminLabel()));

        return $this->redirectToRoute('app_admin_support_show', ['id' => $id]);
    }

    private function page(SupportTicket $ticket, string $reply = '', ?string $replyError = null, string $note = '', ?string $noteError = null, bool $lostFiles = false): Response
    {
        $visible = $this->messages->visibleToCustomer($ticket);

        return $this->render('admin/support_ticket.html.twig', [
            'ticket' => $ticket,
            'messages' => $all = $this->messages->all($ticket),
            'attachments' => $this->files->byMessage($all),
            'last' => [] !== $visible ? end($visible)->getId() : '',
            'licences' => $this->licences->forUser($ticket->getUser()),
            'statuses' => TicketStatus::cases(),
            'reply' => $reply,
            'reply_error' => $replyError,
            'note' => $note,
            'note_error' => $noteError,
            'body_max' => TicketText::BODY_MAX,
            'files' => Attachments::limits(),
            'lost_files' => $lostFiles,
        ], new Response(status: null !== $replyError || null !== $noteError ? Response::HTTP_UNPROCESSABLE_ENTITY : Response::HTTP_OK));
    }

    private function ticket(int $id): SupportTicket
    {
        return $this->tickets->find($id) ?? throw $this->createNotFoundException();
    }

    private function requireCsrf(string $id, Request $request): void
    {
        if (!$this->isCsrfTokenValid($id, $request->request->getString('_token'))) {
            throw $this->createAccessDeniedException('Jeton de sécurité invalide.');
        }
    }
}
