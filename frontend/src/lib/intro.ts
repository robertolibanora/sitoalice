import { createContext, useContext } from "react";

/** true quando l'introduzione è finita: le animazioni dell'apertura partono da lì. */
export const IntroContext = createContext(true);
export const useIntroDone = () => useContext(IntroContext);
