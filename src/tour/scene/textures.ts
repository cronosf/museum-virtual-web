/** Texturas generadas en el navegador (sin descargas) y carga de las obras. */
import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export const SERIF = '"Cormorant Garamond", Georgia, serif';
export const fontsReady = Promise.all([
  document.fonts.load(`600 40px ${SERIF}`),
  document.fonts.load(`400 30px ${SERIF}`),
]).catch(() => undefined);

function canvasTexture(width: number, height: number, draw: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function fit(g: CanvasRenderingContext2D, text: string, max: number) {
  if (g.measureText(text).width <= max) return text;
  let cut = text;
  while (g.measureText(`${cut}…`).width > max) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function plaqueTexture(title: string, caption: string) {
  return canvasTexture(640, 150, (g) => {
    g.fillStyle = '#f3eee2';
    g.fillRect(0, 0, 640, 150);
    g.textAlign = 'center';
    g.fillStyle = '#1f1a14';
    g.font = `600 46px ${SERIF}`;
    g.fillText(fit(g, title, 600), 320, 66);
    g.fillStyle = '#51483b';
    g.font = `400 33px ${SERIF}`;
    g.fillText(fit(g, caption, 600), 320, 116);
  });
}

export function signTexture(title: string, subtitle: string, bg: string, ink: string, width = 1024) {
  return canvasTexture(width, 192, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, width, 192);
    g.strokeStyle = '#b99a5b';
    g.lineWidth = 6;
    g.strokeRect(10, 10, width - 20, 172);
    g.textAlign = 'center';
    g.fillStyle = ink;
    g.font = `600 70px ${SERIF}`;
    g.fillText(fit(g, title, width - 60), width / 2, 96);
    g.font = `400 36px ${SERIF}`;
    g.fillText(fit(g, subtitle, width - 60), width / 2, 150);
  });
}

/** Crea una textura de canvas cuando las fuentes están listas y la libera al desmontar. */
export function useDrawnTexture(make: () => THREE.Texture, deps: unknown[]) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let alive = true;
    let made: THREE.Texture | undefined;
    fontsReady.then(() => {
      if (!alive) return;
      made = make();
      setTexture(made);
      invalidate();
    });
    return () => { alive = false; made?.dispose(); };
  }, deps);
  return texture;
}

/** Descarga una obra solo mientras su sala está cerca y libera la memoria de vídeo al salir. */
export function useArtwork(url: string) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const { invalidate, gl } = useThree();
  useEffect(() => {
    let alive = true;
    let loaded: THREE.Texture | undefined;
    new THREE.TextureLoader().load(url, (t) => {
      if (!alive) return t.dispose();
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      loaded = t;
      setTexture(t);
      invalidate();
    });
    return () => { alive = false; loaded?.dispose(); };
  }, [url, gl, invalidate]);
  return texture;
}
