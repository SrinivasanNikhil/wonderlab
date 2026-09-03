# Light Lab evaluation and redesign recommendations

## Executive assessment

The Light Lab has a useful educational structure and a small, tested geometry core, but the interface currently behaves more like a set of illustrated forms than a physical optics bench.

The most important redesign is to make the stage the source of truth for manipulation. Mirrors, prisms, lenses, samples, and the light source should be selected, moved, and rotated in the stage. Controls outside the stage can explain the experiment, record a prediction, or show exact values, but they should not be required to operate the apparatus.

The lab does **not** currently have a general vector ray-tracing loop. It has:

- vector helpers for intersections, reflection, and refraction in `lib/light.ts`;
- an ordered, mission-specific reflection trace for one or two mirrors;
- a single-mirror calculation in the workshop; and
- several hard-coded beam illustrations for prisms, lenses, and materials.

That is enough for the current scripted scenes, but not enough for the promise of “Invent your own light path.” The workshop needs a small scene-based geometric-optics engine. It does **not** need a continuously running animation loop: rays can be recomputed whenever the scene changes, with `requestAnimationFrame` used only to coalesce pointer-move updates or animate presentation effects.

## What is working

- The guided flow—predict, run, observe, explain, save—is age-appropriate and gives experiments a clear learning purpose.
- Reflection and intersection math are separated into a testable module. The current test suite covers basic reflection, refraction, target intersection, wall blocking, and material categories.
- The workshop already establishes pointer capture, maps pointer coordinates into the SVG view box, and provides a keyboard fallback for moving and rotating its one active object.
- SVG is a good rendering choice for the current scale. It provides crisp geometry, DOM-level interaction, focusability, text, filters, and responsive rendering without a separate scene-graph dependency.
- The interface acknowledges that ray optics is a model rather than a complete description of light.

## Principal problems

### 1. Guided Missions separate action from the apparatus

Guided mirrors are visual-only SVG groups. Users rotate them with range inputs and nudge buttons below the stage. The shadow object and material/source choices are also controlled outside the scene. The guided prism is completely fixed.

This weakens the central metaphor: children operate a form and then inspect a diagram instead of handling an experimental setup. It also makes it harder to learn the causal relationship between an object's pose and the beam.

### 2. The Workshop is not actually an open bench

The workshop stores a single `optic`, one `position`, and one `angle`. Choosing a new optic replaces the previous optic. It is therefore impossible to place two mirrors, combine a lens and a prism, or build a multi-step light path.

Dragging is direct, but rotation remains primarily in the side panel. A large dashed circular “DRAG ME” target obscures the apparatus and reads like onboarding scaffolding that never goes away. The light source also automatically aims at the optic's center, so moving an optic does not allow the beam to miss it. This removes an important part of experimentation.

### 3. Ray behavior is partly calculated and partly staged

`traceReflections` is not a general scene tracer. It forces the first segment from the source to the center of the first mirror, then checks later mirrors in a predetermined array order. It does not ask which surface the ray hits first among all scene objects.

The workshop calculates a reflected direction for a mirror, but the other optics are mostly illustrations:

- prism output endpoints are fixed, the prism does not visually rotate with `angle`, and calculated dispersion angles do not drive the rendered ray directions;
- lens rays are hard-coded to converge at a fixed x-coordinate;
- material transmission is a fixed outgoing line or blurred stroke;
- stage boundaries do not terminate every ray; and
- the workshop cannot trace a ray from one object into another.

The Guided prism likewise uses three fixed red/green/blue rays. That is a useful simplification, but the picture looks more like a symbol for a prism than the output of the model.

### 4. Visual vocabulary is attractive but ambiguous

The stage has a coherent neon atmosphere, but key objects are mostly plain primitives. In the Workshop tray, Sparkles represents a mirror, Eye represents a lens, and Shield Check represents a material. These icons describe associations, not the actual equipment, so they increase interpretation cost.

The source uses a sun icon even when it is described as a flashlight or laser. Mirrors lack a reflective face/backing distinction and a physical mount. The prism has no entry/exit highlights, the lens lacks an optical-axis cue, and materials do not strongly communicate transparent, translucent, and opaque surfaces.

### 5. Mobile layout works against direct manipulation

Below 700 px the SVG receives a 620 px minimum width and the stage becomes horizontally scrollable. A draggable experiment should not require panning a scroll container to reach its apparatus. Horizontal scrolling also competes with dragging and makes the whole setup harder to understand at once.

## Recommended interaction model

### Common stage behavior

Use the same direct-manipulation grammar in both systems:

1. Tap or click an object to select it.
2. Drag its body to move it when movement is allowed.
3. Drag a clearly visible rotation handle on a circular arc to rotate it.
4. Show the live ray path after the learner presses Shine; keep it live while the learner adjusts the setup.
5. Put exact angle/position feedback in a small label attached to the selected object.
6. Provide keyboard behavior on the same object: arrow keys move, `[` and `]` rotate, Shift increases the step, Delete removes in the Workshop.
7. Give every interactive handle at least a 44-by-44 CSS-pixel hit area, even when the visible mark is smaller.

Use an in-stage contextual toolbar for actions such as duplicate, remove, lock, and material choice. Keep Reset, Undo, labels, normals, and notebook saving outside or at the edge of the stage; those are experiment-level controls rather than physical apparatus controls.

### Guided Light Missions

Keep the missions constrained, but make the permitted degree of freedom visible on the apparatus:

- **Hit the target:** one fixed-position mirror with an on-object rotation ring. Show the normal and equal-angle arcs on demand.
- **Around the obstacle / Periscope:** two fixed-position mirrors, each with its own rotation handle. Highlight the next surface the ray must reach without giving away the final angle.
- **Shadow maker:** drag the toy along a visible rail between source and screen; show its shadow changing continuously after Shine.
- **Light detectives:** drag one of three visibly different sample cards from an in-stage rack into a beam slot.
- **Make a rainbow:** let the learner rotate the prism in place and optionally drag it along a short rail. The screen should display where the traced spectrum actually lands.
- **How do we see?:** make the path choices stage objects (select or connect lamp, toy, and eye) rather than relying only on a multiple-choice card.

Prediction should remain a gate before the first run. After Shine, adjustment should be immediate and continuous so the mission becomes an experiment rather than a repeated submit cycle.

### Optics Workshop

Replace the single active optic with a scene:

```ts
type OpticalObject =
  | { id: string; kind: 'mirror'; position: Point; angleDeg: number; length: number }
  | { id: string; kind: 'prism'; position: Point; angleDeg: number; vertices: Point[]; medium: MediumId }
  | { id: string; kind: 'lens'; position: Point; angleDeg: number; focalLength: number }
  | { id: string; kind: 'material'; position: Point; angleDeg: number; material: MaterialId };

type LightScene = {
  sources: LightSource[];
  objects: OpticalObject[];
  targets: OpticalTarget[];
  bounds: Rect;
};
```

Place an equipment dock **inside the stage boundary**, ideally along the bottom. A learner can drag an item from the dock or tap it to add one at a sensible location. The stage should support multiple objects, selection, ordering, undo/redo, delete, duplicate, and a Reset Scene action. Start with a conservative object cap (for example, eight) to keep touch interaction and ray output understandable.

The source should have its own aim handle. A source ray must be allowed to miss every object; that is part of the experiment.

## Recommended ray engine

Build a small, deterministic, scene-wide vector tracer in `lib/light.ts` rather than a frame-driven simulation:

1. Start with each source ray's origin, normalized direction, wavelength/color, and intensity.
2. Intersect it with every eligible optical surface and the stage bounds.
3. Choose the closest positive hit, independent of object insertion order.
4. Emit a rendered segment and a semantic hit event.
5. Apply the surface response:
   - mirror: reflection about the surface normal;
   - transparent boundary: Snell refraction, with total internal reflection;
   - prism: enter and exit through polygon faces, using wavelength-dependent refractive indices;
   - thin lens: paraxial direction toward or away from the focal point;
   - opaque material: stop;
   - translucent material: stop the principal ray or emit a deliberately limited scatter visualization.
6. Continue until the ray exits the stage, falls below an intensity threshold, or reaches a bounce/split limit.
7. Return ray segments plus hit events so mission success and explanations use the same calculation as the picture.

White light can be represented by 5–7 sample wavelengths for the rainbow visualization. Label this sampling in the model note; do not imply that white light contains only RGB.

Recompute the trace with `useMemo` when scene state changes. During a pointer drag, schedule at most one state update per animation frame if performance profiling shows a need. This is an event-driven geometric trace, not a perpetual physics loop.

### Minimum numerical safeguards

- Offset each new ray origin a small epsilon beyond the hit surface to avoid immediately re-hitting it.
- Cap reflections/refractions and white-light splits.
- Normalize angles and directions at the engine boundary.
- Resolve vertex hits deterministically.
- Clip or intersect rays with stage bounds rather than drawing arbitrary 520/620-unit lines.
- Test grazing incidence, parallel rays, object-order independence, total internal reflection, prism entry/exit, and multi-object paths.

## SVG, Canvas, and library decision

### Recommendation: keep native React SVG for the first redesign

The scene has few objects and simple vector shapes. SVG is already present, maps directly to the geometry, scales cleanly, allows DOM focus and ARIA, and supports large invisible hit targets. A custom rotation handle requires modest pointer-vector math: calculate the angle from the object's center to the pointer and update `angleDeg`.

Adding a rendering library would not create the missing optics model. The geometry engine should remain renderer-independent even if the renderer changes later.

### Libraries worth knowing

- **React Konva** is the best fallback if the Workshop becomes a real editor with many objects, layered hit testing, selection rectangles, and transformer handles. Konva provides drag tracking, and its Transformer supports resize/rotate handles. Canvas content needs a separate accessibility strategy. Official references: [drag and drop](https://konvajs.org/docs/posts/canvas-drag-and-drop.html) and [React Transformer](https://konvajs.org/docs/react/Transformer.html).
- **SVG.js** plus its select/resize plugins can add SVG manipulation handles, snapping, and rotation. It is imperative and may duplicate React's ownership of state, so use it only if custom handles become disproportionately expensive. Official references: [SVG transforms](https://svgjs.dev/docs/3.2/manipulating/) and [select/resize plugin](https://svgjs.dev/svg.resize.js/).
- **PixiJS** is not justified for this iteration. It is a GPU-oriented 2D renderer that becomes attractive for large scenes, particle-rich effects, or many animated rays. The current lab would pay migration and accessibility costs without needing that rendering throughput. Official reference: [PixiJS rendering overview](https://pixijs.download/dev/docs/rendering.html).

Decision rule: stay with SVG until measured interaction or rendering performance—not anticipated complexity—demonstrates a problem.

## Icons and equipment artwork

Use icons for the equipment dock and interface actions, but use richer custom SVG apparatus drawings on the stage. A 24 px icon cannot replace the visual affordances needed to grab, rotate, and understand an optical object.

Recommended approach:

- Keep **Lucide** for common application actions already used across Wonderlab: Play, Reset, Undo, Move, labels, measurements, notebook, and navigation.
- Add a tiny project-owned `OpticsIcon` set for mirror, convex lens, material sample, screen, ray source, and target. Draw these on the same 24 px grid and stroke vocabulary as the surrounding UI. The stage versions can share geometry or design tokens while adding reflective backing, glass fill, mounts, and handles.
- Consider importing or adapting **Tabler's `prism-light`** icon for the prism equipment tile; it explicitly depicts an incoming ray and dispersed output, unlike the current generic triangle. Tabler provides React/SVG formats under the MIT license. Official references: [Prism Light icon](https://tabler.io/icons/icon/prism-light) and [Tabler Icons](https://tabler.io/icons).
- Do not add a second general icon package merely for one asset. If Tabler is used, copy/adapt only the attributed MIT SVG or adopt the package because several optics-specific icons have been selected. Avoid mixing arbitrary stroke weights.

Suggested visual signatures:

| Component | Equipment-tile icon | On-stage appearance |
| --- | --- | --- |
| Mirror | slanted reflective plate with one returning ray | bright front edge, dark backing, small mount, center pivot, rotation handle |
| Prism | triangular glass with one incoming and several outgoing rays | translucent body, edge highlights, visible entry/exit points, spectrum on screen |
| Convex lens | biconvex outline with converging rays | glass gradient, optical axis, focal markers when selected |
| Material | three stacked sample cards | distinct clear/frosted/cardboard texture, labeled sample frame |
| Source | flashlight or laser body with ray | rotatable emitter, origin glow, aim handle; use Sun only for an actual sun source |
| Screen/target | standing screen or sensor | illuminated hit area and measured spot rather than a generic Target icon alone |

## Visual redesign direction

- Reduce decorative glow around non-light-emitting objects; reserve glow for beams, sources, hits, and selected focus states.
- Give rays a thin high-contrast core and softer halo so their geometric center remains readable.
- Show contact points at optical surfaces. For mirrors, optionally show the normal and equal incidence/reflection angle arcs. For prisms, show both boundary crossings.
- Use a subtle bench grid and object shadows/mounts to establish scale and placement without turning the stage into a generic star field.
- Replace the persistent “DRAG ME” circle with a one-time coach mark, then rely on handles, cursor changes, focus rings, and selection state.
- Add a compact stage legend for ray color, construction lines, normal, and blocked/absorbed endpoints.
- For a spectrum, render several sampled wavelengths or a continuous-looking band at the screen, while keeping the traced sample rays individually inspectable.
- Provide a distraction-reduced full-screen stage on phones. Preserve the full scene in view; collapse explanation and prediction cards below it instead of making the apparatus horizontally scroll.

## Delivery plan

### Phase 1 — direct manipulation foundation

- Extract a reusable `InteractiveOptic` SVG group.
- Add selected state, large hit targets, body drag, a rotation ring/handle, pointer capture, and keyboard semantics.
- Move the Guided mirror, shadow-object, and prism controls onto their stages.
- Remove mobile horizontal stage scrolling and verify mouse, keyboard, and touch interactions.

This phase delivers the user's most important request without changing the physics architecture.

### Phase 2 — scene model and tracer

- Introduce the `LightScene`/`OpticalObject` model.
- Replace the ordered reflection trace with closest-hit traversal.
- Add scene bounds, object-independent ordering, hit events, and multi-object reflection.
- Make the Workshop a multi-object bench with an in-stage equipment dock and source aim control.
- Use one trace result for rendering, mission scoring, explanations, and notebook data.

### Phase 3 — refraction and visual fidelity

- Trace prism polygon entry and exit with wavelength-dependent indices.
- Add a thin-lens model and physically honest material behavior.
- Create the optics-specific icon/apparatus set and refine rays, normals, angles, mounts, and screen spots.
- Add performance profiling and only then reconsider React Konva.

## Acceptance criteria

- Every movable/rotatable apparatus can be operated without leaving the stage.
- Guided missions expose only the degrees of freedom needed for their concept.
- The Workshop supports at least two mirrors plus one other optic simultaneously.
- Moving an optic can make the source ray miss it.
- Ray hits are based on nearest geometry, not array order or object centers.
- Prism rotation changes its faces, entry/exit points, and outgoing directions.
- Rendered rays, success state, explanation, and saved result all derive from the same trace.
- All stage interactions work with pointer, touch, and keyboard and have visible focus.
- The complete apparatus fits on a phone without horizontal scrolling.
- Automated tests cover multi-object reflection, bounds, order independence, refraction, total internal reflection, and numerical limits.

## Bottom line

The Light Lab does not need a more powerful renderer first. It needs a more truthful interaction model and a unified geometry model. Keep SVG, put the apparatus controls on the apparatus, convert the Workshop from a one-object demo into a small scene editor, and make a deterministic closest-hit ray tracer the single source of truth. Revisit React Konva only after that architecture is working and real profiling shows that native SVG is the constraint.
