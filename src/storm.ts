import {localQuestion,randomTopic} from './questionSource.ts'
import type {Save} from './progress.ts'
import type {Wallet} from './rewards.ts'

export type Charm='lamp'|'shell'
export type Move='attack'|'guard'
export type Turn = {
  seed:number; round:number; health:number; cloud:number
  move:Move; hints:number; choice:string|null
}
export type Storm={charm:Charm|null; wins:number; turn:Turn|null}
export const pointGoal=80
export const cloudMax=8
export const playerMax=(charm:Charm|null)=>charm==='lamp'?5:4
export const prize={coins:80,xp:60}
export const freshStorm=():Storm=>({charm:null,wins:0,turn:null})

// 余额加上待发放、已兑换的消费，退回申请的积分早已计入余额。
export function lifetimePoints(wallet:Wallet){
  return wallet.orders.reduce((sum,order)=>sum+(order.status==='refunded'?0:order.cost),wallet.balance)
}
export function chapter(s:Pick<Save,'wallet'|'badges'>){
  const progress=Math.max(new Set(s.badges).size,Math.floor(lifetimePoints(s.wallet)/10))
  return progress>=8?3:progress>=5?2:progress>=2?1:0
}
export const unlocked=(s:Pick<Save,'wallet'|'badges'>)=>chapter(s)===3
export const weather=[
  {name:'聚云',damage:0,tip:'雷云鲸正在蓄力，这回合不会反击。'},
  {name:'落雷',damage:2,tip:'两道闪电要落下了，试试用盾反击。'},
  {name:'浪涌',damage:1,tip:'小浪会撞船，算算能不能一击打散乌云。'}
]
export const forecast=(turn:Turn)=>weather[turn.round%weather.length]
export const finished=(t:Turn)=>t.cloud===0||t.health===0
export const attackPower=(t:Turn,charm:Charm|null)=>t.move==='guard'?1:(charm==='shell'&&t.round===0?3:2)
export function stormQuestion(t:Turn){
  const n=(t.seed+t.round)>>>0
  return localQuestion(randomTopic(n),n)
}
const int=(n:unknown,cap:number):n is number=>Number.isSafeInteger(n)&&Number(n)>=0&&Number(n)<=cap
export function restoreStorm(raw?:Partial<Storm>):Storm{
  const storm=freshStorm()
  if(!raw)return storm
  if(int(raw.wins,Number.MAX_SAFE_INTEGER))storm.wins=raw.wins
  if(raw.charm==='lamp'||raw.charm==='shell')storm.charm=raw.charm
  const t=raw.turn
  if(storm.charm&&t&&int(t.seed,0xffffffff)&&int(t.round,100)&&int(t.health,playerMax(storm.charm))
    &&int(t.cloud,cloudMax)&&int(t.hints,3)&&(t.move==='attack'||t.move==='guard')&&
    (t.choice===null?!finished(t):stormQuestion(t).choices.includes(t.choice)))storm.turn=t
  return storm
}
export function beginStorm(s:Save,seed:number){
  const {charm,turn}=s.storm
  if(!unlocked(s)||!charm||turn||!int(seed,0xffffffff))return false
  s.storm.turn={seed,round:0,health:playerMax(charm),cloud:cloudMax,move:'attack',hints:0,choice:null}
  return true
}
export function damage(t:Turn,charm:Charm|null,answer:string){
  const correct=answer===stormQuestion(t).answer
  const dealt=correct?attackPower(t,charm):0
  const blocked=correct&&t.move==='guard'
  const incoming=forecast(t).damage
  const defeated=t.choice===null?dealt>=t.cloud:t.cloud===0
  return {correct,dealt,blocked,taken:blocked||defeated?0:incoming}
}
// 一次选择就结算整个回合。播放动画、关闭或刷新都不会重发通关奖励。
export function playTurn(s:Save,choice:string){
  const t=s.storm.turn
  if(!t||t.choice!==null||finished(t)||!stormQuestion(t).choices.includes(choice))return
  const hit=damage(t,s.storm.charm,choice)
  t.choice=choice
  t.cloud=Math.max(0,t.cloud-hit.dealt)
  t.health=Math.max(0,t.health-hit.taken)
  if(t.cloud===0){
    s.storm.wins++
    if(s.storm.wins===1){
      s.coins+=prize.coins
      s.xp+=prize.xp
    }
  }
  return hit
}
export function nextTurn(t:Turn){
  if(t.choice===null||finished(t))return false
  t.round++
  t.choice=null
  t.hints=0
  t.move='attack'
  return true
}
