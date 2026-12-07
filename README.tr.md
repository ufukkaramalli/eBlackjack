[English](README.md) | **Türkçe**

<p align="center">
  <img src="src/renderer/src/assets/logo-mark.png" alt="eBlackjack e21 Logosu" width="84" />
</p>

<h1 align="center">eBlackjack (e21)</h1>

<p align="center">
  Windows, macOS ve Linux için <strong>Electron</strong>, <strong>Vue 3</strong>, <strong>TypeScript</strong>, <strong>Pinia</strong>, <strong>Tailwind CSS</strong> ve isteğe bağlı kendin barındırılabilen <strong>Node.js + Docker WebSocket</strong> sunucusuyla geliştirilen çoklu platform masaüstü Blackjack, Strateji Koçu ve online <strong>Arkadaş Masası</strong> uygulaması.
</p>

---

## Özellikler

### Tam Casino Kuralları & Yan Bahisler
- **Eksiksiz Blackjack Motoru:** Hit (Kart Çek), Stand (Kal), Double Down (İkiye Katla), Split (4 ele kadar bölme, Split As kuralı), Krupiye As'ına karşı 2:1 Sigorta (Insurance) ve doğal Blackjack için 3:2 ödeme.
- **Yan Bahisler:**
  - **Perfect Pairs** (`25:1`'e kadar): Karışık Çift (`5:1`), Renkli Çift (`12:1`) ve Kusursuz Çift (`25:1`).
  - **21+3** (`100:1`'e kadar): Floş (`5:1`), Kent (`10:1`), Üçlü (`30:1`), Sıralı Floş (`40:1`) ve Aynı Tür Üçlü (`100:1`).

### Aşamalı VIP Salonlar & Masa Kuralları
- Oyuna tam ekran **Salon Lobisi** ile başlanır; bütçene ve seviyene uygun masayı seçip oturabilir, eller arasında sol üstteki `← Masadan Kalk` butonuyla lobiye dönebilirsin.
- Her salon kendi masa temasını, deste sayısını, Soft 17 kuralını, çip değerlerini, masa limitlerini, AI masadaşlarını ve koç yetkisini yönetir:

| Salon | Masa Teması | Deste & Kural | Masa Limitleri | Çipler | AI Masadaşları | Koç & Hi-Lo | Kilit Açma Koşulu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Classic Lounge** | Zümrüt | `6D · H17` | `$5 – $500` | `$5, $25, $50, $100` | Clara & Marco | Aktif (Eğitim Modu) | Varsayılan olarak açık |
| **Monte Carlo** | Gece Mavisi | `6D · S17` | `$25 – $1,500` | `$25, $50, $100, $500` | Vesper & Julian | Yardımcısız | `$1,500` kasa veya `6` el |
| **High Roller** | Bordo Kadife | `8D · S17` | `$100 – $5,000` | `$100, $250, $500, $1K` | Elena & Viktor | Yardımcısız | `$3,500` kasa veya `15` el |
| **VIP Özel Oda** | Obsidyen | `4D · S17` | `$250 – $25,000` | `$250, $500, $1K, $2.5K` | Aurelia & Maximus | Yardımcısız | `$7,500` kasa veya `30` el |

### Classic Lounge Strateji Koçu & Dürüst Hi-Lo Sayacı
- **Sabit Başlangıç Eğitim Masası:** Strateji Koçu ve Hi-Lo sayacı yalnızca **Classic Lounge** masasında aktiftir; oyuncu temel stratejiyi kavradıktan sonra üst salonlarda yardımcısız oynar.
- **Canlı Hamle İpucu (`💡` Geçişi & Buton Vurgusu):** Classic Lounge'da önerilen hamle (`★`) ve açıklaması varsayılan olarak açık gelir; kendini sınamak istediğinde `CoachHud` üzerindeki `💡` ikonuyla otomatik ipucunu tek tıkla gizleyip el bazında göz atabilirsin.
- **Dürüst Hi-Lo Sayımı:** Yalnızca masada açık görünen kartlar (krupiyenin açık kartı ve AI masadaşlarının açık kartları dahil) Running Count (`2–6: +1`, `7–9: 0`, `10–A: -1`), True Count, kalan deste ve bahis katsayısını günceller. Göz ikonuyla sınav modu (değer gizleme) ve `?` ile hızlı Hi-Lo rehberi sunar.
- **Hamle Sonrası Geri Bildirim:** Classic Lounge'da her hamleden sonra doğru/yanlış değerlendirme kartı gösterilirken, strateji doğruluk istatistikleri tüm salonlarda sessizce kaydedilmeye devam eder.

### Yapay Zekâ Masadaşları
- Her salonda sol ve sağ yanında oturan 2 özgün AI oyuncu (Ayarlar'dan açılıp kapatılabilir), krupiye kapalı kartını açmadan önce kendi ellerini (`Hit`, `Stand`, `Double`) oynar.
- AI koltuklarına açılan tüm kartlar shoe'dan düşülür ve Hi-Lo sayımına dürüst biçimde dahil edilir.

### Online Arkadaş Masaları (Multiplayer)
- **Hesapsız Oda Kodları (`E21-XXXXXX`):** Salon Lobisi'ndeki **Arkadaşlarla Oyna** butonundan **2–5 oyunculu** canlı masa kurun veya koda katılın. Ev sahibi salon kural setini (`Classic Lounge`, `Monte Carlo`, `High Roller`, `VIP Özel Oda`), başlangıç kasasını (`$500`, `$1,000`, `$2,500`, `$5,000`) ve isteğe bağlı AI dolumunu (boş koltuklara en fazla `2` AI masadaşı, gerçek oyuncular geldikçe yer açılır) seçer.
- **Yetkili Sunucu & Tam Solo İzolasyonu:** Sunucu `src/shared/engine/` motorunu doğrudan çalıştırır (ana bahis, **Perfect Pairs**, **21+3**, **2:1 Sigorta**, **3:2 Blackjack** ve **2 ellik Split sınırı**); kapalı shoe ve krupiye hole kartını açılana kadar istemcilere göndermez; online masaları **tamamen yardımcısız** tutar (Strateji Koçu / Hi-Lo HUD yok) ve çevrimdışı solo kasanızı ya da istatistiklerinizi asla etkilemez.
- **Rahat Gir-Çık Ekonomi, Kasa Yenileme & Sıralama:** Batan oyuncular **Kasa Yenile** (`+startingBankroll`) ile devam edebilir veya **İzleyici** olarak masada kalabilir; canlı **Masa Sıralaması** tablosu `Net Kâr = kasa - başlangıçKasası × (1 + yenileme)` formülüyle adil sıralanır.
- **AFK Zamanlayıcıları, Yeniden Bağlanma & Ev Sahibi Devri:** `15sn` bahis geri sayımı (ilk geçerli bahiste başlar, herkes Hazırım dediğinde anında dağıtır), `10sn` sigorta penceresi, `25sn` hamle süresi (süre dolunca veya bağlantı kopunca otomatik Stand), `4.5sn` el sonu sıfırlama, `30sn` `sessionToken` yeniden bağlanma süresi ve otomatik ev sahibi devri (ayrılmada anında, kopmada `15sn`).
- **Canlı Masa Atmosferi:** Sıra geri sayımlı arkadaş koltuk kartları, senkronize ses efektleri (`card`, `chip`, `knock`, `flip`, `shuffle`, `blackjack`), 6 hızlı tepki (`👏 🔥 😱 🥃 💀 🃏`) ve 140 karakterlik açılır/kapanır oda sohbeti.

### Architectural Chrome Görseller & Akustik Ses Motoru
- **Özel Kart & Çip Tasarımı:** Çerçevesiz tam alan portreli (`J / Q / K`) `Architectural Chrome` kartlar, otantik 2–10 pip yerleşimi, GPU hızlandırmalı akıcı kart gelişi/3D dönüş animasyonları ve karıştırma sırasında dalgalanan kart ayakkabısı (shoe).
- **Salonlara Özel Casino Çipleri:** `$1`–`$2.5K` arası tüm değerlerde tema uyumlu kenar desenlerine (`classic-bars`, `monte-carlo-notches`, `royal-chevrons`, `obsidian-vault`) sahip vektörel çipler ve 3D masa bahis yığınları.
- **Prosedürel Web Audio Motoru:** İnternet veya harici ses dosyası gerektirmeden kart dağıtım/dönüş sesi, seramik çip tınıları, Stand hamlesinde tok ahşap masaya vurma (`knock-knock`) sesi, kart karıştırma, galibiyet/yan bahis zil efektleri ve salonlara özel ambiyans üretir.

### 3 Sekmeli İstatistik Paneli & Rozetler
- **Genel Bakış Sekmesi:** Kazanma oranı, Net Kâr + ROI %, Zirve Kasa + En Büyük Kazanç, En İyi / Aktif Seri, renkli **El Sonuç Dağılım Çubuğu**, **Yan Bahis & Koleksiyon** özeti, **Salon Performansı** kırılımı ve başlangıç çizgili, zirve/dip etiketli, mouse ile nokta incelemeli **interaktif SVG Kasa Grafiği**.
- **Strateji Sekmesi:** Dairesel SVG **Doğruluk Halkası**, `S / A / B / C / D` performans derecesi, kategori bazlı (`Sert`, `Yumuşak`, `Çift`, `Sigorta`) hata çubukları ve en zayıf alana göre **odaklanma önerisi**.
- **El Geçmişi Sekmesi:** `Tümü / Kazanç / Kayıp / Blackjack` filtreli son 30 tur listesi (salon renk rozeti, krupiye toplamı, bahis, el sonu kasa ve net sonuç) ve kazara silmeye karşı 2 tıklı güvenli sıfırlama onayı.
- **8 Açılabilir Rozet:** İlk turdan arka arkaya serilere (`3+`), büyük yan bahis çarpanlarından VIP Özel Oda kilidine kadar başarı rozetleri.

### 4 Dilli Arayüz
Türkçe (**TR**), İngilizce (**EN**), Almanca (**DE**) ve Latince (**LA**) arasında anında geçiş yapılabilir; tüm sözlükler anahtar denkliği testleriyle korunur.

### Klavye Kısayolları

| Kısayol | İşlem |
| --- | --- |
| `Space` / `Enter` | Dağıt / Tekrar Bahis (Multiplayer'da Hazırım / Kasa Yenile) |
| `H` | Kart Çek (Hit) |
| `S` | Kal (Stand) |
| `D` | İkiye Katla (Double Down) |
| `P` | Böl (Split) |
| `Esc` | Açık pencereyi, skor tablosunu veya oda sohbetini kapat |

---

## Multiplayer Sunucuyu Kendin Barındırma (Docker)

Hafif Node 22 + `ws` yetkili oyun sunucusunu VPS, PaaS veya kendi makinenizde Docker ile çalıştırabilirsiniz (`node:22-alpine` üzerinde root dışı `node` kullanıcısı, `4096` byte payload sınırı, `15sn` heartbeat ve `30dk` boş oda temizliği):

```bash
docker compose up -d
```

İsterseniz Docker olmadan doğrudan Node.js ile de derleyip başlatabilirsiniz:

```bash
npm run build:server
npm run start:server
```

- **Ortam değişkenleri:** `PORT=3121` (`docker-compose.yml` içinde `${PORT:-3121}:3121`) ve `MAX_ROOMS=50`; istemci derlemelerinde varsayılan `ws://localhost:3121` adresini değiştirmek için `VITE_MULTIPLAYER_SERVER_URL` kullanılabilir.
- **Sağlık kontrolü:** Sunucunun ayakta olduğunu `GET /health` uç noktasıyla doğrulayın (ör. `curl http://localhost:3121/health`); dönen JSON yanıtı:
  ```json
  { "ok": true, "rooms": 0, "clients": 0 }
  ```
- **Uygulamadan bağlanma:** İnternet üzerinden farklı evlerden bağlanmak için TLS sonlandırmalı bir reverse proxy arkasındaki `wss://your-domain` adresini (veya yerel ağda `ws://host:3121`) **Ayarlar** (**Multiplayer Sunucu Adresi**) ekranından ya da Lobideki **Arkadaş Masası** (**Masa Kur** / **Masaya Katıl**) penceresindeki **Sunucu Adresi** alanından girebilirsiniz.

---

## Kurulum ve Çalıştırma

```bash
git clone https://github.com/ufukkaramalli/eBlackjack.git
cd eBlackjack
npm install
npm run dev
```

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme modunda (HMR ile) Electron + Vite uygulamasını başlatır |
| `npm run test` | Tüm Vitest birim testlerini çalıştırır |
| `npm run test:watch` | Vitest'i izleme (watch) modunda çalıştırır |
| `npm run typecheck` | TypeScript tip kontrolü yapar (`tsc` + `vue-tsc`) |
| `npm run build` | Tip kontrolü ve üretim derlemesini (`out/`) oluşturur |
| `npm run build:server` | Bağımsız multiplayer WebSocket sunucusunu `dist/server/` içine derler |
| `npm run start:server` | Derlenmiş multiplayer sunucusunu başlatır (`node dist/server/server/src/index.js`) |
| `npm run start` | Derlenmiş Electron uygulamasını önizler (`electron-vite preview`) |
| `npm run release:dry` | Semantic Release simülasyonunu yerelde çalıştırır |
| `npm run build:unpack` | Paketsiz uygulama dizini üretir (`electron-builder --dir`) |
| `npm run build:win` | Windows kurulum (`.exe` NSIS & portable) paketi üretir |
| `npm run build:mac` | macOS (`.dmg` & `.zip`) paketi üretir |
| `npm run build:linux` | Linux (`.AppImage` & `.deb`) paketi üretir |

## Proje Mimarisi

```text
Dockerfile
docker-compose.yml
tsconfig.server.json
server/
└── src/         # Yetkili multiplayer HTTP (/health) + WebSocket oda sunucusu
src/
├── main/        # Electron ana süreç, atomik JSON yerel kayıt, otomatik güncelleyici
├── preload/     # İzole window.blackjackAPI köprüsü
├── renderer/    # Vue 3 + Pinia arayüz, Lobi, Solo & Multiplayer Masalar ve WebAudio motoru
└── shared/      # Blackjack, Strateji, Hi-Lo, Salonlar, Yan Bahis, Multiplayer Protokol/Motor ve i18n
```

---

## Sürümleme, Güncellemeler & CI/CD

- **`main` Dal Koruması:** Doğrudan push ve force-push kapalıdır; değişiklikler Pull Request + başarılı CI (`typecheck`, `test`, `build`) kontrolleriyle birleştirilir.
- **Otomatik Sürümleme (`semantic-release`):** `main` dalına birleştirilen [Conventional Commits](https://www.conventionalcommits.org/) commit'lerine göre (`fix:`/`perf:`/`refactor:` → Patch, `feat:` → Minor, `feat!:`/`BREAKING CHANGE:` → Major) GitHub Actions üzerinden otomatik `vX.Y.Z` etiketi, GitHub Release ve `package.json` / `CHANGELOG.md` senkronizasyonu yapılır.
- **Çoklu Platform Kurulum Paketleri (`build-release.yml`):** Yeni sürüm yayınlandığında Windows (`.exe` NSIS & portable), macOS (`arm64` & `x64` `.dmg`/`.zip`) ve Linux (`.AppImage` & `.deb`) paketleri imzasız (unsigned) olarak üretilip GitHub Release'e eklenir.
- **Uygulama İçi Güncelleme:** Açılışta ve **Ayarlar** ekranından GitHub Releases denetlenerek uygulama içi indirme ilerlemesi, tek tıkla yeniden başlatıp güncelleme (`electron-updater`) veya tarayıcıdan indirme seçeneği sunulur.

## Lisans

[MIT](package.json)
