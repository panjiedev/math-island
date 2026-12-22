import {bosses,type ZoneId} from './boss.ts'
import {rankOf} from './journey.ts'
import {earnPoints} from './rewards.ts'
import type {Save} from './progress.ts'

export const islands=['coral','ice','volcano'] as const
export type Zone=typeof islands[number]
export const shores:Record<ZoneId,{name:string;level:number;points:number;skill:string;relic:string;hue:string}>={
  coral:{name:'珊瑚岛',level:2,points:30,skill:'小数与计量',relic:'潮汐珍珠',hue:'#07796f'},
  ice:{name:'极光岛',level:5,points:50,skill:'图形与统计',relic:'极光冰晶',hue:'#3057a4'},
  volcano:{name:'熔岩岛',level:8,points:80,skill:'乘除与多步运算',relic:'熔岩宝石',hue:'#b44422'}
}
export type LandProgress={clears:number;done:[boolean,boolean];hits:number}
export type Ocean={here:Zone|null;areas:Record<Zone,LandProgress>}
const blank=():LandProgress=>({clears:0,done:[false,false],hits:0})
export const newOcean=():Ocean=>({here:null,areas:{coral:blank(),ice:blank(),volcano:blank()}})
export const accessible=(xp:number,id:Zone)=>islands.includes(id)&&rankOf(xp)>=shores[id].level
export const complete=(o:Ocean,id:Zone)=>o.areas[id].hits===bosses[id].hp
export const nextSeed=(o:Ocean,id:Zone)=>31407+islands.indexOf(id)*9073+o.areas[id].clears*229
export function restoreOcean(raw:Partial<Ocean>|undefined,xp:number):Ocean{
  const o=newOcean()
  if(!raw)return o
  if(raw.here&&accessible(xp,raw.here))o.here=raw.here
  for(const id of islands){
    const old=raw.areas?.[id]
    if(!old||!accessible(xp,id))continue
    const a=o.areas[id]
    if(Number.isSafeInteger(old.clears)&&old.clears>0)a.clears=old.clears
    a.done=[old.done?.[0]===true,old.done?.[1]===true]
    if(a.done.every(Boolean)&&Number.isInteger(old.hits)&&old.hits>=0&&old.hits<=bosses[id].hp)a.hits=old.hits
  }
  return o
}
export function arrive(s:Save,id:Zone){
  if(!accessible(s.xp,id))return false
  s.ocean.here=id
  return true
}
export function solveSite(s:Save,id:Zone,step:0|1){
  const a=s.ocean.areas[id]
  if(!accessible(s.xp,id)||s.ocean.here!==id||a.done[step])return false
  a.done[step]=true
  s.coins+=15;s.xp+=25
  return true
}
export function strike(s:Save,id:Zone){
  const a=s.ocean.areas[id]
  if(s.ocean.here!==id||!accessible(s.xp,id)||!a.done.every(Boolean)||complete(s.ocean,id))return null
  a.hits++
  if(!complete(s.ocean,id))return null
  const first=a.clears===0
  a.clears++
  const prize=first?{points:shores[id].points,xp:100,coins:100}:{points:10,xp:40,coins:35}
  s.xp+=prize.xp;s.coins+=prize.coins
  earnPoints(s.wallet,prize.points,shores[id].name+' · '+(first?'首次击败':'再次击败')+bosses[id].name)
  return {...prize,first}
}
export function restartIsland(s:Save,id:Zone){
  if(s.ocean.here!==id||!accessible(s.xp,id)||!complete(s.ocean,id))return false
  const a=s.ocean.areas[id]
  a.hits=0;a.done=[false,false]
  return true
}
