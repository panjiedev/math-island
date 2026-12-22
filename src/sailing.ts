// 一列为一段航程，数组下标从上至下为 0、1、2。礁石用 null 表示。
export type Leg = Array<number | null>
export type Voyage = { legs: Leg[]; target: number; routes: number[][] }

export function canSail(legs: Leg[], leg: number, from: number, to: number) {
  return legs[leg]?.[to] != null && Math.abs(from - to) <= 1
}

export function makeVoyage(seed: number, round: 0 | 1): Voyage {
  let state = (seed ^ (round ? 0x5719abcd : 0x3c1714bf)) >>> 0
  function pick(n: number) {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return Math.floor((state >>> 0) / 4294967296 * n)
  }

  const count = round === 0 ? 3 : 4
  const step = round === 0 ? 5 : 4 + pick(8)
  const legs: Leg[] = []
  for (let i = 0; i < count; i++) {
    const base = round === 0 ? 10 + 5 * pick(3) : 13 + pick(20)
    const gap = i === 0 || i === count - 1 ? step : round === 0 ? 5 : 3 + pick(11)
    const values: Leg = [base, base + gap, base + 2 * gap]
    for (let k = 2; k > 0; k--) {
      const j = pick(k + 1)
      ;[values[k], values[j]] = [values[j], values[k]]
    }
    if (i > 0 && i < count - 1) values[pick(2) * 2] = null
    legs.push(values)
  }

  // 最多 4 列，直接枚举可达路线。中排永远通畅，首尾列共用同一步长，
  // 将第一段增加一步、最后一段减少一步就能凑出相同里程，故一定存在多解。
  const groups = new Map<number, number[][]>()
  function explore(path: number[], distance: number) {
    const leg = path.length
    if (leg === count) {
      const routes = groups.get(distance) ?? []
      routes.push(path)
      groups.set(distance, routes)
      return
    }
    for (let row = 0; row < 3; row++) {
      if (canSail(legs, leg, path.at(-1) ?? 1, row)) {
        explore([...path, row], distance + legs[leg][row]!)
      }
    }
  }
  explore([], 0)
  const targets = Array.from(groups).filter(([, paths]) => paths.some(p => p[0] !== paths[0][0]))
  const [target, routes] = targets[pick(targets.length)]
  return { legs, target, routes }
}

// 优先保留已经走过的航线，若当前选择无解，给出最少的回退步数。
export function chartHint(voyage: Voyage, path: number[]) {
  let keep = path.length
  while (keep >= 0) {
    const route = voyage.routes.find(r => path.slice(0, keep).every((v, i) => r[i] === v))
    if (route) return { undo: path.length - keep, row: route.at(keep) }
    keep--
  }
  throw new Error('航线图缺少可行路线')
}
