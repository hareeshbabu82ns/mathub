import { useState, useEffect, useRef } from "react";

interface UseCountdownTimerOptions {
  initialSeconds: number;
  onComplete?: () => void;
  autoStart?: boolean;
}

interface UseCountdownTimerReturn {
  timeLeft: number;
  isRunning: boolean;
  start: () => void;
  pause: () => void;
  reset: () => void;
}

/**
 * Custom hook for countdown timer
 * @param initialSeconds - Initial countdown time in seconds
 * @param onComplete - Callback when timer reaches 0
 * @param autoStart - Whether to start timer automatically
 */
export const useCountdownTimer = ({
  initialSeconds,
  onComplete,
  autoStart = true,
}: UseCountdownTimerOptions): UseCountdownTimerReturn => {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const intervalRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  // Update onComplete ref when it changes
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!isRunning) return;

    intervalRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (onCompleteRef.current) {
            onCompleteRef.current();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning]);

  const start = () => {
    if (timeLeft > 0) {
      setIsRunning(true);
    }
  };

  const pause = () => {
    setIsRunning(false);
  };

  const reset = () => {
    setTimeLeft(initialSeconds);
    if (autoStart) {
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  return {
    timeLeft,
    isRunning,
    start,
    pause,
    reset,
  };
};
