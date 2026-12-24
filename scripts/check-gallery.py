"""Check the gallery against the site tree, using only the Python standard library."""

from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1] / "public"
HOME = ROOT / "index.html"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        self.cards = Counter()
        self.errors = []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        for key in ("href", "src", "poster"):
            value = attrs.get(key)
            if not value:
                continue
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path:
                continue
            target = (self.path.parent / unquote(url.path)).resolve()
            if target.is_dir():
                target /= "index.html"
            if ROOT not in target.parents or not target.is_file():
                self.errors.append(f"{self.path.relative_to(ROOT)} links to missing file {value}")
            if self.path == HOME and tag == "a" and "toy" in attrs.get("class", "").split():
                self.cards[target] += 1


def main():
    projects = sorted(ROOT.glob("*/index.html"))
    errors = []
    for path in [HOME, *projects]:
        page = Page(path)
        page.feed(path.read_text(encoding="utf-8"))
        page.close()
        errors.extend(page.errors)
        if path == HOME:
            for project in sorted(set(projects) | set(page.cards)):
                count = page.cards[project]
                if count != 1 or project not in projects:
                    errors.append(f"{project.parent.name} has {count} cards. Expected one per project.")
    if errors:
        raise SystemExit("\n".join(errors))
    print(f"All {len(projects)} projects are listed once. Local HTML links and assets resolve.")


if __name__ == "__main__":
    main()
