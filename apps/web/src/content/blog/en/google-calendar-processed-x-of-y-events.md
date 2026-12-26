---
title: 'Google Calendar “Processed x of y events”: find the missing ones'
seoTitle: '“Processed X of Y Events” in Google Calendar: Fix'
description: 'Google Calendar imported only part of your .ics file? How to find the events it could not read, repair the file and import only what is missing.'
summary: 'Google Calendar could not read some of the events in the file. Repair the file, find which events are missing, then import only those. The same checks apply to “The connection to the server was reset”.'
date: 2026-12-26
category: messagerie
tags: ['Google Calendar', 'ICS', 'Import', 'Calendar', 'iCalendar']
---

“Processed 180 of 200 events”: the import went through, but twenty events are missing and Google Calendar does not say which ones. According to [Google’s help page](https://support.google.com/calendar/answer/45654), this usually happens when it cannot read some events in the file.

## In short

1. **Export again** from the original application, if you still can.
2. Otherwise, run the file through the [ICS validator](/en/tools/ics-validator/): it names the events with a problem and gives you a repaired file.
3. **Compare** the original with your calendar to list the events that are missing.
4. Import only the missing ones.

## Why some events cannot be read

Google says it only works with files from major calendar applications, and names Outlook, Apple Calendar and Yahoo Calendar. A file from a booking site, a school timetable or business software may follow the standard less closely.

The iCalendar standard, [RFC 5545](https://www.rfc-editor.org/rfc/rfc5545), sets out how each event is written. These are errors to look for:

| In the file                         | What is wrong                            | Correct form                      |
| ----------------------------------- | ---------------------------------------- | --------------------------------- |
| `DTSTART:2027-01-15 09:30`          | Hyphens, a space and a colon in the date | `DTSTART:20270115T093000`         |
| `DTSTART:20270115`                  | All-day date not declared as such        | `DTSTART;VALUE=DATE:20270115`     |
| No `DTSTART` line                   | Event without a date                     | Add the date, or remove the event |
| `DTEND` earlier than `DTSTART`      | The event ends before it starts          | Correct the end                   |
| Description continued on a new line | A real line break cuts the text          | Write `\n` inside the text        |
| Same `UID` on two different events  | They look like two versions of one event | Give each event its own `UID`     |

I cannot tell you how Google Calendar reacts to each of these: its help page does not go into that detail. Fixing them all removes the doubt.

## Repair the file

Drop it in the [ICS validator](/en/tools/ics-validator/). It lists the errors from the most serious to the mildest, with the title of the events affected, and corrects what can be corrected without guessing. An event with no readable date is removed, and the tool tells you so. The file is read in your browser and is never uploaded.

Keep the original: you need it for the next step.

## Find the missing events

1. In Google Calendar, export the calendar you imported into: **Settings > Import & export > Export**, then extract the ZIP.
2. Open the [ICS comparison tool](/en/tools/ics-compare/) with the original file as the source and this export as the destination.
3. The tool lists the events in the source that are absent from the destination.

For a long list, the [ICS to CSV and Excel converter](/en/tools/ics-to-csv/) turns the file into a table that you can sort and filter.

## “The connection to the server was reset”

Google’s help page gives a close cause for this message: it usually happens if the file is not formatted correctly. The steps are the same: export again, or repair the file.

## The events are there, but something changed

- **Wrong times**: compare the time zone in Google Calendar with the one in the original application, correct it, then export and import again.
- **A repeating event became many single ones**: some applications export it that way. A CSV file also produces one-time events.
- **Guests and video call links are gone**: Google does not import them.

## Other messages

If you see “Google Calendar is temporarily unavailable”, the file is usually too big: [split it under 1 MB](/en/blog/split-large-ics-file-google-calendar/). If you see [“Processed zero events”](/en/blog/google-calendar-processed-zero-events/), the first import may already have worked.
