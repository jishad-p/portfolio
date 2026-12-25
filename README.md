# Portfolio templates

Portfolio sites for Jishad Pukkunnummal, built with [three.js](https://threejs.org) and
[Vite](https://vite.dev). They all read the same content file.

**Trace (`trace/`) is the direction being taken forward.** It is an interactive mockup: the structure,
3D stage and content are real, and a few items are still placeholders (listed below).

## Trace

A full-screen 3D stage sits behind the page and moves exactly as far as the page scrolls. The colours and
type are warm charcoal, off-white and amber, in Clash Grotesk and DM Mono.

The centrepiece of the stage is still being chosen. All five candidates are built and animated, and the
row at the bottom of the stage switches between them in place (or open `trace/?concept=1` to `5`).
The page opens on design 2:

| # | `concept` | What it is |
| --- | --- | --- |
| 1 | `devices` | A laptop and a phone, with the five layers as plates in front. The laptop shuts and the phone is put down when a project has no website or app. |
| 2 | `ball` | The request is a glowing ball on a track, rolling through one gate per layer as the page scrolls. Each project has its own gates, with its screens on poles above them. |
| 3 | `printer` | One long paper tape. The request prints as a five-step receipt, then every project prints as a ticket. |
| 4 | `phone` | One device with glass sheets for the other layers fanned out behind it. They fold away while it travels. |
| 5 | `gallery` | Every project hangs in a row and the camera walks past. |

Each one follows the same script:

- **One request, end to end.** Scrolling walks one real action from the NSS app (an officer recording
  attendance) from the phone, through the API, into the database and back.
- **One stop per project.** The screens are that project's real ones, and only the layers you built
  light up amber.
- **Top bar.** Name, role, Sharjah local time, availability and visa stay visible as plain text.
- **30-second version.** One sheet with the facts, stack, UAE work, store apps and contact buttons. It has
  its own address, `trace/#brief`, so it can be sent on its own.
- **Scan to open.** For the store apps, a button turns the 3D phone to face the reader and shows a QR code.
- **Sharjah daylight.** The stage's key light follows the time of day in the UAE.
- **Without 3D.** On a machine with no graphics card the page falls back to a plain version with the screens
  shown as pictures. With reduced-motion settings the 3D stays but does not animate.

To check a state by hand, add to the address: `?gl=force` (3D even on software rendering), `?gl=off` (the
plain version), `?hour=18` (the light at 6pm in Sharjah).

Still placeholders in the mockup:

- The second newspaper clipping has no name. Add it to `press` in `src/content.js`.
- DeVoc OS has no screenshots, so its browser shows a title card.
- Student names and admission numbers in the NSS screenshots are blurred.
- The CV file in `src/assets/docs/` still says "Kerala State-level recognition". Replace it with a
  corrected PDF of the same name.

## Earlier templates

Three complete sites built from the same content, kept for comparison.

| Template | Page | The idea |
| --- | --- | --- |
| Layers | `layers/` | A 3D stack of five sheets lights up to show which layers of each product you built. Light, in the resume's ink and yellow. |
| Showroom | `showroom/` | A 3D phone and browser turn on a stage; every project arrives in its own colour. |
| Route | `route/` | A dot-matrix globe follows the career from Kozhikode to Sharjah and draws the route as you scroll. |

The home page (`index.html`) is a chooser that links to all of them.

## Animated mockups

Four more directions exist as lighter mockups under `mockups/`: the page is laid out and the 3D part is
live three.js, but they are not finished sites.

| Mockup | Page | The 3D part |
| --- | --- | --- |
| Listing | `mockups/listing/` | A carousel of 3D phones and browser windows. Drag it or use the arrows. |
| Wall | `mockups/wall/` | A drifting wall of project screens. Hover lifts a screen, a click finds it in the index. |
| Keys | `mockups/keys/` | A keypad of tools. Press a key to list what was built with it. |
| Index | `mockups/index/` | One white phone that follows the pointer and shows the project you point at. |

Their scenes are in `src/mockups/`. The keypad's tool-to-project list is at the top of `src/mockups/keys.js`.

## Run it

```bash
npm install
```

```bash
npm run dev
```

Then open the address Vite prints. To make a production build in `dist/`:

```bash
npm run build
```

## Change the content

Everything the sites say lives in **`src/content.js`**: your details, projects, roles, skills and links.
Edit that file and every template updates.

Things worth knowing there:

- **`layers` and `stack` on a project.** `layers` lists the parts you built. `stack` names the tool for a
  layer and is only filled in where you confirmed it; leave a layer out of `stack` to show it by name alone.
- **Sinca Restaurant** is shown with no company until you confirm where it was built.
- **Phone, WhatsApp, nationality and visa status** are in `person` and shown by Trace. The three earlier
  templates do not show them.
- **`press`** holds the newspaper clippings. The English headlines are translations; check them.

### Real screenshots in the Showroom

Most projects show real screens, kept in `src/assets/screens/`: captures of the live sites for Changan,
Bin Hilal, Cassie Perfumes, Ate-It and MySkillDB, and app screens taken from the store listings for
MySkillDB, Alhind.com and Sinca Restaurant. A project without one (DeVoc OS, the NSS app) gets a drawn
title card instead. To add or replace a
screenshot, save it there as a `.jpg` and name it on the project in `src/content.js`:

```js
screen: shot('devoc'),            // browser window
phoneScreen: shot('devoc-phone'), // phone
```

Browser screenshots should be 1400 x 804, phone screenshots 640 x 1393. If a phone screenshot already
shows the clock and battery (an app screenshot does), add `phoneHasStatusBar: true`.

## Where things are

```
index.html            chooser page
trace/  layers/  showroom/  route/    one HTML page per template
src/content.js        the resume, as data
src/shared/           helpers used by every template (DOM, WebGL setup, base CSS)
src/layers/           Layers: page, styles and the 3D stack
src/showroom/         Showroom: page, styles, the 3D stage and the device title cards
src/trace/            Trace: page, styles, and the 3D stage with its five centrepieces
src/route/            Route: page, styles, the globe and its land-dot data
scripts/              rebuilds the globe's land dots (npm run make:dots)
```

Each template respects reduced-motion settings, works without WebGL (the 3D scene is hidden and the page
still reads), and adapts to phone screens.

## Go live

The build is a static site. On Vercel, import the repository and keep the defaults (build command
`npm run build`, output directory `dist`). To publish Trace alone, move its page to the root `index.html` and delete the other
template folders under the root and under `src/`.
