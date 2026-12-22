<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { order, locations, W, H, type Point } from './places'
import type { Place } from './math'
import type { Save } from './progress'
import type { Island } from './island'
import Icon from './Icon.vue'
const props=defineProps<{save:Save; paused:boolean}>()
const emit=defineEmits<{enter:[id:Place];move:[id:Place|null];ready:[];caught:[];danger:[]}>()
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
    chase:()=>props.save.encounter&&props.save.badges.length>0,
    costume:()=>['basic','water','violet','sun'].indexOf(props.save.accessory),
    petLevel:()=>Math.min(4,Math.floor(props.save.feed/2)),
    focus,onReady(){ready.value=true;emit('ready')},
    moving(id){target.value=id;emit('move',id)},arrive(id){emit('enter',id)},
    onShade(){emit('danger')},caught(){emit('caught')}
  })
  game=runIsland(layer.value!,scene)
})
onBeforeUnmount(()=>{disposed=true;observer?.disconnect();game?.destroy(true)})
function travel(id:Place){if(ready.value)scene?.travel(id)}
function home(){scene?.home()}
defineExpose({travel,home})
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
    <button v-for="id in order" :key="id" :data-place="id" class="marker" :class="{lit:save.badges.includes(id),aim:target===id}"
     @pointerdown.stop :disabled="!ready" @click.stop="travel(id)"
     :aria-label="locations[id].name+'，'+locations[id].subject+(save.badges.includes(id)?'，已点亮':'')"
     :style="{left:locations[id].label[0]/W*100+'%',top:locations[id].label[1]/H*100+'%'}">
       <span class="tag"><i><Icon v-if="save.badges.includes(id)" name="star"/><template v-else>!</template></i>{{locations[id].name}}</span>
    </button>
  </div>
</div>
</template>
