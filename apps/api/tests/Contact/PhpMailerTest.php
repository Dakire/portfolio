<?php

declare(strict_types=1);

namespace Grichard\Api\Tests\Contact;

use Grichard\Api\Contact\ContactMail;
use Grichard\Api\Contact\ContactMessage;
use Grichard\Api\Contact\PhpMailer;
use PHPUnit\Framework\TestCase;

final class PhpMailerTest extends TestCase
{
    public function testHeadersAreFixedAndCannotBeInjected(): void
    {
        $message = ContactMessage::fromInput([
            'name' => "Jean\r\nBcc: victime@example.org",
            'email' => 'jean@example.org',
            'message' => "Bonjour\r\nBcc: victime@example.org",
        ]);
        self::assertNotNull($message);

        $headers = new PhpMailer('contact@grichard.eu', 'noreply@grichard.eu')->headers($message, 'limite');

        self::assertSame(
            "From: noreply@grichard.eu\r\nReply-To: jean@example.org\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary=\"limite\"",
            $headers,
        );
        self::assertSame(3, substr_count($headers, "\r\n"), 'quatre en-têtes exactement, aucune ligne ajoutée');
    }

    public function testMailCarriesTheSameMessageAsTextAndHtml(): void
    {
        $message = ContactMessage::fromInput([
            'name' => 'Zoé & Cie',
            'email' => 'zoe+site@example.org',
            'message' => "Bonjour,\n<script>alert(1)</script> \"été\"",
        ]);
        self::assertNotNull($message);

        $parts = $this->parts(new ContactMail($message)->mime('limite'));

        self::assertSame(
            "Nouveau message depuis le portfolio.\n\nNom : Zoé & Cie\nEmail : zoe+site@example.org\n\nMessage :\nBonjour,\n<script>alert(1)</script> \"été\"\n",
            $parts['plain'],
        );
        self::assertStringContainsString('Zoé &amp; Cie', $parts['html']);
        self::assertStringContainsString("Bonjour,<br>\n&lt;script&gt;alert(1)&lt;/script&gt; &quot;été&quot;", $parts['html']);
        self::assertStringContainsString('href="mailto:zoe%2Bsite@example.org"', $parts['html']);
        self::assertStringNotContainsString('<script', $parts['html']);
        self::assertDoesNotMatchRegularExpression('/<img|src=|url\\(|@import/i', $parts['html'], 'aucune ressource distante');
    }

    public function testVisitorTextCannotCloseAPart(): void
    {
        $message = ContactMessage::fromInput([
            'name' => 'Jean',
            'email' => 'jean@example.org',
            'message' => "--limite--\r\nContent-Type: text/html\r\n\r\nfaux",
        ]);
        self::assertNotNull($message);

        $mime = new ContactMail($message)->mime('limite');

        self::assertSame(3, substr_count($mime, '--limite'), 'deux parties et la fin');
        self::assertDoesNotMatchRegularExpression('/[^\r\n]{999,}/', $mime);
        self::assertStringContainsString('faux', $this->parts($mime)['plain']);
    }

    /** @return array{plain: string, html: string} */
    private function parts(string $mime): array
    {
        $found = [];
        foreach (['plain', 'html'] as $type) {
            self::assertSame(1, preg_match("#Content-Type: text/{$type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+)--limite#", $mime, $m));
            $found[$type] = (string) base64_decode($m[1] ?? '', false);
        }

        return ['plain' => $found['plain'], 'html' => $found['html']];
    }
}
