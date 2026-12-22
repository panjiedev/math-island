<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { altitude, flightHint, limits, makeFlight, stations, type Controls, type FlightTier } from './balloon'

const props = defineProps<{ tier: FlightTier; seed: number }>()
const emit = defineEmits<{ solved: []; ping: [] }>()
const flight = computed(() => makeFlight(props.tier, props.seed))
const controls = ref<Controls>({ up: 0, down: 0 })
const rows = computed<(keyof Controls)[]>(() => props.tier === 3 ? ['up','down'] : ['up'])
const phase = ref<'ready'|'flying'|'retry'|'landed'>('ready')
const locked = computed(() => phase.value === 'flying' || phase.value === 'landed')
const guided = ref(false)
const height = computed(() => altitude(flight.value, controls.value))
const difference = computed(() => height.value - flight.value.target)
const lifted = computed(() => phase.value !== 'ready')
const rescued = computed(() => phase.value === 'landed')
const position = computed(() => {
  if (!lifted.value) return { top: '81%', left: '39%' }
  const { target, start } = flight.value
  // 超出画面的高度留在画面边缘，保留实际读数。
  const ratio = (height.value - start) / (target - start)
  const y = Math.max(35, Math.min(89, 81 - ratio * 33))
  return { top: y + '%', left: difference.value ? '52%' : '64%' }
})
const formula = computed(() => {
  const { start, lift, wind, vent, target } = flight.value
  const { up, down } = controls.value
  const upTerm = lift + ' × ' + (up || '□')
  const decline = wind ? ' − ' + wind : vent ? ' − ' + vent + ' × ' + (down || (lifted.value ? 0 : '□')) : ''
  const result = lifted.value ? height.value : up || down ? '?' : target
  return start + ' + ' + upTerm + decline + ' = ' + result
})
const message = computed(() => {
  if (rescued.value) return '吊篮和山崖齐平，小猫上来啦！'
  if (phase.value === 'flying') return '正在飞往山崖…'
  if (guided.value) return flightHint(flight.value, controls.value)
  if (phase.value === 'retry') return (difference.value > 0 ? '高了 ' : '低了 ') +
    Math.abs(difference.value) + ' 米。调好次数，从起点再飞。'
  return [
    '调节点火次数，让吊篮和小猫一样高。',
    '气流会让气球下降 ' + flight.value.wind + ' 米。记得多升一些！',
    '先点火上升，再放气下降，停在小猫身边。'
  ][props.tier - 1]
})
let timer: number | undefined
function reset() {
  window.clearTimeout(timer)
  controls.value = { up: 0, down: 0 }
  phase.value = 'ready'
  guided.value = false
}
function change(row: keyof Controls, step: number) {
  if (locked.value) return
  controls.value[row] = Math.max(0, Math.min(limits[row], controls.value[row] + step))
  phase.value = 'ready'
  guided.value = false
  emit('ping')
}
function fly() {
  if (locked.value || controls.value.up === 0) return
  guided.value = false
  phase.value = 'flying'
  emit('ping')
  timer = window.setTimeout(() => {
    if (difference.value) {
      phase.value = 'retry'
      return
    }
    phase.value = 'landed'
    timer = window.setTimeout(() => emit('solved'), 850)
  }, 750)
}
watch(flight, reset)
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<template>
  <div class="rescue" :data-balloon-tier="tier" :data-seed="seed" :data-flight-state="phase">
    <div class="sky" :class="{ rescued }" role="img"
      :aria-label="'起点 '+flight.start+' 米，目标 '+flight.target+' 米。'+(lifted?'当前 '+height+' 米。':'')">
      <svg class="scenery" viewBox="0 0 500 260" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="rescue-peak" x2=".7" y2=".4">
            <stop stop-color="#bd7854"/><stop offset="1" stop-color="#935249"/>
          </linearGradient>
          <g id="rescue-cloud">
            <path d="M0 23q0-10 15-12Q28-15 50 6q18-8 25 9 13-1 15 8Z" fill="#f6ffff"/>
            <path d="M1 22q11-7 21-3 13-10 23-3 13-5 24 3 13-3 20 4Z" fill="#d4fbff"/>
          </g>
          <g id="rescue-pine" stroke-linejoin="round">
            <path d="M0 0V-21" stroke="#673f30" stroke-width="5"/>
            <path d="M-14-8l8-12h-5l7-11h-3l7-13 8 13H5l7 11H7l8 12Z" fill="#25826e" stroke="#175f5b" stroke-width="2"/>
            <path d="M-12-9l8-12h-5l7-11h-3L0-42v33Z" fill="#7ac34b"/>
          </g>
        </defs>
        <g class="drift">
          <use href="#rescue-cloud" transform="translate(5 67) scale(1.1 1.4)"/>
          <use href="#rescue-cloud" transform="translate(242 29) scale(.7 .9)"/>
          <use href="#rescue-cloud" transform="translate(330 62) scale(.78 1)"/>
          <use href="#rescue-cloud" transform="translate(40 153)"/>
        </g>
        <g fill="none" stroke="#35829b" stroke-width="2.4" stroke-linecap="round">
          <path d="M117 52q5-2 9 4 2-5 9-5m-38 13q5-2 8 4 1-5 8-5m239-26q5-2 9 4 2-5 9-5"/>
        </g>
        <path d="M-3 112l50 47 62-57 46 52 27-14 58 48 106-98 33 40 28-8 93 58v80H-3Z" fill="#7ebdd1"/>
        <path d="M48 161l61-59-11 58-41 32Zm193 30L346 90l-31 111Z" fill="#a6d5db"/>
        <path d="M74 135l35-33 25 28-22-9-14 13-5-8Zm226-2 46-43 28 36-25-16-11 12-7-7Z" fill="#f6ffff"/>
        <path d="M0 146Q71 134 164 204T343 187T500 153V260H0Z" fill="#419796"/>
        <path d="M0 149Q71 137 164 207T343 190T500 156" fill="none" stroke="#b8e988" stroke-width="7"/>
        <path d="M0 192Q86 149 195 229T373 207T500 183V260H0Z" fill="#388273"/>
        <path d="M198 260q123-38 212-13l90 13" fill="#88e0e3"/>
        <g fill="url(#rescue-peak)" stroke="#693f37" stroke-width="3">
          <path d="M-6 211H206l-5 22-17 8-5 35H-6Z"/>
          <path d="M508 127H376l6 30 11 8-5 38 17 16-7 58h108Z"/>
        </g>
        <path d="M165 217l26 1-20 36-6-14-10 10ZM394 128h39l-16 42-13-19-4 41-8-33ZM462 162l13-24-9 79-20 4 11-29Z" fill="#d6995c"/>
        <path d="M8 206h185m198-64h104m-76 50h40m-8 42h45" stroke="#6b4739" stroke-width="3" stroke-linecap="round"/>
        <use href="#rescue-pine" transform="translate(12 215) scale(1.35 1.68)"/>
        <use href="#rescue-pine" transform="translate(39 213) scale(.85 1.14)"/>
        <use href="#rescue-pine" transform="translate(485 126) scale(1.3 1.72)"/>
        <use href="#rescue-pine" transform="translate(458 123) scale(.85 1.2)"/>
        <g stroke="#317155" fill="#8bd84e" stroke-width="3" stroke-linejoin="round">
          <path d="M-6 208H201q19 19-8 16l-8 10-16-10H-6Z"/>
          <path d="M506 120H385q-22 1-14 17l11-2 9 9 17-10h98Z"/>
        </g>
        <path d="M1 209h196m181-85h119" stroke="#dfed61" stroke-width="6" stroke-linecap="round"/>
        <g fill="#fff191"><circle cx="54" cy="204" r="4"/><circle cx="65" cy="201" r="3"/><circle cx="437" cy="115" r="3"/><circle cx="445" cy="118" r="3"/></g>
      </svg>
      <div class="level-line"></div>
      <span class="nameplate" :aria-label="stations[tier-1]">第 {{ tier }} 站</span>
      <span v-if="flight.wind" class="wind">气流 ↓ {{ flight.wind }} 米</span>
      <span v-if="!lifted || parseFloat(position.top)<72" class="origin">起点 {{ flight.start }} 米</span>
      <span class="destination">目标 {{ flight.target }} 米</span>
      <span v-if="lifted" class="readout" :style="{top: position.top}">{{ height }} 米</span>
      <div class="airship" :style="position">
        <svg viewBox="0 0 90 122" stroke="#59332e" stroke-width="2.6" stroke-linejoin="round" aria-hidden="true">
          <defs>
            <linearGradient id="rescue-gas" x2=".9" y2=".8">
              <stop stop-color="#ff9959"/><stop offset=".45" stop-color="#ff5943"/><stop offset="1" stop-color="#b6283e"/>
            </linearGradient>
          </defs>
          <g class="float">
            <path d="M16 60l16 44m42-44-16 44M37 77l2 26m14-26-2 26" fill="none"/>
            <path d="M34 79C16 62 5 54 5 37 5-8 85-8 85 37c0 17-11 25-29 42Z" fill="url(#rescue-gas)"/>
            <path d="M39 78C8 35 23 4 44 4s37 32 7 74Z" fill="#ffe899" stroke="#b45929" stroke-width="1.6"/>
            <path d="M43 78C32 39 38 4 45 4s13 35 2 74Z" fill="#fa563d" stroke="none"/>
            <path d="M9 52Q45 63 81 52l-7 10q-30 9-58 0Z" fill="#fdba32" stroke="#8d4621" stroke-width="2"/>
            <path d="M45 23l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2Z" fill="#fff393" stroke="#945120"/>
            <path d="M33 76h24v7H33Z" fill="#22aeb4"/>
            <path d="M22 17q-7 5-8 16" stroke-linecap="round" stroke-width="5" stroke="#fffad6" fill="none"/>
            <path v-if="phase==='flying'" d="M44 84q-14 17 0 16 13-1 0-16Z" fill="#fff382" stroke="#f67315"/>
            <path d="M29 101h32l-5 16H34Z" fill="#c77838"/>
            <rect x="27" y="98" width="36" height="7" rx="3" fill="#ffce60"/>
            <path d="M36 107l4 7 5-7 5 7 4-7" stroke="#ffcd76" fill="none" stroke-width="2"/>
          </g>
        </svg>
      </div>
      <svg class="kitten" viewBox="0 0 62 62" fill="#ffbb67" stroke="#693827" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
        <path d="M41 52q11-2 13-13 1-7 6-3 4 21-19 23Z"/>
        <ellipse cx="29" cy="45" rx="16" ry="15"/>
        <ellipse cx="29" cy="46" rx="9" ry="13" fill="#fff9df" stroke="none"/>
        <path d="M8 23Q4 15 8 4l14 8q8-2 15 0L50 4q4 9 0 20c6 24-47 26-42-1Z"/>
        <path d="M12 19l-1-9 8 6m28 3 1-9-9 6" fill="#ff8974" stroke="none"/>
        <path d="M24 13l1 5 4-6 3 6 4-5" stroke="#d67632" fill="none"/>
        <path d="M19 26v3m20-3v3m-12 4 2 2 2-2" stroke-linecap="round"/>
        <g fill="#ff896a" stroke="none"><ellipse cx="14" cy="33" rx="4" ry="2"/><ellipse cx="44" cy="33" rx="4" ry="2"/></g>
        <g fill="#fff9df"><ellipse cx="19" cy="56" rx="8" ry="4"/><ellipse cx="39" cy="56" rx="8" ry="4"/></g>
      </svg>
      <span v-if="rescued" class="heart" aria-hidden="true">♥</span>
    </div>
    <div class="flight-info" aria-live="polite" :class="{ missed:phase==='retry'&&!guided, rescued }">
      <strong>{{ formula }}</strong>
      <span>{{ message }}</span>
    </div>
    <div class="adjustments">
      <div v-for="row in rows" :key="row" class="adjust" :class="{ vent: row==='down' }">
        <span v-if="row==='up'">点火 ↑{{ flight.lift }} 米/次</span>
        <span v-else>放气 ↓{{ flight.vent }} 米/次</span>
        <button type="button" :data-balloon-minus="row" :aria-label="row==='up'?'少点火一次':'少放气一次'"
          :disabled="locked||!controls[row]" @click="change(row,-1)">−</button>
        <b>{{ controls[row] }} 次</b>
        <button type="button" :data-balloon-plus="row" :aria-label="row==='up'?'多点火一次':'多放气一次'"
          :disabled="locked||controls[row]>=limits[row]" @click="change(row,1)">+</button>
      </div>
    </div>
    <div class="flight-controls">
      <button type="button" class="soft" data-balloon-reset :disabled="locked" @click="reset">重来</button>
      <button type="button" class="help-btn" data-balloon-hint :disabled="locked" :aria-pressed="guided" @click="guided=!guided">提示</button>
      <button type="button" class="primary" data-balloon-fly :disabled="locked||!controls.up" @click="fly">{{ rescued?'接到啦':locked?'飞行中':'试飞' }}</button>
    </div>
  </div>
</template>

<style scoped>
.rescue{display:grid;gap:10px;padding:14px 18px 20px;font-variant-numeric:tabular-nums;container-type:inline-size}
.sky{position:relative;isolation:isolate;overflow:hidden;border-radius:17px;background:linear-gradient(#39b8e6,#b2eee9 65%,#fff8c1);border:2px solid #175a72;height:clamp(218px,51cqw,260px)}
.sky::before{content:'';position:absolute;left:64%;top:20%;height:20%;aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%);background:#fffdcf;box-shadow:0 0 0 9px #fffde145}
.scenery,.level-line{position:absolute;inset:0;width:100%;height:100%}
.drift{animation:rescue-breeze 9s alternate ease-in-out infinite}
.level-line{top:48%;width:74%;height:0;border-top:2px dashed #fff9a8;filter:drop-shadow(0 1px 1px #896331)}
.sky span{position:absolute;font-size:clamp(13px,3.4cqw,16px);font-weight:800;padding:4px 8px;border-radius:10px;line-height:1.3;white-space:nowrap}
.nameplate,.wind,.origin{background:#064366df;color:white;left:8px;top:8px}
.wind{left:auto;right:8px;background:#20518d}
.origin{top:auto;bottom:5px}
.destination{top:56%;right:5px;background:#fff1a6;color:#623613;border:2px solid #914922;box-shadow:0 2px #874223}
.readout{left:8px;transform:translateY(-50%);background:#fffbe5;color:#075567;border:2px solid #175b7a}
.readout,.airship{transition:top .7s ease-in-out,left .7s ease-in-out}
.airship{position:absolute;height:37%;transform:translate(-50%,-94%);filter:drop-shadow(0 3px 2px #104b7544)}
.airship svg{display:block;height:100%;width:auto;overflow:visible}
.float{animation:rescue-sway 2.3s ease-in-out infinite alternate;transform-origin:50% 95%}
.kitten{position:absolute;width:clamp(35px,10cqw,52px);top:48%;left:81%;transform:translate(-50%,-100%);overflow:visible}
.rescued .kitten{animation:rescue-jump .58s ease-out forwards}
.sky .heart{font-size:24px;left:71%;top:29%;color:#fb543e;paint-order:stroke fill;-webkit-text-stroke:3px #fff8bd;animation:rescue-heart .6s .34s ease-out both}
.flight-info{display:grid;gap:2px;min-height:66px;text-align:center;align-content:center;padding:8px 10px;border-radius:14px;background:#e4f3ef;color:#145763;line-height:1.45;font-size:14px}
.flight-info strong{font:800 clamp(15px,4.4cqw,19px)/1.3 Arial,sans-serif}
.flight-info.missed{background:#ffebd6;color:#813d21}.flight-info.rescued{background:#d5f4d2;color:#075747}
.adjustments{display:grid;gap:7px}
.adjust{display:grid;grid-template-columns:1fr 43px 54px 43px;align-items:center;text-align:center;gap:4px;padding:4px 10px 6px;border-radius:14px;background:#ffefda;color:#96411c;font-weight:800}
.adjust.vent{background:#dff2ff;color:#0d6286}
.adjust span{text-align:left;padding-left:6px;font-size:clamp(14px,4.4cqw,17px)}
.adjust b{font-size:18px}
.adjust button{color:inherit;border-radius:11px;background:white;border:2px solid currentColor;box-shadow:0 2px currentColor;min-height:41px;font-size:25px;line-height:1}
.adjust button:disabled{opacity:.45}
.flight-controls{display:flex;gap:8px;align-items:end}
.flight-controls button{flex:1;padding:0 4px;min-height:44px;font-size:16px}
.flight-controls .primary{flex:1.6}
.flight-controls .help-btn[aria-pressed=true]{background:#ffdc76}
@keyframes rescue-sway{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
@keyframes rescue-breeze{from{transform:translateX(-8px)}to{transform:translateX(26px)}}
@keyframes rescue-jump{50%{left:73%;top:33%}100%{left:64%;top:48%;transform:translate(-50%,-84%) scale(.58)}}
@keyframes rescue-heart{from{opacity:0;transform:translateY(20px) scale(.5)}to{opacity:1;transform:translateY(-18px)}}
@media(max-width:410px){
  .rescue{padding:10px 9px 17px}
  .adjust{padding:4px 6px 6px;grid-template-columns:1fr 42px 44px 42px}
  .adjust span{padding:0}
}
@media(orientation:portrait) and (max-height:630px){
  .rescue{gap:6px;padding-block:6px 13px}
  .sky{height:clamp(155px,100dvh - 400px,213px)}
  .flight-info{padding:4px 5px;min-height:54px;font-size:13px}
  .adjustments{gap:5px}
}
@media(orientation:landscape) and (min-width:520px) and (max-height:520px){
  .rescue{grid-template-columns:minmax(0,1fr) clamp(222px,43%,243px);grid-template-rows:1fr auto auto;padding:10px 11px 15px;gap:9px}
  .sky{grid-row:1/4;height:100%;min-height:clamp(218px,100dvh - 100px,279px)}
  .sky span:not(.heart){font-size:13px}
  .kitten{width:42px}
  .flight-info{font-size:13px;padding:5px;line-height:1.35}
  .flight-info strong{font-size:15px}
  .adjust{padding:3px 5px 5px;grid-template-columns:1fr 37px 36px 37px;gap:2px}
  .adjust span{padding:0;font-size:13px;white-space:nowrap}
  .adjust button{min-height:37px}
  .adjust b{font-size:15px}
  .flight-controls button{font-size:15px;min-height:41px}
}
@media(orientation:landscape) and (max-height:345px){
  .rescue{gap:6px;padding-block:7px 11px}
  .adjustments{gap:5px}
  .flight-info{min-height:60px}
}
@media(prefers-reduced-motion:reduce){
  .rescued .kitten{left:64%;top:48%;transform:translate(-50%,-84%) scale(.58)}
}
</style>
