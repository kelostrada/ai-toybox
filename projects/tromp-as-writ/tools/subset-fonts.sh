#!/bin/sh
# Makes src/fonts/ from the original font files: Latin and Latin Extended-A only, as WOFF2.
# Needs pyftsubset (pip install fonttools brotli) and a folder with these four files from
# https://github.com/google/fonts/tree/main/ofl (jacquard24, jacquard12 and imfellenglish).
# Usage: tools/subset-fonts.sh <folder with the originals> [output folder]
set -eu
from=$1; to=${2:-$(dirname "$0")/../src/fonts}; mkdir -p "$to"
letters='U+0020-007E,U+00A0-017F,U+0218-021B,U+1E9E,U+2013,U+2014,U+2018-201E,U+2022,U+2026,U+2032,U+2033'
cut() { pyftsubset "$from/$1" --unicodes="$letters" --layout-features=kern,liga,onum,lnum --flavor=woff2 --output-file="$to/$2.woff2"; }
cut Jacquard24-Regular.ttf j24
cut Jacquard12-Regular.ttf j12
cut IMFeENrm28P.ttf fell
cut IMFeENit28P.ttf felli
