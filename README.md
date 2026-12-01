# Davis Rens | Research site

A static index of Davis Rens's publicly archived research. The manuscript PDFs are unchanged CC BY 4.0 copies from Zenodo and arXiv. Original attribution is retained; the site does not republish private material. The paper pages distinguish the theoretical results, what the code checks, and what remains outside the proof.

## Build

```sh
python3 scripts/build.py
python3 scripts/verify.py _site --external
python3 -m http.server --directory _site 8000
```

The builder uses only Python's standard library. It recreates its own `_site/` directory, checks each manuscript hash, and produces the Highwire metadata, sitemap, and public PDF checksum file. Open `http://localhost:8000/` to preview; the HTML uses root-relative URLs. `scripts/screenshots.py CHROMIUM _site OUTPUT_DIR` captures the four named pages at two viewport sizes.

## Sources and figures

- `catalog.json` and `arxiv.json` record the exact citation title, canonical DOI, original PDF URL, SHA-256, and public code links. Update the metadata and checked manuscript bytes together. The builder typesets displayed powers separately, leaving the catalog title unchanged in `citation_title`.
- `entries/` contains the page text and the selected chart values. Figures in `figures.json` are cropped from the checked manuscript PDFs using paperpipe. The manifest records the one-based PDF page, crop box in PDF points, and PNG SHA-256. Figures are attributed in the page captions and use the paper's CC BY 4.0 license.
- If the paper has no selected original figure, any chart reads the preserved output under `replay-data/`. `scripts/capture_replays.py` can reacquire that output and its original license from matching public Git checkouts. The builder checks that the exact displayed labels occur in those files. The scripts do not rerun the scientific replays. Conceptual diagrams do not encode numerical results.

The GitHub Pages workflow builds from source on `main`. No external services, client-side scripts, or custom domain are required.
