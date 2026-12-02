# Electron Blackjack

Electron, Vue 3, TypeScript, Pinia ve Tailwind CSS ile geliştirilen çoklu platform (Windows, macOS, Linux) masaüstü Blackjack uygulaması.

## Özellikler

- **Tam Blackjack Kuralları:** Hit (Kart Çek), Stand (Kal), Double Down (İkiye Katla), Split (4 ele kadar bölme, Split As kuralı), Insurance (2:1 sigorta), doğal Blackjack 3:2 ödeme
- **Özelleştirilebilir Masa Kuralları:** 1 / 4 / 6 / 8 destelik shoe (cut card ile otomatik yeniden karıştırma), Krupiye S17 / H17 seçimi, animasyon hızı
- **3 Masa Teması:** Zümrüt Masa, Bordo Kadife, Gece Mavisi
- **3D Kart Animasyonları & Ses Efektleri:** CSS 3D kart açılma (flip) animasyonu ve Web Audio API ile sentezlenen kart/fiş/sonuç sesleri
- **Yerel Kayıt & İstatistikler:** Bakiye, ayarlar, kazanma oranı, en iyi seri ve son 30 tur geçmişi Electron `userData` dizininde güvenli IPC üzerinden saklanır
- **Klavye Kısayolları:** `Space` / `Enter` (Dağıt), `H` (Kart Çek), `S` (Kal), `D` (İkiye Katla), `P` (Böl), `Esc` (Pencereyi kapat)

## Teknoloji Yığını

- **Masaüstü:** Electron + `electron-vite` + `electron-builder`
- **Arayüz:** Vue 3 (`<script setup lang="ts">`) + Pinia + Tailwind CSS v4
- **Oyun Motoru & Test:** UI'dan bağımsız saf TypeScript motoru (`src/shared/engine/`) + Vitest

## Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme modunda (HMR ile) Electron uygulamasını başlatır |
| `npm run test` | Blackjack oyun motoru birim testlerini (Vitest) çalıştırır |
| `npm run typecheck` | Main, preload ve Vue renderer için TypeScript tip kontrolü yapar |
| `npm run build` | Tip kontrolü ve üretim derlemesini (`out/`) oluşturur |
| `npm run release:dry` | Semantic Release simülasyonunu (dry-run) yerelde çalıştırır |
| `npm run build:win` | Windows kurulum (`.exe` NSIS & portable) paketi üretir |
| `npm run build:mac` | macOS (`.dmg` & `.zip`) paketi üretir |
| `npm run build:linux` | Linux (`.AppImage` & `.deb`) paketi üretir |

## Sürümleme (Semantic Release) & Dal Koruması

- **`main` Dal Koruması:** Doğrudan push ve force-push kapalıdır; değişiklikler Pull Request + başarılı `CI` kontrolü ile birleştirilir.
- **Otomatik Sürümleme:** `main` dalına birleştirilen [Conventional Commits](https://www.conventionalcommits.org/) biçimindeki commit'lere göre GitHub Actions üzerinden otomatik Git etiketi (`vX.Y.Z`) ve GitHub Release oluşturulur:
  - `fix:`, `perf:`, `refactor:` → **Patch** (`1.0.x`)
  - `feat:` → **Minor** (`1.x.0`)
  - `feat!:` veya gövdede `BREAKING CHANGE:` → **Major** (`x.0.0`)
  - `docs:`, `chore:`, `ci:`, `test:` → Yeni sürüm tetiklemez

