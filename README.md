# Pera പെര, a Kontent home

A home made from 2 upcycled 40 ft shipping containers, in 3D, on one page: https://kontent.cc

Pera is home, in spoken Malayalam. The home starts from **The Dogtrot** by Brandon Hoult, one of the designs in [bhoult/container](https://github.com/bhoult/container), and changes from there.

| File | What it is |
|---|---|
| `data/kontent-home.json` | The home as it stands now |
| `data/dogtrot.json` | The original design, unchanged |
| `data/logo.json` | The Kontent logo painted on the wall |
| `house.js` | Draws a design file in 3D |
| `index.html` | The page |
| `credits.html` | Credits and licence |

It is a plain static site. To try it on a computer, run `python3 -m http.server` in this folder and open http://localhost:8000.

This is an idea, not a building plan. A structural engineer has to check the design before any steel is cut.

## Licence

The design files, the drawing code and the page are under GPL-3.0, see `LICENSE`. Design copyright Brandon Hoult. Changed since 30 December 2026 by [folktaler](https://folktaler.com); each change is listed in `CHANGES.md`.

`lib/` holds three.js (MIT) and the Archivo and Manjari typefaces (SIL Open Font License), each with its own licence beside it.

The Kontent name and logo (`icon.svg`, `data/logo.json` and the logo on the page) are not part of the open licence.
