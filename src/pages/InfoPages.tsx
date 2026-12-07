import type { ReactNode } from 'react';
import { TOTAL, rooms, useCatalog } from '../data';
import { BRAND, useLang } from '../i18n';
import { useConsent } from '../consent';

/** Datos del titular: completar antes de publicar. */
const OWNER = '[Nombre o razón social del titular]';
const CONTACT = '[correo de contacto]';

function Help() {
  return (
    <>
      <h1>Ayuda</h1>
      <h2>Cómo recorrer el museo</h2>
      <ul>
        <li>Pulse <b>Iniciar recorrido</b> y después las puertas de la entrada.</li>
        <li><b>Avanzar</b> camina por el pasillo y <b>Atrás</b> retrocede; <b>Izquierda</b> y <b>Derecha</b> le ponen frente a un cuadro.</li>
        <li>Pulse cualquier cuadro para leer su ficha y ampliarlo.</li>
        <li>Arrastre con el ratón o el dedo para mirar alrededor.</li>
        <li>Teclado: flechas o W A S D para moverse, Intro para abrir la ficha, M para el plano, Esc para cerrar.</li>
        <li>La rueda del ratón también avanza y retrocede. Pulsar en el suelo le lleva a ese punto.</li>
      </ul>
      <h2>La guía de visita</h2>
      <p>Arriba verá en qué sala está, cuántas obras ha visto y cuántas faltan. Una obra cuenta como vista cuando se detiene frente a ella o abre su ficha. En el <b>Plano</b> puede saltar a cualquier sala u obra pendiente.</p>
      <h2>Si algo no se ve bien</h2>
      <p>Use una versión reciente de Chrome, Edge, Firefox o Safari con la aceleración gráfica activada. Sin 3D, el museo se muestra como galería.</p>
    </>
  );
}

function About() {
  return (
    <>
      <h1>Quiénes somos</h1>
      <p>{BRAND} es una pinacoteca en línea que reúne {TOTAL} pinturas en {rooms.length} salas, desde los primitivos flamencos hasta el arte contemporáneo, para recorrerlas como en un museo europeo, desde cualquier lugar y sin colas.</p>
      <h2>Nuestras salas</h2>
      <ul>{rooms.map((r) => <li key={r.id}><b>{r.name}.</b> {r.subtitle}.</li>)}</ul>
      <h2>Imágenes y reseñas</h2>
      <p>Las reproducciones se muestran en formato panorámico 16:9, por lo que algunas obras aparecen recortadas respecto al original. Las colecciones citadas conservan las obras; este sitio no está afiliado a ellas. Las reseñas son textos divulgativos y se indica cuando una atribución está por confirmar.</p>
      <p>Responsable del proyecto: {OWNER}. Contacto: {CONTACT}.</p>
    </>
  );
}

function Terms() {
  return (
    <>
      <h1>Términos y condiciones</h1>
      <h2>1. Titular y objeto</h2>
      <p>El sitio es operado por {OWNER} y ofrece una visita virtual de carácter cultural y educativo. Al usarlo, usted acepta estos términos.</p>
      <h2>2. Uso permitido</h2>
      <p>Puede navegar y compartir el sitio para fines personales y educativos. No está permitido extraer masivamente su contenido, alterar su funcionamiento ni presentarlo como propio.</p>
      <h2>3. Propiedad intelectual</h2>
      <p>Muchas de las pinturas están en dominio público; las fotografías y las obras contemporáneas pueden estar sujetas a derechos de sus titulares. El diseño y los textos del sitio pertenecen a su titular. Si usted es titular de derechos y desea que se retire una obra, escriba a {CONTACT}.</p>
      <h2>4. Exactitud y disponibilidad</h2>
      <p>La información se ofrece con fines divulgativos y puede contener errores. El servicio se presta «tal cual», sin garantía de disponibilidad continua.</p>
      <h2>5. Cambios y legislación</h2>
      <p>Podremos actualizar estos términos publicando la nueva versión aquí. Se aplica la legislación del domicilio del titular, sin perjuicio de los derechos imperativos del consumidor en su país.</p>
    </>
  );
}

function Privacy() {
  const reopen = useConsent((s) => s.reopen);
  return (
    <>
      <h1>Privacidad y cookies</h1>
      <p>Responsable del tratamiento: {OWNER} ({CONTACT}).</p>
      <h2>Qué guardamos</h2>
      <p>Este sitio no pide registro ni envía datos a terceros. Usa el almacenamiento local de su navegador:</p>
      <ul>
        <li><code>museo-consent</code> (necesario): su elección de cookies. Se vuelve a preguntar a los 12 meses.</li>
        <li><code>museo-lang</code> (necesario): el idioma, solo si usted lo cambia.</li>
        <li><code>museo-progress</code> (preferencias, solo si lo acepta): las obras que ya ha visto.</li>
      </ul>
      <p>El servidor que aloja el sitio puede registrar datos técnicos (dirección IP, navegador, fecha) por seguridad.</p>
      <h2>Sus derechos</h2>
      <ul>
        <li><b>Unión Europea (RGPD):</b> acceso, rectificación, supresión, oposición, limitación, portabilidad, retirar el consentimiento y reclamar ante su autoridad de control.</li>
        <li><b>Estados Unidos (CCPA/CPRA y leyes estatales):</b> saber, borrar, corregir, excluirse de la venta o uso compartido y no ser discriminado por ello. Respetamos la señal Global Privacy Control.</li>
        <li><b>Latinoamérica:</b> acceso, rectificación, cancelación y oposición (ARCO), revocación del consentimiento y reclamo ante la autoridad de su país.</li>
      </ul>
      <p><button className="cta" onClick={reopen}>Cambiar mis preferencias de cookies</button></p>
    </>
  );
}

function HelpEn() {
  return (
    <>
      <h1>Help</h1>
      <h2>How to walk through the museum</h2>
      <ul>
        <li>Click <b>Start the tour</b> and then the entrance doors.</li>
        <li><b>Forward</b> walks along the corridor and <b>Back</b> steps back; <b>Left</b> and <b>Right</b> put you in front of a painting.</li>
        <li>Click any painting to read about it and enlarge it.</li>
        <li>Drag with the mouse or your finger to look around.</li>
        <li>Keyboard: arrows or W A S D to move, Enter to open the details, M for the map, Esc to close.</li>
        <li>The mouse wheel also moves forward and back. Clicking the floor takes you to that spot.</li>
      </ul>
      <h2>The visit guide</h2>
      <p>At the top you can see which room you are in, how many works you have seen and how many are left. A work counts as seen when you stop in front of it or open its details. From the <b>Map</b> you can jump to any room or pending work.</p>
      <h2>If something looks wrong</h2>
      <p>Use a recent version of Chrome, Edge, Firefox or Safari with hardware acceleration enabled. Without 3D, the museum is shown as a gallery.</p>
    </>
  );
}

function AboutEn() {
  const { rooms } = useCatalog();
  return (
    <>
      <h1>About us</h1>
      <p>{BRAND} is an online picture gallery that brings together {TOTAL} paintings in {rooms.length} rooms, from early Netherlandish painting to contemporary art, to be walked through like a European museum, from anywhere and without queues.</p>
      <h2>Our rooms</h2>
      <ul>{rooms.map((r) => <li key={r.id}><b>{r.name}.</b> {r.subtitle}.</li>)}</ul>
      <h2>Images and texts</h2>
      <p>Reproductions are shown in a 16:9 panoramic format, so some works appear cropped compared with the original. The collections cited keep the works; this site is not affiliated with them. The texts are written for general readers, and we say so when an attribution is still to be confirmed.</p>
      <p>Project owner: {OWNER}. Contact: {CONTACT}.</p>
    </>
  );
}

function TermsEn() {
  return (
    <>
      <h1>Terms and conditions</h1>
      <h2>1. Owner and purpose</h2>
      <p>The site is operated by {OWNER} and offers a virtual visit for cultural and educational purposes. By using it, you accept these terms.</p>
      <h2>2. Permitted use</h2>
      <p>You may browse and share the site for personal and educational purposes. You may not mass-extract its content, tamper with its operation or present it as your own.</p>
      <h2>3. Intellectual property</h2>
      <p>Many of the paintings are in the public domain; photographs and contemporary works may be subject to the rights of their holders. The design and texts of the site belong to its owner. If you hold rights and want a work removed, write to {CONTACT}.</p>
      <h2>4. Accuracy and availability</h2>
      <p>Information is provided for general interest and may contain errors. The service is provided "as is", with no guarantee of continuous availability.</p>
      <h2>5. Changes and governing law</h2>
      <p>We may update these terms by publishing the new version here. The law of the owner's domicile applies, without prejudice to the mandatory consumer rights in your country.</p>
    </>
  );
}

function PrivacyEn() {
  const reopen = useConsent((s) => s.reopen);
  return (
    <>
      <h1>Privacy and cookies</h1>
      <p>Data controller: {OWNER} ({CONTACT}).</p>
      <h2>What we store</h2>
      <p>This site asks for no registration and sends no data to third parties. It uses your browser's local storage:</p>
      <ul>
        <li><code>museo-consent</code> (necessary): your cookie choice. We ask again after 12 months.</li>
        <li><code>museo-lang</code> (necessary): the language, only if you change it.</li>
        <li><code>museo-progress</code> (preferences, only if you accept): the works you have already seen.</li>
      </ul>
      <p>The server hosting the site may log technical data (IP address, browser, date) for security.</p>
      <h2>Your rights</h2>
      <ul>
        <li><b>European Union (GDPR):</b> access, rectification, erasure, objection, restriction, portability, withdrawal of consent and complaint to your supervisory authority.</li>
        <li><b>United States (CCPA/CPRA and state laws):</b> know, delete, correct, opt out of sale or sharing and not be discriminated against for it. We honor the Global Privacy Control signal.</li>
        <li><b>Latin America:</b> access, rectification, cancellation and objection (ARCO), withdrawal of consent and complaint to the authority in your country.</li>
      </ul>
      <p><button className="cta" onClick={reopen}>Change my cookie preferences</button></p>
    </>
  );
}

/** Elige la versión según el idioma. */
function localized(Es: () => ReactNode, En: () => ReactNode) {
  return function Localized() {
    return useLang((s) => s.lang) === 'en' ? <En /> : <Es />;
  };
}

export const pages: Record<string, () => ReactNode> = {
  ayuda: localized(Help, HelpEn),
  'quienes-somos': localized(About, AboutEn),
  terminos: localized(Terms, TermsEn),
  privacidad: localized(Privacy, PrivacyEn),
};
