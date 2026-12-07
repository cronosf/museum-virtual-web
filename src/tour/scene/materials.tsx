/** Materiales fotográficos (Poly Haven, CC0) compartidos por toda la escena. */
import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { useLoader, useThree } from '@react-three/fiber';
import { useGLTF, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { paintings } from '../../data';
import { carving, damask, relief, stipple } from './bake';
import { frameMaterial } from './frames';
import bustUrl from '../../assets/museum/bust.glb?url';
import skyHdr from '../../assets/museum/sky.hdr?url';
import skyUrl from '../../assets/museum/sky.webp?url';

const files = import.meta.glob('../../assets/museum/*-*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.webp', ''), url]));

/** Sentido y altura del sol, a juego con el cielo fotográfico. */
export const SUN = new THREE.Vector3(-0.42, 0.7, 0.58).normalize();
export const SKY_ROTATION = -1.6;

function create(
  tex: Record<string, THREE.Texture>,
  indoor: THREE.Texture,
  outdoor: THREE.Texture,
) {
  const set = (name: string) => ({ map: tex[`${name}-color`], normalMap: tex[`${name}-normal`], roughnessMap: tex[`${name}-rough`] });
  const inside = (p: THREE.MeshStandardMaterialParameters, intensity = 0.75) =>
    new THREE.MeshStandardMaterial({ envMap: indoor, envMapIntensity: intensity, ...p });
  const outside = (p: THREE.MeshStandardMaterialParameters, intensity = 0.7) =>
    new THREE.MeshStandardMaterial({ envMap: outdoor, envMapIntensity: intensity, envMapRotation: new THREE.Euler(0, SKY_ROTATION, 0), ...p });
  const ornament = carving();

  return {
    tex,
    indoor,
    // interior
    marble: inside({ ...set('marble'), color: '#eee9df', roughness: 0.55 }, 0.7),
    darkMarble: inside({ ...set('marble'), color: '#5d4c44', roughness: 0.5 }, 0.8),
    stucco: inside({ normalMap: tex['plaster-normal'], color: '#e4ded0', roughness: 0.85 }, 0.68),
    iron: inside({ color: '#8b887f', roughness: 0.5, metalness: 0.4 }),
    black: inside({ color: '#1c1a18', roughness: 0.4, metalness: 0.6 }),
    brass: inside({ color: '#b8914a', roughness: 0.28, metalness: 1 }, 1),
    gilt: frameMaterial('gilt', indoor, ornament),
    ebony: frameMaterial('ebony', indoor, ornament),
    pale: frameMaterial('pale', indoor, ornament),
    wood: inside({ map: tex['parquet-color'], color: '#6b432a', roughness: 0.4 }),
    indoorBust: inside({ color: '#e9e5dc', roughness: 0.4 }),
    damask: damask(),
    plain: stipple(),
    lamp: new THREE.MeshBasicMaterial({ color: '#fff1d0', toneMapped: false }),
    glass: new THREE.MeshBasicMaterial({ color: '#eef4f8', toneMapped: false }),
    // exterior
    stone: outside({ ...set('ashlar'), normalScale: new THREE.Vector2(0.6, 0.6), color: '#dedbd4', roughness: 1 }),
    trim: outside({ map: tex['marble-color'], normalMap: tex['plaster-normal'], color: '#d9d8d4', roughness: 0.82 }, 0.75),
    brick: outside({ ...set('brick'), color: '#d9b8a6', roughness: 1 }),
    paving: outside({ ...set('paving'), color: '#f2ede4', roughness: 1 }),
    grass: outside({ ...set('grass'), color: '#8fa862', roughness: 1 }, 0.55),
    hedge: outside({ map: tex['grass-color'], normalMap: tex['grass-normal'], normalScale: new THREE.Vector2(2.5, 2.5), color: '#4f6b3a', roughness: 1 }, 0.5),
    window: outside({ color: '#26323c', roughness: 0.06, metalness: 0.85 }, 1.2),
    joinery: outside({ color: '#d8d2c4', roughness: 0.6 }),
    bronze: outside({ color: '#6a4a2c', roughness: 0.38, metalness: 0.85 }, 1),
    door: outside({ map: tex['parquet-color'], color: '#6a4026', roughness: 0.45 }, 0.8),
    outdoorBust: outside({ color: '#e4dfd3', roughness: 0.55 }),
  };
}

export type Materials = ReturnType<typeof create> & {
  bust: THREE.BufferGeometry;
  sky: THREE.Texture;
  outdoor: THREE.Texture;
  relief: { map: THREE.Texture; normal: THREE.Texture };
};

const Context = createContext<Materials | null>(null);
export const useMaterials = () => useContext(Context)!;

const RELIEF_SOURCE = paintings.find((p) => p.artist.name === 'Rafael Sanzio')!.wallUrl;

export function MaterialsProvider({ children }: { children: ReactNode }) {
  const gl = useThree((s) => s.gl);
  const tex = useTexture(urls) as Record<string, THREE.Texture>;
  const [sky, art] = useTexture([skyUrl, RELIEF_SOURCE]);
  const hdr = useLoader(HDRLoader, skyHdr);
  const model = useGLTF(bustUrl, false, true);

  const value = useMemo<Materials>(() => {
    for (const [name, texture] of Object.entries(tex)) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      if (name.endsWith('-color')) texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
    }
    sky.colorSpace = THREE.SRGBColorSpace;
    sky.mapping = THREE.EquirectangularReflectionMapping;

    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const indoor = generator.fromScene(room, 0.04).texture;
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const outdoor = generator.fromEquirectangular(hdr).texture;
    generator.dispose();

    // El modelo del busto, normalizado: base en y = 0 y 1 unidad de alto.
    let mesh: THREE.Mesh | undefined;
    model.scene.updateMatrixWorld(true);
    model.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) mesh ??= o as THREE.Mesh; });
    const source = mesh!.geometry;
    const bust = new THREE.BufferGeometry();
    // Las posiciones vienen cuantizadas (enteros): se pasan a decimales antes de transformar.
    for (const name of ['position', 'normal', 'uv'] as const) {
      const from = source.attributes[name];
      const to = new Float32Array(from.count * from.itemSize);
      for (let i = 0; i < from.count; i++) {
        for (let k = 0; k < from.itemSize; k++) to[i * from.itemSize + k] = from.getComponent(i, k);
      }
      bust.setAttribute(name, new THREE.BufferAttribute(to, from.itemSize));
    }
    bust.setIndex(source.index);
    bust.applyMatrix4(mesh!.matrixWorld);
    bust.computeBoundingBox();
    const box = bust.boundingBox!;
    const scale = 1 / (box.max.y - box.min.y);
    bust.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    bust.scale(scale, scale, scale);

    return { ...create(tex, indoor, outdoor), bust, sky, outdoor, relief: relief(art.image as CanvasImageSource) };
  }, [tex, sky, art, hdr, model, gl]);

  useEffect(() => () => { value.indoor.dispose(); value.outdoor.dispose(); value.bust.dispose(); }, [value]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}
