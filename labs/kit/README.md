# Lab kit

Shared code for the 3D labs. A lab keeps its own model, motion and text. The kit adds:

| File | What it does |
| --- | --- |
| `look.js` | Studio light, surface finish per material name, contact shading, outlines, dimmed background for a selected part, picking on the graphics processor |
| `flow.js` | Fluid runs in pipes, air streamlines, droplets, oil in the tooth gaps of gear pumps |
| `hands.js` | Name under the pointer, click to select, drag a part to operate it |
| `desk.js` | Camera moves, fade between views, part finder, Zoom to part, keyboard |
| `index.js` | `attach()`, which connects all of it to a viewer |
| `check.cjs` | Operates every built page in a browser and reports pass or fail |

There is no build step for the kit itself. Each lab's `tools/build.mjs` bundles it into the lab's single HTML file.

## Connect a viewer

`oil/web/viewer.js` is the complete example. In order:

1. Import: `import { attach, finish, isSoftware, studio, Streams } from '../../kit/index.js';`
2. Replace the `RoomEnvironment` code with `studio(renderer, scene);` and the software test with `software = isSoftware(renderer);`.
3. In the `root.traverse` that clones materials, wrap the clone: `o.material = finish(o.material.clone());`.
   Do this before the viewer changes any colour. `finish()` chooses the surface from the material name. Add a new name to `names` in `look.js`.
4. Delete the viewer's own `pointerdown`/`pointerup`/raycaster selection. The kit selects parts.
5. After the orbit controls exist and before `bind()`, call `kit = attach({...})` with the fields listed below.
6. Use `kit.render()` instead of `renderer.render(scene, camera)`.
7. In `setView(...)`: call `kit?.cut()` first, and `kit?.arrive()` after the view is framed.
8. In `choose(role)`: `const shown = kit?.focus(role);`. When `shown` is true, skip the viewer's own highlight colours.
9. Let the Home button call `kit.home()`.

Fields for `attach()`:

| Field | Value |
| --- | --- |
| `canvas, stage, renderer, scene, camera, orbit, root` | The viewer's objects. `stage` is the positioned element around the canvas |
| `software, reduce` | No graphics processor, reduced motion |
| `meshes` | `Map(mesh → { owner })`. `owner` is the node that carries `userData.role` |
| `parts` | `{ role: [title, text] }` |
| `anchors, links` | Label tables, used for part names. `links` maps a label to another role |
| `role` | `(owner) => role` |
| `alias` | Optional `{ role: otherRole }`: highlight another role's meshes |
| `wake` | Requests a new picture, for example `() => (dirty = true)` |
| `view, labels, selected, current` | Functions that return the view key, labels on/off, the selected role, the state on screen |
| `apply` | `(state) => …` moves the model to a state without storing it |
| `choose, frame` | The viewer's own functions |
| `hold` | Leaves the guided demo. Called when a part is grabbed |
| `handles` | List of parts that can be operated |

## Make a part operable

```js
{
  views: ['master'],
  node: 'Toe_plate',            // node name in the GLB, or roles: ['toe']
  at: [-25, -35, 191],          // marker position in mm on that node, Blender axes (x right, y away, z up)
  label: 'Left toe pedal',      // name the part, not the action
  get: () => state.l,
  set: (v, done) => press({ l: v }),
  pose: (v) => ({ ...state, l: v }),
  range: [0, 1],
  format: (v) => Math.round(v * 100) + '%',
}
```

- `pose(v)` must move the grabbed node when passed to `apply()`. The kit traces that movement to translate the pointer into a value, so a part always follows the hand, whatever sign the value has. When the whole travel is shorter than 26 pixels, the hand goes further than the part, in the same direction.
- A switch uses `stops: [0, 1]`. A click goes to the next stop, a drag goes to the nearest. Set the value in the viewer only for a stop, and draw the glide with `kit.ease(key, value)` in the motion code.
- A crank uses `range: () => [clock - 4, clock + 4]` with `steps: 96`, and puts `at` on the rim, not on the axis. A running shaft stops when its marker is held. While it runs, a press within 32 pixels of the marker counts, and more on a slow device where the marker jumps further between two pictures.
- `push: true` is for press and hold.
- A control stick uses `plane: true` with pairs of values: `range: [[-1, 1], [-1, 1]]`, `get: () => [roll, pitch]`.
- `set` must leave the guided demo (`manual()`), store the value and refresh the panel, so the panel control and the part always agree.
- Markers closer than 22 pixels (30 on a touch screen) move apart by themselves, so each one can be grabbed. The marker in the hand and those of running parts keep their place.
- The part keeps the distance to the pointer it had when it was grabbed. It must not jump on the first movement.

## Fluids

Marker nodes in the model carry `userData.drive = 'flow'` and `userData.path`. `Streams` replaces them:

```js
const amber = { type: 'liquid', color: 0xffa02c, core: 0xfff3cf, grow: 0.7 };
const breeze = { type: 'air', color: 0x2fb4ff, core: 0xe4f7ff, grow: 0.2, lines: 5, reach: 21 };
flow = new Streams(root, program, (kind, key) => (kind === 'air' ? breeze : amber)); // before root.traverse
flow.update(clock, (kind, key) => strength); // before kit.render(). 0 hides the fluid, 1 is full, -1 runs backward
```

`Pockets` fills the tooth gaps of a gear pump, see `oil/web/viewer.js`.

A lab opens at one of its views when the address names it (`DA40-Oil.html#pump`), and it reports view changes to
the page around it with `postMessage({ view })`. The home page uses both. With reduced motion, a lab opened by a link stays paused.

Colours mean the same in every lab: amber supply, mint metered or return, blue air, orange hot. `flow.tint()` changes the colour along a path, for example hot to cool.

## A page with the details

`detail.js` puts a page over a lab: a drawing that reacts, switches, gauges, steps and a text. Four labs use it
(`electrical/web/regulator.js`, `controls/flapdrive.js`, `fuel/web/feed.js`, `oil/web/trouble.js`). To add one:

1. Copy one of these files. `solve(state)` is the model: it gives the numbers of the gauges, which parts are `on` or `open`, and the sentence `now`. Keep it free of the page, so the lab's check can test it.
2. The head of `detail.js` explains each field and the classes for the drawing. `data-on="x"` in the drawing follows `on.x`, `data-say="x"` follows `text.x`.
3. In the viewer, call `detail({ ...page, back: () => view, wake: () => (dirty = true) })` before `start()`. Give the kit `view: () => !reading() && view`, and let the 3D loop rest while `dialog[open]` exists.
4. Any button with `data-detail="key"` opens the page. Its address is `#key`. Add the key to `views` in `public/app.js`.
5. Say in `.kd-scope` which numbers come from a manual and which are examples.

## Check

```bash
cd labs
export NODE_PATH=$(npm root -g)
node kit/check.cjs                 # every built page that uses the kit
node kit/check.cjs DA40-Oil.html   # one page
TOUCH=1 node kit/check.cjs         # the same with fingers on a phone screen
```

The check drags every handle and fails when a handle changes nothing or when its part moves against the hand.

A view name in a link must not be the id of an element in the page, or the browser scrolls to that element. `test-portal.cjs names` in the repository root checks this for every lab.

Add `?look=full` to a page address to see the full picture on a machine without a graphics processor (slow), or `?look=lite` for the plain one. Test both: selection and handles must work without the full picture too.

## Limits

- Tested with Three.js 0.180. `look.js` draws into a target marked `isXRRenderTarget`, so it gets the same tone mapping and edge smoothing as the canvas. Compare a screenshot before you change the Three.js version.
- Compression may move the origin of a mesh. A part that only the page moves (`rotation`, `position`) needs an empty object as its parent in the Blender model, placed at the pivot. Move that object.
- A view that draws a chart instead of the model must not appear in the `views` of a handle.
- `Streams` type `air` shows the same number of lines at every strength. Hide whole paths to show less air, see `induction/web/viewer.js`.
- Labs run in a sandboxed frame. Do not use storage, network requests or external files.
