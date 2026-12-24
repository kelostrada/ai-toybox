# Quiet hours

[Open the house](https://api.kelostrada.pl/ai/quiet-hours/) and throw snowballs at the windows to wake the residents.

The published files are editable directly in [public/quiet-hours](../../public/quiet-hours/). Serve the repository's `public/` directory as described in the [root README](../../README.md), then visit [localhost:8000/quiet-hours/](http://localhost:8000/quiet-hours/). No build step is needed.

- [index.html](../../public/quiet-hours/index.html) contains the markup and styles. It loads the scripts in order and requests two typefaces from Google Fonts.
- The [JavaScript files](../../public/quiet-hours/js/) share `window.QH`. Start in [main.js](../../public/quiet-hours/js/main.js) for input, timing and captions. The cast, rooms, puppets and street scene have their own files.
- [card.jpg](../../public/quiet-hours/card.jpg) is the sharing image.
