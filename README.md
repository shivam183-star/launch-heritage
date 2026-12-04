# LaunchEvent

One-page launch ceremony for heritage.bihar.gov.in (Bihar Heritage Development Society, 4 December 2026): stage
curtain, shankh, flower shower and the announcement panel over the website's cover image.

## Run

```sh
npm install
npm run dev       # development server
npm run build     # production build in dist/
npm run preview   # serve the build
```

## A3 poster

`npm run poster` writes `poster/Bihar-Heritage-Launch-A3.pdf` (print) and `.png` (share), with a QR code for
https://heritage.bihar.gov.in. Edit the wording in `poster/poster.html`.

## Use at the event

- Press **उद्घाटन करें · Inaugurate**, the Space bar or Enter to open the curtain.
- Reload the page to close the curtain again.
- The page is in Hindi. Add `?lang=en` to the address for English.
- The fonts load from Google Fonts, so the venue machine needs internet access (or a warm browser cache).

## Edit

- Names, titles, date and venue: `LAUNCH` in `src/Launch.jsx`.
- Closed-curtain card: `src/components/launch/CurtainRaiser.jsx`.
- Photos, seal, logo and cover image: `public/`. Colours and fonts: `src/theme.css`.
