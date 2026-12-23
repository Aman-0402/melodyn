// The opening sound, made from sine and triangle waves in the browser: no audio file to download.
// A soft thump as the record lands, four rising notes as the M draws, then a G major chord that rings out.

/** The notes, in seconds from the start. `to` makes the pitch fall (the thump). */
export function openingNotes() {
  const notes = [{ t: 0.12, f: 84, to: 40, d: 0.8, g: 0.9, type: "sine" }];
  [392, 494, 587, 784].forEach((f, i) => notes.push({ t: 0.55 + i * 0.2, f, d: 1.1, g: 0.42, type: "triangle" }));
  [196, 392, 494, 587, 784].forEach((f) => notes.push({ t: 1.4, f, d: 1.7, g: 0.3, type: "sine" }));
  notes.push({ t: 1.45, f: 1175, d: 1.4, g: 0.12, type: "sine" });
  return notes;
}

/** Schedules the opening on a running AudioContext. Returns how many seconds it lasts. */
export function playOpening(ctx, volume = 0.5) {
  const now = ctx.currentTime + 0.03;
  const master = ctx.createGain();
  master.gain.value = volume;
  // A short echo gives the notes some room.
  const echo = ctx.createDelay(0.5);
  echo.delayTime.value = 0.2;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.28;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2400;
  master.connect(ctx.destination);
  master.connect(echo);
  echo.connect(tone);
  tone.connect(feedback);
  feedback.connect(echo);
  tone.connect(ctx.destination);
  let end = 0;
  for (const n of openingNotes()) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t0 = now + n.t;
    osc.type = n.type;
    osc.frequency.setValueAtTime(n.f, t0);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, t0 + n.d * 0.6);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.linearRampToValueAtTime(n.g, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + n.d);
    osc.connect(amp);
    amp.connect(master);
    osc.start(t0);
    osc.stop(t0 + n.d + 0.05);
    end = Math.max(end, n.t + n.d);
  }
  return end + 1; // the echo tail
}
