import { Download, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { checkForUpdate, peekUpdate } from "../lib/update.js";

const EVERY = 10 * 60 * 1000;

/** A bar at the top of the app. It checks quietly when the app opens and when you come back to it, and speaks up only when a newer version is waiting. */
export function UpdateBar() {
  const [state, setState] = useState("hidden"); // hidden, ready, working
  const asked = useRef(0);
  const later = useRef(false);

  useEffect(() => {
    if (!import.meta.env.PROD) return;
    const look = async (force) => {
      if (later.current || state === "working") return;
      if (!force && Date.now() - asked.current < EVERY) return;
      asked.current = Date.now();
      if ((await peekUpdate()) === "newer") setState((s) => (s === "working" ? s : "ready"));
    };
    const onShow = () => document.visibilityState === "visible" && look(false);
    const onAsk = () => look(true);
    const first = setTimeout(() => look(true), 2500); // after the opening has played
    document.addEventListener("visibilitychange", onShow);
    addEventListener("melodyn:check-update", onAsk);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onShow);
      removeEventListener("melodyn:check-update", onAsk);
    };
  }, [state]);

  if (state === "hidden") return null;
  const update = async () => {
    setState("working");
    const result = await checkForUpdate();
    if (result !== "updating") setState(result === "latest" ? "hidden" : "ready");
  };
  return (
    <div className="update-bar" role="status">
      <Download size={20} aria-hidden />
      <span>{state === "working" ? "Updating Melodyn…" : "A new version of Melodyn is ready."}</span>
      {state === "ready" && (
        <>
          <button type="button" className="btn primary" onClick={update}>
            Update now
          </button>
          <button type="button" className="icon" onClick={() => { later.current = true; setState("hidden"); }} aria-label="Not now">
            <X size={18} aria-hidden />
          </button>
        </>
      )}
    </div>
  );
}
