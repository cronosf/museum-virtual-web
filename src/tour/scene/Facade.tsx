/** Fachada neoclásica al estilo de las grandes pinacotecas europeas, con sol, sombras y cielo. */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useTour } from '../../store';
import { DOOR_HEIGHT, DOOR_WIDTH } from '../layout';
import { Builder, flutedShaft, lathe, type P2 } from './geometry';
import { SKY_ROTATION, SUN, useMaterials, type Materials } from './materials';
import { carvedText } from './bake';
import { BRAND, useT } from '../../i18n';
import { SERIF, useDrawnTexture } from './textures';

const GROUND = -0.9;
const unit = new THREE.BoxGeometry(1, 1, 1);
const plane = new THREE.PlaneGeometry(1, 1);

const doric = flutedShaft(6.7, 0.52, 0.42);
const echinus = lathe([[0.42, 0], [0.45, 0.06], [0.43, 0.08], [0.62, 0.25], [0, 0.25]], 28);
const ionic = flutedShaft(2.85, 0.19, 0.16, 16);
const ionicBase = lathe([[0, 0], [0.27, 0], [0.27, 0.07], [0.22, 0.12], [0.24, 0.17], [0.19, 0.2]]);
const volute = new THREE.CylinderGeometry(0.095, 0.095, 0.42, 14);
const baluster = lathe([[0, 0], [0.08, 0], [0.08, 0.05], [0.045, 0.09], [0.09, 0.22], [0.04, 0.45], [0.05, 0.5], [0.08, 0.53], [0.08, 0.58], [0, 0.58]], 10);

const triangle = (half: number, rise: number, depth: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]), { depth, bevelEnabled: false });

/** Hueco con arco de medio punto: contorno de ancho `w` y jambas hasta `h`. */
function arch(w: number, h: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.absarc(0, h, w / 2, 0, Math.PI, false);
  shape.lineTo(-w / 2, 0);
  return shape;
}

function archRing(w: number, h: number, band: number) {
  const shape = arch(w + band * 2, h);
  shape.holes.push(arch(w, h));
  return new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 1, curveSegments: 20 });
}

/** Arbusto recortado: geometría con ruido para que no parezca un bloque. */
function foliage(source: THREE.BufferGeometry, amount: number) {
  const position = source.attributes.position;
  const hash = (x: number, y: number, z: number) => {
    const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return v - Math.floor(v) - 0.5;
  };
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    const k = (n: number) => hash(Math.round(x * 20) + n, Math.round(y * 20), Math.round(z * 20)) * amount;
    position.setXYZ(i, x + k(1), y + k(2), z + k(3));
  }
  source.computeVertexNormals();
  return source;
}

function portico(b: Builder, m: Materials) {
  // basamento y escalinata
  b.box(m.paving, [17.2, -GROUND, 5.4], [0, GROUND / 2, 2.4], 2.4);
  for (let i = 1; i < 5; i++) {
    b.box(m.trim, [17.2, 0.18, 0.36], [0, -0.18 * i - 0.09, 5.1 + (i - 0.5) * 0.36], 1.5);
    b.box(m.trim, [17.2, GROUND + 0.18 * (i + 1) < 0 ? -(GROUND + 0.18 * (i + 1)) : 0.01, 0.36], [0, (GROUND - 0.18 * (i + 1)) / 2, 5.1 + (i - 0.5) * 0.36], 1.5);
  }
  for (const s of [-1, 1]) {
    b.box(m.stone, [1.1, 1.5, 2.6], [s * 9.1, GROUND + 0.75, 5.2], 2);
    b.box(m.trim, [1.3, 0.16, 2.8], [s * 9.1, GROUND + 1.58, 5.2], 1);
    b.add(m.outdoorBust, m.bust, { at: [s * 9.1, GROUND + 1.66, 5.9], scale: [1.15, 1.15, 1.15] });
  }
  // columnas dóricas
  for (const x of [-7.2, -4.7, -2.25, 2.25, 4.7, 7.2]) {
    b.add(m.trim, doric, { at: [x, 0, 4.25] });
    b.add(m.trim, echinus, { at: [x, 6.7, 4.25] });
    b.box(m.trim, [1.3, 0.22, 1.3], [x, 7.06, 4.25], 1);
  }
  // entablamento con triglifos
  b.box(m.trim, [15.9, 0.55, 5.3], [0, 7.44, 2.35], 3);
  b.box(m.trim, [16.0, 0.09, 5.4], [0, 7.76, 2.38], 3);
  b.box(m.stone, [15.7, 0.78, 5.15], [0, 8.19, 2.3], 2.4);
  for (let x = -7.6; x <= 7.61; x += 0.95) {
    if (Math.abs(x) < 4.2) continue;
    for (const d of [-0.12, 0, 0.12]) b.box(m.trim, [0.08, 0.74, 0.08], [x + d, 8.19, 4.9], 1);
  }
  for (let x = -7.9; x <= 7.9; x += 0.32) b.box(m.trim, [0.17, 0.14, 0.2], [x, 8.65, 5.0], 1);
  b.box(m.trim, [16.2, 0.09, 5.5], [0, 8.55, 2.4], 3);
  b.box(m.trim, [16.7, 0.2, 5.95], [0, 8.82, 2.55], 3);
  b.box(m.trim, [16.9, 0.1, 6.1], [0, 8.97, 2.6], 3);
  // ático con relieve
  b.box(m.stone, [11.4, 2.5, 4.4], [0, 10.27, 2.3], 2.4);
  b.box(m.trim, [11.9, 0.22, 4.9], [0, 11.63, 2.35], 3);
  b.box(m.trim, [12.2, 0.12, 5.1], [0, 11.8, 2.4], 3);
  for (const [w, h, x, y] of [[9.9, 0.14, 0, 11.27], [9.9, 0.14, 0, 9.35], [0.14, 2.06, -4.88, 10.31], [0.14, 2.06, 4.88, 10.31]]) {
    b.box(m.trim, [w, h, 0.18], [x, y, 4.55], 1);
  }
}

function centralWall(b: Builder, m: Materials) {
  const side = (16 - DOOR_WIDTH) / 2;
  for (const s of [-1, 1]) {
    b.box(m.stone, [side, 7.2, 0.5], [s * (DOOR_WIDTH / 2 + side / 2), 3.6, 0], 2.4);
    // portada
    b.box(m.trim, [0.36, DOOR_HEIGHT + 1.15, 0.2], [s * (DOOR_WIDTH / 2 + 0.18), (DOOR_HEIGHT + 1.15) / 2, 0.33], 1.2);
    // hornacina con busto
    b.add(m.joinery, new THREE.ShapeGeometry(arch(1.1, 2.2), 20), { at: [s * 3.5, 1.1, 0.262] });
    b.add(m.trim, archRing(1.1, 2.2, 0.2), { at: [s * 3.5, 1.1, 0.25], tile: 1 });
    b.box(m.trim, [1.6, 0.16, 0.7], [s * 3.5, 1.02, 0.55], 1);
    b.box(m.trim, [0.7, 1.0, 0.45], [s * 3.5, 0.5, 0.5], 1);
    b.add(m.outdoorBust, m.bust, { at: [s * 3.5, 1.1, 0.58], scale: [1.3, 1.3, 1.3] });
    // ventana alta
    b.box(m.window, [1.15, 3.0, 0.04], [s * 6, 3.1, 0.27]);
    for (const [w, h, dx, y] of [[1.5, 0.18, 0, 4.69], [1.7, 0.12, 0, 4.86], [1.5, 0.16, 0, 1.52], [0.17, 3.0, -0.66, 3.1], [0.17, 3.0, 0.66, 3.1]]) {
      b.box(m.trim, [w, h, 0.22], [s * 6 + dx, y, 0.34], 1);
    }
    for (const [w, h, dx, y] of [[0.05, 3.0, 0, 3.1], [1.15, 0.05, 0, 2.6], [1.15, 0.05, 0, 3.6]]) b.box(m.joinery, [w, h, 0.05], [s * 6 + dx, y, 0.3]);
  }
  b.box(m.stone, [DOOR_WIDTH, 7.2 - DOOR_HEIGHT, 0.5], [0, (7.2 + DOOR_HEIGHT) / 2, 0], 2.4);
  b.box(m.trim, [DOOR_WIDTH + 0.72, 0.26, 0.24], [0, DOOR_HEIGHT + 0.13, 0.35], 1.2);
  b.box(m.window, [DOOR_WIDTH, 0.72, 0.04], [0, DOOR_HEIGHT + 0.64, 0.27]);
  for (let x = -0.95; x <= 0.96; x += 0.475) b.box(m.bronze, [0.045, 0.72, 0.06], [x, DOOR_HEIGHT + 0.64, 0.3]);
  b.box(m.trim, [DOOR_WIDTH + 1.0, 0.3, 0.4], [0, DOOR_HEIGHT + 1.15, 0.42], 1.2);
  b.add(m.trim, triangle(DOOR_WIDTH / 2 + 0.65, 0.65, 0.35), { at: [0, DOOR_HEIGHT + 1.3, 0.25], tile: 1.2 });
}

function wing(b: Builder, m: Materials, s: 1 | -1) {
  const inner = 8, outer = 20, mid = (inner + outer) / 2, width = outer - inner;
  // planta baja: ladrillo y arcos de piedra
  b.box(m.stone, [width, 1.5, 1.3], [s * mid, GROUND + 0.75, 0.15], 2.4);
  b.box(m.brick, [width, 3.6, 0.9], [s * mid, 2.4, 0.15], 2.2);
  const glass = new THREE.ShapeGeometry(arch(1.24, 1.85), 20);
  const ring = archRing(1.24, 1.85, 0.26);
  const medallion = new THREE.TorusGeometry(0.3, 0.07, 10, 28);
  for (let i = 0; i < 5; i++) {
    const x = s * (9.2 + i * 2.4);
    b.add(m.window, glass, { at: [x, 0.95, 0.615] });
    b.add(m.trim, ring, { at: [x, 0.95, 0.6], tile: 1 });
    b.box(m.trim, [0.28, 0.5, 0.2], [x, 3.62, 0.74], 1);
    b.box(m.trim, [2.0, 0.17, 0.35], [x, 0.87, 0.72], 1);
    for (const dx of [-0.2, 0.2]) b.box(m.joinery, [0.045, 2.3, 0.03], [x + dx, 2.1, 0.63]);
    b.box(m.joinery, [1.24, 0.05, 0.03], [x, 2.8, 0.63]);
    if (i < 4) {
      b.add(m.trim, medallion, { at: [x + s * 1.2, 3.35, 0.63] });
      b.add(m.joinery, new THREE.CircleGeometry(0.3, 28), { at: [x + s * 1.2, 3.35, 0.61] });
    }
  }
  b.box(m.trim, [width, 0.16, 1.2], [s * mid, 4.28, 0.2], 2);
  b.box(m.trim, [width, 0.2, 1.45], [s * mid, 4.46, 0.3], 2);
  // galería jónica
  b.box(m.stone, [width, 3.4, 0.3], [s * mid, 6.25, -0.35], 2.4);
  for (let i = 0; i < 10; i++) {
    const x = s * (8.6 + i * 1.2);
    b.add(m.trim, ionicBase, { at: [x, 4.56, 0.6] });
    b.add(m.trim, ionic, { at: [x, 4.76, 0.6] });
    for (const dx of [-0.17, 0.17]) b.add(m.trim, volute, { at: [x + dx, 7.62, 0.6], rot: [Math.PI / 2, 0, 0] });
    b.box(m.trim, [0.5, 0.16, 0.46], [x, 7.74, 0.6], 1);
    if (i < 9) {
      const wx = x + s * 0.6;
      b.box(m.window, [0.66, 2.2, 0.04], [wx, 6.0, -0.18]);
      b.box(m.trim, [0.86, 0.14, 0.14], [wx, 7.17, -0.15], 1);
      b.box(m.trim, [0.86, 0.12, 0.18], [wx, 4.86, -0.13], 1);
      b.box(m.joinery, [0.035, 2.2, 0.03], [wx, 6.0, -0.15]);
      b.box(m.joinery, [0.66, 0.035, 0.03], [wx, 6.4, -0.15]);
    }
  }
  // entablamento y balaustrada
  b.box(m.stone, [width, 0.66, 1.3], [s * mid, 8.15, 0.15], 2.4);
  b.box(m.trim, [width, 0.12, 1.55], [s * mid, 8.54, 0.25], 2);
  b.box(m.trim, [width, 0.18, 1.8], [s * mid, 8.69, 0.35], 2);
  for (let x = inner + 0.4; x < outer; x += 0.34) b.add(m.trim, baluster, { at: [s * x, 8.78, 0.75] });
  b.box(m.trim, [width, 0.16, 0.34], [s * mid, 9.43, 0.75], 2);
  for (let x = inner + 0.2; x <= outer; x += 2.4) b.box(m.stone, [0.42, 0.66, 0.42], [s * x, 9.12, 0.75], 1.5);

  // pabellón de remate
  const px = s * 22.2;
  b.box(m.stone, [4.7, 1.5, 2.5], [px, GROUND + 0.75, 0.6], 2.4);
  b.box(m.brick, [4.4, 8.4, 2.2], [px, 4.8, 0.6], 2.2);
  for (let i = 0; i < 17; i++) {
    for (const e of [-1, 1]) {
      const w = i % 2 ? 0.5 : 0.8;
      b.box(m.trim, [w, 0.42, 0.14], [px + e * (2.24 - w / 2), 0.86 + i * 0.47, 1.72], 1);
    }
  }
  b.add(m.window, glass, { at: [px, 0.95, 1.715] });
  b.add(m.trim, ring, { at: [px, 0.95, 1.7], tile: 1 });
  b.box(m.trim, [4.7, 0.36, 2.55], [px, 4.38, 0.65], 2);
  b.box(m.window, [1.4, 2.4, 0.04], [px, 6.1, 1.72]);
  b.box(m.joinery, [0.05, 2.4, 0.03], [px, 6.1, 1.76]);
  for (const [w, h, dx, y] of [[1.9, 0.18, 0, 7.4], [1.9, 0.14, 0, 4.85], [0.2, 2.4, -0.8, 6.1], [0.2, 2.4, 0.8, 6.1]]) {
    b.box(m.trim, [w, h, 0.18], [px + dx, y, 1.78], 1);
  }
  b.add(m.trim, triangle(1.1, 0.5, 0.2), { at: [px, 7.49, 1.7], tile: 1 });
  b.box(m.trim, [4.9, 0.5, 2.7], [px, 9.2, 0.7], 2);
  b.box(m.trim, [5.2, 0.16, 2.95], [px, 9.52, 0.75], 2);
  b.add(m.stone, triangle(2.5, 1.2, 2.4), { at: [px, 9.6, -0.5], tile: 2 });
  for (const e of [-1, 1]) {
    b.box(m.trim, [2.8, 0.16, 2.7], [px + e * 1.24, 10.25, 0.7], 1, [0, 0, -e * Math.atan2(1.2, 2.5)]);
  }
}

function grounds(b: Builder, m: Materials) {
  b.add(m.paving, plane, { at: [0, GROUND, 25], rot: [-Math.PI / 2, 0, 0], scale: [120, 70, 1], tile: 3 });
  const hedge = foliage(new THREE.BoxGeometry(11, 0.7, 0.8, 90, 7, 8), 0.09);
  const cypress = foliage(new THREE.ConeGeometry(0.62, 3.4, 40, 40), 0.13);
  for (const s of [-1, 1]) {
    b.box(m.grass, [13, 0.06, 10], [s * 17.4, GROUND + 0.03, 8.6], 2.4);
    for (const [w, d, x, z] of [[13.3, 0.2, 17.4, 13.6], [0.2, 10, 10.85, 8.6]]) b.box(m.trim, [w, 0.16, d], [s * x, GROUND + 0.08, z], 1);
    b.add(m.hedge, hedge, { at: [s * 17, GROUND + 0.4, 4], tile: 0.8 });
    b.add(m.hedge, hedge, { at: [s * 17, GROUND + 0.4, 12.8], tile: 0.8 });
    for (const x of [10.6, 13.8, 20]) {
      b.add(m.hedge, cypress, { at: [s * x, GROUND + 1.9, 2.7], tile: 0.7 });
    }
  }
  hedge.dispose();
  cypress.dispose();
}

function DoorLeaf({ side }: { side: 1 | -1 }) {
  const m = useMaterials();
  const w = DOOR_WIDTH / 2;
  const x = (-side * w) / 2;
  return (
    <group position={[x, DOOR_HEIGHT / 2, 0]}>
      <mesh geometry={unit} material={m.door} scale={[w - 0.015, DOOR_HEIGHT, 0.12]} castShadow receiveShadow />
      {[1.15, 0, -1.15].map((y) => (
        <group key={y}>
          <mesh geometry={unit} material={m.bronze} position={[0, y, 0.07]} scale={[w - 0.28, 0.92, 0.04]} castShadow />
          <mesh geometry={unit} material={m.door} position={[0, y, 0.095]} scale={[w - 0.44, 0.76, 0.04]} castShadow receiveShadow />
          <mesh geometry={unit} material={m.door} position={[0, y, 0.12]} scale={[w - 0.66, 0.54, 0.04]} castShadow receiveShadow />
        </group>
      ))}
      <mesh geometry={unit} material={m.bronze} position={[-side * (w / 2 - 0.12), -0.56, 0.17]} scale={[0.06, 0.42, 0.07]} />
    </group>
  );
}

export function Facade() {
  const m = useMaterials();
  const { gl, scene, invalidate } = useThree();
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);

  const parts = useMemo(() => {
    const b = new Builder();
    portico(b, m);
    centralWall(b, m);
    wing(b, m, -1);
    wing(b, m, 1);
    grounds(b, m);
    return b.build();
  }, [m]);
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts]);

  const { frieze } = useT();
  const inscription = useDrawnTexture(() => carvedText(BRAND, frieze, SERIF), [frieze]);
  const reliefMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({
      color: '#dedbd3', map: m.relief.map, normalMap: m.relief.normal, normalScale: new THREE.Vector2(1.6, 1.6),
      roughness: 0.8, envMap: m.outdoor, envMapIntensity: 0.9,
    }),
    [m],
  );

  // Cielo mientras estamos fuera; el sol y sus sombras solo existen en el exterior.
  useLayoutEffect(() => {
    scene.background = m.sky;
    scene.backgroundRotation.set(0, SKY_ROTATION, 0);
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
    return () => { scene.background = new THREE.Color('#171310'); };
  }, [m, gl, scene, invalidate]);

  useFrame((_, delta) => {
    const goal = useTour.getState().phase === 'entrance' ? 0 : 1.65;
    const current = left.current!.rotation.y;
    if (Math.abs(goal - current) < 0.002) return;
    const next = THREE.MathUtils.damp(current, goal, 2.6, Math.min(delta, 0.05));
    left.current!.rotation.y = next;
    right.current!.rotation.y = -next;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  });

  const enter = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    useTour.getState().enter();
  };
  const hover = (on: boolean) => () => {
    document.body.style.cursor = on && useTour.getState().phase === 'entrance' ? 'pointer' : '';
  };
  const size = window.innerWidth < 900 ? 2048 : 4096;

  return (
    <group>
      <directionalLight
        position={[SUN.x * 45, SUN.y * 45, SUN.z * 45]}
        intensity={2.7}
        color="#fff0d8"
        castShadow
        shadow-mapSize={[size, size]}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={22}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={100}
        shadow-bias={-0.0003}
        shadow-normalBias={0.04}
      />
      {parts.map((p, i) => <mesh key={i} geometry={p.geometry} material={p.material} castShadow receiveShadow />)}
      <mesh geometry={plane} material={reliefMaterial} position={[0, 10.31, 4.52]} scale={[9.6, 1.8, 1]} receiveShadow />
      {inscription && (
        <mesh geometry={plane} position={[0, 8.19, 4.9]} scale={[8, 0.78, 1]}>
          <meshStandardMaterial map={inscription} envMap={m.outdoor} envMapIntensity={0.9} roughness={0.8} />
        </mesh>
      )}
      <group onClick={enter} onPointerOver={hover(true)} onPointerOut={hover(false)}>
        {/* Zona invisible: todo el vano responde al clic, también la rendija entre hojas. */}
        <mesh geometry={plane} visible={false} position={[0, DOOR_HEIGHT / 2, 0.2]} scale={[DOOR_WIDTH, DOOR_HEIGHT, 1]} />
        <group ref={left} position={[-DOOR_WIDTH / 2, 0, 0.12]}><DoorLeaf side={-1} /></group>
        <group ref={right} position={[DOOR_WIDTH / 2, 0, 0.12]}><DoorLeaf side={1} /></group>
      </group>
    </group>
  );
}
