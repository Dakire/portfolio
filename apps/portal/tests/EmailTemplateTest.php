<?php

declare(strict_types=1);

namespace Grichard\Portal\Tests;

use Grichard\Portal\Account\AccountMailer;
use Grichard\Portal\Entity\SupportTicket;
use Grichard\Portal\Entity\User;
use PHPUnit\Framework\Attributes\DataProvider;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;
use Symfony\Component\Mime\Email;

/** Chaque e-mail part en deux versions (texte et mise en forme) qui portent les mêmes liens, sans ressource distante. */
final class EmailTemplateTest extends KernelTestCase
{
    private const LINK = 'https://grichard.eu/espace/verifier/abc_DEF-123';
    private const RESET = 'https://grichard.eu/espace/mot-de-passe-oublie';

    /** @return iterable<string, array{\Closure(AccountMailer, User): void, list<string>}> */
    public static function messages(): iterable
    {
        yield 'verify' => [static fn(AccountMailer $m, User $u) => $m->verification($u, self::LINK), [self::LINK]];
        yield 'already_registered' => [static fn(AccountMailer $m, User $u) => $m->alreadyRegistered($u, self::LINK, self::RESET), [self::LINK, self::RESET]];
        yield 'reset' => [static fn(AccountMailer $m, User $u) => $m->passwordReset($u, self::LINK), [self::LINK]];
        yield 'invitation' => [static fn(AccountMailer $m, User $u) => $m->invitation($u, self::LINK), [self::LINK]];
        yield 'password_changed' => [static fn(AccountMailer $m, User $u) => $m->passwordChanged($u), []];
        yield 'support_request' => [static fn(AccountMailer $m, User $u) => $m->supportRequest($u, new SupportTicket($u, 'Clé <refusée>'), self::LINK, true), [self::LINK]];
        yield 'support_answer' => [static fn(AccountMailer $m, User $u) => $m->supportRequest($u, new SupportTicket($u, 'Clé <refusée>'), self::LINK, false), [self::LINK]];
        yield 'support_reply' => [static fn(AccountMailer $m, User $u) => $m->supportReply(new SupportTicket($u, 'Clé <refusée>'), self::LINK), [self::LINK]];
        yield 'account_locked' => [static fn(AccountMailer $m, User $u) => $m->accountLocked($u), []];
    }

    /**
     * @param \Closure(AccountMailer, User): void $send
     * @param list<string>                        $links
     */
    #[DataProvider('messages')]
    public function testBothVersions(\Closure $send, array $links): void
    {
        $mailer = self::getContainer()->get(AccountMailer::class);
        self::assertInstanceOf(AccountMailer::class, $mailer);
        $send($mailer, new User('d\'arc&co@example.org', ''));

        $email = self::getMailerMessage();
        self::assertInstanceOf(Email::class, $email);
        $text = (string) $email->getTextBody();
        $html = (string) $email->getHtmlBody();

        foreach ($links as $link) {
            self::assertStringContainsString($link, $text);
            self::assertStringContainsString('href="' . $link . '"', $html);
        }
        self::assertSame(1, substr_count($html, '<h1'));
        self::assertStringNotContainsString('d\'arc&co', $html, 'adresse échappée');
        self::assertDoesNotMatchRegularExpression('/<img|<script|<link|src=|url\(|@import/i', $html, 'aucune ressource distante');
        self::assertStringNotContainsString('<refusée>', $html, 'sujet échappé');
        $dir = getenv('EMAIL_PREVIEW_DIR');
        if (\is_string($dir) && '' !== $dir) {
            file_put_contents($dir . '/' . $this->dataName() . '.html', $html);
        }
    }

    /** Les messageries ignorent les variables CSS : les couleurs sont écrites en dur, mais toutes viennent des jetons du site. */
    public function testColoursComeFromTheDesignTokens(): void
    {
        $root = \dirname(__DIR__, 3);
        $tokens = strtolower((string) file_get_contents($root . '/packages/ui/src/tokens.css'));
        $files = [...(array) glob($root . '/apps/portal/templates/email/*.html.twig'), $root . '/apps/api/src/Contact/ContactMail.php'];
        self::assertGreaterThan(7, \count($files));
        foreach ($files as $file) {
            preg_match_all('/#[0-9a-f]{6}\b/i', (string) file_get_contents((string) $file), $m);
            foreach (array_unique($m[0]) as $colour) {
                self::assertStringContainsString(strtolower($colour), $tokens, $colour . ' dans ' . basename((string) $file));
            }
        }
    }
}
