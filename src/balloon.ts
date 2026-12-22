export type FlightTier = 1 | 2 | 3
export type Controls = { up: number; down: number }
export type Flight = {
  tier: FlightTier
  start: number
  target: number
  lift: number
  wind: number
  vent: number
  solution: Controls
}

export const limits = { up: 9, down: 4 }
export const stations = ['山崖接应', '逆风救援', '精准悬停']

// 每对系数互质，前者大于最多放气次数。两种不同的放气次数
// 不可能相差前者的整数倍，故第 3 站在操作范围内只有一组解。
const valves = [[5,2],[5,3],[5,4],[7,3],[7,4],[7,5],[8,3],[8,5],[9,4],[9,5]]

export function makeFlight(tier: FlightTier, seed: number): Flight {
  let state = (seed ^ Math.imul(tier, 0x9e3779b9)) >>> 0
  function roll(min: number, max: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return min + Math.floor(state / 4294967296 * (max - min + 1))
  }
  const start = roll(155, 285)
  const up = roll(tier === 1 ? 4 : 5, limits.up)
  const down = tier === 3 ? roll(1, limits.down) : 0
  const wind = tier === 2 ? roll(23, 76) : 0
  const [a, b] = valves[roll(0, valves.length - 1)]
  const factor = roll(4, 6)
  const lift = tier === 3 ? a * factor : tier === 2 ? roll(27, 46) : roll(13, 29)
  const vent = tier === 3 ? b * factor : 0
  const target = start + lift * up - wind - vent * down
  return { tier, start, target, lift, wind, vent, solution: { up, down } }
}

export function altitude(f: Flight, controls: Controls) {
  return f.start + f.lift * controls.up - f.wind - f.vent * controls.down
}

export function flightHint(f: Flight, controls: Controls) {
  const diff = f.target - f.start
  if (altitude(f, controls) === f.target) return '高度刚好，点击试飞去接小猫！'
  if (f.vent && controls.down !== f.solution.down) {
    return '试试放气 ' + f.solution.down + ' 次。点火要多升 ' + f.solution.down * f.vent + ' 米。'
  }
  const loss = f.wind + f.vent * controls.down
  const total = diff + loss
  return (loss ? '要升 ' + diff + '＋' + loss + ' 米。' : '相差 ' + diff + ' 米。') +
    '算算 ' + total + ' ÷ ' + f.lift + ' 是几次。'
}
