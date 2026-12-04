# Huzur Otobüs

Tarabya Diyanet Gençlik Merkezi için mobil otobüs takip uygulaması.
[Canlı arayüz](https://kaanusta.dev/otobus/) GitHub Pages’te sunulur. İETT varış tahminleri ve konum verilerinin aracısı olan HTTP API, ayrı bir Cloudflare Worker olarak [mevcut Sites adresinde](https://huzur-otobus.slopedleaf129.chatgpt.site/) çalışır.

## Kaynak ve çalışma şekli

- `src/page.html`: mobil arayüz, harita, yön ve tema seçimi, çıkış hesabı ve kayıtlı yürüyüş süresi.
- `src/worker.mjs`: tahmin ve GPS verilerini okur, yönü filtreler ve sayfayı yerel veya Sites üzerinde sunabilir.
- `src/sw.js`, `src/manifest.webmanifest`, `src/icon.svg`, `src/icon.png`: ana ekran ve tarayıcı bildirim dosyaları. Sistem bildirimleri kullanıcı iznine bağlıdır ve uygulama tamamen kapalıyken push gönderilmez.

## Derleme

Bu klasörde dış bağımlılık olmadan `npm run build && npm test` çalışır; Sites için çıktı `dist/server/index.js`. Worker’ı GitHub Pages’in statik yayımlamasından ayrı dağıtmak gerekir. `node build.mjs --pages <hedef>` yalnızca web arayüzünü, manifesti, servis çalışanını ve ikonları üretir. Portfolyonun `prebuild` komutu bu çıktıyı `public/otobus/` altına hazırlar. Üretilen dosyalar kaynak değildir.

Varışlar İETT’den, araç konumları bağımsız iett-middle aracısından gelir. Çıkış saati tahmini varıştan yalnızca yürüyüş süresini (1–15 dk) çıkarır; GPS verisi süre hesabını değiştirmez. Sarıyer yönünde 25A ve 25Y, Huzur’dan dört durak önce Hacıosman Metro’dan kalkar ve İETT canlı listesine ancak kalkışa yakın girer. Bu yüzden sayfa, iett-middle üzerinden İETT kalkış saatlerini (hafta içi, cumartesi, pazar) çeker, kalkışa 4 dk yol ekler ve canlı listede olmayan otobüsleri “≈” ile gösterir. Saatler alınamazsa sayfadaki 4 Aralık 2026 tarihli kopya kullanılır; resmî tatillerde gerçek sefer saatleri farklı olabilir. Kullanıcının adresi, GPS'i veya otobüs plakaları paylaşılmaz.
