import { useEffect, useState } from "react";

/** Screens live in the address after a #, so the phone's back button works and a screen can be reopened. */
const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, "")).split("/").filter(Boolean);

export function useRoute() {
  const [parts, setParts] = useState(read);
  useEffect(() => {
    const on = () => setParts(read());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return parts;
}

export const go = (...parts) => {
  const next = `#/${parts.map(encodeURIComponent).join("/")}`;
  if (location.hash !== next) location.hash = next;
};

/** One step back, or home when this screen was opened straight from a link. */
export const back = () => (history.length > 1 && history.state?.idx !== 0 ? history.back() : go());
