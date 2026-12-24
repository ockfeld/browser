# FLICKR-BROWSER

A standalone, zero-dependency web index and JSON mirror of my public Flickr photography and media archive (**6,136 items** across **161 albums**), built and assembled as a platform-independent catalog[cite: 5].

## Status

**Active archive mirror.**

This repository serves as a self-contained static frontend for browsing, searching, and shuffling my full public catalog independently of Flickr's interface or API limits[cite: 5].

## Project Structure

```text
├── index.html                 # Self-contained archive browser, embedded catalog payload, and filter/shuffle logic
├── style.css                  # Cobalt, periwinkle, terracotta, and SVG swirl theme + font switching rules
├── MS-Gothic.woff2            # Self-hosted fallback font for the site-wide MS Gothic toggle
├── archive.json               # Complete structured JSON export of all public items and static CDN image links
├── favicon.ico                # Custom cobalt, terracotta, and swirl icon badge
└── favicon.svg                # Custom cobalt, terracotta, and swirl SVG badge
```

## Overview

- **LIVE ARCHIVE:** [https://ockfeld.github.io/browser/](https://ockfeld.github.io/browser/)
- **REPOSITORY:** [https://github.com/ockfeld/browser](https://github.com/ockfeld/browser)
- **FLICKR STREAM:** [https://www.flickr.com/photos/185082625@N02/](https://www.flickr.com/photos/185082625@N02/)
- **Features:** Search titles, descriptions, IDs, and all 161 albums; sort by date, views, or favorites; use **Deep Shuffle** and `PREV`/`NEXT` spotlight navigation (only snapping up if scrolled below the viewer); preload neighboring images with request-token guards and automatic/manual retry; and toggle a site-wide **MS GOTHIC** font switch (persisted in `localStorage`)[cite: 2, 4, 5].
- **Design:** Classic 2007/2008 fonts paired with a cobalt, periwinkle, terracotta, and cream theme with SVG spiral accents, plus OS-supplied MS Gothic with `MS-Gothic.woff2` fallback and a 3-column footer bar[cite: 3, 4, 5].

## License

© 2026 Också Stewart (`ockfeld`). All rights reserved.
