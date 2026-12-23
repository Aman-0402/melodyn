import { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

/** A panel that slides up from the bottom. Closes with Escape, the backdrop or its button; focus stays inside. */
export function Sheet({ open, title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    ref.current?.querySelector("button, input")?.focus({ preventScroll: true });
    const key = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", key);
    document.documentElement.classList.add("sheet-open");
    return () => {
      removeEventListener("keydown", key);
      document.documentElement.classList.remove("sheet-open");
      before?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="sheet-wrap">
          <motion.div className="backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
          <motion.section
            ref={ref}
            className="sheet"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 340 }}
          >
            <header>
              <h2>{title}</h2>
              <button type="button" className="icon" onClick={onClose} aria-label="Close">
                <X size={22} aria-hidden />
              </button>
            </header>
            {children}
          </motion.section>
        </div>
      )}
    </AnimatePresence>
  );
}
