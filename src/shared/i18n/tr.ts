export const tr = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Deste',
  'topbar.shoe': 'Shoe',
  'topbar.bankroll': 'Kasa',
  'topbar.refill': 'Yenile',
  'topbar.coach': 'Koç',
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
  'table.shuffleToast': 'Shoe yeniden karılıyor…',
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
  'coach.helpAria': 'RC ve TC nedir?',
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

  // Strategy Actions & Reasons
  'strategy.action.hit': 'Kart Çek',
  'strategy.action.stand': 'Kal',
  'strategy.action.double': 'İkiye Katla',
  'strategy.action.split': 'Böl',
  'strategy.action.insurance': 'Sigorta Al',
  'strategy.action.decline_insurance': 'Sigorta Alma',
  'strategy.dealerHas': 'Yerde {upcard} var',
  'strategy.reason.blackjack':
    'Yerde {upcard} var; elinde doğal 21 (Blackjack) ile doğrudan kalınır.',
  'strategy.reason.insuranceTake':
    'Yerde As (A) var ve True Count {tc} (+3 ve üzeri); sigorta matematiksel olarak kârlı.',
  'strategy.reason.insuranceDeclineWithCount':
    'Yerde As (A) var ama True Count {tc} (+3 altında); temel stratejide sigorta uzun vadede kaybettirir.',
  'strategy.reason.insuranceDeclineBasic':
    'Yerde As (A) var; temel stratejide sigorta uzun vadede kasa avantajını artırır.',
  'strategy.reason.pairSplit':
    'Yerde {upcard} var, sende {pair} çifti var; eli iki ayrı el olarak bölmek beklenen değeri artırır.',
  'strategy.reason.pairDoubleTens':
    "Yerde {upcard} var, sende 5'li çift (10) var; bölmek yerine 10 toplamını ikiye katlamak çok daha güçlü.",
  'strategy.reason.pairStandTens':
    'Yerde {upcard} var, sende {pair} (toplam 20) var; bu güçlü eli bölmeye gerek yok, kal.',
  'strategy.reason.softDouble':
    'Yerde {upcard} var, sende {hand} (As esnekliği) var; yakma riskin olmadan güçlü karta ikiye katlanır.',
  'strategy.reason.softStand':
    'Yerde {upcard} var, sende {hand} var; yeterince güçlü toplam, risk almadan kal.',
  'strategy.reason.softHit':
    'Yerde {upcard} var, sende {hand} var; As sayesinde yakma riski yok, elini geliştirmek için kart çek.',
  'strategy.reason.hard17Plus':
    'Yerde {upcard} var, sende sert {total} var; 17 ve üzerinde kart çekmek yüksek yakma riski taşır, kal.',
  'strategy.reason.hardPatVsWeak':
    'Yerde zayıf {upcard} var, sende {total} var; krupiyenin yanma ihtimali yüksek, risk almadan kal.',
  'strategy.reason.hardHitVsStrong':
    'Yerde güçlü {upcard} var, sende {total} var; pasif kalmak yetmez, elini iyileştirmek için kart çek.',
  'strategy.reason.hardDouble11':
    'Yerde {upcard} var, sende {total} var; 10 veya As gelme şansı yüksek olduğundan ikiye katlamak en kârlı hamle.',
  'strategy.reason.hardDouble10':
    'Yerde {upcard} var, sende 10 var; tek kartla 20 yapma olasılığı yüksek olduğu için ikiye katla.',
  'strategy.reason.hardDouble9':
    'Yerde zayıf {upcard} var, sende 9 var; krupiye baskı altındayken tek kartla ikiye katlamak avantajlı.',
  'strategy.reason.hardHitLow':
    'Yerde {upcard} var, sende {total} var; yakma ihtimalin yok, elini güçlendirmek için kart çek.',
  'strategy.reason.hardHitDefault':
    'Yerde {upcard} var, sende {total} var; toplamı yükseltmek için kart çek.',

  // Engine Round Messages
  'engine.readyToBet': 'Bahis koy ve kartları dağıt',
  'engine.placeBetFirst': 'Önce bahis koymalısın',
  'engine.insufficientBankroll': 'Yetersiz kasa',
  'engine.bankrollRefilled': 'Kasa yenilendi! Bahis koy ve oyna',
  'engine.insurancePrompt': 'Krupiye As açtı — Sigorta almak ister misin?',
  'engine.dealerBlackjackWinInsurance': 'Krupiye Blackjack! Sigorta 2:1 ödedi',
  'engine.dealerBlackjackPush': 'Krupiye Blackjack — Berabere!',
  'engine.dealerBlackjack': 'Krupiye Blackjack!',
  'engine.playerBlackjack': 'Blackjack! 3:2 kazandın!',
  'engine.turnActive': 'Hamleni seç',
  'engine.handBust': "Bust! 21'i aştın",
  'engine.nextHand': 'Sonraki ele geçildi',
  'engine.dealerDrawing': 'Krupiye kart çekiyor...',
  'engine.splitLimit': 'Maksimum bölme sayısına ulaşıldı',
  'engine.roundWin': 'Tebrikler, kazandın!',
  'engine.roundPush': 'Berabere — Bahsin iade edildi',
  'engine.roundLose': 'Kasa kazandı',
  'engine.roundMixed': 'Bölünmüş eller tamamlandı',

  // Settings Modal
  'settings.title': 'Ayarlar',
  'settings.language': 'Dil',
  'settings.theme': 'Masa Teması',
  'settings.theme.emerald': 'Zümrüt',
  'settings.theme.navy': 'Lacivert',
  'settings.theme.burgundy': 'Bordo',
  'settings.theme.obsidian': 'Obsidyen',
  'settings.deckCount': 'Deste Sayısı',
  'settings.deckCountOption': '{count} Deste',
  'settings.dealerRule': 'Krupiye Kuralı',
  'settings.dealerRule.standSoft17': "Soft 17'de Kalır (S17)",
  'settings.dealerRule.hitSoft17': "Soft 17'de Çeker (H17)",
  'settings.animationSpeed': 'Animasyon Hızı',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Hızlı',
  'settings.sound': 'Ses Efektleri',
  'settings.soundOn': 'Açık',
  'settings.soundOff': 'Kapalı',
  'settings.coachSection': 'Strateji ve Sayma Koçu',
  'settings.coachEnabled': 'Koçu Aktif Et',
  'settings.countingEnabled': 'Hi-Lo Kart Sayma',
  'settings.showMoveHints': 'Hamle İpucunu Göster',
  'settings.hideCountValues': 'Değerleri Gizle (Sınav Modu)',
  'settings.startingBankroll': 'Başlangıç Kasası',
  'settings.bankrollPlaceholder': 'Örn: 1000',
  'settings.updatesSection': 'Güncelleme & Sürüm',
  'settings.versionLabel': 'Sürüm',
  'settings.checkUpdates': 'Güncellemeleri Denetle',
  'settings.checkingUpdates': 'Kontrol ediliyor...',
  'settings.downloadUpdate': 'İndir',
  'settings.installUpdate': 'Yeniden Başlat ve Kur',
  'settings.resetBankroll': 'Kasayı Sıfırla',
  'settings.resetStats': 'İstatistikleri Sıfırla',
  'settings.resetAll': 'Tümünü Sıfırla',
  'settings.confirmResetAll':
    'Tüm ayarlar, kasa ve istatistikler sıfırlanacak. Emin misin?',
  'settings.close': 'Kapat',

  // Updates
  'update.available': 'Yeni sürüm mevcut: v{version}',
  'update.downloading': 'Güncelleme indiriliyor... %{progress}',
  'update.ready': 'v{version} indirildi ve kuruluma hazır.',
  'update.upToDate': 'Uygulama güncel.',
  'update.checking': 'Güncelleme kontrol ediliyor...',
  'update.error': 'Güncelleme hatası: {message}',
  'update.later': 'Daha Sonra',

  // Stats Modal
  'stats.title': 'İstatistikler',
  'stats.handsPlayed': 'Toplam El',
  'stats.wins': 'Galibiyet',
  'stats.losses': 'Kayıp',
  'stats.pushes': 'Berabere',
  'stats.blackjacks': 'Blackjack',
  'stats.winRate': 'Kazanma Oranı',
  'stats.netProfit': 'Net Kâr/Zarar',
  'stats.bestStreak': 'En İyi Seri',
  'stats.biggestWin': 'En Büyük Kazanç',
  'stats.strategyTitle': 'Strateji Koçu Performansı',
  'stats.strategyAccuracy': 'Doğruluk Oranı',
  'stats.optimalMoves': 'Doğru Hamle',
  'stats.mistakesTotal': 'Toplam Hata',
  'stats.mistakesByCategory': 'Kategoriye Göre Hatalar',
  'stats.bankrollHistory': 'Kasa Geçmişi',
  'stats.noHistory': 'Grafik için en az 2 el oynayın.',
  'stats.reset': 'Sıfırla',
  'stats.close': 'Kapat'
} as const

export type TranslationKey = keyof typeof tr
export type TranslationDict = Record<TranslationKey, string>
