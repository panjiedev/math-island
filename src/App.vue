<script setup lang="ts">
import {computed, reactive, ref, watch, onMounted, onBeforeUnmount, nextTick} from 'vue'
import {type Question, type Place, makeQuestion, feedback, sprint, shortcutStart} from './math'
import {drawQuestion,localQuestion,type Topic} from './questionSource'
import {type ImportedMistake} from './importBook'
import {sameTopic,refreshTraining,progressOf,trainingGoal,train} from './training'
import {chapter,unlocked} from './storm'
import ReviewBook from './ReviewBook.vue'
import TrainingList from './TrainingList.vue'
import ImportBook from './ImportBook.vue'
import StormQuest from './StormQuest.vue'
import StormWhale from './StormWhale.vue'
import {locations,order} from './places'
import {initial, level, key, readSave, answer, award, variant, type Mistake, type Save} from './progress'
import MapView from './MapView.vue'
import MathArt from './MathArt.vue'
import Icon from './Icon.vue'
import {play} from './sound'
import RelicIcon from './RelicIcon.vue'
import HuntBar from './HuntBar.vue'
import MirrorPuzzle from './MirrorPuzzle.vue'
import SailingPuzzle from './SailingPuzzle.vue'
import {relics,relicData,unlock,claim,type Relic,type WalkTarget} from './treasure'
import './adventure.css'
import QuestArt from './QuestArt.vue'
import JourneyBook from './JourneyBook.vue'
import BalloonPuzzle from './BalloonPuzzle.vue'
import EncounterPuzzle from './EncounterPuzzle.vue'
import {eventInfo,type EventId} from './encounters'
import {missions,skins,statusOf,collectReward,drawEvent,eventLoot,finishEvent,finishRescue,type Mission,type Skin} from './journey'
import './journey.css'
import World from './World.vue'
import SailIcon from './SailIcon.vue'
import RewardArt from './RewardArt.vue'
import {earnPoints} from './rewards'
import {islands,shores} from './ocean'
import './ocean.css'
import CloudParty from './CloudParty.vue'
import PartyBadge from './PartyBadge.vue'
import Sprout from './Sprout.vue'
import {courses, courseNames} from './cloudCourse'
import {hats, type Hat} from './party'
import './party.css'
import StepGuide from './StepGuide.vue'
import ReviewRush from './ReviewRush.vue'
import {recordDaily,refreshDay,unclaimed,claimDaily,type DailyTask} from './daily'
import DailyBoard from './DailyBoard.vue'
import DayIcon from './DayIcon.vue'

type Panel='map'|'quiz'|'quests'|'help'|'reviews'|'log'|'pet'|'result'|'atlas'|'mirror'|'ship'|'found'|'chest'|'book'|'balloon'|'event'|'prize'|'party'|'rush'|'daily'|'storm'|'import'|'preparing'
type Mode='quest'|'review'|'sprint'|'training'
const warning=ref('')
let lastSave:string|null=null
function load(){
  try {lastSave=localStorage.getItem(key);return readSave(lastSave)}
  catch {warning.value='原进度暂时无法读取，本次会话不覆盖旧存档。';return initial()}
}
const s:Save=reactive(load())
function persist(){
  if(warning.value)return
  try{
    if(lastSave!==localStorage.getItem(key)){
      warning.value='另一个页面已更新进度，请刷新此页后继续。'
      return
    }
    const serialized=JSON.stringify(s)
    if(serialized===lastSave)return
    localStorage.setItem(key,serialized);lastSave=serialized
  }
  catch{warning.value='浏览器不允许保存，进度只保留到本页关闭。'}
}
watch(s,persist,{deep:true,flush:'post'})
function syncWarning(e:StorageEvent){
  if((e.key===key||e.key===null)&&lastSave!==e.newValue)warning.value='另一个页面已更新进度，请刷新此页后继续。'
}
onMounted(()=>window.addEventListener('storage',syncWarning))
onBeforeUnmount(()=>window.removeEventListener('storage',syncWarning))
const world=ref<'chart'|'shop'|'map'|null>(s.ocean.here?'map':null)
function voyage(to:'chart'|'shop'){
  if(panel.value!=='map')open('map')
  map.value?.home();world.value=to;tone('move')
}
function returnToTown(){
  world.value=null;upgrade.value=''
  map.value?.home()
}
const map=ref<InstanceType<typeof MapView>>(),modal=ref<HTMLDialogElement>()
const panel=ref<Panel>('map'),ready=ref(false),active=ref<Place>('shop'),moving=ref<Place|null>(null)
const notice=ref(''),mode=ref<Mode>('quest')
const exp=computed(()=>s.adventure)
const found=ref<Relic>('gem')
const voyageSeed=computed(()=>exp.value.cycle*173+53)
const hasKeys=computed(()=>exp.value.keys.length===3)
const nextRelic=computed(()=>relics.find(id=>!exp.value.keys.includes(id)))
function activityLabel(id:Relic){
  const e=exp.value
  if(e.keys.includes(id))return '已拿到钥匙'
  if(id==='ship'&&e.sailed)return '继续第 2 航次'
  if(id==='mirror'&&e.lit)return '继续第 '+(e.lit+1)+' 阵'
  if(id==='gem'&&e.picked.length)return '已选 '+e.picked.length+' 块星石'
  return relicData[id].tip
}
function winKey(id:Relic){
  if(!unlock(s,id))return
  found.value=id;persist();tone('win');open('found')
}
function openChest(){
  if(!claim(s))return
  earnPoints(s.wallet,10,'海岛寻宝 · 第 '+s.adventure.cycle+' 次开箱')
  persist();tone('win');open('chest')
}
function visit(t:WalkTarget){
  const run=exp.value
  if(panel.value!=='map')return
  if(typeof t==='number'){
    if(!run.hunting)return
    const idx=run.picked.indexOf(t)
    if(idx>=0){run.picked.splice(idx,1);tone('move');return}
    if(run.picked.length===3)run.picked.pop()
    run.picked.push(t);tone('get')
    if(run.picked.length===3){winKey('gem');if(run.hunting)tone('error')}
    return
  }
  if(run.hunting||run.keys.includes(t))return
  if(t==='gem'){run.hunting=true;tone('get');notice.value='';return}
  tone('get');open(t)
}
function headTo(id:Relic){
  if(!ready.value)return
  open('map')
  tone('move');map.value?.find(id)
}
function stopHunt(){
  exp.value.hunting=false;map.value?.home()
}
function board(){map.value?.home();open('atlas')}
function party(){map.value?.home();tone('move');open('party')}
function story(){map.value?.home();tone('move');open('storm')}
const stormReady=computed(()=>unlocked(s))
const stormTitle=computed(()=>s.storm.turn?'继续对战':s.storm.wins?'守护鲸':stormReady.value?'主岛首领':'鲸歌奇遇')
const bookSize=computed(()=>s.mistakes.length+s.imports.length)
const added=ref(0)
function addImports(items:ImportedMistake[]){
  s.imports.unshift(...items)
  persist();tone('get')
  open('reviews')
  added.value=items.length
}
function removeImport(id:string){
  s.imports=s.imports.filter(m=>m.id!==id)
  added.value=0
  persist()
}
const headwear:Hat[]=['none',...courses]
const quest=computed(()=>locations[active.value])
const done=computed(()=>s.badges.length)
const petLv=computed(()=>1+Math.floor(s.feed/2))
const closest=computed(()=>order.find(k=>!s.badges.includes(k)))
const badges=['启航新手','海风旅人','星光船长','岛屿守护者','远洋探险家']
const rank=computed(()=>badges[Math.min(4,Math.floor((level(s)-1)/2))])
type Gear={id:string;name:string;price:number;color?:string;art?:Skin}
const specials=computed(()=>(Object.keys(skins) as Skin[]).filter(id=>s.owned.includes(id)).map(id=>({id,name:skins[id],art:id,price:0})))
const gear=computed<Gear[]>(()=>[...specials.value,{id:'basic',name:'原野',price:0,color:'#b3d57b'},{id:'water',name:'海浪',price:50,color:'#26cbe3'},{id:'violet',name:'星云',price:100,color:'#bb84fc'},{id:'sun',name:'日光',price:150,color:'#ffbf17'},...(s.owned.includes('rainbow')?[{id:'rainbow',name:'彩虹',price:0,color:'#bd73ee'}]:[])])
const tone=(type:Parameters<typeof play>[0])=>play(type,s.sound)
let noticeTimer:number
function toast(msg:string,delay=3000){
  clearTimeout(noticeTimer);notice.value=msg;noticeTimer=window.setTimeout(()=>notice.value='',delay)
}
const currentMission=ref<Mission>(missions[1])
const flightSeed=ref(0)
type Payout={name:string;icon:Skin|EventId|'scroll'|'balloon';coins:number;xp:number;note:string}
const payout=ref<Payout>()
const upgrade=ref('')
const available=computed(()=>missions.filter(m=>statusOf(s,m)==='ready').length)
const dailyReady=computed(()=>unclaimed(s.daily).length)
function showDaily(){
  refreshDay(s)
  map.value?.home()
  upgrade.value=''
  open('daily')
}
function takeDaily(tier:number){
  if(!claimDaily(s,tier))return
  persist()
  tone('win')
}
function doDaily(task:DailyTask|'review'){
  if(task==='sky')party()
  else if(task==='review')open('reviews')
  else if(task==='focus')enter('power',true)
  else open('quests')
}
const event=computed(()=>s.journey.active)
watch(()=>level(s),lv=>{
  const fresh=missions.find(m=>m.level===lv)
  const arrival=islands.find(k=>shores[k].level===lv)
  const rewards=[fresh?.name,arrival&&shores[arrival].name].filter(Boolean)
  upgrade.value='升到 Lv.'+lv+' 啦！'+(rewards.length?'解锁'+rewards.join('和'):'')
})
function showBook(){
  map.value?.home()
  upgrade.value=''
  open('book')
}
function showPrize(p:Payout){
  payout.value=p
  persist();tone('win');open('prize')
}
function chooseMission(m:Mission){
  const status=statusOf(s,m)
  if(status==='locked')return
  if(status==='ready'){
    if(collectReward(s,m.level))showPrize({...m,icon:'scroll',note:'任务完成，奖励已到账。'})
    return
  }
  if(m.tier){
    currentMission.value=m;flightSeed.value=randomSeed()
    open('balloon')
  }else if(m.goal==='treasure')board()
  else if(m.goal==='help'){
    if(!s.journey.enabled){open('help');return}
    drawEvent(s.journey)
    joinEvent()
  }else open('quests')
}
function land(){
  const m=currentMission.value
  if(panel.value!=='balloon'||!m.tier||!m.skin)return
  const fresh=finishRescue(s,m.tier)
  showPrize(fresh?{...m,icon:m.skin,note:'成功接回小猫！已为你装备「'+skins[m.skin]+'」。'}:
    {name:m.name,coins:0,xp:0,icon:'balloon',note:'小猫安全回家了！这一关的首通奖励已经领过啦。'})
}
// 只在玩家看得到的地图上计时。事件会留在原地，直至完成或主动跳过。
let remaining=5+Math.floor(Math.random()*5)
function tickEvent(){
  refreshDay(s)
  refreshTraining(s,s.daily.day)
  if(document.hidden||world.value||!ready.value||panel.value!=='map'||moving.value||s.adventure.hunting||
     !s.journey.enabled||s.journey.active||notice.value)return
  if(--remaining<=0)drawEvent(s.journey)
}
// 连续做委托的玩家很少在广场停留，完成一次活动也有机会把奇遇提前。
watch(()=>[s.cleared,s.adventure.cycle,s.adventure.keys.length,s.journey.claimed.length],()=>{
  if(!s.journey.active&&s.journey.enabled&&Math.random()<.65)remaining=Math.min(remaining,3)
})
let timer:number
onMounted(()=>{timer=window.setInterval(tickEvent,1000)})
onBeforeUnmount(()=>window.clearInterval(timer))
function joinEvent(){
  if(!s.journey.enabled||!event.value)return
  map.value?.home();tone('get');open('event')
}
function leaveEvent(){
  remaining=25+Math.floor(Math.random()*21)
  s.journey.active=null
}
function helped(){
  const a=event.value
  if(panel.value!=='event'||!a||!finishEvent(s))return
  leaveEvent()
  showPrize({...eventLoot,name:eventInfo[a.id].name,icon:a.id,
    note:'岛民们谢谢你！已经帮忙 '+s.journey.helped+' 次，遇见 '+s.journey.seen.length+' 种奇遇。'})
}
function open(page:Panel){
  if(page==='reviews')added.value=0
  if(page==='reviews'||page==='daily')refreshTraining(s)
  panel.value=page;notice.value=''
  nextTick(()=>{
    const el=modal.value
    if(page==='map'){el?.close();return}
    if(!el?.open) el?.showModal()
    if(el){el.scrollTop=0;el.focus({preventScroll:true})}
  })
}
function close(){
  if(panel.value==='preparing'||(panel.value==='quiz'&&mode.value==='training')){endPractice();return}
  if(panel.value==='rush'||panel.value==='import'){open('reviews');return}
  if(panel.value==='balloon'){showBook();return}
  if(['prize','result','found','chest'].includes(panel.value))upgrade.value=''
  if(['mirror','ship','chest','found'].includes(panel.value))map.value?.home()
  if(panel.value==='quiz'||panel.value==='result'){
    if(mode.value==='review'&&panel.value==='quiz'){open('reviews');return}
    if(mode.value==='quest')map.value?.home()
  }
  open('map')
}
function go(id:Place){open('map'); map.value?.travel(id)}
function travel(id:Place|null){moving.value=id;if(id){notice.value='';tone('move')}}
function toggleSound(){s.sound=!s.sound;tone('move')}
function feed(){
  if(s.coins<15||s.feed>=8)return
  s.coins-=15;s.feed++;tone('get')
}
function wear(item:typeof gear.value[number]){
  if(!s.owned.includes(item.id)){
    if(s.coins<item.price)return
    s.coins-=item.price;s.owned.push(item.id)
  }
  s.accessory=item.id;tone('get')
}
const prompt=ref<Question>(makeQuestion('shop',0,1))
const guide=ref<InstanceType<typeof StepGuide>>()
const choices=ref<string[]>([]),hintLevel=ref(0),step=ref(0),reward=ref(0)
const hint=computed(()=>hintLevel.value>0)
const shortMode=ref(false)
const questKey=computed(()=>shortMode.value?'shortcut':active.value)
const picked=computed(()=>choices.value.at(-1)??null)
const correct=computed(()=>picked.value===prompt.value.answer)
const seed=ref(0)
let startTime=0
const randomSeed=()=>Math.floor(Math.random()*2_000_000_000)
const scores=ref<boolean[]>([]),total=ref(0),justWon=ref(false)
const pending=s.pending
const manual=ref(''),boxes=ref(0),answerField=ref<HTMLInputElement>()
const useManual=computed(()=>s.selfSolve&&mode.value!=='sprint')
const atShip=computed(()=>prompt.value.place==='dock'&&useManual.value)
const preview=computed(()=>{
  if(atShip.value&&!correct.value&&String(boxes.value)!==picked.value)return String(boxes.value)
  return picked.value
})
const isMoney=computed(()=>prompt.value.unit==='元')
const valid=computed(()=>isMoney.value?/^\d{1,4}(\.\d{1,2})?$/.test(manual.value):/^\d{1,6}$/.test(manual.value))
function submitManual(){
  if(correct.value)return
  if(atShip.value){ select(String(boxes.value)); return }
  if(!valid.value)return
  select(isMoney.value?Number(manual.value).toFixed(2):String(Number(manual.value)))
  if(!correct.value)answerField.value?.select()
}
function switchManual(){
  s.selfSolve=!s.selfSolve; manual.value='';boxes.value=0
  if(!s.selfSolve&&!correct.value){hintLevel.value=Math.max(1,hintLevel.value);remember()}
}
function remember(){
  if(mode.value!=='quest')return
  pending[questKey.value]={scores:[...scores.value],coins:total.value,seed:seed.value,choices:[...choices.value],hint:hint.value,hintLevel:hintLevel.value}
}
function ask(q:Question,n:number){
  seed.value=n;prompt.value=q;choices.value=[];hintLevel.value=0;reward.value=0
  manual.value='';boxes.value=0
  startTime=performance.now();open('quiz')
}
function enter(id:Place,shortcut=id==='power'&&(!pending.power||!!pending.shortcut)){
  mode.value='quest';active.value=id
  shortMode.value=id==='power'&&shortcut
  const p=pending[questKey.value]
  total.value=p?.coins??0;scores.value=p?.scores.slice()??[];step.value=scores.value.length
  const n=p?.seed??randomSeed()
  ask(localQuestion({place:id,kind:step.value+(shortMode.value?shortcutStart:0)},n),n)
  if(p){
    choices.value=p.choices.slice()
    if(p.hint)hintLevel.value=p.hintLevel===2||p.hintLevel===3?p.hintLevel:1
  }
  remember()
}
function retry(m:Mistake){
  if(m.importId){practice(m);return}
  active.value=m.place;mode.value='review'
  const v=variant(m,randomSeed())
  ask(v.q,v.seed)
}
let practiceOrigin:'daily'|'reviews'='reviews'
let preparing:AbortController|undefined
const prepareError=ref('')
const trainingScore=computed(()=>progressOf(s,prompt.value))
const gotStar=computed(()=>correct.value&&choices.value.length===1&&!hint.value)
function endPractice(){
  preparing?.abort()
  open(practiceOrigin)
}
async function practice(topic:Topic){
  if(panel.value!=='quiz')practiceOrigin=panel.value==='daily'?'daily':'reviews'
  preparing?.abort()
  const controller=preparing=new AbortController()
  const avoid=[...s.imports,...s.mistakes].filter(m=>sameTopic(topic,m)).map(m=>m.text)
  prepareError.value=''
  open('preparing')
  try{
    const n=randomSeed()
    const {q,seed:actualSeed}=await drawQuestion({topic,seed:n,avoid:[...avoid,...s.training.recent],signal:controller.signal})
    if(controller.signal.aborted)return
    mode.value='training';active.value=q.place
    ask(q,actualSeed)
  }catch{
    if(!controller.signal.aborted)prepareError.value='暂时没能换出新题，回去换一组试试吧。'
  }
}
function attack(){
  const n=randomSeed()
  mode.value='sprint';tone('danger');ask(sprint(n),n)
}
function showHint(){hintLevel.value=Math.min(3,hintLevel.value+1);remember();tone('hint')}
function select(value:string){
  if(correct.value||panel.value!=='quiz')return
  if(choices.value.includes(value)&&!useManual.value)return
  const q=prompt.value
  choices.value.push(value)
  if(q.answer!==value){tone('error');remember();return}
  const first=choices.value[0]!,ok=first===value
  if(mode.value==='training'){
    reward.value=train(s,q,ok&&!hint.value)?10:0
    s.training.recent.push(q.text)
    s.training.recent=s.training.recent.slice(-10)
    tone(reward.value?'win':'correct')
  }else if(mode.value==='sprint'){
    reward.value=ok?12:5;s.coins+=reward.value;s.xp+=8
  }else{
    reward.value=answer(s,{place:q.place,kind:q.kind,skill:q.skill,seed:seed.value,first,ok,hint:hint.value,
      tries:choices.value.length,answer:value,text:q.text,unit:q.unit,ms:Math.round(performance.now()-startTime),at:Date.now(),review:mode.value==='review'})
    recordDaily(s,mode.value==='review'?'review':shortMode.value?'shortcut':'quest',ok&&!hint.value)
  }
  if(mode.value==='quest'){
    scores.value.push(ok&&!hint.value)
    total.value+=reward.value
    if(step.value===2){
      justWon.value=award(s,active.value);total.value+=justWon.value?25:10
      delete pending[questKey.value]
      tone('win')
    } else {
      pending[questKey.value]={scores:[...scores.value],coins:total.value,seed:randomSeed(),choices:[],hint:false}
      tone('correct')
    }
  }else tone('correct')
  persist()
}
function advance(){
  if(!correct.value)return
  if(mode.value==='training'){
    if(trainingScore.value<trainingGoal)practice(prompt.value)
    else endPractice()
    return
  }
  if(mode.value==='review'){open('reviews');return}
  if(mode.value==='sprint'){close();toast('护盾已开启，影怪逃走啦！');return}
  if(step.value<2)enter(active.value,shortMode.value)
  else {open('result');tone('win')}
}
const title=computed(()=>({
  storm:'主岛传说 · 雷云鲸',import:'导入错题',preparing:'错题专练',
  party:'云朵派对',rush:'错题冲浪赛',daily:'每日任务',
  book:'成长任务',event:event.value?'奇遇 · '+eventInfo[event.value.id].name:'海岛奇遇',
  balloon:'热气球救援 · '+currentMission.value.name,prize:'冒险成功！',
  atlas:'海岛寻宝',mirror:'镜光迷阵',ship:'潮汐航线',found:'找到钥匙啦！',chest:'宝箱开启！',
  help:'冒险指南',log:'学习报告',reviews:'错题本',pet:'我的伙伴',quests:'海岛委托',
  quiz:mode.value==='training'?'错题专练':mode.value==='sprint'?'影怪出没':mode.value==='review'?'换数复练':quest.value.name,
  map:'数学冒险岛',result:done.value===8&&justWon.value?'灯塔点亮啦！':quest.value.name+' · 委托完成'
}[panel.value]))
const report=computed(()=>order.map(id=>{
  const rows=s.records.filter(r=>r.place===id),count=rows.length
  const right=rows.filter(r=>r.ok).length
  return {id,count,rate:count?Math.round(right/count*100):null,help:rows.filter(r=>r.hint).length}
}))
function keys(e:KeyboardEvent){
  if(e.repeat||panel.value!=='quiz')return
  if(useManual.value&&!correct.value)return
  if(/^[1-4]$/.test(e.key)){e.preventDefault();select(prompt.value.choices[Number(e.key)-1])}
  if(e.key==='Enter'&&correct.value){e.preventDefault();advance()}
}
onMounted(()=>window.addEventListener('keydown',keys))
onBeforeUnmount(()=>{window.removeEventListener('keydown',keys);clearTimeout(noticeTimer)})
</script>
<template>
<main>
 <div :inert="!!world" :style="{visibility:s.ocean.here?'hidden':'visible'}">
 <MapView ref="map" @join="joinEvent" :save="s" :paused="panel!=='map'||!!world" @visit="visit" @move="travel" @ready="ready=true" @enter="enter" @caught="attack" @danger="tone('danger');toast('影怪来了！快跑，或用口算开启护盾！',4500)"/>
 <div class="shade-screen"></div>
 <HuntBar v-if="exp.hunting" :exp="exp" @exit="stopHunt" @find="i=>map?.find(i)" @locate="i=>map?.locate(i)" @undo="visit"/>
 <template v-else>
 <div class="top-left">
  <button class="identity" aria-label="我的探险家和伙伴" @click="open('pet')">
   <div class="portrait"><img src="/art/hero.svg" alt=""></div>
   <div class="who"><strong>数学冒险岛</strong>
    <span><b>Lv.{{level(s)}}</b><i class="bar"><i :style="{width:(s.xp%100)+'%'}"></i></i></span>
   </div>
  </button>
 </div>
 <button data-journey class="journey-link" @click="showBook">
   <QuestArt type="scroll"/>成长任务<b v-if="available||upgrade">{{available||'!'}}</b>
 </button>
 <button data-daily class="journey-link daily-link" @click="showDaily">
   <DayIcon class="quest-art"/>每日任务<b v-if="dailyReady">{{dailyReady}}</b>
 </button>
 <button data-storm class="journey-link storm-link" :class="{awaken:stormReady}" @click="story" :aria-label="stormTitle+' · 主岛 BOSS 雷云鲸'">
   <StormWhale :happy="!!s.storm.wins" :sleeping="!stormReady"/>{{stormTitle}}<b v-if="stormReady&&!s.storm.wins">!</b>
 </button>
 <nav class="top-right">
   <button class="purse" aria-label="金币与装扮" @click="open('pet')"><Icon name="coin"/>{{s.coins}}<i>+</i></button>
   <button class="round" :aria-label="s.sound?'关闭音效':'打开音效'" @click="toggleSound"><Icon :name="s.sound?'on':'off'"/></button>
   <button class="round" aria-label="冒险指南" @click="open('help')"><Icon name="help"/></button>
 </nav>
 <div v-if="notice||moving||!ready" role="status" class="notice">{{!ready?'正在登岛…':notice||(moving&&'前往'+locations[moving].name+'…')}}</div>
 <button class="missions" data-quests @click="open('quests')">
   <Icon name="map"/><span><b>海岛委托</b><em><Icon name="star"/>{{done}} / 8</em></span><Icon name="arrow"/>
 </button>
 <button class="chest-cta" v-if="ready&&!moving&&!notice" data-atlas @click="board">
   <RelicIcon type="chest" :unlocked="hasKeys"/><span>{{hasKeys?'打开宝箱':'海岛寻宝'}}</span>
   <b>{{exp.keys.length}} / 3</b><Icon name="arrow"/>
 </button>
 <button class="ocean-link" data-ocean @click="voyage('chart')"><SailIcon/>群岛远航</button>
 <button class="party-link" data-party @click="party"><PartyBadge/>云朵派对</button>
 <nav class="tools">
  <button data-shop-open @click="voyage('shop')"><span><RewardArt type="gift"/></span>兑换<i v-if="s.wallet.balance">{{s.wallet.balance}}</i></button>
  <button data-reviews @click="open('reviews')"><span><Icon name="book"/><i v-if="bookSize">{{bookSize}}</i></span>错题本</button>
  <button data-buddy @click="open('pet')"><span><Sprout :hat="s.party.hat" aria-hidden="true"/></span>伙伴</button>
  <button @click="open('log')"><span><Icon name="log"/></span>报告</button>
 </nav>
 </template>
 </div>
 <World v-if="world" :start="world" :save="s" :warning="warning" @home="returnToTown" @ping="tone('move')" @win="tone('win')"/>
 <div v-if="warning" class="warn">{{warning}}</div>
 <dialog ref="modal" aria-labelledby="panel-title" @cancel.prevent="close" tabindex="-1" :class="{testing:panel==='quiz',celebrate:panel==='result',sky:panel==='party',surf:panel==='rush',day:panel==='daily',storm:panel==='storm'}">
  <template v-if="panel!=='map'">
   <div :class="panel==='party'?'sky-close':'panel-title'">
    <h2 id="panel-title">{{title}}</h2>
    <button class="x" data-close @click="close" aria-label="关闭"><Icon name="close"/></button>
   </div>
   <CloudParty v-if="panel==='party'" :save="s" @leave="close" @tone="tone" @wardrobe="open('pet')" @jump="recordDaily(s,'sky',$event)"/>
   <ReviewRush v-else-if="panel==='rush'" :save="s" @back="open('reviews')" @tone="tone" @practice="retry" @solved="recordDaily(s,'rush',$event)"/>
   <StormQuest v-else-if="panel==='storm'" :save="s" @leave="close" @tone="tone" @quest="open('quests')"/>
   <DailyBoard v-else-if="panel==='daily'" :daily="s.daily" :mistakes="bookSize" :upgrade="upgrade" @go="doDaily" @claim="takeDaily">
     <TrainingList :save="s" @practice="practice"/>
   </DailyBoard>
   <ImportBook v-else-if="panel==='import'" :existing="s.imports" @add="addImports" @back="open('reviews')"/>
   <section v-else-if="panel==='preparing'" role="status"><p>{{prepareError||'芽芽正在准备同类新题…'}}</p>
     <button class="soft full" @click="endPractice">返回</button>
   </section>
   <JourneyBook v-else-if="panel==='book'" :save="s" :rank="rank" @choose="chooseMission" @event="joinEvent" @chart="voyage('chart')"/>
   <section v-else-if="panel==='balloon'&&currentMission.tier" class="mini">
    <BalloonPuzzle :tier="currentMission.tier" :seed="flightSeed" @ping="tone('move')" @solved="land"/>
   </section>
   <section v-else-if="panel==='event'&&event" class="mini">
    <EncounterPuzzle :id="event.id" :seed="event.seed" @ping="tone('move')" @solved="helped"/>
    <div class="event-footer"><span>奖励 <Icon name="coin"/>{{eventLoot.coins}}　+{{eventLoot.xp}} 经验</span>
      <button data-skip @click="leaveEvent();close()">跳过这次</button></div>
   </section>
   <section v-else-if="panel==='prize'&&payout" class="victory treasure-win">
     <div class="trophy"><QuestArt :type="payout.icon"/></div>
     <h3>{{payout.name}} · 完成</h3>
     <p class="payout" v-if="payout.coins" data-payout><Icon name="coin"/> +{{payout.coins}} 金币　+{{payout.xp}} 经验</p>
     <p>{{payout.note}}</p>
     <p class="upgrade" v-if="upgrade">{{upgrade}}</p>
     <div class="actions">
       <button class="soft" data-prize-close @click="close">回到岛上</button>
       <button class="primary" data-book @click="showBook">{{available?'还有奖励可领':'成长任务'}}<Icon name="arrow"/></button>
     </div>
   </section>
   <section v-else-if="panel==='atlas'" class="atlas">
     <div class="expedition-intro"><RelicIcon type="chest" :unlocked="hasKeys"/>
      <div><h3>第 {{exp.cycle+1}} 次寻宝 · {{exp.keys.length}} / 3 把钥匙</h3>
      <p>{{hasKeys?'三把钥匙都到手了，快打开宝箱！':'在地图上找发光的信物，也可以从这里出发。集齐钥匙，开宝箱得 80 金币'+(exp.cycle?'！':'和彩虹光环！')}}</p></div>
     </div>
     <button v-for="id in relics" :key="id" class="relic-link" :data-find="id" :disabled="exp.keys.includes(id)" @click="headTo(id)">
       <RelicIcon :type="exp.keys.includes(id)?'key':id"/>
       <span><b>{{relicData[id].name}}</b> <small>{{activityLabel(id)}}</small>
       <em>{{relicData[id].intro}}</em></span><Icon :name="exp.keys.includes(id)?'check':'arrow'"/>
     </button>
     <button v-if="hasKeys" class="primary full" data-claim @click="openChest">打开宝箱</button>
   </section>
   <section v-else-if="panel==='mirror'" class="puzzle"><MirrorPuzzle :seed="voyageSeed" :completed="exp.lit" @checkpoint="n=>exp.lit=n" @ping="tone('move')" @solved="winKey('mirror')"/></section>
   <section v-else-if="panel==='ship'" class="puzzle"><SailingPuzzle :seed="voyageSeed" :sailed="exp.sailed" @checkpoint="exp.sailed=1" @ping="tone('move')" @solved="winKey('ship')"/></section>
   <section v-else-if="panel==='found'||panel==='chest'" class="victory treasure-win">
      <div class="trophy"><RelicIcon :type="panel==='found'?'key':'chest'" unlocked/></div>
      <h3 v-if="panel==='found'">{{relicData[found].key}}钥匙 · {{exp.keys.length}} / 3</h3>
      <h3 v-else>第 {{exp.cycle}} 次寻宝完成！</h3>
      <p v-if="panel==='found'">获得 20 金币和 25 经验。{{hasKeys?'快去开宝箱吧！':'下一站还有新线索。'}}</p>
      <p v-else>获得 10 积分、80 金币和 50 经验。{{exp.cycle===1?'已为你戴上彩虹光环，跑起来看看吧！':'下一轮会有不同的星石、航线和镜阵。'}}</p>
      <button v-if="upgrade||available" class="mission-invite" data-book @click="showBook"><QuestArt type="scroll"/>{{upgrade||'成长任务可以领奖啦'}}<Icon name="arrow"/></button>
      <div class="actions">
       <button class="soft" @click="close">回到岛上</button>
       <button v-if="panel==='chest'" class="primary" @click="board">新一轮寻宝</button>
       <button v-else-if="hasKeys" class="primary" data-claim @click="openChest">打开宝箱</button>
       <button v-else-if="nextRelic" class="primary" data-forward @click="headTo(nextRelic)">去{{relicData[nextRelic].name}}</button>
      </div>
   </section>
   <section v-else-if="panel==='quiz'" class="quiz" :data-question="seed" :data-kind="prompt.kind" :data-location="prompt.place">
    <div v-if="mode==='quest'&&active==='power'&&!correct" class="tower-switch" aria-label="选择灯塔题组">
      <button data-tower="shortcut" :aria-pressed="shortMode" @click="!shortMode&&enter('power',true)">简便运算</button>
      <button data-tower="power" :aria-pressed="!shortMode" @click="shortMode&&enter('power',false)">电站应用题</button>
    </div>
    <div class="task-head"><b>{{prompt.skill}}</b><span v-if="mode==='quest'">{{step+1}} / 3</span><span v-if="mode==='training'" data-tally>★ {{trainingScore}} / {{trainingGoal}}</span><span v-if="mode==='sprint'">口算挑战</span><button v-else-if="!correct" class="change" @click="switchManual">{{useManual?'看选项':prompt.place==='dock'?'动手装箱':'自己填答'}} ⇄</button></div>
    <div class="diagram"><MathArt :can-pack="atShip&&!correct" @pack="n=>{if(atShip&&!correct) boxes=n}" :q="prompt" :choice="preview" :hint-level="guide?.current??hintLevel" :preview="atShip&&!picked||atShip&&preview!==picked" /></div>
    <div class="question"><h3>{{prompt.text}}</h3></div>
    <form v-if="useManual" class="manual" @submit.prevent="submitManual">
      <div v-if="atShip" class="stepper">
        <button type="button" aria-label="减少" @click="boxes--" :disabled="correct||boxes===0">−</button>
        <strong>{{boxes}} {{prompt.unit}}</strong>
        <button type="button" aria-label="增加" @click="boxes++" :disabled="correct||boxes>=10">+</button>
      </div>
      <label v-else><input ref="answerField" aria-label="填写答案" placeholder="填写答案" autocomplete="off" :inputmode="isMoney?'decimal':'numeric'" maxlength="7" v-model.trim="manual" :readonly="correct"><b>{{prompt.unit}}</b></label>
      <button type="submit" class="primary" :disabled="correct||(!atShip&&!valid)">{{correct?'已完成':atShip?'发船':'确定'}}</button>
    </form>
    <div v-else class="options">
     <button v-for="(item,i) in prompt.choices" :key="seed+'-'+i" :data-choice="item" @click="select(item)"
      :disabled="correct||choices.includes(item)" :class="{right:correct&&item===prompt.answer,wrong:choices.includes(item)&&item!==prompt.answer}">
      <small>{{choices.includes(item)?(item===prompt.answer?'✓':'×'):['A','B','C','D'][i]}}</small><b>{{item}}</b><span>{{prompt.unit}}</span>
     </button>
    </div>
    <div aria-live="polite" class="respond" :class="{ok:correct,miss:picked&&!correct,guided:hint&&!correct}">
      <template v-if="correct">
       <div><b v-if="mode==='training'">{{gotStar?'独立答对！':'算出来啦！再独立试一次吧。'}}{{reward?'今日专练 +10 金币':''}}</b><b v-else>答对啦！ +{{reward}} 金币</b>　{{prompt.explanation}}
       <strong v-if="mode==='review'">{{hint||choices.length>1?' 已保留，稍后再试。':' 已从错题本移出！'}}</strong></div>
       <button class="primary" data-next @click="advance">{{mode==='training'&&trainingScore<trainingGoal?'再试一题':mode!=='quest'?'完成':step<2?'下一题':'领取星徽'}} <Icon name="arrow"/></button>
      </template>
      <template v-else>
       <div v-if="picked&&(!hint||feedback(prompt,picked)!==prompt.hint)" class="retry-message"><b>再试试</b>　{{feedback(prompt,picked)}}</div>
       <div v-else-if="!hint" class="quiet">{{mode==='sprint'?'不要急，算对就能赶走影怪。':atShip?'点船上的数字选数量，也可以按加减键。':mode==='training'?'独立首答正确点亮一颗星，换题也能继续集星。':mode==='review'?'换了新数字，再独立试一次吧。':quest.intro}}</div>
       <StepGuide ref="guide" :q="prompt" :level="hintLevel" @next="showHint"/>
      </template>
    </div>
   </section>
   <section v-else-if="panel==='quests'">
     <p class="summary">四年级 · 每处完成 3 道题，集齐 8 枚星徽点亮灯塔。</p>
     <div class="grid">
      <button class="spot" :class="{collected:s.badges.includes(id)}" v-for="id in order" :key="id" :data-go="id" @click="go(id)" :disabled="!ready">
       <i :style="{backgroundPosition:(locations[id].label[0]/1672*100)+'% '+((locations[id].label[1]-110)/941*100)+'%'}"></i>
       <span>{{locations[id].name}}<small>{{locations[id].subject}}</small><small v-if="id==='power'&&pending.shortcut">巧算 · {{pending.shortcut.scores.length}} / 3</small><small v-if="pending[id]">{{id==='power'?'应用题':'继续'}} · {{pending[id]!.scores.length}} / 3</small></span>
       <Icon :name="s.badges.includes(id)?'star':'arrow'"/>
      </button>
     </div>
     <button v-if="closest" class="primary full" :disabled="!ready" @click="go(closest)">出发去{{locations[closest].name}} <Icon name="arrow"/></button>
     <p v-else class="summary">灯塔已点亮，重访建筑就能挑战新数字！</p>
   </section>
   <section v-else-if="panel==='result'" class="victory">
     <div class="rays"><img src="/art/hero.svg" alt=""><Icon name="star"/><img src="/art/pet.svg" alt=""></div>
     <h3>{{done===8&&justWon?'八枚星徽集齐，你是岛屿守护者！':justWon?'获得一枚海岛星徽！':'再次完成挑战！'}}</h3>
     <p>独立首答正确 {{scores.filter(Boolean).length}} / 3　 ·　共获得 {{total}} 金币</p>
     <button class="credit-link" data-points @click="voyage('shop')"><RewardArt type="medal"/>+{{justWon?10:3}} 通关积分 · 去兑换 ›</button>
     <div class="constellation"><Icon v-for="i in 8" :key="i" name="star" :class="{empty:i>done}"/></div>
     <button v-if="!s.storm.wins" class="mission-invite story-invite" data-story-invite @click="story">
       <StormWhale/>{{stormReady?'听到鲸歌了！挑战主岛 BOSS':['海螺里有一阵歌声，去听听','是谁寄来的小纸船？','雷声里藏着什么秘密？'][chapter(s)]}}<Icon name="arrow"/>
     </button>
     <p v-if="s.mistakes.length" class="quiet">有 {{s.mistakes.length}} 个知识点可以在错题本中换数复练。</p>
     <button v-if="dailyReady" class="mission-invite" data-day-prize @click="showDaily"><DayIcon class="quest-art"/>每日任务 · 可开 {{dailyReady}} 个宝箱<Icon name="arrow"/></button>
     <button v-if="available||upgrade" class="mission-invite" data-book @click="showBook">
       <QuestArt type="scroll"/>{{upgrade||'完成成长任务，去领奖'}}<Icon name="arrow"/>
     </button>
     <button class="treasure-invite" data-break @click="board"><RelicIcon type="chest"/>{{hasKeys?'钥匙齐了，去开宝箱':'换个玩法，去岛上寻宝'}} <Icon name="arrow"/></button>
     <div class="actions"><button class="soft" data-return @click="close">返回海岛</button>
     <button v-if="closest" class="primary" @click="go(closest)">去{{locations[closest].name}}<Icon name="arrow"/></button>
     <button v-else class="primary" @click="map?.home();open('log')">查看报告</button></div>
   </section>
   <ReviewBook v-else-if="panel==='reviews'" :save="s" :added="added" @import="open('import')" @remove="removeImport"
     @practice="practice" @retry="retry" @rush="open('rush')" @quests="open('quests')"/>
   <section v-else-if="panel==='log'">
     <div class="metrics"><span><strong>{{s.count}}</strong>完成题目</span><span><strong>{{s.count?Math.round(s.correct/s.count*100)+'%':'—'}}</strong>首答正确率</span><span><strong>{{done}} / 8</strong>海岛星徽</span></div>
     <div class="stats"><small>知识点</small><small>完成</small><small>首答正确</small><small>看提示</small></div>
     <div v-for="r in report" :key="r.id" class="stats"><b>{{locations[r.id].subject}}</b><span>{{r.count}}</span><span>{{r.rate===null?'—':r.rate+'%'}}</span><span>{{r.help}}</span></div>
     <p class="subtle">上方为累计数据，分项统计最近 500 题，含复练，不含影怪口算。学习记录仅保存在当前浏览器。</p>
     <button v-if="s.mistakes.length" class="primary full" @click="open('reviews')">复练 {{s.mistakes.length}} 个知识点</button>
   </section>
   <section v-else-if="panel==='pet'">
    <div class="petbox"><Sprout :hat="s.party.hat" :style="{transform:'scale('+(1+s.feed*.03)+')'}"/><div><b>芽芽 · Lv.{{petLv}}</b>
     <p>{{s.feed===8?'芽芽已经长大啦！':'每喂两次，芽芽长大一级。'}}</p><button class="soft" @click="feed" :disabled="s.coins<15||s.feed>=8">{{s.feed===8?'已满级':'喂食 · 15 金币'}}</button></div></div>
    <div class="split"><h3>芽芽头饰</h3><button class="hat-link" @click="party">去云朵派对赢头饰<Icon name="arrow"/></button></div>
    <div class="hats">
      <button v-for="hat in headwear" :key="hat" :data-hat="hat" :aria-pressed="s.party.hat===hat"
        :disabled="hat!=='none'&&s.party.best[hat]===undefined" :class="{wearing:s.party.hat===hat}"
        @click="s.party.hat=hat;tone('get')">
        <Sprout :hat="hat" aria-hidden="true"/><b>{{hats[hat]}}</b>
        <small>{{s.party.hat===hat?'佩戴中':hat==='none'?'摘下':s.party.best[hat]!==undefined?'戴上':courseNames[hat]}}</small>
      </button>
    </div>
    <div class="split"><h3>探险装扮</h3><strong><Icon name="coin"/> {{s.coins}}</strong></div>
    <div class="grid gear">
     <button v-for="item in gear" :key="item.id" :disabled="s.accessory===item.id||(!s.owned.includes(item.id)&&s.coins<item.price)" @click="wear(item)" :class="{wearing:s.accessory===item.id}">
       <QuestArt v-if="item.art" :type="item.art"/><i v-else :style="{borderColor:item.color}"></i><b>{{item.name}}</b><small>{{s.accessory===item.id?'使用中':s.owned.includes(item.id)?'使用':item.price+' 金币'}}</small>
     </button>
    </div>
    <p class="subtle">{{rank}} · Lv.{{level(s)}}　还差 {{100-s.xp%100}} 经验升级。答题和完成委托能赚取金币与经验。</p>
   </section>
   <section v-else-if="panel==='help'" class="guide">
    <div class="split"><img src="/art/hero.svg" alt=""><div><h3>欢迎来到数学冒险岛</h3><p>小探险家，和芽芽一起收集 8 枚星徽，为海船点亮灯塔吧！</p></div></div>
    <p><b>探索</b>　点击建筑或左下角的海岛委托，角色会沿路前往。竖屏左右滑动查看小岛。键盘可用方向键或 WASD 移动，按住 Shift 加速。</p>
    <p><b>主岛传说</b>　点小鲸鱼选一件出海道具。集齐 8 枚星徽或累计获得 80 积分，跟着鲸歌敲响航标。看清雷云鲸的下一招，再选择进攻或护盾。关闭后可以接着打。</p>
    <p><b>导入错题</b>　在错题本手填或批量导入原题，确认知识点。每日专练会生成同类新题，任选一组独立首答正确两次，另得 10 金币。导入原题只存在当前浏览器。</p>
    <p><b>云朵派对</b>　点数字云起跳，飞起来后点星星或左右滑动接星。键盘可按 1、2、3 选道。开启「星星等我」就能慢慢接。每条主题赛道跳完 5 次，首次通关就送芽芽一件头饰。还可以造一条赛道给家人玩！</p>
    <p><b>远航</b>　2 级解锁珊瑚岛，5 级解锁极光岛，8 级解锁熔岩岛。按左右方向键或点击地标探索，完成两处任务后按上键或点 BOSS 发起挑战。</p>
    <p><b>积分</b>　完成主岛委托、寻宝开箱、打败远航岛屿的 BOSS 都能赚积分。「兑换」中的实物由家长准备并线下发放，请在同一设备和浏览器中申请及确认。</p>
    <p><b>成长</b>　每 100 经验升一级。点「成长任务」看目标、领奖。升到 2、4、6 级可以参加热气球救援，赢得新装扮。</p>
    <p><b>每日任务</b>　每天完成 1、2、3 项任务，各能开一个宝箱。四项任选三项就能拿齐奖励。当天记得点宝箱领取，第二天零点重置。</p>
    <p><b>简便运算塔</b>　去岛北的灯塔练加法凑整、连减、乘法拆整。切换到「电站应用题」练原来的三道题。两组题分别存进度，共用一枚星徽。</p>
    <p><b>分步提示</b>　先看芽芽的问题，再点「下一步」学方法，最后跟着算到中间一步。点亮的步骤可以回看。</p>
    <p><b>错题冲浪赛</b>　在错题本里选每题 60 秒或 120 秒，挑战三道换数题。赛后再做换数复练，独立首答正确就能从错题本移出。</p>
    <p><b>寻宝</b>　点地图上发光的星石、漂流瓶或镜子，走近就能开始。找到三把钥匙，打开海岛宝箱。航线和镜阵每过一关都会保存。寻宝不影响练习正确率。</p>
    <p><b>答题</b>　每处 3 道题，可选择答案或切换到自己填答。选择模式支持数字键 1–4，按回车继续。独立首答正确得 10 金币，看提示、从填答改看选项或重试后答对得 5 金币并加入错题本。</p>
    <p><b>进度</b>　完成一处后获得星徽，每道题的记录和未完成的委托保存在当前浏览器，刷新后点击相应建筑可以继续。</p>
    <label class="switch"><QuestArt type="whale"/>开启随机奇遇<input data-events-toggle type="checkbox" v-model="s.journey.enabled"></label>
    <p class="subtle">岛上不时会出现鲸鱼、果篮或云朵。点击「奇遇」帮忙，随时可以跳过，不扣金币，也不计入学习报告。</p>
    <label class="switch"><img src="/art/shade.svg" alt="">开启影怪追逐<input type="checkbox" v-model="s.encounter"></label>
    <p class="subtle">获得首枚星徽后，影怪会偶尔来捣蛋。避开它或答对口算就能脱身，不扣金币。</p>
    <button class="primary full" @click="close">知道啦</button>
   </section>
  </template>
 </dialog>
</main>
</template>
<style>
dialog.storm{width:min(710px,100% - 20px);border-color:#253863}
dialog.storm .panel-title{background:linear-gradient(130deg,#253466,#544798);box-shadow:inset 0 2px #9384d4}
.journey-link.storm-link{left:auto;right:var(--right);top:calc(var(--top) + 153px);background:linear-gradient(#ecf8ff,#b6c9ff);color:#292556;box-shadow:0 4px #2d305e,inset 0 0 0 2px #f5fffe}
.storm-link.awaken{background:linear-gradient(#655bb4,#392f85);color:white}
.storm-link .storm-whale{position:absolute;width:68px;left:-23px;bottom:-5px;filter:drop-shadow(0 2px #12144533)}
.story-invite .storm-whale{width:53px}
@media(max-width:990px),(max-height:580px){
  .journey-link.storm-link{top:calc(var(--top) + 134px)}
  .storm-link .storm-whale{width:56px;left:-20px}
}
@media(max-width:825px) and (min-height:541px){
  .journey-link.storm-link{left:50%;right:auto;transform:translateX(-50%);top:calc(var(--top) + 133px)}
}
@media(max-width:620px) and (orientation:portrait){
  .journey-link.storm-link{top:calc(var(--top) + 125px)}
  .storm-link .storm-whale{width:46px;left:-15px;bottom:-2px}
}
@media(max-width:375px){
  .journey-link.storm-link{top:calc(var(--top) + 107px);height:31px}
  .storm-link .storm-whale{width:39px;left:-12px}
}
@media(max-width:825px) and (max-height:765px) and (orientation:portrait){
  .journey-link.storm-link{top:32dvh;left:50%;right:auto;transform:translateX(-50%)}
}
@media(max-height:540px) and (orientation:landscape){
  dialog.storm{width:min(870px,98%);max-width:none}
  .journey-link.storm-link{top:calc(var(--top) + 99px)}
  .storm-link .storm-whale{width:44px;left:-15px}
}
dialog.surf{width:min(680px,100% - 20px)}
.journey-link.daily-link{top:calc(var(--top) + 153px);background:linear-gradient(#fff8da,#ffcc85);color:#613811}
@media(max-width:990px),(max-height:580px){
  .journey-link.daily-link{top:calc(var(--top) + 134px)}
}
@media(max-width:620px) and (orientation:portrait){
  .journey-link.daily-link{top:calc(var(--top) + 125px)}
}
@media(max-width:375px){
  .journey-link.daily-link{top:calc(var(--top) + 107px)}
}
@media(max-height:540px) and (orientation:landscape){
  .journey-link.daily-link{top:calc(var(--top) + 99px)}
}
.rush-entry{display:flex;width:100%;align-items:center;gap:12px;text-align:left;border-radius:16px;border:2px solid #175070;background:linear-gradient(110deg,#b3faff,#ecffef);box-shadow:0 3px #175070;color:#134863;font-size:19px;padding:8px 10px;margin-bottom:18px}
.rush-entry .sprout{width:55px;rotate:-9deg}
.rush-entry small{display:block;font-size:14px;margin-top:4px;font-weight:600}
.rush-entry .icon{margin-left:auto}
.tower-switch{grid-column:1/-1;display:flex;gap:5px;background:#e4efe7;padding:4px;border-radius:15px}
.tower-switch button{width:50%;color:#235369;border-radius:12px;font-size:15px;min-height:36px}
.tower-switch button[aria-pressed=true]{background:#0b847a;box-shadow:0 2px #075a56;color:white}
.quiz .respond.guided{display:block;padding:0;background:none}
.guided .retry-message{background:#ffebd6;padding:7px 11px;margin-bottom:7px;border-radius:12px}
@media(max-height:520px) and (orientation:landscape){
  dialog.day{width:min(825px,96%)}
  .quiz .tower-switch{grid-row:4}
  .tower-switch button{min-height:28px;font-size:13px}
}
@media(max-height:685px) and (orientation:portrait){
  dialog.testing .quiz{padding:9px 10px 13px;gap:7px}
  .quiz .diagram{height:clamp(78px,14dvh,102px)}
  .quiz .options button{min-height:45px}
  .quiz .question h3{font-size:16px}
  .quiz .tower-switch button{min-height:28px;font-size:13px}
  .quiz .respond{min-height:48px}
}
</style>
