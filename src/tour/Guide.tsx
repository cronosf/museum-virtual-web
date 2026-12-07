import type { ReactNode } from 'react';
import { TOTAL, paintings, roman, useCatalog } from '../data';
import { useT } from '../i18n';
import { useTour } from '../store';
import { paintingAt } from './layout';

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const t = useT();
  return (
    <div className="veil" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="panel-head">
          <h2>{title}</h2>
          <button autoFocus onClick={onClose}>{t.close} ✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Plano del museo: dónde está el visitante y qué le falta ver. */
export function MapPanel() {
  const { room, station, view, seen, set, goRoom, goTo } = useTour();
  const here = view === 'front' ? undefined : paintingAt(room, station, view);
  const t = useT();
  const { rooms } = useCatalog();
  return (
    <Modal title={t.mapTitle} onClose={() => set({ mapOpen: false })}>
      <p className="meta">{t.mapHint}</p>
      <ol className="plan">
        {rooms.map((r, i) => {
          const done = r.paintings.filter((p) => seen.has(p.id)).length;
          return (
            <li key={r.id} className={i === room ? 'current' : ''}>
              <button className="plan-room" onClick={() => goRoom(i)}>
                <i style={{ background: r.wall }} />
                <span>
                  <strong>{roman[i]}. {r.name}</strong>
                  <small>{done === r.paintings.length ? t.roomDone : t.roomMissing(r.paintings.length - done, r.paintings.length)}</small>
                </span>
                {i === room && <em>{t.youAreHere}</em>}
              </button>
              <div className="tiles">
                {r.paintings.map((p) => (
                  <button
                    key={p.id}
                    className={`${seen.has(p.id) ? 'seen' : ''} ${here?.id === p.id ? 'here' : ''}`}
                    onClick={() => goTo(p.id)}
                    title={`${p.title} · ${p.artist.name}${seen.has(p.id) ? t.seenMark : ''}`}
                  >
                    {p.index + 1}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ol>
    </Modal>
  );
}

export function Summary({ onExit }: { onExit: () => void }) {
  const { seen, set, goTo } = useTour();
  const pending = paintings.filter((p) => !seen.has(p.id));
  const t = useT();
  const { rooms } = useCatalog();
  return (
    <Modal title={pending.length ? t.soFar : t.complete} onClose={() => set({ summaryOpen: false })}>
      <p className="big-count"><b>{seen.size}</b> {t.contemplated(TOTAL)}</p>
      <ul className="summary">
        {rooms.map((r, i) => (
          <li key={r.id}>
            <span>{roman[i]}. {r.name}</span>
            <b>{r.paintings.filter((p) => seen.has(p.id)).length}/{r.paintings.length}</b>
          </li>
        ))}
      </ul>
      <div className="row">
        {pending.length > 0 && <button onClick={() => goTo(pending[0].id)}>{t.seePending(pending.length)}</button>}
        <button className="cta" onClick={onExit}>{t.finishAndLeave}</button>
      </div>
    </Modal>
  );
}
