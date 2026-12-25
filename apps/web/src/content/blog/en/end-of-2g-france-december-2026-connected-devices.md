---
title: 'End of 2G in France on 15 December: Alarms, Lifts and Connected Devices to Check'
seoTitle: 'End of 2G in France: Connected Devices to Check'
description: '2G has been off in mainland France since 15 December 2026, on every network: which devices stop working, how to tell, and what to do.'
summary: 'After Orange in October, Bouygues Telecom and SFR have switched off their 2G networks in mainland France: 2G has been gone since 15 December 2026. Recent phones are not affected, but millions of connected devices are: alarms, lift emergency phones, personal emergency alarms, payment terminals, meter-reading modules. The danger is that they fail without warning.'
date: 2026-12-06
updated: 2026-12-25
translationOf: 'fin-2g-bouygues-sfr-decembre-2026-objets-connectes'
category: actualites
tags: ['2G', 'IoT', 'End of life', 'Alarm', 'Telecoms']
---

_Written on 6 December 2026, from the French regulator Arcep's fact sheet updated on 27 November and the specialist press. Sources at the end._

> **Update of 25 December 2026.** The switch-off is effective: 2G has not worked in mainland France since 15 December. A device that only used 2G no longer sends anything, even if it looks switched on.

## The schedule (mainland France and Corsica)

According to Arcep:

| Operator         | End of 2G                                                                                               | End of 3G |
| ---------------- | ------------------------------------------------------------------------------------------------------- | --------- |
| Orange           | Done since **20 October 2026**                                                                          | 2028      |
| Free Mobile      | Same schedule as Orange (no 2G of its own): unavailable since 20 October                                | 2028      |
| SFR              | Between **16 November and 15 December 2026**                                                            | End 2028  |
| Bouygues Telecom | Between **1 and 15 December 2026** (from 15 November in Brest, Guipavas, Nancy and Vandœuvre-lès-Nancy) | End 2029  |

In other words, **since 15 December 2026, no 2G network is left in mainland France**. According to the specialist press, Orange kept 2G in some regulatory "white zones" until the first half of December; they are now off too. Arcep notes that the schedule may change with operator announcements. In the overseas territories, dates vary by territory and operator: see Arcep's fact sheet.

## Why this matters for connected devices

A phone under seven or eight years old that already gets 4G should, in principle, have nothing to fear. **Connected devices** are another story: many were designed with a 2G module, cheap and frugal, which was enough to send an alert or a reading. When the network goes dark, these devices **do not visibly fail**: they stay powered on, but their messages no longer go out. You find out the day the alarm should have called.

Arcep's figures at the end of June 2026, as reported by the press: about **620,000 SIM cards in connected devices** still worked on 2G only, and **1.39 million** on 2G or 3G without 4G (7.7% of the base, excluding cars). For phones and tablets, 1.06 million SIM cards used 2G only.

### Equipment to check

According to Arcep and the operators:

- **alarms and remote monitoring** (GSM diallers, often as a backup to the landline);
- **lift emergency phones** (the button that calls the rescue centre);
- **personal emergency alarms** for the elderly;
- mobile **payment terminals**, or those with GSM backup;
- **heating control**, connected intercoms and video door phones, some medical devices;
- **eCall** in some cars;
- and, more broadly, anything that reports data through a SIM card: meter reading, sensors, PLCs, refrigeration controllers, backup routers.

"Multi-operator" SIM cards do not help: they switch from one network to another, but every 2G network in mainland France is being switched off.

## How to tell if a device depends on 2G

1. **Check the spec sheet** or the module's label: _GSM_, _GPRS_ or _EDGE_ mean 2G; _UMTS_, _HSPA_ or _3G_ mean 3G; _LTE_, _LTE-M_, _NB-IoT_ or _Cat-1_ mean 4G.
2. **Ask the supplier or maintainer**, in writing, which network the device uses. The SIM in an alarm or a lift often belongs to the provider, not to you: they are the ones who know.
3. **Test end to end**: trigger a test alert and check that it reaches the monitoring centre, the on-call phone or the software. A green light on the device proves nothing.
4. **For a phone**, Arcep suggests a simple test: make a call while the icon shows "4G" or "LTE". If it switches to "3G", "H+", "E" or "G" during the call, the phone cannot make calls over 4G (VoLTE): an update or a new SIM card may be enough, otherwise it will have to be replaced before 3G ends.

## What to do: businesses and building owners

1. **Take inventory without delay**, if you have not already: every device that holds a SIM card, with its supplier and the network it uses. Start with what affects people's safety (lifts, personal alarms, intruder alarms).
2. **Ask the suppliers concerned for a replacement schedule**. For lifts, it is in principle up to the owner or the building manager to make sure of it with the lift company; the shutdown has been announced for a long time, it is not an unforeseen event.
3. **Until the replacement**, plan a fallback: IP or fibre line for the dialler, stepped-up monitoring, human checks.
4. **Do not replace with 3G**: it ends in turn between 2028 and 2029. Aim for 4G, ideally **LTE-M** or **NB-IoT** for low-data devices, designed to last.
5. **Use the occasion to review these devices' security**: default passwords, remote access, updates. The [cyberattack on supermarket refrigeration controllers](/en/blog/supermarket-fridge-cyberattack-refrigeration-controllers/) was a reminder that this forgotten equipment is also a way in.

## What to do: individuals

- **Alarm or personal emergency alarm**: call the provider and ask whether it uses 2G. If so, ask for the dialler to be replaced; many do it at no charge under the contract.
- **Old phone** (basic feature phone, a relative's emergency phone): run Arcep's test above. 112 can still be reached over 4G, but only with a compatible phone.

## Key takeaways

- Since 15 December 2026, no 2G network in mainland France; 3G will follow in 2028 and 2029.
- Connected devices on 2G stop transmitting **without warning**: inventory, ask the supplier, test end to end.
- Replace with 4G (LTE-M, NB-IoT), not with 3G.

## Sources

- [Arcep, fact sheet updated on 27 November 2026: shutdown of 2G and 3G mobile networks (in French)](https://www.arcep.fr/mes-demarches-et-services/consommateurs/fiches-pratiques/extinction-reseaux-mobiles-2g-3g.html)
- [Clubic, 15 December 2026: the final end of 2G (in French)](https://www.clubic.com/actualite-644638-ce-mardi-15-decembre-c-est-la-fin-definitive-pour-la-2g.html)
- [M2M.fr: shutdown of 2G, 3G, 4G and 5G networks in France, all dates (in French)](https://www.m2m.fr/guide/arret-reseaux-2g-3g-4g-5g-dates/)
- [Echos du Net, 2 December 2026: 2G and 3G shutdown, schedule by operator (in French)](https://www.echosdunet.net/reseau-mobile/2g-3g)
- [Alloforfait, 30 November 2026: end of the first phase for Bouygues Telecom and SFR (in French)](https://alloforfait.fr/actualites/155904-arret-de-la-2g-fin-de-la-premiere-phase-pour-bouygues-telecom-et-sfr-lextinction-complete-commence-ce-1er-decembre.html)
- [Consoglobe, 26 November 2026: your alarm may still be using 2G (in French)](https://www.consoglobe.com/votre-telealarme-passe-peut-etre-encore-par-la-2g-que-sfr-et-bouygues-ont-commence-a-couper-cg)
