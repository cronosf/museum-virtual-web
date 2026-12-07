import { memo } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { Painting } from '../../data';
import { useTour } from '../../store';
import { PAINTING_H, PAINTING_W, PAINTING_Y, FRAME, WIDTH, paintingZ, stationOf } from '../layout';
import { frameStyle, mouldings } from './frames';
import { useMaterials } from './materials';
import { plaqueTexture, useArtwork, useDrawnTexture } from './textures';
import { useCatalog } from '../../data';

const plane = new THREE.PlaneGeometry(1, 1);
const box = new THREE.BoxGeometry(1, 1, 1);

export const Artwork = memo(function Artwork({ painting }: { painting: Painting }) {
  const m = useMaterials();
  const { side } = stationOf(painting);
  const sign = side === 'left' ? -1 : 1;
  const texture = useArtwork(painting.wallUrl);
  const label = useCatalog().paintings[painting.index];
  const plaque = useDrawnTexture(() => plaqueTexture(label.title, `${label.artist.name} · ${label.year}`), [label]);

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || useTour.getState().phase !== 'inside') return;
    e.stopPropagation();
    useTour.getState().open(painting.id);
  };
  const hover = (on: boolean) => () => { document.body.style.cursor = on ? 'pointer' : ''; };

  const plaqueY = -PAINTING_H / 2 - FRAME - 0.2;

  return (
    <group position={[sign * (WIDTH / 2), PAINTING_Y, paintingZ(painting)]} rotation-y={(-sign * Math.PI) / 2}>
      <group onClick={click} onPointerOver={hover(true)} onPointerOut={hover(false)}>
        {mouldings[frameStyle(painting.room)].map(([geometry, finish]) => <mesh key={finish} geometry={geometry} material={m[finish]} />)}
        <mesh geometry={plane} position={[0, 0, 0.045]} scale={[PAINTING_W + 0.01, PAINTING_H + 0.01, 1]}>
          {/* key: el material se recrea cuando llega la imagen */}
          <meshBasicMaterial key={texture ? 'art' : 'wait'} map={texture} color={texture ? '#ffffff' : '#4a433c'} toneMapped={false} />
        </mesh>
        <mesh geometry={box} material={m.brass} position={[0, plaqueY, 0.012]} scale={[0.76, 0.19, 0.022]} />
        {plaque && (
          <mesh geometry={plane} position={[0, plaqueY, 0.026]} scale={[0.73, 0.171, 1]}>
            <meshBasicMaterial map={plaque} color="#e9e6df" />
          </mesh>
        )}
      </group>
    </group>
  );
});
