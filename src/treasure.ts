import type {Point} from './places'
export const relics = ['gem','ship','mirror'] as const
export type Relic = typeof relics[number]
export type WalkTarget = Relic | number
export type Expedition = { cycle:number; keys:Relic[]; hunting:boolean; picked:number[]; sailed:0|1; lit:0|1|2 }
export const newExpedition=():Expedition=>({cycle:0,keys:[],hunting:false,picked:[],sailed:0,lit:0})
export const relicData:Record<Relic,{name:string;key:string;tip:string;intro:string;pos:Point;gate:Point}>={
  gem:{name:'寻星行动',key:'星石',tip:'青色星石 · 广场西侧',intro:'在小岛上挑出 3 块星石，让能量刚好凑到目标。',pos:[596,404],gate:[597,433]},
  ship:{name:'潮汐航线',key:'海潮',tip:'漂流瓶 · 码头右侧',intro:'驾驶帆船绕开礁石，收集指定里程的浮标。',pos:[1030,565],gate:[1050,555]},
  mirror:{name:'镜光迷阵',key:'阳光',tip:'金色镜子 · 风车前方',intro:'转动镜子，让阳光拐直角，点亮三颗星石。',pos:[1050,335],gate:[1066,320]}
}
// Keep collection points on walkable lanes. Each label floats above its point.
export const pickups:Point[]=[[554,312],[1070,319],[521,443],[1145,440],[623,548],[1060,564]]
export const targetFor=(n:number)=>[1000,1200,1500,2000][n%4]
export function combinations(nums:number[],target:number){
  const result:number[][]=[]
  for(let a=0;a<4;a++) for(let b=a+1;b<5;b++)for(let c=b+1;c<6;c++){
    if(nums[a]+nums[b]+nums[c]===target)result.push([a,b,c])
  }
  return result
}
export function stones(cycle:number){
  const target=targetFor(cycle)
  let n=(Math.imul(cycle,1103515245)+1037)>>>0
  const roll=(k:number)=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return Math.floor(n/4294967296*k)}
  for(let i=0;i<100;i++){
    const a=Math.floor(target/4)+roll(115),b=Math.floor(target/4)+roll(152)
    const nums=[a,b,target-a-b,...Array.from({length:3},()=>Math.floor(target*.18)+roll(Math.floor(target*.32)))]
    if(new Set(nums).size!==6 || combinations(nums,target).length!==1) continue
    for(let j=5;j>0;j--){const k=roll(j+1);[nums[j],nums[k]]=[nums[k],nums[j]]}
    return nums
  }
  return [target/4+1,target/4+2,target/2-3,target/4+5,target/4+9,target/4+17]
}
export function restoreExpedition(raw?:Partial<Expedition>):Expedition{
  const e=newExpedition()
  if(typeof raw?.cycle!=='number'||!Number.isSafeInteger(raw.cycle)||raw.cycle<0)return e
  e.cycle=raw.cycle
  e.keys=relics.filter(id=>Array.isArray(raw.keys)&&raw.keys.includes(id))
  e.sailed=raw.sailed===1?1:0
  e.lit=raw.lit===1||raw.lit===2?raw.lit:0
  e.hunting=raw.hunting===true&&!e.keys.includes('gem')
  if(Array.isArray(raw.picked)&&!e.keys.includes('gem'))e.picked=Array.from(new Set(raw.picked.filter(i=>Number.isInteger(i)&&i>=0&&i<6))).slice(0,3)
  return e
}
interface Bank { adventure:Expedition; coins:number; xp:number; owned:string[]; accessory:string }
export function unlock(s:Bank,id:Relic){
  const e=s.adventure
  if(e.keys.includes(id))return false
  if(id==='gem'){
    const nums=stones(e.cycle)
    if(e.picked.length!==3||new Set(e.picked).size!==3||e.picked.reduce((m,i)=>m+nums[i],0)!==targetFor(e.cycle))return false
    e.hunting=false;e.picked=[]
  }
  e.keys.push(id);s.coins+=20;s.xp+=25
  return true
}
export function claim(s:Bank){
  const e=s.adventure
  if(!relics.every(k=>e.keys.includes(k)))return false
  if(!s.owned.includes('rainbow')){s.owned.push('rainbow');s.accessory='rainbow'}
  s.coins+=80;s.xp+=50
  s.adventure={...newExpedition(),cycle:e.cycle+1}
  return true
}
