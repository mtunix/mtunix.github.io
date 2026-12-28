# mtunix.github.io

My homepage: <https://mtunix.github.io/>. Plain HTML, CSS and JavaScript, no build step.

## Adding a project

Copy an `<li class="project">` in `index.html` and change its `id`, link and texts. Put the picture in `img/` in two
sizes, for large and small screens:

```bash
magick picture.png -resize 2000x -quality 60 img/name.avif
magick picture.png -resize 1200x -quality 60 img/name-small.avif
```

There are three ways to show a project:

- `<figure class="whole">` shows an object whole on the dark background. A transparent picture works best.
- `<figure>` fills the screen with the picture.
- `<pre>` shows text instead of a picture.

## Files

| File | What it does |
|---|---|
| `index.html` | all content, readable without JavaScript |
| `style.css` | both layouts: a scrolling page, and one project at a time on wide screens |
| `js/main.js` | selecting projects by link, keyboard and scrolling |
| `js/picture.js` | lets a picture develop from pixels into the real thing |
| `js/dither.js` | turns an image into dots of one colour |
| `js/count.js` | counts clicks on links |

## Visitor numbers

[GoatCounter](https://www.goatcounter.com) counts visits and clicks on links, without cookies. The numbers are at
<https://mtunix.goatcounter.com>. Visits to `localhost` are not counted. To leave out your own visits, open
<https://mtunix.github.io/#toggle-goatcounter> once in each browser.

## Running it

Run `python3 -m http.server` and open <http://localhost:8000>. Opening `index.html` directly does not work, because
browsers do not load JavaScript modules from files.

## Fonts

The fonts are Departure Mono and Commit Mono, both under the SIL Open Font License (see `fonts/`).
