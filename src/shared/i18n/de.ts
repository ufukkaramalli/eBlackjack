import type { TranslationDict } from './tr'

export const de: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Decks',
  'topbar.shoe': 'Schuh',
  'topbar.bankroll': 'Guthaben',
  'topbar.refill': 'Auffüllen',
  'topbar.coach': 'Coach',
  'topbar.coachDisableTitle': 'Strategie-Coach ausschalten',
  'topbar.coachEnableTitle': 'Strategie-Coach einschalten',
  'topbar.coachToggleAria': 'Strategie- und Zähl-Coach ein-/ausschalten',
  'topbar.tablemates': 'Mitspieler',
  'topbar.tablematesEnableTitle': 'KI-Mitspieler aktivieren',
  'topbar.tablematesDisableTitle': 'KI-Mitspieler deaktivieren',
  'topbar.languageAria': 'Sprache wählen',
  'topbar.mute': 'Ton aus',
  'topbar.unmute': 'Ton an',
  'topbar.stats': 'Statistiken',
  'topbar.settings': 'Einstellungen',

  // Table & Shoe
  'table.dealerStands17': 'Dealer bleibt bei jeder 17',
  'table.dealerHitsSoft17': 'Dealer zieht bei Soft 17',
  'table.rulesLine':
    'BLACKJACK ZAHLT 3:2 · {dealerRule} · VERSICHERUNG ZAHLT 2:1',
  'table.dealer': 'Dealer',
  'table.player': 'Spieler',
  'table.handNumber': 'Hand {index}',
  'table.insuranceChip': 'Versicherung: ${amount}',
  'table.insuranceChipLabel': 'Versicherung ${amount}',
  'table.insuranceWonBadge': '(Gewonnen · 2:1)',
  'table.insuranceLostBadge': '(Verloren)',
  'table.shuffleToast': 'Kartenschuh wird neu gemischt…',
  'table.reshuffledNotice': 'Schuh neu gemischt ({count} Decks)',
  'shoe.label': 'Schuh',
  'shoe.title': 'Verbleibende Karten: {remaining} / {total}',

  // Hand
  'hand.bet': 'Einsatz',
  'hand.outcome.blackjack': 'BLACKJACK!',
  'hand.outcome.win': 'GEWONNEN',
  'hand.outcome.push': 'UNENTSCHIEDEN',
  'hand.outcome.bust': 'ÜBERKAUFT',
  'hand.outcome.lose': 'VERLOREN',

  // ActionBar
  'action.insurancePrompt': 'Versicherung (zahlt 2:1)',
  'action.takeInsurance': 'Versichern',
  'action.declineInsurance': 'Nein, weiter',
  'action.hit': 'Ziehen',
  'action.stand': 'Halten',
  'action.double': 'Verdoppeln',
  'action.split': 'Teilen',
  'action.dealerDrawing': 'Dealer zieht...',

  // ChipTray / Betting
  'bet.lastBet': 'Letzter Einsatz',
  'bet.currentBet': 'Einsatz',
  'bet.clear': 'Löschen',
  'bet.repeat': 'Wiederholen',
  'bet.doubleBet': '2x',
  'bet.allIn': 'All-In',
  'bet.redeal': 'Erneut geben (${amount})',
  'bet.deal': 'Geben',
  'bet.spaceHint': 'Space',

  // Hi-Lo Counting
  'counting.advantage.player': 'Spielervorteil',
  'counting.advantage.neutral': 'Neutral',
  'counting.advantage.dealer': 'Hausvorteil',
  'counting.betHint.standard': '1x Standard',
  'counting.betHint.min': '1x Minimum',
  'counting.betHint.medium': '2x–3x Einsatz',
  'counting.betHint.high': '4x Einsatz',
  'counting.summary.player':
    'Hoher Schuh (+TC): Vorteil für den Spieler; geeignet für höhere Einsätze.',
  'counting.summary.neutral':
    'Ausgeglichener Schuh: Basisstrategie spielen und Standardeinsatz setzen.',
  'counting.summary.dealer':
    'Niedriger Schuh (-TC): Vorteil bei der Bank; Mindesteinsatz empfohlen.',

  // Coach HUD & Feedback
  'coach.title': 'HI-LO',
  'coach.rcLabel': 'RC',
  'coach.tcLabel': 'TC',
  'coach.decksLeft': '{decks} Decks',
  'coach.cardsLeft': '{cards} Karten',
  'coach.hiddenBadge': 'Prüfmodus',
  'coach.hiddenCountHint': 'Werte verborgen',
  'coach.showCountTitle': 'Zählung anzeigen',
  'coach.hideCountTitle': 'Zählung verbergen (Prüfmodus)',
  'coach.hideCountAria': 'Zählung verbergen',
  'coach.rcTooltip': 'Running Count: Laufende Hi-Lo-Summe offener Karten',
  'coach.tcTooltip': 'True Count: RC / Restdecks — zeigt den wahren Tischvorteil',
  'coach.recommendedBetLabel': 'Empfohlener Einsatz:',
  'coach.helpAria': 'Infos zu Hi-Lo-Begriffen',
  'coach.guideTitle': 'Hi-Lo Zählhilfe',
  'coach.guideRcTerm': 'RC (Running Count):',
  'coach.guideRcBody': 'Laufende Summe aller seit dem Mischen offenen Karten.',
  'coach.guideTcTerm': 'TC (True Count):',
  'coach.guideTcBody': 'RC / Restdecks. Zeigt den echten Tischvorteil.',
  'coach.guidePlayerEdge': 'Spielervorteil',
  'coach.guideDealerEdge': 'Hausvorteil',
  'coach.closeAdviceAria': 'Hinweis schließen',
  'coach.guideCloseAria': 'Hilfe schließen',
  'coach.handContext': 'Dealer: {dealer} · Hand: {hand}',
  'coach.streak': 'Serie: {streak}',
  'coach.youChose': '(Du: {chosen})',
  'coach.correctPrefix': 'Richtig:',
  'coach.recommendedPrefix': 'Empfohlen:',
  'coach.helpTitle': 'Was sind RC & TC?',
  'coach.helpRcDesc':
    'Running Count (Laufende Zählung): Summe der offenen Karten — 2–6 (+1), 7–9 (0) und 10–A (-1).',
  'coach.helpTcDesc':
    'True Count (Wahre Zählung): RC ÷ Restdecks. Zeigt den echten Vorteil (+2 und höher begünstigt den Spieler).',
  'coach.peekAdvice': 'Tipp & Begründung für diese Hand anzeigen',
  'coach.suggestedPrefix': 'Empfehlung',
  'coach.category.hard': 'Harte Hand',
  'coach.category.soft': 'Weiche Hand',
  'coach.category.pair': 'Paar',
  'coach.category.insurance': 'Versicherung',
  'coach.feedback.goodTitle': 'Optimaler Zug!',
  'coach.feedback.mistakeTitle': 'Strategiefehler',
  'coach.feedback.goodDetail': '{chosen} entspricht der Basisstrategie.',
  'coach.feedback.mistakeDetail': 'Statt {chosen} wird {recommended} empfohlen.',

  // Strategy Labels & Reasons
  'strategy.action.hit': 'Ziehen',
  'strategy.action.stand': 'Halten',
  'strategy.action.double': 'Verdoppeln',
  'strategy.action.split': 'Teilen',
  'strategy.action.insurance': 'Versichern',
  'strategy.action.decline_insurance': 'Keine Versicherung',
  'strategy.ace': 'Ass',
  'strategy.pairHand': '{rank1},{rank2} Paar',
  'strategy.softHand': '{cards} (Soft {total})',
  'strategy.insuranceHand': 'Versicherung',
  'strategy.dealerHas': 'Dealer zeigt {upcard}',
  'strategy.reason.pairAces':
    'Mit {cards} eröffnet das Teilen von Assen zwei starke 11er-Starts mit maximaler Gewinnchance.',
  'strategy.reason.pair8s':
    'Mit {cards} (Summe 16, die schwächste Hand) schaffst du durch Teilen zwei 18er-Chancen gegen {upcard}.',
  'strategy.reason.pair9sStand':
    'Gegen {upcard} ist {cards} (18) bereits stark — halten, statt in zwei schwächere Hände zu teilen.',
  'strategy.reason.pair9sSplit':
    'Gegen {upcard} solltest du {cards} teilen, um zwei Hände mit 19+ anzupeilen.',
  'strategy.reason.pair7sSplit':
    'Gegen schwache {upcard} lohnt sich das Teilen von {cards} (14) auf zwei 17er-Starts.',
  'strategy.reason.pair6sSplit':
    'Da Dealer {upcard} stark überkaufgefährdet ist, teile {cards} (12) für zwei Gewinnchancen.',
  'strategy.reason.pair4sSplit':
    'Gegen eine der schwächsten Karten ({upcard}) {cards} teilen und auf Verdoppeln spielen.',
  'strategy.reason.pair23sSplit':
    'Gegen {upcard} erhöht das Teilen von {cards} den Druck trotz niedriger Ausgangssumme.',
  'strategy.reason.soft20Plus':
    'Du hältst {cards} (Soft {total}), eine kaum schlagbare Hand — auch gegen {upcard} ruhig halten.',
  'strategy.reason.soft19Double':
    'Bei H17 gegen eine überkaufgefährdete 6 wird Soft 19 ({cards}) ohne Risiko verdoppelt.',
  'strategy.reason.soft19Stand':
    'Soft 19 ({cards}) ist extrem stark — gegen {upcard} nicht verändern und halten.',
  'strategy.reason.soft18Double':
    'Gegen schwache {upcard} verdopple Soft 18 ({cards}) für höheren Gewinn ohne Überkauf-Risiko.',
  'strategy.reason.soft18StandFromDouble':
    'Wenn Verdoppeln nicht möglich ist, ist Halten mit Soft 18 ({cards}) gegen {upcard} am sichersten.',
  'strategy.reason.soft18Stand':
    'Dealer {upcard} landet oft bei 17–18 — halte mit deiner soliden Soft 18 ({cards}).',
  'strategy.reason.soft18Hit':
    'Gegen starke {upcard} reicht 18 oft nicht — dein Ass schützt {cards} (Soft 18), also ziehen.',
  'strategy.reason.soft17Double':
    'Gegen schwache {upcard} verdopple Soft 17 ({cards}) gefahrlos zur Verbesserung.',
  'strategy.reason.soft17HitFromDouble':
    'Bei Soft 17 ({cards}) nicht stehen bleiben — das Ass schützt dich, ziehe Richtung 18–21.',
  'strategy.reason.soft17Hit':
    '17 reicht gegen {upcard} selten — ziehe mit {cards} (Soft 17) ohne Überkauf-Risiko.',
  'strategy.reason.soft1516Double':
    'Dealer {upcard} überkauft oft — verdopple Soft {total} ({cards}), um den Vorteil zu nutzen.',
  'strategy.reason.soft1516HitFromDouble':
    'Ziehe mit Soft {total} ({cards}) gefahrlos ohne Risiko des Überkaufens.',
  'strategy.reason.soft1516Hit':
    'Mit Soft {total} ({cards}) verhindert das Ass ein Überkaufen — ziehe für eine stärkere Summe.',
  'strategy.reason.soft1314Double':
    'Gegen schwache {upcard} verdopple Soft {total} ({cards}) sicher ohne Überkauf-Risiko.',
  'strategy.reason.softLowHit':
    'Mit Soft {total} ({cards}) kannst du mit der nächsten Karte nicht überkaufen — ziehe gegen {upcard}.',
  'strategy.reason.hard17Plus':
    'Bei {cards} ({total}) bringt Ziehen hohes Überkauf-Risiko — auch gegen {upcard} immer halten.',
  'strategy.reason.hard1316Stand':
    'Dealer {upcard} muss bis 17 ziehen und überkauft oft — halte {total} ({cards}) ohne Risiko.',
  'strategy.reason.hard1316Hit':
    'Gegen starke {upcard} erreicht der Dealer meist 17+ — mit {total} ({cards}) zu halten verliert, also ziehen.',
  'strategy.reason.hard12Stand':
    'Dealer {upcard} überkauft häufig — halte 12 ({cards}) und riskiere kein Überkaufen mit einer 10.',
  'strategy.reason.hard12Hit':
    'Dealer {upcard} überkauft seltener als 4–6 — ziehe auf 12 ({cards}), statt abzuwarten.',
  'strategy.reason.hard11Double':
    'Mit {cards} (11) gegen {upcard} macht die Fülle an 10er-Karten das Verdoppeln auf 21 optimal.',
  'strategy.reason.hard11Hit':
    'Bei S17 mit mehreren Decks gegen Ass mit 11 ({cards}) normal ziehen statt verdoppeln.',
  'strategy.reason.hard10Double':
    'Gegen {upcard} hat {cards} (10) beste Chancen auf 20 — verdopple jetzt.',
  'strategy.reason.hard10HitStrong':
    'Deine {cards} (10) ist ein starker Start — ziehe gegen Dealer {upcard}.',
  'strategy.reason.hard10HitVsHigh':
    'Gegen starke {upcard} 10 ({cards}) nicht auf eine Karte begrenzen — normal ziehen.',
  'strategy.reason.hard9Double':
    'Gegen schwache {upcard} lohnt sich das Verdoppeln von 9 ({cards}) für die Chance auf 19.',
  'strategy.reason.hard9HitFromDouble':
    'Ziehe mit {cards} (9), um deine Summe zu vergrößern.',
  'strategy.reason.hard9Hit':
    'Gegen {upcard} bietet 9 ({cards}) keinen Verdopplungsvorteil — normal ziehen.',
  'strategy.reason.hardLowHit':
    'Keine Karte kann {cards} ({total}) überkaufen — ziehe gegen {upcard}.',
  'strategy.reason.insuranceTake':
    'Dealer zeigt Ass und True Count liegt bei +3 oder höher — viele 10er im Schuh machen die Versicherung profitabel.',
  'strategy.reason.insuranceDecline':
    'Selbst bei einem Ass liegt nur in ~30 % der Fälle eine 10 verdeckt — Versicherung erhöht langfristig den Hausvorteil.',

  // Engine Round Messages
  'engine.betPlacePrompt': 'Einsatz platzieren und auf Geben drücken',
  'engine.betReady': 'Einsatz bereit — auf Geben drücken',
  'engine.dealing': 'Karten werden ausgeteilt...',
  'engine.yourTurn': 'Du bist am Zug',
  'engine.insuranceOffer': 'Dealer zeigt Ass — Versicherung abschließen?',
  'engine.noDealerBlackjackTurn': 'Kein Dealer Blackjack — Du bist am Zug',
  'engine.handTurn': 'Dein Zug für Hand {index}',
  'engine.dealerTurn': 'Dealer spielt...',
  'engine.splitAces': 'Asse geteilt — je eine Karte gezogen',
  'engine.handSplit': 'Hand geteilt — Hand 1 wird gespielt',
  'engine.roundBlackjack': 'BLACKJACK! 3:2 Auszahlung gewonnen!',
  'engine.roundDealerBustWin': 'Dealer überkauft — Gewonnen!',
  'engine.roundWin': 'Glückwunsch, gewonnen!',
  'engine.roundBothBlackjack': 'Beide Blackjack — Unentschieden',
  'engine.roundPush': 'Unentschieden (Push) — Einsatz zurückerstattet',
  'engine.roundBust': 'Über 21 (Überkauft)',
  'engine.roundDealerBlackjack': 'Dealer hat Blackjack',
  'engine.roundDealerWin': 'Bank gewinnt',
  'engine.roundFinished': 'Runde beendet',
  'engine.splitAllWin': 'Alle {wins} Hände gewonnen!',
  'engine.splitAllLose': 'Bank hat alle Hände gewonnen',
  'engine.splitSummary':
    'Ergebnis: {wins} Siege · {pushes} Unentschieden · {losses} Niederlagen',
  'engine.bankrollRefilled': 'Guthaben auf ${amount} aufgefüllt',

  // Settings Modal
  'settings.title': 'Tisch-Einstellungen',
  'settings.subtitle': 'Regeln, Design, Sprache und Sound-Optionen',
  'settings.language': 'Sprache',
  'settings.theme': 'Tisch-Design',
  'settings.theme.emerald': 'Smaragd-Tisch',
  'settings.theme.burgundy': 'Burgunder-Samt',
  'settings.theme.midnight': 'Mitternachtsblau',
  'settings.theme.obsidian': 'Obsidian VIP',
  'settings.deckCount': 'Anzahl der Decks',
  'settings.deckCountOption': '{count} Decks',
  'settings.dealerRule': 'Dealer Soft-17-Regel',
  'settings.dealerRule.standSoft17': 'S17 — Dealer bleibt bei jeder 17 (Standard)',
  'settings.dealerRule.hitSoft17': 'H17 — Dealer zieht bei Soft 17',
  'settings.animationSpeed': 'Dealer-Geschwindigkeit',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Schnell',
  'settings.sound': 'Soundeffekte',
  'settings.soundOn': 'An',
  'settings.soundOff': 'Aus',
  'settings.ambience': 'Salon-Ambiente',
  'settings.ambienceDesc': 'Dezente Casino-Lounge-Hintergrundatmosphäre',
  'settings.tablemates': 'KI-Tischnachbarn',
  'settings.tablematesDesc': '2 KI-Spieler neben dir (offene Karten zählen zum Hi-Lo-Count)',
  'settings.coachSection': 'Strategie- & Zähl-Coach',
  'settings.coachEnabled': 'Strategie-Coach',
  'settings.countingEnabled': 'Hi-Lo Kartenzähler',
  'settings.showMoveHints': 'Zug-Hinweis vorab',
  'settings.hideCountValues': 'Werte verbergen (Prüfmodus)',
  'settings.startingBankroll': 'Startguthaben',
  'settings.refillNow': 'Guthaben jetzt auffüllen',
  'settings.bankrollPlaceholder': 'z. B. 1000',
  'settings.updatesSection': 'Updates & Version',
  'settings.versionLabel': 'App-Version',
  'settings.checkUpdates': 'Nach Updates suchen',
  'settings.checkingUpdates': 'Suche nach Updates...',
  'settings.downloadUpdate': 'Herunterladen',
  'settings.installUpdate': 'Neu starten & aktualisieren',
  'settings.resetBankroll': 'Guthaben zurücksetzen',
  'settings.resetStats': 'Statistiken zurücksetzen',
  'settings.resetAll': 'Alles zurücksetzen',
  'settings.confirmResetAll':
    'Alle Einstellungen, Guthaben und Statistiken werden zurückgesetzt. Bist du sicher?',
  'settings.checkShort': 'Prüfen',
  'settings.checkingShort': 'Prüft...',
  'settings.ok': 'Fertig',
  'settings.close': 'Schließen',

  // Updates
  'update.available': 'Neue Version verfügbar: v{version}',
  'update.downloading': 'v{version} wird heruntergeladen... {progress}%',
  'update.ready': 'v{version} ist zur Installation bereit',
  'update.upToDate': 'Du nutzt die neueste Version',
  'update.checking': 'Suche nach Updates...',
  'update.error': 'Update-Server nicht erreichbar',
  'update.downloadFailed': 'Download fehlgeschlagen',
  'update.downloadInBrowser': 'Im Browser herunterladen',
  'update.updateNow': 'Aktualisieren',
  'update.dismissAria': 'Update-Hinweis schließen',
  'update.releaseSource': 'Über GitHub Releases geprüft',
  'update.retry': 'Erneut versuchen',
  'update.currentVersion': '(aktuell: v{version})',
  'update.later': 'Später',

  // Stats Modal
  'stats.title': 'Statistiken',
  'stats.subtitle': 'Lokal gespeicherte Leistungsübersicht',
  'stats.handsPlayed': 'Gespielte Hände',
  'stats.handsPlayedLabel': 'Hände:',
  'stats.decisionsLabel': 'Züge:',
  'stats.categoryMistake': '{label} Fehler: {count}',
  'stats.recentRounds': 'Letzte Runden',
  'stats.dealerTotal': 'Dealer: {total}',
  'stats.betAmount': 'Einsatz ${amount}',
  'stats.outcomeShort.bj': 'BJ',
  'stats.outcomeShort.win': 'Sieg',
  'stats.outcomeShort.push': 'Remis',
  'stats.outcomeShort.bust': 'Überkauft',
  'stats.outcomeShort.lose': 'Verlust',
  'stats.wins': 'Siege',
  'stats.losses': 'Niederlagen',
  'stats.pushes': 'Unentschieden',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Gewinnquote',
  'stats.netProfit': 'Nettogewinn / -verlust',
  'stats.bestStreak': 'Beste Serie',
  'stats.biggestWin': 'Größter Gewinn',
  'stats.strategyTitle': 'Strategie-Leistung',
  'stats.strategySubtitle': 'Basisstrategie-Genauigkeit',
  'stats.strategyAccuracy': 'Genauigkeit',
  'stats.optimalMoves': 'Optimale Züge',
  'stats.mistakesTotal': 'Fehler gesamt',
  'stats.mistakesByCategory': 'Fehler nach Kategorie',
  'stats.bankrollHistory': 'Guthaben-Diagramm',
  'stats.chartAria': 'Guthaben-Diagramm',
  'stats.historyLimitNote': 'Letzte 30 Runden gespeichert',
  'stats.noRounds': 'Noch keine abgeschlossene Runde.',
  'stats.noHistory': 'Spiele mindestens 2 Hände für das Diagramm.',
  'stats.reset': 'Statistiken zurücksetzen',
  'stats.close': 'Schließen',

  // Lounges, Side Bets & Badges
  'lounge.modalTitle': 'VIP-Salons & Abzeichen',
  'lounge.modalSubtitle': 'Schalte höhere Tischlimits durch Guthaben & Erfahrung frei',
  'lounge.tabLounges': 'Salons',
  'lounge.tabBadges': 'Abzeichen',
  'lounge.activeBadge': 'Aktiver Tisch',
  'lounge.lockedBadge': 'Gesperrt',
  'lounge.enterButton': 'Tisch betreten',
  'lounge.limitsLine': 'Limits: ${min} – ${max}',
  'lounge.sideBetLimit': 'Max. Nebenwette: ${max}',
  'lounge.unlockCondition': 'Freischaltung: ${bankroll} Guthaben oder {hands} Hände',
  'lounge.unlockedToast': 'Neuer Salon freigeschaltet: {name}!',
  'lounge.lounge.name': 'Classic Lounge',
  'lounge.lounge.tagline': 'Entspannter Einstiegstisch mit ausgewogenen Limits',
  'lounge.monte-carlo.name': 'Monte Carlo',
  'lounge.monte-carlo.tagline': 'Mitternachtsfilz und gepflegtes Mid-Stakes-Tempo',
  'lounge.high-roller.name': 'High Roller',
  'lounge.high-roller.tagline': 'Burgunder-Samt und ambitionierte Tischlimits',
  'lounge.vip-privet.name': 'VIP-Privatzimmer',
  'lounge.vip-privet.tagline': 'Elitärer 4-Deck-Obsidiantisch — maximale Einsätze',

  'table.hotStreak': 'Heiße Serie: {streak}x',
  'bet.tableLimits': 'Tisch: ${min}–${max}',

  'sidebet.perfectPairs': 'Perfect Pairs',
  'sidebet.perfectPairsHint': 'Bis zu 25:1',
  'sidebet.twentyOnePlusThree': '21+3',
  'sidebet.twentyOnePlusThreeHint': 'Bis zu 100:1',
  'sidebet.clearAria': 'Nebenwette löschen',
  'sidebet.outcome.perfect-pair': 'Perfect Pair (25:1)',
  'sidebet.outcome.colored-pair': 'Farbiges Paar (12:1)',
  'sidebet.outcome.mixed-pair': 'Gemischtes Paar (6:1)',
  'sidebet.outcome.suited-trips': 'Suited Trips (100:1)',
  'sidebet.outcome.straight-flush': 'Straight Flush (40:1)',
  'sidebet.outcome.three-of-a-kind': 'Drilling (30:1)',
  'sidebet.outcome.straight': 'Straße (10:1)',
  'sidebet.outcome.flush': 'Flush (5:1)',
  'sidebet.outcome.none': 'Verlust',

  'badge.unlockedToast': 'Abzeichen verdient: {name}!',
  'badge.first-blackjack.title': 'Natürliche 21',
  'badge.first-blackjack.desc': 'Triff deinen ersten natürlichen Blackjack.',
  'badge.hot-streak-3.title': 'Heißer Tisch',
  'badge.hot-streak-3.desc': 'Gewinne 3 Runden in Folge.',
  'badge.hot-streak-5.title': 'Unaufhaltsam',
  'badge.hot-streak-5.desc': 'Gewinne 5 Runden in Folge.',
  'badge.side-bet-hit.title': 'Nebenwetten-Jäger',
  'badge.side-bet-hit.desc': 'Gewinne eine Perfect-Pairs- oder 21+3-Nebenwette.',
  'badge.side-bet-big.title': 'Großer Multiplikator',
  'badge.side-bet-big.desc': 'Erziele 25:1 oder mehr bei einer Nebenwette.',
  'badge.strategy-master-10.title': 'Basisstrategie-Meister',
  'badge.strategy-master-10.desc': 'Spiele 10 optimale Züge in Folge mit Coach.',
  'badge.high-roller-unlock.title': 'High-Roller-Club',
  'badge.high-roller-unlock.desc': 'Schalte den High-Roller-Salon frei.',
  'badge.vip-privet-unlock.title': 'Privatzimmer-Elite',
  'badge.vip-privet-unlock.desc': 'Schalte das VIP-Privatzimmer frei.',

  // AI Tablemates
  'ai.style.conservative': 'Vorsichtig',
  'ai.style.balanced': 'Ausgewogen',
  'ai.style.aggressive': 'Aggressiv',
  'ai.action.hit': 'Gezogen',
  'ai.action.stand': 'Gehalten',
  'ai.action.double': 'Verdoppelt',
  'ai.action.bust': 'Überkauft',
  'ai.action.blackjack': 'Blackjack!',
  'ai.action.waiting': 'Wartet'
}
