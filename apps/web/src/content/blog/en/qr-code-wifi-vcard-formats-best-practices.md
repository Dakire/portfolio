---
title: 'Wi-Fi, contact or link QR codes: formats and best practices'
seoTitle: 'Wi-Fi, vCard and link QR codes: formats and tips'
description: 'What a QR code really contains (Wi-Fi, vCard, link), error correction levels, quiet zone, contrast, and precautions against phishing.'
summary: 'A QR code is just text turned into an image. The exact format to share a Wi-Fi network or a contact card, the settings that decide whether it scans (error correction, quiet zone, contrast), and the risks of “dynamic” QR codes and phishing.'
date: 2026-12-21
translationOf: 'qr-code-wifi-vcard-formats-bonnes-pratiques'
category: poste-de-travail
tags: ['QR code', 'Wi-Fi', 'vCard', 'Printing', 'Security', 'Phishing']
---

A QR code on the meeting-room door to join the guest Wi-Fi, another on a business card: handy, as long as it scans first time and does not stop working six months later. The site's [QR code generator](/en/tools/qr-code-generator/) builds every format below in your browser; the Wi-Fi password is neither sent nor stored.

## In short

- A QR code holds **text**. Depending on its shape, the phone offers to open a link, join a Wi-Fi network or add a contact.
- Four **error correction** levels: L (7%), M (15%), Q (25%), H (30%). The higher the level, the better the code survives stains and logos, but the denser it gets.
- Leave a **white margin of 4 modules** around the code, and keep **dark modules on a light background**.
- Prefer a **static** code (the content is in the image) over a "dynamic" one that goes through a redirect service.

## Formats worth knowing

**Link**: the full address, including `https://`. Without the prefix, some readers show text instead of opening the page.

**Wi-Fi**: a format recognised by Android devices and iPhones:

```text
WIFI:T:WPA;S:Office-Guests;P:the password;;
```

- `T`: security (`WPA` covers WPA2 and WPA3, `WEP`, or `nopass` for an open network);
- `S`: network name (SSID), `P`: password, `H:true` if the network is hidden;
- the characters `\ ; , : "` in the name or password are preceded by a backslash (`P:a\;b` for the password `a;b`).

A missing escape gives a code that scans, but with a wrong password: the most common error in hand-made codes.

**Contact**: a vCard (the address book format), for example:

```text
BEGIN:VCARD
VERSION:3.0
N:Martin;Camille;;;
FN:Camille Martin
TEL:+33 1 23 45 67 89
EMAIL:camille@example.com
END:VCARD
```

Each extra field enlarges the code: for a small printed business card, keep the essentials (name, phone, email, website).

## Error correction and size

QR codes (ISO/IEC 18004) include Reed-Solomon error correction: part of the modules can be damaged or hidden without preventing the scan.

| Level | Recoverable share | Use                                     |
| ----- | ----------------- | --------------------------------------- |
| L     | about 7%          | screen, clean document, long content    |
| M     | about 15%         | general use                             |
| Q     | about 25%         | exposed display (shop window, outdoors) |
| H     | about 30%         | code with a logo in the middle          |

A logo **hides** modules: it only works because error correction rebuilds them. Hence level H, and a logo covering only a small part of the area.

The size of the code depends on the content and the level: from version 1 (21 × 21 modules) to version 40 (177 × 177). A short link stays readable even printed small; a full vCard at level H needs much more room. Rule of thumb: plan a width of about one tenth of the scanning distance (3 cm for scanning at 30 cm), and always test the print with several phones.

## What prevents scanning

- **Too small a margin**: the standard asks for an empty zone of 4 modules around the code. A frame or text right against the code hinders detection.
- **Low contrast**: light grey on white, or similar colours.
- **Inverted colours** (light modules on a dark background): many readers handle them today, but not all.
- **Image enlarged with blur**: export as SVG for print, or PNG at the final size.

## Static or dynamic QR code

A **static** code holds the link or text directly: it works as long as the page exists. A **dynamic** code, offered by many online services, holds a redirect address at that service: convenient to change the destination or count scans, but the code stops working if the subscription ends or the service disappears. On mass-printed material, that is a risk to weigh.

## Security: QR code phishing

A QR code hides its destination. Fraudsters stick their own codes on parking meters, kiosks or posters, or slip them into emails to get past filters that analyse links: this is called _quishing_. What to tell users:

- check the address shown by the phone **before** opening the page;
- be wary of a code stuck over another one, or received by email to "reactivate an account";
- never enter work credentials after a scan.

On the company side: publish codes that lead to your own domain, not to a URL shortener.

## Sources

- [DENSO WAVE, inventor of the QR code: error correction](https://www.qrcode.com/en/about/error_correction.html)
- [ZXing: barcode contents (Wi-Fi, vCard…)](https://github.com/zxing/zxing/wiki/Barcode-Contents)
