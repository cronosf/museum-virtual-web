import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from 'react';
import CookieBanner from './components/CookieBanner';
import { useConsent } from './consent';
import { TOTAL, rooms } from './data';
import LangSwitch from './components/LangSwitch';
import { BRAND, CREDIT, useT } from './i18n';
import { pages } from './pages/InfoPages';

// El motor 3D se descarga aparte: la portada abre al instante.
const loadTour = () => import('./tour/Tour');
const Tour = lazy(loadTour);

const useHash = () => useSyncExternalStore(
  (notify) => {
    window.addEventListener('hashchange', notify);
    return () => window.removeEventListener('hashchange', notify);
  },
  () => window.location.hash.replace(/^#\/?/, ''),
);

function Header() {
  const t = useT();
  return (
    <header className="site-header">
      <a className="brand" href="#/">{BRAND}</a>
      <nav>
        <a href="#/ayuda">{t.help}</a>
        <a href="#/quienes-somos">{t.about}</a>
        <a href="#/terminos">{t.terms}</a>
      </nav>
      <LangSwitch />
    </header>
  );
}

function Footer() {
  const reopen = useConsent((s) => s.reopen);
  const t = useT();
  return (
    <footer>
      <div>
        <strong>{BRAND}</strong>
        <p>{t.footerSummary(TOTAL, rooms.length)}</p>
      </div>
      <nav>
        <a href="#/ayuda">{t.help}</a>
        <a href="#/quienes-somos">{t.about}</a>
        <a href="#/terminos">{t.terms}</a>
        <a href="#/privacidad">{t.privacy}</a>
        <button className="link" onClick={reopen}>{t.cookiePrefs}</button>
      </nav>
      <small>© {new Date().getFullYear()} · {t.developedBy} {CREDIT}</small>
    </footer>
  );
}

function Home() {
  const t = useT();
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    // Precarga del recorrido cuando el navegador está libre.
    const timer = setTimeout(loadTour, 2500);
    return () => clearTimeout(timer);
  }, []);
  return (
    <main className="hero">
      <video autoPlay={!still} muted loop playsInline preload="auto" poster="/intro-poster.webp" aria-hidden>
        <source src="/intro.webm" type="video/webm" />
        <source src="/intro.mp4" type="video/mp4" />
      </video>
      <div className="hero-content">
        <p>{t.tagline}</p>
        <h1>{BRAND}</h1>
        <a className="cta" href="#/recorrido" onPointerEnter={loadTour}>{t.start}</a>
      </div>
    </main>
  );
}

export default function App() {
  const route = useHash();
  const Page = pages[route];
  const t = useT();

  useEffect(() => { window.scrollTo(0, 0); }, [route]);

  if (route === 'recorrido') {
    return (
      <Suspense fallback={<div className="loading">{t.opening}</div>}>
        <Tour onExit={() => { window.location.hash = '/'; }} />
      </Suspense>
    );
  }
  return (
    <>
      <Header />
      {Page ? <main className="page"><Page /></main> : <Home />}
      <Footer />
      <CookieBanner />
    </>
  );
}
