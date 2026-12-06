import type { TranslationDict } from './tr'

export const de: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Decks',
  'topbar.shoe': 'Schuh',
  'topbar.bankroll': 'Guthaben',
  'topbar.refill': 'Auffüllen',
  'topbar.coach': 'Coach',
  'topbar.coachToggleAria': 'Strategie- und Zähl-Coach ein-/ausschalten',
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
  'table.shuffleToast': 'Kartenschuh wird neu gemischt…',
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
  'coach.helpAria': 'Was sind RC und TC?',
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

  // Strategy Actions & Reasons
  'strategy.action.hit': 'Ziehen',
  'strategy.action.stand': 'Halten',
  'strategy.action.double': 'Verdoppeln',
  'strategy.action.split': 'Teilen',
  'strategy.action.insurance': 'Versichern',
  'strategy.action.decline_insurance': 'Keine Versicherung',
  'strategy.dealerHas': 'Dealer zeigt {upcard}',
  'strategy.reason.blackjack':
    'Dealer zeigt {upcard}; du hältst einen natürlichen Blackjack (21), also sofort halten.',
  'strategy.reason.insuranceTake':
    'Dealer zeigt Ass (A) und True Count ist {tc} (+3 oder höher); Versicherung ist mathematisch profitabel.',
  'strategy.reason.insuranceDeclineWithCount':
    'Dealer zeigt Ass (A), aber True Count ist {tc} (unter +3); Versicherung kostet langfristig Geld.',
  'strategy.reason.insuranceDeclineBasic':
    'Dealer zeigt Ass (A); Versicherung erhöht langfristig den Hausvorteil.',
  'strategy.reason.pairSplit':
    'Dealer zeigt {upcard} und du hast ein Paar {pair}; Teilen in zwei Hände erhöht den Erwartungswert.',
  'strategy.reason.pairDoubleTens':
    'Dealer zeigt {upcard} und du hast ein Paar 5er (10); 10 zu verdoppeln ist stärker als zu teilen.',
  'strategy.reason.pairStandTens':
    'Dealer zeigt {upcard} und du hast {pair} (Summe 20); eine starke 20 nicht teilen, sondern halten.',
  'strategy.reason.softDouble':
    'Dealer zeigt {upcard} und du hast {hand} (Ass-Flexibilität); ohne Überkauf-Risiko verdoppeln.',
  'strategy.reason.softStand':
    'Dealer zeigt {upcard} und du hast {hand}; stark genug, um ohne Risiko zu halten.',
  'strategy.reason.softHit':
    'Dealer zeigt {upcard} und du hast {hand}; mit einem Ass kannst du nicht überkaufen, also ziehen.',
  'strategy.reason.hard17Plus':
    'Dealer zeigt {upcard} und du hast harte {total}; ab 17 ist das Überkauf-Risiko hoch, also halten.',
  'strategy.reason.hardPatVsWeak':
    'Dealer zeigt schwache {upcard} und du hast {total}; der Dealer überkauft oft, also halten.',
  'strategy.reason.hardHitVsStrong':
    'Dealer zeigt starke {upcard} und du hast {total}; Halten reicht nicht, ziehe zur Verbesserung.',
  'strategy.reason.hardDouble11':
    'Dealer zeigt {upcard} und du hast {total}; hohe Chance auf 10 oder Ass macht Verdoppeln optimal.',
  'strategy.reason.hardDouble10':
    'Dealer zeigt {upcard} und du hast 10; gute Chance auf 20 mit einer Karte spricht fürs Verdoppeln.',
  'strategy.reason.hardDouble9':
    'Dealer zeigt schwache {upcard} und du hast 9; Verdoppeln nutzt die schwache Dealerkarte aus.',
  'strategy.reason.hardHitLow':
    'Dealer zeigt {upcard} und du hast {total}; du kannst mit der nächsten Karte nicht überkaufen, also ziehen.',
  'strategy.reason.hardHitDefault':
    'Dealer zeigt {upcard} und du hast {total}; ziehe, um deine Summe zu erhöhen.',

  // Engine Round Messages
  'engine.readyToBet': 'Einsatz platzieren und Karten geben',
  'engine.placeBetFirst': 'Bitte zuerst einen Einsatz platzieren',
  'engine.insufficientBankroll': 'Unzureichendes Guthaben',
  'engine.bankrollRefilled': 'Guthaben aufgefüllt! Einsatz platzieren und spielen',
  'engine.insurancePrompt': 'Dealer zeigt Ass — Versicherung abschließen?',
  'engine.dealerBlackjackWinInsurance': 'Dealer Blackjack! Versicherung zahlt 2:1',
  'engine.dealerBlackjackPush': 'Dealer Blackjack — Unentschieden!',
  'engine.dealerBlackjack': 'Dealer Blackjack!',
  'engine.playerBlackjack': 'Blackjack! 3:2 gewonnen!',
  'engine.turnActive': 'Zug wählen',
  'engine.handBust': 'Überkauft! Über 21',
  'engine.nextHand': 'Weiter zur nächsten Hand',
  'engine.dealerDrawing': 'Dealer zieht...',
  'engine.splitLimit': 'Maximale Anzahl an Teilungen erreicht',
  'engine.roundWin': 'Glückwunsch, gewonnen!',
  'engine.roundPush': 'Unentschieden — Einsatz zurückerstattet',
  'engine.roundLose': 'Bank gewinnt',
  'engine.roundMixed': 'Geteilte Hände abgeschlossen',

  // Settings Modal
  'settings.title': 'Einstellungen',
  'settings.language': 'Sprache',
  'settings.theme': 'Tisch-Design',
  'settings.theme.emerald': 'Smaragd',
  'settings.theme.navy': 'Marineblau',
  'settings.theme.burgundy': 'Burgunder',
  'settings.theme.obsidian': 'Obsidian',
  'settings.deckCount': 'Anzahl der Decks',
  'settings.deckCountOption': '{count} Decks',
  'settings.dealerRule': 'Dealer-Regel',
  'settings.dealerRule.standSoft17': 'Hält bei Soft 17 (S17)',
  'settings.dealerRule.hitSoft17': 'Zieht bei Soft 17 (H17)',
  'settings.animationSpeed': 'Animationsgeschwindigkeit',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Schnell',
  'settings.sound': 'Soundeffekte',
  'settings.soundOn': 'An',
  'settings.soundOff': 'Aus',
  'settings.coachSection': 'Strategie- & Zähl-Coach',
  'settings.coachEnabled': 'Coach aktivieren',
  'settings.countingEnabled': 'Hi-Lo Kartenzählen',
  'settings.showMoveHints': 'Zug-Hinweise anzeigen',
  'settings.hideCountValues': 'Werte verbergen (Prüfmodus)',
  'settings.startingBankroll': 'Startguthaben',
  'settings.bankrollPlaceholder': 'z. B. 1000',
  'settings.updatesSection': 'Updates & Version',
  'settings.versionLabel': 'Version',
  'settings.checkUpdates': 'Nach Updates suchen',
  'settings.checkingUpdates': 'Suche läuft...',
  'settings.downloadUpdate': 'Herunterladen',
  'settings.installUpdate': 'Neu starten & installieren',
  'settings.resetBankroll': 'Guthaben zurücksetzen',
  'settings.resetStats': 'Statistiken zurücksetzen',
  'settings.resetAll': 'Alles zurücksetzen',
  'settings.confirmResetAll':
    'Alle Einstellungen, Guthaben und Statistiken werden zurückgesetzt. Bist du sicher?',
  'settings.close': 'Schließen',

  // Updates
  'update.available': 'Neue Version verfügbar: v{version}',
  'update.downloading': 'Update wird heruntergeladen... {progress}%',
  'update.ready': 'v{version} heruntergeladen und bereit zur Installation.',
  'update.upToDate': 'Die App ist aktuell.',
  'update.checking': 'Suche nach Updates...',
  'update.error': 'Update-Fehler: {message}',
  'update.later': 'Später',

  // Stats Modal
  'stats.title': 'Statistiken',
  'stats.handsPlayed': 'Gespielte Hände',
  'stats.wins': 'Siege',
  'stats.losses': 'Niederlagen',
  'stats.pushes': 'Unentschieden',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Gewinnquote',
  'stats.netProfit': 'Nettogewinn/-verlust',
  'stats.bestStreak': 'Beste Serie',
  'stats.biggestWin': 'Größter Gewinn',
  'stats.strategyTitle': 'Strategie-Coach-Leistung',
  'stats.strategyAccuracy': 'Genauigkeit',
  'stats.optimalMoves': 'Optimale Züge',
  'stats.mistakesTotal': 'Fehler gesamt',
  'stats.mistakesByCategory': 'Fehler nach Kategorie',
  'stats.bankrollHistory': 'Guthabenverlauf',
  'stats.noHistory': 'Spiele mindestens 2 Hände für das Diagramm.',
  'stats.reset': 'Zurücksetzen',
  'stats.close': 'Schließen'
}
