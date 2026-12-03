import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

/** true su dispositivi con mouse (gli effetti legati al cursore hanno senso solo lì) */
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");

/** true se l'utente preferisce meno animazioni */
export const useCalm = () => Boolean(useReducedMotion());
