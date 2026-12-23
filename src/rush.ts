import {variant, type Mistake} from './progress.ts'
import type {Question} from './math.ts'

export type Wave = {source:Mistake; q:Question; seed:number}
export type Outcome = 'clean' | 'hinted' | 'miss' | 'timeout'
export type Action = 'tick' | 'pause' | 'resume' | 'hint' | {choice:string}
export type Duration = 60 | 120

// 先覆盖不同的错题。只有一两条时轮流出题，同一题型也要换数字。
export function makeRush(mistakes:readonly Mistake[], seed:number, previous:readonly Wave[] = []):Wave[] {
  if (!mistakes.length) return []
  const pool = [...mistakes]
  const waves:Wave[] = []
  const used = new Set(previous.map(w => w.q.text))
  const roll = () => seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
  for (let i=0; i<3; i++) {
    const source = pool.length ? pool.splice(Math.floor(roll()/4294967296*pool.length),1)[0] : waves[i%mistakes.length].source
    let next = variant(source,roll())
    for (let n=0; n<64; n++) {
      if (!used.has(next.q.text) && !waves.some(w => w.source===source && w.q.answer===next.q.answer)) break
      next = variant(source,roll())
    }
    waves.push({source,...next})
    used.add(next.q.text)
  }
  return waves
}

type Clock = {
  budget:number; since:number|null; level:number; choice:string|null; outcome:Outcome|null
}
export function startClock(seconds:Duration, now:number):Clock {
  return {budget:seconds*1000, since:now, level:0, choice:null, outcome:null}
}

export function remaining(clock:Clock, now:number) {
  const elapsed = clock.since===null ? 0 : Math.max(0, now-clock.since)
  return Math.max(0, clock.budget-elapsed)
}

// 每次操作先检查真实的剩余时间。渲染帧延迟时，过期的点击也不能算作答。
// 仅首次结算返回结果，让界面只触发一次音效和任务计数。
export function updateClock(clock:Clock, q:Question, action:Action, now:number):Outcome|undefined {
  if (clock.outcome) return
  if (clock.since===null) {
    if (action==='resume') clock.since = now
    return
  }
  const left = remaining(clock,now)
  if (!left) clock.outcome = 'timeout'
  else if (typeof action==='object') {
    if (!q.choices.includes(action.choice)) return
    clock.choice = action.choice
    clock.outcome = action.choice!==q.answer ? 'miss' : clock.level ? 'hinted' : 'clean'
  } else if (action!=='pause') {
    if (action==='hint') clock.level = Math.min(3,clock.level+1)
    return
  }
  clock.budget = left
  clock.since = null
  return clock.outcome ?? undefined
}

// 相同题型合并为一个复练入口，优先展示没答对或借助过提示的题型。
export function practiceList(waves:Wave[], results:Outcome[]) {
  const rows = new Map<string,{source:Mistake; skill:string; total:number; correct:number; clean:number}>()
  for (const [i,{q,source}] of waves.entries()) {
    const key = q.place+q.kind
    const row = rows.get(key) ?? {source,skill:q.skill,total:0,correct:0,clean:0}
    row.total++
    if (results[i]==='clean' || results[i]==='hinted') row.correct++
    if (results[i]==='clean') row.clean++
    rows.set(key,row)
  }
  const priority = (row:{total:number;correct:number;clean:number}) =>
    row.correct<row.total ? 0 : row.clean<row.total ? 1 : 2
  return [...rows.values()].sort((a,b) => priority(a)-priority(b))
}
