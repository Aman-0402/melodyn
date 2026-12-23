import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const UI = createContext(null);
export const useUI = () => useContext(UI);

/** Which panels are open: the big player, a song's menu, the playlist picker, the timer. */
export function UIProvider({ children }) {
  const [full, setFull] = useState(false);
  const [menuSong, setMenuSong] = useState(null);
  const [pickSong, setPickSong] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);

  // The big player takes one history step, so the phone's back button closes it instead of leaving the app.
  const openFull = useCallback(() => {
    history.pushState({ ...history.state, full: true }, "");
    setFull(true);
  }, []);
  const closeFull = useCallback(() => {
    if (history.state?.full) history.back();
    else setFull(false);
  }, []);
  useEffect(() => {
    const on = () => setFull(Boolean(history.state?.full));
    addEventListener("popstate", on);
    return () => removeEventListener("popstate", on);
  }, []);

  const value = useMemo(
    () => ({ full, openFull, closeFull, menuSong, openMenu: setMenuSong, closeMenu: () => setMenuSong(null), pickSong, openPicker: setPickSong, closePicker: () => setPickSong(null), timerOpen, setTimerOpen }),
    [full, openFull, closeFull, menuSong, pickSong, timerOpen],
  );
  return <UI.Provider value={value}>{children}</UI.Provider>;
}
