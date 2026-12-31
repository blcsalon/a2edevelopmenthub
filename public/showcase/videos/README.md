# Homepage showcase videos

The following H.264 MP4 files are committed in this directory. The landing page uses the optimized variants listed as **active**.

| Model | Active landing-page file | Alternate export |
| --- | --- | --- |
| HappyWan | `happywan-output-under-25mb.mp4` | `Happywan-web.mp4` |
| Kling 4.5 | `kling-4-5-showcase-under-25mb.mp4` | `Kling-4.5-web.mp4` |
| PixVerse V7 | `pixverse-v7-showcase.mp4` | `Pixverse-web.mp4` |

The active files are referenced by `src/components/Landing/ReferenceLanding.tsx`. Keep their paths synchronized with that component and the poster images in `public/showcase/posters/`. Do not add duplicate or unoptimized media variants without checking the deployed page's bandwidth and loading behavior.

The `.github/workflows/normalize-showcase-videos.yml` workflow contains the FFmpeg H.264/AAC normalization recipe. Run it only as a deliberate media-maintenance change; it rewrites the MP4s in this directory.
