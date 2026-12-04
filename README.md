# eBlackjack

Windows, macOS ve Linux için Vue 3, TypeScript, Pinia ve Tailwind CSS ile geliştirilen masaüstü Blackjack oyunu.

## Özellikler

- **Tam Blackjack Kuralları:** Hit (Kart Çek), Stand (Kal), Double Down (İkiye Katla), Split (4 ele kadar bölme, Split As kuralı), Insurance (2:1 sigorta), doğal Blackjack 3:2 ödeme
- **Özelleştirilebilir Masa Kuralları:** 1 / 4 / 6 / 8 destelik shoe (cut card ile otomatik yeniden karıştırma), Krupiye S17 / H17 seçimi, animasyon hızı
- **3 Masa Teması:** Zümrüt Masa, Bordo Kadife, Gece Mavisi
- **3D Kartlar, Masa Fişleri & Akustik Sesler:** 3D kart açılma (flip) animasyonu, masa üstü 3D fiş yığınları ve Web Audio API akustik ses motoru
- **Yerel Kayıt & İstatistikler:** Bakiye, ayarlar, kazanma oranı, en iyi seri ve son 30 tur geçmişi uygulama veri dizininde yerel olarak saklanır
- **Klavye Kısayolları:** `Space` / `Enter` (Dağıt), `H` (Kart Çek), `S` (Kal), `D` (İkiye Katla), `P` (Böl), `Esc` (Pencereyi kapat)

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
| `npm run dev` | Geliştirme modunda (HMR ile) masaüstü uygulamasını başlatır |
| `npm run test` | Blackjack oyun motoru birim testlerini (Vitest) çalıştırır |
| `npm run typecheck` | TypeScript tip kontrolü yapar |
| `npm run build` | Tip kontrolü ve üretim derlemesini (`out/`) oluşturur |
| `npm run release:dry` | Semantic Release simülasyonunu (dry-run) yerelde çalıştırır |
| `npm run build:win` | Windows kurulum (`.exe` NSIS & portable) paketi üretir |
| `npm run build:mac` | macOS (`.dmg` & `.zip`) paketi üretir |
| `npm run build:linux` | Linux (`.AppImage` & `.deb`) paketi üretir |

## Sürümleme (Semantic Release) & Dal Koruması

- **`main` Dal Koruması:** Doğrudan push ve force-push kapalıdır; değişiklikler Pull Request + başarılı `CI` kontrolü ile birleştirilir.
- **Otomatik Sürümleme:** `main` dalına birleştirilen [Conventional Commits](https://www.conventionalcommits.org/) biçimindeki commit'lere göre GitHub Actions üzerinden otomatik Git etiketi (`vX.Y.Z`), GitHub Release ve `package.json` / `CHANGELOG.md` senkronizasyon PR'ı oluşturulur:
  - `fix:`, `perf:`, `refactor:` → **Patch** (`1.0.x`)
  - `feat:` → **Minor** (`1.x.0`)
  - `feat!:` veya gövdede `BREAKING CHANGE:` → **Major** (`x.0.0`)
  - `docs:`, `chore:`, `ci:`, `test:` → Yeni sürüm tetiklemez
- **Otomatik Çoklu Platform Kurulum Paketleri (`build-release.yml`):** `semantic-release` yeni bir sürüm yayınladığında `.github/workflows/build-release.yml` otomatik tetiklenerek Windows (`.exe` NSIS & portable), macOS (`arm64` & `x64` `.dmg`/`.zip`) ve Linux (`.AppImage` & `.deb`) paketlerini imzasız (unsigned) olarak üretip ilgili GitHub Release'in **Assets** bölümüne yükler. Aynı workflow GitHub Actions üzerinden herhangi bir tag için manuel de çalıştırılabilir.
- **Uygulama İçi Güncelleme Kontrolü:** eBlackjack açılışta ve **Ayarlar** ekranından GitHub Releases'i kontrol ederek daha yeni bir sürüm varsa indirme bağlantısıyla bildirim gösterir.
elcin 