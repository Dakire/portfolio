---
title: 'Google Calendar says “Processed zero events”: what to do'
seoTitle: '“Processed Zero Events” in Google Calendar: Fix'
description: 'Google Calendar shows “Processed zero events” after an import? The events are often already there. How to check, then fix the .ics, .csv or ZIP file.'
summary: 'The message often means that the first import worked and that Import was clicked a second time. Look in the calendar first. If the events are not there, the file itself is the problem: a ZIP archive, a badly formed .ics or a CSV with the wrong headers.'
date: 2026-12-26
category: messagerie
tags: ['Google Calendar', 'ICS', 'Import', 'Calendar', 'CSV']
---

You import a file into Google Calendar and get “Processed zero events”. Before touching the file, look at the calendar: your events may already be in it.

## In short

- **You clicked Import more than once**: the first click imported everything, and the second found nothing new. There is nothing to fix.
- **You have a ZIP file**: extract it, then import each `.ics` file on its own.
- **The events are really missing**: the file is badly formed. Check an `.ics` with the [ICS validator](/en/tools/ics-validator/), or check the headers and commas of a CSV.

## Check whether the events are already there

[Google’s help page](https://support.google.com/calendar/answer/45654) gives this cause: if you click **Import** more than once, the first click imports the file and the next one has no new event to add.

1. Pick an event from the original calendar whose date you know.
2. Open that date in Google Calendar.
3. Make sure the calendar you imported into is ticked in the left-hand list. By default, the import goes into your primary calendar.

If the event is there, stop here.

## If your export is a ZIP file

A Google Calendar export can be a ZIP archive holding one `.ics` file per calendar. Open the archive, take the `.ics` files out, then import them one at a time from **Settings > Import & export**, on a computer.

To import them all at once, you can first combine them with the [ICS merge tool](/en/tools/ics-merge/). Keep the result under 1 MB, the limit given by Google’s help page.

## If the file is an .ics

An `.ics` file is plain text. Google [requires](https://support.google.com/calendar/answer/37118) that the first line be `BEGIN:VCALENDAR` and the last one `END:VCALENDAR`, with each event between `BEGIN:VEVENT` and `END:VEVENT`. This is a small, complete file:

```text
BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Example//Calendar//EN
BEGIN:VEVENT
UID:meeting-1@example.com
DTSTAMP:20270104T080000Z
DTSTART:20270115T093000Z
DTEND:20270115T103000Z
SUMMARY:Team meeting
END:VEVENT
END:VCALENDAR
```

Open yours in a text editor and look for:

- **no `BEGIN:VEVENT` at all**: the export is empty. Export again and check the date range and the calendar you selected;
- **a missing last line**: the download was cut short. Download the file again;
- **something else entirely**, such as a web page: the link you used asked for a sign-in and saved that page instead of the calendar.

The [ICS validator](/en/tools/ics-validator/) runs these checks and others, such as badly written dates, then gives you a repaired file. Your file stays on your computer.

## If the file is a CSV

Google expects a precise format:

- headers **in English**, with at least `Subject` and `Start Date`;
- fields separated by **commas**, not semicolons or colons. Excel writes semicolons in countries where the comma is the decimal mark;
- quotation marks around any field that contains a comma.

```csv
Subject,Start Date,Start Time,End Date,End Time,Location
Team meeting,01/15/2027,9:30 AM,01/15/2027,10:30 AM,"Room A, 2nd floor"
```

If your headers are in another language, the [CSV to ICS converter](/en/tools/csv-to-ics/) lets you match each column yourself and creates an `.ics` file to import instead.

## Import again without making a mess

Create an empty calendar in Google Calendar and import the repaired file into it. If the result is wrong, delete that calendar and your main one stays untouched. Click **Import** once, then wait for the message.

If the message now says that only some of the events were processed, read [“Processed x of y events”](/en/blog/google-calendar-processed-x-of-y-events/).
