# eBlackjack — Otomatik Release Derlemeleri (`build-release.yml`) & Uygulama İçi Güncelleme Bildirimi Tasarımı

**Tarih:** 2026-12-03  
**Kapsam:** Küçük-orta ölçekli CI/CD + Electron güncelleme denetleyici özelliği

## Amaç ve Neden
1. `semantic-release` yeni sürüm yayınladığında Windows, macOS ve Linux kurulum paketlerinin otomatik olarak üretilip ilgili GitHub Release'in **Assets** bölümüne yüklenmesini sağlamak (ve release ile build sorumluluğunu temiz biçimde iki workflow dosyasına ayırmak).
2. Kullanıcının bilgisayarında eski bir eBlackjack sürümü kuruluysa ve GitHub Releases'te daha yeni bir sürüm varsa, uygulama içinde oyunu bölmeden "Yeni sürüm mevcut" uyarısı ve tek tıkla indirme bağlantısı sunmak.

## Hedefler, Kapsam Dışı ve Anti-Hedefler
- **Hedefler:**
  - `.github/workflows/build-release.yml` adında yeniden kullanılabilir (`workflow_call`) ve manuel tetiklenebilir (`workflow_dispatch`) 3 platformlu (`windows-latest`, `macos-latest` arm64+x64, `ubuntu-latest`) imzasız (`CSC_IDENTITY_AUTO_DISCOVERY: 'false'`) derleme workflow'u oluşturmak.
  - `.github/workflows/release.yml` içindeki `release` job'ına `released` ve `version` çıktıları ekleyip yalnızca yeni sürüm çıktığında `build-release.yml`'yi çağırmak.
  - `electron-builder.yml` dosya adlarını çakışmasız ve tutarlı hale getirmek (`portable` ve `dmg` `${arch}` desteği).
  - Main process'te çalışan, çevrimdışı güvenli, 5 sn zaman aşımına sahip, GitHub `releases/latest` API denetleyicisi (`src/main/updater.ts`) ve saf SemVer karşılaştırıcısı (`src/shared/semver.ts`) eklemek.
  - Açılışta yeni sürüm varsa masa üstünde kapatılabilir bildirim şeridi (`App.vue`) ve `SettingsModal.vue` altında mevcut sürüm + manuel "Güncellemeleri Kontrol Et" butonu sunmak.
- **Kapsam Dışı:** Apple Developer / Windows kod imzalama ve `electron-updater` ile sessiz arka plan kurulumu.
- **Anti-Hedefler:** İnternet yokken veya GitHub API limitine takıldığında hata penceresi göstermek ya da açılışı yavaşlatmak; `unpacked` klasörlerini veya debug YAML dosyalarını Release Assets'e yüklemek; `https://github.com/ufukkaramalli/eBlackjack/` dışındaki URL'leri `shell.openExternal` ile açmak; renderer CSP'sine harici API izni açmak.

## Kısıtlar
- `GITHUB_TOKEN` ile atılan tag'ler `on: push: tags` tetiklemediği için `release.yml` → `build-release.yml` bağlantısı `workflow_call` ile kurulmalı.
- `main` dalı korumalı olduğu için tag anında `package.json` eski sürümde kalabilir; `build-release.yml` paketleme öncesi `npm version "$VERSION" --no-git-tag-version --allow-same-version` çalıştırmalı.
- `electron-builder` çağrısında `--publish never` kullanılmalı; yükleme yalnızca `gh release upload "v${VERSION}" ... --clobber` ile yapılmalı.
- `npm run typecheck`, `npm run test` ve `npm run build` hatasız geçmeli.

## Değerlendirilen Yaklaşımlar
1. **Tek Dosya (`release.yml` içinde matrix job):** Daha az dosya; ancak mevcut release + PR senkronizasyonu mantığı ile 3 platformlu paketleme işi tek uzun dosyada iç içe geçer ve eski bir tag için sadece build almak zorlaşır.
2. **İki Dosya (`release.yml` + reusable `build-release.yml` `workflow_call` / `workflow_dispatch`) *(Seçilen Yaklaşım)*:** Kullanıcı tarafından seçildi. Sorumlulukları temiz ayırır, `GITHUB_TOKEN` kısıtına takılmaz ve GitHub Actions arayüzünden herhangi bir tag için manuel build yeniden çalıştırmaya imkân verir.
3. **Uygulama İçi Güncelleme — `electron-updater` vs. Main Process GitHub Releases API:** İmzasız macOS dağıtımında `electron-updater` başarısız olduğundan, sıfır bağımlılıklı main-process GitHub Releases denetleyicisi + tarayıcıda indirme bağlantısı seçildi.

## Kararlaştırılan Detaylar
- **Workflow Ayrımı:** `.github/workflows/release.yml` (`semantic-release` + PR sync + outputs) → `.github/workflows/build-release.yml` (Windows/macOS/Linux unsigned matrix build + `gh release upload`).
- **Sertifika Durumu:** İmzasız (`CSC_IDENTITY_AUTO_DISCOVERY: 'false'`).
- **Uygulama İçi Kontrol:** Açılışta otomatik kontrol + kapatılabilir bildirim + Ayarlar penceresinde sürüm gösterimi ve manuel kontrol butonu.
- **Hedef Repo:** `ufukkaramalli/eBlackjack`.

## Uygulayıcıya Bırakılanlar
- `build-release.yml` içinde platform bazlı dosya seçimi (`.exe`, `.dmg`, `.zip`, `.AppImage`, `.deb`) ve `shell: bash` kullanımı.
- `src/shared/semver.ts` ve `src/main/updater.ts` birim test kapsamı (`vitest`).
- Bildirim şeridinin urban krom + tema renkleriyle uyumlu görsel stil detayları.
