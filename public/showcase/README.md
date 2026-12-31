# A2EFlow showcase video slots

The dashboard includes three designed 16:9 video slots. They render a branded production slate until the matching MP4 exists. Add a valid video and redeploy; the slate is replaced automatically.

## Exact files to add

| Showcase slot | Exact file path |
| --- | --- |
| PixVerse V7 | `public/showcase/pixverse-v7-showcase.mp4` |
| Kling 4.5 Preview | `public/showcase/kling-4-5-showcase.mp4` |
| Seedance 2.6 | `public/showcase/seedance-2-6-showcase.mp4` |

## Recommended export

- 16:9 aspect ratio (1920×1080 recommended; 1280×720 also works).
- MP4 container, H.264 video, progressive, yuv420p.
- Omit audio or use AAC; dashboard previews are muted.
- 6–15 seconds, ideally a seamless or clean loop.
- Compress for web delivery; aim for roughly 5–20 MB per clip where quality allows.
- Use representative finished output, not a title card or screen recording of editing UI.

## Add your videos

1. Export each clip using the exact filename above.
2. Copy the MP4 files into this folder.
3. Commit and push the files, then redeploy the site.
4. Open the dashboard. Each valid clip replaces its placeholder automatically.

The videos are not autoplayed on page load. They preview muted on desktop hover/focus; native controls appear when the video is ready. If a file is missing or cannot be decoded, its designed placeholder remains and identifies the missing slot.

Do not rename files unless you also update `src/lib/modelShowcases.ts`. These are showcase assets only and do not affect model availability or generation.
