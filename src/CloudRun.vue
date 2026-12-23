<script setup lang="ts">
import {computed, onBeforeUnmount, onMounted, ref} from 'vue'
import {courseNames} from './cloudCourse'
import type {Jump, Hat} from './party'
import type {play} from './sound'
import Icon from './Icon.vue'
import Sprout from './Sprout.vue'

const props = defineProps<{
  jump: Jump
  round: {step:number; helped:boolean; stars:number}
  hat: Hat
  wait: boolean
}>()
const emit = defineEmits<{
  land:[step:number, stars:number]
  tone:[type:Parameters<typeof play>[0]]
  help:[]
}>()
const step = props.round.step
const gate = props.jump
const titles = ['看题目', '学方法', '试着算']
const guides = [gate.hint, gate.method, gate.practice]
const hintIndex = ref(0)
const phase = ref<'choose'|'launch'|'fly'|'land'>('choose')
const guiding = computed(() => props.round.helped && phase.value === 'choose')
const misses = ref<number[]>([])
const chosen = ref(1)
const field = ref<HTMLElement>()
const caught = ref(0)
const target = ref(0)
const flash = ref(false)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const lanes = ['左边','中间','右边']
const launchHeight = computed(() => props.round.helped ? 64 : 70)
const lane = ref(1), height = ref(launchHeight.value), tilt = ref(0), starY = ref(13)
const left = (index:number) => (20+index*30)+'%'
const instruction = computed(() => {
  if (phase.value === 'choose') return guiding.value ? guides[hintIndex.value] : '点答案，帮芽芽起跳！'
  if (phase.value === 'launch') return '跳对啦！'
  if (phase.value === 'land') return caught.value === 2 ? '两颗都接到啦！' : '落地成功！'
  if (flash.value) return caught.value===2 ? '两颗全中！' : '接到啦！'
  return '星星在'+lanes[gate.stars[target.value]]+'，点一下或滑过去！'
})
let frame = 0, last = 0, elapsed = 0, flashStart = 0
function guide() {
  if (guiding.value) hintIndex.value = (hintIndex.value + 1) % guides.length
  else emit('help')
  emit('tone', 'hint')
}
function nextStar() {
  flash.value = false
  target.value++
  starY.value = 13
  if (target.value===2) {
    phase.value = 'land'
    elapsed = 0
  }
}
function choose(i:number) {
  if (phase.value !== 'choose' || misses.value.includes(i)) return
  if (i !== gate.answer) {
    misses.value.push(i)
    emit('help')
    emit('tone','hint')
    return
  }
  emit('tone','correct')
  chosen.value = i
  height.value = launchHeight.value
  phase.value = 'launch'
  last = performance.now()
  frame = requestAnimationFrame(tick)
}
function steer(i:number) {
  if (phase.value === 'fly') chosen.value = Math.min(2,Math.max(0,i))
}
function drag(e:PointerEvent) {
  if (phase.value !== 'fly' || !field.value || !e.isPrimary) return
  if (e.type === 'pointerdown') {
    // 连续拖动时避免浏览器选中文字并进入原生拖放，打断第二次换道。
    e.preventDefault()
    field.value.setPointerCapture(e.pointerId)
  }
  if (!field.value.hasPointerCapture(e.pointerId)) return
  const {left, width} = field.value.getBoundingClientRect()
  steer(Math.round(((e.clientX-left)/width-.2)/.3))
}
function keyboard(e:KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
  if (/^[123]$/.test(e.key)) {
    e.preventDefault()
    const i = Number(e.key)-1
    if (phase.value==='choose') choose(i)
    else steer(i)
  }
  if (phase.value !== 'fly') return
  if (['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)) {
    e.preventDefault()
    steer(chosen.value+(['ArrowLeft','KeyA'].includes(e.code)?-1:1))
  }
}
onMounted(()=>window.addEventListener('keydown',keyboard))
onBeforeUnmount(()=>{
  cancelAnimationFrame(frame)
  window.removeEventListener('keydown',keyboard)
})

// 以赛道宽、高的百分比换算坐标。切到后台时不消耗接星时间。
function tick(now:number) {
  const dt = document.hidden ? 0 : Math.min(60,Math.max(0,now-last))
  last = now
  elapsed += dt
  if (phase.value === 'launch') {
    // 按抛物线跳至云板，落地后切到飞行视角。
    const t = Math.min(1,elapsed/520)
    if (!reduced) {
      lane.value = 1 + (gate.answer-1)*t
      height.value = launchHeight.value*(1-t)+36*t-54*t*(1-t)
      tilt.value = (gate.answer-1)*17*Math.sin(Math.PI*t)
    }
    if (elapsed >= (reduced ? 150 : 600)) {
      lane.value = gate.answer
      phase.value = 'fly'
      elapsed = 0
    }
  } else if (phase.value === 'fly') {
    const gap = chosen.value-lane.value
    lane.value += reduced ? gap : Math.sign(gap)*Math.min(Math.abs(gap),dt/135)
    tilt.value = reduced ? 0 : Math.max(-1,Math.min(1,gap))*18
    height.value = reduced ? 70 : 36+34*(1-Math.pow(1-Math.min(1,elapsed/340),2))
    if (flash.value) {
      if (elapsed-flashStart >= 350) nextStar()
    } else {
      const duration = step===0 ? 1900 : 1550
      starY.value = Math.min(props.wait ? 65 : 100,starY.value+dt*57/duration)
      const aligned = Math.abs(lane.value-gate.stars[target.value]) < .27
      if (aligned && (reduced || starY.value >= 59) && starY.value <= 80) {
        caught.value++
        emit('tone','get')
        flash.value = true
        flashStart = elapsed
      } else if (starY.value > 86) nextStar()
    }
  } else if (phase.value === 'land') {
    const t = Math.min(1, elapsed/380)
    if (!reduced) {
      lane.value += (1-lane.value)*Math.min(1,dt/70)
      height.value = 70-10*Math.sin(Math.PI*t)
      tilt.value = 0
    }
    if (elapsed >= (reduced ? 160 : 520)) {
      emit('land',step,caught.value)
      return
    }
  }
  frame = requestAnimationFrame(tick)
}
</script>
<template>
  <div class="run" :class="{guided:round.helped && (phase==='choose'||phase==='launch')}" :data-phase="phase" :data-step="step">
    <div class="hud">
      <b>{{courseNames[jump.theme]}}</b>
      <div class="progress" :aria-label="'第'+(step+1)+'跳，共5跳'">
        <i v-for="i in 5" :key="i" :class="{past:i<=step,now:i===step+1}">{{i}}</i>
      </div>
      <span><Icon name="star"/> {{round.stars+caught}} / 10</span>
    </div>
    <div v-if="phase==='choose'||phase==='launch'" class="question-board" :class="{long:jump.prompt.length>15}">
      <strong data-prompt>{{jump.prompt}}</strong>
    </div>
    <div class="field" ref="field" @pointerdown="drag" @pointermove="drag" @pointerup="drag">
      <template v-if="phase==='choose'||phase==='launch'">
        <button v-for="(pad,i) in jump.pads" :key="i" class="pad" :data-pad="i" @click="choose(i)"
          :disabled="phase!=='choose'||misses.includes(i)" :style="{left:left(i)}"
          :class="{miss:misses.includes(i),right:phase==='launch'&&i===jump.answer}">
          <svg viewBox="0 0 200 126" aria-hidden="true">
            <g stroke-linejoin="round" stroke-linecap="round">
              <path d="M17 79v15q0 24 83 24t83-24V79" fill="var(--pad)" stroke="#224465" stroke-width="5"/>
              <path d="m31 90 8 15m12-12 10 16m76 0 11-16m12 13 10-16" stroke="#fff8" stroke-width="7"/>
              <path d="M29 93Q6 90 6 68Q5 46 29 43Q37 14 66 24Q79 7 100 7Q121 7 134 24Q165 14 171 43Q195 46 194 68Q195 90 171 93Q156 105 134 98Q100 110 66 98Q44 105 29 93Z" stroke="#224465" stroke-width="5" fill="var(--cloud)"/>
              <path d="M14 64Q20 81 36 77Q47 92 68 84Q100 96 132 84Q153 92 164 77Q180 81 186 64Q193 86 169 88Q148 101 134 92Q100 105 66 92Q45 101 31 88Q9 86 14 64Z" fill="var(--pad)" opacity=".48"/>
              <path d="M25 52q7-7 15-6 6-15 23-12" fill="none" stroke="#fff" stroke-width="7"/>
              <path d="m89 116 11-7 11 7" fill="none" stroke="#fffecc" stroke-width="6"/>
            </g>
          </svg>
          <strong>{{pad}}</strong><kbd aria-hidden="true">{{i+1}}</kbd>
        </button>
      </template>
      <div v-else-if="phase==='fly'" class="flight">
        <div v-for="(name,i) in lanes" :key="i" class="lane" :style="{left:left(i)}">
          <button :data-steer="i" :aria-label="'飞到'+name" :aria-pressed="chosen===i" @click="steer(i)">
            <Icon name="arrow"/><b>{{name[0]}}</b>
          </button>
        </div>
        <div class="falling" :class="{flash}" :data-star-lane="jump.stars[target]"
          :style="{left:left(jump.stars[target]),top:(reduced?51:starY)+'%'}">
          <Icon name="star"/>
          <template v-if="flash">
            <b>+1</b><i v-for="n in 8" :key="n" :style="{rotate:n*45+'deg'}" aria-hidden="true">✦</i>
          </template>
        </div>
      </div>
      <div class="launchpad" v-if="phase!=='fly'" aria-hidden="true"></div>
      <div class="flyer" :style="{left:left(lane),top:(phase==='choose'?launchHeight:height)+'%',rotate:tilt+'deg'}">
        <Sprout :hat="hat"/>
      </div>
    </div>
    <div class="instruction" :class="{guidance:guiding}" role="status">
      <b v-if="guiding" :data-hint-step="hintIndex+1">{{hintIndex+1}} / {{guides.length}} · {{titles[hintIndex]}}</b>
      <span>{{instruction}}</span>
      <button v-if="phase==='choose'" data-party-hint @click="guide">
        <template v-if="!guiding"><Icon name="bolt"/>分步提示</template>
        <template v-else>{{hintIndex+1===guides.length?'从头看':'下一步'}}<Icon name="arrow"/></template>
      </button>
    </div>
  </div>
</template>
<style scoped>
.run{height:100%;position:relative;overflow:hidden;--blue:#173954;--pet:min(16cqh,20cqw);--board:min(90cqw,760px)}
.hud,.progress,.instruction,.instruction button,.lane button{display:flex;align-items:center;justify-content:center}
.hud,.instruction{position:absolute;z-index:2;left:50%;transform:translateX(-50%);white-space:nowrap;background:#143757eb;box-shadow:0 3px #10284655;color:#fffbed;font-weight:800;border-radius:30px;gap:17px}
.hud{top:14px;padding:6px 16px;font-size:17px;pointer-events:none}
.hud span{font-family:Arial,sans-serif}
.progress{gap:9px;background:linear-gradient(#b5dcef,#b5dcef) center/90% 3px no-repeat}
.progress i{font:900 15px/26px Arial,sans-serif;width:26px;border-radius:50%;text-align:center;color:#20415f;background:#d9f4ff}
.progress .now{background:#ffe75b;box-shadow:0 0 0 2px #f99518;scale:1.15;color:#703616}
.progress .past{background:#65ecc4}
.question-board{position:absolute;top:23%;left:50%;transform:translate(-50%,-50%);background:#fffae7;min-width:31%;white-space:nowrap;text-align:center;border-radius:28px;border:3px solid var(--blue);padding:1cqh 5cqw 1.4cqh;box-shadow:0 5px var(--blue),inset 0 -5px #ffd98e,inset 0 3px white,0 11px 12px #00528644;font-size:clamp(24px,min(7cqh,7.5cqw),48px);line-height:1.35;font-variant-numeric:tabular-nums}
.field{position:absolute;top:0;bottom:0;left:50%;width:var(--board);transform:translateX(-50%);touch-action:none}
.pad{--pad:#71cdff;--cloud:#fff;position:absolute;top:46%;width:min(28%,31cqh);aspect-ratio:200/126;transform:translate(-50%,-50%);filter:drop-shadow(0 5px 5px #18385c59);animation:appear .35s ease-out;border-radius:45%}
.pad:nth-child(2){--pad:#ff9abe}
.pad:nth-child(3){--pad:#a497ff}
.pad:not(:disabled):hover{filter:drop-shadow(0 0 6px #fff59b);translate:0 -5px}
.pad svg{position:absolute;inset:0;width:100%}
.pad strong{position:absolute;left:0;width:100%;top:45%;transform:translateY(-50%);font:900 min(6.1cqh,6.3cqw,42px)/1 Arial,sans-serif}
kbd{position:absolute;top:100%;left:50%;transform:translateX(-50%);padding:2px 7px;margin-top:3px;font:800 14px/1.2 Arial;border-radius:7px;background:#153756cf;color:white;box-shadow:0 2px #173456}
.pad.miss{--cloud:#ffdec9;--pad:#ef906c;color:#923a20;opacity:.82;animation:wobble .4s ease}
.pad.miss strong{text-decoration:line-through}
.pad.right{--cloud:#daffcf;--pad:#64e7b5;filter:drop-shadow(0 0 14px #fff87a);color:#086955}
.launchpad{position:absolute;top:calc(70% + var(--pet)*.32);left:50%;transform:translateX(-50%);height:calc(var(--pet)*.38);width:calc(var(--pet)*1.6);border-radius:50%;background:radial-gradient(ellipse,#ef8c34 10%,#ffbc35 44%,#ffef94 46% 62%,#fb9632 64%);border:3px solid #713728;box-shadow:0 5px #e66e36,0 8px #713728,0 12px 9px #09345152}
.flyer{position:absolute;width:var(--pet);margin:calc(var(--pet)*-.5);pointer-events:none;filter:drop-shadow(0 4px 3px #2b33554a)}
.flyer .sprout{width:100%}
[data-phase=choose] .flyer{animation:idle 1.5s ease-in-out infinite}
[data-phase=fly] .flyer:before{content:"";position:absolute;inset:68% 28% -52%;background:linear-gradient(90deg,#ff83a9 20%,#ffcf56 20% 40%,#fffcb4 40% 60%,#4ce8d0 60% 80%,#70a7ff 80%);mask-image:linear-gradient(#000 8%,transparent 98%);border-radius:35% 35% 0 0}
.flight{position:absolute;inset:0;overflow:hidden}
.lane{position:absolute;top:11%;bottom:12%;width:27%;transform:translateX(-50%);border-radius:28px;background:linear-gradient(transparent,#e6fdff45 40%,#e6fdff55 75%,transparent)}
.lane:before{content:"";position:absolute;inset:0 50% 0 auto;width:4px;background:linear-gradient(#ffffffa8 40%,transparent 40%) 50% 0 / 100% 24px;animation:slip .55s linear infinite}
.lane button{position:absolute;z-index:1;left:50%;transform:translateX(-50%);bottom:0;border-radius:18px;width:65%;min-height:38px;font-size:17px;border:2px solid var(--blue);background:#f3ffff;box-shadow:0 3px var(--blue)}
.lane button[aria-pressed=true]{background:#ffe574}
.lane:nth-child(1) svg{rotate:180deg}
.lane:nth-child(2) svg{rotate:-90deg}
.lane:nth-child(3) svg{order:2}
.falling{position:absolute;transform:translate(-50%,-50%);width:min(14cqh,17cqw);pointer-events:none;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 10px #ffe354)}
.falling svg{width:100%;height:auto;animation:gleam .6s ease infinite alternate}
.falling.flash{z-index:2;animation:hit .36s ease-out forwards}
.falling.flash i{position:absolute;inset:-38% 0;text-align:center;color:#fffdd0;font-size:min(4cqh,5cqw);text-shadow:0 0 4px #fe8013}
.falling b{position:absolute;left:74%;top:0;font:900 26px Arial;color:#fff18c;paint-order:stroke fill;-webkit-text-stroke:6px #733610}
.instruction{bottom:3%;max-width:95%;text-align:center;padding:6px 12px 6px 18px;min-height:44px;white-space:normal;font-size:clamp(15px,2.4cqw,19px);line-height:1.5}
.instruction button{background:#fff0b6;color:#6b4023;padding:5px 11px;border-radius:22px;font-size:16px;white-space:nowrap}
.guidance{width:max-content;border-radius:20px;text-align:left;gap:12px;padding:9px 12px 9px 18px}
.guidance b{color:#ffe466;white-space:nowrap;font-size:.9em}
.guidance span{text-wrap:pretty}
.guidance button svg{width:1.2em}
.run.guided{--pet:min(13cqh,21cqw)}
.guided .launchpad{top:calc(64% + var(--pet)*.32)}
.question-board.long{font-size:min(7cqh,7cqw,45px);padding-inline:3cqw}
@keyframes appear{from{scale:.95;opacity:.5;translate:0 -20px}}
@keyframes idle{50%{translate:0 -7%}}
@keyframes wobble{25%{translate:-6px 2px}60%{translate:6px 3px}}
@keyframes slip{to{background-position:50% 48px}}
@keyframes gleam{from{rotate:-13deg;scale:.9}to{rotate:10deg;scale:1.07}}
@keyframes hit{to{scale:1.4;opacity:0;translate:0 -35%}}
@media(pointer:coarse){kbd{display:none}}
@container (width < 620px){
  .run{--board:106cqw;--pet:min(16cqh,26cqw)}
  .hud{top:10px;gap:9px;font-size:14px;padding:6px 10px}
  .hud>b,kbd{display:none}
  .progress{gap:5px}
  .progress i{font-size:12px;line-height:21px;width:21px}
  .question-board{padding:1.6cqh 7cqw 2cqh;min-width:58%;font-size:8cqw}
  .pad strong{font-size:min(6.4cqw,6cqh)}
  .instruction{bottom:4%;padding:6px 10px;gap:7px;font-size:14px;width:max-content}
  .instruction button{font-size:14px;padding:5px 8px}
}
@container (width < 620px) and (height >= 510px){
  .instruction.guidance{display:grid;grid-template-columns:1fr auto;width:94%;gap:3px 10px;bottom:2.5%;padding:7px 12px 10px}
  .guidance b{font-size:14px}
  .guidance span{grid-column:1/-1;grid-row:2}
}
@container (width < 360px){
  .hud{top:54px}
  .question-board{top:26%}
  .lane{top:18%}
  .instruction{gap:5px;padding:6px 8px}
}
@container (height < 510px){
  .hud{top:8px;gap:9px;font-size:14px;padding:5px 11px}
  .progress{gap:6px}
  .progress i{width:21px;line-height:21px;font-size:12px}
  .question-board{padding:3px 4cqw 6px;top:24%;font-size:7.3cqh;border-radius:18px;box-shadow:0 3px var(--blue),inset 0 -3px #ffd98e}
  .pad{top:47%}
  kbd{display:none}
  .instruction{font-size:14px;bottom:2%;padding:3px 11px;min-height:30px}
  .instruction button{font-size:13px;padding:2px 9px}
  .lane button{min-height:28px;font-size:13px}
}
</style>
