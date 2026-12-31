# Previz Studio (merged)

Built on the R3F/Zustand studio ("3d-previsualization-studio") and extended with the
procedural asset library from "threejs-3d-asset-creation".

## Kept from the studio base
- React Three Fiber scene, Zustand store with full undo/redo
- Keyframes with ease/linear/step/spline interpolation, timeline and shot list
- Auto-generated shot thumbnails, PiP monitor, camera views, guides
- Schema-driven inspector, six starter templates, JSON scene save/load

## Added from the asset-creation kit
- 9 procedural categories (characters, cameras & grip, lighting, sets, props,
  vehicles, environment, sci-fi & FX, previs markers): about 160 code-built assets
- Rigged figures with a Pose picker (22+ poses) and Motion (walk, run, idle) driven
  by the timeline clock
- Color on procedural assets tints the flagged materials and keeps stock colours at default
- Binary glTF (.glb) export of the placed set, helpers stripped

## Weaknesses addressed
- Imperative engine replaced by declarative scene, with undo/redo covering procedural assets too
- Procedural assets are built once per instance and disposed on removal
- Procedural builders are isolated under src/procedural and do not touch studio code

## Not carried over
- The kit's starter scenes "Outpost" and "Stage" (the studio templates were kept)
- The kit's storyboard board view (the studio shot list with thumbnails covers this)
