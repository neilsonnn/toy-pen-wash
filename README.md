# Pen & Wash

Explore live Three.js studies in pen and watercolor. Start with the Cornell box, then switch to Blue Boss or Mob Boss. The WebGPU renderer draws the meshes from the live camera. Reference paintings appear only in the comparison overlay.

Run `npm ci` and `npm run dev`, then open [the studio](http://127.0.0.1:5327/) in a browser with WebGPU and hardware acceleration enabled. Use localhost or HTTPS. `npm test` checks shared rendering, camera, timing and physics behavior. `npm run build` creates the static site in `dist`.

The top-left picker includes Cornell, Blue Boss, Mob Boss and, when GASP-TS is installed, Walk. **Settings → Scene** opens the rest on demand. Each scene uses a reference JPEG except Cornell, which uses live linework for comparison.

## Walk together

With access to [GASP-TS](https://github.com/neilsonnn/gasp-ts), clone it next to this checkout and run `npm run setup:gasp` before starting Vite or building. For another location use `npm run setup:gasp -- /path/to/gasp-ts`. The tested revision is `41e02131d500722290917d4e1b8907efae670a34` (v0.3.0). Re-run setup after pulling GASP-TS.

Setup uses the upstream packager for the mannequin and 942 sequences. It stages the runtime and animation data in the ignored `src/gasp` directory. **Keep builds with the animation pack private.** The runtime and sample assets have separate license notices. For a gallery build without the pack, use a clean checkout and skip setup.

Open [Walk together](http://127.0.0.1:5327/#walk) or choose **Walk** in the top-left picker. Move her with **WASD** or the **arrow keys** and hold **Shift** to run. Press **Space** to jump or climb. Hold it to catch a ledge in the air. Walk into a blue ball to roll it, or hold **Space** as you approach a cube to climb it. The isometric camera stays put. Drag to orbit, scroll to zoom toward the pointer and right-drag to pan. On touchscreens, drag on the left to move, drag on the right to orbit and tap to jump. **0** brings the pair and the camera home.

- **J** toggles **Hold hands**, initially on. He trails her by about a stride and reacts six simulation ticks later. Their arms straighten as she pulls. With hands free he finds his own route across the blocks.
- **K** toggles **Ragdoll**. She keeps her grip while his body swings and collides with the level. Press **K** again to stand him up beside her and restore the previous hand setting.
- **M** switches between the Blender characters and their GASP mannequins. All three switches are also in **Settings**, along with **Walk / run ×** and **Reference sheet**.

Walking and running default to 0.75× GASP's normal ground speed. Both walkers use motion matching and Rapier at 60 Hz. The mannequins drive the Blender rigs through world-space joint rotations. Each foot finds the surface of its own step. The renderer holds each complete pose, including its world position, for two frames on the 24 fps timeline, giving 12 drawings per second. The Blender test actions stay in the editable files. The exported meshes contain no animation clips.

The editable armatures are in [woman.blend](blender/woman.blend) and [man.blend](blender/man.blend). To regenerate both Blender files and their GLBs from source, run `blender -b --factory-startup --python-exit-code 1 -P blender/build.py -- woman man` with Blender 4.4. This overwrites both files and their exports under `src/walkers`.

Shape her jaw, cheeks, bridge and eyelids in [portrait.py](blender/portrait.py). His profile and draped shirt are in [man.py](blender/man.py). The eye layers close along a shared curve. The ponytail, earrings, fringes, collar and shirt panels respond to movement at their attachment points. Tune their spring rates, damping and limits in [walk-springs.js](src/walk-springs.js).

## Compare a drawing

Select a handwritten scene name in the upper left. The red ring marks the current scene. The sliders button in the upper right opens **Settings**. The live scene fills the window. The camera keeps each original composition centered and shows more of the 3D scene wherever the window extends beyond that frame.

- On either portrait, press **R** or move **Reference** to reveal the original from the left. In Cornell, move **Linework** to see the ink drawing of the moving solids. Drag the divider to move the split. You can orbit, pan and zoom from either side. The reference stays fixed. Click the circular **Reset view** arrow or press **0** to restore the camera without changing the split.
- With the divider focused, use the left and right arrows for 1% steps or hold **Shift** for 10%. **Home** hides the original and **End** reveals it in full.
- Open **Settings** and turn on **Topology** to see the triangles of the posed surfaces through the same lens. Turn it off to return to your previous paint and ink settings.
- In the upper-right panel, **View** selects a camera or an isolated model where available. Select a model to enable **Camera → Portrait**.
- In scenes with view presets, use the **Turnaround** icon left of **Reset view** or press **O**. The camera traces a small figure eight around the current view every six seconds. Click again to hold the angle, drag to take over, or reset to return to the reference.

## Scenes

| Key | Study | What to try |
| --- | --- | --- |
| **1** | [Cornell box](http://127.0.0.1:5327/#cornell) | Move the solids under one ceiling light and compare the dark default with the [light room](http://127.0.0.1:5327/?light=light#cornell). |
| **2** | [Blue boss](http://127.0.0.1:5327/#blue-boss) | Inspect the brow and the two-tone jacket on the portrait bust. |
| **3** | [Mob boss](http://127.0.0.1:5327/#boss) | Inspect the central figure, left profile and closed-eye portrait individually. |

### More scenes

Choose a study under **Settings → Scene** or open a link below. The main picker, scene shortcuts and reel stay focused on the three featured scenes.

| Study | What to try |
| --- | --- |
| [Walk together](http://127.0.0.1:5327/#walk) | With [GASP-TS installed](#walk-together), climb five separate cubes and roll three blue balls or try dragging him up a ledge with **K**. |
| [Black suit](http://127.0.0.1:5327/#suit) | Orbit the seated and looking-back poses. Both use the same mesh data with independent 39-bone rigs. |
| [Platform](http://127.0.0.1:5327/#platform) | Follow the moving light across the columns and floor. The camera has a limited orbit inside the station. |
| [At the bar](http://127.0.0.1:5327/#bar) | Choose **From the stools** or **From the taps**, then isolate Mina with **Model · At the counter**. |
| [Black dress](http://127.0.0.1:5327/#dress) | Fit both poses together and compare the hand-on-hip and over-the-shoulder portraits. |
| [Night out](http://127.0.0.1:5327/#night) | Follow five performers through a 12-second loop at the bar. Visit three locations in the alley or isolate any of the five 39-bone rigs. **Study lens** restores the 40° fisheye. |
| [Last train](http://127.0.0.1:5327/#last-train) | Compare the empty platform, then watch the four-car train arrive and pass the camera. |
| [Commando](http://127.0.0.1:5327/#commando) | Compare helmet, sleeves and pouches in a portrait frame. |
| [Blue hour](http://127.0.0.1:5327/#blue-hour) | Orbit around the foreground sitter to separate the crowd from the counter. |
| [Curbside](http://127.0.0.1:5327/#curbside) | Inspect the low coupe and the lantern-lit counter behind it. |
| [Cloud sea](http://127.0.0.1:5327/#cloud-sea) | Orbit to turn the bay inside the shifting cloud banks. Disable **Frame sky & hill** for a free view of the whole model. |
| [Fish eye](http://127.0.0.1:5327/#fish-eye) | Watch the koi swim across the eye. Toggle **Water → Surface** or select **Model · Swimmer** to inspect the rig. |
| [Uphill](http://127.0.0.1:5327/#uphill) | Under **Camera**, compare **Straight lens** and **Study lens**. **Horizon curve** arches the street crest independently of the 64° fisheye. |

Commando, Blue hour and Curbside are early blockouts. The [scene plan](SCENES.md) covers what exists, the next modeling pass and how to check each shot.

Open [the train at the platform](http://127.0.0.1:5327/?t=11.5#last-train) or [the boss glancing sideways](http://127.0.0.1:5327/?t=4.5#boss) to inspect a held frame. Orbit freely or press **P** to continue. The `t` parameter selects seconds on the 24 fps timeline in any study except the physics room.

### Recording

[Play the 24-second reel](http://127.0.0.1:5327/?reel=1#cornell) or choose **Settings → Recording → Play reel**. In the dark Cornell box a hand picks up the sphere, releases it, then lifts and drops the shorter block. The cursor follows the point of contact as each object rotates. Rapier simulates both throws at 120 Hz. Blue Boss and Mob Boss each wipe from the original painting into the live scene. The last six frames return to Cornell’s opening pose. The recording frame hides studio controls and Cornell callouts and fits the original aspect.

- **Reference**, **Watercolor** and **Clay AO** show the percentage of the frame occupied by each layer. Dragging a slider takes over from the automatic wipe. Cornell uses **Linework** for the first layer. **Clay AO** is available for manual inspection only.
- **Loop** plays just the current study. **Seconds** sets the duration of that loop. Cornell stays interactive in this mode. The other studies cycle between reference and watercolor.
- Press **F** to hide or show the controls, **P** to pause, and **Esc** to return to the full-window studio. Recordings belong in the ignored local proofs folder.
- [Clay AO](src/clay.wgsl) shades the same posed geometry with neutral studio lighting. It estimates occlusion from depth samples around each visible surface. Offscreen shapes cannot contribute to those samples. Cornell also uses the actual distance to each moving solid to ground the sphere and blocks.

### Character models

**Camera → Gaze** offers **Idle glances**, **Look at camera** and **Reference** in the three portrait studies below. The [look-at system](src/look-at.js) lets the eyes lead a turn and compensate as the neck and head follow. The reference paintings show partial views. The unseen sides, seated legs and other out-of-frame details are interpretations.

Open [Mina in clay](http://127.0.0.1:5327/?turntable=1&clay=1&t=0#bar) to hold the same drawing while the camera sways. **O** stops the loop and **R** restores watercolor at that angle. In the isolated clay view the renderer uses the underlying posed surfaces without the ink warp or the camera-dependent eye and hair offsets. [Mina in color](http://127.0.0.1:5327/?turntable=1#bar) starts with the whole bust. **Camera → Portrait** moves in on the head. **Reset view** returns to the bar.

The [hand-on-hip view](http://127.0.0.1:5327/?turntable=1#dress) and [over-shoulder view](http://127.0.0.1:5327/?turntable=2#dress) frame the painted portion. Turn off **Camera → Portrait** to see the full dress rig. The lower parts retain ink on blank paper. **Unpainted areas → Authored reserves** switches off that boundary.

**Camera → Eyes & fringe** controls [view-dependent drawing](src/portrait.wgsl) in both studies. The shader reads the sightline in each head's own coordinates. It follows the iris around the cornea, lifts the tips of the bangs as the camera rises and breaks reflected light into short strokes along the hair. At zero the shapes follow the rig alone. **Topology** always shows the original posed surfaces. **Ink → View-aware ink** separately controls the pen marks that change with the angle.

**Watercolor → Contact wash** deepens warm pigment where nearby surfaces meet in these two studies. It samples depth and normal data after posing, so a moving hand can shade the cheek without putting a new pen stroke there. The paper vignette uses the same normal channels and takes precedence when enabled.

**At the bar** uses [Mina](src/bar-mina.js), a standalone upper-body asset. Her [skull and features](src/bar-portrait.js), [hair](src/bar-coiffure.js), [torso and slip](src/bar-bust.js), [arms](src/bar-arms.js) and [hands](src/bar-hands.js) share a [seated rig](src/bar-rig.js). She pivots around the supporting hand as her eyes lead a turn. Both elbows and wrists stay planted through the breathing cycle. The scene supplies the counter and an optional target for her gaze.

**Black dress** shares one set of meshes across two 49-bone rigs. **Body & dress** and **Face & hair** adjust both performances. Releasing a slider rebuilds the [fitted panels](src/dress-pattern.js) and seats the fingertips on the dress. The front figure glances around while the second holds her over-the-shoulder gaze.

**Mob boss** shares one [tailored model](src/boss.js) across three 48-bone rigs. Only the central figure appears by default. **Settings → Side portraits** restores the left profile and the closed-eye portrait without changing the framing. The reference painting always shows all three. The boss holds the cigarette at his lips as he blinks and glances sideways. **Look at camera** moves his eyes alone. Smoke curls continuously from both nostrils in a [36-drawing 3D loop](src/boss-smoke.js). **Tailoring & hat** adjusts the jacket, shoulders, crown and brim. **Face & color** changes the facial proportions, eye wash and reflected blue. **Unpainted areas → Jacket cut** moves the sloping paint boundary on the central jacket.

### Cornell box

Hover over a block or the sphere until the pointer appears. Drag to grab it at that point, scroll while holding to change its depth and release to throw. Drag empty space to orbit. [Rapier](src/box-physics.js) loads on the first visit and simulates at 120 fixed steps per second. The two blocks and sphere show a new pose every three frames while the simulation continues between poses. Orbit on empty paper to see their angles catch up every four frames. The walls follow the camera continuously. A transparent front pane keeps the objects in the room.

In the [Cornell box](http://127.0.0.1:5327/#cornell), only the tall block starts as ink on paper. Its unpainted surface follows it when you drag it. Turn off **Unpainted areas → Authored reserves** to paint the block. **Cornell box → Unpaint** lifts pigment across the room and **Left cut** removes both ink and paint from the left side. Press **R** to show the labels, which start hidden.

In **Cornell box → Demonstrate**, choose **Linework**, **Underpainting**, **On-mesh wash**, **Pigment pooling**, **Unpainted areas** or **Delayed transforms**. Choose **None** to restore the previous settings. **Shader labels** shows the six leaders. The [room shader](src/cornell.wgsl) samples a square ceiling light against the moving solids and approximates color bounce. **Ink wash** controls the broad near-black washes outside the room. **Dark room** starts on by default, reduces reflected fill and narrows the light footprint without resetting the simulation.

## Shortcuts

| Input | Action |
| --- | --- |
| **1–3** or **← / →** | Select a scene or move through the list. |
| Drag, right-drag, scroll | Orbit, pan, zoom. |
| **[** / **]** | Orbit in 15° increments, within the scene limits. |
| **0** or double-click | Reset the camera. |
| **V** / **O** | Cycle views / toggle the camera sway in scenes with presets. |
| **R** | Toggle the reference overlay or the Cornell box labels. |
| **T** / **L** | Toggle topology / line art only. Topology takes precedence. |
| **G** | Toggle the unpainted vignette. |
| **Space** | Jump or climb in Walk together. |
| **J** / **K** / **M** | Hold hands, toggle ragdoll or show the GASP mannequins in Walk together. |
| **P** | Pause or resume playback. |
| **,** / **.** | Pause and step backward / forward on the 24 fps timeline. Physics only steps forward. |
| **D** / **B** | Switch Cornell lighting / restore the three solids. |
| **S** | Open or close Settings. In Walk together, S moves backward and the sliders button opens Settings. |
| **F** or **H** | Hide or show the drawing controls. |
| **Esc** | Release a grabbed solid, leave paint lifting, dismiss comparison, restore hidden controls or close Settings. |

## Watercolor and motion

**Refresh on 24s** is on across the studio. At 24 fps the entire drawing gets fresh ink and pigment once per second, including the background and stationary props. **Redraw on camera** adds an exposure when the view changes. This is on by default for character studies and Cornell box. Turn off **Refresh on 24s** to redraw only on a camera change. A blink or hand gesture then carries the existing paint through the pose.

**Poses** sets animation timing independently of **Orbit & redraw**. The defaults advance the pose every three frames and sample the camera every four. When the sampled transform changes, the whole scene gets fresh ink and watercolor. **Card orbit** holds the viewing angle of marked objects between these samples. The pivot follows the camera in position and scale so a glass stays on the counter. **Animation → Lock position** pins the entire projection between drawings. Compare [locked](http://127.0.0.1:5327/?cards=locked#boss) and [free orbit](http://127.0.0.1:5327/?cards=0#boss). Both rhythm menus offer twos, threes, fours and a repeating 2, 2, 5, 3 frame stutter. Try [the stutter preset in Night out](http://127.0.0.1:5327/?cards=stutter#night).

In **Night out**, the five performers and eleven small objects on the counter hold their angle. The room and alley respond to every camera move and share each new ink and wash exposure with the performers. Poses, eyes, hands and lamplight run on threes for 96 drawings in each 12-second loop. Compare [the first sip](http://127.0.0.1:5327/?t=2.5#night), [the bartender turning](http://127.0.0.1:5327/?t=5.75#night) and [the regular drinking](http://127.0.0.1:5327/?t=7.75#night). Press **P** to resume from a held drawing.

The scene uses forced perspective. The noodle stand, counter and two people in the doorway are built at a smaller scale to keep the lane deep in the wide lens. The cool light under the awning and the warmer doorway wash follow the surfaces when you orbit.

**Redraw offset ×** changes the shape of the pen strokes. The renderer measures distance along each stroke and adjusts two control points, keeping the ends pinned. Short marks have less freedom to move. Automatic contours bend across the local surface edge and settle at corners. The locations of the pen lifts change with the drawing.

With **Card orbit** off, **Animation** offers separate body, hand and eye rates on supported characters. To control ink and wash timing independently, turn off both redraw switches as well. With both switches off and **Card orbit** on, ink and wash follow **Poses**.

| Mapping | Behavior |
| --- | --- |
| **On mesh** | The default. Pigment follows the surface through a pose. The whole scene repaints on the main beat. Moving meshes can repaint between beats. |
| **Per pigment** | Each pigment samples a different part of the screen-space wash. Moving surfaces can refresh independently of the surrounding sheet. |
| **Static wash** | A single fixed pigment field stays on the screen. The ink can still animate. |

For motion-dependent pigment, switch off **Animation → Refresh on 24s** in the Cornell box and enable **Motion on 2s**. Drag one block. The block repaints on twos while the walls stay on 24s. When the block settles, it holds its last wash until the next full repaint.

**Watercolor → Brush** defaults to **Broad flat brush** for wide square-ended pulls. Choose **Granulated wash** for irregular wet pools, **Soft filbert** for fine downward strokes or **Dry bristle** for broken marks. **Brush size** scales the pattern. **Pooling** adjusts pigment buildup. **Underpainting** shifts the first deposit, **Ink offset** moves the wash relative to the pen and **Overpaint** lets color bleed past the drawing.

With **Soft filbert** and **On mesh**, the first wash pools across each piece of fabric. **Drying bands** adjusts the depth of those horizontal deposits. **Bristles** adjusts the finer tracks. The boss’s stitched panels share a continuous wash along matching edges. The crown, ribbon, brim and sleeves each have their own deposits. Broad pools stay in place while the finer pigment refreshes at the selected interval.

In **Ink**, **Line width** controls silhouettes and modeled strokes together. The renderer combines depth edges and authored strokes before applying the pen, so an accent on a silhouette receives one deposit. **Pigment tint** picks up local color. Only geometry determines the silhouette, so changes in light and pigment cannot add outlines. Filled shapes such as pupils and glints stay intact through a pen lift. Where two paper reserves overlap, the painter can set `seamInk` on each material. The pen follows the higher of those two pressures.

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
- The [wash cache](src/wash-cycle.js) retains one 1024 × 1024 texture for each distinct visible exposure. The [compute shader](src/repaint.wgsl) seeds the entire tile from the exposure and brush recipe. Moving objects share a new tile and stopped objects release earlier tiles at the next full repaint. **On mesh** blends three projections in the rest pose.
- [Surface batches](src/surfaces.js) preserve piece boundaries for the paper edge. A material can reserve a whole part with `unink: 1`, a spot with `reserve: [x, y, z, radius]`, or apply a tint with `glaze: true`. Glazes leave the receiving surface's depth and coverage intact.
- To delay a whole rig, import `markDelayed` from [orbit-cards.js](src/orbit-cards.js) and call `markDelayed(actor, head)`. The optional anchor can be a joint or a local point. Use `markDelayed(prop)` for an object with its origin at the contact point. A descendant can opt out with `child.userData.delayed = false`.
- In Fish eye, the swimmer and koi move inside a [transparent sphere](src/water.wgsl). Orbit to see the green reflection sweep across the pupil. Set **Water → Glints** to zero to remove both the round light and the window while keeping refraction. Three tear pools cling to the lower lid. Their crests quiver on threes as the highlights flicker. **Cut paint & ink → Height** controls the upper edge of the fringe in world space. The unpainted roots still hide the backs of the locks.
- The [paper pass](src/paper-pass.js) offsets two deposits, composites the authored drawing and packs a depth guide with a stroke stencil. The [ink pass](src/gpu-ink.js) follows depth and occlusion. A change in shadow or pigment alone creates no contour. Eyelids, cuffs and glass rims use shaped geometry, with additional [angle-dependent strokes](src/view-lines.js).
- The [topology shader](src/topology.wgsl) reads the original triangles and applies the same deformation as the painted surfaces. It skips the watercolor, ink, transparent glazes and light sprites so you can inspect the underlying mesh.
- To refit a model in code, call `const study = createDress({jaw: .96, shoulders: 26})` and then `study.refit({...study.measurements, waist: 21})`. [Black dress](src/dress-measures.js) and [Mob boss](src/boss.js) share the [refit helper](src/figure-fit.js), which remaps lifted paint and preserves the isolated model during a fit.
