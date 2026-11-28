import { useEffect, useRef, useState } from "react";

/** Countdown for timed games. Calls onEnd once when it reaches 0. */
export function useGameTimer(seconds: number, onEnd: () => void, running = true) {
  const [left, setLeft] = useState(seconds);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const firedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (left === 0 && !firedRef.current) {
      firedRef.current = true;
      endRef.current();
    }
  }, [left]);

  return left;
}
