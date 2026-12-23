// Live frequency data for the moving bars. Web Audio is attached to the one <audio> element, once, and only when asked.
let context;
let analyser;
let bins;

export function attach(audio) {
  if (analyser) return analyser;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  try {
    context = new Context();
    const source = context.createMediaElementSource(audio);
    analyser = context.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;
    source.connect(analyser);
    analyser.connect(context.destination);
    bins = new Uint8Array(analyser.frequencyBinCount);
    // A phone can suspend the context when the screen goes off. Keep the music going.
    context.onstatechange = () => context.state === "suspended" && !audio.paused && context.resume().catch(() => {});
    return analyser;
  } catch {
    analyser = null;
    return null;
  }
}

export const wake = () => context?.state === "suspended" && context.resume().catch(() => {});

/** The current spectrum (0 to 255 per bin), or null when nothing is attached. */
export function spectrum() {
  if (!analyser) return null;
  analyser.getByteFrequencyData(bins);
  return bins;
}
