---
title: "Vowline"
platform: Mobile
genres: ["Android uygulaması", "Launcher"]
year: 2026
duration: "Kasım–Aralık 2026"
role: "Geliştirici"
description: "Ana ekranı bir saate ve gerçekten kullandığın birkaç uygulamaya indiren bir Android launcher. Uygulama ve site engelleri, seçtiğin tarihe kadar kilitlenebiliyor. Google Play'de."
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
coverImage: "../../assets/projects/vowline/cover-wide-tr.webp"
coverSquare: "../../assets/projects/vowline/cover-square-tr.webp"
gallery:
  - "../../assets/projects/vowline/gallery/01-home-tr.webp"
  - "../../assets/projects/vowline/gallery/02-block-tr.webp"
  - "../../assets/projects/vowline/gallery/03-shortcuts-tr.webp"
  - "../../assets/projects/vowline/gallery/04-glass-tr.webp"
  - "../../assets/projects/vowline/gallery/05-profiles-tr.webp"
  - "../../assets/projects/vowline/gallery/06-settings-tr.webp"
  - "../../assets/projects/vowline/gallery/07-bedtime-tr.webp"
  - "../../assets/projects/vowline/gallery/08-week-tr.webp"
video:
  src: "/videos/vowline-tr.mp4"
  poster: "../../assets/projects/vowline/video-poster-tr.webp"
order: 11
lang: tr
---

Vowline telefonun ana ekranını sakinleştiriyor: bir saat, tarih ve duvar kâğıdının üstünde düz yazıyla en fazla sekiz uygulama. Geri kalan her şey için yukarı kaydırıp yazmaya başlaman yeterli. Arkasında da uzak durmak istediğin uygulamalar, siteler ve kelimeler için bir engelleyici var.

Engelleyiciyi farklı kılan şey kilidi. Bir bitiş tarihi seçiyorsun ve Vowline o güne kadar engeli ne kapatıyor ne de kısaltıyor. İstersen bir uygulamanın yalnızca kısa video akışını da engelleyebiliyorsun: YouTube açılıyor, Shorts açılmıyor.

Ana ekran ücretsiz. Engelleme, yetişkin filtresi ve odak oturumları Vowline Pro'da: 7 gün ücretsiz, sonrasında tek ödeme, abonelik yok. Hesap, sunucu, reklam ve analitik de yok.

Rakamlarla (31 Aralık 2026): yaklaşık 22.500 satır Kotlin, 78 otomatik test ve 12 dil. Android 7.0 ve üzerinde çalışıyor. Kod Claude Code ile yazıldı, ürün kararları bana ait.

## Neler yapıyor

- **Sakin bir ana ekran.** Farklı saat görünümleri, yaklaşan etkinlikler, adımlar ve yeni mesajlar bir bakışta görünüyor. Widget'ların ayrı bir sayfası var.
- **Saate, yere ya da Wi-Fi'ye göre engelliyor.** İş, ders ve uyku için hazır profiller var. Dakikaya ya da açma sayısına göre sınır da koyabiliyorsun.
- **Daha az bölüyor.** Dikkat dağıtan uygulamalardan önce kısa bir duraklama giriyor, bildirimler seçtiğin saatlerde geliyor. Giriş kodları beklemiyor.
- **Geceleri sessizleşiyor.** Uyku modu ve gri tonlama var.
- **Geriye bakıyor.** Ekran süreni, haftanın ve yılının kısa bir özetini gösteriyor.

## Gurur duyduğum kısımlar

- **Saati değiştirmek kilidi açmıyor.** Vowline gerçek saati ağdan kontrol ediyor; telefonun tarihini ileri almak engeli erken bitirmiyor.
- **İki ayrı erişilebilirlik hizmeti.** Biri engellemeyi yapıyor. Diğeri yalnızca iki kez dokununca ekranı kapatıyor ve hiçbir şey okumuyor. İkisi de isteğe bağlı, ekrandaki yazılar hiç kaydedilmiyor.
- **Mağaza görselleri uygulamanın kendisinden çıkıyor.** Bir betik, gerçek ekranları her dilde çizip çerçeveye yerleştiriyor; on iki dilin görselleri birlikte yenilenebiliyor.
