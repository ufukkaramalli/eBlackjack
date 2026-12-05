# eBlackjack — Aktif Strateji Koçu & Göz İkonlu Hi-Lo Kart Sayma HUD Tasarımı

**Tarih:** 2026-12-06  
**Kapsam:** Orta ölçekli oyun motoru, istatistik kalıcılığı ve masaüstü koçluk/sayım arayüzü geliştirmesi

## Amaç ve Neden
Mevcut `1–8` destelik gerçek shoe (`blackjack.ts` / `deck.ts`) ve `H17` / `S17` kural motorunun üzerine, oyunun akışını bölmeden oyuncuya her elde matematiksel olarak doğru Blackjack kararlarını öğreten **Aktif Strateji Koçu** ve yalnızca açık kartları sayan gerçekçi **Hi-Lo Kart Sayma HUD** deneyimi kazandırmak; ayrıca oyuncunun karar doğruluğunu ve kasa gidişatını istatistik penceresinde görünür kılmak.

## Hedefler, Kapsam Dışı ve Anti-Hedefler
- **Hedefler:**
  - **Saf Basic Strategy Motoru (`src/shared/engine/strategy.ts`):** `H17`/`S17`, DAS (bölme sonrası ikiye katlama) açık ve `1` vs `4/6/8` deste kurallarına uyan Çift (`2,2`–`A,A`), Soft (`A,2`–`A,9`), Hard (`5`–`21`) ve Sigorta karar motoru + kısa Türkçe gerekçeler.
  - **Dürüst Hi-Lo Kart Sayma (`src/shared/engine/counting.ts`):** `2–6` (`+1`), `7–9` (`0`), `10/J/Q/K/A` (`-1`). Yalnızca `faceUp === true` kartları sayar; krupiyenin kapalı (`hole`) kartını ancak açıldığı anda sayıma ekler; deste karıştığında veya deste sayısı değiştiğinde `Running Count = 0` olur.
  - **Göz İkonlu Kompakt Hi-Lo HUD (`CoachHud.vue`):** `RC`, `TC` (en az `0.5` deste tabanıyla), kalan deste ve avantaj durumunu gösterir; tek tıkla göz ikonuyla değerleri gizleyip (`••` / *"Kendini Sına"*) kafadan sayma pratiği yaptırır.
  - **Hamle Sonrası Anlık Bildirim & Opsiyonel İpucu:** Varsayılan olarak oyuncu önce kendi kararını verir, yanlışsa oyunu dondurmadan üstte ~3.6 sn'lik kısa düzeltme notu çıkar. Ayarlar'dan *"Hamle Öncesi İpucu"* açılırsa önerilen aksiyon butonunda ince `★` vurgusu görünür.
  - **Strateji Performansı & Kasa Grafiği (`StatsModal.vue`):** Strateji doğruluğu (`%`), seri, kategori bazlı hata sayıları (*Hard / Soft / Çift / Sigorta*) ve harici bağımlılıksız SVG kasa çizgi/alan grafiği.
  - **Geriye Uyumlu Kalıcı Kayıt (`storage.ts` & `types.ts`):** Eski `blackjack-state.json` kayıtları bozulmadan yeni varsayılanlarla yüklenir.
- **Kapsam Dışı:** Late Surrender / Yan Bahisler (ayrı özellik), otomatik pilot bot oynama, harici grafik kütüphanesi.
- **Anti-Hedefler:** Krupiyenin kapalı kartını önceden okuyarak sayım hilesi yapmak; yanlış hamlede oyunu donduran zorunlu modal çıkarmak; harici ağ isteği veya CSP ihlali.

## Varsayılan Ayarlar
- `coachEnabled`: `true` (TopBar'daki `Koç` butonuyla tek tıkla açılıp kapatılabilir)
- `cardCountingEnabled`: `true`
- `hideCountValues`: `false` (HUD üzerindeki göz ikonuyla tek tıkla değiştirilebilir)
- `showMoveHints`: `false` (Ayarlar'dan açılabilir)
