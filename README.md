# Davis Rens | Portfolio and research archive

A career portfolio and a separate archive of Davis Rens's publicly released research. The manuscript PDFs are unchanged CC BY 4.0 copies from Zenodo and arXiv. Original attribution is retained; the site does not republish private material. The paper pages distinguish the theoretical results, what the code checks, and what remains outside the proof.

## Build

```sh
python3 scripts/build.py
python3 scripts/verify.py _site --external
python3 -m http.server --directory _site 8000
```

The builder uses only Python's standard library. It recreates its own `_site/` directory, checks each manuscript hash, and produces the Highwire metadata, sitemap, and public PDF checksum file. Open `http://localhost:8000/` to preview; the HTML uses root-relative URLs. `scripts/screenshots.py CHROMIUM _site OUTPUT_DIR` captures the four named pages at two viewport sizes.

The home page is maintained in `templates/home.html`. `scripts/portfolio.py` defines the selected-work index, case titles and routes, and portfolio metadata. Edit case narratives and their inline SVGs in `templates/work/`. The black-and-white social card is `assets/portfolio-card.png` (1200 × 630).

The home page opens with a short career summary and a physics playground, followed by text lists for work, experience, and research. The playground and curiosity cabinet use local `assets/v6/` and `assets/v5/` modules with SVG fallbacks. Open the terminal with the backtick key or its corner button.

`assets/site.css` styles the archive and sets shared defaults; `assets/career.css` and `assets/work.css` style the portfolio. `assets/career.js` highlights the current home section and adds optional scroll and pointer effects without hiding content. Reduced-motion and touch settings disable effects that depend on motion or a fine pointer.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results.

The GitHub Pages workflow builds from source on `main`. No external services, CDN, or custom domain are required.
