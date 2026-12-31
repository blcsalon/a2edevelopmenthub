"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

/**
 * The A2E mark as the Blender-built GLB model (public/brand/a2e-logo.glb),
 * traced from the studio artwork and rendered as real three-dimensional
 * metal: baked light-map falloff multiplied into brushed-steel PBR faces,
 * lime ramps on the wedge and E's swoosh, and a softbox studio environment
 * so the flat faces pick up the same gradients as the reference render.
 * The rebuild pipeline lives in scripts/blender-logo/.
 *
 * The shipped render (`poster`) is the first paint: server-rendered, visible
 * with no JavaScript, and what a visitor sees while the model downloads.
 * Once the scene is up, the canvas crossfades in over it. The model's
 * WORDMARK piece stays hidden by default — the page already sets the name
 * in text beside the mark, and showing both would duplicate it.
 *
 * As it turns, a white shine light travels across the faces and the studio
 * reflections drift, so highlights sweep and shimmer over the metal instead
 * of sitting still; the lime glow breathes with it. With `spin`, the mark
 * auto-rotates slowly and continuously (one full turn in ~29s) instead of
 * swaying back and forth — the hero's treatment; the other mounts keep the
 * sway or a still frame. A spinning mark is also the one pushed back as its
 * section scrolls away: it recedes, shrinks and lifts while the next section
 * (the video stack) takes the screen, then returns as you scroll back up.
 *
 * three.js and the GLB are imported inside the effect, so neither joins the
 * landing page's initial bundle nor blocks the poster. The loop pauses off
 * screen, and under reduced motion (or with `animated={false}`) a single
 * still frame is rendered at a three-quarter angle — the geometry is real,
 * only the turning stops. Decorative throughout.
 */
export function A2EMark3D({
  poster,
  className = "",
  animated = true,
  spin = false,
  interactive = true,
  priority = false,
  includeWordmark = false,
  posterWidth = 1185,
  posterHeight = 350,
}: {
  /** The rendered lockup shown until (and unless) the 3D scene mounts. */
  poster: string;
  className?: string;
  /** Idle sway + pointer parallax. Off: one still frame at a fixed angle. */
  animated?: boolean;
  /** Auto-rotate slowly and continuously instead of swaying. */
  spin?: boolean;
  interactive?: boolean;
  priority?: boolean;
  /** Show the model's own "A2EFlow" piece instead of hiding it (see above). */
  includeWordmark?: boolean;
  posterWidth?: number;
  posterHeight?: number;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    void (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      if (cancelled || !hostRef.current) return;
      const mount = hostRef.current;

      const reduceMotion =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const live = animated && !reduceMotion;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";

      const scene = new THREE.Scene();
      const envTexture = buildStudioEnvironment(THREE, renderer);
      scene.environment = envTexture;
      scene.environmentIntensity = 1.0;
      // A starting drift for the reflections, so even the still frame (reduced
      // motion) catches a highlight at an angle rather than dead-on.
      scene.environmentRotation.y = 0.35;

      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);

      let width = 11.72;
      let height = 3.32;
      const group = new THREE.Group();
      const disposables: { dispose: () => void }[] = [envTexture];
      // Emissive pieces whose glow breathes in the loop (the shimmer).
      const shimmer: Array<{
        material: InstanceType<typeof THREE.MeshStandardMaterial>;
        base: number;
        amp: number;
        speed: number;
        phase: number;
      }> = [];

      try {
        const [gltf, lightTex] = await Promise.all([
          new GLTFLoader().loadAsync("/brand/a2e-logo.glb"),
          new THREE.TextureLoader().loadAsync("/brand/a2e-lightmap.png"),
        ]);
        if (cancelled) return;
        lightTex.colorSpace = THREE.SRGBColorSpace;
        lightTex.flipY = false;
        lightTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        disposables.push(lightTex);

        const materials = buildMarkMaterials(THREE, renderer, lightTex, disposables);
        const shimmerOf = (name: string, amp: number, speed: number, phase: number) => {
          const material = materials.get(name) as InstanceType<typeof THREE.MeshStandardMaterial> | undefined;
          if (material) shimmer.push({ material, base: material.emissiveIntensity, amp, speed, phase });
        };
        shimmerOf("A2E_Glow", 0.5, 1.6, 0);
        shimmerOf("A2E_Swoosh", 0.22, 1.1, 1.2);
        shimmerOf("A2E_Wedge", 0.18, 0.9, 2.1);
        const model = gltf.scene;
        model.traverse((object) => {
          if (object.name === "WORDMARK") object.visible = includeWordmark;
          if (!(object instanceof THREE.Mesh)) return;
          const replace = (material: InstanceType<typeof THREE.Material>) =>
            materials.get(material.name) ?? material;
          object.material = Array.isArray(object.material)
            ? object.material.map(replace)
            : replace(object.material);
        });

        // Frame the visible pieces (the hidden wordmark must not skew it).
        const bbox = new THREE.Box3().setFromObject(model, false);
        const size = bbox.getSize(new THREE.Vector3());
        const centre = bbox.getCenter(new THREE.Vector3());
        width = size.x;
        height = size.y;
        model.position.set(-centre.x, -centre.y, -centre.z);
        group.add(model);
      } catch {
        // The poster stays up; the mark is decorative, never a blank box.
        renderer.domElement.remove();
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        return;
      }
      scene.add(group);

      // Lime spill on E's middle bar, lighting the top bar's underside and
      // spine — positioned in the model's own units (100px = 1 unit).
      const spill = new THREE.PointLight(0xb4ff22, 1.6, 3.4, 2);
      spill.position.set(4.8, 0.9, -0.3);
      scene.add(spill);

      // The travelling shine: a white key that circles the mark in the loop,
      // so a specular highlight sweeps the brushed faces as they turn. The
      // lime rim from behind-right catches the extruded walls' edges.
      const sweep = new THREE.DirectionalLight(0xffffff, 1.5);
      sweep.position.set(-6, 4, 8);
      scene.add(sweep);
      scene.add(sweep.target);
      const rim = new THREE.DirectionalLight(0xb9e33e, 0.9);
      rim.position.set(7, -2, -4);
      scene.add(rim);
      scene.add(rim.target);

      const STATIC_Y = -0.46;
      const STATIC_X = 0.12;
      group.rotation.set(STATIC_X, STATIC_Y, 0);

      let visible = true;
      let firstFrame = false;
      const pointer = { x: 0, y: 0 };
      const current = { y: STATIC_Y, x: STATIC_X, z: 0 };
      // Continuous-spin state: the angle accumulates frame by frame (capped
      // dt, and only while on screen) so it starts at the resting angle
      // whenever the scene mounts and pauses with the loop.
      const SPIN_SPEED = 0.22; // rad/s — one full turn in about 29 seconds
      let spinAngle = 0;
      let lastSpinT = performance.now() / 1000;

      const fit = () => {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        if (w === 0 || h === 0) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
        const fitH = height / 2 / Math.tan(halfFov);
        const fitW = width / 2 / (Math.tan(halfFov) * camera.aspect);
        // Padding absorbs the extra projected width while the mark turns.
        const distance = Math.max(fitH, fitW) * 1.15;
        camera.position.set(0, 0, distance);
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
      };

      const renderOnce = () => {
        if (cancelled) return;
        fit();
        renderer.render(scene, camera);
        if (!firstFrame) {
          firstFrame = true;
          setReady(true);
        }
      };

      const onPointer = (event: PointerEvent) => {
        pointer.x = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
        pointer.y = (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
      };

      const observer =
        typeof IntersectionObserver === "function"
          ? new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; }, { threshold: 0.02 })
          : undefined;
      observer?.observe(mount);

      const resizeObserver =
        typeof ResizeObserver === "function" ? new ResizeObserver(() => renderOnce()) : undefined;
      resizeObserver?.observe(mount);

      let raf = 0;
      let running = false;
      const loop = () => {
        running = false;
        if (cancelled) return;
        if (visible && !document.hidden) {
          const t = performance.now() / 1000;
          const stepped = Math.min(Math.max(t - lastSpinT, 0), 0.05);
          lastSpinT = t;
          if (spin) spinAngle += stepped * SPIN_SPEED;
          const targetY = STATIC_Y
            + (spin ? spinAngle : Math.sin(t * 0.5) * 0.52)
            + (interactive ? pointer.x * 0.22 : 0);
          const targetX = STATIC_X + Math.sin(t * 0.37 + 1.3) * 0.1 + (interactive ? pointer.y * -0.1 : 0);
          const targetZ = Math.sin(t * 0.33 + 0.6) * 0.035;
          current.y += (targetY - current.y) * 0.045;
          current.x += (targetX - current.x) * 0.045;
          current.z += (targetZ - current.z) * 0.03;
          group.rotation.set(current.x, current.y, current.z);
          group.position.y = Math.sin(t * 0.7) * 0.04;

          // Pushed back as the section leaves: the spinning hero mark recedes
          // (away from the camera, shrinking) and lifts while the hero scrolls
          // out, so it hands the screen to the video stack below — and returns
          // in reverse when scrolling back up. Progress is the section's own
          // exit: 0 at the top of the page, 1 when its bottom passes the top.
          if (spin) {
            const section = mount.closest("section");
            const rect = section?.getBoundingClientRect();
            const retreat = rect
              ? THREE.MathUtils.clamp(-rect.top / Math.max(rect.height, 1), 0, 1)
              : 0;
            group.position.z = retreat * -3.2;
            group.position.y += retreat * 0.9;
            group.scale.setScalar(1 - retreat * 0.18);
          }

          // Shine, shimmer, reflectivity: the key light circles the mark and
          // waxes as it passes the faces, the reflected studio drifts with
          // it, and the lime emissives breathe on their own phases.
          const sweepAngle = t * 0.45;
          sweep.position.set(Math.sin(sweepAngle) * 9, 3.5 + Math.cos(sweepAngle * 0.8) * 2.5, 8);
          sweep.intensity = 1.35 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 0.9;
          scene.environmentRotation.y = 0.35 + Math.sin(t * 0.21) * 0.55;
          for (const item of shimmer) {
            item.material.emissiveIntensity = item.base + Math.sin(t * item.speed + item.phase) * item.amp;
          }
          renderer.render(scene, camera);
          if (!firstFrame) {
            firstFrame = true;
            setReady(true);
          }
        }
        raf = requestAnimationFrame(loop);
        running = true;
      };

      fit();
      if (live) {
        if (interactive && typeof window.addEventListener === "function") {
          window.addEventListener("pointermove", onPointer, { passive: true });
        }
        raf = requestAnimationFrame(loop);
        running = true;
      } else {
        renderOnce();
      }

      cleanup = () => {
        cancelled = true;
        if (running) cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onPointer);
        observer?.disconnect();
        resizeObserver?.disconnect();
        scene.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose();
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => material.dispose());
          }
        });
        disposables.forEach((d) => d.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [animated, spin, interactive, poster, includeWordmark]);

  return (
    <div className={`relative ${className}`} data-a2e-mark-3d="true" data-a2e-mark-spin={spin || undefined}>
      <Image
        src={poster}
        alt=""
        aria-hidden="true"
        width={posterWidth}
        height={posterHeight}
        priority={priority}
        unoptimized
        sizes="(max-width: 640px) 300px, (max-width: 1024px) 420px, 640px"
        className={`block h-auto w-full select-none transition-opacity duration-300 ${ready ? "opacity-0" : "opacity-100"}`}
      />
      <div
        ref={hostRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

type ThreeNS = typeof import("three");

/** All logo pieces share one planar UV space: u = (X - 170) / 1185 in reference pixels. */
const uOfPx = (xPx: number) => (xPx - 170) / 1185;
/** The baked light map stores a 1.6x multiplier, so material base colours scale by it. */
const LIGHT_GAIN = 1.6;

/**
 * The model's material recipe: baked light falloff multiplied into metal
 * faces, lime ramps fading the E swoosh and the A wedge in from the glow
 * walls, polished bevels, near-black sides. Keyed by the GLB's material names.
 */
function buildMarkMaterials(
  THREE: ThreeNS,
  renderer: InstanceType<typeof THREE.WebGLRenderer>,
  lightTex: InstanceType<typeof THREE.Texture>,
  disposables: { dispose: () => void }[],
): Map<string, InstanceType<typeof THREE.Material>> {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const brushed = makeBrushedTexture(THREE, aniso);
  disposables.push(brushed);

  const lightWithRamp = (stops: Array<[number, string]>) => {
    const img = lightTex.image as HTMLImageElement;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const g = canvas.getContext("2d")!;
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "multiply";
    const grad = g.createLinearGradient(0, 0, canvas.width, 0);
    for (const [p, col] of stops) grad.addColorStop(Math.min(1, Math.max(0, p)), col);
    g.fillStyle = grad;
    g.fillRect(0, 0, canvas.width, canvas.height);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = false;
    disposables.push(t);
    return t;
  };

  const gain = (hex: number) => new THREE.Color(hex).multiplyScalar(LIGHT_GAIN);
  const metal = (color: number, rough: number, extra: Record<string, unknown> = {}) =>
    new THREE.MeshPhysicalMaterial({
      color: gain(color),
      map: lightTex,
      metalness: 1,
      roughness: rough,
      roughnessMap: brushed,
      bumpMap: brushed,
      bumpScale: 0.4,
      anisotropy: 0.9,
      anisotropyRotation: 0,
      envMapIntensity: 1.45,
      clearcoat: 0.32,
      clearcoatRoughness: 0.22,
      ...extra,
    });

  const swooshMap = lightWithRamp([
    [0, "#ffffff"],
    [uOfPx(1150), "#ffffff"],
    [uOfPx(1215), "#efffa0"],
    [1, "#e6fb7e"],
  ]);
  const swooshEmit = makeRampTexture(THREE, [
    [0, "#000000"],
    [uOfPx(1105), "#000000"],
    [uOfPx(1175), "#44661a"],
    [uOfPx(1225), "#8fc02a"],
    [uOfPx(1275), "#b6e640"],
    [1, "#c4f04c"],
  ], disposables);
  const wedgeMap = lightWithRamp([
    [0, "#f2ffa6"],
    [uOfPx(470), "#e6f0b0"],
    [uOfPx(600), "#ffffff"],
    [1, "#ffffff"],
  ]);
  const wedgeEmit = makeRampTexture(THREE, [
    [0, "#000000"],
    [uOfPx(405), "#000000"],
    [uOfPx(430), "#8cc21c"],
    [uOfPx(480), "#4d6e10"],
    [uOfPx(580), "#000000"],
    [1, "#000000"],
  ], disposables);

  const out = new Map<string, InstanceType<typeof THREE.Material>>([
    ["A2E_Metal", metal(0xd3d7dd, 0.28)],
    ["A2E_Dark", metal(0x6f7580, 0.38, { envMapIntensity: 1.1 })],
    ["A2E_Swoosh", metal(0xd6dae0, 0.28, {
      map: swooshMap,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: swooshEmit,
      emissiveIntensity: 1.5,
    })],
    ["A2E_Wedge", metal(0xcdd1c8, 0.32, {
      map: wedgeMap,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: wedgeEmit,
      emissiveIntensity: 1.3,
    })],
    // Wordmark strokes are only ~10 px wide: plain polished metal (grain would just sparkle).
    ["A2E_Text", new THREE.MeshPhysicalMaterial({
      color: 0xc9ced5, metalness: 1, roughness: 0.24, envMapIntensity: 1.45, clearcoat: 0.25,
    })],
    ["A2E_Side", new THREE.MeshPhysicalMaterial({
      color: 0x30343b, metalness: 0.95, roughness: 0.42, envMapIntensity: 1.05,
    })],
    ["A2E_Bevel", new THREE.MeshPhysicalMaterial({
      color: 0xf5f7fb, metalness: 1, roughness: 0.1, envMapIntensity: 1.6, clearcoat: 0.35,
    })],
    ["A2E_Glow", new THREE.MeshStandardMaterial({
      color: 0x9ae000,
      emissive: new THREE.Color(0.42, 1.0, 0.04),
      emissiveIntensity: 2.6,
      metalness: 0,
      roughness: 0.45,
    })],
  ]);
  out.forEach((m) => disposables.push(m));
  return out;
}

/**
 * A small HDR "photo studio" for image-based lighting: soft boxes at angles
 * around the camera axis so the flat brushed faces pick up gradients (bright
 * on one side, darker on the other) just like the reference render.
 */
function buildStudioEnvironment(THREE: ThreeNS, renderer: InstanceType<typeof THREE.WebGLRenderer>) {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(60, 40, 60),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.012, 0.014, 0.018), side: THREE.BackSide }),
  );
  env.add(room);

  const panel = (
    w: number,
    h: number,
    pos: [number, number, number],
    intensity: number,
    tint: [number, number, number] = [1, 1, 1],
  ) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(tint[0] * intensity, tint[1] * intensity, tint[2] * intensity),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };

  panel(3.4, 14, [-5.8, 2, 18], 1.1, [1, 1, 1.03]);        // A, left leg
  panel(1.3, 16, [-1.4, 2, 18.5], 2.0);                    // narrow bright band (A right / 2 left)
  panel(4.6, 14, [3.0, 2, 18], 0.75, [0.96, 0.98, 1.04]);   // 2 bulb / E spine
  panel(5.6, 14, [6.6, 1, 17], 1.25, [0.88, 0.95, 1.08]);   // E bars
  panel(34, 5, [0, 15, 12], 0.6);                          // wide overhead strip
  panel(26, 2.2, [0, -5, 19], 0.2);                        // low fill
  panel(30, 4, [0, 3, -22], 0.6);                          // rim behind
  panel(5, 14, [-24, 0, 2], 0.7);                          // rim left
  panel(5, 14, [24, 0, 2], 0.8, [0.9, 0.96, 1.05]);        // rim right

  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  env.traverse((o) => {
    const mesh = o as InstanceType<typeof THREE.Mesh>;
    if (mesh.isMesh) {
      mesh.geometry.dispose();
      (mesh.material as InstanceType<typeof THREE.Material>).dispose();
    }
  });
  return tex;
}

/** Horizontal colour ramp in logo-U space. Stops are [u, css colour]. */
function makeRampTexture(
  THREE: ThreeNS,
  stops: Array<[number, string]>,
  disposables: { dispose: () => void }[],
): InstanceType<typeof THREE.CanvasTexture> {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 8;
  const g = canvas.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 1024, 0);
  for (const [p, col] of stops) grad.addColorStop(Math.min(1, Math.max(0, p)), col);
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 8);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  disposables.push(t);
  return t;
}

/** Deterministic PRNG so the brushed grain is identical on every load. */
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Horizontal brushed-steel grain at 1024², used as roughness + bump map. */
function makeBrushedTexture(THREE: ThreeNS, maxAnisotropy: number): InstanceType<typeof THREE.CanvasTexture> {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d")!;
  const rand = makeRng(1337);

  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const rowBase = 0.8 + rand() * 0.2;
    const p1 = rand() * 6.28;
    const p2 = rand() * 6.28;
    const f1 = 0.004 + rand() * 0.01;
    const f2 = 0.02 + rand() * 0.03;
    for (let x = 0; x < w; x++) {
      const m = 0.93 + 0.045 * Math.sin(x * f1 + p1) + 0.025 * Math.sin(x * f2 + p2);
      const v = Math.max(0, Math.min(255, rowBase * m * 255));
      const i = (y * w + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  for (let i = 0; i < 2600; i++) {
    const y = rand() * h;
    const x = rand() * w;
    const len = 60 + rand() * 520;
    const light = rand() > 0.5;
    g.strokeStyle = light ? `rgba(255,255,255,${0.04 + rand() * 0.1})` : `rgba(0,0,0,${0.04 + rand() * 0.12})`;
    g.lineWidth = 0.6 + rand() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + len, y + (rand() - 0.5) * 0.8);
    g.stroke();
  }

  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1.0, 0.36);
  t.anisotropy = maxAnisotropy;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
