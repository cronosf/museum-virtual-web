import { useEffect, useState } from 'react';
import { gpc, useConsent, type Choices, type Region } from '../consent';
import { useLang } from '../i18n';

const texts = {
  es: {
    regions: {
      eu: {
        name: 'Unión Europea',
        title: 'Su privacidad (RGPD · UE)',
        text: 'Usamos almacenamiento necesario para que la web funcione. Solo con su consentimiento guardaremos su progreso o activaremos medición y publicidad. Puede aceptar, rechazar o configurar, y cambiar de opinión cuando quiera.',
      },
      us: {
        name: 'Estados Unidos',
        title: 'Aviso de privacidad (EE. UU. · CCPA/CPRA)',
        text: 'Usamos cookies y almacenamiento local. Tiene derecho a saber qué se recoge y a excluirse de la venta o el uso compartido de su información personal.',
      },
      latam: {
        name: 'Latinoamérica',
        title: 'Su privacidad (Latinoamérica)',
        text: 'Conforme a las leyes de protección de datos de la región (como LGPD en Brasil, Ley 29733 en Perú o Ley 1581 en Colombia), le pedimos su consentimiento para las cookies que no son necesarias.',
      },
    },
    categories: {
      preferences: ['Preferencias', 'Recordar las obras que ya ha visto para la próxima visita.'],
      analytics: ['Analítica', 'Medición de visitas. Actualmente no hay ninguna herramienta instalada.'],
      marketing: ['Publicidad', 'Anuncios o contenido de terceros. Actualmente no usamos ninguno.'],
    },
    label: 'Consentimiento de cookies',
    region: 'Región',
    policy: 'Política de privacidad y cookies',
    gpc: 'Detectamos la señal Global Privacy Control: la publicidad queda desactivada.',
    necessary: ['Necesarias', 'Guardar esta elección. Siempre activas.'],
    acceptAll: 'Aceptar todas',
    doNotSell: 'No vender ni compartir mi información',
    reject: 'Rechazar',
    saveChoice: 'Guardar selección',
    configure: 'Configurar',
  },
  en: {
    regions: {
      eu: {
        name: 'European Union',
        title: 'Your privacy (GDPR · EU)',
        text: 'We use the storage required for the site to work. Only with your consent will we save your progress or enable analytics and advertising. You can accept, reject or customize, and change your mind at any time.',
      },
      us: {
        name: 'United States',
        title: 'Privacy notice (US · CCPA/CPRA)',
        text: 'We use cookies and local storage. You have the right to know what is collected and to opt out of the sale or sharing of your personal information.',
      },
      latam: {
        name: 'Latin America',
        title: 'Your privacy (Latin America)',
        text: 'Under the data protection laws of the region (such as LGPD in Brazil, Law 29733 in Peru or Law 1581 in Colombia), we ask for your consent for cookies that are not necessary.',
      },
    },
    categories: {
      preferences: ['Preferences', 'Remember the works you have already seen for your next visit.'],
      analytics: ['Analytics', 'Visit measurement. No tool is currently installed.'],
      marketing: ['Advertising', 'Third-party ads or content. We currently use none.'],
    },
    label: 'Cookie consent',
    region: 'Region',
    policy: 'Privacy and cookie policy',
    gpc: 'We detected the Global Privacy Control signal: advertising is turned off.',
    necessary: ['Necessary', 'Save this choice. Always on.'],
    acceptAll: 'Accept all',
    doNotSell: 'Do not sell or share my information',
    reject: 'Reject',
    saveChoice: 'Save selection',
    configure: 'Customize',
  },
};

export default function CookieBanner() {
  const { open, saved, region, setRegion, save } = useConsent();
  const [configure, setConfigure] = useState(false);
  const t = texts[useLang((s) => s.lang)];
  const [choices, setChoices] = useState<Choices>({ preferences: false, analytics: false, marketing: false });

  useEffect(() => {
    if (!open) return;
    // En la UE y Latinoamérica nada viene marcado; en EE. UU. el régimen es de exclusión.
    const optOut = region === 'us';
    setChoices(saved?.choices ?? { preferences: optOut, analytics: optOut, marketing: optOut && !gpc() });
  }, [open, region, saved]);

  if (!open) return null;
  const all = (value: boolean): Choices => ({ preferences: value, analytics: value, marketing: value && !gpc() });

  return (
    <section className="cookies" role="dialog" aria-label={t.label}>
      <div className="cookies-head">
        <h2>{t.regions[region].title}</h2>
        <label>
          {t.region}
          <select value={region} onChange={(e) => setRegion(e.target.value as Region)}>
            {(['latam', 'us', 'eu'] as const).map((r) => <option key={r} value={r}>{t.regions[r].name}</option>)}
          </select>
        </label>
      </div>
      <p>{t.regions[region].text} <a href="#/privacidad">{t.policy}</a>.</p>
      {gpc() && <p className="meta">{t.gpc}</p>}

      {configure && (
        <ul>
          <li>
            <input type="checkbox" checked disabled id="c-necessary" />
            <label htmlFor="c-necessary"><strong>{t.necessary[0]}</strong> {t.necessary[1]}</label>
          </li>
          {(['preferences', 'analytics', 'marketing'] as const).map((key) => (
            <li key={key}>
              <input
                type="checkbox"
                id={`c-${key}`}
                checked={choices[key]}
                disabled={key === 'marketing' && gpc()}
                onChange={(e) => setChoices({ ...choices, [key]: e.target.checked })}
              />
              <label htmlFor={`c-${key}`}><strong>{t.categories[key][0]}</strong> {t.categories[key][1]}</label>
            </li>
          ))}
        </ul>
      )}

      <div className="row">
        <button className="choice" onClick={() => save(all(true))}>{t.acceptAll}</button>
        <button className="choice" onClick={() => save(all(false))}>
          {region === 'us' ? t.doNotSell : t.reject}
        </button>
        {configure
          ? <button onClick={() => save(choices)}>{t.saveChoice}</button>
          : <button onClick={() => setConfigure(true)}>{t.configure}</button>}
      </div>
    </section>
  );
}
