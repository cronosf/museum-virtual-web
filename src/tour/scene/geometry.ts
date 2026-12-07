/** Geometría arquitectónica: molduras de perfil, columnas estriadas, marcos y fusión por material. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type V3 = [number, number, number];
export type P2 = [number, number];

const unit = new THREE.BoxGeometry(1, 1, 1);

/** Proyecta las UV según la posición real: la piedra continúa sin cortes entre piezas. */
function worldUv(geometry: THREE.BufferGeometry, tile: number) {
  const position = geometry.attributes.position;
  const uv = new Float32Array(position.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    n.subVectors(c, b).cross(t.subVectors(a, b));
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    [a, b, c].forEach((p, k) => {
      const [u, v] = ay >= ax && ay >= az ? [p.x, p.z] : ax >= az ? [p.z, p.y] : [p.x, p.y];
      uv[(i + k) * 2] = u / tile;
      uv[(i + k) * 2 + 1] = v / tile;
    });
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

interface Place { at?: V3; rot?: V3; scale?: V3; tile?: number }

/** Acumula piezas y entrega una sola malla por material (pocas llamadas de dibujo). */
export class Builder {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(material: THREE.Material, source: THREE.BufferGeometry, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], tile }: Place = {}) {
    const geometry = source.index ? source.toNonIndexed() : source.clone();
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') geometry.deleteAttribute(name);
    }
    geometry.clearGroups();
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...at),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...scale),
      ),
    );
    if (tile) worldUv(geometry, tile);
    const list = this.parts.get(material);
    if (list) list.push(geometry);
    else this.parts.set(material, [geometry]);
  }

  box(material: THREE.Material, size: V3, at: V3, tile = 2, rot?: V3) {
    this.add(material, unit, { at, rot, scale: size, tile });
  }

  build() {
    return [...this.parts].map(([material, list]) => {
      const geometry = mergeGeometries(list)!;
      list.forEach((g) => g.dispose());
      return { material, geometry };
    });
  }
}

/** Perfil (puntos x, y) extruido a lo largo del eje Z, de z = 0 a z = -length. */
export function extrude(points: P2[], length: number) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 12 });
  geometry.translate(0, 0, -length);
  return geometry;
}

/** Columna de fuste estriado con éntasis. */
export function flutedShaft(height: number, bottom: number, top: number, flutes = 20) {
  const around = flutes * 6;
  const rings = 10;
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const radius = THREE.MathUtils.lerp(bottom, top, t) + Math.sin(t * Math.PI) * bottom * 0.025;
    for (let a = 0; a <= around; a++) {
      const angle = (a / around) * Math.PI * 2;
      const groove = Math.abs(Math.sin((angle * flutes) / 2)) * radius * 0.085;
      position.push(Math.cos(angle) * (radius - groove), t * height, Math.sin(angle) * (radius - groove));
      uv.push((a / around) * 2, t * height * 0.5);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let a = 0; a < around; a++) {
      const i = r * (around + 1) + a;
      index.push(i, i + around + 1, i + 1, i + 1, i + around + 1, i + around + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Superficie de revolución (basas, capiteles, balaustres). */
export const lathe = (points: P2[], segments = 24) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);

/** Marco: un perfil (saliente hacia fuera, altura) recorrido alrededor de un rectángulo con ingletes. */
export function frameGeometry(width: number, height: number, profile: P2[], repeat = 0.3) {
  const corners = (o: number): P2[] => [
    [-width / 2 - o, -height / 2 - o], [width / 2 + o, -height / 2 - o],
    [width / 2 + o, height / 2 + o], [-width / 2 - o, height / 2 + o],
  ];
  let total = 0;
  const run = profile.map((p, i) => (i ? (total += Math.hypot(p[0] - profile[i - 1][0], p[1] - profile[i - 1][1])) : 0));
  const position: number[] = [], uv: number[] = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [o0, h0] = profile[i], [o1, h1] = profile[i + 1];
    const inner = corners(o0), outer = corners(o1);
    for (let side = 0; side < 4; side++) {
      const next = (side + 1) % 4;
      const along = (p: P2) => (side % 2 === 0 ? p[0] : p[1]) / repeat;
      const A = [...inner[side], h0, along(inner[side]), run[i] / total];
      const B = [...inner[next], h0, along(inner[next]), run[i] / total];
      const C = [...outer[next], h1, along(outer[next]), run[i + 1] / total];
      const D = [...outer[side], h1, along(outer[side]), run[i + 1] / total];
      for (const v of [A, D, C, A, C, B]) {
        position.push(v[0], v[1], v[2]);
        uv.push(v[3], v[4]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

/** Plano con dos juegos de UV: uno para repetir la textura y otro (0..1) para el mapa de luz. */
export function litPlane(width: number, height: number, tile: number) {
  const geometry = new THREE.PlaneGeometry(width, height);
  const uv = geometry.attributes.uv;
  geometry.setAttribute('uv1', uv.clone());
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / tile, (uv.getY(i) * height) / tile);
  return geometry;
}
