---
title: 'Why a 1 TB drive shows 931 GB: GB, GiB and download times'
description: 'Why a 1 TB drive appears as 931 GB, the difference between GB and GiB, MB/s and Mbit/s, and how to estimate a download time.'
summary: 'A new drive “loses” 7% of its capacity and a 1 Gbit/s fibre line never downloads 1 GB per second: nothing is wrong, these are two ways of counting. The rules, the maths and the figures worth remembering.'
date: 2026-12-21
translationOf: 'go-gio-disque-931-go-temps-telechargement'
category: poste-de-travail
tags: ['Storage', 'Units', 'GB', 'GiB', 'Bandwidth', 'Networking']
---

A user plugs in a brand-new 1 TB external drive and Windows File Explorer reports **931 GB**. They call the help desk: "I was sold an incomplete drive." Nobody lied, neither the manufacturer nor Windows: they simply do not count with the same unit. You can redo every calculation below with the site's [download time and unit converter](/en/tools/unit-converter/).

## In short

- The manufacturer counts in **powers of 10**: 1 TB = 1,000,000,000,000 bytes.
- Windows counts in **powers of 2** but labels the result "GB": one Windows "GB" = 1,073,741,824 bytes.
- 10¹² ÷ 2³⁰ ≈ **931.3**: exactly the number displayed. Not a single byte is missing.

## Two families of units

The International System of Units defines the prefixes: kilo = 10³, mega = 10⁶, giga = 10⁹, tera = 10¹². To avoid confusion with the powers of 2 used in computing, the IEC created binary prefixes in 1998, now part of ISO/IEC 80000-13:

| Decimal (SI) | Value       | Binary (IEC) | Value                     |
| ------------ | ----------- | ------------ | ------------------------- |
| 1 kB         | 1,000 bytes | 1 KiB        | 1,024 bytes               |
| 1 MB         | 10⁶ bytes   | 1 MiB        | 2²⁰ = 1,048,576 bytes     |
| 1 GB         | 10⁹ bytes   | 1 GiB        | 2³⁰ = 1,073,741,824 bytes |
| 1 TB         | 10¹² bytes  | 1 TiB        | 2⁴⁰ ≈ 1.0995 × 10¹² bytes |

The gap grows with the prefix: 2.4% for kilo, 4.9% for mega, 7.4% for giga, 10% for tera. A 1 TB drive is therefore 0.909 TiB, or 931 GiB.

## Who counts how

- **Drive, SSD and USB stick makers**: decimal, and the small print on the box says so ("1 GB = 1 billion bytes").
- **Windows**: binary, but with decimal symbols (KB, MB, GB). Hence the misunderstanding.
- **macOS**: decimal since Mac OS X 10.6; the same drive shows as 1 TB.
- **Linux**: depends on the tool. `df -h` uses powers of 2 (and prints "G"), `df -H` powers of 10; `ls -lh --si` also switches to decimal.
- **RAM**: always binary. A module sold as "16 GB" holds 16 GiB.

The space actually usable on a drive is a little lower still: the file system reserves room for its own structures, and a new computer may ship with a recovery partition. But most of the "missing" 7% comes from the unit.

## Bits and bytes: the bandwidth trap

Network speeds are expressed in **bits** per second, and always in decimal: 1 Mbit/s = 1,000,000 bits per second. One byte is 8 bits. To turn an advertised speed into a download rate:

- 100 Mbit/s ÷ 8 = **12.5 MB/s**;
- 1 Gbit/s ÷ 8 = **125 MB/s**.

A "1 Gbit/s" fibre line therefore never downloads 1 GB per second: 125 MB/s at best, and less in practice.

## Estimating a download time

The theoretical formula: time (s) = size (bytes) × 8 ÷ speed (bit/s).

Example: a 10 GB ISO image over a 100 Mbit/s line.

1. 10 GB = 10 × 10⁹ bytes = 8 × 10¹⁰ bits.
2. 8 × 10¹⁰ ÷ 10⁸ = **800 seconds**, or 13 min 20 s.

That is a floor. Ethernet, IP and TCP headers take about 5% of each frame (1,460 useful bytes out of 1,538 sent, with a 1,500-byte MTU), which gives roughly **14 minutes**. Add Wi-Fi, server load and line sharing: plan for a margin.

The other way round, to move 50 GB overnight in 8 hours: 50 × 10⁹ × 8 ÷ 28,800 s ≈ 13.9 Mbit/s, so at least 15 Mbit/s once headers are counted.

## What to tell the user

"Your drive does hold 1,000 billion bytes. Windows counts them in packs of 1,073,741,824 instead of one billion, which gives 931: same amount, expressed differently."

In quotes and specifications, write the unit unambiguously: **GiB** or **TB**, and **Mbit/s** for a speed. "500 MB/s" on a datasheet and "500 Mb/s" on a network offer differ by a factor of 8.

## Sources

- [NIST: prefixes for binary multiples](https://physics.nist.gov/cuu/Units/binary.html)
- [BIPM: SI prefixes](https://www.bipm.org/en/measurement-units/si-prefixes)
