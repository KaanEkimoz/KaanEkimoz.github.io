---
title: "Vowline"
platform: Mobile
genres: ["Android app", "Launcher"]
year: 2026
duration: "Nov–Dec 2026"
role: "Developer"
description: "An Android launcher that cuts the home screen down to a clock and the few apps you really use, with app and website blocks you can lock until a date you choose. On Google Play."
techStack:
  - "Kotlin"
  - "Android SDK"
  - "Coroutines"
  - "WorkManager"
  - "AccessibilityService"
  - "Google Play Billing"
  - "Claude Code"
links:
  googlePlay: "https://play.google.com/store/apps/details?id=com.kaanusta.vowline"
category: product
published: true
icon: "../../assets/projects/vowline/icon.png"
coverImage: "../../assets/projects/vowline/cover-wide.webp"
coverSquare: "../../assets/projects/vowline/cover-square.webp"
gallery:
  - "../../assets/projects/vowline/gallery/01-home.webp"
  - "../../assets/projects/vowline/gallery/02-block.webp"
  - "../../assets/projects/vowline/gallery/03-shortcuts.webp"
  - "../../assets/projects/vowline/gallery/04-glass.webp"
  - "../../assets/projects/vowline/gallery/05-profiles.webp"
  - "../../assets/projects/vowline/gallery/06-settings.webp"
  - "../../assets/projects/vowline/gallery/07-bedtime.webp"
  - "../../assets/projects/vowline/gallery/08-week.webp"
video:
  src: "/videos/vowline-en.mp4"
  poster: "../../assets/projects/vowline/video-poster.webp"
order: 11
---

Vowline replaces the phone's home screen with a quiet one: a clock, the date and up to eight apps, written as plain text on the wallpaper. Swipe up for everything else and start typing to find an app. Behind it is a blocker for the apps, websites and words you want to stay away from.

What sets the blocker apart is the lock. You choose an end date, and until then Vowline won't turn the block off or shorten it. It can also block only the short-video feed inside an app, so YouTube still opens but Shorts doesn't.

The home screen is free. Blocking, the adult filter and focus sessions are part of Vowline Pro: 7 days free, then a single payment with no subscription. There's no account, no server, no ads and no analytics.

In numbers (31 December 2026): about 22,500 lines of Kotlin, 78 automated tests and 12 languages. It runs on Android 7.0 and up. The code was written with Claude Code; the product decisions are mine.

## What it does

- **A calm home screen.** Clock faces, upcoming events, steps and new messages at a glance, with widgets on a page of their own.
- **Blocks by schedule, place or Wi-Fi.** Ready-made profiles for work, study and bedtime, plus limits by minutes or by how often you open an app.
- **Fewer interruptions.** A short pause before distracting apps, and notifications delivered at the times you set. Login codes still come through at once.
- **Quieter nights.** Bedtime mode and grayscale.
- **A look back.** Screen time, plus a short summary of your week and your year.

## Pieces I'm proud of

- **Changing the clock doesn't open a lock.** Vowline checks the real time over the network, so moving the phone's date forward doesn't end a block early.
- **Two separate accessibility services.** One does the blocking. The other only turns the screen off on a double tap and reads nothing. Both are optional, and the text on the screen is never saved.
- **Store screenshots drawn from the app.** A script renders the app's real screens in every language and puts them in frames, so twelve listings can be redrawn together.
