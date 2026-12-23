---
title: 'Internet, email, Wi-Fi: first checks for non-technical people'
seoTitle: 'Internet, email, Wi-Fi: the first checks'
description: 'A site will not open, an email never arrives, the Wi-Fi crawls: the simple checks to make in order, and what to write down before you call.'
summary: 'Most problems can be located with three questions: is it my device, my network, or the service at the other end? This guide requires no technical knowledge. It helps you fix what can be fixed, and describe the rest properly.'
date: 2026-12-23
translationOf: 'premier-diagnostic-internet-mail-wifi'
category: poste-de-travail
tags: ['Troubleshooting', 'Wi-Fi', 'Email', 'Internet', 'Beginner']
---

Something does not work and you do not know where to start. You do not need to understand networks: just ask the questions in the right order, and change **one thing at a time**.

## In short

1. Does **another device** have the same problem? If not, it is your device.
2. Does **another network** (your phone's hotspot) solve it? If so, it is your router or your Wi-Fi.
3. Do **other sites** work? If so, it is the service at the other end.

And first of all: **restart** the device concerned. It is not a technician's joke, it clears many temporary glitches.

## A site will not open

1. Open another site. If it works, your connection is fine.
2. Read the address again, letter by letter.
3. Try a private window (Ctrl + Shift + N in Chrome and Edge). If the site opens, clear the browser cache or turn off your extensions.
4. Try with your phone, Wi-Fi off. If it does not open either, the site is probably down: all you can do is wait.

The message displayed is a good clue:

| Message                          | What it means                           | What to do                                              |
| -------------------------------- | --------------------------------------- | ------------------------------------------------------- |
| “Address not found”              | the site's name is not recognized       | check the address, then restart the router              |
| “Your connection is not private” | there is a security certificate problem | check the computer's date; **do not force your way in** |
| “404”                            | the site works, but not this page       | go back to the site's home page                         |
| “500”, “502”, “503”              | the site is down                        | try again later                                         |

Is it your own site that cannot be found? The [DNS tool](/en/tools/dns/) shows whether its name answers, and the [propagation test](/en/tools/dns-propagation/) whether a recent change is visible everywhere.

## An email does not arrive

### You are waiting for it

1. Look in **spam**, the trash and the other tabs (Promotions, Other).
2. Search the whole mailbox for the sender's name: a rule may have filed the message elsewhere.
3. Check that your mailbox **is not full**.
4. Ask the sender whether they received an error message, and which exact address they used.

### You sent it

An error message sent back to you nearly always contains the explanation. “User unknown”: the address is wrong. “Mailbox full”: reach the person another way. “Blocked” or “spam”: your domain's configuration is at fault, so forward the full message to whoever looks after it. They can follow [this method](/en/blog/email-deliverability-troubleshooting-spam-bounces/).

### It looks suspicious

Do not click, do not open the attachment and do not reply. Contact the supposed sender another way, with a number you already know. The [message headers](/en/tools/email-headers/) help a technician trace where it came from.

## The Wi-Fi is slow or drops

1. **Move closer to the router**, in the same room. If things improve, it is a matter of range: walls, floors, router shut in a cupboard.
2. **Plug in a network cable** if you can. Fast by cable and slow over Wi-Fi: the Wi-Fi is at fault. Slow both ways: it is the connection.
3. **Restart the router**: unplug it, wait thirty seconds, plug it back in, then give it a few minutes.
4. **Choose the 5 GHz network** if it appears separately: faster at close range, it does not reach as far as 2.4 GHz.
5. Ask yourself what is running: an online backup or an update sometimes takes up the whole connection.

Connected to Wi-Fi but no internet, on every device? The outage is probably at your provider. Check their status page using your phone's connection.

## What to write down before you call

A good description saves more time than any trick:

- **What**: the exact action, and what happened instead.
- **The error message**, as a photo or a screenshot, in full.
- **Since when**, and what changed just before (update, new device, router moved).
- **Who**: only you, or other people too.
- **What you have already tried.**

“The internet is not working” calls for ten questions. “Since this morning, the bank's site says 'connection not private' on my PC, but it opens on my phone” almost gives the answer.

## What not to do

- **Call a number shown in an alert window.** Neither Microsoft nor your antivirus displays a number to call urgently: it is a scam.
- **Give a password** or a code received by text message to someone who calls you, even if they claim to be support.
- **Press the router's small reset button** thinking it restarts it: you would lose its settings.
- **Turn off the antivirus** to see, then forget about it.

## Sources

- [Microsoft: fix Wi-Fi connection issues in Windows](https://support.microsoft.com/en-us/windows/experience/connectivity-networking/fix-wi-fi-connection-issues-in-windows)
