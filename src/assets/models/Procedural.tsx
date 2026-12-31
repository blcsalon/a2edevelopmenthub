import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { PROC_MAP, PROC_PREFIX } from "../../procedural/bridge";
import type { MotionKind, Rig } from "../../procedural/assets/characters";
import { useStore } from "../../store";

function disposeTree(root: THREE.Object3D) {
  root.traverse((n) => {
    const m = n as THREE.Mesh;
    m.geometry?.dispose();
    const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    mats.forEach((mt) => mt.dispose());
  });
}

/**
 * Renders a procedural (code-built) asset from the ported previs library.
 * Rigged figures get their pose from the Pose param and their walk / run / idle
 * cycles from the Motion param, driven by the timeline clock.
 */
export default function ProceduralModel({ o }: { o: SceneObj }) {
  const id = o.assetId.startsWith(PROC_PREFIX) ? o.assetId.slice(PROC_PREFIX.length) : o.assetId;
  const group = useMemo(() => PROC_MAP.get(id)?.build() ?? new THREE.Group(), [id]);
  const rig = group.userData.rig as Rig | undefined;
  const pose = String(o.params.pose ?? "Stand");
  const motion = (o.params.motion as MotionKind | undefined) ?? "none";

  useEffect(() => () => disposeTree(group), [group]);

  // Colour: materials the kit flags as tintable are multiplied by the chosen colour,
  // relative to the default #cccccc, so the stock colours show through untouched.
  const tintable = useMemo(() => {
    const m = new Map<THREE.MeshStandardMaterial, THREE.Color>();
    group.traverse((n) => {
      const mt = (n as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mt && !Array.isArray(mt) && mt.userData?.tint && !m.has(mt)) m.set(mt, mt.color.clone());
    });
    return m;
  }, [group]);
  useEffect(() => {
    const ref = new THREE.Color("#cccccc");
    const c = new THREE.Color(o.color || "#cccccc");
    const f = new THREE.Color(c.r / ref.r, c.g / ref.g, c.b / ref.b);
    tintable.forEach((base, mt) => mt.color.copy(base).multiply(f));
  }, [tintable, o.color]);

  useEffect(() => {
    if (rig && motion === "none") rig.setPose(pose);
  }, [rig, pose, motion]);

  useFrame((state) => {
    if (!rig || motion === "none") return;
    const st = useStore.getState();
    rig.motion(motion, st.playing ? state.clock.elapsedTime : st.time);
  });

  return <primitive object={group} />;
}
