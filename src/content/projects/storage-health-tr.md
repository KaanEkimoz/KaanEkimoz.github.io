---
title: "Storage Health"
platform: PC
genres: ["macOS uygulaması", "Araç"]
year: 2026
duration: "Aralık 2026"
role: "Geliştirici"
description: "Tüm diski tarayan, neyin ne olduğunu ve en son ne zaman kullandığını açıklayan, neyi güvenle silebileceğini söyleyen bir Mac uygulaması. GitHub'da ücretsiz, imzalı ve Apple onaylı, kendini güncelliyor."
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
  - "../../assets/projects/storage-health/gallery/01-overview-tr.png"
  - "../../assets/projects/storage-health/gallery/02-projects-dark-tr.png"
  - "../../assets/projects/storage-health/gallery/03-safe-tr.png"
  - "../../assets/projects/storage-health/gallery/04-confirm-dark-tr.png"
  - "../../assets/projects/storage-health/gallery/05-settings-tr.png"
order: 10
lang: tr
---

Storage Health, macOS'in açıkta bıraktığı soruyu yanıtlıyor: Bu Mac'i ne dolduruyor ve neyi silebilirim? Tüm diski yaklaşık bir dakikada okuyor; projeleri, geliştirici araçlarını, yapay zekâ modellerini, uygulamaları, önbellekleri ve büyük dosyaları sade bir açıklamayla listeliyor. Kendi Mac'im eski Unity projeleri ve artık kullanmadığım araçlarla neredeyse dolmuştu; uygulamayı bunun için yaptım.

Her öğede ne olduğu, hangi uygulamanın ya da projenin oluşturduğu, en son ne zaman kullanıldığı, bunun nereden bilindiği ve silersen ne olacağı yazıyor. Üç düzey var: *Güvenli* olanlar kendiliğinden geri geliyor, *Önce bakın* olanların yerine yenisi konabiliyor, *Dikkat* olanlar ise tek kopya olabilir. Uygulama senin yerine hiçbir şey seçmiyor. Sildiklerin Çöp Sepeti'ne gidiyor ve tek tıkla geri konabiliyor.

Uygulama ücretsiz, kaynak kodu da MIT lisansıyla GitHub'da. İndirilen DMG benim Developer ID'mle imzalı ve Apple tarafından onaylı (notarized). Güncellemeler imzalı bir akıştan Sparkle ile geliyor. Tarama sonuçları Mac'ten çıkmıyor. İngilizce, Türkçe ve İspanyolca destekliyor.

Rakamlarla (24 Aralık 2026): M4 MacBook Air'de 42 saniyede 4,4 milyon dosya, yaklaşık 4.000 satır Swift ve C, 40 otomatik test. Kod Claude Code ile yazıldı; kararlar ve gerçekten dolu bir Mac'teki denemeler bana ait.

## Neler yapıyor

- **Projeye göre grupluyor.** Bir oyunun içe aktarma önbelleği, derlemeleri ve günlükleri bir arada duruyor; bırakılmış bir projeye tek seferde karar veriyorsun.
- **Uygulamaları kalıntısız kaldırıyor.** Uygulamanın ayarlarını, verilerini, önbelleklerini ve arka plan yardımcılarını listeliyor, seçtiklerini onunla birlikte Çöp Sepeti'ne taşıyor.
- **Artıkları buluyor.** Artık yüklü olmayan uygulama ve araçların verilerini gösteriyor.
- **Git worktree'lerini anlıyor.** Hangi değişikliklerin, commit'lerin ve yok sayılan dosyaların yalnızca o kopyada olduğunu söylüyor.
- **Klavyeyle çalışıyor.** Ok tuşları, Boşluk, Return ve ⌘⌫; yazı boyutu da ayarlanabiliyor.

## Gurur duyduğum kısımlar

- **Dürüst rakamlar.** APFS kopyaları ve sabit bağlantılar aynı yeri paylaşıyor; birini silmek bazen hiç yer açmıyor. Uygulama yalnızca gerçekten geri gelecek yeri sayıyor.
- **Bütün silme işi tek, küçük bir dosyada.** Her yol son anda yeniden kontrol ediliyor: taranan öğeyle aynı mı, kullanımda mı, bir bağlantının arkasında mı, korunan bir yerde mi.
- **Kaynağı belli "son kullanım".** macOS bu soruya tek bir yanıt vermiyor; uygulama her tarihin nereden geldiğini yazıyor.
