/** Idiomas del sitio (ES / EN): estado elegido y textos de la interfaz. */
import { create } from 'zustand';

export type Lang = 'es' | 'en';

export const BRAND = 'MUSEO CRONOS DE ARTE';
export const CREDIT = 'CRONOSF DEV';

const KEY = 'museo-lang';

const es = {
  docTitle: `${BRAND} · Recorra 100 obras maestras`,
  docDescription: 'Pasee por siete salas y 100 pinturas en 3D, desde el Renacimiento hasta el impresionismo.',
  language: 'Idioma',

  help: 'Ayuda',
  about: 'Quiénes somos',
  terms: 'Términos y condiciones',
  privacy: 'Privacidad y cookies',
  cookiePrefs: 'Preferencias de cookies',
  developedBy: 'Desarrollado por',
  footerSummary: (works: number, rooms: number) => `${works} obras · ${rooms} salas · siglos XV a XXI`,
  tagline: 'Una pinacoteca europea, en su pantalla',
  start: 'Iniciar recorrido',
  opening: 'Abriendo el museo…',
  preparing: 'Preparando el museo…',

  enterMuseum: 'Entrar al museo',
  doorHint: 'Pulse las puertas o este botón',
  backHome: 'Volver al inicio',
  exit: 'Salir al inicio',
  left: 'Izquierda',
  right: 'Derecha',
  toFront: 'Al frente',
  forward: 'Avanzar',
  nextRoom: 'Siguiente sala',
  end: 'Terminar',
  back: 'Atrás',
  viewDetails: 'Ver la ficha',
  roomPosition: (room: string, total: string, step: number, steps: number) => `Sala ${room} de ${total} · Tramo ${step}/${steps}`,
  seenHere: (seen: number, total: number) => `${seen} de ${total} en esta sala`,
  seenLabel: 'vistas',
  pendingLabel: 'por ver',
  map: 'Plano',
  finish: 'Finalizar',
  finishTour: ' recorrido',

  room: 'Sala',
  endOfTour: 'Fin del recorrido',
  thanks: 'Gracias por su visita',
  frieze: 'PINACOTECA · SIGLOS XV – XXI',
  lastRoom: 'Ha llegado a la última sala',
  lastRoomPending: (n: number) => `Le faltan ${n} obras por ver. Abra el plano para encontrarlas.`,
  allSeen: 'Ya ha visto todas las obras.',
  complete: 'Recorrido completo',
  completeBody: (n: number) => `Ha contemplado las ${n} obras del museo.`,

  close: 'Cerrar',
  mapTitle: 'Plano del museo',
  mapHint: 'Cada casilla es una obra. Las verdes ya las ha visto. Pulse una para ir hasta ella.',
  roomDone: 'Completa',
  roomMissing: (missing: number, total: number) => `Faltan ${missing} de ${total}`,
  youAreHere: 'Usted está aquí',
  seenMark: ' (vista)',
  soFar: 'Su recorrido hasta ahora',
  contemplated: (total: number) => `de ${total} obras contempladas`,
  seePending: (n: number) => `Ver las ${n} que faltan`,
  finishAndLeave: 'Finalizar y volver al inicio',

  enlarged: (title: string) => `${title}, ampliada`,
  by: (title: string, artist: string) => `${title}, de ${artist}`,
  enlargeLabel: 'Ampliar la obra',
  enlarge: 'Ampliar',
  unverified: 'Atribución o título por confirmar.',
  style: 'Estilo',
  medium: 'Técnica',
  collection: 'Colección',
  author: 'El autor',
  sheet: 'Ficha de la obra',
  workOf: (n: number, total: number) => `Obra ${n} de ${total}`,
  previous: 'Anterior',
  next: 'Siguiente',
  noWebgl: 'Su dispositivo no permite la vista en 3D. Le mostramos las salas en formato galería.',
};

const en: typeof es = {
  docTitle: `${BRAND} · Walk through 100 masterpieces`,
  docDescription: 'Stroll through seven rooms and 100 paintings in 3D, from the Renaissance to Impressionism.',
  language: 'Language',

  help: 'Help',
  about: 'About us',
  terms: 'Terms and conditions',
  privacy: 'Privacy and cookies',
  cookiePrefs: 'Cookie preferences',
  developedBy: 'Developed by',
  footerSummary: (works, rooms) => `${works} works · ${rooms} rooms · 15th to 21st century`,
  tagline: 'A European picture gallery on your screen',
  start: 'Start the tour',
  opening: 'Opening the museum…',
  preparing: 'Preparing the museum…',

  enterMuseum: 'Enter the museum',
  doorHint: 'Click the doors or this button',
  backHome: 'Back to home',
  exit: 'Leave to home',
  left: 'Left',
  right: 'Right',
  toFront: 'Face ahead',
  forward: 'Forward',
  nextRoom: 'Next room',
  end: 'Finish',
  back: 'Back',
  viewDetails: 'View details',
  roomPosition: (room, total, step, steps) => `Room ${room} of ${total} · Section ${step}/${steps}`,
  seenHere: (seen, total) => `${seen} of ${total} in this room`,
  seenLabel: 'seen',
  pendingLabel: 'to go',
  map: 'Map',
  finish: 'Finish',
  finishTour: ' tour',

  room: 'Room',
  endOfTour: 'End of the tour',
  thanks: 'Thank you for visiting',
  frieze: 'PICTURE GALLERY · 15TH – 21ST CENTURY',
  lastRoom: 'You have reached the last room',
  lastRoomPending: (n) => `You still have ${n} works to see. Open the map to find them.`,
  allSeen: 'You have seen every work.',
  complete: 'Tour complete',
  completeBody: (n) => `You have seen all ${n} works in the museum.`,

  close: 'Close',
  mapTitle: 'Museum map',
  mapHint: 'Each square is a work. Green ones are already seen. Click one to go to it.',
  roomDone: 'Complete',
  roomMissing: (missing, total) => `${missing} of ${total} left`,
  youAreHere: 'You are here',
  seenMark: ' (seen)',
  soFar: 'Your tour so far',
  contemplated: (total) => `of ${total} works seen`,
  seePending: (n) => `See the ${n} remaining`,
  finishAndLeave: 'Finish and return home',

  enlarged: (title) => `${title}, enlarged`,
  by: (title, artist) => `${title}, by ${artist}`,
  enlargeLabel: 'Enlarge the work',
  enlarge: 'Enlarge',
  unverified: 'Attribution or title to be confirmed.',
  style: 'Style',
  medium: 'Medium',
  collection: 'Collection',
  author: 'The artist',
  sheet: 'About this work',
  workOf: (n, total) => `Work ${n} of ${total}`,
  previous: 'Previous',
  next: 'Next',
  noWebgl: 'Your device does not support the 3D view. We show the rooms as a gallery instead.',
};

export const ui = { es, en };

function initial(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'es' || saved === 'en') return saved;
  } catch { /* navegación privada */ }
  return /^(es|pt)\b/i.test(navigator.language) ? 'es' : 'en';
}

export const useLang = create<{ lang: Lang; setLang: (lang: Lang) => void }>((set) => ({
  lang: initial(),
  // Solo se guarda cuando el visitante elige idioma.
  setLang: (lang) => {
    try { localStorage.setItem(KEY, lang); } catch { /* navegación privada */ }
    set({ lang });
  },
}));

/** Textos en el idioma actual (dentro de componentes). */
export const useT = () => ui[useLang((s) => s.lang)];

function applyToDocument(lang: Lang) {
  document.documentElement.lang = lang;
  document.title = ui[lang].docTitle;
  document.querySelector('meta[name="description"]')?.setAttribute('content', ui[lang].docDescription);
}
applyToDocument(useLang.getState().lang);
useLang.subscribe((s) => applyToDocument(s.lang));
