<?php

declare(strict_types=1);

namespace Grichard\Api\Contact;

/**
 * Corps de l'e-mail du formulaire de contact : texte brut et version mise en forme, aux couleurs des e-mails de l'espace client
 * (apps/portal/templates/email). Tableaux et styles en ligne pour les messageries ; aucune image ni ressource distante.
 * Tout ce que le visiteur a saisi est échappé.
 */
final readonly class ContactMail
{
    private const FONT = "font-family:Archivo,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

    public function __construct(private ContactMessage $message) {}

    public function text(): string
    {
        $m = $this->message;

        return "Nouveau message depuis le portfolio.\n\nNom : {$m->name}\nEmail : {$m->email}\n\nMessage :\n{$m->message}\n";
    }

    public function html(): string
    {
        $font = self::FONT;
        $name = self::escape($this->message->name);
        $email = self::escape($this->message->email);
        $href = self::escape('mailto:' . str_replace('%40', '@', rawurlencode($this->message->email)));
        $body = nl2br(self::escape($this->message->message), false);

        return <<<HTML
            <!doctype html>
            <html lang="fr">
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width,initial-scale=1">
            <meta name="color-scheme" content="light dark">
            <meta name="supported-color-schemes" content="light dark">
            <title>Nouveau message de {$name}</title>
            <style>
            :root { color-scheme: light dark; supported-color-schemes: light dark; }
            @media (max-width: 480px) { .pad { padding-left: 20px !important; padding-right: 20px !important; } }
            @media (prefers-color-scheme: dark) {
              .desk { background-color: #11131c !important; }
              .card { background-color: #181b27 !important; border-color: #2a2f40 !important; }
              .rule { border-color: #2a2f40 !important; }
              .ink { color: #eceef5 !important; }
              .body { color: #d2d6e2 !important; }
              .muted { color: #9ca4b8 !important; }
              .link { color: #ab91fb !important; }
            }
            </style>
            </head>
            <body class="desk" style="margin:0;padding:0;background-color:#f5f6fa;">
            <table role="presentation" class="desk" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f6fa" style="background-color:#f5f6fa;">
            <tr><td align="center" style="padding:32px 12px;">
            <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:560px;background-color:#ffffff;border:1px solid #d6dbe6;border-radius:10px;border-collapse:separate;">
            <tr><td class="pad" bgcolor="#1b2036" style="padding:20px 32px;background-color:#1b2036;border-radius:9px 9px 0 0;{$font}font-size:17px;line-height:1.4;font-weight:700;color:#eceef5;">grichard.eu <span style="font-size:14px;font-weight:400;color:#b0b8cd;">&nbsp;Formulaire de contact</span></td></tr>
            <tr><td class="pad" style="padding:32px 32px 28px;">
            <h1 class="ink" style="margin:0 0 8px;{$font}font-size:24px;line-height:1.25;font-weight:700;color:#151a2d;overflow-wrap:anywhere;">{$name}</h1>
            <p style="margin:0 0 24px;{$font}font-size:16px;line-height:1.6;overflow-wrap:anywhere;"><a class="link" href="{$href}" style="color:#6d3fd6;">{$email}</a></p>
            <p class="body" style="margin:0;{$font}font-size:16px;line-height:1.6;color:#2d3448;overflow-wrap:anywhere;">{$body}</p>
            </td></tr>
            <tr><td class="pad rule" style="padding:20px 32px 24px;border-top:1px solid #d6dbe6;">
            <p class="muted" style="margin:0;{$font}font-size:14px;line-height:1.6;color:#566079;">Répondez à cet e-mail : la réponse part directement à cette adresse, que le formulaire ne vérifie pas.</p>
            </td></tr>
            </table>
            </td></tr>
            </table>
            </body>
            </html>

            HTML;
    }

    /** Corps multipart/alternative ; les deux parties en base64 : lignes courtes, aucun texte saisi ne peut imiter une limite. */
    public function mime(string $boundary): string
    {
        $parts = '';
        foreach (['plain' => $this->text(), 'html' => $this->html()] as $type => $content) {
            $parts .= "--{$boundary}\r\nContent-Type: text/{$type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
                . chunk_split(base64_encode($content), 76, "\r\n");
        }

        return $parts . "--{$boundary}--\r\n";
    }

    private static function escape(string $value): string
    {
        return htmlspecialchars($value, \ENT_QUOTES | \ENT_SUBSTITUTE | \ENT_HTML5, 'UTF-8');
    }
}
