import { useEffect, useState } from 'react';
import { TOTAL, paintings, roman, rooms, useCatalog } from '../data';
import LangSwitch from '../components/LangSwitch';
import { useT } from '../i18n';
import { useTour } from '../store';
import { paintingAt, stationCount } from './layout';
import Museum from './scene/Museum';
import Gallery from './Gallery';
import InfoPanel from './InfoPanel';
import { MapPanel, Summary } from './Guide';

const hasWebGL = (() => {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'));
  } catch {
    return false;
  }
})();

function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useTour.getState();
      if ((e.target as HTMLElement).closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        if (document.querySelector('.zoom')) return;
        s.set({ focus: null, mapOpen: false, summaryOpen: false });
        return;
      }
      if (s.phase === 'entrance' && e.key === 'Enter' && !(e.target as HTMLElement).closest('button')) return s.enter();
      if (s.phase !== 'inside' || s.mapOpen || s.summaryOpen) return;
      const key = e.key.toLowerCase();
      if (s.focus) {
        if (key === 'arrowleft') s.step(-1);
        if (key === 'arrowright') s.step(1);
        return;
      }
      if (key === 'arrowup' || key === 'w') s.advance();
      else if (key === 'arrowdown' || key === 's') s.retreat();
      else if (key === 'arrowleft' || key === 'a') s.turn(-1);
      else if (key === 'arrowright' || key === 'd') s.turn(1);
      else if (key === 'm') s.set({ mapOpen: true });
      else if (key === 'enter' && s.view !== 'front' && !(e.target as HTMLElement).closest('button')) {
        const painting = paintingAt(s.room, s.station, s.view);
        if (painting) s.open(painting.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Una obra cuenta como vista al detenerse frente a ella. */
function useSeenTracking() {
  const { phase, room, station, view } = useTour();
  useEffect(() => {
    if (phase !== 'inside' || view === 'front') return;
    const painting = paintingAt(room, station, view);
    if (!painting) return;
    const timer = setTimeout(() => useTour.getState().markSeen(painting.id), 800);
    return () => clearTimeout(timer);
  }, [phase, room, station, view]);
}

function Notice() {
  const notice = useTour((s) => s.notice);
  const [hidden, setHidden] = useState(0);
  const t = useT();
  const catalog = useCatalog();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setHidden(notice.id), 5200);
    return () => clearTimeout(timer);
  }, [notice]);
  const text = () => {
    if (!notice) return ['', ''];
    if (notice.kind === 'room') return [catalog.rooms[notice.room].name, catalog.rooms[notice.room].subtitle];
    if (notice.kind === 'complete') return [t.complete, t.completeBody(notice.count)];
    return [t.lastRoom, notice.pending ? t.lastRoomPending(notice.pending) : t.allSeen];
  };
  const [title, body] = text();
  return (
    <div className="notice-area" role="status" aria-live="polite">
      {notice && notice.id !== hidden && (
        <button className="notice" key={notice.id} onClick={() => setHidden(notice.id)}>
          <strong>{title}</strong>
          <span>{body}</span>
        </button>
      )}
    </div>
  );
}

function Controls() {
  const { room, station, view, advance, retreat, turn, open } = useTour();
  const t = useT();
  const catalog = useCatalog();
  const atEnd = room === rooms.length - 1 && station === stationCount(room) - 1;
  const nextRoom = station === stationCount(room) - 1 && !atEnd;
  const found = view === 'front' ? undefined : paintingAt(room, station, view);
  const facing = found && catalog.paintings[found.index];
  const left = paintingAt(room, station, 'left');
  const right = paintingAt(room, station, 'right');
  return (
    <div className="controls">
      {facing && (
        <button className="about" onClick={() => open(facing.id)}>
          <strong>{facing.title}</strong>
          <span>{facing.artist.name} · {t.viewDetails}</span>
        </button>
      )}
      <div className="pad">
        <button onClick={() => turn(-1)} disabled={view === 'left' || (view === 'front' && !left)}>
          <b aria-hidden>←</b>{view === 'right' ? t.toFront : t.left}
        </button>
        <button className="primary" onClick={advance}>
          <b aria-hidden>↑</b>{atEnd ? t.end : nextRoom ? t.nextRoom : t.forward}
        </button>
        <button onClick={retreat} disabled={room === 0 && station === 0 && view === 'front'}>
          <b aria-hidden>↓</b>{t.back}
        </button>
        <button onClick={() => turn(1)} disabled={view === 'right' || (view === 'front' && !right)}>
          <b aria-hidden>→</b>{view === 'left' ? t.toFront : t.right}
        </button>
      </div>
    </div>
  );
}

function TopBar({ onExit }: { onExit: () => void }) {
  const { room, station, seen, set } = useTour();
  const t = useT();
  const here = useCatalog().rooms[room];
  const seenHere = here.paintings.filter((p) => seen.has(p.id)).length;
  return (
    <header className="hud-top">
      <div className="where">
        <small>{t.roomPosition(roman[room], roman[rooms.length - 1], station + 1, stationCount(room))}</small>
        <strong>{here.name}</strong>
        <small>{t.seenHere(seenHere, here.paintings.length)}</small>
      </div>
      <div className="count">
        <span><b>{seen.size}</b> {t.seenLabel} · <b>{TOTAL - seen.size}</b> {t.pendingLabel}</span>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={TOTAL} aria-valuenow={seen.size}>
          <i style={{ width: `${(seen.size / TOTAL) * 100}%` }} />
        </div>
      </div>
      <div className="actions">
        <button onClick={() => set({ mapOpen: true, focus: null })}>{t.map}</button>
        <button className="finish" onClick={() => set({ summaryOpen: true, focus: null })}>
          {t.finish}<span className="wide">{t.finishTour}</span>
        </button>
        <button className="close" onClick={onExit} aria-label={t.exit} title={t.exit}>✕</button>
        <LangSwitch />
      </div>
    </header>
  );
}

export default function Tour({ onExit }: { onExit: () => void }) {
  const { phase, focus, jump, mapOpen, summaryOpen, enter } = useTour();
  const t = useT();
  useKeyboard();
  useSeenTracking();

  useEffect(() => {
    useTour.getState().begin();
    document.body.classList.add('touring');
    return () => {
      document.body.classList.remove('touring');
      document.body.style.cursor = '';
    };
  }, []);

  if (!hasWebGL) return <Gallery onExit={onExit} />;

  const focused = paintings.find((p) => p.id === focus);
  return (
    <div className="tour">
      <Museum />
      {jump > 0 && <div className="fade" key={jump} />}

      {phase === 'entrance' && (
        <>
          <div className="corner"><LangSwitch /></div>
          <div className="doorstep">
            <button className="cta" onClick={enter}>{t.enterMuseum}</button>
            <p>{t.doorHint}</p>
            <button className="link" onClick={onExit}>{t.backHome}</button>
          </div>
        </>
      )}

      {phase === 'inside' && (
        <>
          <TopBar onExit={onExit} />
          <Notice />
          {!focused && <Controls />}
          {focused && <InfoPanel painting={focused} />}
          {mapOpen && <MapPanel />}
          {summaryOpen && <Summary onExit={onExit} />}
        </>
      )}
    </div>
  );
}
