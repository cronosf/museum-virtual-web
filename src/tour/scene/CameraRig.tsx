import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTour } from '../../store';
import { EYE, PAINTING_W, PAINTING_Y, WIDTH, stationZ } from '../layout';

/** Giro libre que el visitante hace arrastrando; se reinicia al moverse. */
export const look = { yaw: 0, pitch: 0 };

export const PANEL_WIDTH = 420;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function targetPose(aspect: number, fov: number, width: number, height: number) {
  const { phase, room, station, view, focus } = useTour.getState();

  if (phase === 'entrance') {
    // Se aleja lo necesario para que la fachada quepa también en vertical.
    const distance = THREE.MathUtils.clamp(9 / (Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect) + 5, 23, 33);
    return { x: 0, y: 1.7, z: distance, yaw: 0, pitch: 0.16, shiftX: 0, shiftY: 0 };
  }

  const z = stationZ(room, station);
  if (view === 'front') return { x: 0, y: EYE, z: z + 4.7, yaw: 0, pitch: 0, shiftX: 0, shiftY: 0 };

  const narrow = width < 760;
  const sheet = Boolean(focus);
  const shiftX = sheet && !narrow ? PANEL_WIDTH / 2 : 0;
  // Sube el encuadre para que la ficha o los botones no tapen el cuadro ni su placa.
  const shiftY = height * (sheet ? (narrow ? 0.29 : 0) : 0.05);
  // Distancia a la que el cuadro (con marco) ocupa el hueco libre de la pantalla.
  const freeAspect = (width - shiftX * 2) / height;
  const fill = sheet ? 0.84 : narrow ? 0.8 : 0.48;
  const distance = THREE.MathUtils.clamp(
    (PAINTING_W + 0.45) / 2 / fill / (Math.tan(THREE.MathUtils.degToRad(fov / 2)) * freeAspect),
    2.5,
    WIDTH - 0.5,
  );
  const sign = view === 'left' ? -1 : 1;
  return {
    x: sign * (WIDTH / 2 - distance),
    y: PAINTING_Y - 0.14,
    z,
    yaw: -sign * Math.PI / 2,
    pitch: 0,
    shiftX,
    shiftY,
  };
}

export function CameraRig() {
  const { camera, size, invalidate } = useThree();
  const pose = useRef({ x: 0, y: 1.7, z: 26, yaw: 0, pitch: 0.16, shiftX: 0, shiftY: 0 });
  const openingSince = useRef(0);
  const jumped = useRef(useTour.getState().jump);

  useEffect(
    () => useTour.subscribe((s, previous) => {
      if (s.room !== previous.room || s.station !== previous.station || s.view !== previous.view || s.focus !== previous.focus) {
        look.yaw = look.pitch = 0;
      }
      invalidate();
    }),
    [invalidate],
  );

  useFrame((_, delta) => {
    const state = useTour.getState();
    const perspective = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const fov = aspect < 1 ? 80 : 58;
    const dt = Math.min(delta, 0.05);

    let goal = targetPose(aspect, fov, size.width, size.height);
    if (state.phase === 'opening') {
      openingSince.current += dt;
      // Primero se abren las puertas; después se camina hacia dentro.
      if (openingSince.current < 0.9 && !reducedMotion) {
        goal = { ...pose.current, z: pose.current.z - dt * 5, pitch: 0.05 };
        invalidate();
      }
    } else {
      openingSince.current = 0;
    }

    const snap = reducedMotion || state.jump !== jumped.current;
    jumped.current = state.jump;
    const p = pose.current;
    let moving = false;
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'shiftX', 'shiftY'] as const) {
      let to = goal[key] + (key === 'yaw' ? look.yaw : key === 'pitch' ? look.pitch : 0);
      if (key === 'yaw') to = p.yaw + THREE.MathUtils.euclideanModulo(to - p.yaw + Math.PI, Math.PI * 2) - Math.PI;
      const next = snap ? to : THREE.MathUtils.damp(p[key], to, state.phase === 'opening' ? 1.7 : 4.2, dt);
      if (Math.abs(to - next) > (key.startsWith('shift') ? 0.5 : 0.002)) moving = true;
      p[key] = moving ? next : to;
    }

    camera.position.set(p.x, p.y, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    perspective.fov = fov;
    perspective.setViewOffset(size.width, size.height, p.shiftX, p.shiftY, size.width, size.height);
    perspective.updateProjectionMatrix();

    if (state.phase === 'opening' && Math.abs(p.z - goal.z) < 0.35 && openingSince.current > 0.9) state.inside();
    if (state.phase === 'opening' && reducedMotion) state.inside();
    if (moving) invalidate();
  });

  return null;
}
