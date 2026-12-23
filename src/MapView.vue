<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { order, locations, W, H, type Point } from './places'
import type { Place } from './math'
import type { Save } from './progress'
import type { Island } from './island'
import Icon from './Icon.vue'
import QuestArt from './QuestArt.vue'
import {eventInfo} from './encounters'
import RelicIcon from './RelicIcon.vue'
import {pickups,relics,relicData,stones,type WalkTarget} from './treasure'
const props=defineProps<{save:Save; paused:boolean}>()
const exp=computed(()=>props.save.adventure)
const nums=computed(()=>stones(exp.value.cycle))
const emit=defineEmits<{join:[];visit:[target:WalkTarget];enter:[id:Place];move:[id:Place|null];ready:[];caught:[];danger:[]}>()
const layer=ref<HTMLElement>(),surface=ref<HTMLElement>()
const ready=ref(false),target=ref<Place|null>(null)
const width=ref(innerWidth),height=ref(innerHeight),offset=ref(0)
let scene:Island|undefined, game:import('phaser').Game|undefined,observer:ResizeObserver,disposed=false
const size=computed(()=>{
  const w=width.value,h=height.value
  const mw=Math.round(Math.min(Math.max(w,h*1.68),h*2.31))
  const mh=Math.max(h,Math.min(Math.round(mw*H/W),Math.round(h*1.10)))
  return {w:mw,h:mh,top:Math.round((h-mh)*.32)}
})
const overflow=computed(()=>Math.max(0,(size.value.w-width.value)/2))
const mid=()=>Math.round((width.value-size.value.w)/2)
function focus(x:number){
  offset.value=Math.min(overflow.value,Math.max(-overflow.value,(.5-x/W)*size.value.w))
}
onMounted(async()=>{
  observer=new ResizeObserver(entries=>{
    const box=entries[0].contentRect
    width.value=box.width;height.value=box.height
    focus(scene?.pos[0]??W/2)
  })
  observer.observe(surface.value!)
  const {Island,runIsland}=await import('./island')
  if(disposed)return
  scene=new Island({
    paused:()=>props.paused,completed:()=>props.save.badges.length===8,
    expedition:()=>exp.value,visit:t=>emit('visit',t),
    chase:()=>!exp.value.hunting&&props.save.encounter&&props.save.badges.length>0,
    costume:()=>['basic','water','violet','sun','rainbow','wings','comet','crown'].indexOf(props.save.accessory),
    petLevel:()=>Math.min(4,Math.floor(props.save.feed/2)),
    petHat:()=>props.save.party.hat,
    focus,onReady(){ready.value=true;emit('ready')},
    moving(id){target.value=id;emit('move',id)},arrive(id){emit('enter',id)},
    onShade(){emit('danger')},caught(){emit('caught')}
  })
  game=runIsland(layer.value!,scene)
})
onBeforeUnmount(()=>{disposed=true;observer?.disconnect();game?.destroy(true)})
function travel(id:Place){if(ready.value)scene?.travel(id)}
function home(){scene?.home()}
function find(t:WalkTarget){if(ready.value)scene?.find(t)}
function locate(i:number){focus(pickups[i][0])}
defineExpose({travel,home,find,locate})
let pointer=-1,origin:Point=[0,0],left=0
function press(e:PointerEvent){
  if(!ready.value||props.paused||e.button!==0)return
  pointer=e.pointerId; origin=[e.clientX,e.clientY];left=offset.value
  surface.value?.setPointerCapture(pointer)
}
function pan(e:PointerEvent){
  if(pointer!==e.pointerId)return
  offset.value=Math.min(overflow.value,Math.max(-overflow.value,left+e.clientX-origin[0]))
}
function release(e:PointerEvent){
  if(pointer!==e.pointerId)return
  pointer=-1
  if(props.paused||Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>12)return
  const {top,w,h}=size.value
  const dest:Point=[(e.clientX-mid()-offset.value)/w*W,(e.clientY-top)/h*H]
  if(dest[1]>=0&&dest[1]<H)scene?.walk(dest)
}
</script>
<template>
<div class="archipelago" ref="surface" @pointerdown="press" @pointermove="pan" @pointerup="release" @pointercancel="pointer=-1">
  <div class="sea-bg"></div>
  <div class="land" :style="{width:size.w+'px',height:size.h+'px',top:size.top+'px',transform:'translate3d('+(mid()+offset)+'px,0,0)'}">
    <div ref="layer" class="stage"></div>
    <template v-if="!exp.hunting">
    <button v-for="id in order" :key="id" :data-place="id" class="marker" :class="{lit:save.badges.includes(id),aim:target===id}"
     @pointerdown.stop :disabled="!ready" @click.stop="travel(id)"
     :aria-label="locations[id].name+'，'+locations[id].subject+(save.badges.includes(id)?'，已点亮':'')"
     :style="{left:locations[id].label[0]/W*100+'%',top:locations[id].label[1]/H*100+'%'}">
       <span class="tag"><i><Icon v-if="save.badges.includes(id)" name="star"/><template v-else>!</template></i>{{locations[id].name}}</span>
    </button>
    <button v-if="ready&&save.journey.enabled&&save.journey.active" class="event-pin" :data-event="save.journey.active.id"
      :aria-label="'奇遇 · '+eventInfo[save.journey.active.id].name" @pointerdown.stop @click.stop="emit('join')">
      <QuestArt :type="save.journey.active.id"/><span>奇遇</span><i>!</i>
    </button>
    <button v-for="r in relics.filter(k=>!exp.keys.includes(k))" :key="r" class="find" :data-relic="r"
      :aria-label="relicData[r].name" :style="{left:relicData[r].pos[0]/W*100+'%',top:relicData[r].pos[1]/H*100+'%'}"
      :disabled="!ready" @pointerdown.stop @click.stop="find(r)">
      <RelicIcon :type="r"/><i>✦</i>
    </button>
    </template>
    <template v-else>
     <button v-for="(p,i) in pickups" :key="i" :data-stone="i"
       :aria-pressed="exp.picked.includes(i)" :aria-label="'星石 '+nums[i]"
       :style="{left:p[0]/W*100+'%',top:p[1]/H*100+'%'}" class="find stone"
       @pointerdown.stop @click.stop="find(i)" :disabled="!ready">
       <RelicIcon type="gem"/><b>{{exp.picked.includes(i)?'✓ ':''}}{{nums[i]}}</b>
     </button>
    </template>
  </div>
</div>
</template>
<style scoped>
.find{position:absolute;z-index:2;width:clamp(46px,4.1vw,78px);aspect-ratio:1;transform:translate(-50%,-50%);overflow:visible;filter:drop-shadow(0 2px 1px #563a2966)}
.find:before{content:"";position:absolute;inset:5%;background:radial-gradient(#fffad8 10%,#ffea68b3 36%,#ffba1f00 73%);scale:1.46;pointer-events:none}
.find:after{content:"";position:absolute;bottom:3%;width:83%;left:9%;height:22%;background:#ffe670aa;border:2px solid #fff6c3;border-radius:50%;box-shadow:0 0 8px #ffb521;z-index:-1}
.find svg{width:100%;height:100%;animation:float 2.5s ease-in-out infinite;position:relative;filter:drop-shadow(0 0 2px #fff);scale:1.05}
.find i{position:absolute;top:-16%;right:-3%;font-size:1.15em;color:#ffef7c;paint-order:stroke fill;-webkit-text-stroke:2px #b66819;animation:spark 1.5s ease infinite}
.stone{width:clamp(48px,4.5vw,70px);transform:translate(-50%,-60%)}
.stone b{position:absolute;bottom:-8%;left:50%;transform:translateX(-50%);font-size:clamp(16px,1.4vw,22px);font-variant-numeric:tabular-nums;border:2px solid #164b70;background:#fff8d7;border-radius:18px;line-height:1.4;padding:0 10px;color:#124568;box-shadow:0 3px #15496b;white-space:nowrap}
.stone[aria-pressed=true] b{background:#038477;border-color:#fffce0;color:white}
.stone[aria-pressed=true] svg{filter:hue-rotate(-56deg);animation:none}
@keyframes float{0%,100%{translate:0 -4%}50%{translate:0 -16%}}
@keyframes spark{50%{scale:.55;opacity:.4}}
</style>
