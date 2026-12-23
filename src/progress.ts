import {newOcean,restoreOcean,type Ocean} from './ocean.ts'
import {newParty,restoreParty,type Party} from './party.ts'
import {newDaily,restoreDaily,type Daily} from './daily.ts'
import {newTraining,restoreTraining,type Training} from './training.ts'
import {restoreImports,type ImportedMistake} from './importBook.ts'
import {freshStorm,restoreStorm,type Storm} from './storm.ts'
import {isTopic,localQuestion} from './questionSource.ts'
import {newWallet,restoreWallet,earnPoints,type Wallet} from './rewards.ts'
import {newJourney,restoreJourney,rankOf,type Journey} from './journey.ts'
import {newExpedition,restoreExpedition,type Expedition} from './treasure.ts'
import { ids, type Place, type Question } from './math.ts'

export type Attempt = {
  place:Place; kind:number; skill:string; seed:number; first:string; ok:boolean; hint:boolean; tries:number;
  answer:string; text:string; unit:string; ms:number; at:number; review:boolean
}
export type Mistake = {place:Place;kind:number;seed:number;skill:string;text:string;answer:string;unit:string;first:string;importId?:string}
export type PartialQuest={scores:boolean[];coins:number;seed:number;choices:string[];hint:boolean;hintLevel?:number}
export type Save = {
  storm:Storm
  imports:ImportedMistake[]
  training:Training
  party:Party
  daily:Daily
  ocean:Ocean;wallet:Wallet;syllabus:2; journey:Journey; adventure:Expedition; version:1; coins:number; xp:number; badges:Place[]; records:Attempt[]; mistakes:Mistake[];
  correct:number; count:number; feed:number; owned:string[]; accessory:string; sound:boolean;
  encounter:boolean; cleared:number; selfSolve:boolean; pending:Partial<Record<Place|'shortcut',PartialQuest>>
}
export const key='math-island.grade4.v1'
export function initial():Save {
  return {storm:freshStorm(),imports:[],training:newTraining(),daily:newDaily(),party:newParty(),ocean:newOcean(),wallet:newWallet(),syllabus:2,journey:newJourney(),adventure:newExpedition(),version:1,coins:0,xp:0,badges:[],records:[],mistakes:[],correct:0,count:0,feed:0,
    owned:['basic'],accessory:'basic',sound:true,encounter:true,cleared:0,selfSolve:false,pending:{}}
}
export function readSave(raw:string|null):Save {
  if (!raw) return initial()
  const data=JSON.parse(raw)
  if(data?.version!==1 || ![data.records,data.mistakes,data.badges,data.owned].every(Array.isArray)
    || !data.badges.every((id:Place)=>ids.includes(id))
    || ![...data.mistakes,...data.records].every(isTopic)
    || ![data.coins,data.xp,data.count,data.correct,data.feed,data.cleared].every(n=>Number.isSafeInteger(n)&&n>=0))
      throw Error('invalid save')
  const pending:Save['pending']={}
  for(const id of [...ids,'shortcut'] as const){
    const p=data.pending?.[id]
    if(p && Array.isArray(p.scores) && p.scores.length<3 && Array.isArray(p.choices)
      && p.choices.every((v:unknown)=>typeof v==='string') && Number.isSafeInteger(p.seed)
      && Number.isSafeInteger(p.coins)) {
      // Keep earned steps. An old wrong answer can be the new problem's correct value.
      pending[id]=data.syllabus===2?p:{...p,choices:[],hint:false}
    }
  }
  const wallet=restoreWallet(data.wallet)
  const adventure=restoreExpedition(data.adventure)
  if(data.wallet===undefined){
    const n=new Set(data.badges).size
    const points=10*n+3*Math.max(0,data.cleared-n)+10*adventure.cycle
    if(points>0)earnPoints(wallet,points,'往期通关积分补发')
  }
  return {...initial(),...data,pending,storm:restoreStorm(data.storm),imports:restoreImports(data.imports),training:restoreTraining(data.training),
    daily:restoreDaily(data.daily),syllabus:2,journey:restoreJourney(data.journey),adventure,
    ocean:restoreOcean(data.ocean,data.xp),party:restoreParty(data.party),wallet}
}
export const level=(s:Save)=>rankOf(s.xp)
export function answer(s:Save,a:Attempt) {
  s.count++; if (a.ok) s.correct++
  s.records.unshift(a); s.records.length=Math.min(500,s.records.length)
  const ix=s.mistakes.findIndex(m=>m.place===a.place&&m.kind===a.kind)
  if (!a.ok || a.hint) {
    const {place,kind,seed,skill,text,answer,unit,first}=a
    if(ix>=0) s.mistakes.splice(ix,1)
    s.mistakes.push({place,kind,seed,skill,text,answer,unit,first})
  } else if(a.review && ix>=0) s.mistakes.splice(ix,1)
  const reward = a.ok&&!a.hint ? 10 : 5
  s.coins+=reward
  s.xp+=a.ok&&!a.hint ? 15 : 8
  return reward
}
export function award(s:Save,place:Place) {
  const fresh=!s.badges.includes(place)
  if(fresh) s.badges.push(place)
  s.coins+=fresh?25:10
  s.xp+=fresh?30:10
  s.cleared++
  earnPoints(s.wallet,fresh?10:3,fresh?'主岛委托 · 首次通关':'主岛委托 · 再次通关')
  return fresh
}
export function variant(m:Mistake,seed:number):{q:Question;seed:number} {
  for(let n=0;n<50;n++) {
    const q=localQuestion(m,seed+n)
    if(q.text!==m.text && q.answer!==m.answer) return {q,seed:seed+n}
  }
  return {q:localQuestion(m,seed),seed}
}
