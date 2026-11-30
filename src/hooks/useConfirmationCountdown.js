import { useEffect, useState } from "react";

export function useConfirmationCountdown(active, duration = 10) {
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    if (!active) {
      setRemaining(duration);
      return undefined;
    }

    const deadline = Date.now() + duration * 1000;
    const update = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update();
    const interval = window.setInterval(update, 100);
    return () => window.clearInterval(interval);
  }, [active, duration]);

  return remaining;
}
