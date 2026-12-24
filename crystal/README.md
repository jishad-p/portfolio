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

The page is 1,100 viewport-heights of real scroll. Scroll progress, from 0 to 1, moves the camera along
a spline through five zones. The split lives in `src/data/zones.ts`.

| Zone | Scroll | In the scene | Resume content |
| --- | --- | --- | --- |
| 1. Intro | 0 to 10% | The portrait, sealed in a crystal of its own | Name, title, summary and availability |
| 2. Skills | 10 to 40% | Nine crystals orbiting the portrait, one for each skill group, each carrying its skills as 3D logos | The Skills section of the resume, group for group: Mobile, Frontend, Backend, Security, Databases, Deployment, App Publishing, Tools, AI Tools |
| 3. Experience | 40 to 50% | Nothing yet (ten shards planned) | Pinetree FZC, One Million Prompters, Ate-It, Farook College, Kerala State-level recognition, TEDx Farook College, Alhind Group, Screl Info, B.Voc, volunteering |
| 4. Projects | 50 to 80% | Six glass blocks with the project's screens inside | NSS management app, DeVoc OS, Changan UAE, Bin Hilal Holdings, MySkillDB, Cassie Perfumes |
| 5. Contact | 80 to 100% | A particle field that takes a shape for each link | Email, LinkedIn, GitHub, location, languages |

The Alhind apps, Sinca Restaurant, Ma Hawa and the Skilla site are not blocks of their own. They belong
in the detail drawer of the role they were built in. Ate-It was built at Pinetree; it is a leadership
entry in the Experience zone, for the team-lead role.

Every entry in the Experience zone carries a label (work, certification, award, team lead, education,
volunteering), so a certificate is not read as an employer.

## Change the content

- `src/data/resume.ts` is the resume as data. It mirrors `../src/content.js`; if you keep the Vite
  templates, change both. Its `skills` list is the resume's Skills section, word for word: add a group
  or a skill there and the orbit and the list both pick it up.
- `src/data/zones.ts` decides what goes in which zone, in what order, and at which scroll position.
- `src/lib/cameraPath.ts` is the flight path: one keyframe for every 10% of scroll.

### Skill logos

Each skill in the orbit is a 3D object made from its logo. The marks come from
[Simple Icons](https://simpleicons.org) (CC0), in each brand's own colour, extruded straight back so
the face of the logo is unchanged; brands whose colour is black are shown in their light version. The
logos are trademarks of their owners and are used only to name the technology.

Skills that are ideas (REST APIs, debugging and so on) have plain icons drawn for this site. So do
OpenAI Codex and Google Antigravity, for which no openly licensed logo was available. The table that
pairs each skill name with its mark is at the top of `src/components/canvas/skillIcons.ts`.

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
      HeroMonolith.tsx      intro: the portrait in its crystal
      SkillOrbit.tsx        skills: the crystals circling the portrait
      skillIcons.ts         a 3D object for each skill, built from its logo
      ProjectMonolith.tsx   projects: one project in a block
      ProjectCore.tsx       what is inside a project's block: screens, or a drawn card
      ProjectVault.tsx      places the six blocks along the path
      ContactField.tsx      contact: the particles and their four shapes
      AmbientDust.tsx       drifting micro-particles
    hud/                  everything in HTML
      ScrambleText.tsx      text that decodes out of noise
      HudFrame.tsx          corner frame, sound and quality switches, section links, telemetry
      AutoReturn.tsx        takes the page back to the top after the end
      ZoneSection.tsx       one zone: its stretch of scroll and its fixed panel
      ZonePanels.tsx        the resume content of each zone
      SkillList.tsx         the skill groups as a list, linked to the orbit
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
    sound.ts              the generated soundscape
    store.ts              shared UI state: zone, hover, selection, quality and sound choices
    useActiveSkill.ts     which skill group is at the front of the orbit
```

## How the layers fit

- The canvas is fixed behind the page and loads on its own, so the text is readable before three.js arrives.
- The resume is real HTML in fixed panels above the canvas. Wrappers use `pointer-events-none`, controls
  use `pointer-events-auto`, so a click that misses a control reaches the scene.
- Every 3D object that can be clicked has an HTML twin. The project list in zone 3 is the keyboard and
  screen-reader route to the blocks, and the contact links drive the particle field.
- Values that change every frame (scroll, pointer, camera position) live in `lib/frameState.ts`, outside
  React. Shared UI state lives in the zustand store.

## How the scene behaves

- A block is frosted at a distance. It clears most of the way when the camera stops at it, and fully
  when it is pointed at. So the screens can be read without finding the hover, which phones do not have.
- The portrait has a shape of its own: a natural six-sided crystal with a pointed top, where the
  project blocks are cut slabs. Its broad face is flat, so the glass frosts the photo but never bends
  it. It clears as the camera closes in.
- In the Skills zone the camera rises and circles the monolith. Each scroll stop turns the next skill
  group to the front of the orbit, where its skills fan out and are named. Pointing at a crystal, or at
  a row in the list, does the same, and choosing one scrolls to its stop.
- Pointing at Email, LinkedIn or GitHub reshapes the particle field into a paper plane, a network or a
  commit graph. On touch screens the field steps through the shapes by itself and lights the matching link.
- At the end of the page, after 12 seconds with nothing moving, the page glides back to the top. A
  countdown shows first, and any movement cancels it. Scrolling on past the end goes back at once.

## Sound

Sound is off until the visitor turns it on with the switch in the top right, because browsers do not
allow a page to start audio by itself. The choice is remembered for the next visit.

Nothing is downloaded: `src/lib/sound.ts` generates everything with the Web Audio API.

- A drone: an open chord whose voices swell and fade on their own long cycles, so it never loops.
- Air: a thread of filtered noise that rises a little while the page is scrolling.
- Chimes: soft glass notes on a pentatonic scale, for pointing at something and for each skill stop,
  and a lower pair of notes on arriving in a new zone. They are rate-limited.

The overall level is set by `MASTER_LEVEL` at the top of that file. It fades out when the tab is hidden.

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
flow, no automatic return to the top, and text appears without scrambling.

## What is built

- The intro, skills, projects and contact zones in 3D. All five zones in HTML.
- The scaffold: `SceneCanvas`, `CameraRig`, `ScrambleText`, the HUD frame and the quality tiers.
- The soundscape and the return to the top.

Not built yet:

- The Experience zone in 3D. Its content is on the page as a list.
- The glass detail drawer for shards and blocks. Clicking a block already records the selection in the
  store and flies the camera to it.
- Screenshots for the NSS app and DeVoc OS, which show title cards until there are some.

## Go live

The site is deployed on Vercel as the project `crystal-portfolio`, with its Root Directory set to
`crystal`. It does not redeploy by itself from this branch: a new production deployment has to be
started for each change.

`three` is held at 0.187 because the `postprocessing` library does not accept 0.188 yet.
