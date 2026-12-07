/** Geometría del museo: salas en línea recta a lo largo del eje -Z. */
import { rooms, type Painting } from '../data';

export const WIDTH = 8;
export const HEIGHT = 5.2;
export const DOOR_WIDTH = 2.8;
export const DOOR_HEIGHT = 3.8;
export const WALL = 0.5; // grosor de los muros entre salas
export const EYE = 1.75;
export const PAINTING_W = 2.6;
export const PAINTING_H = PAINTING_W * (9 / 16);
export const PAINTING_Y = 2.2;
export const FRAME = 0.235; // anchura máxima del marco
const FIRST = 6.2; // distancia de la puerta al primer cuadro
const SPACING = 4.2;
const AFTER = 4.2;

export const stationCount = (room: number) => Math.ceil(rooms[room].paintings.length / 2);
export const roomLength = (room: number) => FIRST + (stationCount(room) - 1) * SPACING + AFTER;
export const roomStart = (room: number) => {
  let z = 0;
  for (let i = 0; i < room; i++) z -= roomLength(i);
  return z;
};
export const stationZ = (room: number, station: number) => roomStart(room) - FIRST - station * SPACING;
export const nearestStation = (room: number, z: number) =>
  Math.min(stationCount(room) - 1, Math.max(0, Math.round((roomStart(room) - FIRST - z) / SPACING)));

/** Los cuadros alternan izquierda / derecha: dos por tramo. */
export function stationOf(painting: Painting) {
  const order = rooms[painting.room].paintings.indexOf(painting);
  return { station: Math.floor(order / 2), side: (order % 2 === 0 ? 'left' : 'right') as 'left' | 'right' };
}
export const paintingZ = (painting: Painting) => stationZ(painting.room, stationOf(painting).station);
export const paintingAt = (room: number, station: number, side: 'left' | 'right') =>
  rooms[room].paintings[station * 2 + (side === 'left' ? 0 : 1)] as Painting | undefined;
