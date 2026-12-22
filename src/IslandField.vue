<script setup lang="ts">
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue'
import {complete,shores,type Zone} from './ocean'
import type {Save} from './progress'
import {sites} from './islandPuzzles'
import {bosses} from './boss'
import BossArt from './BossArt.vue'
import RewardArt from './RewardArt.vue'
import QuestArt from './QuestArt.vue'
import SailIcon from './SailIcon.vue'
import Icon from './Icon.vue'
const props=defineProps<{id:Zone;save:Save;paused:boolean}>()
const emit=defineEmits<{chart:[];home:[];shop:[];enter:[n:0|1|2];restart:[];ping:[]}>()
const island=computed(()=>shores[props.id])
const area=computed(()=>props.save.ocean.areas[props.id])
const finished=computed(()=>complete(props.save.ocean,props.id))
const boss=computed(()=>bosses[props.id])
const unlocked=computed(()=>area.value.done.every(Boolean))
const art=computed(()=>props.save.accessory)
type Pt=[number,number]
type Destination=0|1|2
const index=[0,1] as const
// All measurements are in percent of the painted map, so the route and its marker stay together.
const anchors:Record<Zone,Pt[]>={
  coral:[[20,51],[82,52],[50,27],[50,55]],
  ice:[[22,51],[78,52],[50,28],[50,55]],
  volcano:[[21,51],[78,52],[50,28],[50,55]]
}
const points=computed(()=>anchors[props.id])
const pos=ref<Pt>([...points.value[3]])
const facing=ref(1),walking=ref(false),width=ref(innerWidth),height=ref(innerHeight)
const surface=ref<HTMLElement>()
const canvasWidth=computed(()=>Math.max(width.value,Math.round(height.value*1.48)))
const canvasHeight=computed(()=>Math.max(height.value,Math.min(Math.round(width.value*.505),Math.round(height.value*1.13))))
const camera=ref(50)
const offset=computed(()=>Math.max(width.value-canvasWidth.value,Math.min(0,width.value/2-canvasWidth.value*camera.value/100)))
const css=(p:Pt)=>({left:p[0]+'%',top:p[1]+'%'})
const label=(n:Destination)=>n===2?boss.value.name:sites[props.id][n].name
const target=ref<Destination|null>(null)
const instruction=ref('')
let frame=0,clear=0
let observer:ResizeObserver
function stop(){
  cancelAnimationFrame(frame)
  walking.value=false;target.value=null
}
function note(t:string){
  instruction.value=t
  window.clearTimeout(clear)
  clear=window.setTimeout(()=>instruction.value='',2900)
}
function route(n:Destination){
  const [x,y]=points.value[n]
  if(n===2)return [x,y+11] as Pt
  return [x+(n===0?10:-10),y+2] as Pt
}
function visit(n:Destination){
  if(props.paused)return
  if(n!==2&&area.value.done[n]){note(label(n)+'已完成');return}
  if(n===2&&!unlocked.value){note('先完成两处探索，才能挑战'+label(n));return}
  if(n===2&&finished.value){emit('restart');return}
  stop();instruction.value='';emit('ping')
  const path:Pt[]=[]
  const center=points.value[3]
  const [x,y]=pos.value
  if(Math.abs(x-center[0])>4||Math.abs(y-center[1])>4)path.push(center)
  path.push(route(n))
  walking.value=true;target.value=n
  let last=performance.now()
  const animate=(now:number)=>{
    if(props.paused){stop();return}
    const dt=Math.min(50,now-last);last=now
    const [dx,dy]=[path[0][0]-pos.value[0],path[0][1]-pos.value[1]]
    const distance=Math.hypot(dx,dy*.62)
    if(Math.abs(dx)>.5)facing.value=dx<0?-1:1
    const speed=Math.min(1,dt*.044/(distance||1))
    pos.value=[pos.value[0]+dx*speed,pos.value[1]+dy*speed]
    camera.value=pos.value[0]
    if(distance<.05||speed===1)path.shift()
    if(path.length)frame=requestAnimationFrame(animate)
    else {stop();emit('enter',n)}
  }
  frame=requestAnimationFrame(animate)
}
function reset(){stop();camera.value=50;pos.value=[...points.value[3]];instruction.value=''}
watch(()=>props.paused,p=>{if(p)stop()})
defineExpose({visit,reset})
let startX=0,origin=0,drag=-1
function press(e:PointerEvent){
  if(walking.value||props.paused||e.button!==0)return
  drag=e.pointerId;startX=e.clientX;origin=camera.value
  surface.value?.setPointerCapture(drag)
}
function slide(e:PointerEvent){
  if(drag!==e.pointerId)return
  const side=50*width.value/canvasWidth.value
  camera.value=Math.max(side,Math.min(100-side,origin+(startX-e.clientX)*100/canvasWidth.value))
}
function release(e:PointerEvent){
  if(drag!==e.pointerId)return
  drag=-1
  if(Math.abs(e.clientX-startX)>10)return
  const x=(e.clientX-offset.value)*100/canvasWidth.value
  const y=(e.clientY+(canvasHeight.value-height.value)/2)*100/canvasHeight.value
  if(x<37&&y>23&&y<70)visit(0)
  else if(x>63&&y>23&&y<70)visit(1)
  else if(x>=37&&x<=63&&y<41)visit(2)
  else reset()
}
function keydown(e:KeyboardEvent){
  if(props.paused||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
  const i=['ArrowLeft','ArrowRight','ArrowUp'].indexOf(e.key)
  if(i!==-1){e.preventDefault();visit(i as Destination)}
}
onMounted(()=>{
  observer=new ResizeObserver(entries=>{
    width.value=entries[0].contentRect.width;height.value=entries[0].contentRect.height
  })
  observer.observe(surface.value!)
  window.addEventListener('keydown',keydown)
})
onBeforeUnmount(()=>{stop();window.clearTimeout(clear);observer.disconnect();window.removeEventListener('keydown',keydown)})
</script>
<template>
<div ref="surface" class="new-shore" :style="{'--sea':island.hue}" :data-land="id" @pointerdown="press" @pointermove="slide" @pointerup="release" @pointercancel="drag=-1">
 <div class="isle" :style="{width:canvasWidth+'px',height:canvasHeight+'px',top:(height-canvasHeight)/2+'px',
   transform:'translate3d('+offset+'px,0,0)',backgroundImage:'url(./art/'+id+'.png)'}">
  <button v-for="i in index" :key="i" :style="css(points[i])" class="landmark" :class="{achieved:area.done[i]}" :data-site="i" @pointerdown.stop @click="visit(i)">
    <i v-if="!area.done[i]">!</i><Icon v-else name="check"/>{{label(i)}}
  </button>
  <button class="monster" :class="{sealed:!unlocked,defeated:finished}" :style="css(points[2])" data-guardian @pointerdown.stop @click="visit(2)">
    <BossArt v-if="!finished" :id="id"/><RewardArt v-else type="medal"/>
    <span>{{finished?'已通关':boss.name}}<b v-if="!finished">{{unlocked?'♥ '+(boss.hp-area.hits):area.done.filter(Boolean).length+' / 2'}}</b></span>
  </button>
  <div class="adventurer" :class="[{walking},art]" :style="{...css(pos),'--facing':facing}">
    <QuestArt v-if="art==='wings'" type="wings"/>
    <img class="walker" src="/art/hero.svg" alt="探险家">
    <QuestArt v-if="art==='crown'" type="crown"/>
    <QuestArt v-if="art==='comet'" type="comet"/>
    <img class="little" src="/art/pet.svg" alt="芽芽">
  </div>
  <i v-for="i in 18" :key="'spark'+i" class="glint" :style="{left:(i*37%93+3)+'%',top:(i*67%85+8)+'%',animationDelay:-(i*.57)+'s'}">✦</i>
 </div>
 <div class="isle-top" @pointerdown.stop>
  <button data-home @click="emit('home')"><SailIcon/>回主岛</button>
  <button data-navigation @click="emit('chart')"><Icon name="map"/>{{island.name}} <small>换岛 ›</small></button>
  <button data-land-shop @click="emit('shop')"><RewardArt type="gift"/>{{save.wallet.balance}} 积分</button>
 </div>
 <div class="isle-bottom" @pointerdown.stop>
  <p role="status">{{instruction||(target!==null?'前往'+label(target)+'…':finished?'守护成功，已获得'+island.relic:unlocked?'封印已解除，挑战'+boss.name+'！':'点亮两处地标，解除 BOSS 封印')}}</p>
  <div v-if="!finished" class="stops">
    <button v-for="i in index" :key="i" :data-route="i" :class="{done:area.done[i]}" @click="visit(i)">
     <Icon v-if="area.done[i]" name="check"/><b v-else>{{i+1}}</b>{{label(i)}}
    </button>
    <button data-route="2" :class="{threat:unlocked}" @click="visit(2)"><BossArt :id="id"/>{{unlocked?'挑战':'BOSS'}}<span v-if="unlocked"> BOSS</span></button>
  </div>
  <div v-else class="stops"><button data-again @click="emit('restart')">再次探索</button><button @click="emit('chart')">前往下一站 ›</button></div>
 </div>
</div>
</template>
<style scoped>
.new-shore{position:absolute;inset:0;overflow:hidden;touch-action:none;background:var(--sea);isolation:isolate}
.isle{position:absolute;left:0;background-size:100% 100%}
.isle:before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(#00325747,transparent 20%,transparent 76%,#06254672)}
.isle-top,.isle-top button,.isle-bottom,.landmark,.monster span,.stops,.stops button{display:flex;align-items:center;justify-content:center}
.isle-top{position:absolute;top:var(--top);left:var(--left);right:var(--right);justify-content:space-between;pointer-events:none}
.isle-top button,.stops,.landmark{border-radius:22px;background:linear-gradient(#fffeef,#ffebb5);border:2px solid #173c52;box-shadow:0 4px #153c50,0 7px 12px #00122938,inset 0 0 0 2px #ffffffb3;white-space:nowrap;font-weight:900}
.isle-top button{height:45px;gap:6px;padding:0 14px 0 6px;pointer-events:auto;font-size:17px}
.isle-top button:nth-child(2){position:absolute;left:50%;transform:translateX(-50%);font-size:20px}
.isle-top small{color:var(--sea);font-size:14px}
.isle-top svg{width:36px;height:36px}
.landmark{position:absolute;transform:translate(-50%,-25%);padding:4px 15px 4px 6px;gap:7px;font-size:clamp(17px,1.5vw,26px);color:#4d2b16;border-color:#55391a;box-shadow:0 4px #71451e,0 6px 9px #342e2940}
.landmark i,.stops b{display:grid;place-items:center;border-radius:50%;width:1.4em;height:1.4em;background:#ffbb39;color:#723408;border:2px solid #d97419}
.landmark.achieved{background:#087765;color:white;border-color:#e2ffde}
.monster{position:absolute;transform:translate(-50%,-78%);display:grid;justify-items:center}
.monster:before,.adventurer:before{position:absolute;content:"";width:77%;height:15%;left:11.5%;bottom:23%;border-radius:50%;background:#5533356b}
.monster svg{position:relative;width:clamp(104px,19vh,220px);height:clamp(95px,18vh,205px);animation:hovering 2.6s ease-in-out infinite;filter:drop-shadow(0 3px 1px #fff7b095)}
.monster.sealed svg{filter:saturate(.63) drop-shadow(0 2px 3px #44126180)}
.monster span{background:linear-gradient(#9d2d47,#6a1741);color:#fffae6;box-shadow:0 3px #401b30;border:2px solid #fff1b3;padding:4px 12px;border-radius:18px;gap:8px;white-space:nowrap;position:relative}
.monster b{color:#ffe894;font:900 14px Arial}
.monster.defeated span{background:#117059}
.adventurer{pointer-events:none;position:absolute;width:clamp(49px,12vh,145px);aspect-ratio:1;transform:translate(-50%,-92%)}
.adventurer:before{bottom:-1%;background:#5e382452}
.walker{position:relative;width:100%;height:100%;scale:var(--facing) 1;animation:hovering 2s infinite ease-in-out}
.walking .walker{animation:step .28s infinite}
.little{position:absolute;width:56%;left:-53%;bottom:2%;animation:hovering 1.2s infinite}
.adventurer .quest-art{position:absolute;width:155%;left:-27%;bottom:-32%}
.adventurer.crown .quest-art{width:57%;left:22%;top:-37%}
.adventurer.comet .quest-art{width:46%;left:80%;bottom:0}
.adventurer.rainbow:before{outline:5px solid #fff578;box-shadow:0 0 0 9px #26ecff}
.adventurer.water:before{outline:4px solid #44c9ef}.adventurer.violet:before{outline:4px solid #ac68eb}.adventurer.sun:before{outline:4px solid #ffd04b}
.glint{position:absolute;color:#fffade;pointer-events:none;animation:gleam 3s infinite;opacity:0;font-size:21px}
@keyframes step{0%,100%{translate:0 -2px;rotate:-5deg}50%{translate:0 -8px;rotate:6deg}}
@keyframes hovering{0%,100%{translate:0 1px}50%{translate:0 -5px}}
@keyframes gleam{0%,70%,100%{opacity:0;scale:.4}88%{opacity:1;scale:1.3}}
.isle-bottom{position:absolute;bottom:calc(var(--bottom) + 3px);flex-direction:column;gap:9px;width:max-content;max-width:98%;left:50%;transform:translateX(-50%)}
.isle-bottom p{background:#0a334ddf;font-weight:700;font-size:15px;color:#fff9d6;padding:7px 16px;border-radius:21px}
.stops{padding:5px;gap:5px}
.stops button{padding:5px 13px;min-height:46px;font-size:16px;gap:6px;border-radius:16px}
.stops button:hover{background-color:#ffc95e66}
.stops button.done{color:#06806b}
.stops button:last-child{background:#e8d8ca;color:#70442b}
.stops button.threat{background:#9c2947;color:#fff5cf}
.stops .boss-art{width:39px;height:39px}
@media(max-width:560px){
 .isle-top button,.isle-top button:nth-child(2){font-size:13px;height:39px;padding:0 8px 0 3px;gap:3px}
 .isle-top svg{width:26px;height:27px}.isle-top small{font-size:12px}
 .isle-top button:nth-child(2) .icon{display:none}
 .stops button{font-size:13px;padding:4px 7px;gap:3px}.stops{gap:0;padding:4px}.stops .boss-art{width:28px;height:29px}
 .isle-bottom p{font-size:13px}.stops b{font-size:12px}
 .monster svg{width:132px;height:130px}
}
@media(max-width:375px){.stops b{display:none}.stops button{font-size:12px;padding:3px 6px}.isle-top button{font-size:12px}.isle-top svg{width:21px;height:22px}}
@media(max-height:540px) and (orientation:landscape){
 .isle-top button,.isle-top button:nth-child(2){height:32px;font-size:14px}
 .isle-top svg{width:25px;height:25px}.monster{transform:translate(-50%,-55%)}
 .monster svg{width:70px;height:62px}.monster span{font-size:12px;padding:2px 6px}
 .monster b{font-size:12px}.landmark{font-size:14px}
 .isle-bottom{gap:4px}.isle-bottom p{font-size:12px;padding:4px 10px}
 .stops{padding:2px 6px}.stops button{min-height:32px;padding:2px 7px;font-size:13px}.stops .boss-art{width:28px;height:28px}
}
</style>
