import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { rooms } from '../../data';
import { useTour } from '../../store';
import { useT } from '../../i18n';
import { Facade } from './Facade';
import { ClosedDoors, Floor, Room } from './Interior';
import { MaterialsProvider } from './materials';
import { Artwork } from './Painting';
import { CameraRig, look } from './CameraRig';

function World({ onReady }: { onReady: () => void }) {
  const room = useTour((s) => s.room);
  const phase = useTour((s) => s.phase);
  const invalidate = useThree((s) => s.invalidate);
  const inside = phase === 'inside';
  const here = inside ? room : 0;

  useEffect(() => { onReady(); invalidate(); }, []);
  useEffect(() => { invalidate(); }, [here, inside, invalidate]);

  return (
    <>
      {inside ? <ClosedDoors /> : <Facade />}
      <Floor />
      {rooms.map((r, i) => (
        <group key={r.id}>
          {Math.abs(i - here) <= 2 && <Room index={i} />}
          {/* Solo la sala actual y las vecinas cargan sus cuadros. */}
          {Math.abs(i - here) <= 1 && r.paintings.map((p) => <Artwork key={p.id} painting={p} />)}
        </group>
      ))}
    </>
  );
}

function Preparing() {
  const progress = useProgress((s) => s.progress);
  const t = useT();
  return (
    <div className="preparing" role="status">
      <p>{t.preparing}</p>
      <div className="bar"><i style={{ width: `${progress}%` }} /></div>
    </div>
  );
}

export default function Museum() {
  const drag = useRef<{ x: number; y: number } | null>(null);
  const invalidate = useRef<() => void>(() => {});
  const wheelAt = useRef(0);
  const [ready, setReady] = useState(false);

  return (
    <div
      className="stage"
      onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; }}
      onPointerUp={() => { drag.current = null; }}
      onPointerLeave={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
      onPointerMove={(e) => {
        const from = drag.current;
        if (!from || useTour.getState().phase !== 'inside' || !e.buttons) return;
        look.yaw += (e.clientX - from.x) * 0.0035;
        look.pitch = THREE.MathUtils.clamp(look.pitch + (e.clientY - from.y) * 0.0025, -0.5, 0.5);
        drag.current = { x: e.clientX, y: e.clientY };
        invalidate.current();
      }}
      onWheel={(e) => {
        const s = useTour.getState();
        if (s.phase !== 'inside' || s.focus || Math.abs(e.deltaY) < 8 || e.timeStamp - wheelAt.current < 480) return;
        wheelAt.current = e.timeStamp;
        if (e.deltaY < 0) s.advance();
        else s.retreat();
      }}
    >
      <Canvas
        shadows="percentage"
        frameloop="demand"
        dpr={[1, 1.75]}
        camera={{ fov: 58, near: 0.1, far: 250, position: [0, 1.7, 24] }}
        gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping }}
        onCreated={(state) => {
          invalidate.current = state.invalidate;
          state.gl.toneMapping = THREE.NeutralToneMapping;
        }}
      >
        <Suspense fallback={null}>
          <MaterialsProvider>
            <World onReady={() => setReady(true)} />
          </MaterialsProvider>
        </Suspense>
        <CameraRig />
      </Canvas>
      {!ready && <Preparing />}
    </div>
  );
}
