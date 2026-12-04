# eBlackjack — Uygulama İçi Otomatik Güncelleme (`electron-updater`) Tasarımı

**Tarih:** 2026-12-05  
**Kapsam:** Küçük–orta ölçekli Electron otomatik güncelleme ve CI metadata geliştirmesi

## Amaç ve Neden
Kullanıcının yeni sürüm çıktığında tarayıcıdan manuel `.exe` indirip kurulum sihirbazı çalıştırmak zorunda kalmaması; desteklenen platformlarda güncellemenin uygulama içinden, kullanıcı onayıyla indirilip tek tıkla kurulması.

## Hedefler, Kapsam Dışı ve Anti-Hedefler
- **Hedefler:**
  - `electron-updater` bağımlılığını `package.json` `dependencies` altına eklemek ve `electron-builder.yml` içine GitHub `publish` yapılandırması (`ufukkaramalli/eBlackjack`) tanımlamak.
  - `.github/workflows/build-release.yml` içindeki yükleme listesine `release/latest.yml`, `release/latest-linux.yml` ve `release/*.blockmap` dosyalarını açıkça eklemek.
  - Çalışma anında otomatik güncelleme desteğini algılamak: paketlenmiş Windows NSIS kurulumu (`!PORTABLE_EXECUTABLE_DIR`) ve paketlenmiş Linux AppImage (`APPIMAGE` tanımlı) ortamlarında `electron-updater` (`autoDownload: false`, `autoInstallOnAppQuit: true`, `allowPrerelease: false`); imzasız macOS, Windows portable, Linux `.deb` ve geliştirme ortamında mevcut GitHub Releases API + tarayıcı linkine zarifçe geri düşmek.
  - Main → Preload → Renderer arasında indirme başlatma, yeniden başlatıp kurma ve canlı durum/yüzde (`idle`, `checking`, `update-available`, `downloading`, `downloaded`, `up-to-date`, `error`) akışını kurmak.
  - Üst bildirim şeridi (`App.vue`) ve Ayarlar penceresindeki "Uygulama Sürümü" kartında (`SettingsModal.vue`) kullanıcı onaylı indirme, canlı yüzde çubuğu, "Yeniden Başlat ve Güncelle" ve indirme hatasında "Tekrar Dene" + "Tarayıcıda İndir" aksiyonlarını sunmak.
- **Kapsam Dışı:** Apple Developer / Windows kod imzalama sertifikaları satın almak ve imzasız macOS'ta Squirrel.Mac zorlaması yapmak.
- **Anti-Hedefler:** Kullanıcı onayı olmadan arka planda indirme başlatmak; çevrimdışıyken veya ağ hatasında pop-up hata penceresi göstermek; oyun ortasında kullanıcıdan habersiz yeniden başlatmak; `release/*` ile ham/unpacked klasör yüklemek; `https://github.com/ufukkaramalli/eBlackjack/` dışındaki URL'leri `shell.openExternal` ile açmak.

## Kısıtlar
- Derlemeler imzasız kalır (`CSC_IDENTITY_AUTO_DISCOVERY: 'false'`); `electron-builder` çağrıları `--publish never` ile çalışmaya devam eder ve Release yüklemesi yalnızca `gh release upload` ile yapılır.
- `electron-updater` test ortamında (Node / Vitest) doğrudan `electron` modülüne bağımlı olmadan test edilebilmelidir (bağımlılık enjeksiyonu ile sarmalayıcı arayüz).
- `npm run typecheck`, `npm test` ve `npm run build` hatasız geçmelidir.

## Değerlendirilen Yaklaşımlar
1. **Uygulama İçi Hafif Paket Güncellemesi (Renderer OTA):** Tüm platformlarda imzasız çalışır ve küçük boyutludur (~2–5 MB), ancak özel indirme/doğrulama/rollback mekanizması bakımı gerektirir ve Electron/main/preload değişikliklerini güncelleyemez.
2. **`electron-updater` + Desteklenmeyen Platformlarda Mevcut İndirme Linkine Fallback *(Seçilen Yaklaşım)*:** Kullanıcı tarafından seçildi. Standart, düşük bakım maliyetli tam uygulama güncellemesi (`.blockmap` delta desteğiyle); Windows NSIS ve Linux AppImage'da imzasız çalışır, imzasız macOS / Windows portable / Linux `.deb` paketlerinde mevcut GitHub Release bağlantısına geri düşer.
3. **Uzak Web Arayüzü (Thin Shell):** Oyunun çevrimdışı masaüstü modelini ve sıkı yerel CSP güvenliğini bozduğu için elendi.

## Kararlaştırılan Detaylar
- **İndirme Politikası:** Kullanıcı onaylı indirme (`autoDownload: false`). Kullanıcı "Güncelle" butonuna tıklamadan indirme başlamaz.
- **Arayüz Durumları (Üst Şerit & Ayarlar):**
  1. Otomatik destekli yeni sürüm: `Yeni sürüm mevcut: vX.Y.Z` + **[Güncelle]**
  2. İndirme sürüyor: `vX.Y.Z indiriliyor... %42` + ilerleme çubuğu
  3. İndirme hazır: `vX.Y.Z kurulum için hazır` + **[Yeniden Başlat ve Güncelle]**
  4. İndirme hatası: `İndirme başarısız oldu` + **[Tekrar Dene]** + **[Tarayıcıda İndir]**
  5. Desteklenmeyen paket (macOS / Win Portable / Linux `.deb`): `Yeni sürüm mevcut: vX.Y.Z` + **[İndir]**

## Uygulayıcıya Bırakılanlar
- `electron-updater` olaylarının mock'lanabilir adaptör üzerinden birim test kapsamı (`vitest`).
- `releaseWorkflow.test.ts` içinde `publish` yapılandırması ve `latest*.yml` / `*.blockmap` kontrollerinin eklenmesi.
- İlerleme çubuğunun mevcut urban krom / masa temasına uygun görsel detayları.
