import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js'

// Open, tapering folds share one diagonal current, with space between their banks.
function spine(t, bank) {
  const sweep = t * Math.PI * 1.55 - .78;
  return new Vector3(
    1.72 * Math.sin(sweep) + .20 * Math.sin(t * 7. + bank),
    .90 * Math.cos(sweep) + bank * .30 - .22,
    .42 * Math.sin(t * 6. + bank * 1.7)
  );
}

export function makeSculpture() {
  const positions = [], indices = [];
  const rings = 192, sides = 20;
  for (let bank = 0; bank < 3; bank++) {
    const offset = positions.length / 3;
    for (let i = 0; i <= rings; i++) {
      const t = i / rings;
      const center = spine(t, bank - 1);
      const tangent = spine(t+.001, bank-1).sub(spine(t-.001, bank-1)).normalize();
      const lateral = new Vector3(-tangent.y, tangent.x, .35).normalize();
      const up = new Vector3().crossVectors(tangent, lateral).normalize();
      const roll = bank * .8 + t * 3.4;
      const blade = lateral.clone().multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
      const edge = new Vector3().crossVectors(tangent, blade);
      const taper = Math.pow(Math.sin(Math.PI*t), .65);
      const width = .008 + taper * (.15 + .10*Math.sin(t*4.+bank));
      for (let j = 0; j < sides; j++) {
        const a = j*2*Math.PI/sides;
        const point = center.clone().addScaledVector(blade, width*Math.cos(a))
          .addScaledVector(edge, (.008+.045*taper)*Math.sin(a));
        positions.push(point.x,point.y,point.z);
        if (i < rings) {
          const first=offset+i*sides+j, next=first+sides;
          const across=offset+i*sides+(j+1)%sides;
          indices.push(first,across,next,across,across+sides,next);
        }
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function seedParticles(geometry, targets, normals) {
  const sampler = new MeshSurfaceSampler({ geometry }).build()
  const point = new Vector3(), normal = new Vector3()
  for (let i=0; i<targets.length; i+=4) {
    sampler.sample(point,normal)
    const seed = Math.random()
    point.addScaledVector(normal,-.009*seed*seed)
    if (i % 40 === 0) {
      const drift = .12 + .40 * seed;
      point.x += drift * Math.sin(point.y * 2.1);
      point.y += drift * Math.cos(point.x * 1.8);
      point.z += drift * .35;
    }
    targets.set([point.x,point.y,point.z,.68+.66*(seed + Math.random())/2],i)
    normals.set([normal.x,normal.y,normal.z,Math.random()],i)
  }
}
