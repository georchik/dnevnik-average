#!/usr/bin/env python3
import argparse
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parent
BROWSERS = ('chromium', 'firefox')


def build(browser: str) -> Path:
    manifest_path = ROOT / 'manifests' / f'{browser}.json'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    out_dir = ROOT / 'dist'
    out_dir.mkdir(exist_ok=True)
    archive = out_dir / f'dnevnik-average-{browser}-{manifest["version"]}.zip'
    source = ROOT / 'src'
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED) as package:
        package.write(manifest_path, 'manifest.json')
        for path in sorted(source.rglob('*')):
            if path.is_file() and path.name != 'icon.svg':
                package.write(path, path.relative_to(source).as_posix())
    return archive


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Build Firefox and Chromium extensions.')
    parser.add_argument('browser', choices=(*BROWSERS, 'all'), nargs='?', default='all')
    args = parser.parse_args()
    for browser in BROWSERS if args.browser == 'all' else (args.browser,):
        print(build(browser).relative_to(ROOT))
