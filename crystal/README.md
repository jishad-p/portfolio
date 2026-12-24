# Crystal

A scroll-driven 3D portfolio for Jishad Pukkunnummal: a camera flies through a dark, foggy space past
frosted-glass objects, and the resume is laid over it as ordinary HTML.

Built with Next.js (App Router), TypeScript, Tailwind CSS, three.js with React Three Fiber, GSAP
ScrollTrigger and Lenis. It is a separate app from the Vite templates in the repository root.

This is step 1: the scaffold and the four foundation components. See [What is built](#what-is-built).

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. Other commands: `npm run build`, `npm run lint`, `npm run typecheck`.

## The journey

The page is 900 viewport-heights of real scroll. Scroll progress, from 0 to 1, moves the camera along a
spline through four zones. The split lives in `src/data/zones.ts`.

| Zone | Scroll | In the scene | Resume content |
| --- | --- | --- | --- |
| 1. Intro | 0 to 20% | Hero monolith (step 2) | Name, title, summary, availability, the five layers of the stack and their tools |
| 2. Experience | 20 to 50% | Ten shards in a corridor (step 2) | Pinetree FZC, One Million Prompters, Ate-It, Farook College, Kerala State-level recognition, TEDx Farook College, Alhind Group, Screl Info, B.Voc, volunteering |
| 3. Projects | 50 to 80% | Six frosted blocks in a row | NSS management app, DeVoc OS, Changan UAE, Bin Hilal Holdings, MySkillDB, Cassie Perfumes |
| 4. Contact | 80 to 100% | Particle field (step 2) | Email, LinkedIn, GitHub, location, languages |

The Alhind apps, Sinca Restaurant, Ma Hawa and the Skilla site are not blocks of their own. They belong
in the detail drawer of the role they were built in. Ate-It was built at Pinetree; it is a
leadership shard in zone 2, for the team-lead role.

## Change the content

- `src/data/resume.ts` is the resume as data. It mirrors `../src/content.js`; if you keep the Vite
  templates, change both.
- `src/data/zones.ts` decides what goes in which zone, in what order, and at which scroll position.
- `src/lib/cameraPath.ts` is the flight path: one keyframe for every 10% of scroll.

## Where things are

```
src/
  app/
    layout.tsx            fonts, metadata, no-script fallback
    page.tsx              the three layers: canvas, zone panels, HUD frame
    globals.css           colour and type tokens, ScrambleText and panel rules
  components/
    canvas/               everything inside WebGL
      SceneLoader.tsx       loads the scene in the browser only, as its own chunk
      SceneCanvas.tsx       smooth scroll, the fixed canvas, fog, lights, post-processing
      CameraRig.tsx         scroll-linked camera, mouse lean, framing
      ProjectMonolith.tsx   one frosted block: glass, cursor tilt, hover
      ProjectVault.tsx      places the six blocks along the path
      AmbientDust.tsx       drifting micro-particles
    hud/                  everything in HTML
      ScrambleText.tsx      text that decodes out of noise
      HudFrame.tsx          corner frame, quality toggle, section links, telemetry
      ZoneSection.tsx       one zone: its stretch of scroll and its fixed panel
      ZonePanels.tsx        the resume content of each zone
      VaultList.tsx         the projects as buttons, linked to the 3D blocks
      WorldLabels.tsx       captions that follow objects in the scene
  data/
    resume.ts             the resume
    zones.ts              the spatial content map
  lib/
    cameraPath.ts         the two splines and the helpers that place things beside them
    frameState.ts         per-frame values shared outside React: scroll, pointer, camera
    quality.ts            the two quality tiers and how one is chosen
    store.ts              shared UI state: zone, hover, selection, quality choice
```

## How the layers fit

- The canvas is fixed behind the page and loads on its own, so the text is readable before three.js arrives.
- The resume is real HTML in fixed panels above the canvas. Wrappers use `pointer-events-none`, controls
  use `pointer-events-auto`, so a click that misses a control reaches the scene.
- Every 3D object that can be clicked has an HTML twin. The project list in zone 3 is the keyboard and
  screen-reader route to the blocks.
- Values that change every frame (scroll, pointer, camera position) live in `lib/frameState.ts`, outside
  React. Shared UI state lives in the zustand store.

## Quality

The toggle in the top right switches tiers. Phones and upright tablets start on Performance.

| | High | Performance |
| --- | --- | --- |
| Block material | Refractive glass (`MeshTransmissionMaterial`) | Fresnel shader, one draw call |
| Post-processing | Bloom, lens fringing, grain, vignette | Off |
| Dust particles | 2,600 | 800 |
| Pixel ratio cap | 1.75 | 1.5 |

Reduced-motion settings are respected: no smooth-scroll easing, no camera drift or lean, and text appears
without scrambling.

## What is built

Step 1, done:

- Project scaffold, resume data and the zone map.
- `SceneCanvas`, `CameraRig`, `ProjectMonolith`, `ScrambleText`, and the small pieces they need to run.
- Zone 3 in 3D. All four zones in HTML.

Step 2, not built yet:

- Zone 1 hero monolith.
- Zone 2 shards.
- The glass detail drawer for shards and blocks. Clicking a block already records the selection in the
  store and flies the camera to it.
- Zone 4 particle field, about 15,000 points, morphing between shapes as contact links are hovered.
- Project screenshots sealed inside the blocks in place of the plain slab of colour.

## Go live

On Vercel, import the repository and set the project's Root Directory to `crystal`. The defaults do the rest.

`three` is held at 0.187 because the `postprocessing` library does not accept 0.188 yet.
