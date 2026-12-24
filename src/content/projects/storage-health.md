---
title: "Storage Health"
platform: PC
genres: ["macOS app", "Utility"]
year: 2026
duration: "Dec 2026"
role: "Developer"
description: "A Mac app that scans the whole disk, explains what each thing is and when you last used it, and says what's safe to remove. Free on GitHub as a signed, notarized download that updates itself."
techStack:
  - "Swift"
  - "SwiftUI"
  - "C"
  - "Swift Package Manager"
  - "APFS / getattrlistbulk"
  - "Sparkle"
  - "Developer ID + notarization"
links:
  github: "https://github.com/KaanEkimoz/StorageHealth"
  download: "https://github.com/KaanEkimoz/StorageHealth/releases/latest/download/StorageHealth.dmg"
  downloadNote: "macOS 14+"
category: product
published: false
icon: "../../assets/projects/storage-health/icon.png"
coverImage: "../../assets/projects/storage-health/cover-wide.webp"
coverSquare: "../../assets/projects/storage-health/cover-square.webp"
gallery:
  - "../../assets/projects/storage-health/gallery/01-overview.png"
  - "../../assets/projects/storage-health/gallery/02-projects-dark.png"
  - "../../assets/projects/storage-health/gallery/03-safe.png"
  - "../../assets/projects/storage-health/gallery/04-confirm-dark.png"
  - "../../assets/projects/storage-health/gallery/05-settings.png"
order: 10
---

Storage Health answers the question macOS leaves open: what is actually filling this Mac, and what can go? It reads the whole disk in about a minute, then lists projects, developer tools, AI models, apps, caches and big files, each with a plain explanation. My own Mac was nearly full of old Unity projects and tools I'd stopped using, so I built it for that.

Every item says what it is, which app or project made it, when it was last used and how that's known, and what happens if you remove it. There are three levels: *Safe* comes back by itself, *Check first* can be replaced, and *Careful* may be the only copy. Nothing is selected for you, and removed things go to the Trash, where one click puts them back.

It's free, and its source code is on GitHub under the MIT license. The download is a DMG signed with my Developer ID and notarized by Apple. Updates come through Sparkle from a signed feed. Scan results stay on the Mac. The app ships in English, Turkish and Spanish.

In numbers (24 December 2026): 4.4 million files scanned in 42 seconds on an M4 MacBook Air, about 4,000 lines of Swift and C, and 40 automated tests. The code was written with Claude Code; the decisions and the testing on a real, very full Mac are mine.

## What it does

- **Groups by project.** A game's import cache, builds and logs sit together, so an abandoned project is one decision.
- **Uninstalls completely.** Lists an app's settings, data, caches and background helpers, and moves the ones you pick to the Trash with it.
- **Finds leftovers.** Shows data of apps and tools that are no longer installed.
- **Understands Git worktrees.** Says which edits, commits and ignored files exist only in that copy.
- **Works from the keyboard.** Arrows, Space, Return and ⌘⌫, plus an adjustable text size.

## Pieces I'm proud of

- **Honest numbers.** APFS clones and hard links share space, so deleting one copy may free nothing. The app counts only what really comes back.
- **One small file does all removal.** Every path is checked again at the last moment: same item as scanned, not in use, not behind a link, not in a protected place.
- **"Last used" with its source.** macOS has no single answer, so the app says where each date comes from.
