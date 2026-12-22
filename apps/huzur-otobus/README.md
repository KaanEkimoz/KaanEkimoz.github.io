# Huzur Otobüs

Tarabya Diyanet Gençlik Merkezi için mobil otobüs takip uygulaması.
[Canlı arayüz](https://kaanusta.dev/otobus/) GitHub Pages’te sunulur. Sayfa canlı veriyi kendi Worker’ımızdan (`olcum/`) alır. Worker varışları İETT’nin durak sayfasından (`iett.istanbul`), otobüs konumlarını ve tarifeyi İBB’nin açık veri servislerinden (`api.ibb.gov.tr/iett`) okur; ikisi de anahtar istemez ama başka sitelerin tarayıcı isteklerine kapalıdır (CORS yok), o yüzden sayfa onlara doğrudan gidemez. İBB’nin sunucusu Cloudflare’in yurt dışındaki veri merkezlerine cevap vermiyor (22 Aralık 2026’da Amsterdam’dan denendi; Cloudflare’in placement ayarı da Worker’ı Türkiye’ye taşımadı). Bu sürdükçe varışlar canlı gelir, harita konumsuz kalır ve yeni ölçüm yapılmaz. Aralık 2026’ya kadar kullanılan iett-middle artık API anahtarı istiyor (403).

## Kaynak ve çalışma şekli

- `src/page.html`: mobil arayüz, harita, yön ve tema seçimi, çıkış hesabı ve kayıtlı yürüyüş süresi.
- `src/worker.mjs`: sayfayı ve dosyalarını yerelde ve testlerde sunar; canlı sayfa bunu kullanmaz.
- `olcum/src/iett.js`: İETT ve İBB kaynaklarını okuyan kod.
- `src/sw.js`, `src/manifest.webmanifest`, `src/icon.svg`, `src/icon.png`: ana ekran ve tarayıcı bildirim dosyaları. Sistem bildirimleri kullanıcı iznine bağlıdır ve uygulama tamamen kapalıyken push gönderilmez.

## Derleme

Bu klasörde dış bağımlılık olmadan `npm run build && npm test` çalışır; Sites için çıktı `dist/server/index.js`. Worker’ı GitHub Pages’in statik yayımlamasından ayrı dağıtmak gerekir. `node build.mjs --pages <hedef>` yalnızca web arayüzünü, manifesti, servis çalışanını ve ikonları üretir. Portfolyonun `prebuild` komutu bu çıktıyı `public/otobus/` altına hazırlar. Üretilen dosyalar kaynak değildir.

Çıkış saati tahmini, listede görünen varış dakikasından yalnızca yürüyüş süresini (1–15 dk) çıkarır. Varış dakikası, ölçüm varsa aşağıdaki ölçüm Worker’ından, yoksa İETT’den gelir. Sarıyer yönünde 25A ve 25Y, Huzur’dan dört durak önce Hacıosman Metro’dan kalkar ve İETT canlı listesine ancak kalkışa yakın girer. Bu yüzden sayfa kalkış saatlerini (`/tarife`; hafta içi, cumartesi, pazar) çeker, kalkışa 4 dk yol ekler ve canlı listede olmayan otobüsleri “≈” ile gösterir. Hacıosman yönünde tarife yalnızca canlı liste boşsa devreye girer (ilk duraktan 25A için 27, 25Y için 33 dk; ölçülen ortalamalara yakın). Canlı veri hiç alınamazsa iki yönde de tarife görünür, yolda olması gereken otobüsler dahil, ve sayfa bunu yazar. Saatler alınamazsa sayfadaki 19 Aralık 2026 tarihli kopya kullanılır; resmî tatillerde gerçek sefer saatleri farklı olabilir. Kullanıcının adresi, GPS'i veya otobüs plakaları paylaşılmaz.

## Ölçüm Worker’ı (`olcum/`)

İETT’nin “x dk” tahmini o anki trafiği bilmiyor. `olcum/` klasöründeki Cloudflare Worker (`huzur-otobus-olcum`, D1 veritabanı `huzur-otobus-olcum`) 25A ve 25Y’nin GPS konumlarını iki dakikada bir kaydeder; ama yalnızca tarifeye göre Huzur’a gelmekte olan bir otobüs olabilecekse (kalkıştan 5 dk önce başlar; Hacıosman kalkışından sonra 35 dk, öbür yönde 25A için 50, 25Y için 65 dk sürer) ve hiçbir zaman 00:30–05:30 arasında değil. Ölçüm için İETT’nin dakikalarını çekmez; sayfa onları `/canli` ile alır. İETT’nin durak sayfası kapı numarası vermediği için sayfa, dakikaları Worker’ın tahminleriyle hat hat, sırayla ve toplam farkı en küçük olacak şekilde eşleştirir. Kaynaklar ortak kullanıldığı için istek sayısı bilerek düşük tutulur (ölçüm günde yaklaşık 1.060). Her konumu sayfadaki güzergâh çizgisine oturtup durağa kalan yol mesafesini hesaplar; otobüs durağa vardığında yaklaşma boyunca her noktadan durağa gerçekte kaç dakika sürdüğünü saklar. Sarıyer yönünde ayrıca tarifedeki Hacıosman kalkışından Huzur’a varışa kadar geçen süreyi tutar.

`/canli?durak=<durak>` o anki varışları ve konumları verir; her kaynağa, sayfa kaç kişide açık olursa olsun, yaklaşık 25 saniyede bir (Worker kopyası başına) ve yalnızca biri sayfaya bakarken gidilir. `/tarife` iki hattın kalkış saatlerini verir.

Sayfa `/tahmin?durak=<durak>` adresinden şunları alır:
- Yoldaki her otobüs için, aynı gün tipinde (hafta içi, cumartesi, pazar) ve aynı saatlerde son 35 günde ölçülen süreler, son bir saatte geçen otobüslerin süreleriyle harmanlanır.
- Hacıosman’da bekleyen otobüs için sıradaki kalkış saati ile ölçülen kalkış-varış süresi kullanılır.
- Planlı (≈) satırlar için 4 dk yerine ölçülen kalkış-varış süresi kullanılır.

Bir otobüs için ölçüm yoksa (konum gelmediğinde hiç yoktur) sayfa İETT’nin dakikasını geçmişteki sapmasına göre düzeltir: `/canli` satırlarındaki `usual`, 5–12 Aralık 2026’daki 15.121 karşılaştırmadan `olcum/correction.mjs` ile üretilen `olcum/src/correction.json` tablosundan gelir (durak, gün tipi, saat ve İETT’nin dediği dakikaya göre; en az iki ayrı günün verisi gerekir, bu yüzden pazar için düzeltme yok). Otobüs kaçırtmamak için sapmanın ortası değil %40’lık noktası kullanılır. Her günü diğer günlerin verisiyle sınayınca Hacıosman yönünde ortalama hata 2,5 dk’dan 2,2 dk’ya, 5 dk ve üzeri gecikme %12’den %9’a indi. Tablo sabittir, kendiliğinden güncellenmez. Düzeltme de yoksa İETT’nin dakikası olduğu gibi görünür. Ölçülen süre İETT’den 2 dk veya daha fazla farklıysa satırda “İETT tahmini N dk” notu çıkar. `/durum` kaç geçiş ölçüldüğünü gösterir. Ham konumlar 2 gün, ölçümler 120 gün tutulur; sayfayı kullananlarla ilgili hiçbir şey kaydedilmez.

```sh
cd olcum
npx -y wrangler@4 d1 migrations apply huzur-otobus-olcum --remote   # yeni migration varsa
npx -y wrangler@4 deploy
```

Yerel deneme: `npx -y wrangler@4 dev --test-scheduled` gerçek kaynaklarla çalışır; `--var IETT_SITE:http://127.0.0.1:<port> --var IBB_API:http://127.0.0.1:<port>` ile sahte bir sunucu verilebilir; `curl 'http://localhost:8787/__scheduled?cron=*+*+*+*+*'` bir çalıştırma tetikler. Testler: bu klasörde `npm test` (`olcum/*.test.mjs` dahil). Worker güzergâh çizgisini ve durak koordinatlarını deploy sırasında `src/page.html` içinden okur; güzergâh değişirse Worker’ı yeniden deploy et.

