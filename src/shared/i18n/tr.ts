export const tr = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Deste',
  'topbar.shoe': 'Shoe',
  'topbar.bankroll': 'Kasa',
  'topbar.refill': 'Yenile',
  'topbar.coach': 'Koç',
  'topbar.coachDisableTitle': 'Strateji Koçunu Kapat',
  'topbar.coachEnableTitle': 'Strateji Koçunu Aç',
  'topbar.coachToggleAria': 'Strateji ve Sayma Koçunu Aç/Kapat',
  'topbar.languageAria': 'Dil seçimi',
  'topbar.mute': 'Sesi Kapat',
  'topbar.unmute': 'Sesi Aç',
  'topbar.stats': 'İstatistikler',
  'topbar.settings': 'Ayarlar',

  // Table & Shoe
  'table.dealerStands17': "Krupiye 17'de Kalır",
  'table.dealerHitsSoft17': "Soft 17'de Çeker",
  'table.rulesLine': 'BLACKJACK 3:2 ÖDER · {dealerRule} · SİGORTA 2:1 ÖDER',
  'table.dealer': 'Krupiye',
  'table.player': 'Oyuncu',
  'table.handNumber': 'El {index}',
  'table.insuranceChip': 'Sigorta: ${amount}',
  'table.insuranceChipLabel': 'Sigorta ${amount}',
  'table.insuranceWonBadge': '(Kazandı · 2:1)',
  'table.insuranceLostBadge': '(Kaybedildi)',
  'table.shuffleToast': 'Shoe yeniden karılıyor…',
  'table.reshuffledNotice': 'Deste yeniden karıştırıldı ({count} deste)',
  'shoe.label': 'Shoe',
  'shoe.title': 'Kalan kart: {remaining} / {total}',

  // Hand
  'hand.bet': 'Bahis',
  'hand.outcome.blackjack': 'BLACKJACK!',
  'hand.outcome.win': 'KAZANDIN',
  'hand.outcome.push': 'BERABERE',
  'hand.outcome.bust': 'BUST',
  'hand.outcome.lose': 'KAYIP',

  // ActionBar
  'action.insurancePrompt': 'Sigorta (2:1 ödeme)',
  'action.takeInsurance': 'Sigorta Al',
  'action.declineInsurance': 'Hayır, Devam Et',
  'action.hit': 'Kart Çek',
  'action.stand': 'Kal',
  'action.double': 'İkiye Katla',
  'action.split': 'Böl',
  'action.dealerDrawing': 'Krupiye kart çekiyor...',

  // ChipTray / Betting
  'bet.lastBet': 'Son Bahis',
  'bet.currentBet': 'Bahis',
  'bet.clear': 'Temizle',
  'bet.repeat': 'Tekrar',
  'bet.doubleBet': '2x',
  'bet.allIn': 'All-In',
  'bet.redeal': 'Tekrar Dağıt (${amount})',
  'bet.deal': 'Dağıt',
  'bet.spaceHint': 'Space',

  // Hi-Lo Counting
  'counting.advantage.player': 'Oyuncu Avantajı',
  'counting.advantage.neutral': 'Nötr',
  'counting.advantage.dealer': 'Kasa Avantajı',
  'counting.betHint.standard': '1x standart',
  'counting.betHint.min': '1x minimum',
  'counting.betHint.medium': '2x–3x bahis',
  'counting.betHint.high': '4x bahis',
  'counting.summary.player':
    'Deste zengin (+TC): Kasa yerine oyuncuya avantajlı, yüksek bahis için uygun.',
  'counting.summary.neutral':
    'Deste dengeli: Temel stratejiye sadık kalın ve standart birimle oynayın.',
  'counting.summary.dealer':
    'Deste fakir (-TC): Kasa avantajlı, minimum bahis önerilir.',

  // Coach HUD & Feedback
  'coach.title': 'HI-LO',
  'coach.rcLabel': 'RC',
  'coach.tcLabel': 'TC',
  'coach.decksLeft': '{decks} deste',
  'coach.cardsLeft': '{cards} kart',
  'coach.hiddenBadge': 'Kendini Sına',
  'coach.hiddenCountHint': 'Değerler gizli',
  'coach.showCountTitle': 'Sayımı Göster',
  'coach.hideCountTitle': 'Sayımı Gizle (Kendini Sına)',
  'coach.hideCountAria': 'Sayımı Gizle',
  'coach.rcTooltip': 'Running Count: Açılan kartların anlık Hi-Lo puan toplamı',
  'coach.tcTooltip': 'True Count: RC / Kalan Deste Sayısı — gerçek masa avantajını gösterir',
  'coach.recommendedBetLabel': 'Önerilen bahis:',
  'coach.helpAria': 'Hi-Lo terimleri hakkında bilgi',
  'coach.guideTitle': 'Hi-Lo Sayım Rehberi',
  'coach.guideRcTerm': 'RC (Running Count):',
  'coach.guideRcBody': 'Deste karıştığından beri açılan kartların anlık toplamıdır.',
  'coach.guideTcTerm': 'TC (True Count):',
  'coach.guideTcBody': 'RC / Kalan Deste. Gerçek masa avantajını gösterir.',
  'coach.guidePlayerEdge': 'Oyuncu avantajı',
  'coach.guideDealerEdge': 'Kasa avantajı',
  'coach.closeAdviceAria': 'İpucunu kapat',
  'coach.guideCloseAria': 'Rehberi kapat',
  'coach.handContext': 'Yerde: {dealer} · Elin: {hand}',
  'coach.streak': 'Seri: {streak}',
  'coach.youChose': '(Sen: {chosen})',
  'coach.correctPrefix': 'Doğru:',
  'coach.recommendedPrefix': 'Önerilen:',
  'coach.helpTitle': 'RC ve TC Nedir?',
  'coach.helpRcDesc':
    'Running Count (Anlık Sayım): Masaya açılan 2–6 (+1), 7–9 (0) ve 10–A (-1) kartlarının toplamı.',
  'coach.helpTcDesc':
    'True Count (Gerçek Sayım): RC ÷ Kalan Deste. Asıl avantajı bu gösterir (+2 ve üzeri oyuncu lehine).',
  'coach.peekAdvice': 'Bu el için ipucu & sebep gör',
  'coach.suggestedPrefix': 'Öneri',
  'coach.category.hard': 'Sert El',
  'coach.category.soft': 'Yumuşak El',
  'coach.category.pair': 'Çift',
  'coach.category.insurance': 'Sigorta',
  'coach.feedback.goodTitle': 'Doğru Hamle!',
  'coach.feedback.mistakeTitle': 'Strateji Hatası',
  'coach.feedback.goodDetail': '{chosen} temel stratejiyle uyumlu.',
  'coach.feedback.mistakeDetail': '{chosen} yerine {recommended} önerilir.',

  // Strategy Labels & Reasons
  'strategy.action.hit': 'Kart Çek',
  'strategy.action.stand': 'Kal',
  'strategy.action.double': 'İkiye Katla',
  'strategy.action.split': 'Böl',
  'strategy.action.insurance': 'Sigorta Al',
  'strategy.action.decline_insurance': 'Sigorta Alma',
  'strategy.ace': 'As',
  'strategy.pairHand': '{rank1},{rank2} çifti',
  'strategy.softHand': '{cards} (Soft {total})',
  'strategy.insuranceHand': 'Sigorta',
  'strategy.dealerHas': 'Yerde {upcard} var',
  'strategy.reason.pairAces':
    'Elinde {cards} varken As çiftini bölmek iki ayrı 11 başlangıcı ile çok yüksek kazanç şansı verir.',
  'strategy.reason.pair8s':
    'Elinde {cards} toplam 16 ile en zayıf eldir — bölerek yerde {upcard} varken iki ayrı 18 şansı kurarsın.',
  'strategy.reason.pair9sStand':
    'Yerde {upcard} varken elindeki {cards} (18) zaten güçlü; bölüp iki zayıf ele düşmek yerine kal.',
  'strategy.reason.pair9sSplit':
    'Yerde {upcard} varken {cards} çiftini bölerek iki 19+ el çıkarma avantajını kullan.',
  'strategy.reason.pair7sSplit':
    'Yerde zayıf {upcard} varken {cards} (14) ile beklemek yerine bölerek iki ayrı 17 kur.',
  'strategy.reason.pair6sSplit':
    'Yerde {upcard} (batma adayı) varken {cards} (12) elini bölerek iki elden kazanç kovala.',
  'strategy.reason.pair4sSplit':
    'Yerde en zayıf kartlardan {upcard} varken {cards} çiftini bölüp sonrasında ikiye katlama şansı ara.',
  'strategy.reason.pair23sSplit':
    'Yerde {upcard} varken {cards} çiftini bölmek düşük toplamda baskıyı artırır.',
  'strategy.reason.soft20Plus':
    'Elinde {cards} (Soft {total}) zaten neredeyse yenilmez bir el — yerde {upcard} olsa da riske atmadan kal.',
  'strategy.reason.soft19Double':
    'H17 kuralında yerde 6 (batma adayı) varken Soft 19 ({cards}) batma riski olmadan ikiye katlanır.',
  'strategy.reason.soft19Stand':
    'Elinde Soft 19 ({cards}) çok güçlü bir skor — yerde {upcard} varken bozmadan kal.',
  'strategy.reason.soft18Double':
    'Yerde zayıf {upcard} varken elindeki Soft 18 ({cards}) batma riski olmadan daha yüksek kazanç için ikiye katlanır.',
  'strategy.reason.soft18StandFromDouble':
    'İkiye katlama kapalıyken yerde {upcard} karşısında Soft 18 ({cards}) ile kalmak en güvenli seçim.',
  'strategy.reason.soft18Stand':
    'Yerde {upcard} varken krupiyenin 17–18 yapma ihtimali yüksek — elindeki Soft 18 ({cards}) ile kal.',
  'strategy.reason.soft18Hit':
    'Yerde güçlü {upcard} varken 18 çoğu elde geride kalır — elindeki {cards} (Soft 18) As sayesinde batmaz, kart çek.',
  'strategy.reason.soft17Double':
    'Yerde zayıf {upcard} varken Soft 17 ({cards}) elini iyileştirmek için batma riski olmadan ikiye katlanır.',
  'strategy.reason.soft17HitFromDouble':
    'Soft 17 ({cards}) ile durulmaz; As seni korurken kart çekip 18–21 ara.',
  'strategy.reason.soft17Hit':
    'Yerde {upcard} varken 17 kazanmaya yetmez — elindeki {cards} (Soft 17) batma riski taşımaz, kart çek.',
  'strategy.reason.soft1516Double':
    'Yerde {upcard} (yüksek batma riski) varken Soft {total} ({cards}) ile ikiye katlayıp avantajı büyüt.',
  'strategy.reason.soft1516HitFromDouble':
    'Elinde Soft {total} ({cards}) varken batma riski olmadan kart çek.',
  'strategy.reason.soft1516Hit':
    "Elinde Soft {total} ({cards}) varken As sayesinde 21'i aşmazsın — elini büyütmek için kart çek.",
  'strategy.reason.soft1314Double':
    'Yerde zayıf {upcard} varken Soft {total} ({cards}) elinde batma riski olmadan ikiye katlanır.',
  'strategy.reason.softLowHit':
    'Elinde Soft {total} ({cards}) varken sonraki kartta batma ihtimalin yok — yerde {upcard} varken çek.',
  'strategy.reason.hard17Plus':
    'Elinde {cards} ({total}) varken kart çekmek çok yüksek batma riski taşır — yerde {upcard} olsa da kal.',
  'strategy.reason.hard1316Stand':
    "Yerde {upcard} varken krupiye 17'ye kadar çekmek zorunda ve batma ihtimali yüksek — {total} ({cards}) ile riske girme, kal.",
  'strategy.reason.hard1316Hit':
    'Yerde güçlü {upcard} varken krupiye muhtemelen 17+ yapacak — {total} ({cards}) ile beklemek kaybettirir, kart çek.',
  'strategy.reason.hard12Stand':
    'Yerde {upcard} varken krupiyenin batma ihtimali yüksek — 12 ({cards}) üzerinde 10 gelip batma riskini alma, kal.',
  'strategy.reason.hard12Hit':
    'Yerde {upcard} varken krupiyenin batma şansı 4–6 kadar yüksek değil — 12 ({cards}) ile kalmak yerine kart çek.',
  'strategy.reason.hard11Double':
    "Elinde {cards} (11) ve yerde {upcard} varken 10'luk kartların bolluğu sayesinde 21'e çok yakınsın — ikiye katla.",
  'strategy.reason.hard11Hit':
    'S17 çok desteli oyunda yerde As varken 11 ({cards}) ile ikiye katlamak yerine normal kart çek.',
  'strategy.reason.hard10Double':
    'Yerde {upcard} varken elindeki {cards} (10) ile 20 yakalama şansın çok yüksek — ikiye katla.',
  'strategy.reason.hard10HitStrong':
    'Elinde {cards} (10) güçlü başlangıçtır — yerde {upcard} varken kart çek.',
  'strategy.reason.hard10HitVsHigh':
    'Yerde güçlü {upcard} varken 10 ({cards}) ikiye katlanmaz — tek kartla kısıtlamadan kart çek.',
  'strategy.reason.hard9Double':
    'Yerde zayıf {upcard} varken 9 ({cards}) elini 19 yapma şansıyla ikiye katlamak kârlıdır.',
  'strategy.reason.hard9HitFromDouble':
    'Elinde {cards} (9) varken elini büyütmek için kart çek.',
  'strategy.reason.hard9Hit':
    'Yerde {upcard} varken 9 ({cards}) ile ikiye katlama avantajı yoktur — normal kart çek.',
  'strategy.reason.hardLowHit':
    "Elinde {cards} ({total}) varken hiçbir kart seni 21'in üstüne atmaz — yerde {upcard} varken kart çek.",
  'strategy.reason.insuranceTake':
    'Yerde As var ve Hi-Lo True Count +3 üzerinde — destede bol 10’luk kaldığı için sigorta kârlıdır.',
  'strategy.reason.insuranceDecline':
    'Yerde As olsa da uzun vadede krupiyenin kapalı kartının 10 olma ihtimali ~%30’dur — sigorta kasa avantajını artırır.',

  // Engine Round Messages
  'engine.betPlacePrompt': 'Bahis koyup Dağıt tuşuna basın',
  'engine.betReady': 'Bahis hazır — Dağıt tuşuna basın',
  'engine.dealing': 'Kartlar dağıtılıyor...',
  'engine.yourTurn': 'Sıra sizde',
  'engine.insuranceOffer': 'Krupiye As açtı — Sigorta (Insurance) ister misiniz?',
  'engine.noDealerBlackjackTurn': 'Krupiyede Blackjack yok — Sıra sizde',
  'engine.handTurn': '{index}. el için sıranız',
  'engine.dealerTurn': 'Krupiye oynuyor...',
  'engine.splitAces': 'Aslar bölündü — tek kart çekildi',
  'engine.handSplit': 'El bölündü — 1. el oynanıyor',
  'engine.roundBlackjack': 'BLACKJACK! 3:2 ödeme kazandınız!',
  'engine.roundDealerBustWin': "Krupiye 21'i aştı — Kazandınız!",
  'engine.roundWin': 'Tebrikler, kazandınız!',
  'engine.roundBothBlackjack': 'İki taraf da Blackjack — Berabere',
  'engine.roundPush': 'Berabere (Push) — Bahis iade edildi',
  'engine.roundBust': "21'i aştınız (Bust)",
  'engine.roundDealerBlackjack': 'Krupiye Blackjack yaptı',
  'engine.roundDealerWin': 'Krupiye kazandı',
  'engine.roundFinished': 'El tamamlandı',
  'engine.splitAllWin': '{wins} elin tamamını kazandınız!',
  'engine.splitAllLose': 'Krupiye tüm elleri kazandı',
  'engine.splitSummary': 'Sonuç: {wins} Kazanç · {pushes} Berabere · {losses} Kayıp',
  'engine.bankrollRefilled': 'Kasa ${amount} olarak yenilendi',

  // Settings Modal
  'settings.title': 'Masa Ayarları',
  'settings.subtitle': 'Kurallar, tema, dil ve ses tercihleri',
  'settings.language': 'Dil',
  'settings.theme': 'Masa Teması',
  'settings.theme.emerald': 'Zümrüt Masa',
  'settings.theme.burgundy': 'Bordo Kadife',
  'settings.theme.midnight': 'Gece Mavisi',
  'settings.theme.obsidian': 'Obsidyen VIP',
  'settings.deckCount': 'Deste Sayısı',
  'settings.deckCountOption': '{count} Deste',
  'settings.dealerRule': 'Krupiye Soft 17 Kuralı',
  'settings.dealerRule.standSoft17': "S17 — Krupiye tüm 17'lerde kalır (Standart)",
  'settings.dealerRule.hitSoft17': "H17 — Krupiye Soft 17'de kart çeker",
  'settings.animationSpeed': 'Krupiye Hızı',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Hızlı',
  'settings.sound': 'Ses Efektleri',
  'settings.soundOn': 'Açık',
  'settings.soundOff': 'Kapalı',
  'settings.ambience': 'Salon Ambiyansı',
  'settings.ambienceDesc': 'Hafif casino lounge arka plan sesi',
  'settings.coachSection': 'Strateji & Kart Sayma Koçu',
  'settings.coachEnabled': 'Strateji Koçu',
  'settings.countingEnabled': 'Hi-Lo Kart Sayacı',
  'settings.showMoveHints': 'Hamle Öncesi İpucu',
  'settings.hideCountValues': 'Değerleri Gizle (Sınav Modu)',
  'settings.startingBankroll': 'Başlangıç Kasası',
  'settings.refillNow': 'Kasayı Şimdi Yenile',
  'settings.bankrollPlaceholder': 'Örn: 1000',
  'settings.updatesSection': 'Güncelleme & Sürüm',
  'settings.versionLabel': 'Uygulama Sürümü',
  'settings.checkUpdates': 'Güncellemeleri Denetle',
  'settings.checkingUpdates': 'Güncellemeler kontrol ediliyor...',
  'settings.downloadUpdate': 'İndir',
  'settings.installUpdate': 'Yeniden Başlat ve Güncelle',
  'settings.resetBankroll': 'Kasayı Sıfırla',
  'settings.resetStats': 'İstatistikleri Sıfırla',
  'settings.resetAll': 'Her Şeyi Sıfırla',
  'settings.confirmResetAll':
    'Tüm ayarlar, kasa ve istatistikler sıfırlanacak. Emin misin?',
  'settings.checkShort': 'Kontrol Et',
  'settings.checkingShort': 'Kontrol...',
  'settings.ok': 'Tamam',
  'settings.close': 'Kapat',

  // Updates
  'update.available': 'Yeni sürüm mevcut: v{version}',
  'update.downloading': 'v{version} indiriliyor... %{progress}',
  'update.ready': 'v{version} kurulum için hazır',
  'update.upToDate': 'En güncel sürümü kullanıyorsun',
  'update.checking': 'Güncellemeler kontrol ediliyor...',
  'update.error': 'Güncelleme sunucusuna ulaşılamadı',
  'update.downloadFailed': 'İndirme başarısız oldu',
  'update.downloadInBrowser': 'Tarayıcıda İndir',
  'update.updateNow': 'Güncelle',
  'update.dismissAria': 'Güncelleme uyarısını kapat',
  'update.releaseSource': 'GitHub Releases üzerinden kontrol edilir',
  'update.retry': 'Tekrar Dene',
  'update.currentVersion': '(mevcut: v{version})',
  'update.later': 'Daha Sonra',

  // Stats Modal
  'stats.title': 'İstatistikler',
  'stats.subtitle': 'Yerel olarak kaydedilen performans özeti',
  'stats.handsPlayed': 'Toplam El',
  'stats.handsPlayedLabel': 'Oynanan El:',
  'stats.decisionsLabel': 'Karar:',
  'stats.categoryMistake': '{label} hata: {count}',
  'stats.recentRounds': 'Son Turlar',
  'stats.dealerTotal': 'Krupiye: {total}',
  'stats.betAmount': 'Bahis ${amount}',
  'stats.outcomeShort.bj': 'BJ',
  'stats.outcomeShort.win': 'Kazanç',
  'stats.outcomeShort.push': 'Berabere',
  'stats.outcomeShort.bust': 'Bust',
  'stats.outcomeShort.lose': 'Kayıp',
  'stats.wins': 'Kazanç',
  'stats.losses': 'Kayıp',
  'stats.pushes': 'Berabere',
  'stats.blackjacks': 'Blackjack',
  'stats.winRate': 'Kazanma Oranı',
  'stats.netProfit': 'Net Kâr / Zarar',
  'stats.bestStreak': 'En İyi Seri',
  'stats.biggestWin': 'En Büyük Kazanç',
  'stats.strategyTitle': 'Strateji Performansı',
  'stats.strategySubtitle': 'Basic Strategy karar doğruluğu',
  'stats.strategyAccuracy': 'Doğruluk',
  'stats.optimalMoves': 'Doğru Hamle',
  'stats.mistakesTotal': 'Toplam Hata',
  'stats.mistakesByCategory': 'Kategoriye Göre Hatalar',
  'stats.bankrollHistory': 'Kasa Grafiği',
  'stats.chartAria': 'Kasa grafiği',
  'stats.historyLimitNote': 'Son 30 tur saklanır',
  'stats.noRounds': 'Henüz tamamlanmış bir tur yok.',
  'stats.noHistory': 'Grafik için en az 2 el oynayın.',
  'stats.reset': 'İstatistikleri Sıfırla',
  'stats.close': 'Kapat',

  // Lounges, Side Bets & Badges
  'lounge.modalTitle': 'VIP Salonlar & Rozetler',
  'lounge.modalSubtitle': 'Kasa ve tecrübe ile üst düzey masaların kilidini aç',
  'lounge.tabLounges': 'Salonlar',
  'lounge.tabBadges': 'Rozetler',
  'lounge.activeBadge': 'Aktif Masa',
  'lounge.lockedBadge': 'Kilitli',
  'lounge.enterButton': 'Masaya Geç',
  'lounge.limitsLine': 'Limit: ${min} – ${max}',
  'lounge.sideBetLimit': 'Yan bahis maks: ${max}',
  'lounge.unlockCondition': 'Kilit açma: ${bankroll} kasa veya {hands} el',
  'lounge.unlockedToast': 'Yeni Salon Açıldı: {name}!',
  'lounge.lounge.name': 'Classic Lounge',
  'lounge.lounge.tagline': 'Rahat başlangıç masası ve dengeli limitler',
  'lounge.monte-carlo.name': 'Monte Carlo',
  'lounge.monte-carlo.tagline': 'Gece mavisi çuha, orta-yüksek tempolu oyun',
  'lounge.high-roller.name': 'High Roller',
  'lounge.high-roller.tagline': 'Bordo kadife masa ve iddialı yüksek limitler',
  'lounge.vip-privet.name': 'VIP Özel Oda',
  'lounge.vip-privet.tagline': '4 desteli elit obsidyen masa — en yüksek limitler',

  'table.hotStreak': 'Ateşli Seri: {streak}x',
  'bet.tableLimits': 'Masa: ${min}–${max}',

  'sidebet.perfectPairs': 'Perfect Pairs',
  'sidebet.perfectPairsHint': '25:1\'e kadar',
  'sidebet.twentyOnePlusThree': '21+3',
  'sidebet.twentyOnePlusThreeHint': '100:1\'e kadar',
  'sidebet.clearAria': 'Yan bahsi temizle',
  'sidebet.outcome.perfect-pair': 'Perfect Pair (25:1)',
  'sidebet.outcome.colored-pair': 'Colored Pair (12:1)',
  'sidebet.outcome.mixed-pair': 'Mixed Pair (6:1)',
  'sidebet.outcome.suited-trips': 'Suited Trips (100:1)',
  'sidebet.outcome.straight-flush': 'Straight Flush (40:1)',
  'sidebet.outcome.three-of-a-kind': 'Three of a Kind (30:1)',
  'sidebet.outcome.straight': 'Straight (10:1)',
  'sidebet.outcome.flush': 'Flush (5:1)',
  'sidebet.outcome.none': 'Kayıp',

  'badge.unlockedToast': 'Rozet Kazanıldı: {name}!',
  'badge.first-blackjack.title': 'Doğal 21',
  'badge.first-blackjack.desc': 'İlk Blackjack elini yakala.',
  'badge.hot-streak-3.title': 'Isınan Masa',
  'badge.hot-streak-3.desc': 'Üst üste 3 tur kazan.',
  'badge.hot-streak-5.title': 'Durdurulamaz',
  'badge.hot-streak-5.desc': 'Üst üste 5 tur kazan.',
  'badge.side-bet-hit.title': 'Yan Bahis Avcısı',
  'badge.side-bet-hit.desc': 'Perfect Pairs veya 21+3 yan bahsi kazan.',
  'badge.side-bet-big.title': 'Büyük Çarpan',
  'badge.side-bet-big.desc': 'Tek yan bahiste 25:1 veya üzeri çarpana ulaş.',
  'badge.strategy-master-10.title': 'Temel Strateji Ustası',
  'badge.strategy-master-10.desc': 'Koçla üst üste 10 doğru hamle yap.',
  'badge.high-roller-unlock.title': 'High Roller Üyesi',
  'badge.high-roller-unlock.desc': 'High Roller salonunun kilidini aç.',
  'badge.vip-privet-unlock.title': 'Özel Oda Müdavimi',
  'badge.vip-privet-unlock.desc': 'VIP Özel Oda salonunun kilidini aç.'
} as const

export type TranslationKey = keyof typeof tr
export type TranslationDict = Record<TranslationKey, string>
