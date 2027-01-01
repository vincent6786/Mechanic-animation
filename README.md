# DA40 Systems Lab | Classroom site

This standalone branch contains a static Vercel project. The entry point is public/index.html. Select the Other framework preset and public output directory. No installation, secrets, external data service or build command is required.

Run python3 check.py to verify the 18 systems with their 21 pages and one compatibility redirect, and 16 model archives. Use python3 -m http.server 8000 --directory public for a local preview.

Select the chain icon to share a particular system. The link opens a fresh simulation. Saved systems stay in the current browser. The site includes illustrative mechanisms and scenarios for study only. Use the approved aircraft documents for actual operations.

## Aircraft explorer

Use **Explore in 3D** in the Hangar or open `explorer.html`. The airframe lab and its existing lesson addresses still work. The standalone file is also available under Resources. Its model, fonts and exercises work offline. Following a link to another lab requires the site.

The system and part IDs in `labs/explorer/atlas.js` are bookmarks. Try `explorer.html#fuel`, `explorer.html#gmu` and `explorer.html#actuator`. Changing the view keeps the same engine, bus, flap, control and door state. Selecting a demonstration loads a fresh state. Links to individual labs open separate simulations. Find the part runs a randomized identification exercise and keeps the results in memory for the session.

`explorer.html#round` is the walk-around in the order of the school's procedures. Its nine stations are the array `stations` in `labs/explorer/atlas.js`: `[name, label, point, eye, span, page, lab, parts, points]`. `parts` are the ids that get a label at this station, `points` the lines to tick, in our own words. The page Flight links to it. A part opened from a station shows a button back to it.

The [exterior walk-around](https://mechanic-animation-da40-180.vercel.app/explorer.html#walk) uses the Lycoming configuration in Diamond AMM 6.02.01 Rev. 7, in particular 05-28-50, 12-10, 21-00 figure 2, 28-10, 52-10, 52-40, 56-10 figure 1, 71-10 and 78-00. The [left](https://www.cadf.org.tw/blog/448) and [right](https://generalaviationnews.com/2023/02/02/sweet-sixteen-for-the-california-capital-airshow/) views of N876BR inform the green and gray paint scheme, step orientation, glazing and initial equipment. The exterior has no registration. Geometry, markings and fitting stations are illustrative. Compare the optional forward pair of air inlets (OÄM 40-099) with the standard left stub-wing inlet at `#stub`. A second emergency window is an independent option. The direct-vision panels are shown closed.

The [Vents view](https://mechanic-animation-da40-180.vercel.app/explorer.html#ventilation) follows the Lycoming installation in DA 40 AMM 6.02.01 Rev. 7, 21-00-00 pp. 1–4, figures 1 and 2. Select **In flight** or switch on **Ram-air demo** while parked. Use **X-ray** for the airframe context or **Open** to see the passages. Pick a vent and adjust its opening, tilt and swivel. The N876BR photos above show a forward recess behind the cowling on each side. The explorer, Hangar and cabin lesson therefore start with the additional ventilation system enabled (OÄM 40-099, AMM 21-00-00 p. 3). This is a photo reference for N876BR. Check other aircraft individually. The walk-around and ventilation views share this setting. It controls both forward inlets, their hoses and the two extra lower panel outlets. The left stub-wing collector remains installed.

The [DA 40 AFM, §7.4, p. 7-12](https://flygenesis.ca/wp-content/uploads/2014/12/DA40_POH.pdf#page=238) and [Diamond XLT interior photos, p. 4](https://www.shorelineaviation.net/wp-content/uploads/2019/01/N478DS-Brochure.pdf#page=4) inform the panel, side and tandem overhead nozzles. The model illustrates the concealed front branches, hardware, locations and adjustment ranges. These sources do not establish an individual aircraft's installation. `explorer/airpaths.js` models which passages carry air. `explorer/ventilation.js` shares the duct centerlines with `explorer/air-streams.js`. Highlights move along the ducts and follow the adjustable nozzles. The 3D views use the same projection for the airflow. The animation assumes a closed cabin, shows an illustrative heater slipstream during a ground run and omits residual heat, pressure and flow-rate calculations.

The explorer replaces the old fuselage, canopy, cowl and wing details at build and load time. `explorer/exterior.js` builds these parts in millimetres and attaches them to the original hinge and skin nodes in the closed pose. Every page that shows the whole aircraft uses the same outside: explorer, airframe, flight controls, aerodynamics, cabin and cooling labs, the integrated simulator and the hangar map. The engine compartment lab uses the same cowling.

To change the shape of the aircraft, edit only these files in `labs/`:

- `aircraft/web/proportions.js` moves the parts of the first model to stations measured on photographs (about ±5 cm). `reshape(gltf)` does it once after loading. `placed([x, y, z], hold)` moves a single point, for example a label or a camera target. Push rods stay attached to their levers.
- `aircraft/web/dress.js` removes what is drawn anew and colors the simple propeller. Call `dress(gltf)` before the animation starts, then `exterior(gltf.scene, {})`.
- `explorer/exterior.js` draws hull, glass, cowling, tail and fittings, and the cockpit: `instruments()` the panel, `centerConsole()` the console. Both were measured on two cockpit photographs. The panel uses the grid of the straight photo (0.732 mm for each unit), so a new part can be placed by reading its position in the picture.
  - **Lights:** `wingtip()` and `tipLight()` build one unit for each wingtip (position light, strobe, white rear light), `wingLamps()` the landing and taxi light behind the window in the left wing. There is no light on the tail. `explorer/scene.js` switches them by the name of their material.
  - **Antennas:** `antennas()` builds GPS, COM 1, COM 2, transponder and DME, marker and ELT. `explorer/hardware.js` adds the hidden NAV antenna and the pink cables. Their places follow a [handout with named photos of the same airframe](https://aeloswissacademy.com/documents/da40/Diamond_DA40-TDI-G1000__V1_1_Handout.pdf) and photos of a DA40-180. Which belly blade serves the transponder, the exact sideways place of the GPS domes, the shape of the hidden antennas and all cable runs are approximate.
  - **Small parts after photos:** `stallStrips()` two strips on each leading edge (long one just outboard of the wing joint, short one just inboard of the landing light), `rudderTab()` the fixed tab low on the rudder, `alternateAir()` the grey handle below the panel. Places and sizes were measured on photos from Wikimedia Commons (category Diamond DA40). The photos are not in the repository.
  - `tuck()` keeps spars, ribs and frames inside the skin. `node explorer/test.mjs` checks this.
- `integrated/glass.js` draws the two display pictures, live in the explorer and the simulator, as a fixed example elsewhere.

After a change run, from the repository root, `(cd labs && node integrated/publish.mjs && node controls/build.mjs && cp dist/DA40-Flight-Controls.html ../public/systems/)`, `python3 build-aero.py` and `python3 build-thermal.py <directory>`. The directory must hold the current `thermal.glb` (`Thermal-complete.glb` in `public/models/DA40-Cabin.zip`), and `node test-thermal.cjs` fails if it is an old one. Then take new card and map pictures with `labs/portal/cards.mjs` and `labs/portal/build.mjs --site`.

The airframe build keeps the Blender animation channels and strips superseded meshes before bundling. The explorer uses the compartment installation and engine, the shared constant-speed propeller and ATA 32 landing gear. Coordinates are in metres, with positive X right, positive Y up and positive Z aft. New fittings and cases are modeled locally in millimetres. Panel and wing equipment, schematic connections and fuel plumbing are built in `hardware.js`. The teaching configuration uses standard tanks and a three-blade MT propeller. See Diamond AMM 6.02.01 Rev. 7 sections 06-00, 24-31, 25-60, 27, 28, 31-42, 32, 33-40, 34-10, 52–57, 61 and 71–80. The cards identify relevant sections. The manual includes multiple equipment options. The model does not establish an individual aircraft’s configuration or exact routing.

For the explorer alone, run `node explorer/test.mjs` and `node explorer/build.mjs` from `labs` with the locked dependencies installed. Copy `dist/DA40-Explorer.html` to `public/explorer.html`. The integrated publish command also includes those steps. Run `python3 check.py` at the project root to check the static catalog.

## Landing gear

Open `#lab/landing` in the portal or `integrated.html#gear` in the integrated simulator. Ground contact, steering and brake cases run independently in the gear lab. The Airframe view uses the same mesh for its caster, fairings and wheel controls. The integrated view shares the geometry, static loading and toe brake movement. It has no wheel speed input. Reference stations and assembly descriptions come from Diamond AMM 6.02.01 Rev. 7, chapters 06, 12 and 32, and DA 40 AFM 6.01.01-E §7.5. Motion, detailed geometry and relative indications are educational approximations.

From `labs` after installing the locked dependencies, run `node landing/tools/check.mjs`, then `node integrated/publish.mjs` for the HTML pages. For the download run `node landing/tools/export.mjs` and `blender -b --factory-startup --python-exit-code 1 -P landing/tools/import.py`. The archive contains the exposed gear with an animated touchdown and braking sequence.

## Home page

`public/index.html`, `public/app.js` and `public/site.css` can be edited directly, also in the GitHub web editor. No build step.

- **Labs:** the `systems` rows in `app.js` hold id, name, category, description, page, picture and search words. Their order is the order of the previous and next buttons. `groups` sets the library sections, `related` the "Works with" links.
- **Views:** `views` lists the views a lab can open, for example `#lab/oil/pump`. A key must match the name the lab uses in its own address (usually `data-view`), otherwise the lab opens at its start view. It must not be the id of an element in the lab page, or the browser scrolls to that element. `node test-portal.cjs names` checks this.
- **Numbers and checks:** `public/numbers.js` holds the limits, normal steps and failure steps of every lab with their sources. The head of that file explains the few lines an entry needs. The portal shows them beside an open lab (button Numbers or key N) and together on `#numbers`, where filters show only the numbers, the normal steps, the failure steps or the memory items (`#numbers/memory`). The order of trust for every value is: the school's procedures, the flight manual with its supplements, the maintenance manual. `node test-portal.cjs numbers` checks the entries, the list of memory items and both views.
- **Flight:** `window.trip` at the end of `public/numbers.js` holds the page `#flight`: nine phases with the steps of one flight, in the order of the school's procedures. A step is one line `[title, why, 'lab/view', try, page]`. `why` says what happens inside the aircraft, `try` one thing to do in that view. The portal opens the view and shows the step beside the lab, on an upright screen above it. A step has its own address, for example `#flight/runup/6`. Steps that name a missing lab or view are left out, and `node test-portal.cjs flight` reports them.
- **Pattern and maneuvers:** `public/maneuvers.js` holds the page `#maneuvers`: 18 maneuvers with their steps, target numbers, common errors and the path of the aircraft. `check` in each of them holds the task of the FAA test standards for the private pilot (ACS-6C), what the examiner looks for and the limits. `stages` at the end holds what the school's three stage checks contain, in the school's order. They lead the page and have their own addresses, for example `#maneuvers/stage-2`. `items` lists each task once: its name, the code of the FAA task behind it and where the site covers it. A task without an address shows “With your instructor”. `list` puts the tasks into the three checks, `rest` names the FAA tasks that no stage check asks for. The cards take their badges from the same lists. The head of that file explains every line. A path is a list of moves, for example `[3,{turn:-90,bank:20},{alt:930}]`: during step 4, turn 90° to the left with 20° of bank and end 930 feet above the ground. `fly()` in `app.js` turns the moves into a flight: the turn radius comes from bank and speed, the crab angle and the groundspeed from the wind, the bank in a turn of fixed radius from the change of heading. `paint()` draws it on a canvas without a library. The speeds for the reader's mass come from the table "Speeds in KIAS for your mass" in `numbers.js`. `node test-portal.cjs maneuvers` checks that every path reaches its targets: 45° of bank in the steep turn, no stall practice below 3,000 feet, every landing on the centreline.
- **Cross-country:** `public/crosscountry.js` holds the page `#crosscountry` with four exercises on one chart: plan a leg, fly it from checkpoint to checkpoint, find your position when you are lost, go to another airport. They cover the FAA tasks VI.A, VI.C and VI.D. The chart is the real FAA San Francisco Sectional, cut out around Mather (`public/charts/mather.webp`), which is free to use. The legs lead from Mather to Lincoln and from the practice area to Rio Vista, Franklin and Westover Amador. **A new edition comes every 56 days.** The page shows the dates and says when the edition is out of date. To renew it, follow the steps at the top of `make-chart.py`. The lists at the top of `crosscountry.js` hold airports, VOR stations, airspace, legs, check cards and facts; compare them with each new edition of the chart and the Chart Supplement. The limits of the practice area are not known here: the circle around the cooling towers is approximate. The round view outside is a real picture of the European satellite Sentinel-2 from 13 May 2026: 25 squares of 12 x 12 nautical miles in `public/charts/view`, 7 MB in total, of which the page loads only those near the aircraft. They are free to use with the line below the view (“Contains modified Copernicus Sentinel data 2026”), so keep that line. `make-view.py` cuts them, also for another day. The lines that the button on the view shows come from the U.S. Geological Survey (water, railways) and Natural Earth (roads), which are free to use too. `scenarios` holds the cases of the diversion, with the airports that do not suit and why. The page computes two heights itself: `over(a)` is the height to cross over a field, 1,000 feet above the pattern but always below a Class C or D shelf in `space` (McClellan: 1,500 feet, because Class C begins at 1,600), and the top of descent counts from the present altitude down to the field elevation, not to the pattern altitude. Airspeed 120 knots and 10 gallons per hour are examples. `node test-portal.cjs crosscountry` checks the sums, compares the places with the chart and plays all four exercises.
- **References:** the page `#references` lists every source of the site by document and page. It builds itself from `numbers.js`, `oral.js`, `maneuvers.js` and `crosscountry.js`; `public/references.js` adds the sources written inside the labs. A reader compares an entry with the book and marks it. “Copy the result” gives one line for each marked entry, and the id at the end of the line goes into `checked` in `references.js` as soon as a person has confirmed it. Then the tag `[UNVERIFIED — check …]` goes away for everybody. The id belongs to document, page, title and text: change one of them and the tag is back. When you change a source inside a lab, change its line in `references.js` too.
- **Oral practice:** `public/oral.js` holds the questions of the page `#oral`. The head of that file explains the few lines an entry needs. A `scenario` unfolds step by step, `explain` asks how something works. Each part has one question, the points of a good answer, a reason, a page to check and one lab view with something to try there. The names of the lab's buttons stand between stars. `often` marks topics that stage checks ask often. The browser keeps the points that a student ticked, the running mock oral (eight questions, three of them scenarios) and the open question under `da40:oral`, `da40:mock` and `da40:asked`. Keep the `id` of a question: it is its address and the key of its result. After a change run `node test-portal.cjs oral`. It reports missing points, unknown lab views and button names that a lab no longer has.
- **Flight presets in the simulator:** `poses` in `labs/cockpit/console.js` holds pitch, RPM, manifold pressure and airspeed of seven conditions. The table "Pitch and power" in `public/numbers.js` shows the same numbers. Change both: `node cockpit/test.cjs` compares them.
- **Steps in the simulator:** `cases` in `labs/cockpit/cockpit.template.html` holds what happens in each fault, the steps of the action, their source and the number of memory items. After a change run `python3 cockpit/rebuild.py` and `node cockpit/test.cjs` in `labs/`.

- **System map** — `map` holds the name, color, text and labs of each of the eight systems. A label uses `link` for a lesson or `stations` for a part in the aircraft explorer. To regenerate the pictures and the `places` data in `public/app.js`, run these commands from `labs/`. The thermal model still supplies the battery for the electrical view.

```sh
mkdir -p build/portal
blender -b --factory-startup -P ../thermal-model.py -- build/portal
NODE_PATH=$(npm root -g) node portal/build.mjs --site
```

- **[Cabin air](https://mechanic-animation-da40-180.vercel.app/#hangar/cabin)** — Select any of the four circuits to highlight it. Select it again to restore all paths. The five labels open their corresponding 3D views. The cutaway shows the optional front inlets fitted and cabin heat split between the footwells and canopy. The explorer lets you change those settings. `portal/airflow.js` projects the explorer's ventilation and heater paths onto the Hangar view. With the assets above and the published explorer in place, rebuild just this view and its library card from `labs/` with the following commands.

```sh
NODE_PATH=$(npm root -g) node portal/build.mjs --site cabin
NODE_PATH=$(npm root -g) node portal/cards.mjs cabin
```

- **Card pictures:** `NODE_PATH=$(npm root -g) node portal/cards.mjs oil fuel` in `labs/` takes new pictures from the published pages in `public/systems/`. Without names it renews all of them except the propeller.

`NODE_PATH=$(npm root -g) node test-portal.cjs` operates the map, library, lab frame, links, phone layout and reduced motion in a real browser. Name a part to run only that part, for example `node test-portal.cjs links names`. It needs Playwright with Chromium.

## App on the phone

The site installs from the browser as an app (`#app` shows how). There is no store version and no build step. It needs four things in `public/`:

- `app.webmanifest`: name, colours, icons and the shortcuts behind a long press on the icon.
- `images/app/`: the icons and the QR code with the address of the live site. Make a new QR code if the address changes.
- `sw.js`: answers from the copy on the device when there is no connection. With a connection it asks the server for each file whether it has changed. **There is no version number to raise and no list of files in it.** An edit in the GitHub web editor reaches the phones with the next start.
- `app.js`, part "app on the phone": `shell` lists the files of the pages (stored after the first visit), `packs` the labs (stored when opened, or all with **Save all labs**), `ROOM` the space they need in MB. Once a day everything on the device is compared with the site. Model ZIPs are never stored.

After adding a picture, a page or a lab, run `NODE_PATH=$(npm root -g) node test-portal.cjs app`. It fails when a file is missing in the lists or `ROOM` is off by more than 8 MB. It also starts the site without a connection, saves all labs, takes over a changed file and starts on a connection that hardly answers.

On a phone the pages stand in a bar at the bottom. `env(safe-area-inset-…)` keeps content clear of the notch and of the line at the bottom: in `site.css` for the pages and labs, in `labs/explorer/style.css` and `labs/integrated/style.css` for the two pages that open on their own. Labs opened inside the site need nothing. An iPhone has no full-screen mode for web pages, so the button for it is hidden there.

## iPad and other tablets

A tablet uses the same app with a layout of its own. A short script in the head of `public/index.html` gives `<html>` the class `pad`: a touch screen whose short side is at least 600 px. All its rules stand together at the end of `public/site.css`, in `@media(min-width:711px)`:

- The pages stand in a rail at the left (`--rail`), the search has room in the bar at the top (`--head`). Every button is at least 44 px high.
- A maneuver fits the screen: the drawing, the values and **Play** beside the steps, or above them when the tablet stands upright.
- In a narrow window beside another app (710 px and less) the phone layout takes over, with the bar at the bottom.

Held upright, a lab gives the model the whole width and puts the controls below it. In the style of each lab, the stacked layout has the condition `(max-width:800px),(max-width:1080px) and (orientation:portrait)` (the first number differs). Keep both parts when you change a layout.

`NODE_PATH=$(npm root -g) node test-portal.cjs pad` checks seven window sizes from iPad mini to 13 inch and four narrow windows: nothing wider than the screen, no target too small, Play on the screen.

## Resources

The [Resources tab](https://mechanic-animation-da40-180.vercel.app/#resources) links to manufacturer catalogs. In Diamond Technical Publications, choose **Aircraft Publications → DA40-180**, then the AFM or AMM. Check the basic manual, temporary revisions and applicable supplements for the aircraft. Match Garmin guides to installed software. Keep classroom downloads separate from these references. Do not package copies of manuals or superseded review sheets in the site.

## Thermal modules

Open [Cabin Heat, Ventilation & CO](https://mechanic-animation-da40-180.vercel.app/#lab/cabin) in the Hangar. In [Vents](https://mechanic-animation-da40-180.vercel.app/#lab/cabin/vents), select an outlet to inspect it, adjust its opening, tilt or swivel and choose **Full path** to see the supply. The optional OÄM 40-099 switch changes the fuselage inlets, hoses and two lower panel outlets together. **Heat → Firewall valves → Section** reveals both moving flaps. **Exchanger** retains the exploded muffler and the leak scenario.

The lesson uses the same 3D ventilation assembly and flow calculations as the aircraft explorer. `labs/explorer/cabin-install.js` connects the heater hoses for the Hangar and thermal viewers. `labs/aircraft/web/lesson-air.js` supplies the camera selections, animated parts and projected tracer samples for the lesson. The complete cabin, vents and heating circuit use this installation. The exchanger inspection and cooling lesson continue to use the detailed Blender sections in `thermal-model.py`. The model archives contain those Blender parts. The interactive installation ships inside both HTML downloads.

After `npm ci` in `labs/`, run `python3 build-thermal.py` from the repository root with Blender 4.3 available to regenerate both offline viewers and model archives. This builds the thermal version of the aircraft viewer, then inserts `thermal.html` at its lesson marker. Pass `--out <directory>` to write the results elsewhere. For a viewer-only rebuild, extract the two thermal model archives into one directory, copy `Thermal-complete.glb` to `thermal.glb` there and run `python3 build-thermal.py <directory> --viewer-only`.

Test using `node test-thermal.cjs`, `NODE_PATH=$(npm root -g) node test-portal.cjs thermal` and `python3 check.py`. Check both viewers in a WebGL 2 browser, including offline downloads. The linked modules carry settings through session storage on the classroom site. Browsers without hardware acceleration use a CPU triangle renderer with the same meshes, controls and cameras. A separate schematic is also available.

## G1000 signal paths

`#lab/architecture` shows the diagram, both displays and the explanation on one screen. The switch on a unit removes it, and the loss travels along the wires to the displays. **What failed?** (key `F`) hides one failure and asks for it. Scenario links: `heading`, `gps`, `airdata`, `sensor`, `eis`, `pfdoff`, `mfdoff` and `quiz`, for example `#lab/architecture/gps`.

Edit the diagram directly in `public/systems/DA40-Architecture.html`, everything above the line `<!-- cockpit bundle -->`. The displays below that line come from the simulator: run `python3 build-architecture.py` after the simulator changes. Check with `node test-architecture.cjs`, `node test-deck.cjs` and `NODE_PATH=$(npm root -g) node test-portal.cjs signals`.

## Aerodynamics Lab

Open `#lab/aero` for the full lab or `#lab/aero/load` for the load factor lesson. The ten topic IDs are `flow`, `prop`, `spin`, `ground`, `yaw`, `slip`, `side`, `cg`, `load` and `power`. The link icon shares the current topic or case. For instance, `#lab/aero/cg/1` opens the baggage moment exercise and `#lab/aero/cg/4` compares pitch response at the same weight. The offline viewer accepts `#cg/1` and `#cg/4`. Shared links open the initial question so classmates can make their own predictions.

### Student briefing

Open **All 26 cases** for a suggested flight sequence. Pick a case, predict the change, then toggle **Before** and **After**. Use **Try with sliders** to keep the selected condition. Change one variable and describe the resulting forces, visible cockpit cue and pilot decision aloud. The topic selector stays within a lesson. **Next case** follows the flight sequence. Check marks record reviewed cases in memory until the viewer closes.

| Phase | Cases | Discussion |
| --- | --- | --- |
| Preflight and loading | 3 | Can the same CG arm become unacceptable at a higher weight? |
| Takeoff and climb | 5 | Which forces affect roll and which affect yaw? |
| Cruise and airwork | 10 | How do trim, stability, loading and energy change? |
| Glide planning | 2 | What changes when the objective shifts from distance to time? |
| Return and landing | 6 | Which cues signal that the approach should be discontinued? |

The CG plot uses flight limits from the supplied DA40 FCTM Rev. 10, 1 Dec 2025, §§1.6–1.7. The forward limit is 94.5 in from 1,720 to 2,161 lb and varies linearly to 97.6 in at 2,646 lb. The aft limit is 102.0 in. Comparisons use the unrounded limits. This plot checks CG only. Weight, baggage, category and individual aircraft requirements must be evaluated separately. The 3D model exaggerates CG travel and tail load. The slopes and forces are qualitative. The scenarios are hypothetical ground exercises, with no authorization to fly outside limits or practice spins.

### Development

Edit `aero.html` and `aero-cases.js` and run `python3 build-aero.py`. The builder uses the DA40-180 model archive, Three.js and the lab kit bundled by `labs/tools/flightkit.mjs` (run `npm ci` in `labs/` once), the thermal viewer’s software rasterizer and local fonts. It strips unrelated internal assemblies and animation data. The generated `public/systems/DA40-Aerodynamics.html` works offline. The model archive and all existing viewers remain independent.

Run `node test-aero.cjs` and `python3 check.py`. Optional rendering checks use the Node package `@napi-rs/canvas` with `AERO_PROOF` set to an existing temporary output directory. Set `SMALL=1` for compact render sizes. The viewer documents its models, assumptions and sources through the information button. All ten lessons illustrate principles. No DA40 performance data or spin procedures are supplied.

## Instrument & Navigation Lab

Open `#lab/nav` from the classroom site. Topics are `vor`, `hsi`, `ils`, `gps`, `hold`, `arc`, `track`, `wind` and `compass`. The optional final number chooses a 1-based case. For example, `#lab/nav/ils/3` shows a lost glide slope. The offline HTML takes the fragment `#ils/3`. A shared URL opens the starting conditions without sending answers, progress or modified flight state.

1. Open **All 27 cases** to start a prediction, or choose a preset in any lesson.
2. Use **Controls** to set heading, course, bank, airspeed, altitude and vertical speed. Use **NAV radios** (NAV1, NAV2 and ADF) for standby selection, transfer and synthetic Morse identification. The PFD softkeys follow the G1000 levels and revert after 45 seconds: **XPDR** and **IDENT** (transponder), **TMR/REF** (timer, reference speeds, minimums), **NRST** (nearest airports, Direct-To, COM1 standby), **ALERTS** (GPS messages), and under **PFD** the bearing pointers, the 360° or arc HSI, wind data, altimeter units and STD BARO. **INSET** shows the inset map (declutter, traffic; **RANGE** changes its range). **BARO −/+** sets the altimeter. **Training traffic** in the side panel adds a practice target, generated by the lab, that raises a TIS-style traffic advisory. **FMS** knobs and keys work the windows. The PFD also shows OAT (ISA), transponder, system time and the glideslope or LPV glidepath; ground speed is a lab readout outside it. **PUSH HDG**, **PUSH CRS** and **D→** stand for the knob pushes and the Direct-To key. Drag the plan to reposition the airplane. Arrow buttons, direct entry and range inputs are available.
3. Run at 1× through 16× or advance 10 seconds while paused. Pause before examining the pointer, ground track and sensing.
4. Use **Debrief** to explain the indications. **Guide** contains assumptions, school techniques and a source map.

The viewer is an independent ground aid using the VORs around Mather at their FAA positions, a training localizer, level terrain, a simplified point-mass model, and the school DA40's equipment: two bearing pointers (BRG1: NAV1, GPS, ADF; BRG2: NAV2, GPS, ADF), ADF fitted and no DME. The bearing windows show GPS distance. TRN 365 is a training NDB, not a real station. The airplane has no autopilot, so the GFC 700 lesson is not shown. It cannot predict actual GPS integrity, provide chart data, certify an installation or supply flight guidance. The airport list is 52 public-use airports within 70 NM of SAC (FAA NASR 2026-11-26, d-TPP cycle 2612). The GPS lesson models the school's WAAS receivers (LPV capable) with a simplified integrity model: APR DWNGRADE to LNAV, LOI with ABORT APR after the final approach fix, and GPS NAV LOST.

Edit the files under `nav/` and run `python3 build-navigation.py` to build the self-contained offline document. The PFD works by hand: `gripAt` in `nav/app.js` names the part under the pointer (rose, heading bug, course arrow, tapes, vertical speed, horizon) and `dragGrip` moves it. Run `node test-navigation.cjs` for cases, drags, boundary conditions and the hidden AFCS model, then `python3 check.py` to verify the catalog. With `@napi-rs/canvas`, use `NAV_PAINT=1 node test-navigation.cjs` to render every preset or `NAV_THUMB=1 node test-navigation.cjs` to also regenerate the thumbnail.

### Propeller & Governor
One procedural Three.js assembly and one simulation live in `labs/constant-speed/`. From `labs/`, run `node constant-speed/test.mjs && node constant-speed/build.mjs`. Both older viewer build entry points call this builder. The Propeller & Governor model ZIP contains an installed GLB and a Blender file with separate installed and sectional scenes. The historical film and the old unlisted DA40-Propeller.zip are separate. The integrated aircraft retains its own engine-coupled model. The G1000 embeds the unified offline page after `python3 cockpit/rebuild.py`. Run `node integrated/publish.mjs` for the classroom pages, then copy the rebuilt cockpit from dist when updating the cockpit.


#### Propeller model convention and export

From the cockpit, +X is forward, +Y up, +Z starboard. Geometry uses millimetres. Positive rotation around X carries the top blade to starboard. Positive pitch rotates its leading edge forward. The governor frame points outward from the upper left front pad. Its shaft is clockwise facing the pad at 0.947 times crank speed. See Lycoming 60297-36 sections I–II. The three-dimensional blade and the Airflow view sample the same approximate loft. The school 183-59b datum is 75% of 915 mm. Diamond AMM 6.02.01 Rev. 7 ATA 61, MT E-124 drawing P-199-1-B and E-1048 Fig. 7 inform the schematic sections. The model is for instruction only.

From `labs/`, the viewer build also makes `dist/PropellerModelBuilder.html`. Open it locally and save both GLBs to `dist/` under the generated filenames. Run `blender -b --factory-startup --python-exit-code 1 -P constant-speed/pack.py` with Blender 4.3, then copy `dist/DA40-Propeller-Study.zip` to `../public/models/`. Model files are static. The offline HTML carries the motion, input, and flows.

### Engine compartment

Open `#lab/compartment/bay` or the self-contained `public/systems/DA40-Engine-Compartment.html`. From `labs`, run `node compartment/test.mjs && node compartment/build.mjs` after installing dependencies. Copy the resulting HTML from `dist` into `public/systems`. The regular integrated publish command includes this viewer.

The installation combines the IO-360-M1A glTF with procedural hardware in millimetres, the MT assembly and the shared simulation in `integrated/state.js`. Aircraft right is +X, up is +Y and forward is −Z. The overview hides the propeller and cowl to expose the accessories. Each study view uses the same crank angle and engine state. Selecting a preset replaces that state. A cold or warm oil selection demonstrates routing independently of temperature.

The SlickSTART booster is drawn twice, with the same place and the same leads: `booster()` in `compartment/installation.js` for this lab and the explorer, and `addBooster()` in `public/systems/DA40-Starting.html` for the view `#lab/starting/boost`. The Starting lab has no source files, so that page is edited directly. Maintenance manual chapter 74-00 gives the bracket on the left of the engine mount, the supply from the starter and the 5 A fuse. The shape of the box, its terminals and the relay for the late spark follow the [maker's manual L-1492E](https://www.championaerospace.com/pdfs/techdocs/F1100/CAS9C_L-1492E.pdf). The exact place, the way of the leads and the number of sparks are examples.

The page `#lab/starting/slickstart` ("SlickSTART in detail") lies over the same lab: a wiring drawing with contacts, pulses and sparks over the turn of the crank, the facts and the faults. It is the element `#slickPage` in `public/systems/DA40-Starting.html`, with its own readable styles and its own script at the end of the file. `circuit()` decides what is connected and what sparks, `words()` writes the sentence, `STEPS` holds the five steps. Facts: the maker's manual L-1492E and the service letter SL2-96G, both free on the maker's site. The angle of the late contact is an example: the magneto manual is sold by subscription.

Four more labs have such a page, all built from `labs/kit/detail.js`: `#lab/electrical/regulator` (`labs/electrical/web/regulator.js`), `#lab/controls/flapdrive` (`labs/controls/flapdrive.js`), `#lab/fuel/feed` (`labs/fuel/web/feed.js`) and `#lab/oil/trouble` (`labs/oil/web/trouble.js`). Each file holds the model, the drawing and the text. After a change, build the lab, copy it to `public/systems` and run `node test-portal.cjs details`. How to add a page stands in `labs/kit/README.md`.

See Diamond AMM 6.02.01 Rev. 7, Lycoming sections of chapters 71, 73–75 and 78–80, and Lycoming publication 60297-36. Dimensions, fitting locations, air paths, fault responses and teaching rates are illustrative. The viewer is for ground study only.
