# Nuvio Tamil Hub (TamilTunes add-on)

This folder adds a separate Nuvio catalogue service to the existing TamilTunes repository. It does not modify the SwiftUI app or its iOS build workflow.

## Features
- Separate Tamil Movies and Tamil Series catalogues
- Sort by newest/oldest release year, highest/lowest rating, most/least popular
- Tamil-language catalogue filtering and genre filters
- TMDB posters, descriptions, release years, ratings, cast and trailers

## Run
Requires Node.js 20+ and a TMDB API key.

```bash
cd nuvio-addon
TMDB_API_KEY=YOUR_TMDB_API_KEY npm start
```

The manifest is served at `/manifest.json`.

## Deploy
Deploy this folder as a Node.js web service with start command `npm start`, set `TMDB_API_KEY` as a private environment variable, and use the service's HTTPS URL ending in `/manifest.json` in Nuvio.

## Notes
This is a metadata/catalogue add-on only. It does not scrape 1TamilMV, provide torrent/download links, or resolve streams. TMDB metadata and artwork are provided under TMDB's applicable terms. Custom sort-extra presentation depends on the Nuvio version; if custom sort options are not surfaced in the client, the server can be extended with one fixed catalogue per sort mode.
