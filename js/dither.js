// Turns an image into dots of a single colour, using Atkinson's error diffusion.

const CLIPPED_SHARE = 0.02; // darkest and brightest share of the tones that may clip
const SAMPLE_STEP = 16; // judging every 16th tone is enough to find the contrast
const TARGET_MEAN = 0.38; // average brightness that leaves room for both dots and gaps
const TRANSPARENT = -1;

/**
 * Replaces the pixels of an ImageData in place.
 * @param {ImageData} image
 * @param {object} options
 * @param {number[]} options.ink   RGB colour of the dots
 * @param {number[]} options.paper RGB colour between the dots and of transparent areas
 * @param {number} options.fade    share of the width over which the dots fade in from the left
 */
export function dither(image, { ink, paper, fade }) {
  const tones = readTones(image);
  balance(tones);
  if (fade > 0) fadeIn(tones, image.width, fade);
  diffuse(tones, image, ink, paper);
}

function readTones({ data }) {
  const tones = new Float32Array(data.length / 4);
  for (let i = 0; i < tones.length; i++) {
    const red = data[i * 4];
    const green = data[i * 4 + 1];
    const blue = data[i * 4 + 2];
    const alpha = data[i * 4 + 3];
    tones[i] = alpha < 128 ? TRANSPARENT : (0.3 * red + 0.59 * green + 0.11 * blue) / 255;
  }
  return tones;
}

// Stretches the contrast to the full range and moves the average brightness towards TARGET_MEAN.
function balance(tones) {
  const sample = tones.filter((tone, i) => i % SAMPLE_STEP === 0 && tone !== TRANSPARENT).sort();
  if (sample.length === 0) return tones.fill(0);

  const darkest = sample[Math.floor(sample.length * CLIPPED_SHARE)];
  const brightest = sample[Math.floor((sample.length - 1) * (1 - CLIPPED_SHARE))];
  const range = Math.max(brightest - darkest, 1 / 255);
  const stretch = tone => clamp((tone - darkest) / range, 0, 1);

  const mean = sample.reduce((sum, tone) => sum + stretch(tone), 0) / sample.length;
  const gamma = clamp(Math.log(TARGET_MEAN) / Math.log(clamp(mean, 0.05, 0.95)), 0.6, 1.5);

  for (let i = 0; i < tones.length; i++) {
    tones[i] = tones[i] === TRANSPARENT ? 0 : stretch(tones[i]) ** gamma;
  }
}

function fadeIn(tones, width, fade) {
  for (let i = 0; i < tones.length; i++) {
    const x = (i % width) / width;
    tones[i] *= Math.min(x / fade, 1) ** 1.6;
  }
}

// Rounds every tone to dot or gap and passes the rounding error on to pixels that are still to come.
// At the left and right edge some of it lands in a neighbouring row, which is too little to be seen.
function diffuse(tones, { data, width }, ink, paper) {
  for (let i = 0; i < tones.length; i++) {
    const isDot = tones[i] > 0.5;
    const share = (tones[i] - (isDot ? 1 : 0)) / 8;

    tones[i + 1] += share;
    tones[i + 2] += share;
    tones[i + width - 1] += share;
    tones[i + width] += share;
    tones[i + width + 1] += share;
    tones[i + 2 * width] += share;

    const [red, green, blue] = isDot ? ink : paper;
    data[i * 4] = red;
    data[i * 4 + 1] = green;
    data[i * 4 + 2] = blue;
    data[i * 4 + 3] = 255;
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
