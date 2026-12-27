# Portfolio templates

Portfolio sites for Jishad Pukkunnummal, built with [three.js](https://threejs.org) and
[Vite](https://vite.dev). They all read the same content file.

**Trace (`trace/`) is the direction being taken forward.** It is an interactive mockup: the structure,
3D stage and content are real, and a few items are still placeholders (listed below).

## Trace

A full-screen 3D stage sits behind the page and moves exactly as far as the page scrolls. The stage is a
road through a landscape (`src/trace/world.js`). The type is Clash Grotesk and DM Mono, with amber as the
one accent.

**The scenery is still being chosen.** Three are built, and the "Scene" row at the bottom of the stage
switches between them (or open `trace/?scene=desert`, `green` or `city`):

| Scene | What is in it |
| --- | --- |
| Desert | Sand with wind ripples, dunes, date palms, scrub and a far ridge of mountains |
| Green | A blue sky with clouds over layered far ranges; wooded hills; broad-leaved trees, firs and poplars; a roadside with gravel shoulders, grass tufts, marker posts, a fence, power lines, hay bales and farmhouses |
| City | A paved plaza with street trees and lamps, low blocks behind it and towers on the horizon; windows light up at dusk and night |

Each scenery has its own colours for morning, dusk and night (`LOOKS` in `world.js`).

**The request is a vehicle on the road.** It changes as the journey goes on: it hops, makes a full turn,
and the next vehicle takes over at the top of the hop behind a flash, with a ring spreading on the road.

| Stretch | Vehicle |
| --- | --- |
| The opening to Changan | A car |
| Open road after Changan | The car becomes a truck carrying tools |
| Bin Hilal | The truck |
| Open road after Bin Hilal | The truck becomes a scooter with a rider |
| The walkthrough and the NSS app | The scooter |
| DeVoc OS and Ate-It | A roller-coaster train on the track |
| Alhind, Sinca, MySkillDB, Cassie and the close | The scooter again |

The two stretches of open road have no text and are each more than two screens of scrolling (`drives`
in the `MIX` list). The rooms stand far apart there, road signs name what is ahead, and the camera stays
low and close on the vehicle while it changes.

The amber line down the middle of the road is lit as far as the request has travelled.

The stage has five 3D designs beside the road, and the page uses all of them. Each design is an act that
shows the work it suits, and the camera travels from act to act as the page scrolls.

| Order | Design | What it shows | Why this design |
| --- | --- | --- | --- |
| 1 | Devices | The opening: Changan on the laptop, Bin Hilal on the phone | A calm first view of the two featured sites |
| 2 | Gallery | **Changan** and **Bin Hilal**, featured | Each gets a room: a large hanging screen with its facts on plates beside it |
| 3 | Exploded phone | The request walkthrough, then the NSS app | The walkthrough is about the layers behind one app |
| 4 | Ball on a track | DeVoc OS and Ate-It | Full-stack work: the ball passes through nearly every gate |
| 5 | Ticket printer | Alhind, Sinca and MySkillDB | All three involve printing, and each ticket carries the store QR code |
| 6 | Devices | Cassie Perfumes, then the close | A store that works on laptop and phone |

The running order is the `MIX` list in `src/trace/main.js`: change a `kind`, move a project id or change
a `ride` to rearrange it. Projects marked `featured: true` in `src/content.js` come first and get the larger gallery
room. The row at the bottom of the stage switches between this mix and each design on its own, in place
(or open `trace/?concept=mix`, or `1` to `5`).

Whatever the design, the script is the same:

- **One request, end to end.** Scrolling walks one real action from the NSS app (an officer recording
  attendance) from the phone, through the API, into the database and back.
- **One stop per project.** The screens are that project's real ones, and only the layers you built
  light up amber.
- **Top bar.** Name, role, Sharjah local time, availability and visa stay visible as plain text.
- **30-second version.** One sheet with the facts, stack, UAE work, store apps and contact buttons. It has
  its own address, `trace/#brief`, so it can be sent on its own.
- **Scan to open.** For the store apps, a button turns the 3D phone to face the reader and shows a QR code.
- **Morning, dusk or night.** The three buttons beside the clock change the light. Morning is a light
  theme with dark text; dusk and night are dark with light text. Until a visitor picks one, the stage follows
  the time in Sharjah. Their choice is kept for the next visit, and `?light=morning` (or `dusk`, `night`)
  opens the page in one.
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
src/trace/            Trace: page, styles, the 3D stage with its five centrepieces, and the landscape and vehicles
src/route/            Route: page, styles, the globe and its land-dot data
scripts/              rebuilds the globe's land dots (npm run make:dots)
```

Each template respects reduced-motion settings, works without WebGL (the 3D scene is hidden and the page
still reads), and adapts to phone screens.

## Go live

The build is a static site. On Vercel, import the repository and keep the defaults (build command
`npm run build`, output directory `dist`). To publish Trace alone, move its page to the root `index.html` and delete the other
template folders under the root and under `src/`.
