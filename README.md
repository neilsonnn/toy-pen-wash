# Pen & Wash

Seven interactive Three.js studies in pen and watercolor. The WebGPU renderer draws the meshes from the live camera. Reference paintings appear only in the comparison overlay.

Run `npm ci` and `npm run dev`, then open [the studio](http://127.0.0.1:5327/) in a browser with WebGPU and hardware acceleration enabled. Use localhost or HTTPS. `npm test` checks the rigs, physics, lens, paint data and shaders. `npm run build` creates the static site in `dist`.

The [six comparison images](reference/) are 1456 × 816 JPEGs. The Cornell box has no reference overlay.

## Compare a drawing

Choose a **Scene** in the upper-left lil-gui row. The live scene fills the window. The camera keeps the original 1456 × 816 composition centered and shows more of the 3D scene wherever the window extends beyond that frame.

- Press **R** or move **Reference** to reveal the original from the left. Drag the divider to move the split. You can orbit, pan and zoom from either side. The reference stays fixed. Click **Reset view** or press **0** to restore the camera without changing the split.
- With the divider focused, use the left and right arrows for 1% steps or hold **Shift** for 10%. **Home** hides the original and **End** reveals it in full.
- Turn on **Topology** to see the triangles of the posed surfaces through the same lens. Turn it off to return to your previous paint and ink settings.
- In the upper-right panel, **View** selects a camera or an isolated model where available. Select a model to enable **Camera → Portrait**. **Turntable** rotates the camera around the subject. For a full rotation in a furnished scene, isolate the character first.

## Scenes

| Key | Study | What to try |
| --- | --- | --- |
| **1** | [Black suit](http://127.0.0.1:5327/#suit) | Orbit the seated and looking-back poses. Both use the same mesh data with independent 39-bone rigs. |
| **2** | [Platform](http://127.0.0.1:5327/#platform) | Follow the moving light across the columns and floor. The camera has a limited orbit inside the station. |
| **3** | [At the bar](http://127.0.0.1:5327/#bar) | Choose **From the stools** or **From the taps**, then isolate Mina with **Model · At the counter**. |
| **4** | [Black dress](http://127.0.0.1:5327/#dress) | Fit both poses together and compare the hand-on-hip and over-the-shoulder portraits. |
| **5** | [Mob boss](http://127.0.0.1:5327/#boss) | Inspect the central figure, left profile and closed-eye portrait individually. |
| **6** | [Night out](http://127.0.0.1:5327/#night) | Visit three locations in the alley or isolate any of five actors with independent 39-bone rigs. Compare **Camera → Straight lens** with **Study lens** to see the 40° fisheye and radial correction. |
| **7** | [Cornell box](http://127.0.0.1:5327/#cornell) | Move the solids under one ceiling light and compare the light and [dark rooms](http://127.0.0.1:5327/?light=dark#cornell). |

### Character models

**Camera → Gaze** offers **Idle glances**, **Look at camera** and **Reference** in the three portrait studies below. The [look-at system](src/look-at.js) lets the eyes lead a turn and compensate as the neck and head follow. The reference paintings show partial views. The unseen sides, seated legs and other out-of-frame details are interpretations.

**At the bar** uses a [56-bone rig](src/bar-rig.js). Mina's [head pivots around the supporting hand](src/bar.js) as she looks around. Both elbows and wrists stay planted through the breathing cycle. The [dress and shoes](src/bar-body.js), articulated fingers, hair and earring can be inspected from behind the counter.

**Black dress** shares one mesh across two 45-bone rigs. **Body & dress** and **Face & hair** adjust both performances. Releasing a slider rebuilds the [fitted panels](src/dress-pattern.js) and seats the four fingertips on the dress. The front figure glances around while the second holds her over-the-shoulder gaze.

**Mob boss** shares one [tailored model](src/boss.js) across three 47-bone rigs. Separate collar and nape joints shape the jacket around the shirt. The left figure holds a side profile as he breathes and has his own rose ground under the reflected blue of the hat. **Tailoring & hat** adjusts the jacket, shoulders, crown and brim. **Face & color** changes the facial proportions, eye wash and reflected blue. The central portrait can follow the camera. The right portrait keeps its eyes closed. **Unpainted areas → Jacket cut** moves the sloping paint boundary on the central jacket.

### Cornell box

Hover over a block or the sphere until the pointer appears. Drag to grab it at that point, scroll while holding to change its depth and release to throw. Drag empty space to orbit. [Rapier](src/box-physics.js) loads on the first visit and simulates at 120 fixed steps per second. A transparent front pane keeps the objects in the room.

In **Cornell box → Demonstrate**, choose **Linework**, **Underpainting**, **Highlights**, **Granulation**, **Unpainted areas** or **Cast shadows**. Choose **None** to restore the previous settings. **Shader labels** shows the six leaders. The [room shader](src/cornell.wgsl) samples a square ceiling light against the moving solids and approximates color bounce. **Dark room** reduces reflected fill and narrows the light footprint without resetting the simulation.

## Shortcuts

| Input | Action |
| --- | --- |
| **1–7** or **← / →** | Select a scene or move through the list. |
| Drag, right-drag, scroll | Orbit, pan, zoom. |
| **[** / **]** | Orbit in 15° increments, within the scene limits. |
| **0** or double-click | Reset the camera. |
| **V** / **O** | Cycle views / toggle the turntable in scenes with presets. |
| **R** | Toggle the reference overlay or the Cornell box labels. |
| **T** / **L** | Toggle topology / line art only. Topology takes precedence. |
| **G** | Toggle the unpainted vignette. |
| **Space** | Pause or resume playback. |
| **,** / **.** | Pause and step backward / forward on the 24 fps timeline. Physics only steps forward. |
| **D** / **B** | Switch Cornell lighting / restore the three solids. |
| **F**, **S** or **H** | Hide or show both lil-gui panels. |
| **Esc** | Release a grabbed solid, leave paint lifting, dismiss comparison, restore hidden controls or collapse the panel. |

## Watercolor and motion

**Animation → Redraw** defaults to **12 frames** on the 24 fps timeline, giving two fresh drawings per second. Choose **2 frames** for twelve drawings per second or **Off** to hold the current wash and ink variation. Character motion, physics and camera controls continue at their usual speed. **Watercolor → Mapping** determines where paint lives and when it changes.

| Mapping | Behavior |
| --- | --- |
| **On mesh** | The default. Pigment follows the surface through a pose. Only moving meshes get a fresh wash at each redraw. Stationary objects retain their last deposit. |
| **Per pigment** | Each pigment samples a different part of the screen-space wash. Each redraw refreshes the whole sheet, including static scenery. |
| **Static wash** | A single fixed pigment field stays on the screen. The ink can still animate. |

To see the distinction, drag one block in the Cornell box with **On mesh** selected. The block repaints while the walls hold their grain. Let it settle, orbit the camera, then switch to **Per pigment**. Camera movement alone never triggers a new **On mesh** deposit. Lighting, silhouettes and view-dependent pen strokes can still change.

**Watercolor → Brush** offers **Granulated wash** for irregular wet pools, **Soft filbert** for fine downward strokes, **Broad flat brush** for wide square-ended pulls and **Dry bristle** for broken marks. **Brush size** scales the pattern. **Pooling** adjusts pigment buildup. **Underpainting** shifts the first deposit, **Ink offset** moves the wash relative to the pen and **Overpaint** lets color bleed past the drawing.

With **Soft filbert** and **On mesh**, the first wash pools across each piece of fabric. **Drying bands** adjusts the depth of those horizontal deposits. **Bristles** adjusts the finer tracks. The boss’s stitched panels share a continuous wash along matching edges. The crown, ribbon, brim and sleeves each have their own deposits. Broad pools stay in place while the finer pigment refreshes at the selected interval.

In **Ink**, **Outline width** adjusts the silhouettes traced from depth. **Detail width** tapers the modeled pen strokes around their centerlines before skinning. Eye shapes, glints and lettering retain their authored widths. **Pigment tint** pulls local color into both kinds of pen stroke. Only geometry determines the silhouette, so changes in light and pigment cannot add outlines. Where two paper reserves overlap, the painter can set `seamInk` on each material. The pen follows the higher of those two pressures, keeping the outside edge and the collar clear.

**Mesh irregularity** bends the surface, **Scribble** adds a second pen pass and **Pen lifts** breaks the line. **View-aware ink** changes the pressure of selected strokes as the head turns. Character and environment lighting have separate shadow and highlight controls.

## Leave paper exposed

**Cut paint & ink** removes both the surface and its linework. Zoom out in [Mob boss](http://127.0.0.1:5327/#boss) to see the three portraits floating above the paper. The cut has four modes.

| Space | Result |
| --- | --- |
| World | The plane stays in the scene as the camera moves. This is the boss default. |
| Object | Each prop or character carries the plane with it from its starting pose. The character's skin, clothes and separate ink share one frame at the root of the rig. |
| Screen | The cut stays on the page while the camera moves. |
| Off | All surfaces and strokes can draw. The other paint reserves still apply. |

**Height** is measured up from the bottom of the starting composition in frame heights. At 0.5 the plane crosses the center. Negative values expose more of the lower body. **Angle** rotates the edge and **Depth tilt** tips the 3D plane. **Rough edge** changes the texture of the cut. On the boss, **Shaped edge** follows the sleeve and shoulder. Turn it off and set roughness to zero for a straight edge. Isolated models are complete by default. Enable **Clip model views** to inspect a cut on one pose. Topology always shows the complete surface.

The [cut frame](src/cut-frames.js) drives clipping of the color, hand-drawn marks and shadow casters before depth testing. A small stencil suppresses automatic ink along the new boundary. **Paper edge → World cut** is a separate paint-only effect that leaves the drawing visible.

In **Paper edge → Vignette**, compare **Paper only** with **By surface**. The latter gives each piece a projected anchor, a delay and a wetting rate. Patches creep across the surface as it moves through the frame. **Follow surfaces** blends the two approaches, **Patch size** changes the scale and **Keep ink at edges** preserves the drawing. Enable **Sync across scenes** to carry edge settings into each subsequent study. Try [Night out](http://127.0.0.1:5327/?edge=0.28#night) and [Mob boss](http://127.0.0.1:5327/?edge=0.28#boss) with the same vignette.

**Unpainted areas** can reserve an entire material region or up to 32 spots. Turn on **Lift paint** and click the model. The [picker](src/reserve.js) follows the refracted camera ray back to the surface. A mark on shared geometry follows the corresponding part of every pose. Turn on **World space** before placing a mark to keep it fixed in the scene. **Reset scene** restores the current study's defaults. Reloading clears edits.

## Renderer notes

- [TSL functions](shaders/tsl.js) define pigment concentration, palettes, view-dependent shadow thresholds and rim response. Vite compiles them into the [wash shader](src/wash.wgsl). The [renderer](src/renderer.js) sends the Three.js meshes, joint matrices and morph weights to WebGPU.
- [Motion tracking](src/moving-wash.js) compares each visible mesh's world transform, weighted joints and morph influence before projection at exposure boundaries. It ignores unrelated joints and tiny solver jitter. Instances sharing geometry keep independent exposure histories. The unit of repainting is a mesh draw, so pieces batched into that draw update together.
- The [wash cache](src/wash-cycle.js) retains one 1024 × 1024 texture for each distinct visible exposure. The [compute shader](src/repaint.wgsl) seeds the entire tile from the exposure and brush recipe. Moving objects can share a new tile while stopped ones keep earlier tiles. **On mesh** blends three projections in the rest pose.
- [Surface batches](src/surfaces.js) preserve piece boundaries for the paper edge. A material can reserve a whole part with `unink: 1`, a spot with `reserve: [x, y, z, radius]`, or apply a tint with `glaze: true`. Glazes leave the receiving surface's depth and coverage intact.
- The [paper pass](src/paper-pass.js) offsets two deposits, composites the authored drawing and packs a depth guide with a stroke stencil. The [ink pass](src/gpu-ink.js) follows depth and occlusion. A change in shadow or pigment alone creates no contour. Eyelids, cuffs and glass rims use shaped geometry, with additional [angle-dependent strokes](src/view-lines.js).
- The [topology shader](src/topology.wgsl) reads the original triangles and applies the same deformation as the painted surfaces. It skips the watercolor, ink, transparent glazes and light sprites so you can inspect the underlying mesh.
- To refit a model in code, call `const study = createDress({jaw: .96, shoulders: 26})` and then `study.refit({...study.measurements, waist: 21})`. [Black dress](src/dress-measures.js) and [Mob boss](src/boss.js) share the [refit helper](src/figure-fit.js), which remaps lifted paint and preserves the isolated model during a fit.
