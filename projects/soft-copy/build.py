#!/usr/bin/env python3
"""Puts src/ together into one readable page. Nothing is minified and nothing needs installing.

  python3 build.py                 writes public/soft-copy/index.html, the page that is served
  python3 build.py --claude FILE   writes the same page as a single file for a claude.ai artifact,
                                   which brings its own icon and gets the typeface from Google
"""
import pathlib
import sys

here = pathlib.Path(__file__).resolve().parent
src = here / 'src'
site = here.parents[1] / 'public' / 'soft-copy'

HOME = 'https://api.kelostrada.pl/ai/soft-copy/'
SAYS = 'A loom you type on. Each letter is one throw of the shuttle, so whatever you write becomes patterned cloth.'
RANGES = {  # the same split Google Fonts makes, so a browser fetches only the letters it needs
    'vietnamese': 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB',
    'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF',
    'latin': 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
}
HEAD = f'''<meta name="description" content="{SAYS}">
<link rel="canonical" href="{HOME}">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:url" content="{HOME}">
<meta property="og:title" content="Soft Copy">
<meta property="og:description" content="{SAYS}">
<meta property="og:image" content="{HOME}cover.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A small loom on lilac paper. The words typed under it, this sentence is a blanket, are woven into its cloth.">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="fonts/aleo-latin.woff2" as="font" type="font/woff2" crossorigin>
'''


def read(path):
    return path.read_text(encoding='utf-8').rstrip()


def join():
    """The page as src/page.html has it, with the style and all the scripts put in."""
    page = (src / 'page.html').read_text(encoding='utf-8')
    scripts = '\n'.join(read(p) + '\n' for p in sorted(src.glob('[0-9]*.js')))
    return page.replace('/*STYLE*/', read(src / 'page.css')).replace('/*SCRIPT*/', scripts)


def for_site(page):
    """Swap what only claude.ai needs for what a page on the open web needs."""
    faces = ''.join(f"@font-face{{font-family:Aleo;font-weight:400 800;font-display:swap;src:url(fonts/aleo-{name}.woff2) format('woff2');unicode-range:{chars}}}\n" for name, chars in RANGES.items())
    out = []
    for line in page.splitlines(keepends=True):
        if line.startswith('<meta name="claude:search"') or 'fonts.googleapis.com' in line:
            continue
        out.append(HEAD + line + faces if line.startswith('<style>') else line)
    return ''.join(out)


def write(path, page):
    path.write_text(page, encoding='utf-8', newline='\n')
    print(path, len(page.encode()) // 1024, 'KB')


if sys.argv[1:2] == ['--claude'] and len(sys.argv) == 3:
    write(pathlib.Path(sys.argv[2]), join())
elif len(sys.argv) == 1:
    write(site / 'index.html', for_site(join()))
else:
    sys.exit(__doc__)
