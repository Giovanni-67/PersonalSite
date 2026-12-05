import { projects, skills } from '../data/portfolio.js'

export const skillCategories = skills.filter(group => group.label !== 'Spoken languages')
export const spokenLanguages = skills.find(group => group.label === 'Spoken languages')
const [languages, frameworks, tools, interests] = skillCategories
const graphCategories = new Map(skillCategories.flatMap(group => group.items.map(name => [name, group.label])))
const projectLabels = {
  newton: 'Newton', exam: 'Exam Registration', minecraft: 'Minecraft Server',
  slo: 'SLO Opportunities', rewind: 'Rewind', redis: 'Redis-like Service',
}
const stackAliases = { 'Git/GitHub': ['Git', 'GitHub'], 'JavaScript SDK': ['JavaScript'] }
// These links come from each project's written description and implementation notes.
const projectDetails = {
  newton: ['Groq', 'Qwen', 'VLM integration', 'Google OAuth', 'Deepgram'],
  exam: ['SQL'], minecraft: [], slo: [], rewind: [], redis: [],
}
const projectInterests = {
  newton: ['Artificial intelligence and machine learning'],
  exam: ['Frontend development', 'Backend development'],
  minecraft: ['Backend development'],
  slo: ['Frontend development', 'UI design and interaction'],
  rewind: ['Artificial intelligence and machine learning'],
  redis: ['Backend development', 'Systems and networking'],
}
// Technology relationships differ from evidence of use in a particular project.
const technologyPairs = [
  ['Python', 'Flask'], ['Java', 'Maven'], ['JavaScript', 'React'], ['TypeScript', 'Next.js'],
  ['React', 'Next.js'], ['JavaScript', 'Node.js'], ['TypeScript', 'JavaScript'],
  ['SQL', 'MySQL'], ['SQL', 'PostgreSQL'], ['Supabase', 'PostgreSQL'], ['Git', 'GitHub'],
  ['Groq', 'Qwen'], ['Qwen', 'VLM integration'], ['HTML', 'CSS'],
]
export const projectId = project => 'project-' + project.variant
export const graphNodes = new Map()
for (const [name, category] of graphCategories) graphNodes.set(name, { id: name, label: name, category })
export const graphEdges = []
for (const project of projects) {
  const id = projectId(project)
  graphNodes.set(id, { id, label: projectLabels[project.variant], category: 'Projects', project })
  const stack = project.stack.flatMap(name => stackAliases[name] || [name])
  for (const name of new Set([...stack, ...projectDetails[project.variant], ...projectInterests[project.variant]])) {
    if (!graphNodes.has(name)) graphNodes.set(name, { id: name, label: name, category: 'Project technologies' })
    graphEdges.push({ source: id, target: name })
  }
}
for (const [source, target] of technologyPairs) graphEdges.push({ source, target })

export function neighbors(id) {
  return graphEdges.filter(edge => edge.source === id || edge.target === id)
    .map(edge => graphNodes.get(edge.source === id ? edge.target : edge.source))
}

export const categoryNames = new Map([
  [languages.label, 'Languages'], [frameworks.label, 'Frameworks'],
  [tools.label, 'Tools'], [interests.label, 'Interests'],
])

// Initial composition keeps the two shared-language paths near the middle of the map.
const overviewAnchors = {
  'project-newton': [.18, .20], 'TypeScript': [.11, .06], 'Next.js': [.33, .12],
  'project-exam': [.54, .30], 'Flask': [.41, .42], 'Python': [.72, .48],
  'project-minecraft': [.82, .20], 'Java': [.68, .07], 'Maven': [.94, .30],
  'project-slo': [.14, .70], 'HTML': [.09, .92], 'CSS': [.12, .49],
  'JavaScript': [.33, .66], 'project-rewind': [.49, .78], 'Playwright': [.59, .95],
  'project-redis': [.82, .77], 'JSON': [.91, .92],
}

export function graphView({ project, category, compact }) {
  let ids
  const anchors = new Map()
  if (project) {
    const related = neighbors(project)
    ids = [project, ...related.map(node => node.id)]
    anchors.set(project, [.5, .5])
    related.forEach((node, i) => {
      const angle = -Math.PI / 2 + (i / related.length) * 2 * Math.PI
      anchors.set(node.id, [.5 + .4 * Math.cos(angle), .5 + .38 * Math.sin(angle)])
    })
  } else if (category === 'all-connections') {
    ids = [...graphNodes.keys()].sort((a, b) => {
      const region = id => id.startsWith('project-') ? projects.findIndex(p => projectId(p) === id)
        : projects.findIndex(p => neighbors(id).some(peer => peer.id === projectId(p)))
      return region(a) - region(b)
    })
    const columns = compact ? 2 : 5
    const rows = Math.ceil(ids.length / columns)
    ids.forEach((id, index) => {
      anchors.set(id, [((index % columns) + .5) / columns, (Math.floor(index / columns) + .5) / rows])
    })
  } else if (category) {
    const categoryNodes = skillCategories.find(group => group.label === category).items
    const relatedProjects = projects.filter(p => neighbors(projectId(p)).some(node => categoryNodes.includes(node.id))).map(projectId)
    ids = [...categoryNodes, ...relatedProjects]
    const columns = compact ? 2 : 4
    const rows = Math.ceil(ids.length / columns)
    ids.forEach((id, i) => {
      const col = i % columns, row = Math.floor(i / columns)
      anchors.set(id, [(col + .48 + (row % 2) * .04) / columns, (row + .5) / rows])
    })
  } else {
    ids = Object.keys(overviewAnchors)
    if (compact) ids = ids.filter(id => !['Next.js', 'Maven', 'CSS', 'JSON', 'HTML'].includes(id))
    ids.forEach(id => anchors.set(id, overviewAnchors[id]))
  }
  const visible = new Set(ids)
  return {
    nodes: ids.map(id => graphNodes.get(id)),
    edges: graphEdges.filter(edge => visible.has(edge.source) && visible.has(edge.target)),
    anchors,
  }
}

const clamp = (value, low, high) => Math.max(low, Math.min(high, value))

export function boundNode(node, width, height) {
  const side = Math.min(width / 2, node.width / 2 + 4)
  node.x = clamp(node.x, side, width - side)
  node.y = clamp(node.y, 14, Math.max(14, height - node.height + 9))
}

export function integrate(nodes, links, width, height, pinned) {
  for (const node of nodes) {
    node.vx += (node.ax - node.x) * .018
    node.vy += (node.ay - node.y) * .018
  }
  for (const [a, b, length] of links) {
    const dx = b.x - a.x, dy = b.y - a.y
    const d = Math.hypot(dx, dy) || .001
    const k = (d - length) / d * .052
    a.vx += dx * k
    a.vy += dy * k
    b.vx -= dx * k
    b.vy -= dy * k
  }
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j]
      const dx = (b.x - a.x) || .01
      const dy = (b.y + b.height / 2) - (a.y + a.height / 2) || .01
      const d = Math.hypot(dx, dy)
      const repel = Math.max(0, 82 - d) * .009 / d
      a.vx -= dx * repel
      b.vx += dx * repel
      a.vy -= dy * repel
      b.vy += dy * repel
      const overlapX = (a.width + b.width) / 2 + 7 - Math.abs(dx)
      const overlapY = (a.height + b.height) / 2 + 8 - Math.abs(dy)
      if (overlapX > 0 && overlapY > 0) {
        if (overlapX < overlapY) {
          const push = Math.sign(dx) * overlapX * .26
          a.vx -= push
          b.vx += push
        } else {
          const push = Math.sign(dy) * overlapY * .26
          a.vy -= push
          b.vy += push
        }
      }
    }
  }
  let maxMovement = 0
  for (const node of nodes) {
    if (node === pinned) {
      node.vx = node.vy = 0
      continue
    }
    const previousX = node.x, previousY = node.y
    node.x += node.vx *= .76
    node.y += node.vy *= .76
    boundNode(node, width, height)
    maxMovement = Math.max(maxMovement, Math.abs(node.x - previousX), Math.abs(node.y - previousY))
  }
  return maxMovement
}
