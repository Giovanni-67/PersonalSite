// Coordinates are fixed to the prop, so the engraving turns with the wrist
// and follows the end of the shaft throughout its length animation.
export const staffCap = /* glsl */ `
  float band(float d, float width, float aa) {
    return 1. - smoothstep(width - aa, width + aa, abs(d));
  }

  float mottling(vec2 p) {
    vec2 cell = floor(p);
    vec2 uv = smoothstep(vec2(0.), vec2(1.), fract(p));
    vec4 seeds = dot(cell, vec2(37.1, 83.3)) + vec4(0., 37.1, 83.3, 120.4);
    vec4 noise = fract(sin(seeds) * 4137.1);
    return mix(mix(noise.x, noise.y, uv.x), mix(noise.z, noise.w, uv.x), uv.y);
  }

  vec3 engravedCap(vec2 p, vec3 lighting) {
    float wear = mottling(p * 23.) * .5 + mottling(p * 102.) * .32 + mottling(p * 345.) * .18;
    float radius = length(p) + .007 * (wear - .5);
    float aa = max(fwidth(radius), .0005);
    float angle = atan(p.y, p.x);
    // Eight overlapping petals and a chased border on a worn, dark alloy.
    float phase = angle * 8. + .6 * sin(radius * 10.);
    float outer = .46 + .155 * cos(phase);
    float inner = .315 - .125 * cos(phase);
    float curl = abs(radius - .79) - .054 * abs(sin(angle * 12.));
    float groove = min(abs(radius - outer), abs(radius - inner));
    groove = min(groove, abs(radius - .112));
    groove = min(groove, abs(radius - .675));
    groove = min(groove, abs(radius - .9));
    groove = min(groove, abs(curl));
    float inlay = band(groove, .008, aa);
    float cut = band(groove, .017, aa);
    float rim = smoothstep(.91, .94, radius);
    float facet = dot(p, vec2(.74, -.67));
    float glint = pow(max(0., 1. - abs(facet - .18)), 4.);
    float relief = dot(lighting, vec3(.21, .72, .07));
    float light = .12 + .5 * glint + .3 * relief / (1. + relief);
    light *= .32 + 1.1 * wear;
    vec3 brass = vec3(.68, .39, .125) * light;
    vec3 metal = vec3(.042, .038, .033) * (.28 + glint + .6 * relief / (1. + relief));
    metal += vec3(.038, .022, .008) * step(radius, outer);
    metal *= .32 + 1.25 * wear;
    // Pick up a narrow highlight on the sun-facing edge of each cut.
    float bevel = dot(normalize(vec2(dFdx(groove), dFdy(groove)) + 1e-7), vec2(-.6, .8));
    metal += brass * max(0., bevel) * band(groove - .018, .005, aa);
    metal = mix(metal, brass, rim);
    metal = mix(metal, vec3(.004, .003, .002), cut);
    return mix(metal, brass, inlay);
  }
`
