"""Capture four local pages at desktop and mobile sizes with an isolated headless Chromium."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread

ROUTES = {
    'home': '/',
    'research': '/research/',
    'holstein': '/research/holstein-strong-coupling-pair-ceiling/',
    'vortices': '/research/gl-vortex-morse-indices/',
}


def take(browser, site, target):
    target.mkdir(parents=True, exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(site))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            for mode, size in [('desktop', '1440,1050'), ('mobile', '390,844')]:
                for label, path in ROUTES.items():
                    shot = target / f'{label}-{mode}.png'
                    with TemporaryDirectory(prefix='research-chrome-') as profile:
                        subprocess.run([browser, '--headless', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
                                        f'--window-size={size}', '--force-device-scale-factor=1', '--virtual-time-budget=1500',
                                        f'--user-data-dir={profile}', f'--screenshot={shot}',
                                        f'http://127.0.0.1:{server.server_port}{path}'], check=True,
                                       stdout=subprocess.PIPE, timeout=35)
                    if not shot.read_bytes().startswith(b'\x89PNG\r\n\x1a\n'):
                        raise ValueError(f'{shot}: expected PNG')
                    print(shot)
        finally:
            server.shutdown()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('browser')
    parser.add_argument('site', type=Path)
    parser.add_argument('target', type=Path)
    args = parser.parse_args()
    take(args.browser, args.site.resolve(), args.target.resolve())
