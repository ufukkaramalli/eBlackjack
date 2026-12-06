import type { TranslationDict } from './tr'

export const en: TranslationDict = {
  // Brand & TopBar
  'app.brandSubtitle': '{count} Decks',
  'topbar.shoe': 'Shoe',
  'topbar.bankroll': 'Bankroll',
  'topbar.refill': 'Refill',
  'topbar.coach': 'Coach',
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
  'table.shuffleToast': 'Reshuffling the shoe…',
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
  'coach.helpAria': 'What are RC and TC?',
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

  // Strategy Actions & Reasons
  'strategy.action.hit': 'Hit',
  'strategy.action.stand': 'Stand',
  'strategy.action.double': 'Double',
  'strategy.action.split': 'Split',
  'strategy.action.insurance': 'Take Insurance',
  'strategy.action.decline_insurance': 'Decline Insurance',
  'strategy.dealerHas': 'Dealer shows {upcard}',
  'strategy.reason.blackjack':
    'Dealer shows {upcard}; you hold a natural 21 (Blackjack), so stand immediately.',
  'strategy.reason.insuranceTake':
    'Dealer shows Ace (A) and True Count is {tc} (+3 or higher); insurance is mathematically profitable.',
  'strategy.reason.insuranceDeclineWithCount':
    'Dealer shows Ace (A) but True Count is {tc} (below +3); insurance loses money long term in basic strategy.',
  'strategy.reason.insuranceDeclineBasic':
    'Dealer shows Ace (A); taking insurance increases the house edge over the long run.',
  'strategy.reason.pairSplit':
    'Dealer shows {upcard} and you hold a pair of {pair}; splitting into two hands maximizes expected value.',
  'strategy.reason.pairDoubleTens':
    'Dealer shows {upcard} and you hold paired 5s (10); doubling on 10 is much stronger than splitting.',
  'strategy.reason.pairStandTens':
    'Dealer shows {upcard} and you hold {pair} (total 20); no reason to split a made 20, stand.',
  'strategy.reason.softDouble':
    'Dealer shows {upcard} and you hold {hand} (Ace flexibility); double down safely with zero bust risk.',
  'strategy.reason.softStand':
    'Dealer shows {upcard} and you hold {hand}; this total is strong enough to stand without risk.',
  'strategy.reason.softHit':
    'Dealer shows {upcard} and you hold {hand}; with an Ace you cannot bust, so hit to improve.',
  'strategy.reason.hard17Plus':
    'Dealer shows {upcard} and you hold hard {total}; hitting on 17+ carries high bust risk, so stand.',
  'strategy.reason.hardPatVsWeak':
    'Dealer shows a weak {upcard} and you hold {total}; the dealer is likely to bust, so stand.',
  'strategy.reason.hardHitVsStrong':
    'Dealer shows a strong {upcard} and you hold {total}; standing is too passive, hit to improve.',
  'strategy.reason.hardDouble11':
    'Dealer shows {upcard} and you hold {total}; high chance of drawing a 10 or Ace makes doubling most profitable.',
  'strategy.reason.hardDouble10':
    'Dealer shows {upcard} and you hold 10; strong odds of making 20 on one card justify doubling.',
  'strategy.reason.hardDouble9':
    'Dealer shows a weak {upcard} and you hold 9; doubling with one card exploits the dealer’s weak spot.',
  'strategy.reason.hardHitLow':
    'Dealer shows {upcard} and you hold {total}; you cannot bust on the next card, so hit to build your hand.',
  'strategy.reason.hardHitDefault':
    'Dealer shows {upcard} and you hold {total}; hit to raise your total.',

  // Engine Round Messages
  'engine.readyToBet': 'Place your bet and deal the cards',
  'engine.placeBetFirst': 'Place a bet first',
  'engine.insufficientBankroll': 'Insufficient bankroll',
  'engine.bankrollRefilled': 'Bankroll refilled! Place your bet to play',
  'engine.insurancePrompt': 'Dealer shows an Ace — Would you like insurance?',
  'engine.dealerBlackjackWinInsurance': 'Dealer Blackjack! Insurance pays 2:1',
  'engine.dealerBlackjackPush': 'Dealer Blackjack — Push!',
  'engine.dealerBlackjack': 'Dealer Blackjack!',
  'engine.playerBlackjack': 'Blackjack! Paid 3:2!',
  'engine.turnActive': 'Choose your move',
  'engine.handBust': 'Bust! Over 21',
  'engine.nextHand': 'Moved to next hand',
  'engine.dealerDrawing': 'Dealer is drawing...',
  'engine.splitLimit': 'Maximum split limit reached',
  'engine.roundWin': 'Congratulations, you win!',
  'engine.roundPush': 'Push — Bet returned',
  'engine.roundLose': 'Dealer wins',
  'engine.roundMixed': 'Split hands settled',

  // Settings Modal
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.theme': 'Table Theme',
  'settings.theme.emerald': 'Emerald',
  'settings.theme.navy': 'Navy',
  'settings.theme.burgundy': 'Burgundy',
  'settings.theme.obsidian': 'Obsidian',
  'settings.deckCount': 'Deck Count',
  'settings.deckCountOption': '{count} Decks',
  'settings.dealerRule': 'Dealer Rule',
  'settings.dealerRule.standSoft17': 'Stands on Soft 17 (S17)',
  'settings.dealerRule.hitSoft17': 'Hits Soft 17 (H17)',
  'settings.animationSpeed': 'Animation Speed',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Fast',
  'settings.sound': 'Sound Effects',
  'settings.soundOn': 'On',
  'settings.soundOff': 'Off',
  'settings.coachSection': 'Strategy & Counting Coach',
  'settings.coachEnabled': 'Enable Coach',
  'settings.countingEnabled': 'Hi-Lo Card Counting',
  'settings.showMoveHints': 'Show Move Hints',
  'settings.hideCountValues': 'Hide Values (Test Mode)',
  'settings.startingBankroll': 'Starting Bankroll',
  'settings.bankrollPlaceholder': 'e.g. 1000',
  'settings.updatesSection': 'Updates & Version',
  'settings.versionLabel': 'Version',
  'settings.checkUpdates': 'Check for Updates',
  'settings.checkingUpdates': 'Checking...',
  'settings.downloadUpdate': 'Download',
  'settings.installUpdate': 'Restart & Install',
  'settings.resetBankroll': 'Reset Bankroll',
  'settings.resetStats': 'Reset Statistics',
  'settings.resetAll': 'Reset Everything',
  'settings.confirmResetAll':
    'All settings, bankroll, and statistics will be reset. Are you sure?',
  'settings.close': 'Close',

  // Updates
  'update.available': 'New version available: v{version}',
  'update.downloading': 'Downloading update... {progress}%',
  'update.ready': 'v{version} downloaded and ready to install.',
  'update.upToDate': 'You are up to date.',
  'update.checking': 'Checking for updates...',
  'update.error': 'Update error: {message}',
  'update.later': 'Later',

  // Stats Modal
  'stats.title': 'Statistics',
  'stats.handsPlayed': 'Hands Played',
  'stats.wins': 'Wins',
  'stats.losses': 'Losses',
  'stats.pushes': 'Pushes',
  'stats.blackjacks': 'Blackjacks',
  'stats.winRate': 'Win Rate',
  'stats.netProfit': 'Net Profit/Loss',
  'stats.bestStreak': 'Best Streak',
  'stats.biggestWin': 'Biggest Win',
  'stats.strategyTitle': 'Strategy Coach Performance',
  'stats.strategyAccuracy': 'Accuracy',
  'stats.optimalMoves': 'Optimal Moves',
  'stats.mistakesTotal': 'Total Mistakes',
  'stats.mistakesByCategory': 'Mistakes by Category',
  'stats.bankrollHistory': 'Bankroll History',
  'stats.noHistory': 'Play at least 2 hands to view the chart.',
  'stats.reset': 'Reset',
  'stats.close': 'Close'
}
