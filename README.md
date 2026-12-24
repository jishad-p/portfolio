# Portfolio templates

Three working portfolio sites for Jishad Pukkunnummal, built with [three.js](https://threejs.org) and
[Vite](https://vite.dev). All three read the same resume content, so you can compare them like for like and
pick one to take forward.

| Template | Page | The idea |
| --- | --- | --- |
| Layers | `layers/` | A 3D stack of five sheets lights up to show which layers of each product you built. Light, in the resume's ink and yellow. |
| Showroom | `showroom/` | A 3D phone and browser turn on a stage; every project arrives in its own colour. |
| Route | `route/` | A dot-matrix globe follows the career from Kozhikode to Sharjah and draws the route as you scroll. |

The home page (`index.html`) is a chooser that links to all three.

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

## Crystal, the scroll-driven 3D site

`crystal/` is a separate Next.js app: a camera flies through a dark, foggy space past frosted-glass
blocks while the resume sits over it as HTML. It is live at https://crystal-portfolio-seven.vercel.app. It has its own dependencies and its own
[README](crystal/README.md). Nothing below applies to it.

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
Edit that file and all three templates update.

Things worth checking there:

- **Project layers.** For the client sites and DeVoc OS, the `layers` each project lists (website, API,
  database, release) are a reading of the resume, not something it states. Correct them.
- **Sinca Restaurant** is listed as Screl Info work. Change it if that is wrong.
- **Phone number and visa status** are left off the public page on purpose. Add them to `person` and the
  templates if you want them shown.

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
layers/  showroom/  route/    one HTML page per template
src/content.js        the resume, as data
src/shared/           helpers used by every template (DOM, WebGL setup, base CSS)
src/layers/           Layers: page, styles and the 3D stack
src/showroom/         Showroom: page, styles, the 3D stage and the device title cards
src/route/            Route: page, styles, the globe and its land-dot data
scripts/              rebuilds the globe's land dots (npm run make:dots)
```

Each template respects reduced-motion settings, works without WebGL (the 3D scene is hidden and the page
still reads), and adapts to phone screens.

## Go live

The build is a static site. On Vercel, import the repository and keep the defaults (build command
`npm run build`, output directory `dist`). Once you have picked a template, move its page to the root
`index.html` and delete the other two folders under the root and under `src/`.
