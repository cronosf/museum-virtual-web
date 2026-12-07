/** Versión en 2D para equipos sin WebGL: las mismas salas y fichas. */
import { useState } from 'react';
import { roman, useCatalog, type Painting } from '../data';
import LangSwitch from '../components/LangSwitch';
import { useT } from '../i18n';
import { useTour } from '../store';
import { Details } from './InfoPanel';

export default function Gallery({ onExit }: { onExit: () => void }) {
  const [open, setOpen] = useState<Painting | null>(null);
  const { seen, markSeen } = useTour();
  const t = useT();
  const { rooms } = useCatalog();
  return (
    <div className="flat">
      <div className="corner"><LangSwitch /></div>
      <p className="warn">{t.noWebgl}</p>
      <button className="cta" onClick={onExit}>{t.backHome}</button>
      {rooms.map((r, i) => (
        <section key={r.id} style={{ background: r.wall }}>
          <h2>{t.room} {roman[i]} · {r.name}</h2>
          <div className="grid">
            {r.paintings.map((p) => (
              <button key={p.id} onClick={() => { setOpen(p); markSeen(p.id); }}>
                <img src={p.wallUrl} alt={p.title} loading="lazy" width={960} height={540} />
                <span>{p.title}{seen.has(p.id) ? ' ✓' : ''}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      {open && (
        <aside className="panel">
          <div className="panel-head">
            <small>{t.sheet}</small>
            <button onClick={() => setOpen(null)}>{t.close} ✕</button>
          </div>
          <div className="panel-body" key={open.id}><Details painting={open} /></div>
        </aside>
      )}
    </div>
  );
}
