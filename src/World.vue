<script setup lang="ts">
import {computed,nextTick,onMounted,ref,watch} from 'vue'
import type {Save} from './progress'
import {level} from './progress'
import {arrive,islands,shores,complete,solveSite,nextSeed,restartIsland,strike,type Zone} from './ocean'
import {bosses} from './boss'
import {sites} from './islandPuzzles'
import IslandField from './IslandField.vue'
import OceanChart from './OceanChart.vue'
import IslandPuzzle from './IslandPuzzle.vue'
import BossBattle from './BossBattle.vue'
import RewardsShop from './RewardsShop.vue'
import RewardArt from './RewardArt.vue'
import BossArt from './BossArt.vue'
import SeaRelic from './SeaRelic.vue'
import Icon from './Icon.vue'

const props=defineProps<{save:Save;start:'map'|'chart'|'shop';warning:string}>()
const emit=defineEmits<{home:[];ping:[];win:[]}>()
type Screen='map'|'chart'|'site'|'found'|'boss'|'clear'|'repeat'|'shop'
const screen=ref<Screen>(props.start)
const s=props.save
const id=computed(()=>s.ocean.here??'coral')
const info=computed(()=>shores[id.value])
const area=computed(()=>s.ocean.areas[id.value])
const seed=computed(()=>nextSeed(s.ocean,id.value))
const step=ref<0|1>(0)
const prize=ref<ReturnType<typeof strike>>(null)
const boss=computed(()=>bosses[id.value])
const next=computed(()=>area.value.done.every(Boolean)?2:area.value.done[0]?1:0)
const dlg=ref<HTMLDialogElement>()
const field=ref<InstanceType<typeof IslandField>>()
const fromLevel=ref(level(s))
const newlyOpen=computed(()=>islands.find(k=>shores[k].level>fromLevel.value&&shores[k].level<=level(s)))
const title=computed(()=>({
  map:info.value.name,shop:'积分兑换',chart:'群岛远航',site:sites[id.value][step.value].name,
  boss:'BOSS 战 · '+boss.value.name,found:'探索成功！',clear:info.value.name+'通关！',repeat:'再次探索'
}[screen.value]))
async function present(){
  await nextTick()
  const el=dlg.value
  if(!el)return
  if(screen.value==='map'){el.close();return}
  if(!el.open)el.showModal()
  el.scrollTop=0
  el.focus({preventScroll:true})
}
onMounted(present)
watch(screen,present)
function home(){
  s.ocean.here=null
  dlg.value?.close()
  emit('home')
}
function back(){
  if(!s.ocean.here){home();return}
  screen.value='map'
}
function sail(zone:Zone){
  if(!arrive(s,zone))return
  emit('ping');screen.value='map'
}
function enter(n:0|1|2){
  if(screen.value!=='map'||!s.ocean.here||complete(s.ocean,id.value))return
  fromLevel.value=level(s)
  if(n===2){
    if(area.value.done.every(Boolean))screen.value='boss'
  }else if(!area.value.done[n]){step.value=n;screen.value='site'}
}
function solve(){
  if(screen.value!=='site'||!solveSite(s,id.value,step.value))return
  emit('win');screen.value='found'
}
async function onward(){
  screen.value='map'
  await nextTick()
  field.value?.visit(next.value)
}
function hit(){
  if(screen.value!=='boss')return
  const paid=strike(s,id.value)
  if(!paid){emit('ping');return}
  prize.value=paid
  screen.value='clear'
  emit('win')
  field.value?.reset()
}
function again(){
  if(restartIsland(s,id.value)){
    field.value?.reset();screen.value='map'
  }
}
</script>
<template>
<IslandField v-if="s.ocean.here" ref="field" :key="id" :id="id" :save="s" :paused="screen!=='map'"
 @chart="screen='chart'" @shop="screen='shop'" @home="home" @enter="enter" @restart="screen='repeat'" @ping="emit('ping')"/>
<dialog ref="dlg" tabindex="-1" aria-labelledby="world-title" @cancel.prevent="back">
 <template v-if="screen!=='map'">
  <div class="panel-title">
   <h2 id="world-title">{{title}}</h2>
   <button class="x" data-world-close aria-label="关闭" @click="back"><Icon name="close"/></button>
  </div>
  <OceanChart v-if="screen==='chart'" :save="s" @sail="sail" @shop="screen='shop'" @home="home"/>
  <section v-else-if="screen==='shop'&&warning"><h3>暂时不能兑换</h3><p>{{warning}}</p><p>兑换依赖本机存档，请先确认进度已保存。</p></section>
  <RewardsShop v-else-if="screen==='shop'" :wallet="s.wallet" @explore="screen='chart'" @ping="emit('ping')"/>
  <IslandPuzzle v-else-if="screen==='site'" :id="id" :step="step" :seed="seed" @solved="solve" @ping="emit('ping')"/>
  <BossBattle v-else-if="screen==='boss'" :id="id" :seed="seed" :hits="area.hits" @hit="hit" @ping="emit('ping')"/>
  <section v-else-if="screen==='found'" class="victory island-win">
   <div class="trophy"><Icon name="star"/></div>
   <h3>{{sites[id][step].name}} · {{area.done.filter(Boolean).length}} / 2</h3>
   <p class="payout">+15 金币　+25 经验</p>
   <p>{{next===2?'封印解除！可以挑战'+boss.name+'了！':sites[id][next].intro}}</p>
   <p class="upgrade" v-if="newlyOpen">已解锁{{shores[newlyOpen].name}}！</p>
   <div class="actions">
    <button class="soft" @click="back">回到岛上</button>
    <button class="primary" data-onward @click="onward">{{next===2?'挑战 BOSS':'去'+sites[id][next].name}} <Icon name="arrow"/></button>
   </div>
  </section>
  <section v-else-if="screen==='clear'&&prize" class="victory island-win" data-victory>
   <div class="trophy"><SeaRelic v-if="prize.first" :id="id"/><RewardArt v-else type="medal"/></div>
   <h3>击败了{{boss.name}}！</h3>
   <div class="score" data-credit>+{{prize.points}} 积分</div>
   <p>+{{prize.coins}} 金币　+{{prize.xp}} 经验</p>
   <p>{{prize.first?'收集到「'+info.relic+'」':'第 '+area.clears+' 次守护'+info.name}} · 共守护 {{islands.filter(k=>s.ocean.areas[k].clears).length}} / 3 座岛</p>
   <p v-if="newlyOpen" class="upgrade">升到 Lv.{{level(s)}}，已解锁{{shores[newlyOpen].name}}！</p>
   <div class="actions">
    <button class="soft" data-more @click="screen='chart'">群岛航线</button>
    <button class="primary" data-cash @click="screen='shop'">兑换奖品 <Icon name="arrow"/></button>
   </div>
  </section>
  <section v-else-if="screen==='repeat'" class="victory island-win">
   <BossArt :id="id" class="portrait-boss"/>
   <h3>再战{{boss.name}}</h3>
   <p>这次会换一组题目。重新完成两处探索并击败 BOSS，可再得 10 积分。已获得的奖励和通关记录都会保留。</p>
   <div class="actions"><button class="soft" @click="back">稍后再玩</button><button class="primary" data-repeat @click="again">开始新一轮</button></div>
  </section>
 </template>
</dialog>
</template>
<style scoped>
.island-win .portrait-boss{width:125px;height:106px}
.island-win .trophy svg{width:128px;height:128px}
.score{display:inline-block;background:linear-gradient(#fff284,#ffc93d);color:#6d3505;font-weight:900;font-size:26px;padding:5px 22px;border-radius:25px;margin:6px 0 11px;box-shadow:0 3px #d3972d}
@media(max-height:540px) and (orientation:landscape){
 .island-win .trophy,.island-win .trophy svg,.island-win .portrait-boss{height:62px;margin-bottom:3px}
 .island-win .actions{margin-top:11px}.score{font-size:20px;padding:1px 14px;margin:4px}
}
</style>
