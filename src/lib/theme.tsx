import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { getItem, setItem } from "./storage";

export type ThemeMode = "system" | "light" | "dark";
/** The company's time format, chosen on the web (Organization settings → General). */
export type Clock = "24h" | "12h";
export type Scheme = "light" | "dark";

const LIGHT = {
  bg: "#f3f5fb",
  card: "#ffffff",
  cardAlt: "#f1f4fa",
  border: "#e4e8f2",
  track: "#e9edf6",
  text: "#0f1b3d",
  muted: "#5b6785",
  faint: "#94a0bb",
  primary: "#1f4fd1",
  primaryDark: "#132f7a",
  primarySoft: "#e8eefc",
  primaryText: "#1f4fd1",
  heroFrom: "#13265f",
  heroTo: "#2357d6",
  avatar: "#cfe3ff",
  avatarText: "#132f7a",
  tabActive: "#f2f5fd",
  tabIcon: "#132f7a",
  success: "#12a36b",
  successSoft: "#e3f6ee",
  successText: "#0b7f52",
  warning: "#e38a0c",
  warningSoft: "#fdf1de",
  warningText: "#b26a00",
  warningBorder: "#f6d9a8",
  warningCard: "#fffaf0",
  danger: "#dc3545",
  dangerSoft: "#fde7ea",
  dangerText: "#b42330",
  dangerBorder: "#f6c7ce",
  info: "#0d8bd6",
  infoSoft: "#e2f2fc",
  infoText: "#0a6ea9",
  purple: "#8b3fd9",
  purpleSoft: "#f3e8fd",
  pink: "#d63384",
  pinkSoft: "#fdeaf3",
  neutral: "#56627f",
  neutralSoft: "#eef1f7",
  offDay: "#f1f3f8",
  weekend: "#c3cad9",
  unreadBg: "#f7f9ff",
  unreadBorder: "#bfd0f7",
  backdrop: "rgba(10,20,50,0.45)",
  shadow: "#1b2b5c",
  // kept for screens written against the first palette
  accent: "#1f4fd1",
  accentSoft: "#e8eefc",
  accentText: "#1f4fd1",
};

export type Palette = typeof LIGHT;

const DARK: Palette = {
  bg: "#0a1020",
  card: "#131b2e",
  cardAlt: "#19233a",
  border: "#232e48",
  track: "#1c2640",
  text: "#e9eefb",
  muted: "#9aa6c4",
  faint: "#66728f",
  primary: "#4f7dff",
  primaryDark: "#9db6ff",
  primarySoft: "#1a2850",
  primaryText: "#8aa8ff",
  heroFrom: "#0d1a44",
  heroTo: "#1c44b4",
  avatar: "#cfe3ff",
  avatarText: "#132f7a",
  tabActive: "#1a2440",
  tabIcon: "#9db6ff",
  success: "#24c08a",
  successSoft: "#0f2e25",
  successText: "#4fd8a6",
  warning: "#f0a23a",
  warningSoft: "#33240c",
  warningText: "#f5b75e",
  warningBorder: "#5a4214",
  warningCard: "#1d1810",
  danger: "#f0566a",
  dangerSoft: "#3a1820",
  dangerText: "#ff8a99",
  dangerBorder: "#5c2530",
  info: "#3aa9ef",
  infoSoft: "#0f2a3e",
  infoText: "#73c3f5",
  purple: "#a874f0",
  purpleSoft: "#2a1c44",
  pink: "#ee6aa8",
  pinkSoft: "#3a1a2c",
  neutral: "#a3adc6",
  neutralSoft: "#1d2640",
  offDay: "#171f33",
  weekend: "#3a4561",
  unreadBg: "#15203c",
  unreadBorder: "#2c4580",
  backdrop: "rgba(0,0,0,0.6)",
  shadow: "#000000",
  accent: "#4f7dff",
  accentSoft: "#1a2850",
  accentText: "#8aa8ff",
};

/**
 * The live palette. Screens read `C.x` while rendering; switching the theme
 * rewrites it in place and re-renders every screen through ThemeContext.
 */
export const C: Palette = { ...LIGHT };
let applied: Scheme = "light";

function apply(scheme: Scheme) {
  if (scheme === applied) return;
  Object.assign(C, scheme === "dark" ? DARK : LIGHT);
  applied = scheme;
}

/** Which palette `C` holds right now; ui.tsx keys its cached styles on it. */
export const appliedScheme = () => applied;

let clockNow: Clock = "24h";
/** The clock fmtTime and the time pickers use right now. */
export const appliedClock = () => clockNow;

type Ctx = { mode: ThemeMode; scheme: Scheme; dark: boolean; setMode: (m: ThemeMode) => void; clock: Clock; setClock: (c: Clock) => void };
const ThemeContext = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [clock, setClockState] = useState<Clock>("24h");

  useEffect(() => {
    getItem("theme").then((saved) => {
      if (saved === "light" || saved === "dark" || saved === "system") setModeState(saved);
    });
    getItem("clock").then((saved) => saved === "12h" && setClockState("12h"));
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    setItem("theme", next);
  }, []);

  const setClock = useCallback((next: Clock) => {
    setClockState(next);
    setItem("clock", next);
  }, []);

  const scheme: Scheme = mode === "system" ? (system === "dark" ? "dark" : "light") : mode;
  // before the children render, so they all read the new palette
  apply(scheme);
  clockNow = clock;

  const value = useMemo<Ctx>(() => ({ mode, scheme, dark: scheme === "dark", setMode, clock, setClock }), [mode, scheme, setMode, clock, setClock]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Subscribes a screen to theme changes. */
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme outside ThemeProvider");
  return ctx;
}
