"""Build the selected-work pages and share metadata for the portfolio."""
from html import escape
import json
from pathlib import Path

HOME_TITLE = 'Davis Rens | AI/ML Engineer & Physicist'
HOME_DESCRIPTION = ('Davis Rens builds physical AI: software that designs real hardware. '
                    'Play with physics, explore selected work, and browse the research archive.')
WORK_TITLE = 'Selected work | Davis Rens'
WORK_DESCRIPTION = ('Five case studies in physical AI, mathematical physics, open source, '
                    'quantum hardware, and materials ML.')
IMAGE = '/assets/portfolio-card.png'
IMAGE_ALT = 'Davis Rens, AI/ML engineer and physicist, beside a white contour field on black.'

# Newest work first, by exit, publication, merge, or role end date.
CASES = (
    ('verified-research-agents', 'Physical AI', 'SuperMatics: Designing hardware in software',
     'Co-founded SuperMatics, a physical AI platform that designs superconducting hardware in software first, '
     'from what a device is made of to how it is manufactured. Exited in November 2026.',
     (('Role', 'Co-Founder and Chief Scientific Officer'), ('Dates', 'February 2026 to November 2026'),
      ('Stack', 'Materials ML, Multi-agent pipelines, Lean 4'))),
    ('eliashberg-bound', 'Mathematical physics', 'A sharp ceiling on critical temperature',
     'I proved a sharp bound in isotropic Eliashberg theory and formalized the finite core in Lean 4.',
     (('Role', 'Sole author'), ('Dates', 'November 2026'),
      ('Stack', 'Eliashberg theory, Lean 4, Numerical certificates'))),
    ('orb-models', 'Open source', 'A numerical stability fix in orb-models',
     'I contributed a fix to Orbital Materials’ open-source force-field library, keeping training gradients finite for molecular cells without volume.',
     (('Role', 'Open-source contributor'), ('Dates', 'November 9, 2026'),
      ('Stack', 'Python, PyTorch, Force fields'))),
    ('rigetti-cryogenics', 'Quantum hardware', 'Wiring a quantum fridge',
     'I rebuilt dilution-refrigerator thermal models and checked them against live telemetry and experiments, room temperature to 10 mK.',
     (('Role', 'Senior Quantum Engineer'), ('Dates', 'May 2024 to May 2026'),
      ('Stack', 'Python, Telemetry, Cryogenics'))),
    ('berkeley-lab-ml', 'Applied machine learning', 'Finding unusual signals in nanotube data',
     'I moved spreadsheet-heavy device analysis into Rust and Python pipelines, then used PyTorch to flag measurements for review.',
     (('Role', 'Device modeling and ML'), ('Dates', 'March 2022 to August 2024'),
      ('Stack', 'Rust, Python, PyTorch, COMSOL'))),
)

CASE_OUTCOMES = {
    'verified-research-agents': 'Sped up materials research and hardware development by designing in software first.',
    'eliashberg-bound': 'Proved a model temperature ceiling and checked the finite core in Lean 4.',
    'orb-models': 'Fixed non-finite gradients in an upstream force-field library.',
    'rigetti-cryogenics': 'Used 10 mK heat budgets to guide cabling and build plans.',
    'berkeley-lab-ml': 'Replaced spreadsheet analysis with pipelines that flagged unusual device measurements.',
}

ASSETS = Path(__file__).resolve().parents[1] / 'assets'
CASE_DIAGRAMS = {
    'verified-research-agents': (
        'platform-loop', 'Materials, synthesis, and device design lead to manufacturing, with testing guiding the next iteration.',
        'The platform connected materials, device design and manufacturing in software.',
    ),
    'eliashberg-bound': (
        'verify-gate', 'A candidate result passes through independent checks before release.',
        'Verification workflow. The research figure below illustrates a step in the proof.',
    ),
    'orb-models': (
        'oss-graph', 'Selected repositories in a network of 65 merged pull requests across 40 repositories.',
        'The orb-models fix was one of 65 merged pull requests across 40 upstream projects.',
    ),
    'rigetti-cryogenics': (
        'fridge-stack', 'A wiring path steps through cooling stages from room temperature to 10 mK.',
        'Cooling-stage schematic, not a temperature trace.',
    ),
    'berkeley-lab-ml': (
        'nanotube-ml', 'Spectra and images feed feature extraction beside a COMSOL device model.',
        'Instruments and simulation inform device review.',
    ),
}

# These two v3 diagrams show different parts of the work from the v4 art.
CASE_FALLBACK_TEXT = {
    'verified-research-agents': ('A draft goes to an independent checker before human review.',
                                 'Independent verification was part of the platform’s research engine.'),
    'eliashberg-bound': ('Model onset values lie below a ceiling line.',
                         'Model ceiling schematic. The research figure below comes from the preprint.'),
    'orb-models': ('A numerical stability patch leads to a public pull request.',
                   'The public pull request carries the change and its validation.'),
}

CASE_MODULES = {
    'verified-research-agents': 'verify-flow',
    'eliashberg-bound': 'pairing-toy',
    'orb-models': 'oss-constellation',
    'rigetti-cryogenics': 'cooldown',
}

# Evidence and related reading before the next-case link. Rigetti has no public
# artifact, so the role on the home timeline is the closest evidence.
CASE_LINKS = {
    'rigetti-cryogenics': (('Rigetti experience', '/#experience'), ('Research archive', '/research/')),
    'verified-research-agents': (('Evidence: research archive', '/research/'),),
    'eliashberg-bound': (('Evidence: paper and verification', '/research/eliashberg-tc-bounds/'),
                         ('arXiv abstract', 'https://arxiv.org/abs/2611.20496')),
    'berkeley-lab-ml': (('Evidence: patent application', 'https://patents.google.com/patent/AU2025200552A1/en'),
                        ('Research archive', '/research/')),
    'orb-models': (('Evidence: pull request #181', 'https://github.com/orbital-materials/orb-models/pull/181'),
                   ('Research archive', '/research/')),
}


def metadata(origin, path, title, description, *, person=False):
    canonical = origin + path
    tags = [f'<title>{escape(title)}</title>',
            f'<meta name="description" content="{escape(description)}">',
            f'<link rel="canonical" href="{escape(canonical)}">']
    og = {'type': 'website' if path in ('/', '/work/') else 'article',
          'site_name': 'Davis Rens', 'url': canonical, 'title': title, 'description': description,
          'image': origin + IMAGE, 'image:type': 'image/png', 'image:width': '1200',
          'image:height': '630', 'image:alt': IMAGE_ALT}
    twitter = {'card': 'summary_large_image', 'title': title, 'description': description,
               'image': origin + IMAGE, 'image:alt': IMAGE_ALT}
    tags += [f'<meta property="og:{key}" content="{escape(value)}">' for key, value in og.items()]
    tags += [f'<meta name="twitter:{key}" content="{escape(value)}">' for key, value in twitter.items()]
    if person:
        structured = {
            '@context': 'https://schema.org', '@type': 'Person', '@id': origin + '/#davis-rens',
            'name': 'Davis Rens', 'url': canonical, 'jobTitle': ['AI/ML engineer', 'Physicist'],
            'alumniOf': {'@type': 'CollegeOrUniversity', 'name': 'University of California, Berkeley'},
            'sameAs': [
                'https://www.linkedin.com/in/davisrens/', 'https://github.com/davrens101',
                'https://scholar.google.com/citations?user=p93Lbs0AAAAJ',
                'https://orcid.org/0000-0001-5839-5197', 'https://x.com/davisarens',
            ],
        }
        tags.append(f'<script type="application/ld+json">{json.dumps(structured)}</script>')
    return '\n  '.join(tags)


def case_path(slug):
    return f'/work/{slug}/'


def work_page(origin, path, title, description, body, *, module=None):
    work_current = ' aria-current="page"' if path == '/work/' else ''
    module_assets = (f'  <link rel="stylesheet" href="/assets/v5/{module}.css">\n'
                     f'  <script src="/assets/v5/{module}.js" defer></script>\n') if module else ''
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0d0d0d">
  {metadata(origin, path, title, description)}
  <link rel="stylesheet" href="/assets/site.css">
  <link rel="stylesheet" href="/assets/career.css">
  <link rel="stylesheet" href="/assets/work.css">
  <script src="/assets/career.js" defer></script>
{module_assets}</head>
<body class="career-page work-page" id="top">
  <a class="skip" href="#main">Skip to content</a>
  <div id="reading-progress" aria-hidden="true"></div>
  <div id="career-cursor" aria-hidden="true"></div>
  <header class="site-head career-head">
    <div class="work-wrap">
      <a class="career-brand" href="/" aria-label="Davis Rens home"><span class="brand-mark" aria-hidden="true">DR</span> Davis Rens</a>
      <nav aria-label="Main">
        <a href="/#experience">Career</a>
        <a href="/work/"{work_current}>Work</a>
        <a href="/research/">Research</a>
        <a href="/#contact">Contact <span aria-hidden="true">↗</span></a>
      </nav>
    </div>
  </header>
  <main id="main" class="career-main work-shell work-wrap" tabindex="-1">
{body}
  </main>
  <footer class="career-footer inverse"><div class="work-wrap eyebrow"><a href="/">Davis Rens</a><a href="#top">Back to top <span aria-hidden="true">↑</span></a></div></footer>
</body>
</html>'''


def _case_diagram(slug):
    name, alt, caption = CASE_DIAGRAMS[slug]
    planned = f'v4/{name}.svg'
    if (ASSETS / planned).is_file():
        return f'/assets/{planned}', alt, caption
    alt, caption = CASE_FALLBACK_TEXT.get(slug, (alt, caption))
    return f'/assets/v3/work-{slug}.svg', alt, caption


def _work_card(number, case):
    slug, field, title, _, facts = case
    art, _, _ = _case_diagram(slug)
    dates = dict(facts)['Dates']
    years = ' to '.join(dict.fromkeys(part.rsplit(' ', 1)[-1] for part in dates.split(' to ')))
    loading = 'eager' if number <= 3 else 'lazy'
    return f'''        <a class="work-card" href="{case_path(slug)}" data-reveal>
          <span class="work-card-thumb"><img src="{art}" alt="" width="320" height="200" loading="{loading}" decoding="async"></span>
          <div class="work-card-meta"><span class="work-card-tag eyebrow">{escape(field)}</span><span class="work-year">{years}</span></div>
          <h2 class="work-card-title">{escape(title)} <span class="work-card-arrow" aria-hidden="true">↗</span></h2>
          <p class="work-card-summary">{escape(CASE_OUTCOMES[slug])}</p>
        </a>'''


def work_index(origin):
    cards = '\n'.join(_work_card(number, case) for number, case in enumerate(CASES, 1))
    body = f'''    <header class="work-header">
      <p class="eyebrow">Portfolio / {len(CASES):02d} case studies</p>
      <h1>Selected work.</h1>
      <p class="work-deck">What I built, how I checked it, and what changed.</p>
    </header>
    <div class="work-grid">
{cards}
    </div>
    <nav class="case-pager" aria-label="More work">
      <a class="case-pager-link" href="/research/"><span>Research archive <span aria-hidden="true">↗</span></span></a>
      <a class="case-pager-link" href="/#contact"><span>Get in touch <span aria-hidden="true">↗</span></span></a>
    </nav>'''
    return work_page(origin, '/work/', WORK_TITLE, WORK_DESCRIPTION, body)


def case_page(origin, number, case, sections):
    slug, field, title, deck, facts = case
    cells = []
    for label, value in facts:
        if label == 'Stack':
            chips = ''.join(f'<li>{escape(item.strip())}</li>' for item in value.split(','))
            cells.append(f'        <div><dt>{escape(label)}</dt><dd><ul class="case-chips">{chips}</ul></dd></div>')
        else:
            cells.append(f'        <div><dt>{escape(label)}</dt><dd>{escape(value)}</dd></div>')
    facts_html = '\n'.join(cells)
    module = CASE_MODULES.get(slug)
    case_hero = ''
    if not module:
        art, alt, caption = _case_diagram(slug)
        case_hero = f'''
        <figure class="case-hero">
          <div class="case-hero-frame">
            <img src="{art}" alt="{escape(alt)}" width="320" height="200" decoding="async">
          </div>
          <figcaption>{escape(caption)}</figcaption>
        </figure>'''
    evidence = '\n'.join(
        f'        <li><a href="{escape(href)}">{escape(label)} <span aria-hidden="true">↗</span></a></li>'
        for label, href in CASE_LINKS[slug])
    pagers = []
    for rel, label, index, arrow in (('prev', 'Previous case', number - 2, '←'),
                                     ('next', 'Next case', number, '→')):
        if 0 <= index < len(CASES):
            destination = CASES[index]
            pagers.append(f'<a class="case-pager-link" rel="{rel}" href="{case_path(destination[0])}">'
                          f'<span class="eyebrow">{label}</span>'
                          f'<span>{escape(destination[2])} <span aria-hidden="true">{arrow}</span></span></a>')
    if number == len(CASES):
        pagers.append('<a class="case-pager-link" href="/work/"><span>All case studies <span aria-hidden="true">↗</span></span></a>')
    pager_html = '\n      '.join(pagers)
    body = f'''    <article class="case-article">
      <div class="case-intro">
        <header class="work-header">
          <p class="eyebrow"><a href="/work/">All work</a> / {number:02d} / {escape(field)}</p>
          <h1>{escape(title)}</h1>
          <p class="work-deck">{escape(deck)}</p>
        </header>{case_hero}
      </div>
      <dl class="case-facts">
{facts_html}
      </dl>
{sections.strip()}
      <ul class="case-evidence" aria-label="Evidence and related work">
{evidence}
      </ul>
    </article>
    <nav class="case-pager" aria-label="Case studies">
      {pager_html}
    </nav>
    <div class="case-contact"><a href="/#contact">Get in touch <span aria-hidden="true">↗</span></a></div>'''
    return work_page(origin, case_path(slug), title + ' | Davis Rens', deck, body, module=module)
