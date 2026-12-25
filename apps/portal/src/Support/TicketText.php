<?php

declare(strict_types=1);

namespace Grichard\Portal\Support;

/** Contrôle des textes saisis dans une demande de support. */
final class TicketText
{
    public const SUBJECT_MAX = 120;
    public const BODY_MAX = 5000;

    /** Fins de ligne unifiées (un navigateur envoie CRLF mais ne compte qu'un caractère) et caractères de contrôle retirés. */
    public static function clean(string $value): string
    {
        $value = str_replace(["\r\n", "\r"], "\n", mb_scrub($value, 'UTF-8'));

        return trim((string) preg_replace('/[^\P{Cc}\n\t]/u', '', $value));
    }

    public static function cleanSubject(string $value): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', self::clean($value)));
    }

    public static function subjectError(string $subject): ?string
    {
        return match (true) {
            mb_strlen($subject) < 3 => 'Indiquez un sujet (3 caractères au moins).',
            mb_strlen($subject) > self::SUBJECT_MAX => \sprintf('Le sujet dépasse %d caractères.', self::SUBJECT_MAX),
            default => null,
        };
    }

    public static function bodyError(string $body): ?string
    {
        return match (true) {
            '' === $body => 'Écrivez un message.',
            mb_strlen($body) > self::BODY_MAX => \sprintf('Le message dépasse %d caractères.', self::BODY_MAX),
            default => null,
        };
    }
}
