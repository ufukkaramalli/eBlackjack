# eBlackjack `e21` Urban Chrome Logo & TopBar Kimliği Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stitch MCP ile `eBlackjack` için mat siyah + krom `e21` urban/street-luxe logo varyantları üretmek, kullanıcı seçimi sonrası temiz vektörden tüm platform ikonlarını/filigranı oluşturmak ve `TopBar.vue` / `App.vue` marka sunumunu bu yeni kimliğe uyumlu hale getirmek.

**Architecture:** Önce Stitch MCP üzerinde yeni bir `eBlackjack` projesi açılıp 3 farklı urban krom `e21` varyantı üretilir ve kullanıcıya görsel olarak sunulur. Seçilen tasarımın geometrisi temiz vektör (`SVG`) kaynaklarına dönüştürülerek headless Chromium / `sips` ve saf Node `.ico` paketleyici ile `build/icon.png`, `resources/icon.png`, `build/icon.ico` ve şeffaf `src/renderer/src/assets/logo-mark.png` dosyalarına render edilir. Son adımda `TopBar.vue` marka rozeti/tipografisi ve `App.vue` masa filigranı krom kimliğe uyarlanıp derleme ve testlerle doğrulanır.

**Tech Stack:** Stitch MCP (`create_project`, `generate_screen_from_text`, `generate_variants`, `download_file`), SVG + Chrome Headless / macOS `sips` + Node.js ICO packer, Vue 3 + Tailwind CSS v4 + TypeScript, Vitest, `electron-vite`.

**Spec:** `docs/superpowers/specs/2026-12-03-eblackjack-e21-logo-design.md`

## Global Constraints
- Motif: Klişe iskambil sembolleri (maça/kupa/karo/sinek) olmadan **`e21`** urban/street-luxe monogramı.
- Renk paleti: Mat obsidyen/karbon siyahı (`#0A0C0F`) zemin + fırçalanmış/sıvı krom (`#F4F7FA`, `#C4CCD6`, `#6D7682`) metalik geçişler.
- Dosya yolları sabit kalmalı: `build/icon.png` (1024×1024 RGBA), `resources/icon.png` (512×512 RGBA), `build/icon.ico` (16/24/32/48/64/128/256px çoklu katman), `src/renderer/src/assets/logo-mark.png` (512×512 şeffaf RGBA).
- Oyun mekanikleri, kart/fiş görselleri, genel masa renk temaları (`Zümrüt`, `Bordo`, `Gece Mavisi`) ve modal bileşenleri değiştirilmeyecek.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız geçmeli.

## Review Focus
1. **16×16px okunabilirlik kaybı:** `build/icon.ico` en küçük katmanında ince çizgiler kaybolabilir — `e21` kontur kalınlığı ve negatif boşluklar 16px önizlemede doğrulanmalı (Task 2).
2. **Şeffaf arka plan sızıntısı (`logo-mark.png`):** `logo-mark.png` içinde mat siyah kutu veya opak köşe pikselleri kalırsa masa filigranı (`App.vue`) kare leke bırakır — köşe alfa kanalı `0` olarak doğrulanmalı (Task 2).
3. **Bozuk Windows `.ico` başlığı:** Yanlış byte-offset veya eksik boyut katmanı Windows kısayol ikonunu kırar — ICO dizin başlığı 7 katmanlı geçerli PNG-in-ICO olarak doğrulanmalı (Task 2).
4. **3 masa temasında filigran kontrastı:** Krom filigran `Zümrüt`, `Bordo` ve `Gece Mavisi` temalarında kartların okunurluğunu bozmadan görünür olmalı (Task 3).
5. **TopBar hizalama / CSP ihlali:** `index.html` CSP kuralı (`img-src 'self' data:`) ve dış font kısıtı yüzünden harici URL yüklenmemeli, sistem/yerel font stack ile `TopBar.vue` tek satırda taşmadan durmalı (Task 3).

---

### Task 1: Stitch Projesi ve 3 Urban Krom `e21` Varyantının Üretilmesi

**Files:**
- Scratch outputs (repo dışı): `<ArtifactDir>/scratch/stitch-variant-{1,2,3}.png` ve HTML/SVG çıktıları

**Interfaces:**
- Consumes: `docs/superpowers/specs/2026-12-03-eblackjack-e21-logo-design.md`
- Produces: Kullanıcı tarafından onaylanmış Stitch tasarım seçimi (ekran görüntüsü + varsa HTML/SVG vektör referansı)

- [ ] **Step 1: Stitch projesi oluştur**

`StitchMCP:create_project` aracını `{ "title": "eBlackjack e21 Brand Identity" }` ile çağır ve dönen `projectId` değerini kaydet.

- [ ] **Step 2: Ana `e21` Urban Chrome Marka Ekranını üret**

`StitchMCP:generate_screen_from_text` çağrısı ile `deviceType: "DESKTOP"` olarak mat obsidyen (`#0A0C0F`) zemin üzerinde fırçalanmış/sıvı krom **`e21`** monogramını gösteren, klasik maça/elmas klişelerinden arınmış, yüksek-moda street-luxe marka sayfası üret (büyük amblem + squircle uygulama ikonu önizlemesi + koyu arka planda şeffaf işaret).

- [ ] **Step 3: 3 farklı urban stil varyantı üret**

`StitchMCP:generate_variants` (veya gerekirse hedefli ekran üretimi) ile `variantCount: 3`, `creativeRange: "EXPLORE"` kullanarak 3 belirgin yön oluştur:
  1. Keskin geometrik stencil `e21` (Off-White / endüstriyel sokak çizgisi)
  2. Dinamik eğimli / street-tag kesimli krom `e21` (enerjik urban imza)
  3. Minimalist heykelimsi sıvı-krom `e21` (ultra-klas dark street-luxe)

- [ ] **Step 4: Varyant görsellerini ve HTML/SVG çıktılarını indir ve kullanıcıya sun**

`StitchMCP:download_file` ile ekran görüntüsü ve HTML çıktısını `<ArtifactDir>/scratch/` altına kaydet; görselleri `read_file` ile incele, kullanıcıya 3 varyantı özetleyip hangisiyle devam etmek istediğini sor ve onayını bekle.

---

### Task 2: Seçilen `e21` Tasarımından Vektör Kaynak ve Platform İkon Paketi Üretimi

**Files:**
- Modify: `build/icon.png` (1024×1024 RGBA)
- Modify: `resources/icon.png` (512×512 RGBA)
- Modify: `build/icon.ico` (16/24/32/48/64/128/256px 7-katmanlı ICO)
- Modify: `src/renderer/src/assets/logo-mark.png` (512×512 şeffaf RGBA)

**Interfaces:**
- Consumes: Task 1'de kullanıcının seçtiği Stitch `e21` varyantı
- Produces: Electron `main/index.ts`, `electron-builder.yml`, `TopBar.vue` ve `App.vue` tarafından doğrudan tüketilen 4 güncellenmiş görsel varlık

- [ ] **Step 1: Seçilen Stitch tasarımından iki temiz vektör SVG oluştur (scratch)**

`<ArtifactDir>/scratch/e21-app-icon.svg` (1024×1024 mat obsidyen `#0A0C0F` squircle + ince krom kenarlık + fırçalanmış krom `e21` monogramı) ve `<ArtifactDir>/scratch/e21-logo-mark.svg` (512×512 tamamen şeffaf zemin üzerinde saf krom `e21` monogramı, 16px'te bile okunabilir kalınlıkta) dosyalarını üret.

- [ ] **Step 2: Vektörleri yüksek çözünürlüklü PNG ve 7-katmanlı Windows ICO olarak render et**

Headless Chrome (`--headless --screenshot --default-background-color=00000000`) veya temiz rasterizer + macOS `sips` + saf Node.js PNG-in-ICO paketleyici (`<ArtifactDir>/scratch/build-icons.mjs`) ile şu dosyaları üret:
- `build/icon.png` (1024×1024 RGBA)
- `resources/icon.png` (512×512 RGBA)
- `src/renderer/src/assets/logo-mark.png` (512×512 RGBA, köşe pikselleri `alpha === 0`)
- `build/icon.ico` (7 katman: `16, 24, 32, 48, 64, 128, 256`)

- [ ] **Step 3: İkon boyutlarını, alfa kanalını, ICO katmanlarını ve 16px okunabilirliğini doğrula**

Run:
```bash
file build/icon.png resources/icon.png build/icon.ico src/renderer/src/assets/logo-mark.png
```
Expected:
- `build/icon.png`: `1024 x 1024`, `RGBA`
- `resources/icon.png`: `512 x 512`, `RGBA`
- `src/renderer/src/assets/logo-mark.png`: `512 x 512`, `RGBA`
- `build/icon.ico`: `MS Windows icon resource - 7 icons, 16x16 with PNG image data...`

Ardından Node doğrulama komutuyla `logo-mark.png` köşe alfa değerinin `0` olduğunu ve `build/icon.ico` içindeki 7 katman boyutunu teyit et; ayrıca `read_file` ile `build/icon.png`, `src/renderer/src/assets/logo-mark.png` ve 16px önizlemesini görsel olarak kontrol et.

- [ ] **Step 4: Task 2 değişikliklerini commit'le**

```bash
git add build/icon.png build/icon.ico resources/icon.png src/renderer/src/assets/logo-mark.png
git commit -m "feat(brand): replace app icons and logo mark with urban chrome e21 monogram"
```

---

### Task 3: `TopBar.vue` Marka Kimliği ve `App.vue` Filigran Uyumu + Tam Doğrulama

**Files:**
- Modify: `src/renderer/src/assets/main.css`
- Modify: `src/renderer/src/components/TopBar.vue:31-50`
- Modify: `src/renderer/src/App.vue:84-91`

**Interfaces:**
- Consumes: `src/renderer/src/assets/logo-mark.png` (Task 2 çıktısı)
- Produces: Krom/obsidyen urban marka rozeti + tipografi (`TopBar.vue`) ve 3 temaya uyumlu masa filigranı (`App.vue`)

- [ ] **Step 1: `src/renderer/src/assets/main.css` içine krom marka tipografi yardımcı sınıflarını ekle**

Harici font/URL kullanmadan (CSP uyumlu) yerel modern geometrik sans stack ile `.brand-wordmark` ve `.brand-chrome-badge` sınıflarını ekle:
- `.brand-wordmark`: sıkı tracking (`-0.02em`), koyu metalik/parlak krom lineer degrade metin (`#ffffff` → `#d5dce4` → `#9aa4b0`).
- `.brand-chrome-badge`: mat obsidyen zemin (`linear-gradient(145deg, #13161b 0%, #07090b 100%)`), ince krom çerçeve (`rgba(216, 224, 234, 0.28)`) ve iç ışık yansıması.

- [ ] **Step 2: `src/renderer/src/components/TopBar.vue` marka bloğunu güncelle**

Satır `31-50` arasındaki marka rozeti kutusunu altın-yeşil (`border-[#d9b466]/35 bg-[#0a1f16]/90`) yerine `.brand-chrome-badge` ile değiştir; `<h1>` içindeki `font-casino` (Georgia serif) yerine `.brand-wordmark` uygula ve `e` harfi + `Blackjack` ağırlık kontrastını urban street-luxe tonda kurgula. Üst barın geri kalanını (Shoe göstergesi, Kasa, Ses, İstatistikler, Ayarlar) değiştirme.

- [ ] **Step 3: `src/renderer/src/App.vue` masa ortası filigranını krom kimliğe uyarla**

Satır `84-91` arasındaki `logoMark` filigran yorumunu ve opaklığını (`opacity-[0.075] mix-blend-screen` + `drop-shadow` olmadan temiz gümüş etki) Zümrüt, Bordo ve Gece Mavisi zeminlerinde kartları bastırmadan dengeli görünecek şekilde ayarla.

- [ ] **Step 4: Tip kontrolü, birim testler ve üretim derlemesini çalıştır**

Run:
```bash
npm run typecheck && npm run test && npm run build
```
Expected: Tüm komutlar `exit code 0` ile geçer, TypeScript/Vue tip hatası ve Vitest test hatası olmaz.

- [ ] **Step 5: Task 3 ve doküman değişikliklerini commit'le**

```bash
git add src/renderer/src/assets/main.css src/renderer/src/components/TopBar.vue src/renderer/src/App.vue docs/superpowers/specs/2026-12-03-eblackjack-e21-logo-design.md docs/superpowers/plans/2026-12-03-eblackjack-e21-logo.md
git commit -m "feat(ui): align TopBar brand badge and table watermark with urban chrome e21 identity"
```
