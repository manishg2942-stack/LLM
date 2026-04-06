import { useEffect, useState } from "react";

const useInterviewTimer = (isRunning) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      setSeconds((current) => current + 1);
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isRunning]);

  return {
    seconds,
    formatted: new Date(seconds * 1000).toISOString().slice(14, 19)
  };
};

export default useInterviewTimer;
