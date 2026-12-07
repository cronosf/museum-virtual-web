/** Texturas calculadas en el navegador: mapas de luz de galería, damasco, talla y relieve. */
import * as THREE from 'three';

/** La luz se guarda dividida por este margen para admitir brillos por encima de 1. */
export const LIGHT_RANGE = 1.3;

function toTexture(canvas: HTMLCanvasElement, color = true) {
  const texture = new THREE.CanvasTexture(canvas);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })!] as const;
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Calcula luz lineal por píxel y la guarda en sRGB. x e y van de 0 a 1 (y = 0 abajo). */
function lightmap(width: number, height: number, light: (x: number, y: number) => [number, number, number]) {
  const [canvas, g] = makeCanvas(width, height);
  const image = g.createImageData(width, height);
  const encode = (v: number) => {
    const c = Math.min(1, v / LIGHT_RANGE);
    return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
  };
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const [r, gg, b] = light((px + 0.5) / width, 1 - (py + 0.5) / height);
      const noise = (Math.random() - 0.5) * 1.6; // evita bandas en los degradados
      image.data.set([encode(r) + noise, encode(gg) + noise, encode(b) + noise, 255], (py * width + px) * 4);
    }
  }
  g.putImageData(image, 0, 0);
  const texture = toTexture(canvas);
  texture.channel = 1;
  return texture;
}

/**
 * Muro lateral: luz cenital, penumbra en suelo y rincones, foco cálido sobre cada obra
 * y sombra del marco. `centers` son distancias desde el extremo izquierdo del plano (m).
 */
export function wallLight(length: number, height: number, centers: number[], art: { y: number; w: number; h: number }) {
  return lightmap(Math.min(2048, Math.round(length * 40)), 220, (u, v) => {
    const x = u * length;
    const y = v * height;
    let base = 0.5 + 0.2 * smooth(0, height, y);
    base *= 1 - 0.4 * Math.exp(-y / 0.28);
    base *= 1 - 0.3 * Math.exp(-(height - y) / 0.4);
    base *= 1 - 0.35 * Math.exp(-Math.min(x, length - x) / 0.7);
    let spot = 0;
    let shade = 1;
    for (const c of centers) {
      const dx = x - c;
      if (Math.abs(dx) > 4) continue;
      const spread = 0.9 + Math.max(0, 4.4 - y) * 0.33; // el cono se abre hacia abajo
      spot += Math.exp(-((dx / spread) ** 4)) * smooth(4.6, 3.4, y) * smooth(0.2, 2.2, y) * 0.55;
      const sx = smooth(0.2, -0.06, Math.abs(dx) - art.w / 2);
      const sy = smooth(0.2, -0.06, Math.abs(y - (art.y - 0.15)) - art.h / 2);
      shade *= 1 - 0.55 * sx * sy;
    }
    return [(base + spot) * shade, (base + spot * 0.93) * shade, (base * 0.98 + spot * 0.8) * shade];
  });
}

export function floorLight(width: number, length: number) {
  return lightmap(96, 2048, (u, v) => {
    const x = (u - 0.5) * width;
    const sky = 0.78 + 0.28 * Math.exp(-((x / 2) ** 2));
    const ao = 1 - 0.45 * Math.exp(-(width / 2 - Math.abs(x)) / 0.35);
    const ends = 1 - 0.3 * Math.exp(-(Math.min(v, 1 - v) * length) / 1);
    const l = sky * ao * ends;
    return [l, l * 0.98, l * 0.95];
  });
}

/** Bóveda: v = 0 en la cornisa, v = 1 junto a la claraboya. */
export const coveLight = () =>
  lightmap(4, 128, (_, v) => {
    const l = 0.42 + 0.55 * v ** 1.6;
    return [l, l * 0.98, l * 0.95];
  });

/** Dibujo de seda adamascada; en gris claro para teñirlo con el color de cada sala. */
export function damask() {
  const [canvas, g] = makeCanvas(256, 384);
  g.fillStyle = '#dcdcdc';
  g.fillRect(0, 0, 256, 384);
  const motif = (cx: number, cy: number) => {
    g.save();
    g.translate(cx, cy);
    g.fillStyle = '#ffffff';
    const leaf = (angle: number, long: number, wide: number, offset: number) => {
      g.save();
      g.rotate(angle);
      g.beginPath();
      g.moveTo(0, -offset);
      g.bezierCurveTo(wide, -offset - long * 0.25, wide * 0.7, -offset - long * 0.8, 0, -offset - long);
      g.bezierCurveTo(-wide * 0.7, -offset - long * 0.8, -wide, -offset - long * 0.25, 0, -offset);
      g.fill();
      g.restore();
    };
    leaf(0, 66, 26, 18);
    leaf(Math.PI, 52, 22, 18);
    for (const s of [-1, 1]) {
      leaf(s * 0.75, 54, 18, 22);
      leaf(s * 1.55, 40, 20, 20);
      leaf(s * 2.35, 46, 15, 22);
    }
    g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, 0, 70, 104, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  };
  for (const [x, y] of [[128, 96], [0, 288], [256, 288]]) {
    motif(x, y);
    motif(x, y + (y < 192 ? 384 : -384));
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Enlucido liso con un grano apenas perceptible. */
export function stipple() {
  const [canvas, g] = makeCanvas(256, 256);
  const image = g.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 244 + Math.random() * 11;
    image.data.set([v, v, v, 255], i);
  }
  g.putImageData(image, 0, 0);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Convierte un mapa de alturas en mapa de normales. */
function normalFromHeight(source: HTMLCanvasElement, strength: number) {
  const { width, height } = source;
  const data = source.getContext('2d')!.getImageData(0, 0, width, height).data;
  const [canvas, g] = makeCanvas(width, height);
  const image = g.createImageData(width, height);
  const h = (x: number, y: number) => data[(((y + height) % height) * width + ((x + width) % width)) * 4] / 255;
  const n = new THREE.Vector3();
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      n.set((h(x - 1, y) - h(x + 1, y)) * strength, (h(x, y + 1) - h(x, y - 1)) * strength, 1).normalize();
      image.data.set([(n.x + 1) * 127.5, (n.y + 1) * 127.5, (n.z + 1) * 127.5, 255], (y * width + x) * 4);
    }
  }
  g.putImageData(image, 0, 0);
  return toTexture(canvas, false);
}

/** Talla de los marcos dorados: perlas, hojas de acanto y ovas. */
export function carving() {
  const [canvas, g] = makeCanvas(256, 256);
  g.fillStyle = '#555';
  g.fillRect(0, 0, 256, 256);
  g.filter = 'blur(1.5px)';
  const blob = (x: number, y: number, rx: number, ry: number, angle: number, tone: string) => {
    g.fillStyle = tone;
    g.beginPath(); g.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2); g.fill();
  };
  for (let x = 0; x < 256; x += 16) blob(x + 8, 232, 6, 6, 0, '#eee');
  for (let x = 0; x <= 256; x += 64) {
    blob(x + 32, 128, 9, 44, 0, '#f4f4f4');
    for (const s of [-1, 1]) {
      blob(x + 32 + s * 17, 118, 7, 30, s * 0.55, '#ccc');
      blob(x + 32 + s * 22, 150, 6, 20, s * 1.1, '#bbb');
    }
    blob(x, 128, 8, 14, 0, '#ddd');
  }
  for (let x = 0; x < 256; x += 32) blob(x + 16, 32, 11, 15, 0, '#ddd');
  const texture = normalFromHeight(canvas, 3.2);
  texture.wrapS = THREE.RepeatWrapping;
  return texture;
}

/** Bajorrelieve de piedra obtenido de la luminosidad de una pintura. */
export function relief(image: CanvasImageSource) {
  const [height, h] = makeCanvas(768, 160);
  h.filter = 'grayscale(1) contrast(1.5) blur(1.4px)';
  h.drawImage(image, 0, 200, 960, 220, 0, 0, 768, 160);
  const [tone, t] = makeCanvas(768, 160);
  t.drawImage(height, 0, 0);
  t.fillStyle = 'rgba(232, 229, 221, .8)'; // casi monocromo: manda el volumen, no el dibujo
  t.fillRect(0, 0, 768, 160);
  return { map: toTexture(tone), normal: normalFromHeight(height, 5) };
}

/** Letras talladas en el friso, sobre piedra del mismo tono. */
export function carvedText(title: string, subtitle: string, font: string) {
  const [canvas, g] = makeCanvas(1600, 200);
  g.fillStyle = '#cbc9c3';
  g.fillRect(0, 0, 1600, 200);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (const [text, size, y, weight] of [[title, 108, 78, 5], [subtitle, 46, 164, 2]] as const) {
    g.font = `600 ${size}px ${font}`;
    g.fillStyle = '#f4f2ec';
    g.fillText(text, 803, y + 5, 1540);
    g.fillStyle = g.strokeStyle = '#2b261e';
    g.lineWidth = weight;
    g.strokeText(text, 800, y, 1540);
    g.fillText(text, 800, y, 1540);
  }
  return toTexture(canvas);
}
