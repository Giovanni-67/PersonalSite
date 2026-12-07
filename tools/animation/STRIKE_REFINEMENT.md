# Wukong encounter refinement

The browser introduction remains interactive. The encounter is a 60 fps video
captured from the same Three.js scene and Blender animation.

## Rebuild

Use the 96 fps output from the existing `refine_encounter.py` procedure in
README.md. The verified intermediate is retained locally at
`.local/animation-final/feasible/coherent-catch.blend`:

```powershell
blender --background --python tools/animation/refine_strike.py -- .local/animation-final/feasible/coherent-catch.blend .local/strike-refinement/refined.glb
gltf-transform meshopt .local/strike-refinement/refined.glb public/assets/environments/wukong.glb --level medium
node tools/animation/render_encounter.cjs
```

The last command requires Vite on port 4180, local Chrome, Playwright and FFmpeg.
All rendering runs locally. Source Blender files and extracted frames stay in
the ignored `.local` directory. Commit the optimized GLB and four resulting MP4s.

## Why the correction works

The final camera is fixed at `(0.36, 1.96, 4.25)` in browser coordinates. The
previous staff line still aimed at an older camera position. The refinement
rotates the upper chest and its descendants together with the weapon around the
chest joint. A tangent construction puts the staff axis through the camera.
The correction enters with a quintic envelope over authored frames 222–232;
the maximum correction is approximately 5.61 degrees.

Moving the head, hands and staff together preserves their relative geometry,
including the existing grip and helmet clearance. Lower body choreography and
camera movement are unchanged. The staff extension remains a runtime morph,
and the film is recaptured with that morph evaluated.

Use medium Meshopt compression here. The high setting applies a 12-bit
exponential filter to animation translations. At the character's 20x scale,
the old Weapon track differed from the uncompressed source by up to 3.12 cm
in world space. Medium keeps the float animation values while compressing the
mesh. The optimized model grows from 2.42 MB to 3.66 MB; normal visitors play
the encoded film rather than downloading this model.

## Validation

`tests/browser/strike-contact.spec.js` evaluates the extending mesh and tests
the strike line at eighth-frame intervals from frame 232 through contact.
It checks both axis alignment and the actual morphed ferrule endpoint.

Additional local geometry checks sample frames 200–240 every quarter frame:

| Measurement (model millimetres) | Before max / mean | After max / mean |
| --- | --- | --- |
| Left grip radial error | 1.447 / 0.515 | 0.010 / 0.002 |
| Right grip radial error | 2.310 / 0.772 | 0.113 / 0.043 |
| Minimum tested head envelope clearance | 7.953 | 8.303 |

Both runs detected zero shaft-core penetrations in the sampled body vertices.
These are sampled geometric diagnostics, not a proof of all triangle contacts.
Target errors against the old authoring coordinates are invalid after the chest
correction; grip errors above measure the actual hand relative to the staff.

Before/after models, Blender output, contact diagnostics, user-recording frame
sheets and film frames are retained under `.local/strike-refinement/`.

The production build, 11 unit tests and four focused browser tests pass.
Normal-speed dark desktop and light portrait playback each decoded all 625
frames with zero reported decoder drops, reached About and reset to the resting
hero on return. These are local Chrome measurements; they do not establish
frame delivery on every visitor's device.
