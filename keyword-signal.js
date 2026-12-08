/* Signal processing for the local keyword detector. Input is mono 16 kHz PCM in 20 ms frames. */
(function (root) {
  'use strict';

  const FRAME_SIZE = 320;
  const FFT_SIZE = 512;
  const CHANNELS = 24;
  const COEFFICIENTS = 12;
  const MIN_FRAMES = 8;
  const MAX_FRAMES = 78;
  const LEAD_FRAMES = 4;
  const END_FRAMES = 10;

  const window = Float32Array.from({ length: FRAME_SIZE }, (_, i) =>
    0.5 - 0.5 * Math.cos(2 * Math.PI * i / (FRAME_SIZE - 1)));
  const twiddleReal = Float32Array.from({ length: FFT_SIZE / 2 }, (_, i) =>
    Math.cos(-2 * Math.PI * i / FFT_SIZE));
  const twiddleImag = Float32Array.from({ length: FFT_SIZE / 2 }, (_, i) =>
    Math.sin(-2 * Math.PI * i / FFT_SIZE));
  const reversed = Uint16Array.from({ length: FFT_SIZE }, (_, i) =>
    ((i & 1) << 8) | ((i & 2) << 6) | ((i & 4) << 4) | ((i & 8) << 2) |
    (i & 16) | ((i & 32) >> 2) | ((i & 64) >> 4) | ((i & 128) >> 6) | ((i & 256) >> 8));

  // Triangular filters equally spaced on the mel scale, retaining more detail at speech frequencies.
  const mel = (hz) => Math.log1p(hz / 700);
  const hz = (m) => 700 * Math.expm1(m);
  const edges = Array.from({ length: CHANNELS + 2 }, (_, i) =>
    hz(mel(120) + (mel(7200) - mel(120)) * i / (CHANNELS + 1)) * FFT_SIZE / 16000);
  const filters = Array.from({ length: CHANNELS }, (_, i) => {
    const [left, center, right] = edges.slice(i, i + 3);
    const start = Math.ceil(left);
    const gains = Float32Array.from({ length: Math.ceil(right) - start }, (_, offset) => {
      const bin = start + offset;
      return bin <= center ? (bin - left) / (center - left) : (right - bin) / (right - center);
    });
    return { start, gains };
  });
  const cosine = Array.from({ length: COEFFICIENTS }, (_, c) =>
    Float32Array.from({ length: CHANNELS }, (_, i) => Math.cos(Math.PI * (c + 1) * (i + 0.5) / CHANNELS)));

  function spectrum(frame, real, imag) {
    real.fill(0);
    imag.fill(0);
    for (let i = 0; i < FRAME_SIZE; i++) {
      const previous = i ? frame[i - 1] : frame[0];
      real[reversed[i]] = (frame[i] - 0.95 * previous) * window[i];
    }
    for (let width = 2; width <= FFT_SIZE; width *= 2) {
      const half = width / 2;
      for (let base = 0; base < FFT_SIZE; base += width) {
        for (let offset = 0; offset < half; offset++) {
          const even = base + offset;
          const odd = even + half;
          const phase = offset * FFT_SIZE / width;
          const a = real[odd] * twiddleReal[phase] - imag[odd] * twiddleImag[phase];
          const b = real[odd] * twiddleImag[phase] + imag[odd] * twiddleReal[phase];
          real[odd] = real[even] - a;
          imag[odd] = imag[even] - b;
          real[even] += a;
          imag[even] += b;
        }
      }
    }
    for (let i = 0; i <= FFT_SIZE / 2; i++) real[i] = real[i] ** 2 + imag[i] ** 2;
  }

  function extract(frames) {
    const real = new Float32Array(FFT_SIZE);
    const imag = new Float32Array(FFT_SIZE);
    const features = frames.map((frame) => {
      spectrum(frame, real, imag);
      const energies = filters.map(({ start, gains }) => {
        let energy = 0;
        for (let i = 0; i < gains.length; i++) energy += gains[i] * real[start + i];
        return energy;
      });
      // Relative floor keeps a quiet recording comparable to a loud one. Coefficient zero (gain) is omitted.
      const floor = Math.max(1e-10, Math.max(...energies) * 0.02);
      const logBands = energies.map((energy) => Math.log(Math.max(floor, energy)));
      return cosine.map((weights) => {
        let value = 0;
        for (let i = 0; i < CHANNELS; i++) value += weights[i] * logBands[i];
        return value / CHANNELS;
      });
    });
    // Partially normalize the average spectrum to reduce room/device differences without erasing vowel cues.
    const means = cosine.map((_, c) => features.reduce((sum, row) => sum + row[c], 0) / features.length);
    return features.map((row) => row.map((value, c) => Math.round((value - 0.4 * means[c]) * 1000) / 1000));
  }

  function segmenter(onSample) {
    let noise = 0.0015;
    let lead = [], speech = null, onset = 0, quiet = 0, voiced = 0, tooLong = false;
    function reset() {
      lead = [];
      speech = null;
      onset = quiet = voiced = 0;
      tooLong = false;
    }
    function push(frame) {
      let sum = 0;
      for (let i = 0; i < FRAME_SIZE; i++) sum += frame[i] ** 2;
      const rms = Math.sqrt(sum / FRAME_SIZE);
      if (!speech && !tooLong) {
        lead.push(frame);
        if (lead.length > LEAD_FRAMES) lead.shift();
        if (rms > Math.max(0.0007, noise * 2.2)) {
          if (++onset < 2) return;
          speech = lead;
          lead = [];
          voiced = onset;
        } else {
          onset = 0;
          noise += (rms - noise) * (rms < noise ? 0.14 : 0.05);
        }
        return;
      }
      if (rms > Math.max(0.0005, noise * 1.5)) {
        quiet = 0;
        voiced++;
      } else {
        quiet++;
      }
      if (speech) speech.push(frame);
      if (quiet >= END_FRAMES) {
        const sample = speech?.slice(0, -END_FRAMES + 2);
        const eligible = voiced >= 6 && sample?.length >= MIN_FRAMES;
        reset();
        if (eligible) onSample(extract(sample));
      } else if (speech?.length > MAX_FRAMES) {
        speech = null;
        tooLong = true;
      } else if (tooLong) {
        // A persistent increase (e.g. ventilation) should become the new background level.
        noise += (rms - noise) * 0.02;
      }
    }
    return { push, reset };
  }

  function validTemplate(template) {
    return Array.isArray(template) && template.length >= MIN_FRAMES && template.length <= MAX_FRAMES &&
      template.every((row) => Array.isArray(row) && row.length === COEFFICIENTS &&
        row.every((value) => Number.isFinite(value) && Math.abs(value) <= 16));
  }

  function difference(a, b) {
    let squared = 0;
    for (let c = 0; c < COEFFICIENTS; c++) squared += (a[c] - b[c]) ** 2;
    return Math.sqrt(squared / COEFFICIENTS);
  }

  // Banded dynamic time warping tolerates differences in speaking speed while preserving the order of sounds.
  function distance(a, b) {
    const durationRatio = Math.max(a.length, b.length) / Math.min(a.length, b.length);
    if (durationRatio > 1.75) return Infinity;
    let previous = new Float32Array(b.length + 1).fill(Infinity);
    let current = new Float32Array(b.length + 1);
    previous[0] = 0;
    const band = Math.max(4, Math.ceil(b.length * 0.24));
    for (let i = 1; i <= a.length; i++) {
      current.fill(Infinity);
      const center = Math.round(i * b.length / a.length);
      for (let j = Math.max(1, center - band); j <= Math.min(b.length, center + band); j++) {
        const cost = difference(a[i - 1], b[j - 1]);
        current[j] = Math.min(previous[j - 1] + 2 * cost, previous[j] + cost + 0.06,
          current[j - 1] + cost + 0.06);
      }
      [previous, current] = [current, previous];
    }
    return previous[b.length] / (a.length + b.length) + 0.07 * Math.log(durationRatio);
  }

  function matcher(models) {
    const closest = (template, examples) => Math.min(...examples.map((example) => distance(template, example)));
    const limit = (examples) => {
      // Allow the spread between repeated training calls, with headroom for normal variation during play.
      const neighbors = examples.map((example, i) => closest(example, examples.filter((_, j) => i !== j)));
      neighbors.sort((a, b) => a - b);
      return Math.min(0.20, Math.max(0.17, neighbors[Math.floor(neighbors.length / 2)] + 0.035));
    };
    const limits = { red: limit(models.red), blue: limit(models.blue) };
    return (template) => {
      const red = closest(template, models.red);
      const blue = closest(template, models.blue);
      const candidate = red < blue ? 'red' : 'blue';
      const best = Math.min(red, blue);
      const margin = Math.abs(red - blue);
      const team = best <= limits[candidate] && margin >= Math.max(0.03, best * 0.16) ? candidate : null;
      return { team, best, margin };
    };
  }

  const api = { segmenter, matcher, validTemplate };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.KeywordSignal = api;
})(typeof self !== 'undefined' ? self : this);
