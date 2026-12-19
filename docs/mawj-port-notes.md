# Mawj port — changes kept from before 0.3.1

Before updating to Nuvio Astra 0.3.1, our own Arabic work (commit `5473bde`, tag `before-0.3.1`) was
replaced by the 0.3.1 files. Besides the translations, that commit changed behaviour in the places
below. Each one is re-checked on 0.3.1 and redone there when 0.3.1 does not already cover it.

| # | Change | Files (before 0.3.1) | Why |
|---|---|---|---|
| 1 | Row arrows and the "next page" check work in right-to-left (scroll sign flips, `Math.abs(scrollLeft)`) | `CatalogRow.tsx`, `CollectionRow.tsx`, `ResultRow.tsx` | In RTL the arrows scrolled the wrong way and pagination never triggered |
| 2 | Back arrows (←) and the hero's SVG chevrons flip in RTL (`.flip-rtl`); the ‹ › glyphs are left alone because Unicode already mirrors them | `Details.tsx`, `Folder.tsx`, `FullPlayer.tsx`, `HeroCarousel.tsx`, `styles.css` | Arrows pointed the wrong way in Arabic |
| 3 | Video times and episode codes kept left-to-right inside Arabic text (`ltr()`, Unicode isolates) | `library.ts`, `Details.tsx`, `NextEpisodePanel.tsx`, `ContinueWatching.tsx`, `Library.tsx` | "12:34" was reordered by the bidi algorithm |
| 4 | Dates, times and decimals follow the interface language with Latin digits (`ar-u-ca-gregory-nu-latn`) instead of fixed `pt-BR` | `account.ts`, `library.ts`, `EpgGuide.tsx`, `episodes.ts`, `Settings.tsx`, `TorrentStart.tsx`, `UpdateBanner.tsx`, `SubtitleMenu.tsx`, `WatchingSettings.tsx` | Portuguese date and decimal formats in an Arabic UI |
| 5 | Sorting and language names in the interface language (`localeCompare`, `Intl.DisplayNames`) | `Library.tsx`, `LiveTv.tsx`, `subtitles.ts`, `Settings.tsx` (language lists) | Lists sorted and named in Portuguese |
| 6 | Messages sent by Rust in Portuguese shown in the interface language (`backendText`), including the type suffix of catalog row titles (`rowTitle`: "Top - Filmes") | `api.ts` (`errorText`), `AccountPanel.tsx`, `AddonsManager.tsx`, `LiveTv.tsx`, `PinPad.tsx`, `SignInForm.tsx`, `Welcome.tsx`, `StreamList.tsx`, `Settings.tsx`, `CatalogRow.tsx`, `Folder.tsx`, `HeroCatalogs.tsx` | Rust errors stayed Portuguese |
| 7 | Settings → Language section (switch Arabic / English / Portuguese) | `Settings.tsx` | Language choice |
| 8 | Left-to-right fields and keypads: e-mail, addon URL, PIN keys and dots, data-folder paths | `AccountPanel.tsx`, `SignInForm.tsx`, `AddonsManager.tsx`, `PinPad.tsx`, `Settings.tsx` | Latin input reversed in RTL |
| 9 | Bundled Arabic font, `lang`/`dir` on `<html>`, the UI test run forced to Portuguese | `main.tsx`, `index.html`, `package.json` | Font and direction before the first paint; the UI test reads Portuguese texts |
| 10 | Player control bar and timeline stay left-to-right; their menus follow the interface | `styles.css` | Media controls are LTR in every player |
| 11 | CSS logical properties (68 declarations) and RTL fixes (gradients, logo position, switch knob, channel shift) | `styles.css` | Layout mirroring |
| 12 | Window title «موج» | `src/main.rs`, `index.html` | App name |
