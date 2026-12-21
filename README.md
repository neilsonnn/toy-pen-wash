# toy-pen-wash

Explore live Three.js studies in pen and watercolor. Move from a Cornell box and two portraits to tabletop studies, a room at night and two city views. The WebGPU renderer draws the meshes from the live camera. Reference paintings appear only in the comparison overlay.

[![Cornell box in motion](docs/cornell-box.webp)](https://raw.githubusercontent.com/neilsonnn/toy-pen-wash/main/docs/cornell-box.mp4)

[Download the full Cornell box demo](https://raw.githubusercontent.com/neilsonnn/toy-pen-wash/main/docs/cornell-box.mp4) · MP4 · 28 seconds · 18.6 MB

## Quick start

Use Node.js 22.12+ and a browser with WebGPU and hardware acceleration enabled. Clone the repository and start the studio.

```sh
git clone https://github.com/neilsonnn/toy-pen-wash.git
cd toy-pen-wash
npm ci
npm run dev
```

Open [toy-pen-wash](http://127.0.0.1:5327/) and choose a study from the scene menu.

Run `npm test` to check the engine or `npm run build` to generate the static gallery in `dist/`. Serve it over HTTPS or localhost for WebGPU. Use `npm run preview` to check the build locally.

## Experimental Walk

Walk is a local experiment, hidden from both scene selectors and excluded from production builds. The scene and its custom Blender characters live here. The GASP runtime and motion data stay in a separate sibling checkout at `../gasp-ts`.

If you have that checkout with `dist/mannequin/embedded-assets.js` built, set `PEN_WASH_WALK=1` in the ignored `.env.local` file here. Restart `npm run dev` and open [Walk](http://127.0.0.1:5327/#walk) directly. Keep this dev server on localhost because it serves the sibling files. Use **WASD** to walk, **Shift** to run and **Space** to jump or climb. Press **J** to hold or release hands and **K** to toggle the companion ragdoll.

In Walk, **Settings → Location** switches between [Moonlight](http://127.0.0.1:5327/#walk), [Hillside Walk](http://127.0.0.1:5327/#walk-hillside) and [Neon Walk](http://127.0.0.1:5327/#walk-neon). The streets keep their gallery lenses and let you walk along the road between the curbs. Press **V** or use **Settings → View** to change angles without losing your zoom or position. Moonlight has **Isometric** and **Low angle**. The streets have **Street** and **High angle**.

## Compare a drawing

Tap the handwritten name to choose a scene. The comparison slider sits between the scene menu and **Reset view**. The sliders icon opens **Settings**, where **Animation → Poses** sets the motion rhythm. On phones and other coarse-pointer devices, the toolbar sits above the bottom safe area, settings open upward and the GitHub link is hidden. The same layout applies to windows up to 660 pixels wide. On desktop the toolbar stays at the top.

- In any study with a reference painting, press **R** or move **Reference** to reveal the original from the left. In Cornell, move **Linework** to see the ink drawing of the moving solids. Drag the divider to move the split. You can orbit, pan and zoom from either side. Pinching or scrolling changes lens zoom from the current position, even in Hillside. The reference scales with lens zoom and stays centered during orbit. Gallery scenes start and reset at 2.5× on mobile and 1× on desktop. Click the circular **Reset view** arrow or press **0** to restore the camera without changing the split.
- With the divider focused, use the left and right arrows for 1% steps or hold **Shift** for 10%. **Home** hides the original and **End** reveals it in full.
- Open **Settings** and turn on **Topology** to see the triangles of the posed surfaces through the same lens. Turn it off to return to your previous paint and ink settings.
- In **Settings**, **View** selects a camera or an isolated model where available. Select a model to enable **Camera → Portrait**.
- In scenes with view presets, press **O**. The camera traces a small figure eight around the current view every six seconds. Press it again to hold the angle, drag to take over, or reset to return to the reference.

## Scenes

| Key | Study | What to try |
| --- | --- | --- |
| **1** | [Cornell box](http://127.0.0.1:5327/#cornell) | Move the solids under one ceiling light and compare the dark default with the [light room](http://127.0.0.1:5327/?light=light#cornell). |
| **2** | [Hillside](http://127.0.0.1:5327/#hillside) | Follow the wires up past the vending machine to the wind in the trees. |
| **3** | [Blue boss](http://127.0.0.1:5327/#blue-boss) | Inspect the brow and the two-tone jacket on the portrait bust. |
| **4** | [Coffee](http://127.0.0.1:5327/#coffee) | Tip the cup, then spill water on the coffee stain to dilute it. |
| **5** | [Tapedeck](http://127.0.0.1:5327/#tapedeck) | Watch the tape travel and the four VU needles respond. |
| **6** | [Night room](http://127.0.0.1:5327/#nightroom) | Watch the television light shift on the furniture and the skyline twinkle beyond the curtains. |
| **7** | [Neon](http://127.0.0.1:5327/#neon) | Look up through the fisheye lens at the night sky between the signs. |
| **8** | [Smoker](http://127.0.0.1:5327/#smoker) | Start with the central figure alone. Turn on **Side portraits** to add the left profile and the closed-eye portrait. |

### Tapedeck

The two reels drive the same length of tape at different angular speeds. The reels, transport and meter needles animate on threes by default, with eight drawings per second. The camera and object views stay smooth. Press **P** to pause, then use **,** and **.** to step through the drawings.

### Coffee

Drag the cup, tumbler, press or water carafe to pick it up. Vessels automatically right themselves by default. Turn off **Settings → Keep upright** to let them tumble and land on their sides. Scroll while holding to change its depth. The press stays sealed as the coffee sloshes inside. Crema follows the rim of the coffee, and thin drops let more light through. Only the tablecloth absorbs spills. A second spill of water can lighten the coffee stain. Press **B** to return the vessels, refill them and clear the cloth. The reset arrow also restores the camera.

Open **Settings → Glass & light**. Reflection and refraction start on. **Refraction** bends light through the glass and water. Setting **Caustics** to zero keeps the distortion and skips the extra light tracing on the table.

- **Optical resolution** defaults to 67%. Use 50% for fewer rays or 100% for finer detail. The pen still draws at full resolution.
- **Light map** defaults to 768 × 512. Choose 1536 × 1024 for finer shadows and caustics.
- **Porcelain reflections** lets you keep reflections on glass and metal while skipping the cup and saucer. With **Reflection** on, choose Off, 1, 3 or 7 rays per porcelain pixel.

Touch devices start with reflection and refraction enabled at 50% optical resolution with a 384 × 256 light map.

### Room and street drawings

Press **R** to compare a landmark, then **L** to inspect its linework. Drag across the roofs or window frames to see how the drawing separates in depth. Hillside defaults to a curved road and bowed buildings. Turn off **Settings → Camera → Hillside lens** to try the equidistant projection. **Fisheye diagonal (°)** sets the full corner-to-corner angle at 1× zoom. The environment scenes support up to 300° using six views above 150°. For a flat projection, set the angle to zero. Try **Straight lens** and **Study lens** from the same position. Press **0** to return to the starting viewpoint.

The scenes use world dimensions for buildings, furniture and props. The [lens](src/lens.js) bends the view after projection, so a change of viewpoint reveals the sides of the same objects. The [drawing kit](src/drawing-kit.js) sweeps ink along paths and groups fixed geometry by pigment. Repeated details such as leaves, windows and roof equipment are generated from patterns. Moving parts retain their own transforms and follow the **Poses** setting. With **Orbit hold → Whole camera** selected, foreground and distant objects share a viewpoint throughout each hold.

Use `paint('#faf8f3', {wash:'#91adcf'})` to carry a single watercolor wash across several surfaces. Matching washes share one broad stroke across the sheet, with fine granulation anchored in world space. The shade can run across a building and its trim without restarting at the corners. Use `washStrength` between 0 and 1 to let local shading through. Full strength preserves ink, cast shadows and intentional glazes.

In Night Room, the [television and window](src/nightroom-light.js) cast overlapping warm and cool washes. The renderer calculates visibility from each light once when the room loads. During playback the TV flickers, the curtains sway and the [city lights](src/nightroom-city.js) pulse. The curtains move independently of the fixed shadows.

### Recording

[Play the 64-second reel](http://127.0.0.1:5327/?reel=1#cornell) or choose **Settings → Recording → Play reel**. In the dark Cornell box a hand picks up the sphere, releases it, then lifts and drops the shorter block. The cursor follows the point of contact as each object rotates. Rapier simulates both throws at 120 Hz. The remaining seven shots wipe from the original painting into the live scene. The last six frames return to Cornell’s opening pose. The recording frame hides studio controls and Cornell callouts and fits the original aspect.

- **Reference**, **Watercolor** and **Clay AO** show the percentage of the frame occupied by each layer. Dragging a slider takes over from the automatic wipe. Cornell uses **Linework** for the first layer. **Clay AO** is available for manual inspection only.
- **Loop** plays just the current study. **Seconds** sets the duration of that loop. Cornell stays interactive in this mode. The other studies cycle between reference and watercolor.
- Press **F** to hide or show the controls, **P** to pause, and **Esc** to return to the full-window studio. Recordings belong in the ignored local proofs folder.
- [Clay AO](src/clay.wgsl) shades the same posed geometry with neutral studio lighting. It estimates occlusion from depth samples around each visible surface. Offscreen shapes cannot contribute to those samples. Cornell also uses the actual distance to each moving solid to ground the sphere and blocks.

### Character models

**Smoker** shares one [tailored model](src/boss.js) across three 48-bone rigs. The central figure appears alone by default. Turn on **Settings → Side portraits** to show all three figures. The reference painting always shows all three. The smoker holds the cigarette at his lips as he blinks and glances sideways. **Look at camera** moves his eyes alone. The ember brightens, holds and fades once every 12 seconds. **Tailoring & hat** adjusts the jacket, shoulders, crown and brim. **Face & color** changes the facial proportions, eye wash and reflected blue. **Unpainted areas → Jacket cut** moves the sloping paint boundary on the central jacket.

### Cornell box

Hover over a block or the sphere until the pointer appears. Drag to grab it at that point, scroll while holding to change its depth and release to throw. Drag empty space to orbit. [Rapier](src/box-physics.js) loads on the first visit and simulates at 120 fixed steps per second. The two blocks and sphere show a new rotation every three frames while the simulation continues between poses. Drag on empty paper to orbit smoothly while the solids hold their viewing angles between poses. A transparent front pane keeps the objects in the room.

In the [Cornell box](http://127.0.0.1:5327/#cornell), only the tall block starts as ink on paper. Its unpainted surface follows it when you drag it. Turn off **Unpainted areas → Authored reserves** to paint the block. **Cornell box → Unpaint** lifts pigment across the room and **Left cut** removes both ink and paint from the left side. Press **R** to show the labels, which start hidden.

In **Cornell box → Demonstrate**, choose **Linework**, **Underpainting**, **On-mesh wash**, **Pigment pooling**, **Unpainted areas** or **Delayed transforms**. Choose **None** to restore the previous settings. **Shader labels** shows the six leaders. The [room shader](src/cornell.wgsl) samples a square ceiling light against the moving solids and approximates color bounce. **Ink wash** controls the broad near-black washes outside the room. **Dark room** starts on by default, reduces reflected fill and narrows the light footprint without resetting the simulation.

## Shortcuts

| Input | Action |
| --- | --- |
| **1–8** or **← / →** | Select a scene or move through the list. |
| Drag, right-drag, scroll | Orbit, pan, zoom. |
| **[** / **]** | Orbit in 15° increments, within the scene limits. |
| **0** or double-click | Reset the camera. |
| **V** / **O** | Cycle views / toggle the camera sway in scenes with presets. |
| **R** | Toggle the reference overlay or the Cornell box labels. |
| **T** / **L** | Toggle topology / line art only. Topology takes precedence. |
| **G** | Toggle the unpainted vignette. |
| **P** | Pause or resume playback. |
| **,** / **.** | Pause and step backward / forward on the 24 fps timeline. Physics only steps forward. |
| **D** / **B** | Switch Cornell lighting / reset the solids in Cornell or the vessels and spills in Coffee. |
| **S** | Open or close Settings. |
| **F** or **H** | Hide or show the drawing controls. |
| **Esc** | Release a grabbed solid, leave paint lifting, dismiss comparison, restore hidden controls or close Settings. |

## Watercolor and motion

**Settings → Animation** keeps **Play**, **Poses** and **Repaint all** at the top. Expand **Motion & orbit**, **Redraw timing**, **Offsets & pressure** or **Frame stepping** for finer control. The panel hides sections that don’t apply to the current settings. Edits carry across scenes. **Reset scene** clears shared animation edits and restores each scene’s defaults.

- **Poses** controls motion on a 24 fps timeline. **Off** lets physics and orbit move continuously. Choose **Ones** (24 fps), **Twos** (12 fps), **Threes** (8 fps), **Fours** (6 fps) or **Stutter** (2, 2, 5, 3 frames). Most scenes start on threes. Tapedeck starts with Poses off and steps only its machinery on threes. With Poses off, the portraits expose their own eye and ember timing.
- **Rotation only** appears in Cornell and Coffee with a pose rhythm selected. By default only rotation steps. Turn it off to step position and liquid with rotation. The simulation keeps running between poses.
- **Orbit hold** follows the pose rhythm. **Off** lets all views move continuously. **Object angles** holds marked objects’ viewing angles while their pivots track the camera. **Locked objects** pins their projections. **Whole camera** steps the entire view. Compare [locked](http://127.0.0.1:5327/?cards=locked#smoker), [free orbit](http://127.0.0.1:5327/?cards=0#smoker) and [stutter](http://127.0.0.1:5327/?cards=stutter#blue-boss).
- **Repaint all** redraws ink and watercolor together at **Twos** (12 fps), **Ones** (24 fps) or **VSync** (every browser animation frame during playback). Poses, orbit and physics keep their own timing. Choose **Off** to restore the separate redraw settings.
- **Ink redraw** and **Wash redraw** set the automatic rates. Ink defaults to 6 fps and wash defaults to Off.
- Under **Redraw timing**, **Ink on orbit** and **Wash on orbit** independently refresh each layer when the visible camera changes, even while playback is paused. Choose **Every frame** (VSync), **Ones** (24 fps), **Twos** (12 fps), **Threes** (8 fps), **Fours** (6 fps), **Stutter** or **Off**. Ink defaults to Fours and wash to Off.
- **Redraw offset ×** varies the shape of strokes between drawings while keeping their ends pinned. It defaults to 6. **Ink offset** shifts the wash relative to the ink. **Pen pressure** controls line variation.

**Watercolor → Paper on mesh** anchors the paper grain to painted surfaces by default.

| Mapping | Behavior |
| --- | --- |
| **On mesh** | The default. Pigment follows the surface through a pose. The whole scene repaints on the main beat. Moving meshes can repaint between beats. |
| **Per pigment** | Each pigment samples a different part of the screen-space wash. Moving surfaces can refresh independently of the surrounding sheet. |
| **Static wash** | A single fixed pigment field stays on the screen. The ink can still animate. |

For motion-dependent pigment in the Cornell box, select **Animation → Redraw timing → Wash redraw → 1 fps** and enable **Repaint moving objects**. Drag one block. The block repaints on twos while the walls stay on 24s. When the block settles, it holds its last wash until the next full repaint.

**Watercolor → Brush** defaults to **Broad flat brush** for wide square-ended pulls. Choose **Granulated wash** for irregular wet pools, **Soft filbert** for fine downward strokes or **Dry bristle** for broken marks. **Brush size** scales the pattern. **Pooling** adjusts pigment buildup. **Underpainting** shifts the first deposit and **Overpaint** lets color bleed past the drawing.

With **Soft filbert** and **On mesh**, the first wash pools across each piece of fabric. **Drying bands** adjusts the depth of those horizontal deposits. **Bristles** adjusts the finer tracks. The smoker’s stitched panels share a continuous wash along matching edges. The crown, ribbon, brim and sleeves each have their own deposits. Broad pools stay in place while the finer pigment refreshes at the selected interval.

In **Ink**, **Line width** controls silhouettes and modeled strokes together. The renderer combines depth edges and authored strokes before applying the pen, so an accent on a silhouette receives one deposit. **Pigment tint** picks up local color. Only geometry determines the silhouette, so changes in light and pigment cannot add outlines. Filled shapes such as pupils and glints stay intact through a pen lift. Where two paper reserves overlap, the painter can set `seamInk` on each material. The pen follows the higher of those two pressures.

**Ink → Scribble** controls how far the line wanders and the strength of a second pen pass. **Scribble scale** sets the length of the bends across all scenes. At 1.8×, the default, each bend spans 80% more of the drawing than at 1×. Lower it for tight wiggles or raise it for longer arcs. Line width, roughness and pen lifts keep their own scale.

**Mesh irregularity** bends the surface and **Pen lifts** breaks the line. **View-aware ink** changes the pressure of selected strokes as the head turns. Character and environment lighting have separate shadow and highlight controls.

## Leave paper exposed

**Cut paint & ink** removes both the surface and its linework. In [Smoker](http://127.0.0.1:5327/#smoker), turn on **Side portraits** and zoom out to see all three portraits floating above the paper.

| Space | Result |
| --- | --- |
| World | The plane stays in the scene as the camera moves. This is the default for Smoker. |
| Object | Each prop or character carries the plane with it from its starting pose. The character's skin, clothes and separate ink share one frame at the root of the rig. |
| Screen | The cut stays on the page while the camera moves. |
| Frame | **Padding** leaves the same margin on all four sides. A value of 0.015 reserves 1.5% of the shorter screen dimension on each side. |
| Off | All surfaces and strokes can draw. The other paint reserves still apply. |

**Height** is measured up from the bottom of the starting composition in frame heights. At 0.5 the plane crosses the center. Negative values expose more of the lower body. **Angle** rotates the edge and **Depth tilt** tips the 3D plane. **Rough edge** changes the texture of the cut. In Smoker, **Shaped edge** follows the sleeve and shoulder. Turn it off and set roughness to zero for a straight edge. Isolated models are complete by default. Enable **Clip model views** to inspect a cut on one pose. Topology always shows the complete surface.

The [cut frame](src/cut-frames.js) drives clipping of the color, hand-drawn marks and shadow casters before depth testing. A small stencil suppresses automatic ink along the new boundary. **Paper edge → World cut** is a separate paint-only effect that leaves the drawing visible.

In **Paper edge → Vignette**, compare **Paper only** with **By surface**. The latter gives each piece a projected anchor, a delay and a wetting rate. Patches creep across the surface as it moves through the frame. **Follow surfaces** blends the two approaches and **Patch size** changes the scale.

With **Keep ink at edges** enabled, **Outline inset** sets where the pen fades. Set it below **Unpainted area** to let the lines extend past the wash, or above it to fade them sooner. Zero keeps the ink up to the cut. Turn off **Keep ink at edges** to fade both together.

Scenes start without a border. When you change scenes, the watercolor retreats to the center first, leaving the ink drawing on paper for a beat before the ink disappears too. The new drawing opens out from the center and the wash follows. The wipe takes about 0.6 seconds, plus any time needed to load a new scene. Reduced motion skips the wipe.

Hillside, Night Room and Neon share their edge controls. **Sync across scenes** extends those edits to other studies as you switch scenes.

**Unpainted areas** can reserve an entire material region or up to 32 spots. Turn on **Lift paint** and click the model. The [picker](src/reserve.js) follows the refracted camera ray back to the surface. A mark on shared geometry follows the corresponding part of every pose. Turn on **World space** before placing a mark to keep it fixed in the scene. **Reset scene** restores the current study's defaults. Reloading clears edits.

## Renderer notes

- [TSL functions](shaders/tsl.js) define pigment concentration, palettes, view-dependent shadow thresholds and rim response. Vite compiles them into the [wash shader](src/wash.wgsl). The [renderer](src/renderer.js) sends the Three.js meshes, joint matrices and morph weights to WebGPU.
- [Motion tracking](src/moving-wash.js) compares each visible mesh's world transform, weighted joints and morph influence before projection at exposure boundaries. It ignores unrelated joints and tiny solver jitter. Instances sharing geometry keep independent exposure histories. The unit of repainting is a mesh draw, so pieces batched into that draw update together.
- The [wash cache](src/wash-cycle.js) retains one 1024 × 1024 texture for each distinct visible exposure. The [compute shader](src/repaint.wgsl) seeds the entire tile from the exposure and brush recipe. Moving objects share a new tile and stopped objects release earlier tiles at the next full repaint. **On mesh** blends three projections in the rest pose.
- [Surface batches](src/surfaces.js) preserve piece boundaries for the paper edge. A material can reserve a whole part with `unink: 1`, a spot with `reserve: [x, y, z, radius]`, or apply a tint with `glaze: true`. Glazes leave the receiving surface's depth and coverage intact.
- To delay a whole rig, import `markDelayed` from [orbit-cards.js](src/orbit-cards.js) and call `markDelayed(actor, head)`. The optional anchor can be a joint or a local point. Use `markDelayed(prop)` for an object with its origin at the contact point. A descendant can opt out with `child.userData.delayed = false`.
- The [paper pass](src/paper-pass.js) offsets two deposits, composites the authored drawing and packs a depth guide with a stroke stencil. The [ink pass](src/gpu-ink.js) follows depth and occlusion. A change in shadow or pigment alone creates no contour. Eyelids, cuffs and glass rims use shaped geometry, with additional [angle-dependent strokes](src/view-lines.js).
- The [topology shader](src/topology.wgsl) reads the original triangles and applies the same deformation as the painted surfaces. It skips the watercolor, ink, transparent glazes and light sprites so you can inspect the underlying mesh.

## License

The original code and artwork in this repository are available under the [MIT License](LICENSE).
