// Four short songs made right here, in the browser, for anyone who wants to try the app before adding their own.
// They are original, so they are free to use, and no audio file is stored anywhere in the repository.
import { drawCover } from "./cover.js";
import { saveSong } from "./store.js";
import { encodeWav } from "./wav.js";

const RATE = 22050;
const LENGTH = 32;

const PIECES = [
  { title: "Morning Raga", artist: "Dawn Raga", album: "Sunrise", root: 293.66, scale: [0, 2, 4, 7, 9], bpm: 84, chords: [[0, 7, 12], [-3, 4, 9], [-5, 2, 7], [-3, 4, 9]], wave: "triangle", kick: false },
  { title: "Slow Orbit", artist: "Dawn Raga", album: "Sunrise", root: 329.63, scale: [0, 2, 4, 7, 9], bpm: 68, chords: [[0, 7, 11], [-5, 2, 7], [-8, 0, 4], [-3, 4, 9]], wave: "sine", kick: false },
  { title: "Night Drive", artist: "Neon Tide", album: "City Lights", root: 220, scale: [0, 3, 5, 7, 10], bpm: 108, chords: [[0, 7, 12], [-4, 3, 8], [-2, 5, 10], [-7, 0, 5]], wave: "sawtooth", kick: true },
  { title: "Neon Rain", artist: "Neon Tide", album: "City Lights", root: 246.94, scale: [0, 3, 5, 7, 10], bpm: 96, chords: [[0, 7, 10], [-2, 5, 10], [-4, 3, 8], [-5, 2, 7]], wave: "square", kick: true },
];

const hz = (root, semis) => root * 2 ** (semis / 12);

async function render(piece) {
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Offline) throw new Error("This browser cannot make sample songs.");
  const ctx = new Offline(1, RATE * LENGTH, RATE);
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, 0);
  master.gain.linearRampToValueAtTime(0.9, 1.5);
  master.gain.setValueAtTime(0.9, LENGTH - 3);
  master.gain.linearRampToValueAtTime(0, LENGTH);
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);

  // An echo that makes the notes ring.
  const echo = ctx.createDelay(1);
  echo.delayTime.value = (60 / piece.bpm) * 0.75;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.38;
  echo.connect(feedback).connect(echo);
  echo.connect(master);

  const beat = 60 / piece.bpm;
  const bar = beat * 4;
  const bars = Math.floor(LENGTH / bar);

  for (let b = 0; b < bars; b++) {
    const chord = piece.chords[b % piece.chords.length];
    const t = b * bar;
    // A soft pad: the chord, two slightly detuned voices per note, through a low-pass.
    const pad = ctx.createBiquadFilter();
    pad.type = "lowpass";
    pad.frequency.value = 900;
    const padGain = ctx.createGain();
    padGain.gain.setValueAtTime(0, t);
    padGain.gain.linearRampToValueAtTime(0.11, t + 0.5);
    padGain.gain.linearRampToValueAtTime(0, t + bar + 0.2);
    pad.connect(padGain).connect(master);
    for (const semis of chord)
      for (const detune of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = hz(piece.root / 2, semis);
        o.detune.value = detune;
        o.connect(pad);
        o.start(t);
        o.stop(t + bar + 0.3);
      }
    // The tune: eighth notes walking up and down the scale.
    for (let n = 0; n < 8; n++) {
      const at = t + (n * beat) / 2;
      const step = piece.scale[(n * 3 + b * 2) % piece.scale.length] + (n % 4 === 3 ? 12 : 0);
      const o = ctx.createOscillator();
      o.type = piece.wave;
      o.frequency.value = hz(piece.root, step);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.2, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, at + beat * 0.9);
      o.connect(g);
      g.connect(master);
      g.connect(echo);
      o.start(at);
      o.stop(at + beat);
    }
    // A kick on every beat, for the two songs that are meant to move.
    if (piece.kick)
      for (let k = 0; k < 4; k++) {
        const at = t + k * beat;
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(150, at);
        o.frequency.exponentialRampToValueAtTime(40, at + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.7, at);
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
        o.connect(g).connect(master);
        o.start(at);
        o.stop(at + 0.32);
      }
  }
  const buffer = await ctx.startRendering();
  return new Blob([encodeWav(buffer.getChannelData(0), RATE)], { type: "audio/wav" });
}

/** Makes and keeps the four songs. Returns their entries. */
export async function addSamples(onProgress = () => {}) {
  const kept = [];
  for (let i = 0; i < PIECES.length; i++) {
    const p = PIECES[i];
    onProgress(i, PIECES.length, p.title);
    const audio = await render(p);
    const cover = await drawCover(`${p.artist} ${p.album}`);
    const meta = {
      id: `${p.artist}-${p.title}`.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      title: p.title,
      artist: p.artist,
      album: p.album,
      file: `${p.artist} - ${p.title}.wav`,
      duration: LENGTH,
      size: audio.size,
      addedAt: Date.now() + i,
      cover: "stored",
      sample: true,
    };
    await saveSong(meta, audio, cover);
    kept.push(meta);
  }
  onProgress(PIECES.length, PIECES.length, "");
  return kept;
}
