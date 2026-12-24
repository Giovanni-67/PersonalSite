# Camera continuity correction

The default hero no longer displays a fixed-aspect poster while preparing the live courtyard. The first visible scene is the actual responsive camera at its closed-door start, and that same camera opens the doors. This removes the object-fit crop/FOV discontinuity on wide screens. A short plain theme background can appear before WebGL's first frame rather than a different scene perspective.

During the encounter, the camera settles before the overhead wind-up (progress0.64). Position, pitch, yaw and FOV then remain fixed through the thrust. Removed the late move onto the weapon ray, fist tracking, late FOV widening and pre-impact camera recoil. The character animation is unchanged; the staff extends toward the fixed spectator. Its approach is now oblique rather than requiring the camera to fly into a centered staff tip.

`node tools/cinematic/render-encounter.cjs` regenerates the four standalone60fps encounter videos from the corrected live scene,625frames each. `--quick` captures inspection frames without encoding. Development camera diagnostics make the stationary wind-up/strike framing verifiable in desktop and portrait tests. The desktop render logged141samples from14.0–16.333seconds with one unique camera state: position[0.36,1.96,4.25], Euler rotation[0.596216,0,0], FOV45degrees. The opening regression uses a2400x1200viewport and delayed asset loading to verify its first live camera is[0,1.64,10.65] at70degrees without a poster layer.

Correction validation: production build,11unit tests and2focused browser workflows passed. The workflows include autoplay without input, an extended resting interval with paused encounter, live drag, deliberate downward trigger, opposing scroll input, full impact transition, About, reverse return, light portrait selection and reduced motion.

# Separate entrance and encounter correction

The current default no longer uses the merged poster/video introduction described in the historical measurements below.

The original entrance is restored from commit0e24d59: door swing smoothstep0.58–3.2seconds, camera travel1.05–5.6seconds, upward tilt3.2–6.6seconds, ASCII descent/reveal3.8–6.5seconds. The scene then rests at7seconds. Loading waits for the courtyard assets and shader preparation before advancing that entrance. No visitor input starts it. It does not load or show the Wukong model in the resting scene. Live ASCII interaction and actual camera drag use the original code and geometry.

Only downward input after the resting state starts the separate encounter video. Its four theme/framing files contain only the final10.417seconds, cut from the deterministic60fps scene renders at6.5seconds. They do not contain the doorway introduction. Video playback has its own clock. The live courtyard renderer is suspended while the encounter plays.

At the strike, a viewport overlay reaches opaque black in ChromeDark or white in ChromeLight. After a400ms hold, About is aligned beneath that solid surface; the surface fades away over1.1seconds. Navigation remains available. No SkipIntroduction button, status text, replacement instruction or skip-event listener remains. KeyboardEscape/navigation can still leave the encounter.

Returning to the top restores the completed interactive courtyard directly. A later downward gesture can replay the encounter. Reduced motion opens directly at the resting scene and keeps ordinary scrolling.

The previous hybrid performance numbers below are historical and do not describe this restored live entrance. Its asset/compile cost returns in exchange for the requested genuine3D resting interaction. The Wukong clip remains video to avoid that character/rendering cost. Physical mobile hardware and Firefox/Safari remain unverified.

---

# Cinematic playback validation

The default hero uses a small scene poster, live ASCII name interaction and an HTML video. A downward wheel, touch or keyboard gesture starts the complete sequence. The cinematic has idle, loading, playing and complete states. Scroll cannot seek the video. Skip, Escape and navigation leave playback; returning to the top resets it for another intentional gesture. The previous 365vh track is one viewport tall.

The Three.js scene and Blender pipeline are preserved. `?hero=webgl` opens the time-based real-time version. The development-only `cinematic-capture` event evaluates that scene at a requested second. `node tools/cinematic/render.cjs` captures 1,015 deterministic frames per variant from the running development server and encodes H264 with FFmpeg. Outputs include desktop 1280x768 and portrait 720x1280, both themes, 60fps, 16.917 seconds. No live capture frame pacing is baked into the final files. Captures retain the original scene, animation, staff morph and camera; name and navigation remain separate HTML/canvas layers.

## Architecture decision

A first real-time autoplay implementation passed interaction tests but did not solve cold preparation pauses. A fresh-cache local Chrome experiment measured cold long-task total 2,354ms (largest929ms), compared with 1,401ms (largest632ms) before. A poster alone was insufficient.

A scene-only video prototype measured main-thread task time 0.017s over17s versus 3.737s over18s for live3D. Chrome process CPU time was0.340s versus6.065s. This is not a direct GPU utilization measurement; the video experiment used an isolated video element and excluded page scripts. It justified producing the final deterministic60fps variants rather than shipping the25fps browser recording.

Final video sizes: dark desktop5.93MB, light desktop6.40MB, dark portrait5.36MB, light portrait5.76MB. Only the selected theme/framing is loaded. Switching theme preserves playback time while the replacement buffers. Video replaces scene model/texture/shader setup on the default path. Hardware decoding depends on the browser/device.

## Historical local loading measurements

Chrome on Windows/RTX5080,1280x768, fresh contexts for cold, same-context reload for cached. These are single-run development-server laboratory samples, not deployed benchmarks or real-user percentiles. Development modules are uncompressed. Runs were sequential but machine load varied.

| Metric | Original scroll3D | Final hybrid |
|---|---:|---:|
| Cold FCP |548ms|532ms|
| Cold long-task total |1,401ms|377ms|
| Cold largest long task |632ms|286ms|
| Cached FCP |212ms|124ms|
| Cached long-task total |203ms|0ms|

The final resource timing sum was6.98MB versus21.04MB originally over the10-second observation window, but resource timing does not account reliably for range-streamed media. Do not interpret that sum as complete page download size. The selected video adds5.36–6.40MB. The default hero requested no Wukong/pagoda GLB or HDR assets in the browser test.

The original large scene downloads included pagoda3.03MB, Wukong2.42MB, HDR1.25MB and hall785KB. Initialization coincided with the largest long tasks. Exact model decode, upload and shader phase costs were not separately instrumented, so those phases are not assigned fabricated individual timings. The hybrid removes all those cinematic phases from the default route.

## Validation and limitations

Unit coverage checks readiness, timing, finish and reset. Browser coverage exercises automatic completion, opposing rapid wheel input, direct reset/replay, skip, navigation, direct hashes, mobile touch, reduced motion, interrupted/failed video and theme continuity. Rendered desktop character and light mobile screenshots were inspected. A throttled Chrome session at200KB/s and150ms latency verified that a waiting intro can be skipped to About. Full media playback at that connection can buffer; the visitor can skip without waiting for a complete download.

No physical iOS/Android device, Safari or Firefox verification was performed. Mobile testing uses Chromium viewport/touch simulation. H264 playback and native decoder behavior require testing on those browsers before claiming universal compatibility. Browser decoding may still drop frames on weak devices; it does not alter the timeline speed. Final video is60fps at720p-class resolution, so very large displays can reveal compression/upscaling. Runtime courtyard camera drag is available in the preserved WebGL version; the default live name interaction remains intact. Other portfolio sections were not redesigned.

Raw profiles, screenshots, the video cost experiment and rejected real-time profile remain locally under `.local/cinematic-performance/`.

Final checks: production build passed (existing Three chunk size warning),11/11unit tests and5/5focused browser tests passed. Throttled development cold FCP was31.06seconds because the development JavaScript modules alone are several megabytes; it is not a production loading claim. Throttled skip reached About at top0 while video was still loading. Production deployment latency and a full unrelated portfolio browser regression run remain unverified.
