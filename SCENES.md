# Scene plan

Each study has a working camera, live geometry, a comparison image and an idle motion. These first passes establish scale, placement and light. The portrait rigs cover the visible pose. The crowd and diners use simplified figures. Final character rigs, close-up surfaces and unseen set details remain open.

## Character modeling and review

1. **Build the solid form first.** Use the proportions of the subject and the construction of each object. Seat a cap on the skull, support its curved bill at the band and leave clearance for the ears. Keep the jaw, nape and collar connected as the head turns. Check the hands against the objects they hold.
2. **Inspect the unpainted model.** Hold the pose and orbit in clay through front, profile, rear, high and low views. Check the weight of the head on the neck, the slope of both shoulders, the path of the arms and the joints under each bend. Check the moving pose again at its extremes.
3. **Read the silhouette at scene scale.** Give each figure a distinct head shape, posture and hair mass. Keep negative space between gestures that would otherwise merge. If a profile fails, adjust the volume and check the other side.
4. **Place highlights on the form.** Let the crown and temples turn the light in different directions. Follow groups of hair with short, broken reflections. Let a catchlight disappear under a closing lid. Use tapered ink to describe overlaps, seams and changes in curvature. Leave the edges of shadows to the wash.
5. **Return to the reference.** Compare the attitude, value groups, small accents and rhythm of the drawing. Check the ink and paint in motion, including the frame before and after the loop joins.

For [Night Out](http://127.0.0.1:5327/#night), inspect each of the five models under **View**. The cap, pinned hair, short silver crop and two doorway portraits all have separate construction. For [At the Bar](http://127.0.0.1:5327/?turntable=1&clay=1&t=0#bar), start with the isolated bust. **O** stops the orbit and **R** returns from clay to watercolor at the same angle.

## 1. Last train

[Open the study](http://127.0.0.1:5327/#last-train) · [Reference](reference/last-train.jpg) · [Scene](src/last-train.js)

The comparison keeps the empty station painting. Its shifted lens places the vanishing point just left of the signal. The arch frames the concourse and the overhead tubes pick out the vending machine, seats, bins and stair rail. The vault wash and cool bands across the platform stay in world space.

The [four-car train](src/last-train-cars.js) uses a separate design study for the cream cab, orange band, paired lamps and two [scrolling LED displays](src/last-train-signs.js). Each display moves one column every two frames. The destination and service text are interpretations. During the pass, the [station shader](src/last-train.wgsl) reflects the two rows of overhead tubes in the side windows as the viewing angle changes.

1. [Compare the empty platform](http://127.0.0.1:5327/?t=0#last-train) with the reference slider. Check where the platform edge, stairs and strip lighting meet the split.
2. [Inspect the cab](http://127.0.0.1:5327/?t=11.5#last-train) during the stop. Step through the destination and service signs, then orbit to inspect the sides and roof.
3. [Watch the departure](http://127.0.0.1:5327/?t=14#last-train) with **Space**. The train clears the platform before the 24-second cycle repeats.

## 2. Blue boss

[Open the study](http://127.0.0.1:5327/#blue-boss) · [Reference](reference/blue-boss.jpg) · [Portrait](src/blue-boss.js)

The boss holds his head and shoulders still as his eyes dart sideways, narrow and blink. The near brow rises higher than the far one. A short concave crease and a longer convex one follow the raised bridge into the forehead.

1. In **Model · Blue boss**, orbit from three-quarter to profile and follow the turn of the nose under the brow. Use **Camera → Portrait** for the eyelids.
2. Check the nape, lapel notch, pin and reflected light around the temple in the wide view. The bust stops at the lower edge of the jacket.

## 3. Commando

[Open the study](http://127.0.0.1:5327/#commando) · [Reference](reference/commando.jpg) · [Portrait](src/commando.js)

The vertical frame contains a rounded white helmet, expressive eyes, cobalt sleeves, layered green fabric, folded legs and a diagonal sling. The first rig supports head motion, breathing and blinking.

1. Fit the helmet shell and liner around the skull. Keep the clean paper highlights on the crown, the red badge and the small warm patch over the nose.
2. Replace the mitten shapes with articulated fingers and model each pouch flap, seam and fabric fold. Check hand contact and layer separation from the side and rear.
3. Complete the seated lower body and rig. Set a broken paint boundary across the knees in object space. Verify that it stays fixed during a turn and fits both tall and wide displays.

## 4. Blue hour

[Open the study](http://127.0.0.1:5327/#blue-hour) · [Reference](reference/blue-hour.jpg) · [Scene](src/blue-hour.js)

The first pass separates the foreground woman and pale counter from the blue room, shelf, hanging glasses and seven patrons. The sitter turns and blinks.

1. Fit the shoulder turn, cheek, bun and hoop earrings. Adapt the supported-arm rig from At the bar so the elbows stay in contact as the head turns.
2. Give the tumbler, ice, camera, paper slips and bar taps their own profiles and highlights. Keep the overhead beam dark enough to frame the face.
3. Pose the crowd at different depths with distinct silhouettes and offset their gestures. Test a side dolly for counter intersections, background gaps and reflected blue under the jaw.

## 5. Curbside

[Open the study](http://127.0.0.1:5327/#curbside) · [Reference](reference/curbside.jpg) · [Scene](src/curbside.js)

A low rear three-quarter camera frames the white coupe, warm shop, three diners, lantern and a second car. The composition relies on the gap between the roof and the awning.

1. Build continuous body sections around the wheel arches. Shape the rear glass, spoiler and tail panel, then seat the gold wheels against the road.
2. Refine the sagging awning, ribbed lantern, painted signs and counter. Replace the diners with articulated seated figures and give each a separate pose.
3. Separate cool streetlight on the bodywork from the lantern reflection and broad asphalt wash. Orbit behind the car and along the curb to check wheel contact, glazing and storefront depth.

## 6. Cloud sea

[Open the study](http://127.0.0.1:5327/#cloud-sea) · [Reference](reference/cloud-sea.jpg) · [Scene](src/cloud-sea.js)

The tiny observer anchors a white hill. Behind it, the coastline curls around a blue globe and banks of clouds. The clouds grow, curl and disperse over a 12-second loop. Turn the bay within the camera-facing hill and sky, or disable **Frame sky & hill** to inspect the relief from the side. The curve belongs to the model, so the home camera uses a flat lens.

## 7. Fish eye

[Open the study](http://127.0.0.1:5327/#fish-eye) · [Reference](reference/fish-eye.jpg) · [Scene](src/fish-eye.js)

A swimmer and a koi float inside a giant eye. The spherical cornea reflects a nearby round green light and a distant window. Orbit to see them move at different rates, or turn **Water → Glints** down to zero to see the swimmer’s blue fringe underneath. The three tear pools tremble in place along the lower lid. The upper locks disappear into white paper as you zoom out. Isolate **Model · Swimmer** to inspect the silhouette and use **Camera → Portrait** for the golden eyes and parted fringe.

## 8. Uphill

[Open the study](http://127.0.0.1:5327/#uphill) · [Reference](reference/uphill.jpg) · [Street](src/uphill.js)

A low perspective camera looks up a narrow road. The utility pole, vending machine and van sit opposite the sunlit retaining wall. Use **Straight lens** and **Study lens** to compare how the same geometry projects at the corners. Set **Horizon curve** to zero to see the grade without the extra arc. Inspect the wires against the sky and the edge of the foliage in motion.

## Review before recording

Compare the reference, watercolor, clay and topology from the same camera. Check the opposite three-quarter view, a low side angle and a close crop. Watch an idle cycle with the wash on mesh. At a fixed camera the entire scene should get new pigment and ink every 24 frames. During orbit, check that the actors pose every three frames and that their held angles and the room’s ink and wash update every four frames. Look for detached strokes, changing contact points, color boundaries that acquire outlines, and details that vanish when viewed from behind.
