# eBlackjack Architectural Chrome İskambil Kartları Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mevcut `e21` Architectural Chrome kimliğine uyumlu, Stitch destekli yeni kart arkası, özel geometrik vektör takım/pip sistemli ön yüz (`A`, `2–10`) ve 3 ana urban street-luxe karakterin siyah/kırmızı uyarlamalarından oluşan `J/Q/K` saray kartlarını (`DealerShoe` ve boş kart yuvası uyumuyla birlikte) `feat/urban-playing-cards` dalında inşa etmek.

**Architecture:** Önce mevcut Stitch projesinde (`eBlackjack e21 Brand Identity`, `12121704592677031829`) 3 Architectural Chrome kart konsepti üretilip kullanıcı seçimi alınır. Ardından saf TypeScript/SVG katmanıyla (`cardLayout.ts`, `SuitIcon.vue`, `CardBack.vue`, `CardFront.vue`) jilet keskinliğinde kart arkası, köşe indeksleri, `2–10` simetrik pip dizilimi ve `A` amblemi kodlanır; `J/Q/K` orta panelleri için 6 adet yerel optimize PNG illüstrasyon (`src/renderer/src/assets/cards/court-{j,q,k}-{dark,red}.png`) üretilip Vite statik import ile bağlanır. Son aşamada `DealerShoe.vue` ve `HandArea.vue` boş kart yuvası yeni obsidyen-krom dile uyarlanıp tüm tip, test ve görsel doğrulamalar çalıştırılır.

**Tech Stack:** Stitch MCP (`generate_screen_from_text`, `generate_variants`, `download_file`), `image-generator` subagent + macOS `sips`/headless render, Vue 3 + TypeScript + Tailwind CSS v4, Vitest, `electron-vite`.

**Spec:** `docs/superpowers/specs/2026-12-04-urban-playing-cards-design.md`

## Global Constraints
- Tasarım dili: Mevcut **`e21` Architectural Chrome** kimliği — mat obsidyen (`#0A0C0F`), `135°` fırçalanmış krom (`#F4F7FA`, `#C4CCD6`, `#6D7682`), `1px` krom çerçeve ve mimari ızgara/eksen detayları.
- Ön yüz renkleri: Soğuk galeri beyazı (`#F5F7FA` → `#ECEFF4`) zemin; `♠♣` için obsidyen siyah (`#0E1116`), `♥♦` için urban kırmızı (`#D11D3B`).
- Kart boyutları ve 3D çevirme korunmalı: normal `w-[86px] h-[124px] sm:w-[98px] sm:h-[140px]`, compact `w-[74px] h-[106px] sm:w-[82px] sm:h-[118px]`, `.card-scene` / `.card-inner.is-flipped` / `.card-face` davranışı bozulmamalı.
- Strict CSP (`src/renderer/index.html`): `default-src 'self'; img-src 'self' data:` — hiçbir harici URL veya uzak font eklenmemeli; tüm görseller yerel Vite statik import ile paketlenmeli.
- Oyun motoru (`src/shared/engine/`), fişler (`ChipTray.vue`, `ChipStack.vue`), `TopBar.vue`, modallar ve 3 masa çuhası renk teması (`emerald`, `burgundy`, `midnight`) değiştirilmemeli.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız (`exit code 0`) geçmeli.

## Review Focus
1. **Üst üste binen el (`-28px`/`-32px`) ve `compact` (`74×106px`) indeks okunabilirliği:** Sol üst köşe indeksi ve orta pip alanı birbiriyle çakışırsa split modda kartlar okunmaz — `cardLayout.test.ts` içinde pip koordinatları güvenli iç kutuda (`x ∈ [22, 78]`, `y ∈ [14, 86]`) sabitlenir.
2. **`10` çift haneli rütbe taşması:** `"10"` tek karakterli rütbelerden geniştir ve dar sol sütunda kayma yapabilir — `CardFront.vue` içinde `"10"` için sıkı tracking (`tracking-[-0.06em]`) uygulanır ve görsel olarak doğrulanır.
3. **`J/Q/K` illüstrasyon dosya/en-boy/renk bütünlüğü:** Bozuk en-boy oranı, aşırı dosya boyutu veya kırmızı/siyah takımlar arasında ayırt edilemeyen renkler saray kartlarını bozar — `src/shared/cardAssets.test.ts` 6 PNG'nin varlığını, `400×560` boyutunu, `<= 350 KB` bütçesini ve kırmızı/siyah renk ayrımını doğrular.
4. **3D kart çevirme (`faceUp: false → true`) kırılması:** `.card-face-back` içindeki `rotateY(180deg)` veya `backface-visibility: hidden` bozulursa krupiye kapalı kartı ters/şeffaf görünür — `PlayingCard.vue` ve `main.css` çevirme katmanı korunur.
5. **Eski lacivert-altın `♠` sızıntısı ve CSP ihlali:** `DealerShoe.vue` veya `HandArea.vue` boş slotu güncellenmezse eski Monte Carlo görünümü masada kalır; harici URL sızarsa CSP kırılır — `src/shared/cardAssets.test.ts` ilgili bileşenlerde harici URL ve eski `#17243b` arka yüz kalıntısı olmadığını doğrular.

---

### Task 1: Stitch Konsept Keşfi — 3 Architectural Chrome Kart Varyantı (Kullanıcı Seçimi)

**Files:**
- Scratch outputs (repo dışı): `<ArtifactDir>/scratch/card-concept-{base,1,2,3}.png`

**Interfaces:**
- Consumes: `docs/superpowers/specs/2026-12-04-urban-playing-cards-design.md`, Stitch project `12121704592677031829` (`eBlackjack e21 Brand Identity`)
- Produces: Kullanıcı tarafından onaylanmış 1 Architectural Chrome kart tasarımı yönü (arka yüz deseni + ön yüz çerçeve/`J-Q-K` karakter estetiği)

- [ ] **Step 1: Mevcut Stitch projesinde Architectural Chrome Kart Sistemi ekranı üret**

`StitchMCP:generate_screen_from_text` aracını `projectId: "12121704592677031829"`, `deviceType: "DESKTOP"` ile çağır; aynı sayfada şunları gösteren bir **eBlackjack Architectural Chrome Playing Card System** vitrin ekranı oluştur:
- Sol bölümde `e21` Architectural Chrome kart arkası (mat obsidyen `#0A0C0F`, `1px` krom kenarlık, ince mimari ızgara/eksen çizgileri, merkezde `135°` fırçalanmış krom `e21`).
- Sağ bölümde soğuk galeri beyazı (`#F5F7FA`) zeminli 5 kart ön yüz örneği: `A♠`, `10♥`, `J♠`, `Q♥`, `K♠` — keskin geometrik takım sembolleri, simetrik pip yerleşimi ve çift-yönlü Architectural Chrome urban street-luxe `J/Q/K` karakter portreleri.

- [ ] **Step 2: 3 farklı Architectural Chrome varyantı üret**

`StitchMCP:generate_variants` (veya hedefli 3 ekran çağrısı) ile `variantCount: 3`, `creativeRange: "REFINE"` kullanarak şu 3 mimari-krom yorumu üret:
1. **Architectural Grid & Specular Lockup** (ince mimari ızgara + köşe nişangâh/eksen çizgileri + merkezde `135°` fırçalanmış krom `e21`)
2. **Monolith Chamfered Frame** (pahlı/kesik köşeli çift `1px` krom çerçeve, güçlü obsidyen negatif alan ve simetrik `e21` odak)
3. **Blueprint Isometric Chrome** (ince `45°` mimari/izometrik krom kılavuz çizgileri, üst/alt teknik mikro-indeksler ve çerçeveli `e21` rozeti)

- [ ] **Step 3: Varyant görsellerini indir, incele ve kullanıcı onayını al**

`StitchMCP:download_file` ile 3 varyantın PNG ekran görüntülerini `<ArtifactDir>/scratch/card-concept-{1,2,3}.png` olarak kaydet, her birini `read_file` ile incele, 3 yönü kullanıcıya sun ve hangisiyle ilerleneceğini netleştirip onayını bekle.

---

### Task 2: Architectural Chrome Urban `J / Q / K` Saray Karakter İllüstrasyon Paketi (6 PNG)

**Files:**
- Create: `src/renderer/src/assets/cards/court-j-dark.png`
- Create: `src/renderer/src/assets/cards/court-j-red.png`
- Create: `src/renderer/src/assets/cards/court-q-dark.png`
- Create: `src/renderer/src/assets/cards/court-q-red.png`
- Create: `src/renderer/src/assets/cards/court-k-dark.png`
- Create: `src/renderer/src/assets/cards/court-k-red.png`
- Test: `src/shared/cardAssets.test.ts`

**Interfaces:**
- Consumes: Task 1'de kullanıcı tarafından seçilen Architectural Chrome stil yönü
- Produces: Vite statik import ile `CardFront.vue` tarafından tüketilen 6 adet `400×560` PNG (`court-{j,q,k}-{dark,red}.png`)

- [ ] **Step 1: Failing varlık doğrulama testini yaz (`src/shared/cardAssets.test.ts`)**

```ts
import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { inflateSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(__dirname, '../..')
const COURT_FILES = [
  'court-j-dark.png',
  'court-j-red.png',
  'court-q-dark.png',
  'court-q-red.png',
  'court-k-dark.png',
  'court-k-red.png'
] as const

describe('Architectural Chrome urban playing card assets', () => {
  it('ships all 6 J/Q/K court PNG assets at exact 400x560 portrait resolution within 350KB each', () => {
    for (const file of COURT_FILES) {
      const fullPath = resolve(ROOT, 'src/renderer/src/assets/cards', file)
      expect(existsSync(fullPath), `${file} exists`).toBe(true)
      const buf = readFileSync(fullPath)
      expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      // IHDR width & height
      expect(buf.readUInt32BE(16), `${file} width`).toBe(400)
      expect(buf.readUInt32BE(20), `${file} height`).toBe(560)
      expect(statSync(fullPath).size, `${file} byte budget`).toBeLessThanOrEqual(350 * 1024)
    }
  })

  it('gives red court cards noticeably warmer crimson saturation than dark obsidian counterparts', () => {
    for (const rank of ['j', 'q', 'k'] as const) {
      const darkRedness = measureRedDominance(resolve(ROOT, `src/renderer/src/assets/cards/court-${rank}-dark.png`))
      const redRedness = measureRedDominance(resolve(ROOT, `src/renderer/src/assets/cards/court-${rank}-red.png`))
      expect(redRedness, `court-${rank}-red red dominance`).toBeGreaterThan(darkRedness + 8)
    }
  })
})
```
(`measureRedDominance` yardımcısı PNG IDAT'ını `inflateSync` ile açıp tüm piksellerdeki ortalama `max(0, R - (G + B) / 2)` değerini hesaplar — `colorType` 2 RGB veya 6 RGBA destekler.)

- [ ] **Step 2: Testin beklenen şekilde başarısız olduğunu doğrula**

Run: `npx vitest run src/shared/cardAssets.test.ts`
Expected: FAIL (`court-j-dark.png exists` false)

- [ ] **Step 3: 6 tutarlı Architectural Chrome urban `J/Q/K` illüstrasyonunu üret ve `400×560` PNG olarak normalize et**

`image-generator` subagent'ı kullanarak (Task 1'de seçilen yönle tutarlı ortak art-direction prompt'uyla) 3 ana çift-yönlü (ayna kompozisyonlu, yüksek kontrastlı editoryal street-luxe iskambil saray kartı) karakteri hem siyah (`dark`: mat obsidyen `#0E1116` + `135°` fırçalanmış krom, soğuk galeri beyazı `#F5F7FA` zemin) hem kırmızı (`red`: urban crimson `#D11D3B` + obsidyen + krom, `#F5F7FA` zemin) varyantlarıyla üret:
- `J`: Keskin kesimli techwear/kapüşonlu urban şövalye + geometrik krom vizör/yaka detayı (kart metni/sayısı olmadan saf orta saray illüstrasyonu).
- `Q`: Mimari yüksek-moda street-luxe kraliçe + keskin geometrik krom taç ve yapılandırılmış palto silüeti.
- `K`: Heykelsi keskin hatlı urban kral + `45°` pahlı krom taç ve mimari streetwear silüeti.

Üretilen ham görselleri `<ArtifactDir>/scratch/` altında kontrol edip `sips` veya headless Chrome canvas scripti (`<ArtifactDir>/scratch/normalize-court-art.mjs`) ile tam `400×560` (`5:7`) çerçeveye temiz biçimde kırpıp optimize et (her biri `<= 350 KB`), `src/renderer/src/assets/cards/court-{j,q,k}-{dark,red}.png` konumlarına kaydet ve her 6 görseli `read_file` ile görsel kalite/tutarlılık açısından doğrula.

- [ ] **Step 4: Varlık testlerinin geçtiğini doğrula**

Run: `npx vitest run src/shared/cardAssets.test.ts`
Expected: PASS (2 tests passed)

- [ ] **Step 5: Task 2 çıktısını commit'le**

```bash
git add src/renderer/src/assets/cards src/shared/cardAssets.test.ts
git commit -m "feat(cards): add Architectural Chrome urban J/Q/K court artwork assets"
```

---

### Task 3: Saf Vektör Kart Düzeni & Geometrik Takım Sembolü Modülü (`cardLayout.ts` + `SuitIcon.vue`)

**Files:**
- Create: `src/renderer/src/components/cardLayout.ts`
- Create: `src/renderer/src/components/SuitIcon.vue`
- Test: `src/renderer/src/components/cardLayout.test.ts`

**Interfaces:**
- Consumes: `Card`, `Rank`, `Suit` from `@shared/types`
- Produces:
  - `PipPosition`: `{ x: number; y: number; inverted: boolean }`
  - `CourtArtKey`: `'j-dark' | 'j-red' | 'q-dark' | 'q-red' | 'k-dark' | 'k-red'`
  - `getPipLayout(rank: Rank): PipPosition[]`
  - `getSuitColorTone(suit: Suit): 'dark' | 'red'`
  - `getCourtArtKey(rank: Rank, suit: Suit): CourtArtKey | null`
  - `SUIT_SVG_PATHS: Record<Suit, string>`
  - `SuitIcon.vue` props: `{ suit: Suit; class?: string }`

- [ ] **Step 1: Failing birim testlerini yaz (`src/renderer/src/components/cardLayout.test.ts`)**

Test edilmesi gereken sözleşmeler:
- `getPipLayout` her sayı kartı için (`'2'`..`'10'`) tam olarak sayısal değer kadar pip döndürür (`2`→2, ..., `10`→10); `'A'`, `'J'`, `'Q'`, `'K'` için `[]` döndürür.
- Tüm pip koordinatları köşe indeksleriyle çakışmayan güvenli iç kutudadır: `x >= 22 && x <= 78` ve `y >= 14 && y <= 86`.
- Tüm sayı kartlarında alt yarıdaki pip'ler (`y > 55`) `inverted: true`, üst yarıdakiler (`y < 45`) `inverted: false` olur ve yatay simetri korunur (`x` ve `100 - x` eşleşir).
- `getSuitColorTone('spades') === 'dark'`, `'clubs' === 'dark'`, `'hearts' === 'red'`, `'diamonds' === 'red'`.
- `getCourtArtKey` tüm 12 saray kartı için doğru `'j-dark' | 'j-red' | 'q-dark' | 'q-red' | 'k-dark' | 'k-red'` anahtarını, diğer tüm rütbeler (`A`, `2–10`) için `null` döndürür.
- `SUIT_SVG_PATHS` 4 takımın tamamı için boş olmayan SVG path string'i içerir.

- [ ] **Step 2: Testin başarısız olduğunu doğrula**

Run: `npx vitest run src/renderer/src/components/cardLayout.test.ts`
Expected: FAIL (`Cannot find module './cardLayout'`)

- [ ] **Step 3: `src/renderer/src/components/cardLayout.ts` ve `src/renderer/src/components/SuitIcon.vue` dosyalarını implemente et**

- `cardLayout.ts`: Gerçek iskambil standartlarına uygun 2–10 pip koordinat haritasını (sütunlar `x = 28 / 50 / 72`, satırlar `y = 18 / 34 / 50 / 66 / 82`, 7/8/9/10 için geleneksel orta pip yükseklikleri `28 / 38 / 62 / 72`) ve Architectural Chrome çizgisine uygun keskin geometrik `SUIT_SVG_PATHS` (`viewBox="0 0 24 24"`) path'lerini tanımla.
- `SuitIcon.vue`: `suit: Suit` prop'u alır, `aria-hidden="true"`, `fill="currentColor"` ile `<svg viewBox="0 0 24 24">` içinde `SUIT_SVG_PATHS[props.suit]` render eder.

- [ ] **Step 4: Testlerin ve tip kontrolünün geçtiğini doğrula**

Run: `npx vitest run src/renderer/src/components/cardLayout.test.ts && npm run typecheck`
Expected: PASS (exit code 0)

- [ ] **Step 5: Task 3 çıktısını commit'le**

```bash
git add src/renderer/src/components/cardLayout.ts src/renderer/src/components/SuitIcon.vue src/renderer/src/components/cardLayout.test.ts
git commit -m "feat(cards): add geometric suit icons and authentic 2-10 pip layout module"
```

---

### Task 4: `CardBack.vue`, `CardFront.vue`, `PlayingCard.vue` ve `main.css` Architectural Chrome Yenilemesi

**Files:**
- Create: `src/renderer/src/components/CardBack.vue`
- Create: `src/renderer/src/components/CardFront.vue`
- Modify: `src/renderer/src/components/PlayingCard.vue:1-101`
- Modify: `src/renderer/src/assets/main.css:111-173`

**Interfaces:**
- Consumes: `cardLayout.ts`, `SuitIcon.vue`, `src/renderer/src/assets/logo-mark.png`, `src/renderer/src/assets/cards/court-{j,q,k}-{dark,red}.png`
- Produces: Mevcut `PlayingCard.vue` public API'si (`card: Card`, `compact?: boolean`) birebir korunarak tamamen yenilenmiş Architectural Chrome ön/arka yüz

- [ ] **Step 1: `src/renderer/src/assets/main.css` içindeki kart yüzü ve arka desen sınıflarını güncelle**

`main.css:111-173` aralığında `.card-scene`, `.card-inner`, `.card-inner.is-flipped`, `.card-face` 3D flip mekanizmasını **dokunmadan** koru; aşağıdakileri Architectural Chrome diline geçir:
- `.card-face-front`: Soğuk galeri beyazı mat kâğıt (`linear-gradient(160deg, #fafbfd 0%, #f1f4f8 58%, #e6ebf1 100%)`), ince gümüş-çelik sınır (`1px solid rgba(15, 19, 25, 0.22)`), keskin masa gölgesi ve üst iç ışık.
- `.card-face-back`: `transform: rotateY(180deg)` korunur; mat obsidyen zemin (`#0a0c0f`), ince `2px` soğuk galeri beyazı dış kart kenarı (`#eef1f5`) ve keskin gölge.
- `.card-back-pattern`: Eski lacivert `#16233a` ve altın `#d9b466` çapraz çizgileri tamamen kaldır; Task 1'de seçilen Architectural Chrome desenine uygun mat obsidyen `#0a0c0f` üzerinde ince gümüş-krom mimari ızgara/çizgi deseni (`rgba(196, 204, 214, 0.14)`) tanımla (bu sınıf `DealerShoe.vue` tarafından da kullanılır).
- `.card-rank-font`: Harici font olmadan yerel geometrik sans stack (`'Space Grotesk', 'SF Pro Display', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`) ve sıkı geometrik tracking.

- [ ] **Step 2: `src/renderer/src/components/CardBack.vue` bileşenini oluştur**

Task 1'de seçilen Architectural Chrome varyantını `compact?: boolean` prop'uyla tam ölçeklenen saf SVG + `logoMark` olarak uygula:
- Mat obsidyen zemin (`#0A0C0F`) + ince mimari ızgara katmanı (`.card-back-pattern`),
- `1px` fırçalanmış krom dış/iç mimari çerçeve + `45°` köşe nişangâh/pah çizgileri,
- Merkezde `135°` krom parlaklık hissini koruyan `e21` monogramı (`logo-mark.png` + ince krom eksen çizgisi), üst/alt simetrik mikro-çizgi aksanı.

- [ ] **Step 3: `src/renderer/src/components/CardFront.vue` bileşenini oluştur**

Props: `{ card: Card; compact?: boolean }`.
- Renk tonu: `getSuitColorTone(card.suit) === 'red' ? 'text-[#d11d3b]' : 'text-[#0e1116]'`.
- **Sol üst & sağ alt (180° ters) indeksler:** `w-[18px] sm:w-[20px]` (compact `w-[15px]`) dar ve yüksek kontrastlı köşe sütunu — `"10"` rütbesinde `tracking-[-0.08em]` ile taşma önlenir; altında keskin `<SuitIcon />` bulunur. Böylece `HandArea.vue`'daki `-28px`/`-32px` bindirmede rütbe + takım her zaman tam görünür.
- **İç mimari çerçeve:** İnce `1px` gümüş-krom çerçeveli orta alan (`inset-x-[17px] inset-y-[10px]` / compact `inset-x-[14px] inset-y-[8px]`), köşelerde hafif mimari kayıt çizgileri.
- **Sayı kartları (`2–10`):** `getPipLayout(card.rank)` ile her pip mutlak `%` koordinatında (`left: ${pip.x}%`, `top: ${pip.y}%`, `-translate-x-1/2 -translate-y-1/2`, `pip.inverted ? 'rotate-180' : ''`) `<SuitIcon />` olarak yerleşir.
- **As (`A`):** Merkezde büyük keskin `<SuitIcon />` etrafında Architectural Chrome geometrik elmas/çerçeve vurgusu; `A♠` için özel `e21` mikro-mührü ve fırçalanmış krom vurgu halkası.
- **Saray kartları (`J`, `Q`, `K`):** `getCourtArtKey(card.rank, card.suit)` ile statik import edilen 6 `court-{j,q,k}-{dark,red}.png` görselinden eşleşeni pahlı/ince krom çerçeveli iç pencerede `object-cover` olarak gösterir; köşe indeksleriyle çakışmaz.

- [ ] **Step 4: `src/renderer/src/components/PlayingCard.vue` bileşenini yeni ön/arka bileşenlere bağla**

`PlayingCard.vue` içinde mevcut props (`card`, `compact`), `sizeClass`, `.card-scene`, `.card-inner`, `:class="{ 'is-flipped': !card.faceUp }"` yapısını koruyarak ön yüzü `<CardFront :card="card" :compact="compact" />`, arka yüzü `<CardBack :compact="compact" />` ile değiştir.

- [ ] **Step 5: Tip kontrolü, testler ve derlemeyi doğrula**

Run: `npm run typecheck && npm run test && npm run build`
Expected: PASS (exit code 0)

- [ ] **Step 6: Task 4 çıktısını commit'le**

```bash
git add src/renderer/src/assets/main.css src/renderer/src/components/CardBack.vue src/renderer/src/components/CardFront.vue src/renderer/src/components/PlayingCard.vue
git commit -m "feat(cards): redesign PlayingCard front and back in Architectural Chrome style"
```

---

### Task 5: Masa Uyumu (`DealerShoe.vue`, `HandArea.vue`) + Regresyon Testi & Görsel Doğrulama

**Files:**
- Modify: `src/renderer/src/components/DealerShoe.vue:24-54`
- Modify: `src/renderer/src/components/HandArea.vue:152-160`
- Modify: `src/shared/cardAssets.test.ts`

**Interfaces:**
- Consumes: `main.css` (`.card-back-pattern`), `src/renderer/src/assets/logo-mark.png`
- Produces: Eski lacivert/altın `♠` kalıntısı olmayan bütünsel Architectural Chrome kart & masa deneyimi

- [ ] **Step 1: `src/shared/cardAssets.test.ts` içine eski kart kalıntısı ve CSP koruma testlerini ekle**

`DealerShoe.vue`, `PlayingCard.vue`, `CardBack.vue`, `CardFront.vue`, `HandArea.vue` boş slotu ve `main.css` içinde:
- Eski lacivert kart arka rengi (`#17243b`, `#16233a`) bulunmadığını,
- Harici ağ URL'si (`http://`, `https://`) bulunmadığını doğrulayan test ekle.

- [ ] **Step 2: Testin başarısız olduğunu doğrula (DealerShoe hâlâ `#17243b` içeriyor)**

Run: `npx vitest run src/shared/cardAssets.test.ts`
Expected: FAIL (`DealerShoe.vue` içinde `#17243b` bulundu)

- [ ] **Step 3: `DealerShoe.vue` ve `HandArea.vue` boş kart yuvasını Architectural Chrome dile uyarla**

- `DealerShoe.vue`: Mini kart katmanlarını `border-[#c4ccd6]/40 bg-[#0a0c0f]` + `.card-back-pattern` olarak güncelle; shoe gövde kenar çizgisini `border-[#c4ccd6]/25` + ince krom alt vurguya çek, kırmızı cut-card şeridini koru.
- `HandArea.vue:152-160`: Boş kart yuvasındaki klasik altın `♠` yerine ince krom kesik çerçeve (`border-[#c4ccd6]/20 bg-black/15`) içinde düşük opaklıklı `logoMark` (`e21`) yerleştir.

- [ ] **Step 4: Tüm doğrulama komutlarını çalıştır**

Run: `npm run typecheck && npm run test && npm run build`
Expected: Tüm testler ve build hatasız (`exit code 0`).

- [ ] **Step 5: Canlı önizleme / görsel doğrulama yap**

Uygulamayı veya Vite renderer dev önizlemesini çalıştırıp (normal el, split `compact` el, kapalı krupiye kartı, `A♠`, `10♥`, `J/Q/K` siyah & kırmızı kartlar ve 3 tema: Zümrüt, Bordo, Gece Mavisi) ekran görüntüsü / görsel kontrol ile köşe indeksi okunabilirliği, pip simetrisi, saray kartı çerçevesi ve arka yüz keskinliğini doğrula.

- [ ] **Step 6: Task 5 çıktısını commit'le**

```bash
git add src/renderer/src/components/DealerShoe.vue src/renderer/src/components/HandArea.vue src/shared/cardAssets.test.ts
git commit -m "feat(ui): align DealerShoe and empty card slot with Architectural Chrome cards"
```
