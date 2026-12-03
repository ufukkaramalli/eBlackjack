# eBlackjack — Urban Chrome İskambil Kartları (Arka & Ön Yüz) Tasarımı

**Tarih:** 2026-12-04  
**Kapsam:** Küçük-orta ölçekli görsel bileşen yenilemesi (Stitch konsept keşfi + vektör kart sistemi + illüstrasyonlu urban `J/Q/K` karakter paketi + `DealerShoe` / boş kart yuvası uyumu)

## Amaç ve Neden
Mevcut iskambil kartları ([PlayingCard.vue](file:///Users/ufukkaramalli/Documents/GitHub/electron-blackjack/src/renderer/src/components/PlayingCard.vue), [main.css](file:///Users/ufukkaramalli/Documents/GitHub/electron-blackjack/src/renderer/src/assets/main.css), [DealerShoe.vue](file:///Users/ufukkaramalli/Documents/GitHub/electron-blackjack/src/renderer/src/components/DealerShoe.vue)) hâlâ eski klasik Monte Carlo kimliğini taşıyor: arka yüzde lacivert-altın çapraz kafes ve `♠` madalyonu, ön yüzde sıcak krem zemin üzerinde tek düz sembollü `2–10` kartları ve yalnızca çerçeveli harf gösteren `J/Q/K` kartları. Bu görünüm, uygulamanın mevcut **`e21` Architectural Chrome (Architectural Street-Luxe)** marka kimliğiyle çelişiyor.

Hedefimiz; Stitch'teki `eBlackjack e21 Brand Identity` projesinde tanımlı **Architectural Chrome** dilini (mat obsidyen `#0A0C0F`, `135°` fırçalanmış krom `#F4F7FA` / `#C4CCD6` / `#6D7682`, ince `1px` krom çerçeveler, mimari ızgara/eksen detayları, `Space Grotesk` + `JetBrains Mono` teknik hassasiyet) hem kartların arka yüzüne hem de ön yüzüne tutarlı biçimde taşıyıp, `J/Q/K` kartlarına gerçek iskambil destelerindeki gibi karakterli ama **Architectural Chrome urban** tarzımıza uyan illüstrasyonlar kazandırmak.

## Hedefler, Kapsam Dışı ve Anti-Hedefler
- **Hedefler:**
  - Mevcut **`eBlackjack e21 Brand Identity`** Stitch projesi (`12121704592677031829`) altında, doğrudan **Architectural Chrome** kimliğinin uzantısı olarak kart arkası ve genel ön yüz sistemi için **3 farklı mimari-krom yorum** üretip uygulama koduna geçmeden önce kullanıcı seçimini almak.
  - **Kart Arkası (`PlayingCard.vue` + `main.css`):** Mat obsidyen (`#0A0C0F`) zemin, ince mimari ızgara/çerçeve çizgileri, `1px` fırçalanmış krom kenarlık (`#F4F7FA` / `#C4CCD6` / `#6D7682`) ve merkezde `135°` krom `e21` monogramı (mevcut `logo-mark.png` / mimari lockup diliyle birebir uyumlu) içeren keskin SVG/CSS arka yüz oluşturmak.
  - **Masa Uyumu (`DealerShoe.vue` + `HandArea.vue`):** `DealerShoe.vue` içindeki mini kart katmanlarını ve `HandArea.vue` boş kart yuvasını yeni obsidyen-krom kart kimliğine uyumlu hale getirmek.
  - **Ön Yüz — Zemin, Tipografi ve Takım Sembolleri:** Soğuk galeri beyazı (`#F5F7FA` → `#EBEEF3`) mat kart yüzeyi, keskin obsidyen siyah (`#0E1116`, `♠♣`) ve tok urban kırmızı (`#D11D3B`, `♥♦`), yerel geometrik sans tipografi (`Space Grotesk` çizgisinde, harici font olmadan) ve özel keskin vektör SVG takım sembolleri (`♠♥♦♣`).
  - **Ön Yüz — `2–10` ve `A`:** Gerçek iskambil yerleşiminde simetrik **vektör pip dizilimi (`2–10`)** ve özel urban krom vurgulu **As (`A`)** merkez amblemi (özellikle ikonik `A♠` detayı).
  - **Ön Yüz — `J / Q / K` Saray Kartları:** Gerçek iskambil saray kartı ruhunu taşıyan (çift yönlü/ayna veya tam çerçeveli editoryal kompozisyon) **3 ana urban street-luxe karakter (`J`, `Q`, `K`)**; her karakterin siyah takım (`♠♣`: obsidyen + krom) ve kırmızı takım (`♥♦`: urban kırmızı + krom) renk uyarlamasıyla toplam **6 yerel optimize görsel** (`src/renderer/src/assets/cards/`).
- **Kapsam Dışı:**
  - Blackjack oyun kuralları/motoru (`src/shared/engine/`), fiş tasarımı (`ChipTray.vue`, `ChipStack.vue`), `TopBar.vue`, modal bileşenleri ve 3 masa çuhası renk teması (`Zümrüt`, `Bordo`, `Gece Mavisi`).
  - 12 tamamen ayrı `J/Q/K` karakteri üretmek (şu an için 3 ana karakter × siyah/kırmızı renk uyarlaması seçildi).
  - `SettingsModal.vue` içine deste/arka yüz seçici eklemek.
- **Anti-Hedefler:**
  - Klasik altın varaklı / lacivert kumarhane klişeleri veya `e21` street-luxe çizgisini bozan ucuz neon/cyberpunk görünümü.
  - Kartlar üst üste bindiğinde (`-28px` / `-32px`) veya split (`compact`, `74×106px`) modunda sol üst köşe indeksinin okunmaz hale gelmesi.
  - `index.html` CSP kurallarını (`default-src 'self'; img-src 'self' data:`) ihlal eden harici URL veya uzak font yüklemesi.

## Kısıtlar
- Kart boyutları (`86×124px` / `sm:98×140px`, compact `74×106px` / `sm:82×118px`), 3D çevirme animasyonu (`.card-inner.is-flipped`) ve dağıtım geçişi (`.card-deal-*`) bozulmadan korunmalı.
- Tüm kart görselleri (SVG ve `J/Q/K` WebP/PNG varlıkları) Vite statik import ile uygulama paketine gömülü ve çevrimdışı çalışır olmalı.
- 3 masa temasında (`emerald`, `burgundy`, `midnight`) kart kenar ayrımı ve okunabilirlik net kalmalı.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız geçmeli; pip düzeni ve 6 saray kartı görsel varlığı birim testlerle doğrulanmalı.

## Değerlendirilen Yaklaşımlar
1. **Hibrit: Stitch Konsept + Vektör Kart Sistemi + Özel İllüstrasyonlu `J/Q/K` *(Seçilen Yaklaşım)*:** Kullanıcı tarafından seçildi. Önce Stitch'te genel kart arkası + ön yüz yönü belirlenir; arka yüz, çerçeve, köşe indeksleri, özel takım sembolleri, `2–10` pip dizilimi ve `A` jilet keskinliğinde SVG/CSS olarak kodlanırken `J/Q/K` orta panelleri yüksek çözünürlüklü, zengin karakterli 6 yerel illüstrasyon görseliyle beslenir. Hem gerçek iskambil karakter derinliği hem de küçük boyutta maksimum indeks keskinliği sağlar.
2. **Tam Vektör (`SVG`) Editorial Kart Sistemi:** `J/Q/K` dahil her şeyi saf vektör grafik olarak üretir; daha hafif ve dinamik renklendirilebilir ancak saray kartlarındaki karakter/doku derinliği sınırlı kalır.
3. **52 Kart Tam Raster Paket *(Elendi)*:** Küçük kart boyutlarında indeks bulanıklığı, tutarsız tipografi ve gereksiz paket şişkinliği nedeniyle elendi.

## Kararlaştırılan Detaylar
- **Tasarım Dili:** Mevcut logo ve marka kimliğiyle birebir uyumlu **Architectural Chrome** (`eBlackjack e21 Brand Identity` — mat obsidyen `#0A0C0F`, `135°` fırçalanmış krom `#F4F7FA`/`#C4CCD6`/`#6D7682`, `1px` krom kenarlıklar, ince mimari ızgara/eksen hassasiyeti).
- **Kart Arkası:** `e21` Architectural Chrome kimliği, klasik `♠`/altın kafes tamamen kaldırılır.
- **Ön Yüz Zemini & Renkler:** Soğuk galeri beyazı zemin; `♠♣` için obsidyen siyahı, `♥♦` için urban kırmızı.
- **Sayı Kartları (`2–10`) & As (`A`):** Gerçek iskambil simetrik pip dizilimi ve vurgulu Architectural Chrome As.
- **`J / Q / K` Karakterleri:** 3 ana Architectural Chrome urban street-luxe karakter (`J`, `Q`, `K`) × siyah/kırmızı takım uyarlaması (6 görsel), tasarım yönü Stitch desteğiyle belirlenir.

## Uygulayıcıya Bırakılanlar (Bizim Önerilerimiz)
- **Stitch'te sunulacak 3 Architectural Chrome yorumu:**
  1. *Architectural Grid & Specular Lockup* (logo showcase ekranındaki ince mimari ızgara + köşe nişangâh/eksen çizgileri + merkezde `135°` fırçalanmış krom `e21`).
  2. *Monolith Chamfered Frame* (pahlı/kesik köşeli çift `1px` krom çerçeve, temiz obsidyen negatif alan ve yüksek kontrastlı dikey/simetrik `e21` ekseni).
  3. *Blueprint Isometric Chrome* (ince `45°` mimari/izometrik krom kılavuz çizgileri, üst/alt teknik mikro-indeksler ve ortada çerçeveli `e21` rozeti).
- **`J / Q / K` illüstrasyon üretim ve kırpma detayı:** Seçilen Architectural Chrome yönüne birebir uyan 3 tutarlı çift-yönlü (ayna kompozisyonlu) street-luxe karakter (`J`: keskin kesimli techwear/kapüşonlu genç şövalye + krom vizör/detay, `Q`: mimari yüksek-moda street-luxe kraliçe + geometrik krom taç, `K`: heykelsi keskin hatlı urban kral + `45°` pahlı krom taç) yüksek çözünürlükte üretilip optimize WebP/PNG (~`420×620px` iç saray çerçevesine tam oturan) olarak `src/renderer/src/assets/cards/` altına alınması.
- **Kod organizasyonu:** Özel SVG takım/pip verisi (`src/renderer/src/components/cardData.ts` veya `SuitIcon.vue` + `CardBack.vue` + `CardFront.vue`) ile `PlayingCard.vue` yapısının temiz ve test edilebilir tutulması.
- **Masa uyumu:** `DealerShoe.vue` içindeki mini kart kenarlık/zeminlerinin altın-lacivert yerine obsidyen-krom tona çekilmesi ve `HandArea.vue` boş kart yuvasındaki klasik `♠` yerine sade `e21` / ince krom çerçeve kullanılması.
