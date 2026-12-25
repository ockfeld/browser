# FLICKR-BROWSER

A standalone, zero-dependency, local-first web index and JSON mirror of my public Flickr photography and media archive (**6,136 items** across **161 albums**), built and assembled as a platform-independent catalog.

## Status

**Active archive mirror (local-first).**

This repository serves as a self-contained static frontend for browsing, searching, and shuffling my full public catalog independently of Flickr's interface, API limits, or CDN (`staticflickr.com`) rate-limiting (`429`/`503` errors). All thumbnails are mirrored locally, with external links preserved for viewing original full-resolution images.

## Project Structure

```text
├── index.html                 # Archive browser markup, spotlight viewer, and filter/shuffle controls
├── main.js                    # Local-first manifest loader, spotlight controller, search/sort, and boot() sequence
├── style.css                  # Cobalt, periwinkle, terracotta, and SVG swirl theme + font switching rules
├── MS-Gothic.woff2            # Self-hosted fallback font for the site-wide MS Gothic toggle
├── thumbs/                    # Locally mirrored thumbnail images (url_m / url_s priority)
├── thumbs-manifest.json       # Maps photo IDs to local ./thumbs/ file paths
├── raw_data.json              # API-sourced metadata export (flickr.people.getPublicPhotos) including originalUrl
├── archive.json               # Complete structured JSON export of all public items and static links
├── fetch-flickr-api.mjs       # Authenticated Flickr API fetcher preferring smaller thumbnails while retaining originalUrl
├── download-thumbs.mjs        # Resume-safe thumbnail downloader with jitter, timeouts, atomic writes, and 429 circuit-breaker
├── favicon.ico                # Custom cobalt, terracotta, and swirl icon badge
└── favicon.svg                # Custom cobalt, terracotta, and swirl SVG badge
```

## Overview

- **LIVE ARCHIVE:** [https://ockfeld.github.io/browser/](https://ockfeld.github.io/browser/)
- **REPOSITORY:** [https://github.com/ockfeld/browser](https://github.com/ockfeld/browser)
- **FLICKR STREAM:** [https://www.flickr.com/photos/185082625@N02/](https://www.flickr.com/photos/185082625@N02/)
- **Features:**
  - **Local-First Thumbnail Loading:** Loads `thumbs-manifest.json` during the `boot()` sequence to resolve local `./thumbs/` paths immediately, falling back to remote URLs only if a local entry is missing.
  - **Search, Filter & Sort:** Search titles, descriptions, IDs, and all 161 albums; sort by date, views, or favorites.
  - **Spotlight Viewer & Deep Shuffle:** Navigate with `PREV`/`NEXT` buttons or arrow keys (snapping up only if scrolled below the viewer), guarded by request tokens to prevent race conditions. Includes direct links to the Flickr page and `originalUrl` (full-resolution original).
  - **MS Gothic Toggle:** Site-wide font switch persisted in `localStorage`.
- **Design:** Classic 2007/2008 fonts paired with a cobalt, periwinkle, terracotta, and cream theme with SVG spiral accents, OS-supplied MS Gothic with `MS-Gothic.woff2` fallback, and a 3-column responsive footer bar.

## Data & Mirroring Workflow

To refresh metadata or backfill thumbnails locally:

```powershell
# 1. Fetch public photo metadata from the Flickr API
$env:FLICKR_API_KEY = "YOUR_KEY_HERE"
$env:FLICKR_USER_ID = "YOUR_NSID_HERE"
node .\fetch-flickr-api.mjs .\raw_data.json

# 2. Mirror thumbnails locally and update thumbs-manifest.json
node .\download-thumbs.mjs .\raw_data.json .\thumbs .\thumbs-manifest.json
```

`download-thumbs.mjs` uses `AbortSignal.timeout`, atomic `.part` file writes, per-item retry limits (`3`), randomized jitter, and an automatic circuit-breaker (stops after `8` consecutive `429`/`503` responses) so runs can be safely interrupted and resumed without losing manifest progress.

## License

© 2026 Också Stewart (`ockfeld`). All rights reserved.