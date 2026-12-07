import { useEffect, useState, type CSSProperties } from 'react';
import { TOTAL, roman, rooms, useCatalog, type Painting } from '../data';
import { useT } from '../i18n';
import { useTour } from '../store';
import { PAINTING_W } from './layout';
import { FRAME_IMAGE_WIDTH, FRAME_WIDTH, frameStyle, type FrameStyle } from './scene/frames';
import giltFrame from '../assets/museum/frame-gilt.webp';
import dutchFrame from '../assets/museum/frame-dutch.webp';
import modernFrame from '../assets/museum/frame-modern.webp';

const frames: Record<FrameStyle, string> = { gilt: giltFrame, dutch: dutchFrame, modern: modernFrame };

/** Vista ampliada: el cuadro sigue enmarcado y colgado en la pared de su sala. */
export function Zoom({ painting, onClose }: { painting: Painting; onClose: () => void }) {
  const [scale, setScale] = useState(false);
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Mismo marco que en la sala, pero delgado para que la pintura ocupe casi toda la pantalla.
  const style = frameStyle(painting.room);
  const border = FRAME_WIDTH[style];
  const frame = {
    '--moulding': border / FRAME_WIDTH.gilt,
    borderImageSource: `url(${frames[style]})`,
    // Anchura del marco dentro de la imagen generada (FRAME_IMAGE_WIDTH px de ancho).
    borderImageSlice: Math.round((FRAME_IMAGE_WIDTH * border) / (PAINTING_W + 2 * border)),
  } as CSSProperties;
  return (
    <div className="zoom" role="dialog" aria-label={t.enlarged(painting.title)} style={{ backgroundColor: rooms[painting.room].wall }}>
      <div className={scale ? 'scroll big' : 'scroll'}>
        <div className="framed" style={frame} onClick={() => setScale(!scale)}>
          {/* La miniatura, ya en caché, se ve mientras llega la versión grande. */}
          <img src={painting.wallUrl} alt="" />
          <img src={painting.fullUrl} alt={t.by(painting.title, painting.artist.name)} />
        </div>
      </div>
      <button className="zoom-close" onClick={onClose} aria-label={t.close} title={t.close}>✕</button>
    </div>
  );
}

export function Details({ painting: base }: { painting: Painting }) {
  const t = useT();
  const { rooms: texts, paintings } = useCatalog();
  const painting = paintings[base.index];
  const [zoom, setZoom] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { artist } = painting;
  return (
    <>
      <button className="preview" onClick={() => setZoom(true)} aria-label={t.enlargeLabel}>
        {/* La miniatura ya está en caché: se ve al instante mientras llega la versión grande. */}
        <img src={painting.wallUrl} alt="" />
        <img src={painting.fullUrl} alt={t.by(painting.title, artist.name)} className={loaded ? 'full ready' : 'full'} onLoad={() => setLoaded(true)} />
        <span>{t.enlarge}</span>
      </button>
      <h2>{painting.title}</h2>
      <p className="by">{artist.name} <em>· {painting.year}</em></p>
      {painting.unverified && <p className="warn">{t.unverified}</p>}
      <p>{painting.text}</p>
      <dl>
        <dt>{t.style}</dt><dd>{painting.style}</dd>
        <dt>{t.medium}</dt><dd>{painting.medium}</dd>
        <dt>{t.collection}</dt><dd>{painting.collection}</dd>
        <dt>{t.room}</dt><dd>{roman[painting.room]} · {texts[painting.room].name}</dd>
      </dl>
      <h3>{t.author}</h3>
      <p className="meta">{artist.country} · {artist.life}</p>
      <p>{artist.bio}</p>
      {zoom && <Zoom painting={painting} onClose={() => setZoom(false)} />}
    </>
  );
}

export default function InfoPanel({ painting }: { painting: Painting }) {
  const { close, step } = useTour();
  const t = useT();
  return (
    <aside className="panel" aria-label={t.sheet}>
      <div className="panel-head">
        <small>{t.workOf(painting.index + 1, TOTAL)}</small>
        <button onClick={close}>{t.close} ✕</button>
      </div>
      <div className="panel-body" key={painting.id}>
        <Details painting={painting} />
      </div>
      <div className="panel-foot">
        <button onClick={() => step(-1)}>← {t.previous}</button>
        <button onClick={() => step(1)}>{t.next} →</button>
      </div>
    </aside>
  );
}
