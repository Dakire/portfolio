<?php

declare(strict_types=1);

namespace Grichard\Portal\Support;

use Doctrine\ORM\EntityManagerInterface;
use Grichard\Portal\Entity\SupportAttachment;
use Grichard\Portal\Entity\SupportMessage;
use Grichard\Portal\Entity\User;
use Grichard\Portal\Repository\SupportAttachmentRepository;
use Symfony\Component\DependencyInjection\Attribute\Autowire;
use Symfony\Component\HttpFoundation\File\UploadedFile;
use Symfony\Component\HttpFoundation\Request;

/**
 * Pièces jointes des demandes de support. Liste fermée de types, vérifiés sur le contenu ; stockage hors du web
 * (private/portal/attachments) sous un nom aléatoire et sans extension ; toujours servies en téléchargement (SupportController).
 */
final readonly class Attachments
{
    public const MAX_FILES = 3;
    public const MAX_BYTES = 5 * 1024 * 1024;
    /** Place totale par client : l'inscription est ouverte, un compte ne doit pas pouvoir remplir l'hébergement */
    public const QUOTA_BYTES = 50 * 1024 * 1024;
    /** Ni HTML, ni SVG, ni document à macros, ni archive : rien qui s'exécute ou cache autre chose */
    public const EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'txt', 'log', 'csv', 'json'];

    public function __construct(
        private EntityManagerInterface $entityManager,
        private SupportAttachmentRepository $attachments,
        #[Autowire('%env(PORTAL_VAR_DIR)%/attachments')]
        private string $directory,
    ) {}

    /** Limite réelle par fichier : la nôtre, ou celle de PHP si l'hébergeur est plus strict. */
    public static function maxBytes(): int
    {
        return (int) min(self::MAX_BYTES, UploadedFile::getMaxFilesize());
    }

    /** Envoi plus gros que post_max_size : PHP jette tout le formulaire, jeton compris. À tester avant le jeton CSRF. */
    public static function isTruncated(Request $request): bool
    {
        return 0 === $request->request->count() && 0 === $request->files->count() && (int) $request->server->get('CONTENT_LENGTH') > 0;
    }

    /** @return list<UploadedFile> */
    public static function from(Request $request): array
    {
        return array_values(array_filter($request->files->all('files'), static fn(mixed $f): bool => $f instanceof UploadedFile));
    }

    /**
     * @param list<UploadedFile> $files
     * @param User|null $customer client dont la place est comptée ; null : fichiers du support
     */
    public function error(array $files, ?User $customer): ?string
    {
        if (\count($files) > self::MAX_FILES) {
            return \sprintf('%d fichiers au plus par message.', self::MAX_FILES);
        }
        $total = 0;
        foreach ($files as $file) {
            $name = self::cleanName($file->getClientOriginalName());
            if (\in_array($file->getError(), [\UPLOAD_ERR_INI_SIZE, \UPLOAD_ERR_FORM_SIZE], true) || ($file->isValid() && $file->getSize() > self::maxBytes())) {
                return \sprintf('« %s » dépasse %d Mo.', $name, intdiv(self::maxBytes(), 1024 * 1024));
            }
            if (!$file->isValid()) {
                return \sprintf('« %s » n\'est pas arrivé en entier, réessayez.', $name);
            }
            if (!self::isAllowed($file)) {
                return \sprintf('« %s » n\'est pas accepté : images PNG, JPEG ou WebP, PDF, et textes TXT, LOG, CSV ou JSON seulement.', $name);
            }
            $total += (int) $file->getSize();
        }
        if ($total > 0 && null !== $customer && $this->attachments->bytesSentBy($customer) + $total > self::QUOTA_BYTES) {
            return \sprintf('Vos pièces jointes dépassent %d Mo au total. Envoyez votre message sans fichier.', intdiv(self::QUOTA_BYTES, 1024 * 1024));
        }

        return null;
    }

    /**
     * Enregistre le message et ses fichiers ensemble : si la base refuse, aucun fichier ne reste.
     *
     * @param list<UploadedFile> $files déjà contrôlés par error()
     */
    public function save(SupportMessage $message, array $files): void
    {
        $keys = [];
        try {
            $this->entityManager->persist($message);
            foreach ($files as $file) {
                $size = (int) $file->getSize();
                $keys[] = $key = bin2hex(random_bytes(16));
                $file->move($this->directory, $key);
                chmod($this->directory . '/' . $key, 0o600);
                $this->entityManager->persist(new SupportAttachment($message, self::cleanName($file->getClientOriginalName()), $key, $size));
            }
            $this->entityManager->flush();
        } catch (\Throwable $error) {
            $this->remove($keys);

            throw $error;
        }
    }

    /** @return array{count: int, megabytes: int, accept: string} pour le champ de formulaire */
    public static function limits(): array
    {
        return [
            'count' => self::MAX_FILES,
            'megabytes' => intdiv(self::maxBytes(), 1024 * 1024),
            'accept' => '.' . implode(',.', self::EXTENSIONS),
        ];
    }

    /** @return string|null chemin du fichier ; null s'il n'est plus là */
    public function path(SupportAttachment $attachment): ?string
    {
        $path = $this->directory . '/' . $attachment->getStorageKey();

        return is_file($path) ? $path : null;
    }

    /** @param list<string> $keys */
    public function remove(array $keys): void
    {
        foreach ($keys as $key) {
            if (1 === preg_match('/^[0-9a-f]{32}$/', $key) && is_file($this->directory . '/' . $key)) {
                unlink($this->directory . '/' . $key);
            }
        }
    }

    /** Nom affichable : sans chemin ni caractère de contrôle, 120 caractères au plus en gardant l'extension. */
    public static function cleanName(string $name): string
    {
        $name = basename(str_replace('\\', '/', mb_scrub($name, 'UTF-8')));
        // \p{Cf} : caractères invisibles, dont ceux qui inversent le sens d'écriture (« photo[RLO]gpj.exe »)
        $name = trim((string) preg_replace('/[\p{Cc}\p{Cf}]/u', '', $name));
        if (mb_strlen($name) <= 120) {
            return '' !== $name ? $name : 'fichier';
        }
        $extension = '.' . mb_substr(pathinfo($name, \PATHINFO_EXTENSION), 0, 10);

        return mb_substr($name, 0, 120 - mb_strlen($extension)) . $extension;
    }

    /** L'extension est dans la liste et le contenu correspond : un exécutable renommé en .png est refusé. */
    private static function isAllowed(UploadedFile $file): bool
    {
        $extension = strtolower(pathinfo(self::cleanName($file->getClientOriginalName()), \PATHINFO_EXTENSION));
        if (!\in_array($extension, self::EXTENSIONS, true)) {
            return false;
        }
        $content = (string) file_get_contents($file->getPathname());

        return match ($extension) {
            'png' => str_starts_with($content, "\x89PNG\r\n\x1a\n"),
            'jpg', 'jpeg' => str_starts_with($content, "\xff\xd8\xff"),
            'webp' => str_starts_with($content, 'RIFF') && 'WEBP' === substr($content, 8, 4),
            'pdf' => str_starts_with($content, '%PDF-'),
            // Texte : aucun octet nul, sauf en UTF-16 (journaux Windows), reconnu à sa marque
            default => '' !== $content && (!str_contains($content, "\0") || str_starts_with($content, "\xff\xfe") || str_starts_with($content, "\xfe\xff")),
        };
    }
}
