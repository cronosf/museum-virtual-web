/** Salas: muros tapizados, bóveda con claraboya, cornisas, portadas de mármol y parquet pulido. */
import { memo, useEffect, useMemo } from 'react';
import { type ThreeEvent } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { roman, rooms } from '../../data';
import { useTour } from '../../store';
import { DOOR_HEIGHT, DOOR_WIDTH, HEIGHT, WALL, WIDTH, nearestStation, paintingZ, roomLength, roomStart, PAINTING_H, PAINTING_W, PAINTING_Y } from '../layout';
import { LIGHT_RANGE, coveLight, floorLight, wallLight } from './bake';
import { Builder, extrude, flutedShaft, lathe, litPlane, type P2 } from './geometry';
import { useMaterials, type Materials } from './materials';
import { signTexture, useDrawnTexture } from './textures';
import { useCatalog } from '../../data';
import { useT } from '../../i18n';

const RISE = 1.15; // altura de la bóveda
const SKY = 1.9; // semiancho de la claraboya
const TOP = HEIGHT + RISE;
const DAMASK_ROOMS = [0, 1, 4, 5];
const intensity = Math.PI * LIGHT_RANGE;

const plane = new THREE.PlaneGeometry(1, 1);
const shaft = flutedShaft(3.15, 0.17, 0.145);
const columnBase = lathe([[0, 0], [0.23, 0], [0.23, 0.06], [0.2, 0.09], [0.215, 0.13], [0.17, 0.17]]);
const capital = lathe([[0.145, 0], [0.17, 0.04], [0.16, 0.07], [0.22, 0.16], [0, 0.16]]);
const rod = new THREE.CylinderGeometry(0.012, 0.012, 1, 6);
const lampBody = new THREE.CylinderGeometry(0.055, 0.075, 0.2, 14);
const lens = new THREE.CircleGeometry(0.06, 14);

/** Punto de la bóveda: t = 0 en la cornisa, t = 1 en la claraboya. */
const cove = (t: number, side: number): P2 => [
  side * (SKY + (WIDTH / 2 - SKY) * Math.cos((t * Math.PI) / 2)),
  HEIGHT + RISE * Math.sin((t * Math.PI) / 2),
];

function coveSurface(side: number, length: number) {
  const steps = 14;
  const position: number[] = [], uv: number[] = [], uv1: number[] = [], index: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const [x, y] = cove(i / steps, side);
    for (const z of [0, -length]) {
      position.push(x, y, z);
      uv.push(z / 2, i / steps);
      uv1.push(0.5, i / steps);
    }
  }
  for (let i = 0; i < steps; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('uv1', new THREE.Float32BufferAttribute(uv1, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Testero con la forma completa de la sala (incluida la bóveda) y, si procede, el vano. */
function endWall(open: boolean, tile: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-WIDTH / 2, 0);
  if (open) {
    shape.lineTo(-DOOR_WIDTH / 2, 0);
    shape.lineTo(-DOOR_WIDTH / 2, DOOR_HEIGHT);
    shape.lineTo(DOOR_WIDTH / 2, DOOR_HEIGHT);
    shape.lineTo(DOOR_WIDTH / 2, 0);
  }
  shape.lineTo(WIDTH / 2, 0);
  for (let i = 0; i <= 10; i++) shape.lineTo(...cove(i / 10, 1));
  for (let i = 10; i >= 0; i--) shape.lineTo(...cove(i / 10, -1));
  const geometry = new THREE.ShapeGeometry(shape);
  const uv = geometry.attributes.uv;
  const uv1 = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i), y = uv.getY(i);
    uv1[i * 2] = x / WIDTH + 0.5;
    uv1[i * 2 + 1] = Math.min(1, y / TOP);
    uv.setXY(i, x / tile, y / tile);
  }
  geometry.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
  return geometry;
}

/** Portada clásica sobre un testero. `dir` apunta hacia la sala desde la que se ve. */
function portal(b: Builder, m: Materials, z: number, dir: 1 | -1) {
  const at = (x: number, y: number, depth: number): [number, number, number] => [x, y, z + dir * depth];
  for (const s of [-1, 1]) {
    // jambas molduradas
    b.box(m.marble, [0.28, DOOR_HEIGHT, 0.07], at(s * (DOOR_WIDTH / 2 + 0.14), DOOR_HEIGHT / 2, 0.035), 1.4);
    b.box(m.marble, [0.07, DOOR_HEIGHT, 0.13], at(s * (DOOR_WIDTH / 2 + 0.05), DOOR_HEIGHT / 2, 0.065), 1.4);
    // columna exenta sobre plinto
    const x = s * (DOOR_WIDTH / 2 + 0.62);
    b.box(m.darkMarble, [0.52, 0.42, 0.52], at(x, 0.21, 0.34), 1);
    b.add(m.marble, columnBase, { at: at(x, 0.42, 0.34) });
    b.add(m.marble, shaft, { at: at(x, 0.58, 0.34) });
    b.add(m.marble, capital, { at: at(x, 3.73, 0.34) });
    b.box(m.marble, [0.5, 0.09, 0.5], at(x, 3.92, 0.34), 1);
    // busto en la esquina
    const corner = s * (WIDTH / 2 - 0.62);
    b.box(m.darkMarble, [0.5, 0.1, 0.5], at(corner, 0.05, 0.55), 1);
    b.box(m.marble, [0.38, 1.12, 0.38], at(corner, 0.66, 0.55), 1);
    b.box(m.marble, [0.48, 0.08, 0.48], at(corner, 1.26, 0.55), 1);
    b.add(m.indoorBust, m.bust, { at: at(corner, 1.3, 0.55), scale: [0.72, 0.72, 0.72], rot: [0, (dir === 1 ? 0 : Math.PI) - s * dir * 0.5, 0] });
  }
  // entablamento, cornisa y frontón
  const width = DOOR_WIDTH + 1.85;
  b.box(m.marble, [width, 0.66, 0.6], at(0, 4.3, 0.3), 1.4);
  b.box(m.stucco, [width + 0.18, 0.07, 0.69], at(0, 4.66, 0.345), 1);
  b.box(m.stucco, [width + 0.32, 0.07, 0.76], at(0, 4.73, 0.38), 1);
  for (let x = -width / 2 + 0.1; x <= width / 2 - 0.1; x += 0.14) {
    b.box(m.stucco, [0.07, 0.07, 0.05], at(x, 3.99, 0.625), 1);
  }
  const half = width / 2 + 0.14;
  const pediment = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, 0.68)]);
  b.add(m.marble, new THREE.ExtrudeGeometry(pediment, { depth: 0.4, bevelEnabled: false }), {
    at: at(0, 4.765, dir === 1 ? 0.05 : 0.45), tile: 1.4,
  });
  for (const s of [-1, 1]) {
    const angle = Math.atan2(0.68, half);
    b.box(m.stucco, [Math.hypot(half, 0.68), 0.07, 0.52], at((s * half) / 2, 5.14, 0.26), 1, [0, 0, -s * angle]);
  }
}

function build(index: number, m: Materials) {
  const length = roomLength(index);
  const start = roomStart(index) - WALL / 2;
  const end = roomStart(index) - length + WALL / 2;
  const span = start - end;
  const last = index === rooms.length - 1;
  const middle = (start + end) / 2;
  const b = new Builder();

  for (const s of [-1, 1]) {
    const x = s * (WIDTH / 2);
    const profile = (points: P2[]): P2[] => points.map(([d, y]) => [x - s * d, y]);
    // cornisa
    b.add(m.stucco, extrude(profile([[0, 4.5], [0.05, 4.5], [0.06, 4.62], [0.1, 4.64], [0.13, 4.76], [0.24, 4.86], [0.25, 4.97], [0.31, 5.0], [0.35, 5.13], [0.35, HEIGHT], [0, HEIGHT]]), span), { at: [0, 0, start] });
    for (let z = start - 0.12; z > end + 0.08; z -= 0.17) b.box(m.stucco, [0.08, 0.09, 0.09], [x - s * 0.15, 4.72, z], 1);
    // zócalo de mármol oscuro y riel dorado
    b.add(m.darkMarble, extrude(profile([[0, 0], [0.09, 0], [0.09, 0.3], [0.06, 0.33], [0.07, 0.37], [0.025, 0.42], [0, 0.42]]), span), { at: [0, 0, start], tile: 1.6 });
    b.box(m.brass, [0.03, 0.035, span], [x - s * 0.015, 4.25, middle]);
    // focos sobre cada obra
    rooms[index].paintings.forEach((p, order) => {
      if ((order % 2 === 0 ? -1 : 1) !== s) return;
      const z = paintingZ(p);
      b.add(m.black, rod, { at: [x - s * 0.6, 5.1, z], rot: [0, 0, Math.PI / 2], scale: [1, 0.55, 1] });
      b.add(m.black, lampBody, { at: [x - s * 0.9, 5.04, z], rot: [0, 0, -s * 0.7] });
      b.add(m.lamp, lens, { at: [x - s * 0.835, 4.962, z], rot: [Math.PI / 2, s * 0.7, 0] });
    });
    // linterna de la claraboya
    b.box(m.stucco, [0.12, 0.5, span], [s * (SKY + 0.04), TOP + 0.2, middle]);
    b.box(m.stucco, [0.26, 0.09, span], [s * (SKY - 0.02), TOP, middle]);
  }

  // retícula de la claraboya y arcos fajones
  for (const x of [-SKY / 2, 0, SKY / 2]) b.box(m.iron, [0.035, 0.05, span], [x, TOP + 0.4, middle]);
  for (let z = start - 0.5; z > end; z -= 1.05) b.box(m.iron, [SKY * 2, 0.045, 0.035], [0, TOP + 0.41, z]);
  for (let z = start - 2.9; z > end + 1.2; z -= 4.2) {
    for (const s of [-1, 1]) {
      const outer = Array.from({ length: 13 }, (_, i) => cove(i / 12, s));
      const inner = outer.map(([x, y]): P2 => [x - s * 0.07, y - 0.13]).reverse();
      b.add(m.stucco, extrude([...outer, ...inner], 0.3), { at: [0, 0, z + 0.15] });
    }
    b.box(m.stucco, [SKY * 2, 0.16, 0.3], [0, TOP - 0.03, z]);
  }

  // vano: intradós de mármol y umbral (el de la sala I queda en la fachada)
  const door = roomStart(index);
  for (const s of [-1, 1]) b.box(m.marble, [0.06, DOOR_HEIGHT, WALL], [s * (DOOR_WIDTH / 2 - 0.03), DOOR_HEIGHT / 2, door], 1.4);
  b.box(m.marble, [DOOR_WIDTH, 0.06, WALL], [0, DOOR_HEIGHT - 0.03, door], 1.4);
  b.box(m.darkMarble, [DOOR_WIDTH, 0.012, WALL + 0.04], [0, 0.004, door], 1);

  portal(b, m, start, -1);
  if (!last) portal(b, m, end, 1);
  else {
    b.box(m.darkMarble, [4.6, 3.4, 0.08], [0, 2.2, end + 0.04], 1.6);
    for (const [w, h, x, y] of [[4.8, 0.09, 0, 3.92], [4.8, 0.09, 0, 0.48], [0.09, 3.53, -2.35, 2.2], [0.09, 3.53, 2.35, 2.2]]) {
      b.box(m.brass, [w, h, 0.12], [x, y, end + 0.07]);
    }
  }
  return { parts: b.build(), length: span, start, end, middle, last };
}

export const Room = memo(function Room({ index }: { index: number }) {
  const m = useMaterials();
  const room = rooms[index];
  const data = useMemo(() => build(index, m), [index, m]);
  const { length, start, end, middle, last } = data;

  const surfaces = useMemo(() => {
    const damask = DAMASK_ROOMS.includes(index);
    const tile = damask ? 0.9 : 2.2;
    const pattern = (damask ? m.damask : m.plain).clone();
    if (damask) pattern.repeat.set(1, 2 / 3);
    const wall = (light: THREE.Texture) =>
      new THREE.MeshBasicMaterial({ color: room.wall, map: pattern, lightMap: light, lightMapIntensity: intensity * (damask ? 1.12 : 1.3) });
    const art = { y: PAINTING_Y, w: PAINTING_W + 0.4, h: PAINTING_H + 0.4 };
    const sides = [-1, 1].map((s) => {
      // Posición de cada obra medida desde el borde izquierdo del plano del muro.
      const centers = room.paintings.filter((_, i) => (i % 2 === 0 ? -1 : 1) === s).map((p) => s * (paintingZ(p) - middle) + length / 2);
      return wall(wallLight(length, HEIGHT, centers, art));
    });
    const ends = wall(wallLight(WIDTH, TOP, [], art));
    const cover = new THREE.MeshBasicMaterial({ color: '#e9e3d5', lightMap: coveLight(), lightMapIntensity: intensity, side: THREE.DoubleSide });
    return {
      sides, ends, cover, pattern,
      sideGeometry: litPlane(length, HEIGHT, tile),
      doorGeometry: endWall(true, tile),
      solidGeometry: endWall(false, tile),
      coves: [coveSurface(-1, length), coveSurface(1, length)],
    };
  }, [index, m]);

  useEffect(() => () => {
    data.parts.forEach((p) => p.geometry.dispose());
    const s = surfaces;
    [...s.sides, s.ends, s.cover].forEach((x) => { x.lightMap?.dispose(); x.dispose(); });
    s.pattern.dispose();
    [s.sideGeometry, s.doorGeometry, s.solidGeometry, ...s.coves].forEach((g) => g.dispose());
  }, [data, surfaces]);

  const next = rooms[index + 1];
  const t = useT();
  const texts = useCatalog().rooms;
  const sign = useDrawnTexture(() => signTexture(`${t.room} ${roman[index]} · ${texts[index].name}`, texts[index].subtitle, '#17130f', '#e8cd8d'), [index, texts]);
  const nextSign = useDrawnTexture(
    () => (next
      ? signTexture(`${t.room} ${roman[index + 1]} · ${texts[index + 1].name}`, texts[index + 1].subtitle, '#17130f', '#e8cd8d')
      : signTexture(t.endOfTour, t.thanks, '#17130f', '#e8cd8d')),
    [index, texts],
  );

  const finish = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || !last) return;
    e.stopPropagation();
    useTour.getState().set({ summaryOpen: true });
  };

  return (
    <group>
      {data.parts.map((p, i) => <mesh key={i} geometry={p.geometry} material={p.material} />)}
      {[-1, 1].map((s, i) => (
        <mesh key={s} geometry={surfaces.sideGeometry} material={surfaces.sides[i]} rotation-y={(-s * Math.PI) / 2} position={[(s * WIDTH) / 2, HEIGHT / 2, middle]} />
      ))}
      {surfaces.coves.map((g, i) => <mesh key={i} geometry={g} material={surfaces.cover} position={[0, 0, start]} />)}
      <mesh geometry={plane} material={m.glass} rotation-x={Math.PI / 2} position={[0, TOP + 0.45, middle]} scale={[SKY * 2, length, 1]} />
      <mesh geometry={surfaces.doorGeometry} material={surfaces.ends} position={[0, 0, start]} rotation-y={Math.PI} />
      <mesh geometry={last ? surfaces.solidGeometry : surfaces.doorGeometry} material={surfaces.ends} position={[0, 0, end]} />

      {sign && index > 0 && (
        <mesh geometry={plane} position={[0, 4.3, start - 0.61]} rotation-y={Math.PI} scale={[3.3, 0.62, 1]}>
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
      )}
      {nextSign && (
        <mesh geometry={plane} position={last ? [0, 2.3, end + 0.12] : [0, 4.3, end + 0.61]} scale={last ? [3.6, 0.68, 1] : [3.3, 0.62, 1]} onClick={finish}>
          <meshBasicMaterial map={nextSign} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
});

const mobile = window.matchMedia('(pointer: coarse)').matches;

/** Un único suelo para todo el museo: un solo cálculo de reflejos. */
export function Floor() {
  const m = useMaterials();
  const length = -roomStart(rooms.length - 1) + roomLength(rooms.length - 1);
  const geometry = useMemo(() => litPlane(WIDTH, length, 2.2), [length]);
  const light = useMemo(() => floorLight(WIDTH, length), [length]);
  useEffect(() => () => { geometry.dispose(); light.dispose(); }, [geometry, light]);

  const click = (e: ThreeEvent<MouseEvent>) => {
    const s = useTour.getState();
    if (e.delta > 8 || s.phase !== 'inside' || s.focus) return;
    e.stopPropagation();
    let room = 0;
    while (room < rooms.length - 1 && e.point.z < roomStart(room + 1)) room++;
    if (room === s.room) s.walkTo(nearestStation(room, e.point.z - 2));
    else s.goRoom(room);
  };

  return (
    <mesh geometry={geometry} rotation-x={-Math.PI / 2} position={[0, 0, -length / 2]} onClick={click}>
      <MeshReflectorMaterial
        map={m.tex['parquet-color']}
        normalMap={m.tex['parquet-normal']}
        roughnessMap={m.tex['parquet-rough']}
        color="#cdb7a3"
        roughness={0.55}
        envMap={m.indoor}
        envMapIntensity={0.12}
        lightMap={light}
        lightMapIntensity={intensity * 0.92}
        resolution={mobile ? 512 : 1024}
        blur={[420, 160]}
        mixBlur={3}
        mixStrength={1.1}
        mirror={0.2}
      />
    </mesh>
  );
}

/** Puertas de la entrada vistas desde dentro, ya cerradas. */
export function ClosedDoors() {
  const m = useMaterials();
  const w = DOOR_WIDTH / 2;
  return (
    <group position={[0, 0, -0.12]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[(s * w) / 2, DOOR_HEIGHT / 2, 0]}>
          <mesh material={m.wood}><boxGeometry args={[w - 0.015, DOOR_HEIGHT, 0.1]} /></mesh>
          {[1.15, 0, -1.15].map((y) => (
            <mesh key={y} material={m.wood} position={[0, y, -0.07]}><boxGeometry args={[w - 0.34, 0.88, 0.06]} /></mesh>
          ))}
          <mesh material={m.brass} position={[-s * (w / 2 - 0.13), -0.45, -0.11]}><boxGeometry args={[0.05, 0.36, 0.05]} /></mesh>
        </group>
      ))}
    </group>
  );
}
