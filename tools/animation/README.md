# Encounter animation refinement

`refine_encounter.py` runs inside Blender and produces the controlled staff release and catch used by the courtyard. It samples the ten-second animation at 96 fps, projects the staff around the evaluated helmet and plumes, restores held palm contact analytically, animates stable finger hinges and thumb opposition, and redistributes a small amount of wrist rotation into forearm pronation. The released right arm targets the actual collision-corrected catch pose.

## Run

Requires Blender 5.3 with its bundled NumPy. The source `.blend` and its author metadata are production inputs. The source scene must contain the Mixamo-named skeleton, animated Weapon bone, Ruyi Jingu Bang pivot, skinned character and Head vertex group. Metadata must contain the original 241 frame records with staff origin, direction, grip separation and palm locations.

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe' --background --factory-startup --python tools/animation/refine_encounter.py -- --input-blend tools/animation/source.blend --input-metadata tools/animation/source.json --output output/refined-encounter
```

The command writes `.blend`, `.glb`, `.json` and `-diagnostics.json` files beside the requested output base. The GLB contains 961 samples over ten seconds. Browser sampling retains its original 24-fps frame units because the clip duration is unchanged.

The current frozen production inputs are retained locally at `.local/animation-final/candidates/headfield.blend` and `headfield.json`. The `.local` directory is ignored by Git. The deployed GLB is independently versioned under `public/assets/environments/`.

## Measurement conventions

Frame labels in metadata and diagnostics use the original 24-fps frame units. Dense samples occur every quarter frame.

- Right palm contact is constrained through frame 202 and from frame 224 onward. Fingers open over 202–208 and close over 218–226.
- Left palm contact is constrained from 158 through 210. Fingers release over 210–218.
- Both hands are open around 216–220, allowing the staff to roll with its authored momentum. Free-hand travel has no held-contact error target.
- Radial error measures palm distance from the shaft surface. Palm target error measures distance from the authored contact point, including displacement along the shaft. Maximum and average errors must be reported separately over the declared contact windows.
- Diagnostics use character metres before the runtime scale factor of twenty. They are kinematic checks and do not represent a force-based fluid or rigid-body simulation.

`encounter_lib.py` contains the shared rig frames, geometry distances, angular decompositions and anatomy measurements. The author entry performs a complete bake without reading temporary candidate scripts. Actual exported geometry, including interpolation between samples and runtime staff extension, must be verified separately before adopting a new output.

The frozen source scene and metadata are versioned beside this script. Use a local ignored output directory. Compress the GLB with glTF Transform 4.5.1 Meshopt, then repeat browser geometry validation before adopting another output.

## Planted-camera strike update

See [STRIKE_REFINEMENT.md](STRIKE_REFINEMENT.md) for the final lens alignment, animation precision and video rebuild steps.
