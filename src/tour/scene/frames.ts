/**
 * Marcos de los cuadros. La sala 3D y la vista ampliada comparten esta definición;
 * si la cambia, ejecute `npm run frames` para regenerar las imágenes del zoom.
 */
import * as THREE from 'three';
import { FRAME, PAINTING_H, PAINTING_W } from '../layout';
import { frameGeometry, type P2 } from './geometry';

export type FrameStyle = 'gilt' | 'dutch' | 'modern';
export type Finish = 'gilt' | 'ebony' | 'pale';

/** Marco según la época de la sala. */
export const frameStyle = (room: number): FrameStyle => (room === 1 ? 'dutch' : room === 6 ? 'modern' : 'gilt');

/** Anchura en píxeles de las imágenes frame-*.webp. */
export const FRAME_IMAGE_WIDTH = 2000;

/** Anchura visible de cada marco, en las unidades del museo. */
export const FRAME_WIDTH: Record<FrameStyle, number> = { gilt: FRAME, dutch: 0.21, modern: 0.15 };

export const finishes: Record<Finish, { params: THREE.MeshStandardMaterialParameters; carving: number; env: number }> = {
  gilt: { params: { color: '#c9a055', roughness: 0.36, metalness: 1 }, carving: 0.9, env: 1.15 },
  ebony: { params: { color: '#2a1c12', roughness: 0.33, metalness: 0.15 }, carving: 0.5, env: 1 },
  pale: { params: { color: '#dccfae', roughness: 0.42, metalness: 0.55 }, carving: 0.55, env: 1 },
};

export function frameMaterial(finish: Finish, envMap: THREE.Texture, ornament: THREE.Texture) {
  const { params, carving, env } = finishes[finish];
  return new THREE.MeshStandardMaterial({
    ...params, envMap, envMapIntensity: env, normalMap: ornament, normalScale: new THREE.Vector2(carving, carving),
  });
}

const mould = (profile: P2[], repeat: number) => frameGeometry(PAINTING_W, PAINTING_H, profile, repeat);

/** Perfiles (saliente, altura). La talla viene del mapa de normales. */
export const mouldings: Record<FrameStyle, [THREE.BufferGeometry, Finish][]> = {
  gilt: [[mould([[0, 0.02], [0, 0.075], [0.012, 0.09], [0.028, 0.092], [0.045, 0.07], [0.06, 0.072], [0.085, 0.095], [0.11, 0.128], [0.14, 0.158], [0.168, 0.165], [0.188, 0.15], [0.196, 0.122], [0.212, 0.138], [0.228, 0.136], [FRAME, 0.11], [FRAME, 0]], 0.34), 'gilt']],
  dutch: [
    [mould([[0.03, 0.04], [0.045, 0.085], [0.062, 0.07], [0.078, 0.092], [0.094, 0.076], [0.11, 0.1], [0.126, 0.084], [0.145, 0.115], [0.185, 0.125], [0.205, 0.105], [0.21, 0]], 0.2), 'ebony'],
    [mould([[0, 0.02], [0, 0.07], [0.014, 0.084], [0.03, 0.06], [0.03, 0.03]], 0.12), 'gilt'],
  ],
  modern: [[mould([[0, 0.02], [0, 0.085], [0.02, 0.105], [0.04, 0.09], [0.11, 0.1], [0.125, 0.12], [0.142, 0.11], [0.15, 0]], 0.25), 'pale']],
};
