import { useLang, type Lang } from '../i18n';
import catalog from './catalog.json';
import english from './en.json';

export interface Artist { name: string; life: string; country: string; bio: string }
export interface Painting {
  id: string; index: number; room: number; title: string; year: string; style: string;
  medium: string; collection: string; text: string; unverified?: boolean;
  artist: Artist; wallUrl: string; fullUrl: string;
}
export interface Room { id: string; name: string; subtitle: string; wall: string; trim: string; paintings: Painting[] }

const urls = import.meta.glob('../../assets/pictures/pictures_webp/*/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;
const url = (size: 'wall' | 'full', id: string) => urls[`../../assets/pictures/pictures_webp/${size}/${id}.webp`];

/** Fechas, técnicas, estilos, países: lo que no está en la tabla es igual en ambos idiomas. */
const terms = english.terms as Record<string, string>;
const names = english.artistNames as Record<string, string>;
const bios = english.bios as Record<string, string>;
const roomTexts = english.rooms as Record<string, string[]>;
const works = english.paintings as Record<string, string[]>;

function build(lang: Lang) {
  const en = lang === 'en';
  const term = (value: string) => (en ? terms[value] ?? value : value);
  const artists = Object.fromEntries(Object.entries(catalog.artists as Record<string, Artist>).map(([key, a]) => [key, {
    name: en ? names[key] ?? a.name : a.name,
    life: term(a.life),
    country: term(a.country),
    bio: en ? bios[key] : a.bio,
  }]));

  const rooms: Room[] = catalog.rooms.map((r) => ({
    ...r,
    name: en ? roomTexts[r.id][0] : r.name,
    subtitle: en ? roomTexts[r.id][1] : r.subtitle,
    paintings: [],
  }));
  const paintings: Painting[] = [];

  rooms.forEach((room, roomIndex) => {
    for (const p of catalog.paintings.filter((x) => x.room === room.id)) {
      const painting: Painting = {
        ...p,
        title: en ? works[p.id][0] : p.title,
        text: en ? works[p.id][1] : p.text,
        year: term(p.year),
        style: term(p.style),
        medium: term(p.medium),
        collection: term(p.collection),
        room: roomIndex,
        index: paintings.length,
        artist: artists[p.artist],
        wallUrl: url('wall', p.id),
        fullUrl: url('full', p.id),
      };
      paintings.push(painting);
      room.paintings.push(painting);
    }
  });
  return { rooms, paintings };
}

const catalogs = { es: build('es'), en: build('en') };

/** Estructura del museo (ids, orden, posiciones). Para textos visibles use useCatalog(). */
export const { rooms, paintings } = catalogs.es;

/** Salas y obras en el idioma elegido; comparten orden e índices con la estructura. */
export const useCatalog = () => catalogs[useLang((s) => s.lang)];

export const TOTAL = paintings.length;
export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
