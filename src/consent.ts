import { create } from 'zustand';

export type Region = 'eu' | 'us' | 'latam';
export interface Choices { preferences: boolean; analytics: boolean; marketing: boolean }
interface Saved { version: 1; region: Region; choices: Choices; date: string }

const KEY = 'museo-consent';
export const PROGRESS_KEY = 'museo-progress';

/** Estimación local (sin enviar datos a nadie) a partir de la zona horaria del navegador. */
export function detectRegion(): Region {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  if (/^(Europe|Atlantic\/(Azores|Madeira|Canary|Reykjavik|Faroe))/.test(tz)) return 'eu';
  if (/^(US\/|Pacific\/Honolulu|America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Juneau|Indiana|Kentucky|North_Dakota))/.test(tz)) return 'us';
  if (/^America\//.test(tz)) return 'latam';
  return 'eu'; // Fuera de las tres zonas aplicamos el régimen más estricto.
}

/** Señal "Global Privacy Control": obligatorio respetarla en California y otros estados. */
export const gpc = () => Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);

function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    // Se vuelve a preguntar a los 12 meses.
    return saved?.version === 1 && Date.now() - Date.parse(saved.date) < 365 * 864e5 ? saved : null;
  } catch {
    return null;
  }
}

interface ConsentState {
  region: Region;
  saved: Saved | null;
  open: boolean;
  setRegion: (region: Region) => void;
  save: (choices: Choices) => void;
  reopen: () => void;
}

const initial = load();

export const useConsent = create<ConsentState>((set, get) => ({
  region: initial?.region ?? detectRegion(),
  saved: initial,
  open: !initial,
  setRegion: (region) => set({ region }),
  reopen: () => set({ open: true }),
  save: (choices) => {
    const saved: Saved = { version: 1, region: get().region, choices, date: new Date().toISOString() };
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
      if (!choices.preferences) localStorage.removeItem(PROGRESS_KEY);
    } catch { /* navegación privada */ }
    set({ saved, open: false });
  },
}));
