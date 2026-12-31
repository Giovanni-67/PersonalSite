import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CTA_UV, CTA_TEXT, stackText, projectPoint, projectCTA } from '../src/components/projects/posterLayout.js'
import { projects } from '../src/data/portfolio.js'

test('CTA geometry tracks the same curled, moving paper in desktop and tablet dimensions', () => {
  for (const [width,height] of [[1440,705],[1280,422],[820,510]]) {
    const step=2*Math.PI/6, state={width,height,radius:width*(width<640?.78:.54),halfHeight:height*.458,arc:step*.968,step,position:0,velocity:0,wind:0,windIndex:null}
    const rest=projectCTA(state,0)
    for (const p of [projectPoint(state,0,CTA_UV.left,CTA_UV.top),projectPoint(state,0,CTA_UV.right,CTA_UV.bottom)]) {
      assert.ok(p.x>=rest.left&&p.x<=rest.left+rest.width)
      assert.ok(p.y>=rest.top&&p.y<=rest.top+rest.height)
    }
    assert.ok(rest.left>width/2 && rest.top>height/2)
    const drifting=projectCTA({...state,position:.4},0)
    assert.ok(drifting.left<rest.left)
    const incoming=projectCTA({...state,position:.6},1)
    assert.ok(incoming.left>rest.left)
    const gust=projectCTA({...state,wind:12,windIndex:0,velocity:2},0)
    assert.ok(gust.left>rest.left)
    assert.notEqual(gust.top,rest.top)
    const wrapped=projectCTA({...state,position:6},0)
    for (const key of Object.keys(rest)) assert.ok(Math.abs(wrapped[key]-rest[key])<1e-8, 'logical wraparound preserves projected geometry')
  }
})
test('poster stack is plain compact project data, with no decorative action arrow', () => {
  assert.equal(CTA_TEXT,'Click')
  for(const project of projects) {
    assert.ok(stackText(project).startsWith((project.posterStack ?? project.stack).join(' / ')))
    assert.ok(!stackText(project).includes('Skills:'))
  }
})

test('Newton poster highlights its implemented recognition and exact math while preserving the detail stack', () => {
  const newton = projects.find(project => project.variant === 'newton')
  assert.equal(stackText(newton), 'Qwen 3.8-27B / Groq / MathLive / BigInt')
  assert.deepEqual(newton.stack, ['TypeScript', 'Next.js', 'Supabase'])
  for (const project of projects.filter(project => project.variant !== 'newton')) {
    assert.equal(project.posterStack, undefined)
    assert.ok(stackText(project).startsWith(project.stack.join(' / ')))
  }
})
