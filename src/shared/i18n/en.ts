import type { TranslationDict } from './tr'

export const en: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Decks',
  'topbar.shoe': 'Shoe',
  'topbar.bankroll': 'Bankroll',
  'topbar.refill': 'Refill',
  'topbar.coach': 'Coach',
  'topbar.coachDisableTitle': 'Disable Strategy Coach',
  'topbar.coachEnableTitle': 'Enable Strategy Coach',
  'topbar.coachToggleAria': 'Toggle Strategy and Counting Coach',
  'topbar.languageAria': 'Select language',
  'topbar.mute': 'Mute Sound',
  'topbar.unmute': 'Unmute Sound',
  'topbar.stats': 'Statistics',
  'topbar.settings': 'Settings',

  // Table & Shoe
  'table.dealerStands17': 'Dealer Stands on All 17s',
  'table.dealerHitsSoft17': 'Dealer Hits Soft 17',
  'table.rulesLine': 'BLACKJACK PAYS 3 TO 2 · {dealerRule} · INSURANCE PAYS 2 TO 1',
  'table.dealer': 'Dealer',
  'table.player': 'Player',
  'table.handNumber': 'Hand {index}',
  'table.insuranceChip': 'Insurance: ${amount}',
  'table.insuranceChipLabel': 'Insurance ${amount}',
  'table.insuranceWonBadge': '(Won · 2:1)',
  'table.insuranceLostBadge': '(Lost)',
  'table.shuffleToast': 'Reshuffling the shoe…',
  'table.reshuffledNotice': 'Shoe reshuffled ({count} decks)',
  'shoe.label': 'Shoe',
  'shoe.title': 'Cards remaining: {remaining} / {total}',

  // Hand
  'hand.bet': 'Bet',
  'hand.outcome.blackjack': 'BLACKJACK!',
  'hand.outcome.win': 'WIN',
  'hand.outcome.push': 'PUSH',
  'hand.outcome.bust': 'BUST',
  'hand.outcome.lose': 'LOSE',

  // ActionBar
  'action.insurancePrompt': 'Insurance (pays 2:1)',
  'action.takeInsurance': 'Take Insurance',
  'action.declineInsurance': 'No, Continue',
  'action.hit': 'Hit',
  'action.stand': 'Stand',
  'action.double': 'Double',
  'action.split': 'Split',
  'action.dealerDrawing': 'Dealer is drawing...',

  // ChipTray / Betting
  'bet.lastBet': 'Last Bet',
  'bet.currentBet': 'Bet',
  'bet.clear': 'Clear',
  'bet.repeat': 'Repeat',
  'bet.doubleBet': '2x',
  'bet.allIn': 'All-In',
  'bet.redeal': 'Rebet & Deal (${amount})',
  'bet.deal': 'Deal',
  'bet.spaceHint': 'Space',

  // Hi-Lo Counting
  'counting.advantage.player': 'Player Advantage',
  'counting.advantage.neutral': 'Neutral',
  'counting.advantage.dealer': 'House Advantage',
  'counting.betHint.standard': '1x standard',
  'counting.betHint.min': '1x minimum',
  'counting.betHint.medium': '2x–3x bet',
  'counting.betHint.high': '4x bet',
  'counting.summary.player':
    'Rich shoe (+TC): Favors the player over the house; good spot for higher bets.',
  'counting.summary.neutral':
    'Balanced shoe: Stick to basic strategy and wager your standard unit.',
  'counting.summary.dealer':
    'Poor shoe (-TC): House holds the edge; minimum bet is recommended.',

  // Coach HUD & Feedback
  'coach.title': 'HI-LO',
  'coach.rcLabel': 'RC',
  'coach.tcLabel': 'TC',
  'coach.decksLeft': '{decks} decks',
  'coach.cardsLeft': '{cards} cards',
  'coach.hiddenBadge': 'Test Mode',
  'coach.hiddenCountHint': 'Values hidden',
  'coach.showCountTitle': 'Show Count',
  'coach.hideCountTitle': 'Hide Count (Test Mode)',
  'coach.hideCountAria': 'Hide Count',
  'coach.rcTooltip': 'Running Count: Live Hi-Lo sum of exposed cards',
  'coach.tcTooltip': 'True Count: RC / Remaining Decks — shows true table edge',
  'coach.recommendedBetLabel': 'Suggested bet:',
  'coach.helpAria': 'Learn about Hi-Lo terms',
  'coach.guideTitle': 'Hi-Lo Counting Guide',
  'coach.guideRcTerm': 'RC (Running Count):',
  'coach.guideRcBody': 'Live sum of exposed cards since the shoe was shuffled.',
  'coach.guideTcTerm': 'TC (True Count):',
  'coach.guideTcBody': 'RC / Decks Remaining. Shows the real table edge.',
  'coach.guidePlayerEdge': 'Player edge',
  'coach.guideDealerEdge': 'House edge',
  'coach.closeAdviceAria': 'Close hint',
  'coach.guideCloseAria': 'Close guide',
  'coach.handContext': 'Dealer: {dealer} · Hand: {hand}',
  'coach.streak': 'Streak: {streak}',
  'coach.youChose': '(You: {chosen})',
  'coach.correctPrefix': 'Optimal:',
  'coach.recommendedPrefix': 'Recommended:',
  'coach.helpTitle': 'What are RC & TC?',
  'coach.helpRcDesc':
    'Running Count: Sum of exposed cards on the table — 2–6 (+1), 7–9 (0), and 10–A (-1).',
  'coach.helpTcDesc':
    'True Count: RC ÷ Decks Remaining. Shows your real edge (+2 and above favors the player).',
  'coach.peekAdvice': 'See hint & reason for this hand',
  'coach.suggestedPrefix': 'Suggested',
  'coach.category.hard': 'Hard Hand',
  'coach.category.soft': 'Soft Hand',
  'coach.category.pair': 'Pair',
  'coach.category.insurance': 'Insurance',
  'coach.feedback.goodTitle': 'Optimal Move!',
  'coach.feedback.mistakeTitle': 'Strategy Mistake',
  'coach.feedback.goodDetail': '{chosen} matches basic strategy.',
  'coach.feedback.mistakeDetail': '{recommended} is recommended instead of {chosen}.',

  // Strategy Labels & Reasons
  'strategy.action.hit': 'Hit',
  'strategy.action.stand': 'Stand',
  'strategy.action.double': 'Double',
  'strategy.action.split': 'Split',
  'strategy.action.insurance': 'Take Insurance',
  'strategy.action.decline_insurance': 'Decline Insurance',
  'strategy.ace': 'Ace',
  'strategy.pairHand': '{rank1},{rank2} pair',
  'strategy.softHand': '{cards} (Soft {total})',
  'strategy.insuranceHand': 'Insurance',
  'strategy.dealerHas': 'Dealer shows {upcard}',
  'strategy.reason.pairAces':
    'With {cards}, splitting Aces gives two strong 11 starts with massive winning potential.',
  'strategy.reason.pair8s':
    'With {cards} (hard 16, the toughest hand), splitting gives you two 18 opportunities against dealer {upcard}.',
  'strategy.reason.pair9sStand':
    'With {cards} (18) vs dealer {upcard}, your hand is already strong — stand instead of splitting into two weaker hands.',
  'strategy.reason.pair9sSplit':
    'Against dealer {upcard}, split {cards} to take advantage of two potential 19+ hands.',
  'strategy.reason.pair7sSplit':
    'Against a weak {upcard}, split {cards} (14) to build two separate 17s rather than playing a poor 14.',
  'strategy.reason.pair6sSplit':
    'With dealer {upcard} at high risk of busting, split {cards} (12) to press your edge on two hands.',
  'strategy.reason.pair4sSplit':
    'Against one of the weakest upcards ({upcard}), split {cards} to set up strong doubles or totals.',
  'strategy.reason.pair23sSplit':
    'Against dealer {upcard}, splitting {cards} increases pressure from a low starting pair.',
  'strategy.reason.soft20Plus':
    'You already hold {cards} (Soft {total}), an almost unbeatable hand — stand even against dealer {upcard}.',
  'strategy.reason.soft19Double':
    'Under H17 rules vs a bust-prone 6, Soft 19 ({cards}) doubles down profitably with zero bust risk.',
  'strategy.reason.soft19Stand':
    'Soft 19 ({cards}) is a powerhouse total — keep it intact and stand against dealer {upcard}.',
  'strategy.reason.soft18Double':
    'Against a weak {upcard}, double Soft 18 ({cards}) for extra value without risking a bust.',
  'strategy.reason.soft18StandFromDouble':
    'With doubling unavailable, standing on Soft 18 ({cards}) against {upcard} is the safest play.',
  'strategy.reason.soft18Stand':
    'Dealer {upcard} often lands on 17–18 — stand with your solid Soft 18 ({cards}).',
  'strategy.reason.soft18Hit':
    'Against a strong {upcard}, 18 trails too often — your Ace keeps {cards} (Soft 18) safe from busting, so hit.',
  'strategy.reason.soft17Double':
    'Against a weak {upcard}, double Soft 17 ({cards}) safely to improve a middling hand.',
  'strategy.reason.soft17HitFromDouble':
    'Never stop on Soft 17 ({cards}); hit while the Ace protects you and aim for 18–21.',
  'strategy.reason.soft17Hit':
    '17 won’t beat dealer {upcard} often enough — hit {cards} (Soft 17) with zero bust risk.',
  'strategy.reason.soft1516Double':
    'Dealer {upcard} carries high bust risk — double Soft {total} ({cards}) to press your advantage.',
  'strategy.reason.soft1516HitFromDouble':
    'With Soft {total} ({cards}), hit safely with no risk of busting.',
  'strategy.reason.soft1516Hit':
    'With Soft {total} ({cards}), your Ace prevents busting — hit to grow your total.',
  'strategy.reason.soft1314Double':
    'Against a weak {upcard}, double Soft {total} ({cards}) safely without bust risk.',
  'strategy.reason.softLowHit':
    'You cannot bust on the next draw with Soft {total} ({cards}) — hit against {upcard}.',
  'strategy.reason.hard17Plus':
    'Hitting {cards} ({total}) carries extreme bust risk — always stand even vs {upcard}.',
  'strategy.reason.hard1316Stand':
    'Dealer showing {upcard} must draw to 17 and often busts — stand with {total} ({cards}) instead of risking a bust.',
  'strategy.reason.hard1316Hit':
    'Against a strong {upcard}, the dealer likely finishes with 17+ — standing on {total} ({cards}) loses long term, so hit.',
  'strategy.reason.hard12Stand':
    'Dealer {upcard} has high bust probability — stand on 12 ({cards}) and avoid busting on a 10.',
  'strategy.reason.hard12Hit':
    'Dealer {upcard} busts less often than 4–6 — hit 12 ({cards}) rather than sitting on a weak total.',
  'strategy.reason.hard11Double':
    'With {cards} (11) vs {upcard}, abundant 10-value cards make doubling for 21 the top play.',
  'strategy.reason.hard11Hit':
    'In multi-deck S17 against an Ace, take a regular hit on 11 ({cards}) instead of doubling.',
  'strategy.reason.hard10Double':
    'Against {upcard}, {cards} (10) has great odds of hitting 20 — double down.',
  'strategy.reason.hard10HitStrong':
    'Your {cards} (10) is a strong start — hit against dealer {upcard}.',
  'strategy.reason.hard10HitVsHigh':
    'Against a strong {upcard}, don’t cap 10 ({cards}) at one card — take a regular hit.',
  'strategy.reason.hard9Double':
    'Against a weak {upcard}, doubling 9 ({cards}) for a shot at 19 is profitable.',
  'strategy.reason.hard9HitFromDouble':
    'With {cards} (9), hit to build a stronger total.',
  'strategy.reason.hard9Hit':
    'Against {upcard}, there is no doubling edge on 9 ({cards}) — take a normal hit.',
  'strategy.reason.hardLowHit':
    'No card can bust {cards} ({total}) — hit against dealer {upcard}.',
  'strategy.reason.insuranceTake':
    'Dealer shows Ace and Hi-Lo True Count is +3 or higher — the shoe is rich in 10s, making insurance profitable.',
  'strategy.reason.insuranceDecline':
    'Even against an Ace, the hole card is a 10 only ~30% of the time long term — insurance increases the house edge.',

  // Engine Round Messages
  'engine.betPlacePrompt': 'Place a bet and press Deal',
  'engine.betReady': 'Bet ready — press Deal',
  'engine.dealing': 'Dealing cards...',
  'engine.yourTurn': 'Your turn',
  'engine.insuranceOffer': 'Dealer shows an Ace — Would you like Insurance?',
  'engine.noDealerBlackjackTurn': 'No dealer Blackjack — Your turn',
  'engine.handTurn': 'Your turn for hand {index}',
  'engine.dealerTurn': 'Dealer is playing...',
  'engine.splitAces': 'Aces split — one card drawn per hand',
  'engine.handSplit': 'Hand split — playing hand 1',
  'engine.roundBlackjack': 'BLACKJACK! Paid 3:2!',
  'engine.roundDealerBustWin': 'Dealer busted — You win!',
  'engine.roundWin': 'Congratulations, you win!',
  'engine.roundBothBlackjack': 'Both have Blackjack — Push',
  'engine.roundPush': 'Push — Bet returned',
  'engine.roundBust': 'Over 21 (Bust)',
  'engine.roundDealerBlackjack': 'Dealer has Blackjack',
  'engine.roundDealerWin': 'Dealer wins',
  'engine.roundFinished': 'Round complete',
  'engine.splitAllWin': 'Won all {wins} hands!',
  'engine.splitAllLose': 'Dealer won all hands',
  'engine.splitSummary': 'Result: {wins} Win · {pushes} Push · {losses} Loss',
  'engine.bankrollRefilled': 'Bankroll refilled to ${amount}',

  // Settings Modal
  'settings.title': 'Table Settings',
  'settings.subtitle': 'Rules, theme, language, and sound preferences',
  'settings.language': 'Language',
  'settings.theme': 'Table Theme',
  'settings.theme.emerald': 'Emerald Table',
  'settings.theme.burgundy': 'Burgundy Velvet',
  'settings.theme.midnight': 'Midnight Blue',
  'settings.deckCount': 'Deck Count',
  'settings.deckCountOption': '{count} Decks',
  'settings.dealerRule': 'Dealer Soft 17 Rule',
  'settings.dealerRule.standSoft17': 'S17 — Dealer stands on all 17s (Standard)',
  'settings.dealerRule.hitSoft17': 'H17 — Dealer hits on Soft 17',
  'settings.animationSpeed': 'Dealer Speed',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Fast',
  'settings.sound': 'Sound Effects',
  'settings.soundOn': 'On',
  'settings.soundOff': 'Off',
  'settings.coachSection': 'Strategy & Counting Coach',
  'settings.coachEnabled': 'Strategy Coach',
  'settings.countingEnabled': 'Hi-Lo Card Counter',
  'settings.showMoveHints': 'Pre-Move Hint',
  'settings.hideCountValues': 'Hide Values (Test Mode)',
  'settings.startingBankroll': 'Starting Bankroll',
  'settings.refillNow': 'Refill Bankroll Now',
  'settings.bankrollPlaceholder': 'e.g. 1000',
  'settings.updatesSection': 'Updates & Version',
  'settings.versionLabel': 'App Version',
  'settings.checkUpdates': 'Check for Updates',
  'settings.checkingUpdates': 'Checking for updates...',
  'settings.downloadUpdate': 'Download',
  'settings.installUpdate': 'Restart & Update',
  'settings.resetBankroll': 'Reset Bankroll',
  'settings.resetStats': 'Reset Statistics',
  'settings.resetAll': 'Reset Everything',
  'settings.confirmResetAll':
    'All settings, bankroll, and statistics will be reset. Are you sure?',
  'settings.checkShort': 'Check',
  'settings.checkingShort': 'Checking...',
  'settings.ok': 'Done',
  'settings.close': 'Close',

  // Updates
  'update.available': 'New version available: v{version}',
  'update.downloading': 'Downloading v{version}... {progress}%',
  'update.ready': 'v{version} is ready to install',
  'update.upToDate': 'You are on the latest version',
  'update.checking': 'Checking for updates...',
  'update.error': 'Could not reach the update server',
  'update.downloadFailed': 'Download failed',
  'update.downloadInBrowser': 'Download in Browser',
  'update.updateNow': 'Update',
  'update.dismissAria': 'Dismiss update notice',
  'update.releaseSource': 'Checked via GitHub Releases',
  'update.retry': 'Retry',
  'update.currentVersion': '(current: v{version})',
  'update.later': 'Later',

  // Stats Modal
  'stats.title': 'Statistics',
  'stats.subtitle': 'Locally saved performance summary',
  'stats.handsPlayed': 'Hands Played',
  'stats.handsPlayedLabel': 'Hands:',
  'stats.decisionsLabel': 'Decisions:',
  'stats.categoryMistake': '{label} mistakes: {count}',
  'stats.recentRounds': 'Recent Rounds',
  'stats.dealerTotal': 'Dealer: {total}',
  'stats.betAmount': 'Bet ${amount}',
  'stats.outcomeShort.bj': 'BJ',
  'stats.outcomeShort.win': 'Win',
  'stats.outcomeShort.push': 'Push',
  'stats.outcomeShort.bust': 'Bust',
  'stats.outcomeShort.lose': 'Loss',
  'stats.wins': 'Wins',
  'stats.losses': 'Losses',
  'stats.pushes': 'Pushes',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Win Rate',
  'stats.netProfit': 'Net Profit / Loss',
  'stats.bestStreak': 'Best Streak',
  'stats.biggestWin': 'Biggest Win',
  'stats.strategyTitle': 'Strategy Performance',
  'stats.strategySubtitle': 'Basic Strategy decision accuracy',
  'stats.strategyAccuracy': 'Accuracy',
  'stats.optimalMoves': 'Optimal Moves',
  'stats.mistakesTotal': 'Total Mistakes',
  'stats.mistakesByCategory': 'Mistakes by Category',
  'stats.bankrollHistory': 'Bankroll Chart',
  'stats.chartAria': 'Bankroll chart',
  'stats.historyLimitNote': 'Last 30 rounds stored',
  'stats.noRounds': 'No completed rounds yet.',
  'stats.noHistory': 'Play at least 2 hands to view the chart.',
  'stats.reset': 'Reset Statistics',
  'stats.close': 'Close'
}
