# Crystal

A scroll-driven 3D portfolio for Jishad Pukkunnummal: a camera flies through a dark, foggy space past
blocks of frosted glass, and the resume is laid over it as ordinary HTML.

Built with Next.js (App Router), TypeScript, Tailwind CSS, three.js with React Three Fiber, GSAP
ScrollTrigger and Lenis. It is a separate app from the Vite templates in the repository root.

Live at https://crystal-portfolio-seven.vercel.app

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
| 1. Intro | 0 to 20% | The portrait, sealed in a glass monolith | Name, title, summary and availability; then the five layers of the stack and their tools |
| 2. Experience | 20 to 50% | Nothing yet (ten shards planned) | Pinetree FZC, One Million Prompters, Ate-It, Farook College, Kerala State-level recognition, TEDx Farook College, Alhind Group, Screl Info, B.Voc, volunteering |
| 3. Projects | 50 to 80% | Six glass blocks with the project's screens inside | NSS management app, DeVoc OS, Changan UAE, Bin Hilal Holdings, MySkillDB, Cassie Perfumes |
| 4. Contact | 80 to 100% | A particle field that takes a shape for each link | Email, LinkedIn, GitHub, location, languages |

The Alhind apps, Sinca Restaurant, Ma Hawa and the Skilla site are not blocks of their own. They belong
in the detail drawer of the role they were built in. Ate-It was built at Pinetree; it is a leadership
entry in zone 2, for the team-lead role.

Every entry in zone 2 carries a label (work, certification, award, team lead, education, volunteering),
so a certificate is not read as an employer.

## Change the content

- `src/data/resume.ts` is the resume as data. It mirrors `../src/content.js`; if you keep the Vite
  templates, change both.
- `src/data/zones.ts` decides what goes in which zone, in what order, and at which scroll position.
- `src/lib/cameraPath.ts` is the flight path: one keyframe for every 10% of scroll.

### Project screens

A block shows the project's real screens when it has them, and a drawn title card when it does not
(the NSS app and DeVoc OS today). To add or replace one, save the image in `public/screens/` and name
it on the project in `src/data/resume.ts`:

```ts
shape: 'wide',                                                      // 'tall' for phone apps
screens: { browser: '/screens/devoc.jpg', phone: '/screens/devoc-phone.jpg' },
```

Browser screenshots are 1400 x 804, phone screenshots 640 x 1393. A wide block leads with the browser
screen and floats the phone in front; a tall block leads with the phone.

### The portrait

`public/portrait.jpg` is 900 x 1200: the figure cut out and set on the page's background colour
(`#05070A`), so no frame shows inside the glass. To replace it, keep that size and that background. The
person in the current file was only cropped and resized; the background and the glow behind were added.

## Where things are

```
public/
  portrait.jpg            the photo in the intro monolith
  screens/                project screenshots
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
      IceBlock.tsx          the frosted block itself: glass, cursor tilt, frost that clears
      HeroMonolith.tsx      zone 1: the portrait in the largest block
      ProjectMonolith.tsx   zone 3: one project in a block
      ProjectCore.tsx       what is inside a project's block: screens, or a drawn card
      ProjectVault.tsx      places the six blocks along the path
      ContactField.tsx      zone 4: the particles and their four shapes
      AmbientDust.tsx       drifting micro-particles
    hud/                  everything in HTML
      ScrambleText.tsx      text that decodes out of noise
      HudFrame.tsx          corner frame, quality toggle, section links, telemetry
      ZoneSection.tsx       one zone: its stretch of scroll and its fixed panel
      ScrollWindow.tsx      a beat inside a zone, shown for part of its scroll
      ZonePanels.tsx        the resume content of each zone
      VaultList.tsx         the projects as buttons, linked to the 3D blocks
      ContactLinks.tsx      the contact links, linked to the particle field
      WorldLabels.tsx       captions that follow objects in the scene
  data/
    resume.ts             the resume
    zones.ts              the spatial content map
  lib/
    cameraPath.ts         the two splines and the helpers that place things beside them
    frameState.ts         per-frame values shared outside React: scroll, pointer, camera
    quality.ts            the two quality tiers and how one is chosen
    random.ts             a seeded random generator, for layouts that must not change between renders
    store.ts              shared UI state: zone, hover, selection, quality choice
```

## How the layers fit

- The canvas is fixed behind the page and loads on its own, so the text is readable before three.js arrives.
- The resume is real HTML in fixed panels above the canvas. Wrappers use `pointer-events-none`, controls
  use `pointer-events-auto`, so a click that misses a control reaches the scene.
- Every 3D object that can be clicked has an HTML twin. The project list in zone 3 is the keyboard and
  screen-reader route to the blocks, and the contact links drive the particle field.
- Values that change every frame (scroll, pointer, camera position) live in `lib/frameState.ts`, outside
  React. Shared UI state lives in the zustand store.

## How the glass behaves

- A block is frosted at a distance. It clears most of the way when the camera stops at it, and fully
  when it is pointed at. So the screens can be read without finding the hover, which phones do not have.
- The portrait clears as the camera closes in and frosts over again as the camera swings past it.
- Pointing at Email, LinkedIn or GitHub reshapes the particle field into a paper plane, a network or a
  commit graph. On touch screens the field steps through the shapes by itself and lights the matching link.

## Quality

The toggle in the top right switches tiers. Phones and upright tablets start on Performance.

| | High | Performance |
| --- | --- | --- |
| Block material | Refractive glass (`MeshTransmissionMaterial`) | Fresnel shader, one draw call |
| Post-processing | Bloom, lens fringing, grain, vignette | Off |
| Dust particles | 2,600 | 800 |
| Contact field particles | 15,000 | 5,000 |
| Pixel ratio cap | 1.75 | 1.5 |

Reduced-motion settings are respected: no smooth-scroll easing, no camera drift or lean, no particle
flow, and text appears without scrambling.

## What is built

- Zones 1, 3 and 4 in 3D. All four zones in HTML.
- The scaffold: `SceneCanvas`, `CameraRig`, `ScrambleText`, the HUD frame and the quality tiers.

Not built yet:

- Zone 2 shards in 3D. Its content is on the page as a list.
- The glass detail drawer for shards and blocks. Clicking a block already records the selection in the
  store and flies the camera to it.
- Screenshots for the NSS app and DeVoc OS, which show title cards until there are some.

## Go live

The site is deployed on Vercel as the project `crystal-portfolio`, with its Root Directory set to
`crystal`. It does not redeploy by itself from this branch: a new production deployment has to be
started for each change.

`three` is held at 0.187 because the `postprocessing` library does not accept 0.188 yet.
