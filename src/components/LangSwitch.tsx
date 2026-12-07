import { useLang, useT, type Lang } from '../i18n';

const options: { lang: Lang; name: string }[] = [
  { lang: 'es', name: 'Español' },
  { lang: 'en', name: 'English' },
];

export default function LangSwitch() {
  const { lang, setLang } = useLang();
  const t = useT();
  return (
    <div className="lang" role="group" aria-label={t.language}>
      {options.map((o) => (
        <button key={o.lang} className={lang === o.lang ? 'on' : ''} aria-pressed={lang === o.lang} lang={o.lang} title={o.name} onClick={() => setLang(o.lang)}>
          {o.lang.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
