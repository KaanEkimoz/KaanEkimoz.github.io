---
title: "AI Usage Tracker"
platform: PC
genres: ["macOS app", "Utility"]
year: 2026
duration: "Nov–Dec 2026"
role: "Developer"
description: "A menu bar app and desktop widget that shows how much of my AI tools' usage limits is left, what the subscriptions cost each month and when each one renews. Free and open source on GitHub, signed and notarized, with in-app updates."
techStack:
  - "Swift"
  - "SwiftUI"
  - "WidgetKit"
  - "XcodeGen"
  - "Keychain + App Groups"
  - "Sparkle"
  - "Developer ID + notarization"
links:
  github: "https://github.com/KaanEkimoz/usage-tracker-bar"
  download: "https://github.com/KaanEkimoz/usage-tracker-bar/releases/latest/download/UsageTracker.dmg"
  downloadNote: "macOS 14+"
category: product
published: false
icon: "../../assets/projects/ai-usage-tracker/icon.png"
coverImage: "../../assets/projects/ai-usage-tracker/cover-wide.webp"
coverSquare: "../../assets/projects/ai-usage-tracker/cover-square.webp"
gallery:
  - "../../assets/projects/ai-usage-tracker/gallery/01-panel.png"
  - "../../assets/projects/ai-usage-tracker/gallery/02-panel-dark.png"
order: 9
---

I pay for several AI tools at once, and each one shows its limits somewhere else: a five-hour window in one, a weekly limit in another, a credit balance in a third. AI Usage Tracker puts them in one panel in the Mac menu bar. It shows which limit is closest to running out and when it resets, adds the subscriptions up to one monthly total, and reminds me before a plan renews.

The usage comes from where each tool already keeps it. Claude and Codex are read through their CLI sign-ins, GitHub Copilot through the GitHub CLI, Antigravity from its local language server while it runs, and ElevenLabs and Meshy through an API key. Tools that don't report usage, like Higgsfield and Google Flow, take a manual credit entry. Prices and renewal dates are typed in once in Settings.

Subscription details stay on the Mac. API keys and tokens go into the Keychain, and the app shares a small local snapshot with the desktop widget through an App Group. The download is a DMG signed with my Developer ID and notarized by Apple, built for both Apple silicon and Intel, and updates come through Sparkle. The interface is in English and Turkish and follows the Mac's language. The code is MIT licensed, and part of the usage integrations is based on Peter Steinberger's CodexBar.

In numbers (11 December 2026): 31 commits over two weeks, about 4,000 lines of Swift, and versions 0.1.0 and 0.1.1 on GitHub.

## What it does

- **Limits at a glance.** Each tool shows how much of its limit is used, how many credits are left and when the window resets.
- **One monthly total.** Prices can be entered in USD, TRY, EUR, GBP, CAD, AUD, CHF or JPY. The total is in USD with a rounded equivalent in a second currency, and yearly plans count at their monthly price.
- **Renewal reminders.** A notification a chosen number of days before each plan renews.
- **Desktop widget.** Small, medium and large sizes in the macOS widget gallery.
- **Exchange rates.** Daily rates from the Turkish central bank, with an exchange-rate API as a fallback and a manual USD-to-TRY override.
- **Feedback from Settings.** One button opens a GitHub issue draft or copies basic diagnostics to review first.
