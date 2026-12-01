"""Build the personal research site; only the Python standard library is required."""
from datetime import date
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re
import shutil
import sys
from xml.sax.saxutils import escape as xml

from figures import chart, diagram, lattice_art, replay_values

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]).resolve() if len(sys.argv) == 2 else ROOT / '_site'
ORIGIN = 'https://davrens101.github.io'
CC = 'https://creativecommons.org/licenses/by/4.0/'
SUPERSCRIPT_DIGITS = str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹')
EXPONENT = re.compile(r'\^(?:\(([^()]*(?:\([^()]*\)[^()]*)*)\)|(\|[^|]+\||[A-Za-z]+|[0-9]+))')
PROFILES = [('GitHub', 'https://github.com/davrens101'), ('ORCID', 'https://orcid.org/0000-0001-5839-5197'),
            ('Google Scholar', 'https://scholar.google.com/citations?user=gmOGQR4AAAAJ'), ('LinkedIn', 'https://www.linkedin.com/in/davisrens/')]
THEMES = {
    'effective': ('Pairing equations', 'Separate the temperature where a model first becomes unstable from the energy question of which state actually wins.',
                  ('Phonon spectrum', 'Linear onset', 'Energy minimum'), 'migdal-eliashberg-pairing-onset-ceilings'),
    'lattice': ('Lattice models', 'Find when pairs stay correlated far apart in a lattice model, and when those correlations must fade.',
                ('Local interactions', 'Pair correlation', 'Decay or order'), 'holstein-strong-coupling-pair-ceiling'),
    'barriers': ('Where methods stop', 'Use exact examples to show what a proposed proof can and cannot establish.',
                 ('Proposed shortcut', 'Exact test case', 'Limit of the method'), 'linear-pairing-ceiling-obstructions'),
    'certificates': ('Vortices & stability', 'Use rigorous computational bounds to tell when a mathematical stability claim is justified.',
                      ('Perturbation', 'Spectral bounds', 'Stability claim'), 'gl-vortex-morse-indices'),
}


def e(value):
    return escape(str(value), quote=True)


def display_title(title):
    """Use Unicode powers so the title also reads correctly in the browser tab."""
    return re.sub(r'\^([0-9]+)', lambda match: match[1].translate(SUPERSCRIPT_DIGITS), title)


def result_text(value):
    """Typeset bare powers and parenthesized powers with one level of grouping."""
    return EXPONENT.sub(lambda match: f'<sup>{match[1] or match[2]}</sup>', e(value))


def a(text, href):
    return f'<a href="{e(href)}">{e(text)}</a>'


def write(name, text):
    if '\u2014' in text:
        raise ValueError(f'em dash in {name}')
    path = OUT / name
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('w', encoding='utf-8', newline='\n') as stream:
        stream.write(text)


def load_json(path):
    return json.loads(path.read_bytes())


def page(path, title, summary, content, citations=None, article=False):
    tags = ''.join(f'<meta name="citation_{e(key)}" content="{e(value)}">\n' for key, value in (citations or {}).items())
    cls = 'wrap reading' if article else 'wrap'
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title><meta name="description" content="{e(summary)}">
<link rel="canonical" href="{ORIGIN}/{path}"><link rel="stylesheet" href="/assets/site.css">
{tags}</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-head"><div class="wrap"><a class="wordmark" href="/">Davis Rens</a>
<nav aria-label="Main"><a href="/research/">Research</a><a href="https://github.com/davrens101">GitHub</a></nav></div></header>
<main id="main" class="{cls}">{content}</main>
<footer><div class="wrap"><p>Davis Rens · Independent archive of public research</p>
<p>All manuscripts retain their original attribution and {a('CC BY 4.0 license', CC)}. Software retains its original license.</p></div></footer>
</body></html>'''


def link(paper):
    return f'/research/{paper["slug"]}/'


def pdf(paper):
    return f'/assets/papers/{paper["slug"]}.pdf'


def table(headers, rows):
    header = ''.join(f'<th scope="col">{e(h)}</th>' for h in headers)
    body = ''.join(f'<tr><th scope="row">{first}</th><td class="value">{result_text(value)}</td><td>{result_text(scope)}</td></tr>'
                   for first, value, scope in rows)
    return f'<div class="table-shell"><table><thead><tr>{header}</tr></thead><tbody>{body}</tbody></table></div>'


def figure_href(paper, figure):
    return f'/assets/figures/{paper["slug"]}.{figure["extension"]}'


def image(paper, figure, lazy=False):
    href = figure_href(paper, figure)
    return f'<img src="{e(href)}" alt="{e(figure["alt"])}" loading="{"lazy" if lazy else "eager"}" decoding="async">'


def get_figure(paper, original):
    if original:
        label, number, description = original['label'], original['page'], original['description']
        filename = ROOT / 'assets' / 'figures' / f'{paper["slug"]}.png'
        if sha256(filename.read_bytes()).hexdigest() != original['sha256']:
            raise ValueError(f'{filename}: figure checksum mismatch')
        source = a('original PDF', pdf(paper) + f'#page={number}')
        credit = f'Davis Rens, {source}, {a("CC BY 4.0", CC)}. Cropped and rasterized.'
        return dict(extension='png', alt=description, caption=f'{e(label)}. {e(description)} {credit}')
    v = paper['visual']
    if v['kind'] == 'chart':
        source = a('replay output', paper['repo'] + '/blob/' + paper['commit'] + '/' + v['source'])
        data = (ROOT / 'replay-data' / paper['slug'] / 'output.txt').read_text(encoding='utf-8')
        values = replay_values(data, v['values'])
        graphic = chart(values)
        alt = '; '.join(f'{name}: {value}' for name, value, _ in values)
        caption = f'{e(v["caption"])} Source: {source}.'
    elif v['kind'] == 'diagram':
        graphic = diagram(v['nodes'])
        alt = '; '.join(v['nodes'])
        caption = f'{e(v["caption"])} Schematic, not a data plot.'
    else:
        raise ValueError(f'{paper["slug"]}: unrecognized figure type')
    write(f'assets/figures/{paper["slug"]}.svg', graphic)
    return dict(extension='svg', alt=alt, caption=caption)


def paper_page(paper, figure):
    title, date_iso = paper['title'], paper['date']
    date.fromisoformat(date_iso)
    pdf_url = pdf(paper)
    citations = dict(title=title, author='Rens, Davis', publication_date=date_iso.replace('-', '/'),
                     doi=paper['doi'], pdf_url=ORIGIN + pdf_url)
    source_links = [a('Read the full PDF', pdf_url), a('DOI', 'https://doi.org/' + paper['doi'])]
    if 'repo' in paper:
        source_links.append(a('Code and source guide', paper['repo']))
    if 'source_archive' in paper:
        source_links.append(a('Source archive with Lean and numerics', paper['source_archive']))
    source_links.extend(a(f'Archived replay DOI {doi}', 'https://doi.org/' + doi) for doi in paper['supplements'])
    status = 'Technical report' if paper['type'] == 'report' else 'Preprint'
    caption = figure['caption']
    checked = '<dl class="evidence"><div><dt>Replay</dt><dd>' + e(paper['replay']) + '</dd></div><div><dt>Review</dt><dd>' + e(paper['review']) + '</dd></div></dl>'
    rows = [(result_text(name), value, scope) for name, value, scope in paper['results']]
    attribution = 'Davis Rens, SuperMatics Inc.' if 'id' in paper else 'Davis Rens'
    archive = 'Zenodo PDF' if 'id' in paper else 'arXiv PDF'
    original_pdf = paper['original_pdf']
    if 'id' in paper:
        original_pdf = original_pdf.replace('https://zenodo.org/api/records/', 'https://zenodo.org/records/', 1).removesuffix('/content')
    origin = f'Original publication: {attribution}. {a("CC BY 4.0", CC)}. This is an unchanged copy of the {a(archive, original_pdf)}. The {a("PDF checksum manifest", "/assets/papers/sha256.txt")} records its SHA-256.'
    body = f'''<header class="article-head"><p class="kicker">{a(THEMES[paper['theme']][0], '/research/#' + paper['theme'])}</p>
<h1>{e(display_title(title))}</h1><p class="pub-meta">Davis Rens · {status} · <time datetime="{date_iso}">{date_iso}</time></p>
<p class="links">{' '.join(source_links)}</p></header>
<div class="article-body"><section><h2>In plain language</h2><p>{e(paper['summary'])}</p>
<p class="scope"><span class="scope-label">Scope:</span> {e(paper['scope'])}</p></section>
<section><h2>Visual guide</h2><figure><div class="paper-art">{image(paper, figure)}</div><figcaption>{caption} {a('Open figure at full size', figure_href(paper, figure))}.</figcaption></figure></section>
<section><h2>Key results</h2>{table(('Result', 'Value or statement', 'Conditions and source location'), rows)}
<p class="note">For the definitions and proof, {a('read the complete paper', pdf(paper))}.</p></section>
<section><h2>How it was checked</h2>{checked}</section>
<section><h2>Source and license</h2><p>{origin}</p></section></div>'''
    return page(f'research/{paper["slug"]}/', f'{display_title(title)} | Davis Rens', paper['summary'], body, citations, True)


def cards(papers, figures):
    return '<div class="grid">' + ''.join(f'''<article class="card"><div class="art">{image(p, figures[p['slug']], True)}</div>
<div class="card-text"><h3>{a(display_title(p['title']), link(p))}</h3><p>{e(p['summary'])}</p>
<p class="small"><time datetime="{p['date']}">{p['date']}</time> · {a('PDF', pdf(p))}</p></div></article>''' for p in papers) + '</div>'


def research(papers, figures):
    jumps = ' '.join(a(title, '#' + key) for key, (title, _, _, _) in THEMES.items())
    groups = ''.join(f'''<section class="theme-group" id="{key}"><h2>{e(title)}</h2><p class="intro">{e(takeaway)}</p>
{cards([p for p in papers if p['theme'] == key], figures)}</section>''' for key, (title, takeaway, _, _) in THEMES.items())
    body = f'''<header class="index-head"><p class="kicker">Public research archive</p><h1>Research papers</h1>
<p class="lede">Results, assumptions and ways to check the work, organized by what the papers ask.</p><nav class="links" aria-label="Research themes">{jumps}</nav></header>{groups}
<section><h2>Supplementary material</h2><p>{a('Certified gamma-model constants: archived replay', 'https://doi.org/10.5281/zenodo.24366341')}</p></section>'''
    return page('research/', 'Research papers | Davis Rens', 'Browse Davis Rens’s public research on pairing, lattice correlations and certified stability.', body)


def home(papers):
    picks = {p['slug']: p for p in papers}
    theme_cards = ''.join(f'''<article class="card"><div class="art">{diagram(nodes)}</div>
<div class="card-text"><h3>{a(title, '/research/#' + key)}</h3><p>{e(takeaway)}</p></div></article>''' for key, (title, takeaway, nodes, _) in THEMES.items())
    rows = []
    for _, _, _, featured in THEMES.values():
        p = picks[featured]
        name, value, scope = p['results'][0]
        rows.append((a(name, link(p)), value, scope))
    body = f'''<section class="hero"><div><p class="kicker">AI for materials science and physics</p><h1>Davis Rens</h1>
<p class="lede">I build AI tools for materials science. My research asks how electrons pair, what can rule pairing out, and how to check the answers.</p>
<p class="links">{a('Explore the research', '/research/')} {' '.join(a(n, u) for n, u in PROFILES)}</p></div>
<div class="hero-visual">{lattice_art()}</div></section>
<section><h2>What I work on</h2><div class="grid">{theme_cards}</div></section>
<section><h2>Results at a glance</h2><p class="intro">These are results about specified mathematical models and proof methods, not measurements or predictions for materials.</p>
{table(('Result', 'Value or statement', 'Conditions and source location'), rows)}</section>
<section class="reading"><h2>How I work</h2><p>I studied chemistry and physics at UC Berkeley, worked on nanomaterials at Berkeley Lab and on quantum computing at Rigetti, and co-founded SuperMatics in 2026.</p>
<p>AI agents draft proofs and write code under my direction, and separate agents review the work. Where a piece of an argument can be checked mechanically, I publish the checks, such as exact arithmetic, interval enclosures or Lean proofs of finite steps. Those checks do not replace the rest of the mathematical argument.</p></section>'''
    return page('', 'Davis Rens | AI and materials science', 'Davis Rens builds AI tools for materials science and publishes mathematical work on electronic pairing and certified stability.', body)


def build():
    catalog = load_json(ROOT / 'catalog.json') + load_json(ROOT / 'arxiv.json')
    originals = load_json(ROOT / 'figures.json')
    papers = []
    files = []
    if OUT.exists():
        if not (OUT / '.site-build').is_file():
            raise ValueError(f'refusing to replace unmanaged directory {OUT}')
        shutil.rmtree(OUT)
    write('.site-build', 'Generated by scripts/build.py\n')
    shutil.copytree(ROOT / 'assets', OUT / 'assets')
    for item in catalog:
        slug = item['slug']
        editorial = load_json(ROOT / 'entries' / (slug + '.json'))
        if editorial.keys() & item.keys():
            raise ValueError(f'{slug}: editorial entry cannot replace catalog facts')
        if sha256((ROOT / pdf(item).lstrip('/')).read_bytes()).hexdigest() != item['sha256']:
            raise ValueError(f'{slug}: PDF checksum mismatch')
        files.append(f'{item["sha256"]}  {slug}.pdf\n')
        papers.append({**item, **editorial})
    papers.sort(key=lambda p: (p['date'], p['slug']), reverse=True)
    figures = {p['slug']: get_figure(p, originals.get(p['slug'])) for p in papers}
    for paper in papers:
        write(link(paper).strip('/') + '/index.html', paper_page(paper, figures[paper['slug']]))
    write('assets/papers/sha256.txt', ''.join(files))
    write('index.html', home(papers))
    write('research/index.html', research(papers, figures))
    urls = ['/', '/research/', *(link(p) for p in papers)]
    write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{xml(ORIGIN + url)}</loc></url>\n' for url in urls) + '</urlset>\n')
    write('robots.txt', f'User-agent: *\nAllow: /\nSitemap: {ORIGIN}/sitemap.xml\n')
    write('.nojekyll', '')
    print(f'{len(urls)} HTML pages, {len(files)} pinned PDFs: {OUT}')


if __name__ == '__main__':
    build()
