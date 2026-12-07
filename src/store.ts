import { create } from 'zustand';
import { PROGRESS_KEY, useConsent } from './consent';
import { paintings, rooms } from './data';
import { stationCount, stationOf } from './tour/layout';

export type View = 'front' | 'left' | 'right';
export type Phase = 'entrance' | 'opening' | 'inside';
export type Notice =
  | { kind: 'room'; room: number }
  | { kind: 'last'; pending: number }
  | { kind: 'complete'; count: number };

const canRemember = () => Boolean(useConsent.getState().saved?.choices.preferences);

function loadSeen(): Set<string> {
  if (!canRemember()) return new Set();
  try {
    const ids = new Set(paintings.map((p) => p.id));
    return new Set((JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '[]') as string[]).filter((id) => ids.has(id)));
  } catch {
    return new Set();
  }
}

interface TourState {
  phase: Phase;
  room: number;
  station: number;
  view: View;
  focus: string | null;
  /** Aumenta con cada salto entre salas: la cámara se teletransporta con fundido. */
  jump: number;
  seen: Set<string>;
  /** Se guarda el motivo, no el texto: así el aviso cambia con el idioma. */
  notice: ({ id: number } & Notice) | null;
  mapOpen: boolean;
  summaryOpen: boolean;
  begin: () => void;
  enter: () => void;
  inside: () => void;
  advance: () => void;
  retreat: () => void;
  turn: (direction: -1 | 1) => void;
  walkTo: (station: number) => void;
  open: (id: string) => void;
  close: () => void;
  step: (delta: -1 | 1) => void;
  goTo: (id: string) => void;
  goRoom: (room: number) => void;
  markSeen: (id: string) => void;
  notify: (notice: Notice) => void;
  set: (partial: Partial<TourState>) => void;
}

let noticeId = 0;

export const useTour = create<TourState>((set, get) => {
  /** Cambia de posición y avisa al entrar en una sala nueva. */
  const moveTo = (room: number, station: number, view: View = 'front') => {
    const previous = get().room;
    const jumped = Math.abs(room - previous) > 1 || (room !== previous && view !== 'front');
    set({ room, station, view, focus: null, jump: get().jump + (jumped ? 1 : 0) });
    if (room !== previous) announce(room);
  };

  const announce = (room: number) => {
    if (room === rooms.length - 1) get().notify({ kind: 'last', pending: paintings.length - get().seen.size });
    else get().notify({ kind: 'room', room });
  };

  const goToPainting = (id: string, open: boolean) => {
    const painting = paintings.find((p) => p.id === id)!;
    const { station, side } = stationOf(painting);
    moveTo(painting.room, station, side);
    set({ focus: open ? id : null, mapOpen: false, summaryOpen: false });
    get().markSeen(id);
  };

  return {
    phase: 'entrance',
    room: 0,
    station: 0,
    view: 'front',
    focus: null,
    jump: 0,
    seen: new Set(),
    notice: null,
    mapOpen: false,
    summaryOpen: false,

    begin: () => set({ phase: 'entrance', room: 0, station: 0, view: 'front', focus: null, notice: null, mapOpen: false, summaryOpen: false, seen: loadSeen() }),
    enter: () => { if (get().phase === 'entrance') set({ phase: 'opening' }); },
    inside: () => { set({ phase: 'inside' }); announce(0); },

    advance: () => {
      const { room, station } = get();
      if (station < stationCount(room) - 1) moveTo(room, station + 1);
      else if (room < rooms.length - 1) moveTo(room + 1, 0);
      else set({ summaryOpen: true });
    },
    retreat: () => {
      const { room, station, view } = get();
      if (view !== 'front') set({ view: 'front', focus: null });
      else if (station > 0) moveTo(room, station - 1);
      else if (room > 0) moveTo(room - 1, stationCount(room - 1) - 1);
    },
    turn: (direction) => {
      const order: View[] = ['left', 'front', 'right'];
      const next = order[Math.min(2, Math.max(0, order.indexOf(get().view) + direction))];
      set({ view: next, focus: null, notice: null });
    },
    walkTo: (station) => moveTo(get().room, station),

    open: (id) => goToPainting(id, true),
    goTo: (id) => goToPainting(id, false),
    close: () => set({ focus: null }),
    step: (delta) => {
      const current = paintings.find((p) => p.id === get().focus);
      if (current) goToPainting(paintings[(current.index + delta + paintings.length) % paintings.length].id, true);
    },
    goRoom: (room) => {
      moveTo(room, 0);
      set({ mapOpen: false });
    },

    markSeen: (id) => {
      const { seen } = get();
      if (seen.has(id)) return;
      const next = new Set(seen).add(id);
      set({ seen: next });
      if (canRemember()) {
        try { localStorage.setItem(PROGRESS_KEY, JSON.stringify([...next])); } catch { /* sin espacio */ }
      }
      if (next.size === paintings.length) get().notify({ kind: 'complete', count: next.size });
    },
    notify: (notice) => set({ notice: { id: ++noticeId, ...notice } }),
    set: (partial) => set(partial),
  };
});
