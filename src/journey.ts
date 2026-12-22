import {eventIds, type EventId} from './encounters.ts'
import type {Save} from './progress.ts'

export type Tier = 1|2|3
export type Skin = 'wings'|'comet'|'crown'
export const skins:Record<Skin,string> = {wings:'海风之翼',comet:'流星尾迹',crown:'星光王冠'}
type Goal = 'first'|'rescue'|'help'|'treasure'|'island'
export interface Mission {
  level:number; name:string; goal:Goal; detail:string; required:number
  tier?:Tier; skin?:Skin; coins:number; xp:number
}
export const missions:Mission[]=[
  {level:1,name:'启航第一步',goal:'first',detail:'完成任意一处海岛委托',required:1,coins:30,xp:50},
  {level:2,name:'山崖接应',goal:'rescue',tier:1,skin:'wings',detail:'调节点火次数，接回小猫',required:1,coins:40,xp:60},
  {level:3,name:'海岛好帮手',goal:'help',detail:'完成两种不同的奇遇',required:2,coins:50,xp:50},
  {level:4,name:'逆风救援',goal:'rescue',tier:2,skin:'comet',detail:'算上气流影响，飞到崖边',required:1,coins:60,xp:60},
  {level:5,name:'宝藏猎人',goal:'treasure',detail:'集齐三把钥匙，开启宝箱',required:1,coins:70,xp:50},
  {level:6,name:'精准悬停',goal:'rescue',tier:3,skin:'crown',detail:'配合点火和放气完成救援',required:1,coins:80,xp:60},
  {level:7,name:'灯塔守护者',goal:'island',detail:'集齐八个地点的星徽',required:8,coins:200,xp:100}
]
type Happening={id:EventId;seed:number}
export type Journey={
  claimed:number[]; enabled:boolean; active:Happening|null; bag:EventId[]; last:EventId|null
  seen:EventId[]; helped:number
}
export const newJourney=():Journey=>({claimed:[],enabled:true,active:null,bag:[],last:null,seen:[],helped:0})
const unique=<T>(values:unknown,valid:readonly T[]):T[]=>
  Array.isArray(values)?[...new Set<T>(values.filter(v=>valid.includes(v)))]:[]
export function restoreJourney(raw?:Partial<Journey>):Journey{
  const j=newJourney()
  if(!raw)return j
  j.claimed=unique(raw.claimed,missions.map(m=>m.level))
  j.enabled=raw.enabled!==false
  j.seen=unique(raw.seen,eventIds)
  j.helped=typeof raw.helped==='number'&&Number.isSafeInteger(raw.helped)&&raw.helped>=0?raw.helped:j.seen.length
  if(raw.last&&eventIds.includes(raw.last))j.last=raw.last
  const a=raw.active
  if(a&&eventIds.includes(a.id)&&Number.isSafeInteger(a.seed)&&a.seed>=0)j.active={id:a.id,seed:a.seed}
  j.bag=unique(raw.bag,eventIds).filter(id=>id!==j.active?.id)
  return j
}
export const rankOf=(xp:number)=>1+Math.floor(xp/100)
export function progressOf(s:Save,m:Mission){
  switch(m.goal){
    case 'rescue':return Number(s.journey.claimed.includes(m.level))
    case 'first':case 'island':return Math.min(m.required,new Set(s.badges).size)
    case 'treasure':return Math.min(m.required,s.adventure.cycle)
    case 'help':return Math.min(m.required,s.journey.seen.length)
  }
}
export function statusOf(s:Save,m:Mission):'ready'|'open'|'locked'|'done'{
  if(rankOf(s.xp)<m.level)return 'locked'
  if(s.journey.claimed.includes(m.level))return 'done'
  return progressOf(s,m)>=m.required?'ready':'open'
}
function grant(s:Save,m:Mission){
  s.journey.claimed.push(m.level)
  s.coins+=m.coins
  s.xp+=m.xp
  if(m.skin){
    if(!s.owned.includes(m.skin))s.owned.push(m.skin)
    s.accessory=m.skin
  }
  return true
}
export function collectReward(s:Save,lvl:number){
  const m=missions.find(item=>item.level===lvl)
  return !!m&&statusOf(s,m)==='ready'&&grant(s,m)
}
export function finishRescue(s:Save,tier:Tier){
  const m=missions.find(item=>item.tier===tier)
  return !!m&&m.goal==='rescue'&&statusOf(s,m)==='open'&&grant(s,m)
}

// 每轮随机抽取三种事件各一次，新一轮的首个事件也避免与上次重复。
export function drawEvent(j:Journey,random=Math.random){
  if(!j.enabled||j.active)return false
  if(!j.bag.length)j.bag=[...eventIds]
  const pool=j.bag.length>1?j.bag.filter(id=>id!==j.last):j.bag
  const id=pool[Math.floor(random()*pool.length)]
  j.bag.splice(j.bag.indexOf(id),1)
  j.last=id
  j.active={id,seed:Math.floor(random()*2_000_000_000)}
  return true
}
export const eventLoot={coins:25,xp:30}
export function finishEvent(s:Save){
  const j=s.journey
  if(!j.active||!j.enabled)return false
  if(!j.seen.includes(j.active.id))j.seen.push(j.active.id)
  j.helped++
  j.active=null
  s.coins+=eventLoot.coins
  s.xp+=eventLoot.xp
  return true
}
