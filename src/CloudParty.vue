<script setup lang="ts">
import {computed, ref, shallowRef} from 'vue'
import {courses, courseNames, type Course} from './cloudCourse'
import {hats, landJump, sampleTrack, setTrack, startRound, type Finish, type Jump, type Track, type Route} from './party'
import type {Save} from './progress'
import type {play} from './sound'
import Icon from './Icon.vue'
import Sprout from './Sprout.vue'
import PartyBadge from './PartyBadge.vue'
import CloudRun from './CloudRun.vue'
import CloudStudio from './CloudStudio.vue'

const props = defineProps<{save:Save}>()
const emit = defineEmits<{leave:[]; wardrobe:[]; jump:[independent:boolean]; tone:[type:Parameters<typeof play>[0]]}>()
const party = props.save.party
const subjects = {breeze:'多位数乘除', berry:'小数比拼', moon:'混合运算'}
const sky = (theme:Course) => 'url("'+import.meta.env.BASE_URL+'art/sky-'+theme+'.webp")'
const page = ref<'lobby'|'studio'|'game'|'finish'>('lobby')
const id = ref<Route>('breeze')
const jumps = shallowRef<Jump[]>([])
const run = computed(() => party.runs[id.value])
const theme = computed(() => {
  if (page.value==='game') return jumps.value[run.value?.step ?? 0].theme
  if (page.value==='finish') return jumps.value[4].theme
  return 'breeze'
})
const result = ref<Finish>()
function start(key:Route) {
  id.value = key
  jumps.value = startRound(party, key, Math.floor(Math.random()*0x100000000))
  page.value = 'game'
  emit('tone','move')
}
function create(track:Track) {
  setTrack(party, track)
  start('custom')
}
function land(step:number, stars:number) {
  if (page.value !== 'game' || run.value?.step !== step) return
  const independent = !run.value.helped
  const win = landJump(props.save, id.value, step, stars)
  if (!win && run.value?.step === step) return
  emit('jump', independent)
  if (win) {
    result.value = win
    page.value = 'finish'
    emit('tone','win')
  }
}
</script>
<template>
  <div class="sky-scene" :style="{backgroundImage:sky(theme)}">
    <div v-if="page==='lobby'" class="lobby">
      <div class="logo"><PartyBadge/><h2>云朵<span>派对</span></h2></div>
      <p class="tagline">选对数字起跳，左右移动接星星！</p>
      <div class="postcards">
        <button v-for="key in courses" :key="key" :data-course="key" :class="key" @click="start(key)">
          <span class="picture" :style="{backgroundImage:sky(key)}">
            <Sprout :hat="key" aria-hidden="true"/>
            <b v-if="party.best[key]!=null" class="best"><Icon name="star"/> {{party.best[key]}} / 10</b>
          </span>
          <span class="caption">
            <strong>{{courseNames[key]}}</strong>
            <b>{{subjects[key]}}</b>
            <small v-if="party.runs[key]">第 {{party.runs[key]!.step+1}} 跳 · 已接 {{party.runs[key]!.stars}} 星</small>
            <small v-else>{{party.best[key]!=null?'已获得':'首通送'}}{{hats[key]}}</small>
          </span>
          <span class="go">{{party.runs[key]?'继续':party.best[key]!=null?'再玩':'出发'}}<Icon name="arrow"/></span>
        </button>
      </div>
      <div class="creative">
        <button data-studio @click="page='studio'">
          <svg viewBox="0 0 44 44" fill="none" stroke="#203653" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true">
            <path d="M6 12h25v27H6Z" fill="#fff6cd"/><path d="M10 34h12" stroke="#53aba8"/>
            <path d="m12 29 2-10L30 3q2-2 6 2t2 6L22 27Z" fill="#ffd44a"/>
            <path d="m30 3-5 5 8 8 5-5q1-2-2-6t-6-2" fill="#ff949b"/>
            <path d="m12 29 2-10 8 8Z" fill="#fff4cf"/>
          </svg>
          {{party.track?'修改赛道':'我来造赛道'}}<Icon name="arrow"/>
        </button>
        <button v-if="party.track" class="custom" data-course="custom" @click="start('custom')">
          {{party.runs.custom?'继续第 '+(party.runs.custom.step+1)+' 跳':'玩我的赛道'}}<Icon name="arrow"/>
        </button>
      </div>
      <label class="wait"><input type="checkbox" v-model="party.wait" data-wait>星星等我<small>慢慢接，不会错过</small></label>
    </div>
    <CloudStudio v-else-if="page==='studio'" :track="party.track ?? sampleTrack()"
      :has-record="party.best.custom !== undefined || !!party.runs.custom" @save="create" @cancel="page='lobby'"/>
    <template v-else-if="page==='game'&&run">
      <button class="sky-back" data-lobby @click="page='lobby'"><Icon name="arrow"/> 返回</button>
      <CloudRun :key="run.step" :jump="jumps[run.step]" :round="run" :hat="party.hat" :wait="party.wait"
        @land="land" @tone="emit('tone',$event)" @help="run.helped=true"/>
    </template>
    <div v-else-if="result" class="finish" data-party-finish>
      <div class="homecoming">
        <div class="award">
          <Icon name="star"/><Sprout :hat="party.hat"/><Icon name="star"/>
        </div>
        <h2>{{result.record?'接星新纪录！':result.stars===10?'十颗星全接住啦！':'五连跳，抵达终点！'}}</h2>
        <div class="score"><span><Icon name="star"/> {{result.stars}} / 10</span><b>独立答对 {{result.clean}} / 5</b></div>
        <p v-if="result.fresh">芽芽戴上了「{{hats[party.hat]}}」！</p>
        <p v-else>{{id==='custom'?'我的赛道':courseNames[id]}} · 最多接住 {{party.best[id]}} 颗星</p>
        <p class="loot"><Icon name="coin"/> +{{result.coins}} 金币　+{{result.xp}} 经验</p>
        <div class="actions">
          <button class="soft" data-lobby @click="page='lobby'">换赛道</button>
          <button class="primary" data-again @click="start(id)">再来一局</button>
        </div>
        <button v-if="result.fresh" class="done" @click="emit('wardrobe')">给芽芽换装 <Icon name="arrow"/></button>
        <button v-else class="done" @click="emit('leave')">回到岛上 <Icon name="arrow"/></button>
      </div>
    </div>
  </div>
</template>
<style scoped>
.sky-scene{height:100%;background:center/100% 100% no-repeat;overflow:hidden}
.lobby,.finish{height:100%;overflow:auto;display:flex;flex-direction:column;align-items:center;justify-content:safe center;padding:18px 0 22px}
.logo{display:flex;align-items:center;gap:.15em;transform:rotate(-3deg);font-size:clamp(36px,min(10cqw,9cqh),64px);margin-bottom:.21em}
.logo svg{width:1.55em;filter:drop-shadow(0 3px #1f3963);animation:beckon 3s infinite}
.logo h2{font-size:1em;line-height:1.18;letter-spacing:.035em;color:#fffbe4;text-shadow:0 .095em #204170;paint-order:stroke fill;-webkit-text-stroke:.15em #204170}
.logo span{color:#ffdd53}
.tagline,.wait{background:#10375ae6;color:#fffdf0;border-radius:30px;padding:7px 19px;font-weight:800;font-size:clamp(14px,2.3cqw,18px)}
.postcards{width:86%;display:flex;gap:2.6%;margin:clamp(18px,4cqh,35px) 0 clamp(22px,5cqh,40px)}
.postcards>button{flex:1;display:flex;flex-direction:column;align-items:center;min-width:0;background:linear-gradient(#fff,#fff6db);border:3px solid #183c56;box-shadow:0 6px #173954,0 10px 16px #07315450,inset 0 -4px #ffdc99;border-radius:24px;padding:5px 5px 16px;position:relative;--go:#0c9786;--edge:#055464}
.postcards>button:hover{translate:0 -5px;outline:3px solid #fff9af}
.postcards .berry{--go:#e45383;--edge:#8b2a52}
.postcards .moon{--go:#7a62db;--edge:#422e8f}
.picture{display:block;width:100%;height:clamp(90px,19cqh,152px);position:relative;border-radius:17px 17px 9px 9px;background:left center/cover;box-shadow:inset 0 0 0 1px #26426e23}
.picture .sprout{position:absolute;width:min(53%,17cqh);bottom:1%;right:5%;filter:drop-shadow(0 3px 2px #37204870);rotate:9deg;animation:beckon 3.5s infinite}
.berry .sprout{animation-delay:-2s}
.moon .sprout{animation-delay:-1s}
.best{position:absolute;left:5px;top:6px;border-radius:20px;background:#142547e0;color:white;font-size:13px;padding:2px 9px 3px 5px}
.caption{display:grid;justify-items:center;gap:4px;margin:10px 0 14px}
.caption strong{font-size:clamp(19px,2.9cqw,26px);line-height:1.25}
.caption b{font-size:clamp(14px,2cqw,17px);color:var(--edge)}
.caption small{font-size:clamp(12px,1.8cqw,15px);color:#5b6376;font-weight:700}
.go,.creative button{display:flex;align-items:center;justify-content:center;border:2px solid var(--edge);color:white;background:var(--go);font-size:17px;box-shadow:0 3px var(--edge),inset 0 2px #ffffff57;border-radius:24px;padding:7px 10px 7px 17px;min-width:67%}
.go .icon,.creative .icon{width:1.2em}
.creative{display:flex;gap:14px;justify-content:center}
.creative button{--go:#ffdb62;--edge:#673c1c;min-width:0;color:#58320f;gap:6px;padding:5px 14px;min-height:42px}
.creative .custom{--go:#fff9e3;--edge:#194b69;color:var(--edge)}
.creative svg:not(.icon){width:32px}
.wait{display:flex;align-items:center;gap:8px;margin-top:20px;cursor:pointer;font-size:15px;background:#fffef0f2;color:#1b4056;padding:8px 16px;box-shadow:0 2px #306da854}
.wait input{width:20px;height:20px;margin:0;accent-color:#097b77;cursor:pointer}
.wait small{font-size:14px;font-weight:600}
.homecoming{text-align:center;background:#fffbed;width:min(390px,93%);border-radius:26px;border:3px solid #173954;box-shadow:0 6px #173954,inset 0 -4px #ffde95;padding:0 12px 16px;margin-top:70px;font-weight:800;animation:pop .32s ease}
.award{display:flex;justify-content:center;align-items:center;gap:14px;background:radial-gradient(ellipse,#ffe35f99,transparent 67%);margin-top:-76px}
.award .sprout{width:clamp(98px,24cqh,160px);animation:beckon 2.8s ease-in-out infinite}
.award .icon{width:46px;height:auto;rotate:-18deg}
.award .icon:last-child{rotate:18deg}
.homecoming h2{font-size:clamp(21px,5cqw,27px);margin-top:7px;color:#066c6b}
.score{display:flex;align-items:center;justify-content:center;background:#def5ef;padding:7px 0;border-radius:14px;gap:20px;margin:14px 0}
.score span{font-size:20px}
.loot{margin-top:6px;color:#805322}
.done{margin-top:20px;font-size:15px;color:#0a6576}
@container (width < 600px) and (orientation:portrait){
  .sky-scene{background-size:auto 100%;background-position:23% center}
  .lobby{padding-top:32px}
  .postcards{flex-direction:column;gap:clamp(10px,2.3cqh,20px);margin:clamp(13px,3cqh,26px) 0;width:94%}
  .postcards>button{flex-direction:row;padding:5px;flex:none;border-radius:18px;box-shadow:0 4px #173954,inset 0 -3px #ffdc99}
  .picture{width:32%;height:clamp(83px,14cqh,130px);border-radius:12px}
  .picture .sprout{width:min(80%,11cqh);right:1%;bottom:0}
  .best{top:2px;left:2px;font-size:11px}
  .caption{margin:0;gap:3px;justify-items:start;flex:1;padding-left:3%}
  .caption small{letter-spacing:-.03em}
  .go{padding:8px 2px 8px 6px;font-size:13px;min-width:0;max-width:21%;line-height:1.4;margin-right:2px}
  .creative{gap:7px}
  .creative button{font-size:14px;gap:1px;padding:4px 9px}
  .creative svg:not(.icon){width:25px}
  .wait{font-size:14px;margin-top:15px}
  .wait small{font-size:13px}
}
@container (height < 620px) and (orientation:portrait){
  .lobby{padding:12px 0}
  .logo{font-size:29px}
  .tagline{font-size:13px;padding:5px 12px}
  .postcards{gap:11px;margin:12px 0 14px}
  .wait{padding:6px 10px;margin-top:10px}
}
@container (height < 540px) and (orientation:landscape){
  .lobby{padding:7px 0 10px}
  .logo{font-size:clamp(24px,7cqh,36px);margin-bottom:0}
  .tagline{font-size:13px;padding:3px 10px}
  .postcards{margin:2.6cqh 0 3.5cqh;width:83%}
  .postcards>button{padding:3px 3px 7px;border-radius:16px;box-shadow:0 3px #173954}
  .caption{gap:0;margin:3px 0 5px}
  .caption strong{font-size:17px}
  .caption b,.caption small{font-size:12px}
  .picture{height:18cqh;border-radius:11px 11px 5px 5px}
  .go,.creative button{font-size:13px;padding:3px 8px;min-height:0}
  .creative svg:not(.icon){width:22px}
  .wait{margin-top:9px;padding:3px 11px;font-size:13px}
  .wait small{font-size:12px}
  .wait input{height:16px;width:16px}
  .homecoming{margin:22px 0 0;padding-bottom:10px}
  .award{margin-top:-36px}
  .award .sprout{width:72px}
  .homecoming h2,.score,.done,.actions{margin:6px 0}
}
@container (height < 380px) and (orientation:landscape){
  .finish{padding:6px 0 13px}
  .homecoming{display:grid;grid-template-columns:22% 1fr;column-gap:10px;align-items:center;width:min(490px,82%);margin:0;padding:9px 12px}
  .award{grid-column:1;grid-row:1/span 6;flex-direction:column;gap:4px;margin:0}
  .award .sprout{width:100%}
  .award .icon{width:32px}
  .homecoming h2{font-size:21px}
  .homecoming h2,.score,.actions,.done{margin:4px 0}
  .homecoming .loot{margin-top:3px}
}
@container (height < 350px) and (orientation:landscape){
  .lobby{padding:0}
  .tagline{display:none}
  .picture{height:16cqh}
  .caption{margin:2px 0}
  .wait{margin-top:7px}
}
</style>
