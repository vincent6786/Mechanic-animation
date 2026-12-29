# DA40-180 constant-speed propeller

![Governor and propeller hub during a power increase](assets/cutaway.jpg)

The pilot selects an RPM with the blue lever. The governor varies blade angle to keep the engine near that setting, within the available blade travel. This cutaway shows a non-counterweighted MT arrangement with oil pressure toward coarse pitch.

## Start the viewer

From the repository root with Node.js 20 or newer, run

```sh
npm ci
npm run prop:test
npm run prop:build
```

Open **dist/DA40-Propeller.html** in a browser with WebGL 2. The file includes the model, fonts, meshoptimizer decoder and Three.js. The reference links require a connection.

- Select **Overspeed**, then press **Play**. Watch the oil enter the piston chamber. Try **Underspeed** to watch the same passage carry oil the other way. These labels compare actual RPM with the selected RPM. They do not refer to an aircraft redline.
- Drag the timeline to compare **0 s** and **6 s**. In this example the governor holds 2,400 RPM, the cruise setting, at 18° initially and at 24° after the power increase. At 14 s the lever goes to HIGH RPM, 2,700.
- Choose **Governor** to see the flyweights and spring act on the pilot valve. Choose **Hub** to follow the sliding blocks and the offset pins. Select **Propeller** to see all three blades, then toggle **Spin shaft**. The cutaway holds shaft rotation still to reveal pitch motion.
- The RPM lever runs from 1,400 RPM to HIGH RPM, 2,700. The tape above the sliders is green up to 2,700 and red above. The blue mark is the lever, the dot is the engine.
- Select a part or label to read what it does. Drag to orbit, scroll or pinch to zoom and use the framing button to restore the camera.
- Select **Reset** and move either slider to switch to the live model. Try changing power with the blue control fixed. Next move only the blue control and watch the spring preload. **Play** returns to the guided example. Space toggles playback when focus is outside the controls.

## What to follow

| Actual RPM | Governor | Hub and blades |
| --- | --- | --- |
| Above selected | Flyweights move outward and the pilot valve rises. | Pressurized oil enters the hub. The piston moves the blocks, which turn the pins toward coarser pitch and increases propeller load. |
| At selected | Flyweight force balances the speeder spring and the valve closes the hub port. | Oil stays in the chamber. Blade angle holds while pump output recirculates through the relief circuit. |
| Below selected | The weights come inward and spring force lowers the pilot valve. | Oil returns to the sump. The return spring and blade twisting moment move the blades toward finer pitch, reducing load. |

The animation uses an enlarged governor, shortened blades in section, a schematic passage through the shaft, and a simplified pin-and-block mechanism. The pump bypass and many installation details are omitted. Amber oil runs to the hub and green oil returns to the sump. The angle display shows blade chord relative to the plane of rotation at 75% radius.

The numerical response, relative power slider, control range, dimensions and timing are illustrative. The live model uses a simplified load law, lag, feedback and travel limits. The two pitch stops can leave RPM away from the setting. Airspeed and detailed fluid dynamics are outside the model. Other propeller designs can use the opposite direction of oil pressure. Consult approved documentation for the specific aircraft for operations and maintenance.

## Rebuild from Blender

The browser build uses the assets committed here. To change the meshes or animation, install Blender on PATH and run the command below from the repository root. This project was tested with Blender 4.3.2.

```sh
npm run prop:rebuild
```

- **model/parts.py** creates individual components, PBR materials and named collections using **blender/geometry.py**.
- **model/program.py** defines the guided sequence, pitch-change geometry and oil paths. **model/build.py** creates **build/DA40-Propeller.blend** and a standard animated **build/DA40-Propeller.glb**. Blender offers Section, Governor, Hub and Full propeller view layers. Frame 1 starts a 480-frame cycle at 24 fps. Frame 481 repeats the initial pose for interpolation.
- **tools/check_blend.py** reopens the native scene to check six key poses. **tools/optimize.mjs** validates the standard GLB and creates the meshoptimizer asset in **propeller/assets**. Generic GLB viewers show all three blades and the governor together. Use the HTML or Blender for isolated views.
- **web/control.js** implements the manual response and the oil flow strengths. **tools/check.mjs** verifies 481 samples, all three pin positions, piston travel, valve and spring movements, the clip seam and 20 manual settings including the stops.
- **web/viewer.js** handles orbit, selection, playback and the live instruments. **tools/build.mjs** bundles the offline HTML.

## Render the walkthrough

The optional video pipeline uses Blender Cycles, Python with Pillow and FontTools, and FFmpeg with H.264 support. Run from the repository root after the Blender build. To test six stills, add `-- --proof` to the Blender command and `--proof` to the composition command. The full render resumes from existing frames in **build/render**. Move that folder before re-rendering changed geometry.

```sh
python -m pip install Pillow "fonttools[woff]"
blender -b build/DA40-Propeller.blend --python-exit-code 1 -P propeller/tools/render.py
python propeller/tools/compose.py
ffmpeg -framerate 24 -i build/film/%04d.png -vcodec libx264 -pix_fmt yuv420p -crf 16 -movflags +faststart -an build/DA40-Propeller.mp4
```

For reduced noise on low-sample renders, install NumPy and pyoidn, then pass `--denoise` to the composition command. The 2.5-second opening shows a slowed shaft rotation before the 20-second governor sequence.

## Propeller inspection

**Explode** separates the rear bulkhead, front support and spinner along the shaft. **Spinner** toggles the dome. **Hub** sections the housing and omits the nearest blade assembly to expose the mechanism. Both propeller labs build from `labs/blender/mtv12.py`. Use `#prop` and `#hub` to open the corresponding views directly.

## References

- EVA FCTM Rev. 10 §1.3, pp. 8–9 specifies the MTV-12-B/183-59b, 1.83 m and 11°–30° at 75% radius. The run-up example on p. 167 provides the three cycles at 2,000 RPM. The model counts a drop followed by recovery for study. It does not grade a real run-up.
- [MT E-124 §§4.1–4.5 and MTV-12-B section](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-124.pdf#page=102) guides the one-piece aluminum hub, sliding blocks, pins, retention, piston, spring, stop sleeve, nuts and spinner supports. Diamond AMM 6.02.01 Rev. 7, 61-10 and 61-20 describe the shared mechanism on different blade variants. The 59b blade sections, finish, internal dimensions and timing are illustrative.
- [MT-Propeller E-1048, §§3–4, figures 7 and 9](https://www.mt-propeller.com/userdata/Service-Documents/Operation-Manuals/e-1048.pdf#page=19) describes the pump, pilot valve, flyweights and oil flow in the pressure-to-increase-pitch configuration.
- [MT-Propeller hydraulic propellers](https://www.mt-propeller.com/mt-us/en/products/propeller-systems/hydraulic-propellers-1085/) describes how eccentric pins convert piston displacement to blade rotation.
