import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { palette } from "../../landing/palette";
import { CAM_H, Engine, FAR, FOV, G0, NEAR, T, clamp01, lerp, seg } from "./engine";
import {
  CUFF_BOX,
  CUT,
  PALM_EYE,
  PIVOT,
  RING,
  UPPER_BOX,
  createCuffCanvas,
  createUpperCanvas,
  paintUpperCanvas,
  type Folds,
  type Hue,
} from "./hands";
import {
  eyeFragment,
  eyeVertex,
  groundFragment,
  groundVertex,
  skyFragment,
  skyVertex,
  texFragment,
  texVertex,
} from "./shaders";

const col = (hex: string) => {
  const c = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);
};

function instancedGroundBox(): THREE.InstancedBufferGeometry {
  const box = new THREE.BoxGeometry(1, 1, 1);
  box.translate(0, 0, 0.5);
  const g = new THREE.InstancedBufferGeometry();
  g.index = box.index;
  g.setAttribute("position", box.getAttribute("position"));
  g.setAttribute("normal", box.getAttribute("normal"));
  return g;
}

function CameraLensShift({ engine }: { engine: Engine }) {
  const camera = useThree((s) => s.camera as THREE.PerspectiveCamera);
  const size = useThree((s) => s.size);

  useEffect(() => {
    camera.fov = FOV;
    camera.near = 0.1;
    camera.far = 120;
    camera.aspect = size.width / Math.max(1, size.height);
    camera.position.set(0, CAM_H, 0);
    camera.rotation.set(0, 0, 0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = engine.layout.shift;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }, [camera, engine, size.width, size.height]);

  useFrame(() => {
    if (camera.projectionMatrix.elements[9] !== engine.layout.shift) {
      camera.projectionMatrix.elements[9] = engine.layout.shift;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  });

  return null;
}

function Sky({ engine }: { engine: Engine }) {
  const size = useThree((s) => s.size);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uHorizon: { value: 0.6 },
          uAspect: { value: 1.6 },
          uSpotCenter: { value: new THREE.Vector2(0.28, 0.54) },
          uSpotStrength: { value: 1.0 },
          uPeach: { value: col(palette.peach) },
          uApricot: { value: col(palette.apricot) },
          uRose: { value: col(palette.rose) },
          uLilac: { value: col(palette.lilac) },
          uHazeTop: { value: col("#e2d3ff") },
          uHazeBot: { value: col("#b8a2ec") },
        },
      }),
    [],
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(() => {
    const L = engine.layout;
    mat.uniforms.uHorizon.value = L.horizonY / Math.max(1, L.h);
    mat.uniforms.uAspect.value = size.width / Math.max(1, size.height);
    const copyFade = 1 - seg(engine.u, T.copyOut);
    if (L.wide) {
      (mat.uniforms.uSpotCenter.value as THREE.Vector2).set(
        (L.left + L.copyW * 0.45) / Math.max(1, L.w),
        0.54,
      );
    } else {
      (mat.uniforms.uSpotCenter.value as THREE.Vector2).set(0.5, 0.66);
    }
    mat.uniforms.uSpotStrength.value = 0.45 + 0.55 * copyFade;
  });

  return (
    <mesh renderOrder={-10} frustumCulled={false} material={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}

function Ground({ engine }: { engine: Engine }) {
  const size = useThree((s) => s.size);
  const wide = size.width >= 900;
  const cell = wide ? 0.3 : 0.22;
  const aspect = size.width / Math.max(1, size.height);
  const p5 = 1 / Math.tan(((FOV / 2) * Math.PI) / 180);
  const rows = Math.ceil((FAR - NEAR) / cell);
  const n = Math.ceil(((FAR * aspect) / p5 + cell * 2) / cell);
  const cols = 2 * n + 1;
  const span = rows * cell;

  const geo = useMemo(() => {
    const g = instancedGroundBox();
    const count = rows * cols;
    const cells = new Float32Array(count * 2);
    const seeds = new Float32Array(count);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = -n; c <= n; c++) {
        cells[idx * 2] = c * cell;
        cells[idx * 2 + 1] = -(NEAR + r * cell);
        const s = Math.sin((r * 917 + c * 131) * 127.1 + 311.7) * 43758.5453;
        seeds[idx] = s - Math.floor(s);
        idx++;
      }
    }
    g.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
    g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    g.instanceCount = count;
    return g;
  }, [rows, cols, n, cell]);

  useEffect(() => () => geo.dispose(), [geo]);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: groundVertex,
        fragmentShader: groundFragment,
        uniforms: {
          uSpan: { value: new THREE.Vector2(NEAR, span) },
          uFlow: { value: 0 },
          uHalfW: { value: aspect / p5 },
          uCell: { value: cell },
          uCursor: { value: new THREE.Vector3(0, -4, 0) },
          uHolePos: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
          uHoleKin: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] },
          uTop: { value: col(palette.voxel.top) },
          uSide: { value: col(palette.voxel.side) },
          uSideDeep: { value: col(palette.voxel.sideDeep) },
          uRim: { value: col(palette.voxel.rim) },
          uFogColor: { value: col("#e2d3ff") },
          uFogRange: { value: new THREE.Vector2(7, 30) },
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => () => mat.dispose(), [mat]);

  useFrame(() => {
    (mat.uniforms.uSpan.value as THREE.Vector2).set(NEAR, span);
    mat.uniforms.uFlow.value = engine.flow;
    mat.uniforms.uHalfW.value = aspect / p5;
    mat.uniforms.uCell.value = cell;
    (mat.uniforms.uCursor.value as THREE.Vector3).set(
      engine.cursorWorld.x,
      engine.cursorWorld.z,
      engine.cursorWorld.strength,
    );

    const posArr = mat.uniforms.uHolePos.value as THREE.Vector4[];
    const kinArr = mat.uniforms.uHoleKin.value as THREE.Vector4[];
    for (let i = 0; i < 3; i++) {
      const h = engine.holes[i];
      posArr[i].set(h.x, h.z, h.rx, h.rz);
      kinArr[i].set(h.dSpring.x, h.vis, h.glow, h.open);
    }
  });

  return <mesh geometry={geo} material={mat} frustumCulled={false} renderOrder={0} />;
}

function HandRig({ engine, index }: { engine: Engine; index: 0 | 1 }) {
  const hue: Hue = index === 0 ? "rose" : "violet";
  const mirror = index === 0;

  const rootRef = useRef<THREE.Group>(null);
  const yOffRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Mesh>(null);

  const upperCanvas = useMemo(() => createUpperCanvas(), []);
  const cuffCanvas = useMemo(() => createCuffCanvas(hue), [hue]);

  const upperTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(upperCanvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    return tex;
  }, [upperCanvas]);

  const cuffTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(cuffCanvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }, [cuffCanvas]);

  const cuffMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: texVertex,
        fragmentShader: texFragment,
        transparent: true,
        depthTest: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: cuffTex },
          uAlpha: { value: 1 },
        },
      }),
    [cuffTex],
  );

  const upperMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: texVertex,
        fragmentShader: texFragment,
        transparent: true,
        depthTest: true,
        depthWrite: true,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: upperTex },
          uAlpha: { value: 1 },
        },
      }),
    [upperTex],
  );

  const eyeMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: eyeVertex,
        fragmentShader: eyeFragment,
        transparent: true,
        depthTest: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uPupil: { value: new THREE.Vector2(0, 0) },
          uOpen: { value: 1 },
          uInk: { value: col(palette.ink) },
        },
      }),
    [],
  );

  const prevPainted = useRef<{ pose: number; tapDeg: number; folds: Folds; smile: number } | null>(null);

  useEffect(() => {
    paintUpperCanvas(upperCanvas, hue, 0, 0, [0, 0, 0], 1);
    upperTex.needsUpdate = true;
    return () => {
      upperTex.dispose();
      cuffTex.dispose();
      cuffMat.dispose();
      upperMat.dispose();
      eyeMat.dispose();
    };
  }, [upperCanvas, upperTex, cuffTex, cuffMat, upperMat, eyeMat, hue]);

  useFrame(() => {
    const h = engine.hands[index];
    const L = engine.layout;
    const p = engine.proj(h.wristX, L.groundY, G0);
    if (p && rootRef.current) {
      const pxPerW = engine.proj.pxPerWorld(p.d);
      const scaleW = L.s / pxPerW;
      rootRef.current.position.set(p.x, G0, p.z);
      rootRef.current.scale.set(scaleW, scaleW, 1);
    }

    if (yOffRef.current) {
      yOffRef.current.position.set(0, h.yOff, 0);
    }

    if (tiltRef.current) {
      tiltRef.current.rotation.z = -(h.tilt * Math.PI) / 180;
    }

    // Repaint upper texture only when pose, tapDeg, folds, or smile change
    const prev = prevPainted.current;
    const dirty =
      !prev ||
      Math.abs(prev.pose - h.pose) > 1e-4 ||
      Math.abs(prev.tapDeg - h.tapDeg) > 1e-3 ||
      Math.abs(prev.smile - h.smile) > 1e-3 ||
      Math.abs(prev.folds[0] - h.folds[0]) > 1e-3 ||
      Math.abs(prev.folds[1] - h.folds[1]) > 1e-3 ||
      Math.abs(prev.folds[2] - h.folds[2]) > 1e-3;

    if (dirty) {
      paintUpperCanvas(upperCanvas, hue, h.pose, h.tapDeg, h.folds, h.smile);
      upperTex.needsUpdate = true;
      prevPainted.current = {
        pose: h.pose,
        tapDeg: h.tapDeg,
        folds: [h.folds[0], h.folds[1], h.folds[2]],
        smile: h.smile,
      };
    }

    // Update analytical eye quad
    if (eyeRef.current) {
      const ex = lerp(RING.x, PALM_EYE.x, h.pose);
      const ey = lerp(RING.y, PALM_EYE.y, h.pose);
      const eyeX = (mirror ? -1 : 1) * (ex - PIVOT.x);
      const eyeY = PIVOT.y - ey;
      const sc = lerp(1, 1.08, h.pose);
      eyeRef.current.position.set(eyeX, eyeY, 0.04);
      eyeRef.current.scale.set(sc, sc, 1);
    }

    (eyeMat.uniforms.uPupil.value as THREE.Vector2).set(h.eye.px, h.eye.py);
    eyeMat.uniforms.uOpen.value = clamp01(h.eye.open);

    const visible = h.yOff >= -490;
    const alpha = visible ? 1 : 0;
    cuffMat.uniforms.uAlpha.value = alpha;
    upperMat.uniforms.uAlpha.value = alpha;
    if (eyeRef.current) {
      eyeRef.current.visible = visible;
    }
    if (rootRef.current) {
      rootRef.current.visible = h.yOff >= -520;
    }
  });

  const cuffW = CUFF_BOX.x1 - CUFF_BOX.x0;
  const cuffH = CUFF_BOX.y1 - CUFF_BOX.y0;
  const cuffCenterX = (CUFF_BOX.x0 + CUFF_BOX.x1) / 2 - PIVOT.x;
  const cuffCenterY = CUT - (CUFF_BOX.y0 + CUFF_BOX.y1) / 2;

  const upperW = UPPER_BOX.x1 - UPPER_BOX.x0;
  const upperH = UPPER_BOX.y1 - UPPER_BOX.y0;
  const upperCenterX = (UPPER_BOX.x0 + UPPER_BOX.x1) / 2 - PIVOT.x;
  const upperCenterY = PIVOT.y - (UPPER_BOX.y0 + UPPER_BOX.y1) / 2;

  return (
    <group ref={rootRef}>
      <group ref={yOffRef}>
        <group scale={[mirror ? -1 : 1, 1, 1]}>
          <mesh position={[cuffCenterX, cuffCenterY, 0]} material={cuffMat} renderOrder={1}>
            <planeGeometry args={[cuffW, cuffH]} />
          </mesh>
        </group>

        <group ref={tiltRef} position={[0, CUT - PIVOT.y, 0.01]}>
          <group scale={[mirror ? -1 : 1, 1, 1]}>
            <mesh position={[upperCenterX, upperCenterY, 0.01]} material={upperMat} renderOrder={2}>
              <planeGeometry args={[upperW, upperH]} />
            </mesh>
          </group>

          <mesh ref={eyeRef} material={eyeMat} renderOrder={3}>
            <planeGeometry args={[100, 84]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export type GroundSceneProps = {
  engine: Engine;
  onAdvanceReady: (advance: (t: number) => void) => void;
  onReady: () => void;
  onFail: () => void;
};

export default function GroundScene({
  engine,
  onAdvanceReady,
  onReady,
  onFail,
}: GroundSceneProps) {
  return (
    <Canvas
      className="!pointer-events-none !absolute inset-0"
      style={{ pointerEvents: "none" }}
      frameloop="never"
      flat
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: false,
        stencil: false,
        powerPreference: "high-performance",
      }}
      camera={{ fov: FOV, position: [0, CAM_H, 0], rotation: [0, 0, 0], near: 0.1, far: 120 }}
      onCreated={(state) => {
        const cam = state.camera as THREE.PerspectiveCamera;
        cam.projectionMatrix.elements[9] = engine.layout.shift;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        state.gl.domElement.addEventListener("webglcontextlost", () => onFail(), { once: true });
        onAdvanceReady((t: number) => state.advance(t));
        onReady();
      }}
      aria-hidden
    >
      <CameraLensShift engine={engine} />
      <Sky engine={engine} />
      <Ground engine={engine} />
      <HandRig engine={engine} index={0} />
      <HandRig engine={engine} index={1} />
    </Canvas>
  );
}
