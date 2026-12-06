import type { TranslationDict } from './tr'

export const la: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Fasces',
  'topbar.shoe': 'Theca',
  'topbar.bankroll': 'Arca',
  'topbar.refill': 'Reple',
  'topbar.coach': 'Magister',
  'topbar.coachToggleAria': 'Magistrum consilii et numerandi muta',
  'topbar.languageAria': 'Linguam elige',
  'topbar.mute': 'Sonum sile',
  'topbar.unmute': 'Sonum aperi',
  'topbar.stats': 'Rationes',
  'topbar.settings': 'Praecepta',

  // Table & Shoe
  'table.dealerStands17': 'Mensarius in XVII stat',
  'table.dealerHitsSoft17': 'Mensarius mollem XVII trahit',
  'table.rulesLine':
    'BLACKJACK III AD II SOLVIT · {dealerRule} · CAUTIO II AD I SOLVIT',
  'table.dealer': 'Mensarius',
  'table.player': 'Lusor',
  'table.handNumber': 'Manus {index}',
  'table.insuranceChip': 'Cautio: ${amount}',
  'table.shuffleToast': 'Theca denuo miscetur…',
  'shoe.label': 'Theca',
  'shoe.title': 'Chartae reliquae: {remaining} / {total}',

  // Hand
  'hand.bet': 'Sors',
  'hand.outcome.blackjack': 'BLACKJACK!',
  'hand.outcome.win': 'VICTORIA',
  'hand.outcome.push': 'AEQUUM',
  'hand.outcome.bust': 'EXCESSUS',
  'hand.outcome.lose': 'CLADES',

  // ActionBar
  'action.insurancePrompt': 'Cautio (2:1 solvit)',
  'action.takeInsurance': 'Cautionem Sume',
  'action.declineInsurance': 'Noli, Perge',
  'action.hit': 'Trahe',
  'action.stand': 'Sta',
  'action.double': 'Dupla',
  'action.split': 'Divide',
  'action.dealerDrawing': 'Mensarius chartam trahit...',

  // ChipTray / Betting
  'bet.lastBet': 'Sors Prior',
  'bet.currentBet': 'Sors',
  'bet.clear': 'Absterge',
  'bet.repeat': 'Itera',
  'bet.doubleBet': '2x',
  'bet.allIn': 'Omnia',
  'bet.redeal': 'Iterum Distribue (${amount})',
  'bet.deal': 'Distribue',
  'bet.spaceHint': 'Space',

  // Hi-Lo Counting
  'counting.advantage.player': 'Commodum Lusoris',
  'counting.advantage.neutral': 'Aequilibrium',
  'counting.advantage.dealer': 'Commodum Mensae',
  'counting.summary.player':
    'Theca dives (+TC): Lusori favet; tempus aptum maioribus sortibus.',
  'counting.summary.neutral':
    'Theca aequa: Artem primariam serva et sortem solitam pone.',
  'counting.summary.dealer':
    'Theca inops (-TC): Mensa praevalet; sors minima commendatur.',

  // Coach HUD & Feedback
  'coach.title': 'HI-LO',
  'coach.rcLabel': 'RC',
  'coach.tcLabel': 'TC',
  'coach.decksLeft': '{decks} fasces',
  'coach.cardsLeft': '{cards} chartae',
  'coach.hiddenBadge': 'Probatio',
  'coach.hiddenCountHint': 'Numeri celati',
  'coach.helpAria': 'Quid sunt RC et TC?',
  'coach.helpTitle': 'Quid sunt RC & TC?',
  'coach.helpRcDesc':
    'Numerus Currens (RC): Summa chartarum in mensa apertarum — 2–6 (+1), 7–9 (0) et 10–A (-1).',
  'coach.helpTcDesc':
    'Numerus Verus (TC): RC ÷ Fasces Reliqui. Verum commodum ostendit (+2 et supra lusori favet).',
  'coach.peekAdvice': 'Consilium et rationem huius manus vide',
  'coach.suggestedPrefix': 'Consilium',
  'coach.category.hard': 'Manus Dura',
  'coach.category.soft': 'Manus Mollis',
  'coach.category.pair': 'Par',
  'coach.category.insurance': 'Cautio',
  'coach.feedback.goodTitle': 'Optimum Consilium!',
  'coach.feedback.mistakeTitle': 'Error Artis',
  'coach.feedback.goodDetail': '{chosen} arti primariae congruit.',
  'coach.feedback.mistakeDetail': 'Pro {chosen} potius {recommended} commendatur.',

  // Strategy Actions & Reasons
  'strategy.action.hit': 'Trahe',
  'strategy.action.stand': 'Sta',
  'strategy.action.double': 'Dupla',
  'strategy.action.split': 'Divide',
  'strategy.action.insurance': 'Cautionem Sume',
  'strategy.action.decline_insurance': 'Cautionem Recusa',
  'strategy.dealerHas': 'Mensarius {upcard} ostendit',
  'strategy.reason.blackjack':
    'Mensarius {upcard} ostendit; XXI naturalem (Blackjack) habes, ergo statim sta.',
  'strategy.reason.insuranceTake':
    'Mensarius As (A) ostendit et Numerus Verus est {tc} (+3 aut maior); cautio ratione lucrosa est.',
  'strategy.reason.insuranceDeclineWithCount':
    'Mensarius As (A) ostendit, sed Numerus Verus est {tc} (infra +3); cautio diu damnum affert.',
  'strategy.reason.insuranceDeclineBasic':
    'Mensarius As (A) ostendit; cautio commodum mensae longius auget.',
  'strategy.reason.pairSplit':
    'Mensarius {upcard} ostendit et par {pair} habes; in duas manus dividere valorem auget.',
  'strategy.reason.pairDoubleTens':
    'Mensarius {upcard} ostendit et par V (summa X) habes; X duplare melius est quam dividere.',
  'strategy.reason.pairStandTens':
    'Mensarius {upcard} ostendit et {pair} (summa XX) habes; manus firmissima est, noli dividere, sta.',
  'strategy.reason.softDouble':
    'Mensarius {upcard} ostendit et {hand} (As flexibile) habes; sine periculo excessus dupla.',
  'strategy.reason.softStand':
    'Mensarius {upcard} ostendit et {hand} habes; summa satis firma est, sine periculo sta.',
  'strategy.reason.softHit':
    'Mensarius {upcard} ostendit et {hand} habes; ob As excedere non potes, trahe ad augendum.',
  'strategy.reason.hard17Plus':
    'Mensarius {upcard} ostendit et {total} durum habes; a XVII trahere periculum excessus fert, sta.',
  'strategy.reason.hardPatVsWeak':
    'Mensarius infirmum {upcard} ostendit et {total} habes; mensarius saepe excedet, ergo sta.',
  'strategy.reason.hardHitVsStrong':
    'Mensarius validum {upcard} ostendit et {total} habes; stare non sufficit, trahe ad meliorandum.',
  'strategy.reason.hardDouble11':
    'Mensarius {upcard} ostendit et {total} habes; magna spes chartae X aut As duplare optimum facit.',
  'strategy.reason.hardDouble10':
    'Mensarius {upcard} ostendit et X habes; probabilitas XX una charta faciendi duplare suadet.',
  'strategy.reason.hardDouble9':
    'Mensarius infirmum {upcard} ostendit et IX habes; duplare infirmitate mensarii utitur.',
  'strategy.reason.hardHitLow':
    'Mensarius {upcard} ostendit et {total} habes; proxima charta excedere non potes, trahe.',
  'strategy.reason.hardHitDefault':
    'Mensarius {upcard} ostendit et {total} habes; trahe ut summam augeas.',

  // Engine Round Messages
  'engine.readyToBet': 'Sortem pone et chartas distribue',
  'engine.placeBetFirst': 'Primum sortem ponere debes',
  'engine.insufficientBankroll': 'Arca non sufficit',
  'engine.bankrollRefilled': 'Arca repleta est! Sortem pone et lude',
  'engine.insurancePrompt': 'Mensarius As aperuit — Visne cautionem sumere?',
  'engine.dealerBlackjackWinInsurance': 'Mensarii Blackjack! Cautio 2:1 solvit',
  'engine.dealerBlackjackPush': 'Mensarii Blackjack — Aequum!',
  'engine.dealerBlackjack': 'Mensarii Blackjack!',
  'engine.playerBlackjack': 'Blackjack! 3:2 vicisti!',
  'engine.turnActive': 'Consilium tuum elige',
  'engine.handBust': 'Excessus! XXI superasti',
  'engine.nextHand': 'Ad manum proximam transitum',
  'engine.dealerDrawing': 'Mensarius chartam trahit...',
  'engine.splitLimit': 'Maximus divisionum numerus attactus',
  'engine.roundWin': 'Macte, vicisti!',
  'engine.roundPush': 'Aequum — Sors reddita est',
  'engine.roundLose': 'Mensarius vicit',
  'engine.roundMixed': 'Manus divisae perfectae',

  // Settings Modal
  'settings.title': 'Praecepta',
  'settings.language': 'Lingua',
  'settings.theme': 'Color Mensae',
  'settings.theme.emerald': 'Smaragdus',
  'settings.theme.navy': 'Caeruleus',
  'settings.theme.burgundy': 'Purpureus',
  'settings.theme.obsidian': 'Obsidianus',
  'settings.deckCount': 'Numerus Fascicium',
  'settings.deckCountOption': '{count} Fasces',
  'settings.dealerRule': 'Lex Mensarii',
  'settings.dealerRule.standSoft17': 'In Molli XVII Stat (S17)',
  'settings.dealerRule.hitSoft17': 'Mollem XVII Trahit (H17)',
  'settings.animationSpeed': 'Celeritas Motus',
  'settings.speed.normal': 'Usitata',
  'settings.speed.fast': 'Celeris',
  'settings.sound': 'Soni Ludi',
  'settings.soundOn': 'Aperti',
  'settings.soundOff': 'Clausi',
  'settings.coachSection': 'Magister Artis et Numerandi',
  'settings.coachEnabled': 'Magistrum Excita',
  'settings.countingEnabled': 'Numeratio Hi-Lo',
  'settings.showMoveHints': 'Monita Consilii Ostende',
  'settings.hideCountValues': 'Numeros Cela (Probatio)',
  'settings.startingBankroll': 'Arca Initialis',
  'settings.bankrollPlaceholder': 'ex. gr. 1000',
  'settings.updatesSection': 'Renovationes et Versio',
  'settings.versionLabel': 'Versio',
  'settings.checkUpdates': 'Renovationes Quaere',
  'settings.checkingUpdates': 'Quaeritur...',
  'settings.downloadUpdate': 'Detrahe',
  'settings.installUpdate': 'Iterum Incipe et Institue',
  'settings.resetBankroll': 'Arcam Redintegra',
  'settings.resetStats': 'Rationes Dele',
  'settings.resetAll': 'Omnia Redintegra',
  'settings.confirmResetAll':
    'Omnia praecepta, arca et rationes delebuntur. Certusne es?',
  'settings.close': 'Claude',

  // Updates
  'update.available': 'Nova versio praesto est: v{version}',
  'update.downloading': 'Renovatio detrahitur... {progress}%',
  'update.ready': 'v{version} detraheta et ad instituendum parata.',
  'update.upToDate': 'Applicatio novissima est.',
  'update.checking': 'Renovationes quaeruntur...',
  'update.error': 'Error renovationis: {message}',
  'update.later': 'Postea',

  // Stats Modal
  'stats.title': 'Rationes',
  'stats.handsPlayed': 'Manus Lusae',
  'stats.wins': 'Victoriae',
  'stats.losses': 'Clades',
  'stats.pushes': 'Aequa',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Ratio Victoriae',
  'stats.netProfit': 'Lucrum / Damnum',
  'stats.bestStreak': 'Optima Series',
  'stats.biggestWin': 'Maxima Victoria',
  'stats.strategyTitle': 'Peritia Magistri Artis',
  'stats.strategyAccuracy': 'Accuratio',
  'stats.optimalMoves': 'Optima Consilia',
  'stats.mistakesTotal': 'Errores Totales',
  'stats.mistakesByCategory': 'Errores per Genera',
  'stats.bankrollHistory': 'Historia Arcae',
  'stats.noHistory': 'Saltem II manus lude ut tabulam videas.',
  'stats.reset': 'Dele',
  'stats.close': 'Claude'
}
