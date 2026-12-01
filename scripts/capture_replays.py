"""Copy the original public replay files and their licenses from pinned Git commits."""
from argparse import ArgumentParser
import json
from pathlib import Path
from subprocess import check_output

ROOT = Path(__file__).resolve().parents[1]


def from_git(repo, revision, name):
    return check_output(['git', '-C', str(repo), 'show', f'{revision}:{name}'])


def capture(checkouts):
    papers = json.loads((ROOT / 'catalog.json').read_bytes()) + json.loads((ROOT / 'arxiv.json').read_bytes())
    originals = json.loads((ROOT / 'figures.json').read_bytes())
    for paper in papers:
        slug = paper['slug']
        if slug in originals:
            continue
        path = ROOT / 'entries' / f'{slug}.json'
        visual = json.loads(path.read_bytes())['visual']
        if visual['kind'] != 'chart':
            continue
        repo = checkouts / paper['repo'].rsplit('/', 1)[-1]
        revision = paper['commit']
        replay = from_git(repo, revision, visual['source'])
        license_text = from_git(repo, revision, 'LICENSE')
        folder = ROOT / 'replay-data' / slug
        folder.mkdir(parents=True, exist_ok=True)
        (folder / 'output.txt').write_bytes(replay)
        (folder / 'LICENSE').write_bytes(license_text)


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('checkouts', type=Path, help='Folder of shallow checkouts of the public repositories')
    capture(parser.parse_args().checkouts)
