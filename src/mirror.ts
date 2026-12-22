export type Cell = [number, number]
export type Mirror = { at: Cell; slash: boolean }
export type Board = {
  source: Cell
  direction: Cell
  target: Cell
  rocks: Cell[]
  mirrors: Mirror[]
  goal: boolean[]
}

export const cols = 6
export const rows = 5
const layouts: { route: Cell[]; rocks: Cell[]; flips: number }[] = [
  {
    route: [[0,3],[2,3],[2,1],[4,1],[4,2],[5,2]],
    rocks: [[0,1],[2,0],[3,2],[4,4],[1,4]],
    flips: 3
  },
  {
    route: [[0,4],[1,4],[1,1],[3,1],[3,3],[4,3],[4,0],[5,0]],
    rocks: [[0,1],[2,2],[1,0],[5,3],[3,4]],
    flips: 4
  },
  {
    route: [[0,1],[3,1],[3,3],[1,3],[1,0],[4,0],[4,4],[2,4],[2,2],[5,2]],
    rocks: [[0,3],[5,0],[5,3],[1,4]],
    flips: 6
  }
]
export const stages = layouts.length

const equal = (p: Cell, q: Cell) => p[0] === q[0] && p[1] === q[1]
const toward = (p: Cell, q: Cell): Cell => [Math.sign(q[0] - p[0]), Math.sign(q[1] - p[1])]
export function reflect([dx,dy]: Cell, slash: boolean): Cell {
  return slash ? [-dy,-dx] : [dy,dx]
}

// Mirror an entire solvable route, then rotate a known number of its mirrors.
export function makeBoard(seed: number, index: number): Board {
  const layout = layouts[index]
  const bits = (seed >>> (index * 2)) & 3
  const map = ([x,y]: Cell): Cell => [bits & 1 ? cols-1-x : x, bits & 2 ? rows-1-y : y]
  const route = layout.route.map(map)
  const goal = route.slice(1,-1).map((at,i) =>
    equal(reflect(toward(route[i],at),true), toward(at,route[i+2])))
  const order = goal.map((_,i) => i)
  let state = (seed + index * 1013) >>> 0
  for (let i=order.length-1; i>0; i--) {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0
    const j = Math.floor(state / 4294967296 * (i+1))
    const n = order[i]
    order[i] = order[j]
    order[j] = n
  }
  const rotated = new Set(order.slice(0, layout.flips))
  return {
    source: route[0], direction: toward(route[0], route[1]), target: route[route.length-1],
    rocks: layout.rocks.map(map), goal,
    mirrors: goal.map((slash,i) => ({at:route[i+1], slash:rotated.has(i) ? !slash : slash}))
  }
}

export function trace(board: Board) {
  const path: Cell[] = [board.source]
  const touched: number[] = []
  let pos = board.source
  let direction = board.direction
  const seen = new Set<string>()
  while (true) {
    const state = pos.join(',') + ':' + direction.join(',')
    if (seen.has(state)) return {path,touched,stop:'loop' as const}
    seen.add(state)
    const [dx,dy] = direction
    const x = pos[0]+dx, y = pos[1]+dy
    if (x<0 || x>=cols || y<0 || y>=rows) {
      path.push([pos[0] + dx*.42,pos[1] + dy*.42])
      return {path,touched,stop:'edge' as const}
    }
    pos = [x,y]
    path.push(pos)
    if (equal(pos, board.target)) return {path,touched,stop:'lit' as const}
    if (equal(pos, board.source) || board.rocks.some(r => equal(pos,r))) {
      path[path.length-1] = [x - dx*.29, y - dy*.29]
      return {path,touched,stop:'rock' as const}
    }
    const idx = board.mirrors.findIndex(m => equal(m.at,pos))
    if (idx !== -1) {
      touched.push(idx)
      direction = reflect(direction, board.mirrors[idx].slash)
    }
  }
}

export function clue(board: Board) {
  const index = board.mirrors.findIndex((m,i) => m.slash !== board.goal[i])
  if (index === -1) return null
  const at = board.mirrors[index].at
  const next = board.mirrors[index+1]?.at ?? board.target
  const [x,y] = toward(at,next)
  return {index,at,next,dir: x ? x>0 ? '右' : '左' : y>0 ? '下' : '上'}
}
