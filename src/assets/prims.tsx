import { primitiveShapes } from "../scene/previewBatches";
import { createContext, useContext, useEffect, useRef, type ReactNode, type Ref } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { Vec3 } from "../types";
import { useShared } from "./shared";
import { helperRegistry } from "../scene/live";

export interface MatP {
  color?: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  ei?: number;
  opacity?: number;
  map?: THREE.Texture | null;
  side?: THREE.Side;
  flat?: boolean;
  emap?: THREE.Texture | null;
}
export interface XfP {
  p?: Vec3;
  r?: Vec3;
  s?: Vec3 | number;
  cast?: boolean;
  recv?: boolean;
  children?: ReactNode;
  name?: string;
  mref?: Ref<THREE.Mesh>;
  noRay?: boolean;
}

export const noRaycast = () => null;

export function Mat({ color = "#888", rough = 0.7, metal = 0, emissive, ei = 1, opacity = 1, map, side, flat, emap }: MatP) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={rough}
      metalness={metal}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissive ? ei : 0}
      emissiveMap={emap ?? null}
      transparent={opacity < 1}
      opacity={opacity}
      map={map ?? null}
      side={side}
      flatShading={flat}
      depthWrite={opacity >= 0.99}
    />
  );
}

function useMesh(props: MatP & XfP, kind: string, Geometry: new (a: number, b: number, c?: number, d?: number) => THREE.BufferGeometry, args: [number, number, number?, number?]) {
  const geometry = useShared(kind + ":" + args.join(","), () => new Geometry(...args));
  primitiveShapes.add(geometry);
  const { color = "#888", rough = 0.7, metal = 0, emissive, ei = 1, opacity = 1, map, side, flat, emap } = props;
  const material = useShared(JSON.stringify([color, rough, metal, emissive, ei, opacity, map?.uuid, side, flat, emap?.uuid]), () =>
    new THREE.MeshStandardMaterial({
      color, roughness: rough, metalness: metal, emissive: emissive ?? "#000000",
      emissiveIntensity: emissive ? ei : 0, emissiveMap: emap ?? null, transparent: opacity < 1,
      opacity, map: map ?? null, side: side ?? THREE.FrontSide, flatShading: !!flat, depthWrite: opacity >= 0.99,
    })
  );
  const { p, r, s, cast = true, recv = true, children, name } = props;
  const sc = typeof s === "number" ? ([s, s, s] as Vec3) : s;
  return (
    <mesh
      ref={props.mref}
      geometry={geometry}
      material={material}
      position={p}
      rotation={r}
      scale={sc}
      castShadow={cast && (props.opacity ?? 1) >= 0.99}
      receiveShadow={recv}
      name={name}
      raycast={props.noRay ? noRaycast : undefined}
    >
      {children}
    </mesh>
  );
}

export const Bx = (props: MatP & XfP & { size?: Vec3 }) => useMesh(props, "box", THREE.BoxGeometry, props.size ?? [1, 1, 1]);
export const Cy = (props: MatP & XfP & { r0?: number; rt?: number; rb?: number; h?: number; seg?: number }) =>
  useMesh(props, "cylinder", THREE.CylinderGeometry, [props.rt ?? props.r0 ?? 0.5, props.rb ?? props.r0 ?? 0.5, props.h ?? 1, props.seg ?? 24]);
export const Sp = (props: MatP & XfP & { r0?: number; seg?: number }) => useMesh(props, "sphere", THREE.SphereGeometry, [props.r0 ?? 0.5, props.seg ?? 24, Math.max(8, (props.seg ?? 24) / 2)]);
export const Cn = (props: MatP & XfP & { r0?: number; h?: number; seg?: number }) => useMesh(props, "cone", THREE.ConeGeometry, [props.r0 ?? 0.5, props.h ?? 1, props.seg ?? 24]);
export const Cp = (props: MatP & XfP & { r0?: number; len?: number }) => useMesh(props, "capsule", THREE.CapsuleGeometry, [props.r0 ?? 0.1, props.len ?? 0.5, 6, 14]);
export const Tr = (props: MatP & XfP & { R?: number; r0?: number; seg?: number }) =>
  useMesh(props, "torus", THREE.TorusGeometry, [props.R ?? 0.5, props.r0 ?? 0.05, 12, props.seg ?? 32]);
export const Pl = (props: MatP & XfP & { w?: number; h?: number }) => useMesh({ ...props, cast: props.cast ?? false }, "plane", THREE.PlaneGeometry, [props.w ?? 1, props.h ?? 1]);

/** Group with Vec3 shorthand */
export function G({ p, r, s, children, name }: XfP) {
  const sc = typeof s === "number" ? ([s, s, s] as Vec3) : s;
  return (
    <group position={p} rotation={r} scale={sc} name={name}>
      {children}
    </group>
  );
}

/** Editor-only helper group — hidden in camera view / PiP / captures */
export function Helper({ children, p, r }: { children?: ReactNode; p?: Vec3; r?: Vec3 }) {
  const ref = useRef<THREE.Group>(null);
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.userData.noBounds = true;
    helperRegistry.add(g);
    return () => {
      helperRegistry.delete(g);
    };
  }, []);
  return (
    <group ref={ref} position={p} rotation={r}>
      {children}
    </group>
  );
}

const _wq = new THREE.Quaternion();
const _ws = new THREE.Vector3();
const _wp = new THREE.Vector3();
const _fw = new THREE.Vector3();
const _e = new THREE.Euler();
const _tq = new THREE.Quaternion();

/**
 * A frame anchored at the parent's origin but aligned to the world:
 * Y is world-up, heading follows the parent's world yaw (+ yawOffset).
 * Children live in "floor coordinates": y = 0 is the world floor, and the
 * parent's origin sits at y = H. `onUpdate` receives H and the floor group.
 */
export function GroundAnchor({
  children,
  yawOffset = 0,
  onUpdate,
  followYaw = true,
}: {
  children?: ReactNode;
  yawOffset?: number;
  followYaw?: boolean;
  onUpdate?: (height: number, floor: THREE.Group) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const floor = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    const f = floor.current;
    if (!g || !f || !g.parent) return;
    g.parent.updateWorldMatrix(true, false);
    g.parent.matrixWorld.decompose(_wp, _wq, _ws);
    _fw.set(0, 0, -1).applyQuaternion(_wq);
    const yaw = followYaw ? Math.atan2(-_fw.x, -_fw.z) : 0;
    _e.set(0, yaw + yawOffset, 0);
    _tq.setFromEuler(_e);
    g.quaternion.copy(_wq).invert().multiply(_tq);
    const s = _ws.y || 1;
    g.scale.setScalar(1 / s);
    f.position.y = -_wp.y;
    onUpdate?.(_wp.y, f);
  });
  return (
    <group ref={ref}>
      <group ref={floor}>{children}</group>
    </group>
  );
}

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
/** place a unit (height 1, centered) mesh between two points with given cross-section thickness */
export function placeBar(m: THREE.Object3D | null | undefined, a: THREE.Vector3, b: THREE.Vector3, tx: number, tz = tx) {
  if (!m) return;
  _dir.subVectors(b, a);
  const len = Math.max(1e-4, _dir.length());
  m.position.addVectors(a, b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_up, _dir.multiplyScalar(1 / len));
  m.scale.set(tx, len, tz);
}

/** true inside the asset-browser preview canvas (animates with the wall clock) */
export const PreviewContext = createContext(false);
export const usePreview = () => useContext(PreviewContext);
