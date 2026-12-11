---
title: "AI Usage Tracker"
platform: PC
genres: ["macOS uygulaması", "Araç"]
year: 2026
duration: "Kasım–Aralık 2026"
role: "Geliştirici"
description: "Yapay zekâ araçlarımın kullanım limitlerinden ne kaldığını, aboneliklerin ayda kaça geldiğini ve hangisinin ne zaman yenileneceğini gösteren bir menü çubuğu uygulaması ve masaüstü widget'ı. GitHub'da ücretsiz ve açık kaynak; imzalı, Apple onaylı ve uygulama içinden güncelleniyor."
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
  downloadNote: "macOS 14 ve üzeri"
category: product
published: false
icon: "../../assets/projects/ai-usage-tracker/icon.png"
coverImage: "../../assets/projects/ai-usage-tracker/cover-wide.webp"
coverSquare: "../../assets/projects/ai-usage-tracker/cover-square.webp"
gallery:
  - "../../assets/projects/ai-usage-tracker/gallery/01-panel.png"
  - "../../assets/projects/ai-usage-tracker/gallery/02-panel-dark.png"
order: 9
lang: tr
---

Aynı anda birkaç yapay zekâ aracına para ödüyorum ve her biri limitini başka bir yerde gösteriyor: birinde beş saatlik bir pencere, ötekinde haftalık limit, bir başkasında kredi bakiyesi. AI Usage Tracker hepsini Mac'in menü çubuğunda tek bir panelde topluyor. Hangi limitin dolmak üzere olduğunu ve ne zaman sıfırlanacağını gösteriyor, abonelikleri tek bir aylık toplamda birleştiriyor ve bir plan yenilenmeden önce haber veriyor.

Kullanım bilgisi, her aracın onu zaten tuttuğu yerden geliyor. Claude ve Codex'inki CLI oturumlarından, GitHub Copilot'unki GitHub CLI'dan, Antigravity'ninki açıkken yerel dil sunucusundan, ElevenLabs ve Meshy'ninki API anahtarıyla okunuyor. Higgsfield ve Google Flow gibi kullanım bilgisi vermeyen araçlarda kredi elle giriliyor. Fiyatlar ve yenilenme tarihleri Ayarlar'a bir kez yazılıyor.

Abonelik bilgileri Mac'te kalıyor. API anahtarları ve token'lar Anahtar Zinciri'nde duruyor; uygulama, masaüstü widget'ıyla küçük bir yerel özeti App Group üzerinden paylaşıyor. İndirilen DMG benim Developer ID'mle imzalı ve Apple tarafından onaylı (notarized), hem Apple silicon hem Intel'de çalışıyor; güncellemeler Sparkle ile geliyor. Arayüz İngilizce ve Türkçe, Mac'in diline uyuyor. Kod MIT lisanslı; kullanım entegrasyonlarının bir kısmı Peter Steinberger'in CodexBar projesine dayanıyor.

Rakamlarla (11 Aralık 2026): iki haftada 31 commit, yaklaşık 4.000 satır Swift, GitHub'da 0.1.0 ve 0.1.1 sürümleri.

## Neler yapıyor

- **Limitler tek bakışta.** Her araç için limitin ne kadarının kullanıldığı, kaç kredi kaldığı ve pencerenin ne zaman sıfırlanacağı.
- **Tek aylık toplam.** Fiyatlar USD, TRY, EUR, GBP, CAD, AUD, CHF ya da JPY olarak girilebiliyor. Toplam USD olarak, yanında ikinci bir para biriminde yuvarlanmış karşılığıyla görünüyor; yıllık planlar aylık tutarlarıyla sayılıyor.
- **Yenilenme hatırlatması.** Her plan yenilenmeden, senin seçtiğin kadar gün önce bildirim.
- **Masaüstü widget'ı.** macOS widget galerisinde küçük, orta ve büyük boy.
- **Döviz kurları.** Merkez Bankası'nın günlük kurları; o alınamazsa bir kur API'si devreye giriyor. USD/TRY kuru elle de girilebiliyor.
- **Ayarlar'dan geri bildirim.** Tek düğme GitHub'da bir issue taslağı açıyor ya da temel tanılama bilgilerini önce gözden geçirmen için kopyalıyor.
