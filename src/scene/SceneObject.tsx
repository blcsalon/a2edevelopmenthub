import { Component, memo, useLayoutEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import type { SceneObj } from "../types";
import { retainModelResources } from "../assets/shared";
import { MODEL_COMPONENTS } from "../assets/registry";
import { useStore } from "../store";
import { liveMap, objectRegistry } from "./live";

class Boundary extends Component<{ children: ReactNode; name: string }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  componentDidCatch(e: unknown) {
    console.warn("Asset failed to render:", this.props.name, e);
  }
  render() {
    if (this.state.err)
      return (
        <mesh>
          <boxGeometry args={[0.5, 0.5, 0.5]} />
          <meshBasicMaterial color="#ff4d6d" wireframe />
        </mesh>
      );
    return this.props.children;
  }
}

export const SceneObject = memo(function SceneObject({ obj }: { obj: SceneObj }) {
  const ref = useRef<THREE.Group>(null);
  const Comp = MODEL_COMPONENTS[obj.model];
  const select = useStore((s) => s.select);
  const hideRig = useStore((s) => obj.model === "cinecam" && s.view === "camera");
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    g.userData.objectId = obj.id;
    g.position.set(...obj.position);
    g.rotation.set(...obj.rotation);
    g.scale.set(...obj.scale);
    objectRegistry.set(obj.id, g);
    return () => {
      objectRegistry.delete(obj.id);
      liveMap.delete(obj.id);
    };
  }, [obj.id]);
  useLayoutEffect(() => {
    if (ref.current && obj.model !== "proc") return retainModelResources(ref.current);
  }, [obj]);
  if (!Comp) return null;
  return (
    <group
      ref={ref}
      // Hide physical camera rigs only in the camera output view; keep them visible for scene layout in other views.
      visible={obj.visible && !hideRig}
      onClick={(e) => {
        e.stopPropagation();
        if (useStore.getState().dragging) return;
        select(obj.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <Boundary name={obj.name}>
        <Comp o={obj} />
      </Boundary>
    </group>
  );
});
