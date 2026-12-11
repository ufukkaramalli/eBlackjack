## [1.7.1](https://github.com/ufukkaramalli/eBlackjack/compare/v1.7.0...v1.7.1) (2026-12-11)

### Hata Düzeltmeleri

* **mac:** enable ad-hoc code signing for macOS builds ([a173f41](https://github.com/ufukkaramalli/eBlackjack/commit/a173f413266f07a561fe68c1fe47c2b4eb1c615c))

## [1.7.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.6.0...v1.7.0) (2026-12-06)

### Yeni Özellikler

* **coach:** default Classic Lounge hints on with quick CoachHud toggle ([02fccbd](https://github.com/ufukkaramalli/eBlackjack/commit/02fccbd86c0906ecc60d18ebd82219c6d97ff39c))
* **coach:** restrict Strategy Coach and Hi-Lo counter to Classic Lounge ([b85b547](https://github.com/ufukkaramalli/eBlackjack/commit/b85b5472e9aaadf505ff40add97f7375c785db68))
* **lounges:** set Classic Lounge to H17 and remove Soft 17 toggle from settings ([c73a31e](https://github.com/ufukkaramalli/eBlackjack/commit/c73a31ea4fc27728dffe642d012a4056ba90e1ac))
* **stats:** redesign StatsModal with tabs, interactive chart, strategy ring, and lounge breakdown ([2096024](https://github.com/ufukkaramalli/eBlackjack/commit/20960246cd2bb86273c12df61a015e89606306a5))

### Kod İyileştirmeleri

* **coach:** remove coach toggles from settings and make Classic Lounge fixed training mode ([230de22](https://github.com/ufukkaramalli/eBlackjack/commit/230de2286a4341bb5ec9598be4b037cb557ad298))
* **settings:** remove lounge-owned table theme and deck count controls ([e6579ff](https://github.com/ufukkaramalli/eBlackjack/commit/e6579ff072c500fd011d47ff8a283856e9cc1c24))

## [1.6.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.5.0...v1.6.0) (2026-12-06)

### Yeni Özellikler

* **lounges:** add side bet spots, lounge & badges modal, obsidian theme, and ambience ([a8151d3](https://github.com/ufukkaramalli/eBlackjack/commit/a8151d31790a72f2f566c4683f81f52e5c57aa6a))
* **lounges:** add VIP lounges, side bets, and badges engine with i18n ([bc9a74c](https://github.com/ufukkaramalli/eBlackjack/commit/bc9a74cec3fe894d39f901a3c944628ac5b855ed))
* **lounges:** integrate side bets, lounge progression, badges, and ambient audio in store ([7b8321e](https://github.com/ufukkaramalli/eBlackjack/commit/7b8321eb8e2bf7498d4511666affe77d732e0070))
* **tablemates:** add AI tablemate profiles, decision engine, and i18n ([4cfbf8f](https://github.com/ufukkaramalli/eBlackjack/commit/4cfbf8f084bb6ac216e5372149eb6d497aeaac16))
* **tablemates:** drive AI seat turns and Hi-Lo counting in gameStore ([8424f7b](https://github.com/ufukkaramalli/eBlackjack/commit/8424f7b5c28e8a7fb04884c3d0da28fa968a8d46))
* **tablemates:** render AI tablemate seats on felt with quick toggle ([e2eb668](https://github.com/ufukkaramalli/eBlackjack/commit/e2eb66830943a2d5a266f54aa1ccdefd0116e54a))
* **ux:** add table knock sound on stand and full-screen lounge lobby with leave-table flow ([802836c](https://github.com/ufukkaramalli/eBlackjack/commit/802836c57df8bf82958ccbebdd1658b06f32df34))

### Hata Düzeltmeleri

* **chips:** support all lounge denominations and redesign chips with Stitch ([362dcac](https://github.com/ufukkaramalli/eBlackjack/commit/362dcac73a2807087d7611ae63997c0f73c0df93))

### Kod İyileştirmeleri

* **ui:** declutter table top bar to play-only controls ([5beb55b](https://github.com/ufukkaramalli/eBlackjack/commit/5beb55bb5f12d3a879688fdf83c9d62a5962d7e5))

## [1.5.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.4.0...v1.5.0) (2026-12-06)

### Yeni Özellikler

* **coach:** explain move reasoning with table cards live and after decisions ([260d3de](https://github.com/ufukkaramalli/eBlackjack/commit/260d3dead32f6a0c056ceaa238d627989b064834))
* **engine:** add Basic Strategy advisor and face-up Hi-Lo card counter ([3c41abf](https://github.com/ufukkaramalli/eBlackjack/commit/3c41abf5a8dff9db34ec794723c3f88c0d63dd1d))
* **i18n:** add typed tr/en/de/la dictionaries and parity tests ([0d4ffcc](https://github.com/ufukkaramalli/eBlackjack/commit/0d4ffccff1173a32db44ab778faa5264c58cdec5))
* **i18n:** localize UI components and add TR/EN/DE/LA language selector ([08c767d](https://github.com/ufukkaramalli/eBlackjack/commit/08c767d4b48cc7e3745faa07afa8c6a1a68dfd5b))
* **i18n:** persist locale setting and localize game, counting, and strategy engines ([ea70866](https://github.com/ufukkaramalli/eBlackjack/commit/ea708663807e56e2f27b0ef9e8c4e232a59b3727))
* **stats:** add coach settings, strategy metrics, and bankroll history points ([05d2715](https://github.com/ufukkaramalli/eBlackjack/commit/05d27152c646f8a00530ce7ec489e1956776dcf4))
* **store:** integrate live strategy coaching and honest Hi-Lo card counting ([43addc7](https://github.com/ufukkaramalli/eBlackjack/commit/43addc74b4bb132cb195cd9d36a29811065a49e8))
* **ui:** add CoachHud, pre-move hint badges, settings toggles, and stats chart ([58f6bb8](https://github.com/ufukkaramalli/eBlackjack/commit/58f6bb86412cb0b0c83ec5069ce4712cbf8481e8))
* **ui:** add Hi-Lo RC/TC quick info popover to CoachHud ([20b957c](https://github.com/ufukkaramalli/eBlackjack/commit/20b957cca349108916a298edac6f4bed61abc07d))

## [1.4.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.3.1...v1.4.0) (2026-12-05)

### Yeni Özellikler

* **cards:** make card fronts frameless with full-bleed single-portrait court art ([c093c29](https://github.com/ufukkaramalli/eBlackjack/commit/c093c299a9782bd0c640a73135c382f89aa2483f))

## [1.3.1](https://github.com/ufukkaramalli/eBlackjack/compare/v1.3.0...v1.3.1) (2026-12-05)

### Hata Düzeltmeleri

* **ci:** only upload existing electron-updater metadata files per platform ([c1357da](https://github.com/ufukkaramalli/eBlackjack/commit/c1357da7e4964a73a526185434aa94a513d97f16))

## [1.3.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.2.0...v1.3.0) (2026-12-04)

### Yeni Özellikler

* **ui:** add in-app auto-update progress, restart, and retry controls ([c944b3c](https://github.com/ufukkaramalli/eBlackjack/commit/c944b3c4a04d34679c30788b5630970be3fd1411))
* **updater:** add UpdateState contract and injectable auto-updater controller ([8992bd0](https://github.com/ufukkaramalli/eBlackjack/commit/8992bd05efed889c245f18de7af599f509d4bb36))
* **updater:** wire auto-updater IPC channels in main and preload ([567203e](https://github.com/ufukkaramalli/eBlackjack/commit/567203ed470a940f5d2d50618a6e71c11e3765d1))

### Hata Düzeltmeleri

* **updater:** resolve CJS autoUpdater getter and isolate check errors from download errors ([df18acb](https://github.com/ufukkaramalli/eBlackjack/commit/df18acb649d489e6251acbd8e30b5560fadad6a9))

## [1.2.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.1.0...v1.2.0) (2026-12-04)

### Yeni Özellikler

* **cards:** add Architectural Chrome urban J/Q/K court artwork assets ([3d2c69f](https://github.com/ufukkaramalli/eBlackjack/commit/3d2c69fd7ba29e14b8be9df0359ea59b9f6c537e))
* **cards:** add geometric suit icons and authentic 2-10 pip layout module ([81fd9d1](https://github.com/ufukkaramalli/eBlackjack/commit/81fd9d1247a98f1c60dfa04ccbf0d93fcbc8cc7d))
* **cards:** redesign PlayingCard front and back in Architectural Chrome style ([c90a163](https://github.com/ufukkaramalli/eBlackjack/commit/c90a163dd5ec99d23ff9607929efda045e48894e))
* **ui:** align DealerShoe and empty card slot with Architectural Chrome cards ([c49e7dd](https://github.com/ufukkaramalli/eBlackjack/commit/c49e7dd6d6fcf91c1416d654f320ad0d0b073cb3))

### Hata Düzeltmeleri

* **cards:** use uncropped object-contain framing with suit crests on J/Q/K court cards ([9c4d096](https://github.com/ufukkaramalli/eBlackjack/commit/9c4d096ae926f725a937e144de8a3f4aa620909b))

## [1.1.0](https://github.com/ufukkaramalli/eBlackjack/compare/v1.0.1...v1.1.0) (2026-12-03)

### Yeni Özellikler

* add custom Monte Carlo app logo, felt watermark, and semantic-release package.json sync ([7ab5ab8](https://github.com/ufukkaramalli/eBlackjack/commit/7ab5ab8c1beb1815508bc63afdf6f6c2072226d1))
* **brand:** replace app icons and logo mark with urban chrome e21 monogram ([0d372f1](https://github.com/ufukkaramalli/eBlackjack/commit/0d372f1120a7afe72be9280319fd71dbb42f465e))
* rebrand app to eBlackjack with sculpted gold diamond-spade emblem ([83c6bf9](https://github.com/ufukkaramalli/eBlackjack/commit/83c6bf9d8d2b41a55ccb5c486a5cc34701ebe20f))
* **ui:** align TopBar brand badge and table watermark with urban chrome e21 identity ([6ea61a2](https://github.com/ufukkaramalli/eBlackjack/commit/6ea61a21f49e47ad2b34cadadd1ac182ee1d237f))
* **ui:** surface in-app update banner and manual check in Settings ([a77c546](https://github.com/ufukkaramalli/eBlackjack/commit/a77c5468cd3ceccd70aecc40d0938a1289a8a85b))
* **updater:** add SemVer comparator and GitHub Releases update checker ([d470377](https://github.com/ufukkaramalli/eBlackjack/commit/d4703773d2003ae345d3b5cd1dbe2978da537246))
* upgrade acoustic casino audio, lock footer height, and add 3D table chip stacks ([c61df17](https://github.com/ufukkaramalli/eBlackjack/commit/c61df176acc59c06dabc5888a84223ed58776e90))

### Hata Düzeltmeleri

* **audio:** make win, blackjack, push, and lose cues clearly audible on laptop speakers ([ed6976d](https://github.com/ufukkaramalli/eBlackjack/commit/ed6976d7a8120cccc5190907b45280e877a129ea))
* **brand:** fix clipped 128px ICO layer and add pixel-crisp 16px/24px e21 icons with tests ([669b3d7](https://github.com/ufukkaramalli/eBlackjack/commit/669b3d72557eaa43bb808e118967ba1606522132))
* **ci:** indent PR body in release.yml to fix YAML syntax error and enforce YAML parsing in tests ([54518ca](https://github.com/ufukkaramalli/eBlackjack/commit/54518caa6615f9f6c0346990094245dd37ef8256))
* **release:** bind workflow expressions via env and make SettingsModal scrollable ([a438a5f](https://github.com/ufukkaramalli/eBlackjack/commit/a438a5fcc62005e8ec7b16d8e6ff6476db680a4d))
