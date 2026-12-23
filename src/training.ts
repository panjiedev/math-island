import {localDay,recordDaily} from './daily.ts'
import {topics,type Topic} from './questionSource.ts'
import type {Save, Mistake} from './progress.ts'

export const trainingGoal=2
export const topicKey=(t:Topic)=>t.place+'-'+t.kind
export const sameTopic=(a:Topic,b:Topic)=>a.place===b.place&&a.kind===b.kind
export type Training={day:string; scores:Record<string,number>; recent:string[]; rewarded:boolean}
export const newTraining=(day=localDay()):Training=>({day,scores:{},recent:[],rewarded:false})
export function restoreTraining(raw?:Partial<Training>,day=localDay()){
  const plan=newTraining(day)
  if(!raw||raw.day!==day)return plan
  for(const t of topics){
    const key=topicKey(t)
    const n=raw.scores?.[key]
    if(n&&Number.isSafeInteger(n)&&n>0)plan.scores[key]=Math.min(trainingGoal,n)
  }
  plan.rewarded=raw.rewarded===true
  if(Array.isArray(raw.recent))plan.recent=raw.recent.filter(x=>typeof x==='string'&&x.length<300).slice(-10)
  return plan
}
export function refreshTraining(s:Save,day=localDay()){
  if(s.training.day!==day)s.training=newTraining(day)
}
export function sources(s:Save){
  // 多道同类原题在错题本中分别保留，在冲浪和每日任务中按知识点合并。
  const byType=new Map<string,Mistake>()
  for(const item of s.imports)byType.set(topicKey(item),{...item,seed:0,unit:'',importId:item.id})
  for(const item of s.mistakes)byType.set(topicKey(item),item)
  return [...byType.values()]
}
export function targets(s:Save){
  const grouped=new Map<string,{place:Topic['place'];kind:number;skill:string;count:number;key:string}>()
  for(const t of [...s.imports,...s.mistakes]){
    const key=topicKey(t)
    const known=grouped.get(key)
    if(known)known.count++
    else grouped.set(key,{place:t.place,kind:t.kind,skill:t.skill,count:1,key})
  }
  const all=[...grouped.values()].sort((a,b)=>b.count-a.count)
  // 错题类型多时，每天优先练最常错的一个，剩下两个位置按日轮换。
  if(all.length>3){
    const first=all.shift()!
    const offset=Math.floor(Date.parse(s.training.day+'T00:00:00Z')/86400000)%all.length
    return [first,all[offset],all[(offset+1)%all.length]]
  }
  return all
}
export const progressOf=(s:Save,t:Topic)=>s.training.scores[topicKey(t)]??0
export function train(s:Save,t:Topic,independent:boolean,day=localDay()){
  refreshTraining(s,day)
  recordDaily(s,'review',independent,day)
  if(!independent)return false
  const key=topicKey(t)
  s.training.scores[key]=Math.min(trainingGoal,progressOf(s,t)+1)
  if(!s.training.rewarded&&progressOf(s,t)===trainingGoal&&targets(s).some(g=>g.key===key)){
    s.training.rewarded=true
    s.coins+=10
    return true
  }
  return false
}
