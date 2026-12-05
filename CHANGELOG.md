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
