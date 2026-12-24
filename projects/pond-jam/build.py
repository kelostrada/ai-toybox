"""Bundle the same source into the downloadable and gallery editions of Pond Jam."""

import argparse
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = HERE / "src"
ONLINE = HERE.parents[1] / "public" / "pond-jam" / "index.html"
OFFLINE = HERE / "build" / "Pond-Jam.html"
WEB_ONLY = re.compile(r"^<!--web-->\n(.*?)^<!--/web-->\n", re.MULTILINE | re.DOTALL)


def bundle(web):
    html = (SRC / "base.html").read_text(encoding="utf-8")
    html = WEB_ONLY.sub(r"\1" if web else "", html)
    for name in ("style.css", "art.js", "frogs.js", "sound.js", "songs.js", "controls.js", "app.js"):
        marker = "<!--styles-->" if name == "style.css" else f"<!--{Path(name).stem}-->"
        if html.count(marker) != 1:
            raise ValueError(f"Expected a single {marker} in base.html")
        html = html.replace(marker, (SRC / name).read_text(encoding="utf-8"))
    return html.encode("utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check the published bundle without writing files")
    args = parser.parse_args()
    online = bundle(web=True)
    if args.check:
        if not ONLINE.is_file() or ONLINE.read_bytes() != online:
            raise SystemExit("The gallery edition is stale. Run build.py and commit the updated HTML.")
        print("Pond Jam matches the published bundle.")
        return
    OFFLINE.parent.mkdir(parents=True, exist_ok=True)
    ONLINE.parent.mkdir(parents=True, exist_ok=True)
    OFFLINE.write_bytes(bundle(web=False))
    ONLINE.write_bytes(online)
    print(f"Wrote {OFFLINE} and {ONLINE}")


if __name__ == "__main__":
    main()
