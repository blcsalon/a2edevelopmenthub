import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Grid, Lightformer, OrbitControls, Sky, Stars, TransformControls } from "@react-three/drei";
import { useStore, spawn } from "../store";
import { TEMPLATE_VIEWS } from "./packs";
import { SceneObject } from "./SceneObject";
import { computeBounds } from "./bounds";
import { getLive, helperRegistry, objectRegistry, renderApi, viewApi } from "./live";
import { cameraForView, orthoCams, persp, shotCam, viewTargets } from "./viewCams";
import { PreviewBatches } from "./previewBatches";
import { adaptiveProfile, slowWindow, presets, renderPreview, sizeSun } from "./quality";
import { PlaybackClock } from "./playback";
import { sampleObject } from "../anim";
import { retainModelResources } from "../assets/shared";
import { Helper, noRaycast } from "../assets/prims";
import { useTex, type TexKind } from "../assets/textures";
import { DEG, clamp, fitRect, frameAspect, frameVFov, pipRect, rad } from "../utils/math";
import type { FloorKind, SceneObj } from "../types";

let lastDragEnd = 0;

/* ------------------------------ bounds helper ---------------------------- */
const _b = new THREE.Box3();

/* --------------------------- animation + playback ------------------------ */
function AnimationDriver() {
  const clock = useMemo(() => new PlaybackClock(), []);
  const writing = useRef(false);
  useLayoutEffect(() => {
    const reset = () => clock.reset(useStore.getState().time, performance.now());
    reset();
    const unsubscribe = useStore.subscribe((s, prev) => {
      if (!writing.current && (s.playing !== prev.playing || s.time !== prev.time ||
          s.duration !== prev.duration || s.loop !== prev.loop)) reset();
    });
    // Preview freezes while hidden. Real-time recording retains wall-clock time.
    const onVisibility = () => {
      if (!useStore.getState().recording) reset();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [clock]);
  useFrame(() => {
    const s = useStore.getState();
    if (s.playing && (!document.hidden || s.recording)) {
      writing.current = true;
      try {
        useStore.setState(clock.sample(performance.now(), s.duration, s.loop));
      } finally {
        writing.current = false;
      }
    }
    applyTransforms(s, useStore.getState().time);
  }, -2);
  return null;
}

// Thumbnail sampling does not seek the editor, change cameras or touch history.
function applyTransforms(s: ReturnType<typeof useStore.getState>, t: number) {
    for (const o of s.objects) {
      const live = getLive(o.id);
      sampleObject(o, t, live);
      const g = objectRegistry.get(o.id);
      if (!g) continue;
      if (s.dragging && s.selectedId === o.id) continue;
      g.position.copy(live.position);
      g.quaternion.copy(live.quaternion);
      g.scale.copy(live.scale);
    }
}

/* -------------------------------- cameras -------------------------------- */
function ViewManager() {
  const view = useStore((s) => s.view);
  const set = useThree((s) => s.set);
  const size = useThree((s) => s.size);
  const controls = useThree((s) => s.controls) as any;
  const cam = cameraForView(view);

  useLayoutEffect(() => {
    set({ camera: cam as any });
  }, [cam, set]);

  useLayoutEffect(() => {
    for (const c of Object.values(orthoCams)) {
      c.left = -size.width / 2;
      c.right = size.width / 2;
      c.top = size.height / 2;
      c.bottom = -size.height / 2;
      c.updateProjectionMatrix();
    }
    persp.aspect = size.width / Math.max(1, size.height);
    persp.updateProjectionMatrix();
  }, [size]);

  useEffect(() => {
    if (!controls || view === "camera") return;
    controls.target.copy(viewTargets[view]);
    controls.update();
  }, [controls, view]);


  const frameToken = useStore((s) => s.frameToken);
  const handled = useRef(-1);
  useEffect(() => {
    if (!controls || handled.current === frameToken) return;
    handled.current = frameToken;
    const hint = TEMPLATE_VIEWS.get(useStore.getState().templateId ?? "");
    if (hint) {
      viewTargets.persp.set(...hint.target);
      persp.position.set(...hint.pos);
      if (view === "persp") {
        controls.target.set(...hint.target);
        controls.update();
      }
      return;
    }
    const FAR = ["skyline", "ground", "hills", "ocean", "beach", "volcano", "eruption"];
    const objs = useStore.getState().objects.filter((o) => !FAR.includes(o.model));
    const c = new THREE.Vector3();
    objs.forEach((o) => c.add(new THREE.Vector3(...o.position)));
    if (objs.length) c.divideScalar(objs.length);
    let r = 0;
    objs.forEach((o) => (r = Math.max(r, c.distanceTo(new THREE.Vector3(...o.position)))));
    const dist = clamp(r * 1.45 + 6, 9, 900);
    const dir = new THREE.Vector3(0.55, 0.42, 0.85).normalize();
    c.y = 1;
    viewTargets.persp.copy(c);
    persp.position.copy(c).addScaledVector(dir, dist);
    if (view === "persp") {
      controls.target.copy(c);
      controls.update();
    }
  }, [controls, frameToken, view]);

  useEffect(() => {
    viewApi.focusSelected = () => {
      const st = useStore.getState();
      const g = st.selectedId ? objectRegistry.get(st.selectedId) : null;
      if (!g || !controls || view === "camera") return;
      computeBounds(g, _b);
      if (_b.isEmpty()) _b.setFromCenterAndSize(g.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(1, 1, 1));
      const center = _b.getCenter(new THREE.Vector3());
      const radius = Math.max(0.6, _b.getSize(new THREE.Vector3()).length() / 2);
      const c = cam as THREE.PerspectiveCamera | THREE.OrthographicCamera;
      if ((c as THREE.PerspectiveCamera).isPerspectiveCamera) {
        const dir = c.position.clone().sub(controls.target).normalize();
        controls.target.copy(center);
        c.position.copy(center).addScaledVector(dir, Math.max(2.5, radius * 2.8));
      } else {
        const delta = center.clone().sub(controls.target);
        controls.target.copy(center);
        c.position.add(delta);
        (c as THREE.OrthographicCamera).zoom = clamp(Math.min(size.width, size.height) / (radius * 3.2), 4, 300);
        c.updateProjectionMatrix();
      }
      viewTargets[view].copy(controls.target);
      controls.update();
    };
    viewApi.resetView = () => {
      if (!controls || view === "camera") return;
      if (view === "persp") {
        persp.position.set(10, 6.5, 12);
        controls.target.set(0, 1, 0);
      } else {
        const c = orthoCams[view];
        c.zoom = 32;
        controls.target.set(0, view === "top" ? 0 : 3, 0);
        c.position.set(view === "side" ? 120 : 0, view === "top" ? 120 : 3, view === "front" ? 120 : view === "top" ? 0.0001 : 0);
        c.updateProjectionMatrix();
      }
      viewTargets[view].copy(controls.target);
      controls.update();
    };
  }, [controls, cam, view, size]);

  useFrame(() => {
    if (controls && view !== "camera") {
      spawn.x = Math.round(controls.target.x * 2) / 2;
      spawn.z = Math.round(controls.target.z * 2) / 2;
    }
  });

  return (
    <OrbitControls
      makeDefault
      camera={cam as any}
      enabled={view !== "camera"}
      enableRotate={view === "persp"}
      screenSpacePanning
      maxPolarAngle={Math.PI * 0.495}
      minDistance={0.4}
      maxDistance={1200}
      minZoom={2}
      maxZoom={500}
      zoomSpeed={0.9}
      onChange={(e: any) => {
        if (view !== "camera" && e?.target?.target) {
          viewTargets[view].copy(e.target.target);
          orbitUntil = performance.now() + 650;
        }
      }}
    />
  );
}

/* ---------------------------------- gizmo -------------------------------- */
function Gizmo() {
  // Drei detaches the target on unmount, but its primitive owns pointer
  // listeners and geometry. Allow Strict Mode to reattach the same ref.
  const controlsRef = useMemo(() => {
    let active: { dispose(): void } | null = null;
    return (next: typeof active) => {
      const previous = active;
      active = next;
      if (previous && previous !== next) queueMicrotask(() => {
        if (previous !== active) previous.dispose();
      });
    };
  }, []);
  const sel = useStore((s) => s.selectedId);
  const mode = useStore((s) => s.gizmo);
  const snap = useStore((s) => s.snap);
  const view = useStore((s) => s.view);
  const locked = useStore((s) => s.objects.find((o) => o.id === s.selectedId)?.locked);
  const setTransform = useStore((s) => s.setTransform);
  const [target, setTarget] = useState<THREE.Object3D | null>(null);
  useFrame(() => {
    const t = sel ? objectRegistry.get(sel) ?? null : null;
    if (t !== target) setTarget(t);
  });
  if (!target || !sel || view === "camera" || locked) return null;
  return (
    <Helper>
      <TransformControls
        ref={controlsRef}
        object={target}
        mode={mode}
        size={0.85}
        translationSnap={snap.on ? snap.move : null}
        rotationSnap={snap.on ? rad(snap.rot) : null}
        scaleSnap={snap.on ? snap.scl : null}
        onMouseDown={() => {
          useStore.setState({ dragging: true });
        }}
        onMouseUp={() => {
          const o = objectRegistry.get(sel);
          if (o) {
            setTransform(sel, {
              position: [o.position.x, o.position.y, o.position.z],
              rotation: [o.rotation.x, o.rotation.y, o.rotation.z],
              scale: [o.scale.x, o.scale.y, o.scale.z],
            });
          }
          lastDragEnd = performance.now();
          useStore.setState({ dragging: false });
        }}
      />
    </Helper>
  );
}

function SelectionBox() {
  const ref = useRef<THREE.LineSegments>(null);
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), []);
  const box = useMemo(() => new THREE.Box3(), []);
  useFrame(() => {
    const l = ref.current;
    if (!l) return;
    const id = useStore.getState().selectedId;
    const g = id ? objectRegistry.get(id) : null;
    if (!g) {
      l.visible = false;
      return;
    }
    computeBounds(g, box);
    if (box.isEmpty()) {
      l.visible = false;
      return;
    }
    l.visible = true;
    box.getCenter(l.position);
    box.getSize(l.scale);
    l.scale.addScalar(0.06);
  });
  return (
    <Helper>
      <lineSegments ref={ref} geometry={geo} raycast={noRaycast} frustumCulled={false}>
        <lineBasicMaterial color="#fbbf24" transparent opacity={0.95} depthTest={false} />
      </lineSegments>
    </Helper>
  );
}

/* ------------------------------ studio / env ----------------------------- */
const FLOORS: Record<Exclude<FloorKind, "none">, { tex?: TexKind; color: string; rough: number; tile: number; bg?: string }> = {
  studio: { tex: "concrete", color: "#58606c", rough: 0.88, tile: 6 },
  "cyc-white": { color: "#efefef", rough: 0.85, tile: 1, bg: "#efefef" },
  "cyc-black": { color: "#0c0c0e", rough: 0.55, tile: 1, bg: "#0c0c0e" },
  green: { color: "#00b140", rough: 0.95, tile: 1, bg: "#00b140" },
  grass: { tex: "grass", color: "#ffffff", rough: 1, tile: 4 },
  asphalt: { tex: "asphalt", color: "#ffffff", rough: 0.95, tile: 3 },
  sand: { tex: "sand", color: "#ffffff", rough: 1, tile: 6 },
  snow: { tex: "snow", color: "#ffffff", rough: 0.9, tile: 6 },
  concrete: { tex: "concrete", color: "#ffffff", rough: 0.9, tile: 4 },
  wood: { tex: "wood", color: "#ffffff", rough: 0.7, tile: 2 },
};

function Floor({ kind }: { kind: Exclude<FloorKind, "none"> }) {
  const f = FLOORS[kind];
  const tex = useTex(f.tex ?? "concrete", 400 / f.tile, 400 / f.tile);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.002, 0]}>
      <planeGeometry args={[600, 600]} />
      <meshStandardMaterial color={f.color} map={f.tex ? tex : null} roughness={f.rough} metalness={kind === "cyc-black" ? 0.2 : 0} />
    </mesh>
  );
}

function Studio() {
  // Drei owns the Sky primitive, so Fiber won't dispose its geometry on a
  // conditional unmount. Reuse it for indoor/outdoor transitions.
  const sky = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    if (sky.current) return retainModelResources(sky.current);
  }, []);
  const s = useStore((st) => st.settings);
  const view = useStore((st) => st.view);
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    gl.toneMappingExposure = s.exposure;
  }, [gl, s.exposure]);
  const ortho = view === "top" || view === "front" || view === "side";
  const el = s.sunEl * DEG;
  const az = s.sunAz * DEG;
  const dir = useMemo(() => new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), [az, el]);
  const dayF = clamp((Math.sin(el) + 0.08) / 0.4, 0, 1);
  const sunI = s.sky ? s.sunIntensity * clamp(Math.sin(el) * 1.4, 0, 1) : 0;
  const warm = clamp(Math.sin(el) * 3, 0, 1);
  const sunColor = useMemo(() => new THREE.Color("#ff9a4d").lerp(new THREE.Color("#fff6e6"), warm), [warm]);
  const floor = s.floor;
  const cfg = floor !== "none" ? FLOORS[floor] : null;
  const bg = ortho ? "#0f1217" : s.sky ? "#05070c" : cfg?.bg ?? s.bg;
  const hemiI = s.ambient * (s.sky ? 0.15 + 0.85 * dayF : 1) * 1.7;
  const skyCol = useMemo(() => new THREE.Color("#0c1530").lerp(new THREE.Color("#bcd6ff"), s.sky ? dayF : 0.5), [dayF, s.sky]);
  const envI = s.sky ? 0.18 + 0.6 * dayF * Math.min(1.5, s.ambient * 2) : 0.2 + s.ambient * 0.9;
  const fogColor = s.fog ? s.fogColor : bg;
  const lightGrid = floor === "cyc-white";
  const showSky = s.sky && !ortho;
  return (
    <>
      <color attach="background" args={[bg]} />
      {s.fog ? <fogExp2 attach="fog" args={[fogColor, s.fogDensity]} /> : cfg?.bg && !ortho ? <fog attach="fog" args={[fogColor, 30, 130]} /> : null}
      <hemisphereLight args={[skyCol, "#2b2a2e", hemiI]} />
      {s.sky && sunI > 0 && (
        <directionalLight
          name="studio-sun"
          position={dir.clone().multiplyScalar(45).toArray()}
          intensity={sunI}
          color={sunColor}
          castShadow={s.shadows}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-32}
          shadow-camera-right={32}
          shadow-camera-top={32}
          shadow-camera-bottom={-32}
          shadow-camera-near={1}
          shadow-camera-far={120}
          shadow-bias={-0.0004}
          shadow-normalBias={0.04}
        />
      )}
      {s.sky && dayF < 1 && <directionalLight position={[-20, 30, 15]} intensity={0.5 * (1 - dayF)} color="#7f9bff" />}
      <group ref={sky} visible={showSky}>
        <Sky sunPosition={dir.toArray()} turbidity={s.sunEl < 12 ? 8 : 3} rayleigh={s.sunEl < 6 ? 2.2 : 1} mieCoefficient={0.006} mieDirectionalG={0.85} />
      </group>
      {showSky && dayF < 0.8 && <Stars radius={400} depth={60} count={3500} factor={6} saturation={0} fade speed={0.4} />}
      <Environment resolution={128} environmentIntensity={envI}>
        <Lightformer form="rect" intensity={2.2} position={[0, 6, -6]} scale={[14, 6, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={1.2} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} color="#cfe0ff" />
        <Lightformer form="rect" intensity={1.0} position={[8, 2, 3]} rotation-y={-Math.PI / 2} scale={[10, 3, 1]} color="#ffe2c4" />
        <Lightformer form="ring" intensity={1.6} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={7} color="#ffffff" />
      </Environment>
      {floor !== "none" && <Floor kind={floor} />}
      {s.grid && (
        <Helper>
          <Grid
            position={[0, 0.004, 0]}
            args={[10, 10]}
            infiniteGrid
            cellSize={1}
            sectionSize={5}
            cellThickness={0.6}
            sectionThickness={1.2}
            cellColor={lightGrid ? "#b7bcc6" : "#3b4352"}
            sectionColor={lightGrid ? "#8d93a0" : "#5b6579"}
            fadeDistance={ortho ? 260 : 70}
            fadeStrength={1.6}
          />
          <axesHelper args={[1.5]} position={[0, 0.01, 0]} raycast={noRaycast} />
        </Helper>
      )}
    </>
  );
}

/* ------------------------------ render loop ------------------------------ */
const _sc = new THREE.Vector3();
function configureShotCam(cam: THREE.PerspectiveCamera, obj: SceneObj, group: THREE.Object3D, vw: number, vh: number, margin: number) {
  group.updateWorldMatrix(true, false);
  group.matrixWorld.decompose(cam.position, cam.quaternion, _sc);
  const live = getLive(obj.id);
  const focal = live.params.focal ?? (obj.params.focal as number);
  const aspKey = obj.params.aspect as string;
  const asp = frameAspect(aspKey);
  const vf = frameVFov(obj.params.sensor as string, aspKey, focal);
  const gate = fitRect(vw, vh, asp, margin);
  const t = (Math.tan(vf / 2) * vh) / Math.max(1, gate.h);
  cam.fov = (2 * Math.atan(t)) / DEG;
  cam.aspect = vw / Math.max(1, vh);
  cam.near = 0.05;
  cam.far = 2500;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
}

let orbitUntil = 0;

function RenderLoop() {
  const batches = useMemo(() => new PreviewBatches(), []);
  useEffect(() => () => batches.dispose(), [batches]);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const budget = useRef({ token: -1, activeUntil: 0, frames: 0, seconds: 0, slow: false, lastShadow: 0, resolution: 0 });
  useFrame((state, delta) => {
    const st = useStore.getState();
    const b = budget.current;
    if (b.token !== st.frameToken) {
      b.token = st.frameToken;
      batches.dispose();
      b.slow = false;
      b.activeUntil = performance.now() + 1200;
      b.seconds = b.frames = b.lastShadow = b.resolution = 0;
    }
    const now = performance.now();
    if (st.dragging || st.playing) b.activeUntil = now + 850;
    const active = now < Math.max(orbitUntil, b.activeUntil);
    if (st.quality === "Auto" && !st.recording && delta < 0.5 && !document.hidden) {
      b.seconds += delta;
      if (++b.frames === 60) {
        b.slow = slowWindow(b.slow, b.seconds);
        b.seconds = b.frames = 0;
      }
    }
    const preview = st.quality === "Auto" ? adaptiveProfile(b.slow, active, st.objects.length > 60) : presets[st.quality];
    const capture = st.recording || renderApi.queue.some(job => job.time === undefined);
    const profile = capture && preview !== presets.Ultra ? presets.High : preview;
    const dpr = Math.min(profile.dpr, Math.max(1, window.devicePixelRatio));
    if (gl.getPixelRatio() !== dpr) gl.setPixelRatio(dpr);
    gl.shadowMap.autoUpdate = false;
    if (b.resolution !== profile.shadow || b.lastShadow === 0 || st.dragging ||
        profile.interval === 1 || now - b.lastShadow >= profile.interval * 1000 / 30 || renderApi.queue.length) {
      sizeSun(scene, profile.shadow);
      gl.shadowMap.needsUpdate = true;
      b.resolution = profile.shadow;
      b.lastShadow = now;
    }
    const W = state.size.width;
    const H = state.size.height;
    if (W < 4 || H < 4) return;
    const camObj = st.objects.find((o) => o.id === st.activeCameraId && o.model === "cinecam") ?? null;
    const camGroup = camObj ? objectRegistry.get(camObj.id) : undefined;
    const setHelpers = (v: boolean) => helperRegistry.forEach((h) => (h.visible = v));
    const inCamView = st.view === "camera" && !!camObj && !!camGroup;

    // thumbnail / frame captures
    if (renderApi.queue.length && camObj && camGroup) {
      const jobs = renderApi.queue.splice(0);
      for (const job of jobs) {
        const obj = st.objects.find((o) => o.id === job.cameraId && o.model === "cinecam") ?? camObj;
        const grp = objectRegistry.get(obj.id);
        if (!grp) {
          job.resolve(null);
          continue;
        }
        if (job.time !== undefined) applyTransforms(st, job.time);
        const asp = frameAspect(obj.params.aspect as string);
        const r = fitRect(W, H, asp, 0);
        setHelpers(false);
        configureShotCam(shotCam, obj, grp, r.w, r.h, 0);
        grp.visible = false;
        const by = H - r.y - r.h;
        gl.setScissorTest(true);
        gl.setViewport(r.x, by, r.w, r.h);
        gl.setScissor(r.x, by, r.w, r.h);
        try {
          gl.render(scene, shotCam);
        } finally {
          if (job.time !== undefined) {
            applyTransforms(st, st.time);
            gl.shadowMap.needsUpdate = true;
          }
        }
        gl.setScissorTest(false);
        gl.setViewport(0, 0, W, H);
        grp.visible = st.view !== "camera" && obj.visible;
        try {
          const dpr = gl.getPixelRatio();
          const ow = job.width;
          const oh = Math.round(ow / asp);
          const c = document.createElement("canvas");
          c.width = ow;
          c.height = oh;
          const ctx = c.getContext("2d")!;
          ctx.drawImage(gl.domElement, r.x * dpr, r.y * dpr, r.w * dpr, r.h * dpr, 0, 0, ow, oh);
          job.resolve(c.toDataURL("image/jpeg", 0.85));
        } catch {
          job.resolve(null);
        }
      }
    } else if (renderApi.queue.length) {
      renderApi.queue.splice(0).forEach((j) => j.resolve(null));
    }

    gl.setScissorTest(false);
    gl.setViewport(0, 0, W, H);
    if (inCamView && camObj && camGroup) {
      setHelpers(false);
      configureShotCam(shotCam, camObj, camGroup, W, H, st.guides.overscan ? 0.07 : 0);
      camGroup.visible = false;
      renderPreview(gl, scene, shotCam, profile === presets.Performance, batches);
      camGroup.visible = st.view !== "camera" && camObj.visible;
    } else {
      setHelpers(st.showHelpers);
      renderPreview(gl, scene, st.view === "camera" ? persp : state.camera, profile === presets.Performance, batches);
    }

    if (st.pip && st.view !== "camera" && camObj && camGroup) {
      // Inside this branch the `st.view !== "camera"` guard above is already true,
      // so the restore is just the camera object's own visibility. Comparing again
      // here narrowed the type to an empty set and failed the build.
      const asp = frameAspect(camObj.params.aspect as string);
      const r = pipRect(W, H, asp);
      setHelpers(false);
      configureShotCam(shotCam, camObj, camGroup, r.w, r.h, 0);
      camGroup.visible = false;
      const by = H - r.y - r.h;
      gl.setScissorTest(true);
      gl.setViewport(r.x, by, r.w, r.h);
      gl.setScissor(r.x, by, r.w, r.h);
      gl.render(scene, shotCam);
      gl.setScissorTest(false);
      gl.setViewport(0, 0, W, H);
      camGroup.visible = camObj.visible;
    }
    setHelpers(inCamView ? false : st.showHelpers);
  }, 1);
  return null;
}

/* --------------------------------- scene --------------------------------- */
function Objects() {
  const objects = useStore((s) => s.objects);
  return (
    <>
      {objects.map((o) => (
        <SceneObject key={o.id} obj={o} />
      ))}
    </>
  );
}

export default function Viewport() {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 1.5]}
      camera={persp}
      // Prefer the broadly compatible browser-selected adapter. Forcing the
      // high-performance GPU can fail on machines using integrated/software
      // rendering, leaving R3F with no canvas at all.
      gl={{ antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: false }}
      fallback={
        <div className="absolute inset-0 flex items-center justify-center bg-[#0f1217] p-6 text-center text-sm text-zinc-300">
          <div className="max-w-md space-y-2">
            <div className="font-semibold text-amber-300">3D viewport unavailable</div>
            <p className="text-zinc-400">Your browser could not create a WebGL2 graphics context. Enable hardware acceleration in your browser, then restart it and reload Previz Studio.</p>
          </div>
        </div>
      }
      onCreated={({ gl }) => {
        // Mark the actual editor viewport canvas. Asset-library previews use
        // separate canvases and must never be selected for video export.
        gl.domElement.dataset.previzRenderer = "main";
      }}
      onPointerMissed={() => {
        if (performance.now() - lastDragEnd < 300) return;
        useStore.getState().select(null);
      }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Suspense fallback={null}>
        <AnimationDriver />
        <ViewManager />
        <Studio />
        <Objects />
        <Gizmo />
        <SelectionBox />
        <RenderLoop />
      </Suspense>
    </Canvas>
  );
}
