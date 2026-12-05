import test from 'node:test'
import assert from 'node:assert/strict'
import { makeSculpture, seedParticles } from '../src/components/sculptureGeometry.js'

test('the lowest density tier still samples a volumetric surface with shaded, variably sized grains', () => {
  const surface=makeSculpture()
  const count=224*224
  const homes=new Float32Array(count*4), normals=new Float32Array(count*4)
  seedParticles(surface,homes,normals)
  const occupied=new Set(), sizes=new Set()
  for(let i=0;i<homes.length;i+=4){
    const [x,y,z,size]=homes.subarray(i,i+4)
    occupied.add([x,y,z].map(v=>Math.floor(v*6)).join(','))
    sizes.add(Math.round(size*10))
    assert.ok(Number.isFinite(x+y+z))
    assert.ok(Math.abs(Math.hypot(...normals.subarray(i,i+3))-1)<.0001)
  }
  assert.ok(occupied.size>450)
  assert.ok(sizes.size>=7)
  surface.dispose()
})
