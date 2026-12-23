import { courses, makeCourse, type Course, type Gate } from './cloudCourse.ts'
import type { Save } from './progress.ts'

export type Hat = Course | 'none'
export const hats: Record<Hat, string> = {
  none: '小嫩芽', breeze: '飞行风镜', berry: '草莓蝴蝶结', moon: '星月魔法帽'
}
export type Track = {theme: Course; stars: [number, number]}[]
export type Route = Course | 'custom'
type Round = {seed: number; step: number; stars: number; clean: number; helped: boolean}
export type Party = {
  hat: Hat
  wait: boolean
  track: Track | null
  best: Partial<Record<Route, number>>
  runs: Partial<Record<Route, Round>>
}
export const newParty = (): Party => ({hat: 'none', wait: false, track: null, best: {}, runs: {}})
export function sampleTrack(): Track {
  return [
    {theme:'breeze', stars:[0,1]}, {theme:'berry', stars:[1,2]},
    {theme:'moon', stars:[2,0]}, {theme:'berry', stars:[1,0]}, {theme:'breeze', stars:[0,2]}
  ]
}

const inRange = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max
export function restoreParty(raw?: Partial<Party>): Party {
  const p = newParty()
  if (!raw) return p
  p.wait = raw.wait === true
  const t = raw.track
  if (Array.isArray(t) && t.length === 5 && t.every(row => row && courses.includes(row.theme)
    && Array.isArray(row.stars) && row.stars.length === 2 && row.stars.every(n => inRange(n, 2))
    && row.stars[0] !== row.stars[1])) p.track = t
  for (const id of [...courses, 'custom'] as const) {
    if (id === 'custom' && !p.track) continue
    const best = raw.best?.[id]
    if (best !== undefined && inRange(best, 10)) p.best[id] = best
    const run = raw.runs?.[id]
    if (run && inRange(run.seed, 0xffffffff) && inRange(run.step, 4)
        && inRange(run.stars, run.step * 2) && inRange(run.clean, run.step)
        && typeof run.helped === 'boolean') p.runs[id] = run
  }
  if (raw.hat && raw.hat !== 'none' && courses.includes(raw.hat) && p.best[raw.hat] !== undefined)
    p.hat = raw.hat
  return p
}

// 编辑器只保存一条作品。布局未改动时保留原来的纪录和接力点。
export function setTrack(p: Party, track: Track) {
  if (p.track?.every((row,i) => row.theme === track[i].theme &&
    row.stars.every((n,j) => n === track[i].stars[j]))) return
  p.track = track
  delete p.runs.custom
  delete p.best.custom
}
export function startRound(p: Party, id: Route, seed: number) {
  if (id === 'custom' && !p.track) throw Error('missing track')
  const run = p.runs[id] ??= {seed, step:0, stars:0, clean:0, helped:false}
  if (id !== 'custom') return makeCourse(id, run.seed).map(g => ({...g, theme:id}))
  return p.track!.map(({theme,stars}, i) => {
    const gate = makeCourse(theme, run.seed)[i]
    // 不改动设计者布置的星路，换一下云板位置，让第一颗星也需要主动接。
    if (gate.answer === stars[0]) {
      const other = (gate.answer + 1) % 3
      const temp = gate.pads[other]
      gate.pads[other] = gate.pads[gate.answer]
      gate.pads[gate.answer] = temp
      gate.answer = other
    }
    return {...gate, stars, theme}
  })
}
export type Jump = Gate & {theme: Course}
export type Finish = {stars: number; clean: number; fresh: boolean; record: boolean; coins: number; xp: number}

// 只在落地时推进，刷新或退出不重复累计飞行中的星星。
export function landJump(s: Save, id: Route, step: number, caught: number): Finish | undefined {
  const {runs, best} = s.party
  const run = runs[id]
  if (!run || step !== run.step || !inRange(caught, 2)) return
  run.stars += caught
  if (!run.helped) run.clean++
  run.helped = false
  if (++run.step < 5) return
  const {stars, clean} = run
  delete runs[id]
  const old = best[id]
  const record = old !== undefined && stars > old
  best[id] = Math.max(stars, old ?? 0)
  const fresh = id !== 'custom' && old === undefined
  if (fresh) s.party.hat = id
  const coins = fresh ? 30 : 10, xp = fresh ? 30 : 10
  s.coins += coins
  s.xp += xp
  return {stars, clean, fresh, record, coins, xp}
}
