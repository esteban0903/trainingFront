import { useEffect, useRef } from "react";

/**
 * Makes the phone's back button (and browser back) close an open modal instead of leaving the page.
 * Opening pushes a history entry; going back pops it and calls onClose; closing from the UI pops it silently.
 */
export function useBackToClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    window.history.pushState({ __modal: true }, "");
    let popped = false;
    const onPop = () => {
      popped = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (!popped && window.history.state && window.history.state.__modal) window.history.back();
    };
  }, [open]);
}
