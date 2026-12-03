# eBlackjack — `e21` Urban Chrome Logo & Üst Bar Kimliği Tasarımı

**Tarih:** 2026-12-03  
**Kapsam:** Küçük ölçekli marka/kimlik yenileme (Stitch logo tasarımı + ikon/filigran paketi + TopBar marka uyumu)

## Amaç ve Neden
Mevcut fırçalanmış altın maça + elmas logosu klasik ve klişe bir blackjack görünümü veriyor. **eBlackjack** markasına özgü, iskambil klişelerinden kopan, **klas ama sokak kültürünü yansıtan (urban / street-luxe)** ayırt edici bir **`e21`** görsel kimliği oluşturmak istiyoruz.

## Hedefler, Kapsam Dışı ve Anti-Hedefler
- **Hedefler:**
  - Stitch üzerinde **`e21`** monogramı için 3 farklı urban/street-luxe varyant üretmek ve kullanıcı seçimiyle final tasarımı belirlemek.
  - Renk paletini **mat siyah (obsidyen/karbon) + krom (fırçalanmış/sıvı gümüş-krom)** olarak kurgulamak.
  - Seçilen tasarımı vektör (`SVG`) hassasiyetinde tüm platform ikonlarına (`build/icon.png` 1024×1024, `resources/icon.png` 512×512, `build/icon.ico` 16–256px çoklu katman) ve şeffaf arka planlı uygulama içi markaya (`src/renderer/src/assets/logo-mark.png`) aktarmak.
  - `TopBar.vue` içindeki marka rozeti ve `eBlackjack` başlık tipografisini yeni urban krom kimliğe uyumlu hale getirmek; `App.vue` masa ortası filigranının 3 temada (Zümrüt, Bordo, Gece Mavisi) temiz görünmesini sağlamak.
- **Kapsam Dışı:** Oyun mekanikleri, kart/fiş tasarımı, genel masa renk temaları (`main.css` tema paletleri) ve modal bileşenleri değiştirilmeyecek.
- **Anti-Hedefler:** Maça/kupa/karo/sinek gibi klişe kumarhane sembolleri kullanmak; 16×16px görev çubuğu boyutunda okunmaz hale gelen aşırı karmaşık graffiti detayları; "klas" çizgiyi bozan ucuz neon/clipart görünümü.

## Kısıtlar
- İkon dosyaları `electron-builder.yml` ve `src/main/index.ts` yollarıyla birebir uyumlu kalmalı (`build/icon.png`, `build/icon.ico`, `resources/icon.png`).
- `logo-mark.png` şeffaf arka planlı olmalı ve hem 36×36px üst bar rozetinde hem 300×300px masa ortası filigranında (`mix-blend-screen`) keskin durmalı.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız geçmeli.

## Değerlendirilen Yaklaşımlar
1. **Stitch'te 3 Urban Varyant + Temiz Vektör (`SVG`) Export (Sadece İkon/Logo):** Her boyutta jilet gibi keskin çıktı verir; ancak `TopBar.vue` içindeki klasik Georgia serif başlıkla görsel stil çatışması kalır.
2. **Stitch Görselinden Doğrudan Raster Kırpma + Maskeleme:** Zengin 3D/doku detaylarını korur; fakat `16px` ikon ve şeffaf masa filigranında kenar kalitesi zayıflar.
3. **Stitch'te 3 Urban Varyant + Temiz Vektör Export + TopBar Marka Uyumu *(Seçilen Yaklaşım)*:** Kullanıcı tarafından seçildi. Hem tüm ikon/filigran boyutlarında maksimum keskinlik sağlar hem de üst bardaki `eBlackjack` başlığı ile yeni `e21` urban krom monogramı arasında bütünsel bir marka kimliği kurar.

## Kararlaştırılan Detaylar
- **Ana Motif:** `e21` monogramı (sokak tarzı / street-luxe karakter, yüksek okunurluk).
- **Palet:** Mat siyah (`#0A0C0F` / karbon siyahı) zemin + krom (`#F4F7FA` parlak vurgu, `#C4CCD6` fırçalanmış krom, `#6D7682` koyu çelik gölge).
- **Tasarım Aracı:** Stitch MCP üzerinden yeni bir `eBlackjack` projesi açılıp 3 farklı urban `e21` varyantı üretilecek; uygulama dosyalarına entegrasyon öncesinde kullanıcı favori varyantı seçecek.

## Uygulayıcıya Bırakılanlar (Bizim Önerilerimiz)
- Stitch'te üretilecek 3 varyantın stil dağılımı: (1) Keskin geometrik stencil `e21`, (2) Eğimli/street-tag enerjili monogram `e21`, (3) Minimalist yüksek-moda street-luxe `e21`.
- Seçilen varyanttan SVG → PNG/ICO üretim araç zinciri (mevcut ortamda Node/Python/macOS `sips` / `sharp` / tarayıcı render hangisi en temiz vektör çıktıyı veriyorsa).
- `TopBar.vue` rozet çerçevesinin ve `eBlackjack` yazısının krom/obsidyen uyumlu ince CSS detayları.
