import type { TranslationDict } from './tr'

export const la: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Fasces',
  'topbar.shoe': 'Theca',
  'topbar.bankroll': 'Arca',
  'topbar.refill': 'Reple',
  'topbar.coach': 'Magister',
  'topbar.coachDisableTitle': 'Magistrum consilii claude',
  'topbar.coachEnableTitle': 'Magistrum consilii excita',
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
  'table.insuranceChipLabel': 'Cautio ${amount}',
  'table.insuranceWonBadge': '(Vicit · 2:1)',
  'table.insuranceLostBadge': '(Amissa)',
  'table.shuffleToast': 'Theca denuo miscetur…',
  'table.reshuffledNotice': 'Theca denuo mixta ({count} fasces)',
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
  'counting.betHint.standard': '1x solita',
  'counting.betHint.min': '1x minima',
  'counting.betHint.medium': '2x–3x sors',
  'counting.betHint.high': '4x sors',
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
  'coach.showCountTitle': 'Numerum Ostende',
  'coach.hideCountTitle': 'Numerum Cela (Probatio)',
  'coach.hideCountAria': 'Numerum Cela',
  'coach.rcTooltip': 'Numerus Currens: Summa Hi-Lo chartarum apertarum',
  'coach.tcTooltip': 'Numerus Verus: RC / Fasces Reliqui — verum mensae commodum ostendit',
  'coach.recommendedBetLabel': 'Sors suasa:',
  'coach.helpAria': 'De verbis Hi-Lo disce',
  'coach.guideTitle': 'Dux Numerationis Hi-Lo',
  'coach.guideRcTerm': 'RC (Numerus Currens):',
  'coach.guideRcBody': 'Summa chartarum apertarum ex quo theca mixta est.',
  'coach.guideTcTerm': 'TC (Numerus Verus):',
  'coach.guideTcBody': 'RC / Fasces Reliqui. Verum mensae commodum ostendit.',
  'coach.guidePlayerEdge': 'Commodum lusoris',
  'coach.guideDealerEdge': 'Commodum mensae',
  'coach.closeAdviceAria': 'Monitum claude',
  'coach.guideCloseAria': 'Ducem claude',
  'coach.handContext': 'Mensarius: {dealer} · Manus: {hand}',
  'coach.streak': 'Series: {streak}',
  'coach.youChose': '(Tu: {chosen})',
  'coach.correctPrefix': 'Recte:',
  'coach.recommendedPrefix': 'Suasum:',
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

  // Strategy Labels & Reasons
  'strategy.action.hit': 'Trahe',
  'strategy.action.stand': 'Sta',
  'strategy.action.double': 'Dupla',
  'strategy.action.split': 'Divide',
  'strategy.action.insurance': 'Cautionem Sume',
  'strategy.action.decline_insurance': 'Cautionem Recusa',
  'strategy.ace': 'As',
  'strategy.pairHand': '{rank1},{rank2} par',
  'strategy.softHand': '{cards} (Molle {total})',
  'strategy.insuranceHand': 'Cautio',
  'strategy.dealerHas': 'Mensarius {upcard} ostendit',
  'strategy.reason.pairAces':
    'Cum {cards} habeas, par As dividere duo initia XI summa spe victoriae praebet.',
  'strategy.reason.pair8s':
    'Cum {cards} summa XVI sit manus debilissima, dividendo contra {upcard} duas spes XVIII paras.',
  'strategy.reason.pair9sStand':
    'Contra {upcard} manus {cards} (18) iam firma est; sta potius quam in duas debiliores dividas.',
  'strategy.reason.pair9sSplit':
    'Contra {upcard} par {cards} divide ut duas manus XIX+ petas.',
  'strategy.reason.pair7sSplit':
    'Contra infirmam {upcard} divide {cards} (14) ut duas manus XVII instituas.',
  'strategy.reason.pair6sSplit':
    'Cum {upcard} mensarii in periculo excessus sit, divide {cards} (12) duabus manibus certaturus.',
  'strategy.reason.pair4sSplit':
    'Contra infirmissimam {upcard}, {cards} divide et occasiones duplandi quaere.',
  'strategy.reason.pair23sSplit':
    'Contra {upcard} par {cards} dividere ex parva summa vim auget.',
  'strategy.reason.soft20Plus':
    'Manum {cards} (Molle {total}) fere invictam habes — etiam contra {upcard} sine periculo sta.',
  'strategy.reason.soft19Double':
    'Lege H17 contra VI periculosam, Molle XIX ({cards}) sine periculo excessus duplatur.',
  'strategy.reason.soft19Stand':
    'Molle XIX ({cards}) numerus validissimus est — contra {upcard} integer sta.',
  'strategy.reason.soft18Double':
    'Contra infirmam {upcard}, Molle XVIII ({cards}) ad maius lucrum sine periculo excessus dupla.',
  'strategy.reason.soft18StandFromDouble':
    'Cum duplare non liceat, stare cum Molli XVIII ({cards}) contra {upcard} tutissimum est.',
  'strategy.reason.soft18Stand':
    'Mensarius cum {upcard} saepe XVII–XVIII facit — cum firma Molli XVIII ({cards}) sta.',
  'strategy.reason.soft18Hit':
    'Contra validam {upcard} XVIII saepe vincitur — As te in {cards} (Molle 18) protegit, trahe.',
  'strategy.reason.soft17Double':
    'Contra infirmam {upcard}, Molle XVII ({cards}) sine periculo ad melius dupla.',
  'strategy.reason.soft17HitFromDouble':
    'Noli in Molli XVII ({cards}) consistere; dum As protegit, trahe ad XVIII–XXI.',
  'strategy.reason.soft17Hit':
    'XVII contra {upcard} raro sufficit — {cards} (Molle 17) excedere nequit, trahe.',
  'strategy.reason.soft1516Double':
    'Mensarius cum {upcard} facile excedit — Molle {total} ({cards}) dupla ad commodum augendum.',
  'strategy.reason.soft1516HitFromDouble':
    'Cum Molli {total} ({cards}), sine periculo excessus trahe.',
  'strategy.reason.soft1516Hit':
    'Cum Molli {total} ({cards}) ob As XXI superare non potes — trahe ad augendum.',
  'strategy.reason.soft1314Double':
    'Contra infirmam {upcard}, Molle {total} ({cards}) sine ullo periculo excessus dupla.',
  'strategy.reason.softLowHit':
    'Cum Molli {total} ({cards}) proxima charta excedere non potes — contra {upcard} trahe.',
  'strategy.reason.hard17Plus':
    'Ex {cards} ({total}) trahere magnum excessus periculum habet — etiam contra {upcard} sta.',
  'strategy.reason.hard1316Stand':
    'Mensarius cum {upcard} ad XVII trahere debet et saepe excedet — cum {total} ({cards}) sta.',
  'strategy.reason.hard1316Hit':
    'Contra validam {upcard} mensarius XVII+ probabiliter habebit — cum {total} ({cards}) trahe.',
  'strategy.reason.hard12Stand':
    'Mensarius cum {upcard} facile excedet — in XII ({cards}) sta nec charta X pereas.',
  'strategy.reason.hard12Hit':
    'Mensarius cum {upcard} rarius quam IV–VI excedit — potius quam in XII ({cards}) maneas, trahe.',
  'strategy.reason.hard11Double':
    'Cum {cards} (11) contra {upcard}, abundantia chartarum X ad XXI duplare optimum reddit.',
  'strategy.reason.hard11Hit':
    'In ludo S17 plurium fasciculorum contra As, cum XI ({cards}) simpliciter trahe.',
  'strategy.reason.hard10Double':
    'Contra {upcard}, {cards} (10) magnam spem XX faciendi habet — dupla.',
  'strategy.reason.hard10HitStrong':
    'Tua {cards} (10) initium firmum est — contra {upcard} trahe.',
  'strategy.reason.hard10HitVsHigh':
    'Contra validam {upcard} noli X ({cards}) una charta concludere — simpliciter trahe.',
  'strategy.reason.hard9Double':
    'Contra infirmam {upcard}, IX ({cards}) duplare spe XIX lucrosum est.',
  'strategy.reason.hard9HitFromDouble':
    'Cum {cards} (9), trahe ut summam augeas.',
  'strategy.reason.hard9Hit':
    'Contra {upcard} nulla est utilitas duplandi IX ({cards}) — trahe.',
  'strategy.reason.hardLowHit':
    'Nulla charta {cards} ({total}) superare potest — contra {upcard} trahe.',
  'strategy.reason.insuranceTake':
    'Mensarius As ostendit et Numerus Verus +3 superat — theca chartis X dives cautionem lucrosam facit.',
  'strategy.reason.insuranceDecline':
    'Etiam contra As charta clausa X est tantum ~30% temporis — cautio commodum mensae auget.',

  // Engine Round Messages
  'engine.betPlacePrompt': 'Sortem pone et Distribue preme',
  'engine.betReady': 'Sors parata — Distribue preme',
  'engine.dealing': 'Chartae distribuuntur...',
  'engine.yourTurn': 'Tua vice',
  'engine.insuranceOffer': 'Mensarius As aperuit — Visne Cautionem?',
  'engine.noDealerBlackjackTurn': 'Mensarius Blackjack non habet — Tua vice',
  'engine.handTurn': 'Tua vice pro manu {index}',
  'engine.dealerTurn': 'Mensarius ludit...',
  'engine.splitAces': 'As divisi — una charta utrique data',
  'engine.handSplit': 'Manus divisa — manus 1 luditur',
  'engine.roundBlackjack': 'BLACKJACK! 3:2 praemium vicisti!',
  'engine.roundDealerBustWin': 'Mensarius excessit — Vicisti!',
  'engine.roundWin': 'Macte, vicisti!',
  'engine.roundBothBlackjack': 'Uterque Blackjack — Aequum',
  'engine.roundPush': 'Aequum (Push) — Sors reddita',
  'engine.roundBust': 'Ultra XXI (Excessus)',
  'engine.roundDealerBlackjack': 'Mensarius Blackjack habet',
  'engine.roundDealerWin': 'Mensarius vicit',
  'engine.roundFinished': 'Manus perfecta',
  'engine.splitAllWin': 'Omnes {wins} manus vicisti!',
  'engine.splitAllLose': 'Mensarius omnes manus vicit',
  'engine.splitSummary': 'Exitus: {wins} Victoriae · {pushes} Aequa · {losses} Clades',
  'engine.bankrollRefilled': 'Arca ad ${amount} repleta est',

  // Settings Modal
  'settings.title': 'Praecepta Mensae',
  'settings.subtitle': 'Leges, color, lingua et soni ludi',
  'settings.language': 'Lingua',
  'settings.theme': 'Color Mensae',
  'settings.theme.emerald': 'Mensa Smaragdina',
  'settings.theme.burgundy': 'Velum Purpureum',
  'settings.theme.midnight': 'Caeruleum Noctis',
  'settings.theme.obsidian': 'Obsidianus VIP',
  'settings.deckCount': 'Numerus Fascicium',
  'settings.deckCountOption': '{count} Fasces',
  'settings.dealerRule': 'Lex Mensarii Molli XVII',
  'settings.dealerRule.standSoft17': 'S17 — Mensarius in omni XVII stat (Solita)',
  'settings.dealerRule.hitSoft17': 'H17 — Mensarius mollem XVII trahit',
  'settings.animationSpeed': 'Celeritas Mensarii',
  'settings.speed.normal': 'Usitata',
  'settings.speed.fast': 'Celeris',
  'settings.sound': 'Soni Ludi',
  'settings.soundOn': 'Aperti',
  'settings.soundOff': 'Clausi',
  'settings.ambience': 'Aura Triclinii',
  'settings.ambienceDesc': 'Lenis sonus ambientis aulae lusoriae',
  'settings.coachSection': 'Magister Artis et Numerandi',
  'settings.coachEnabled': 'Magister Artis',
  'settings.countingEnabled': 'Numeratio Hi-Lo',
  'settings.showMoveHints': 'Monita Ante Consilium',
  'settings.hideCountValues': 'Numeros Cela (Probatio)',
  'settings.startingBankroll': 'Arca Initialis',
  'settings.refillNow': 'Arcam Nunc Reple',
  'settings.bankrollPlaceholder': 'ex. gr. 1000',
  'settings.updatesSection': 'Renovationes et Versio',
  'settings.versionLabel': 'Versio App',
  'settings.checkUpdates': 'Renovationes Quaere',
  'settings.checkingUpdates': 'Renovationes quaeruntur...',
  'settings.downloadUpdate': 'Detrahe',
  'settings.installUpdate': 'Iterum Incipe et Renova',
  'settings.resetBankroll': 'Arcam Redintegra',
  'settings.resetStats': 'Rationes Dele',
  'settings.resetAll': 'Omnia Redintegra',
  'settings.confirmResetAll':
    'Omnia praecepta, arca et rationes delebuntur. Certusne es?',
  'settings.checkShort': 'Quaere',
  'settings.checkingShort': 'Quaerit...',
  'settings.ok': 'Bene',
  'settings.close': 'Claude',

  // Updates
  'update.available': 'Nova versio praesto est: v{version}',
  'update.downloading': 'v{version} detrahitur... {progress}%',
  'update.ready': 'v{version} ad instituendum parata est',
  'update.upToDate': 'Novissima versione uteris',
  'update.checking': 'Renovationes quaeruntur...',
  'update.error': 'Servus renovationum attingi non potuit',
  'update.downloadFailed': 'Detractio defecit',
  'update.downloadInBrowser': 'In Navigatro Detrahe',
  'update.updateNow': 'Renova',
  'update.dismissAria': 'Monitum renovationis claude',
  'update.releaseSource': 'Per GitHub Releases inspicitur',
  'update.retry': 'Itera',
  'update.currentVersion': '(nunc: v{version})',
  'update.later': 'Postea',

  // Stats Modal
  'stats.title': 'Rationes',
  'stats.subtitle': 'Summa peritiae in loco servata',
  'stats.handsPlayed': 'Manus Lusae',
  'stats.handsPlayedLabel': 'Manus:',
  'stats.decisionsLabel': 'Consilia:',
  'stats.categoryMistake': '{label} errores: {count}',
  'stats.recentRounds': 'Ludi Recentes',
  'stats.dealerTotal': 'Mensarius: {total}',
  'stats.betAmount': 'Sors ${amount}',
  'stats.outcomeShort.bj': 'BJ',
  'stats.outcomeShort.win': 'Victoria',
  'stats.outcomeShort.push': 'Aequum',
  'stats.outcomeShort.bust': 'Excessus',
  'stats.outcomeShort.lose': 'Clades',
  'stats.wins': 'Victoriae',
  'stats.losses': 'Clades',
  'stats.pushes': 'Aequa',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Ratio Victoriae',
  'stats.netProfit': 'Lucrum / Damnum',
  'stats.bestStreak': 'Optima Series',
  'stats.biggestWin': 'Maxima Victoria',
  'stats.strategyTitle': 'Peritia Artis',
  'stats.strategySubtitle': 'Accuratio consiliorum Basic Strategy',
  'stats.strategyAccuracy': 'Accuratio',
  'stats.optimalMoves': 'Optima Consilia',
  'stats.mistakesTotal': 'Errores Totales',
  'stats.mistakesByCategory': 'Errores per Genera',
  'stats.bankrollHistory': 'Tabula Arcae',
  'stats.chartAria': 'Tabula arcae',
  'stats.historyLimitNote': 'Ultimi XXX ludi servantur',
  'stats.noRounds': 'Nullus ludus adhuc perfectus est.',
  'stats.noHistory': 'Saltem II manus lude ut tabulam videas.',
  'stats.reset': 'Rationes Dele',
  'stats.close': 'Claude',

  // Lounges, Side Bets & Badges
  'lounge.modalTitle': 'Aulae VIP et Insignia',
  'lounge.modalSubtitle': 'Arca et usu mensas nobiliores aperi',
  'lounge.tabLounges': 'Aulae',
  'lounge.tabBadges': 'Insignia',
  'lounge.activeBadge': 'Mensa Praesens',
  'lounge.lockedBadge': 'Clausa',
  'lounge.enterButton': 'Mensa Ingredere',
  'lounge.limitsLine': 'Fines: ${min} – ${max}',
  'lounge.sideBetLimit': 'Max. sors lateralis: ${max}',
  'lounge.unlockCondition': 'Aperitur: ${bankroll} arca aut {hands} manus',
  'lounge.unlockedToast': 'Nova Aula Aperta: {name}!',
  'lounge.lounge.name': 'Classic Lounge',
  'lounge.lounge.tagline': 'Mensa pacata finibus aequis',
  'lounge.monte-carlo.name': 'Monte Carlo',
  'lounge.monte-carlo.tagline': 'Pannus nocturnus et cursus medius',
  'lounge.high-roller.name': 'High Roller',
  'lounge.high-roller.tagline': 'Velum purpureum et sortes graves',
  'lounge.vip-privet.name': 'Conclave Privatum VIP',
  'lounge.vip-privet.tagline': 'Mensa obsidiana quattuor fasciculorum — summa alea',

  'table.hotStreak': 'Series Fervida: {streak}x',
  'bet.tableLimits': 'Mensa: ${min}–${max}',

  'sidebet.perfectPairs': 'Paria Perfecta',
  'sidebet.perfectPairsHint': 'Usque ad 25:1',
  'sidebet.twentyOnePlusThree': '21+3',
  'sidebet.twentyOnePlusThreeHint': 'Usque ad 100:1',
  'sidebet.clearAria': 'Sortem lateralem absterge',
  'sidebet.outcome.perfect-pair': 'Par Perfectum (25:1)',
  'sidebet.outcome.colored-pair': 'Par Coloratum (12:1)',
  'sidebet.outcome.mixed-pair': 'Par Mixtum (6:1)',
  'sidebet.outcome.suited-trips': 'Tria Eiusdem Signi (100:1)',
  'sidebet.outcome.straight-flush': 'Ordo Eiusdem Signi (40:1)',
  'sidebet.outcome.three-of-a-kind': 'Tria Pares (30:1)',
  'sidebet.outcome.straight': 'Ordo (10:1)',
  'sidebet.outcome.flush': 'Color (5:1)',
  'sidebet.outcome.none': 'Clades',

  'badge.unlockedToast': 'Insigne Partum: {name}!',
  'badge.first-blackjack.title': 'XXI Naturalis',
  'badge.first-blackjack.desc': 'Primum Blackjack naturalem adipisce.',
  'badge.hot-streak-3.title': 'Mensa Fervens',
  'badge.hot-streak-3.desc': 'Tres ludos deinceps vince.',
  'badge.hot-streak-5.title': 'Invictus',
  'badge.hot-streak-5.desc': 'Quinque ludos deinceps vince.',
  'badge.side-bet-hit.title': 'Venator Lateris',
  'badge.side-bet-hit.desc': 'Sortem Perfect Pairs aut 21+3 vince.',
  'badge.side-bet-big.title': 'Magnus Multiplicator',
  'badge.side-bet-big.desc': 'Praemium 25:1 aut maius in sorte laterali consequere.',
  'badge.strategy-master-10.title': 'Magister Artis',
  'badge.strategy-master-10.desc': 'Decem optima consilia deinceps cum magistro fac.',
  'badge.high-roller-unlock.title': 'Sodalis High Roller',
  'badge.high-roller-unlock.desc': 'Aulam High Roller aperi.',
  'badge.vip-privet-unlock.title': 'Electus Conclavis',
  'badge.vip-privet-unlock.desc': 'Conclave Privatum VIP aperi.'
}
