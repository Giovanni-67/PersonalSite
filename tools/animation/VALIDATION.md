# Animation validation

The replacement uses a deliberate release and regrasp during the overhead swing. Both hands are open for roughly 0.167 seconds. The right hand reaches the actual collision-corrected catch pose before closing for the thrust. Gradual finger movement uses stable bone-local flexion axes and thumb opposition.

The original pronation solver selected opposite 80-degree roll branches, causing the 160-degree jump. Holding one branch violated wrist limits. Fixed-grip alternatives also failed reach or continuity checks, so the chosen motion temporarily releases the grip constraint. Persistent avoidance direction prevents adjacent staff corrections from crossing through the plumes. A small forearm-roll correction preserves the hand orientation.

## Measurements

Distances are character millimetres before the runtime scale factor of twenty. Maximum and mean errors are reported separately. Contact statistics exclude deliberate releases.

| Browser metric | Before, quarter-frame samples | Final compressed asset, eighth-frame samples |
| --- | --- | --- |
| Left radial error, maximum / mean | 7.11 / 0.175 mm | 2.224 / 0.512 mm |
| Right radial error, maximum / mean | 22.77 / 0.218 mm | 2.310 / 0.396 mm |
| Left palm-target error, maximum / mean | 16.62 / 0.608 mm | 1.536 / 0.811 mm |
| Right palm-target error, maximum / mean | 48.34 / 0.555 mm | 2.268 / 0.531 mm |
| Evaluated non-hand vertex penetration into shaft core | Present | Zero sampled penetrations |
| Conservative helmet/plume triangle clearance | Negative | Minimum positive 7.95 mm |

Compression introduces small offsets. Some mean errors increased while maximum errors decreased. The held intervals also differ because the final motion includes a release.

At the original baked-frame rate, maximum right-hand local rotation fell from 163.6 to 9.9 degrees per frame. The finer browser samples report a maximum local angular rate equivalent to 15.86 degrees per original frame. These are different sampling metrics.

An independent Blender reimport of the exact compressed file evaluated 1,921 poses at eighth-frame intervals. Both hands had zero wrist, elbow and knee violations under the existing validator limits. Right wrist maxima were 47.001 degrees twist, 58.293 flexion and 25.810 deviation. Left maxima were 13.523, 41.875 and 14.209 degrees.

The browser evaluated 1,921 poses with skinning and the actual staff extension morph, plus sixteenth-frame probes around frames 219–222 and 223–225. The original plume crossing and corrected catch passed. No page errors occurred.

The authoring CLI replay reproduced all 198 animation channels within 0.061 degrees rotation and 9.06 micrometres translation.

## Evidence

Chrome Dark and Chrome Light normal-speed and slow-motion videos, front/side/rear renders, raw diagnostics and rejected candidates are retained locally in .local/animation-final. The previous deployed animation is recoverable from Git checkpoint 20d89f7. The frozen source scene and metadata are included beside the authoring script.

After installing the final asset, the production build, nine unit tests and three focused courtyard/name/handoff browser tests passed.

## Limits

This is authored kinematic motion with approximate finger wrapping. Cloth and plumes follow the skin without independent physical simulation.

The head test uses triangles against a conservative 64-bin radial envelope of evaluated staff triangles, including ferrules and extension. General body checks use evaluated non-hand vertices against a finite shaft core. They do not prove absence of every possible triangle/ferrule intersection. Finite sampling is not a continuous collision proof.

The full unrelated portfolio browser suite was outside this animation pass. Existing Education/Experience and browser-test edits were excluded from the animation commit.
