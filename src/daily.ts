import type {Save} from './progress.ts'

export const dailyTasks = [
  {id:'island', name:'海岛热身', goal:3, detail:'完成 3 道委托或换数复练题'},
  {id:'focus', name:'巧算与纠错', goal:2, detail:'做对 2 道简便运算、复练或冲浪题'},
  {id:'sky', name:'飞上云端', goal:3, detail:'在云朵派对完成 3 跳'},
  {id:'solo', name:'独立小能手', goal:5, detail:'不看提示，独立首答正确 5 道题'}
] as const
export type DailyTask = typeof dailyTasks[number]['id']
export const tiers = [
  {required:1, coins:15, xp:10},
  {required:2, coins:30, xp:20},
  {required:3, coins:50, xp:30}
]
export type Daily = {
  day:string
  counts:Record<DailyTask,number>
  claimed:number[]
}
export type Activity = 'quest'|'shortcut'|'review'|'rush'|'sky'

export function localDay(now=new Date()) {
  const two=(n:number)=>String(n).padStart(2,'0')
  return now.getFullYear()+'-'+two(now.getMonth()+1)+'-'+two(now.getDate())
}
export function newDaily(day=localDay()):Daily {
  return {day,counts:{island:0,focus:0,sky:0,solo:0},claimed:[]}
}
export const completed=(d:Daily)=>dailyTasks.filter(t=>d.counts[t.id]>=t.goal).length
export const unclaimed=(d:Daily)=>tiers.filter(t=>t.required<=completed(d)&&!d.claimed.includes(t.required))

export function restoreDaily(raw?:Partial<Daily>, day=localDay()) {
  const d=newDaily(day)
  if(raw?.day!==day)return d
  for(const {id,goal} of dailyTasks) {
    const n=raw.counts?.[id]
    if(n!==undefined && Number.isSafeInteger(n) && n>0)d.counts[id]=Math.min(goal,n)
  }
  if(Array.isArray(raw.claimed))d.claimed=[...new Set(raw.claimed.filter(n=>tiers.some(t=>t.required===n)))]
  return d
}

// 页面可能跨午夜一直开着。领奖和作答时都重新确认本机日期。
export function refreshDay(s:Save, day=localDay()) {
  if(day!==s.daily.day)s.daily=newDaily(day)
}
export function recordDaily(s:Save, activity:Activity, independent:boolean, day=localDay()) {
  refreshDay(s,day)
  const credits:Record<DailyTask,boolean>={
    island:activity==='quest'||activity==='shortcut'||activity==='review',
    focus:activity==='shortcut'||activity==='review'||activity==='rush',
    sky:activity==='sky',
    solo:independent
  }
  const {counts}=s.daily
  for (const {id,goal} of dailyTasks)if(credits[id]&&counts[id]<goal)counts[id]++
}
export function claimDaily(s:Save, required:number, day=localDay()) {
  refreshDay(s,day)
  const prize=unclaimed(s.daily).find(t=>t.required===required)
  if(!prize)return false
  s.daily.claimed.push(required)
  s.coins+=prize.coins
  s.xp+=prize.xp
  return true
}
