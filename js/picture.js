import { dither } from './dither.js';

const PIXELS_SHOWN_MS = 1100;
const DEVELOP_MS = 900;

// Blocks of the pixel layer vanish in the order of this 8 x 8 Bayer matrix, which spreads them evenly.
const VANISHING_ORDER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];
const BLOCK_SIZE = 4; // in dots

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * A <figure> whose image starts as single-colour pixels and develops into the real picture.
 * The pixels are a canvas on top of the image. Developing removes them block by block.
 */
export class Picture {
  #figure;
  #image;
  #canvas = document.createElement('canvas');
  #context = this.#canvas.getContext('2d', { willReadFrequently: true });
  #loaded;
  #pixels = null; // the dithered ImageData, once the image has loaded
  #progress = 0; // 0 shows the pixels, 1 the real picture
  #target = 0; // the progress it is moving towards
  #timer;
  #frame;
  #run = 0; // changes whenever a pending or running animation becomes outdated

  constructor(figure) {
    this.#figure = figure;
    this.#image = figure.querySelector('img');
    this.#loaded = whenLoaded(this.#image);
    this.#canvas.setAttribute('aria-hidden', 'true');
    figure.append(this.#canvas);

    if (reducedMotion.matches) this.showReal();
    this.#loaded.then(() => this.#paint());
    new ResizeObserver(() => this.#paint()).observe(figure);
    figure.addEventListener('click', () => this.#toggle());
  }

  /** Shows the pixels for a moment, then develops the picture. Waits for the image to load. */
  async play() {
    this.#paint(); // hidden pictures are not kept up to date
    if (reducedMotion.matches) return this.showReal();

    this.#jumpTo(0);
    const run = this.#run;
    await this.#loaded;
    if (run !== this.#run) return;
    this.#timer = setTimeout(() => this.#animateTo(1), PIXELS_SHOWN_MS);
  }

  /** Shows the real picture at once. */
  showReal() {
    this.#jumpTo(1);
  }

  #toggle() {
    const target = this.#target === 1 ? 0 : 1;
    if (reducedMotion.matches) this.#jumpTo(target);
    else this.#animateTo(target);
  }

  #jumpTo(progress) {
    this.#cancel();
    this.#target = progress;
    this.#setProgress(progress);
  }

  #animateTo(target) {
    this.#cancel();
    this.#target = target;
    const from = this.#progress;
    const start = performance.now();

    const step = now => {
      const share = Math.min(Math.max(now - start, 0) / DEVELOP_MS, 1);
      this.#setProgress(from + (target - from) * share);
      if (share < 1) this.#frame = requestAnimationFrame(step);
    };
    this.#frame = requestAnimationFrame(step);
  }

  #cancel() {
    this.#run++;
    clearTimeout(this.#timer);
    cancelAnimationFrame(this.#frame);
  }

  #setProgress(progress) {
    this.#progress = progress;
    if (this.#pixels) this.#removeBlocks();
  }

  #removeBlocks() {
    const { data, width, height } = this.#pixels;
    const vanished = this.#progress * 64;
    for (let y = 0; y < height; y++) {
      const order = VANISHING_ORDER[Math.floor(y / BLOCK_SIZE) % 8];
      for (let x = 0; x < width; x++) {
        const isVanished = order[Math.floor(x / BLOCK_SIZE) % 8] < vanished;
        data[(y * width + x) * 4 + 3] = isVanished ? 0 : 255;
      }
    }
    this.#context.putImageData(this.#pixels, 0, 0);
  }

  // Draws the pixels at the size the figure has right now, so that every dot stays a crisp square.
  // Dithering takes a moment, so it is done for visible pictures only.
  #paint() {
    const isVisible = this.#figure.checkVisibility({ visibilityProperty: true });
    if (!isVisible || !this.#image.naturalWidth) return;

    const { clientWidth, clientHeight } = this.#figure;
    const style = getComputedStyle(this.#figure);
    const dotSize = Number(style.getPropertyValue('--dot-size'));
    const width = Math.round(clientWidth / dotSize);
    const height = Math.round(clientHeight / dotSize);

    this.#canvas.width = width;
    this.#canvas.height = height;
    this.#drawImage(dotSize);
    this.#pixels = this.#context.getImageData(0, 0, width, height);
    dither(this.#pixels, {
      ink: parseHexColour(style.getPropertyValue('--accent')),
      paper: parseHexColour(style.getPropertyValue('--background')),
      fade: Number(style.getPropertyValue('--fade')),
    });
    this.#removeBlocks();
    this.#figure.classList.add('ready');
  }

  // Places the image on the canvas exactly where CSS places the <img> underneath.
  #drawImage(dotSize) {
    const { objectFit, paddingLeft } = getComputedStyle(this.#image);
    const { naturalWidth, naturalHeight } = this.#image;
    const { width, height } = this.#canvas;
    const padding = parseFloat(paddingLeft) / dotSize;

    const scaleX = (width - 2 * padding) / naturalWidth;
    const scaleY = (height - 2 * padding) / naturalHeight;
    const scale = objectFit === 'contain' ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
    const drawnWidth = naturalWidth * scale;
    const drawnHeight = naturalHeight * scale;

    this.#context.imageSmoothingQuality = 'high';
    this.#context.drawImage(
      this.#image,
      (width - drawnWidth) / 2,
      (height - drawnHeight) / 2,
      drawnWidth,
      drawnHeight,
    );
  }
}

function whenLoaded(image) {
  if (image.complete && image.naturalWidth) return Promise.resolve();
  return new Promise(resolve => image.addEventListener('load', resolve, { once: true }));
}

function parseHexColour(value) {
  return value.trim().match(/[0-9a-f]{2}/gi).map(channel => parseInt(channel, 16));
}
