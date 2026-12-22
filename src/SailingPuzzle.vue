<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { canSail, chartHint, makeVoyage } from './sailing'

const props = defineProps<{ seed: number; sailed: 0|1 }>()
const emit = defineEmits<{ solved: []; ping: []; checkpoint: [] }>()
const round = ref<0 | 1>(props.sailed)
const voyage = computed(() => makeVoyage(props.seed, round.value))
const legs = computed(() => voyage.value.legs)
const path = ref<number[]>([])
const steps = computed(() => path.value.map((row, i) => legs.value[i][row]!))
const total = computed(() => steps.value.reduce((a, b) => a + b, 0))
const left = computed(() => voyage.value.target - total.value)
const last = computed(() => path.value.at(-1) ?? 1)
const full = computed(() => path.value.length === legs.value.length)
const success = computed(() => full.value && !left.value)
const stuck = computed(() => !success.value && (left.value <= 0 || full.value))
const hint = ref(false)
const tip = computed(() => chartHint(voyage.value, path.value))
const moving = ref(false)
const docked = ref(false)
const locked = computed(() => moving.value || docked.value)
const names = ['上', '中', '下']
let timer: number | undefined

// 航图坐标、浮标热区和船使用同一组百分比坐标，横竖屏切换时仍然对齐。
const x = (col: number) => 9 + (col + 1) * 82 / (legs.value.length + 1)
const y = (row: number) => 25 + 29 * row
const at = (col: number, row: number) => ({ left: x(col) + '%', top: y(row) + '%' })
const buoys = computed(() => legs.value.flatMap((column, col) =>
  column.map((value, row) => ({ col, row, value, pos: at(col, row) }))))
const edges = computed(() => {
  const list = []
  for (const { col, row, value } of buoys.value) {
    if (value == null) continue
    for (let prev = 0; prev < 3; prev++) {
      const exists = col ? legs.value[col - 1][prev] != null : prev === 1
      if (exists && canSail(legs.value, col, prev, row)) {
        list.push({ x1: x(col - 1), y1: y(prev), x2: x(col), y2: y(row),
          active: path.value.length === col && last.value === prev && !stuck.value })
      }
    }
  }
  return list
})
const track = computed(() => {
  const points = [[x(-1), y(1)], ...path.value.map((row, col) => [x(col), y(row)])]
  if (docked.value) points.push([x(legs.value.length), y(1)])
  return points.map(p => p.join(',')).join(' ')
})
const canPick = (col: number, row: number) => !stuck.value &&
  col === path.value.length && canSail(legs.value, col, last.value, row)
const suggested = (col: number, row: number) => hint.value && !tip.value.undo &&
  col === path.value.length && tip.value.row === row
const guidance = computed(() => {
  if (success.value) return round.value === 0 ? '里程刚好！下一航次多一段路。' : '精准靠岸，两条航线都畅通啦！'
  if (hint.value) {
    const { undo, row } = tip.value
    if (undo) return '这条路线无法正好到达。先撤回 ' + undo + ' 步，再看金色标记。'
    if (row != null) return '试试' + names[row] + '排的 ' + legs.value[path.value.length][row] + '，再算算还需要多少海里。'
  }
  if (left.value < 0) return '多航行了 ' + -left.value + ' 海里，撤回一步，试试更短的路。'
  if (full.value) return '还少 ' + left.value + ' 海里，撤回一步，试试更长的路。'
  if (!left.value) return '还没到最后一列，里程提前用完了。撤回一步试试。'
  return '沿虚线向右，每列选一个亮起的浮标，正好凑到目标里程。'
})

function sail(col: number, row: number) {
  if (locked.value || !canPick(col, row)) return
  hint.value = false
  moving.value = true
  path.value.push(row)
  emit('ping')
  timer = window.setTimeout(() => {
    if (!success.value) {
      moving.value = false
      return
    }
    docked.value = true
    if (round.value === 0) emit('checkpoint')
    timer = window.setTimeout(() => {
      moving.value = false
      if (round.value === 1) emit('solved')
    }, 400)
  }, 320)
}
function back() {
  if (locked.value || !path.value.length) return
  path.value.pop()
  emit('ping')
}
function restart() {
  window.clearTimeout(timer)
  moving.value = docked.value = hint.value = false
  path.value = []
}
function next() {
  if (!docked.value || moving.value || round.value !== 0) return
  restart()
  round.value = 1
  emit('ping')
}
watch(() => props.seed, () => { restart(); round.value = props.sailed })
onBeforeUnmount(() => window.clearTimeout(timer))
</script>

<template>
  <div class="sailing">
    <div class="voyage">
      <span>航次 {{ round + 1 }} / 2</span>
      <strong>目标 <b>{{ voyage.target }}</b> 海里</strong>
      <span class="remaining" :class="{ excess: left < 0 }">
        {{ left < 0 ? '超出' : left > 0 ? '还差' : '刚好' }}
        <b v-if="left">{{ Math.abs(left) }}</b>
      </span>
    </div>
    <div class="sea" role="group" aria-label="航海图，数字代表每段海里数，不能穿过礁石">
      <svg class="seascape" viewBox="0 0 540 268" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="tide-sea" x1="0" y1="0" x2=".3" y2="1">
            <stop stop-color="#23c6c4"/><stop offset=".49" stop-color="#1796bc"/><stop offset="1" stop-color="#106ea3"/>
          </linearGradient>
          <pattern id="tide-waves" width="103" height="64" patternUnits="userSpaceOnUse">
            <path d="M4 20q5 4 11 0t12 0m37 23q7 4 12 0m-49 9h8" fill="none" stroke="#bafafa" stroke-width="2" stroke-linecap="round" opacity=".39"/>
            <path d="M36 23h12m20-7h21m-64 23h10" stroke="#11669f" stroke-width="2" opacity=".2"/>
          </pattern>
          <g id="tide-coral" stroke-linecap="round" fill="none">
            <path d="M0 0Q-6-12-2-28M-2-13Q9-14 8-24M-3-9Q-16-12-14-21M-8-12Q-10-14-8-26" stroke="#955256" stroke-width="7"/>
            <path d="M0 0Q-6-12-2-28M-2-13Q9-14 8-24M-3-9Q-16-12-14-21M-8-12Q-10-14-8-26" stroke="#ff8d71" stroke-width="4"/>
          </g>
        </defs>
        <path fill="url(#tide-sea)" d="M0 0h540v268H0Z"/>
        <path fill="url(#tide-waves)" d="M0 0h540v268H0Z"/>
        <g fill="#70f8dc" opacity=".27">
          <path d="M0 0h187Q151 6 136 20T74 40Q62 64 22 69L0 99Z"/>
          <path d="M540 29Q472 30 451 77T428 170Q396 245 327 268H540Z"/>
          <path d="M0 175Q84 171 82 224Q97 251 162 268H0Z"/>
        </g>
        <g fill="#ffe198" stroke="#c5fbeb" stroke-width="6">
          <path d="M-6-5H102Q71 10 48 8Q41 31 25 26Q19 49-6 58Z"/>
          <path d="M545 77Q504 86 504 120Q462 118 472 142Q454 160 493 172Q493 198 545 195Z"/>
          <path d="M-6 85Q28 105 24 124Q44 147 18 163Q20 184-6 192Z"/>
          <path d="M540 233Q518 225 494 246Q462 240 439 268H540Z"/>
        </g>
        <g stroke="#844a25" fill="#ce8540" stroke-width="2" stroke-linejoin="round">
          <path d="M0 135h61v19H0" />
          <path d="M9 135v19m12-19v19m13-19v19m13-19v19" stroke-width="1.4"/>
          <path d="M5 138h52" stroke="#ffdf7d"/>
          <circle cx="57" cy="135" r="4"/><circle cx="57" cy="154" r="4"/>
        </g>
        <g stroke="#30785e" fill="#96da63" stroke-width="2">
          <path d="M0 30Q17 37 20 15Q51 24 53 0H0Z"/>
          <path d="M540 214Q532 230 525 230Q498 224 495 263L481 268H540Z"/>
        </g>
        <g fill="#fffac6">
          <path d="M214 17l2 6 5 1-5 2-2 6-2-6-5-2 5-1ZM396 228l1 5 6 1-6 2-1 4-2-4-5-2 5-1ZM49 73l2 5 4 1-4 1-2 5-1-5-5-1 5-1Z"/>
        </g>
        <use href="#tide-coral" transform="translate(37 271) scale(1.4)"/>
        <use href="#tide-coral" transform="translate(73 271) scale(.84)"/>
        <use href="#tide-coral" transform="translate(516 18) scale(1 -1)"/>
        <g fill="#ffe295" stroke="#b97c4e" stroke-width="1.6">
          <path d="M34 5l7 3 5-4-1 7 5 4-7 1-2 6-3-6-7-1 5-4Z"/>
        </g>
      </svg>
      <svg class="seascape trails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line v-for="(line, k) in edges" :key="k" :x1="line.x1" :x2="line.x2" :y1="line.y1"
          :y2="line.y2" :class="{ reachable: line.active }"/>
        <line v-for="row in [0,1,2]" :key="'end'+row" :x1="x(legs.length-1)" :x2="x(legs.length)"
          :y1="y(row)" :y2="y(1)"/>
        <polyline :points="track" fill="none" stroke="#ffe371" stroke-width="4" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      </svg>
      <span class="dock-name" :style="at(-1,1)">出发</span>
      <div class="harbor" :style="at(legs.length,1)" aria-hidden="true">
        <svg viewBox="0 0 52 66" fill="#fff8de" stroke="#543932" stroke-width="2.3" stroke-linejoin="round">
          <path d="M7 63l6-8 8-5 22 5 6 8Z" fill="#62b764" stroke="#166654"/>
          <path d="M16 58l4-35h13l5 35Z"/>
          <path d="M18 38l1-10h15l2 10ZM16 57l1-10h20l1 10Z" stroke="none" fill="#ec5433"/>
          <path d="M20 10h13v12H20Z" :fill="docked ? '#fff179' : '#8ecce4'"/>
          <path d="M16 12L26 3l11 9ZM16 22h22v4H16Z" fill="#ef5938"/>
          <path d="M24 58v-5q3-6 6 0v5Z" fill="#693637"/>
          <circle v-if="docked" cx="26" cy="17" r="15" fill="#fffa8e" opacity=".65" stroke="none"/>
        </svg>
      </div>
      <span class="dock-name" :style="at(legs.length,1)">终点</span>
      <template v-for="{col,row,value,pos} in buoys" :key="col+'-'+row">
        <svg v-if="value === null" class="reef" :style="pos" viewBox="0 0 60 48" aria-label="礁石">
          <ellipse cx="30" cy="36" rx="28" ry="9" fill="#80e5db"/>
          <g fill="#766c75" stroke="#3b4055" stroke-width="2.6" stroke-linejoin="round">
            <path d="M11 35L18 13 29 4 39 16 41 26 52 36 33 41Z"/>
            <path d="M6 36L14 24 20 22 27 37Z"/>
            <path d="M32 40L39 26 47 22 56 35Z"/>
          </g>
          <path d="M19 14L28 7 25 23 35 32 20 28ZM40 27L46 24 42 34Z" fill="#b6a79c"/>
          <path d="M2 36q7 5 17 3m17 2q12 0 21-6" stroke="#effff6" stroke-width="3" stroke-linecap="round" fill="none"/>
        </svg>
        <button v-else type="button" :style="pos" class="buoy"
          :class="{ lit: canPick(col,row), chosen: path[col] === row, suggest: suggested(col,row) }"
          :aria-label="'第'+(col+1)+'列'+names[row]+'排，'+value+' 海里'"
          :data-leg="col" :data-lane="row" :data-sail-hint="suggested(col,row)"
          :disabled="locked || !canPick(col,row)" @click="sail(col,row)">
          <span>{{ value }}</span>
        </button>
      </template>
      <div class="boat" :class="{ traveling: moving }" aria-hidden="true"
        :style="docked ? at(legs.length,1) : at(path.length-1,last)">
        <svg viewBox="0 0 54 51" stroke="#583522" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M26 37V3" fill="none"/>
          <path d="M26 3L41 6 26 10Z" fill="#ee4c29" stroke-width="2"/>
          <path d="M22 9Q9 20 6 32H22ZM30 12Q38 26 49 32H30Z" fill="#fffad7"/>
          <path d="M11 24L21 19V24L9 29ZM31 24L40 30H31Z" fill="#ff7640" stroke="none"/>
          <path d="M4 36H50L40 46H13Z" fill="#ffa633"/>
          <path d="M11 40H42" stroke="#fff0a3"/>
          <path d="M2 46q8 4 15 0t15 0t17 0" stroke="#d2ffff" fill="none"/>
        </svg>
      </div>
    </div>
    <div class="ledger" aria-live="polite" :class="{ error: stuck, clear: success }">
      <strong :class="{long:steps.length === 4}">{{ steps.length > 1 ? steps.join(' + ') : '已航' }} <span>{{ steps.length > 1 ? '= ' : '' }}{{ total }} 海里</span></strong>
      <span>{{ guidance }}</span>
    </div>
    <div class="helm">
      <button v-if="success" type="button" class="primary" :disabled="moving || round === 1" @click="next">
        {{ moving ? '正在靠岸…' : round === 0 ? '下一航次' : '已送达' }}
      </button>
      <template v-else>
        <button type="button" class="soft" :disabled="locked || !path.length" @click="back">撤回一步</button>
        <button type="button" class="soft" :disabled="locked || !path.length" @click="restart">重试</button>
        <button type="button" class="help-btn" :disabled="locked" :aria-pressed="hint" @click="hint = !hint">提示</button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.sailing{display:grid;gap:11px;padding:15px 18px 21px;container-type:inline-size}
.voyage,.helm{display:flex;align-items:center;gap:8px;justify-content:space-between}
.voyage{font-size:clamp(13px,3.8cqw,16px);font-weight:800;font-variant-numeric:tabular-nums}
.voyage span:first-child{background:#d8f3e5;color:#086d6b;border-radius:17px;padding:5px 10px}
.voyage b{font-size:1.33em}
.remaining{color:#0a7169}.remaining.excess{color:#a63925}
.sea{position:relative;isolation:isolate;border:2px solid #195d76;border-radius:17px;overflow:hidden;background:#219cbc;width:100%;height:clamp(244px,55cqw,278px)}
.seascape{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.trails line{stroke:#e0ffff;stroke-dasharray:3 6;stroke-width:2;stroke-linecap:round;opacity:.6;vector-effect:non-scaling-stroke}
.trails .reachable{stroke:#fff6a7;stroke-dasharray:5 6;stroke-width:3;opacity:1}
.dock-name,.harbor,.boat,.reef,.buoy{position:absolute;transform:translate(-50%,-50%)}
.buoy{height:46px;width:46px;display:grid;place-items:center;border-radius:50%;font-family:Arial,sans-serif}
.buoy span{display:grid;place-items:center;background:#e3f7f0;color:#1a4861;font-weight:900;font-size:clamp(16px,4.5cqw,19px);width:clamp(32px,9cqw,39px);aspect-ratio:1;border-radius:50%;box-shadow:0 2px #287692,0 3px #d8ffff,inset 0 -3px #b0dfdc;border:2px solid #176382}
.buoy.lit span{background:#ffed97;border-color:#8c4816;color:#613112;box-shadow:inset 0 -3px #ffc53d,0 2px #9b4b0d,0 0 0 3px #fff3b8,0 4px 10px #224e85}
.buoy.chosen span{color:#fff;border-color:#103955;background:#07736d;box-shadow:0 0 0 2px #ffe371}
.buoy.suggest span{background:#ffba25;box-shadow:0 0 0 3px #fffceb,0 0 0 5px #e97f14}
.buoy.suggest::before{content:"▼";position:absolute;bottom:91%;font-size:20px;line-height:1;color:#fff4a2;-webkit-text-stroke:1.5px #944a1c;animation:bounce .85s infinite alternate}
.dock-name{font-weight:900;color:#e7fffa;margin-top:28px;text-align:center;white-space:nowrap;border-radius:13px;background:#08445bda;padding:2px 6px;font-size:clamp(12px,3cqw,14px)}
.harbor{width:clamp(32px,10cqw,49px);margin-top:-10px}
.reef{width:clamp(42px,11cqw,57px)}
.boat{pointer-events:none;width:clamp(32px,7cqw,38px);margin-top:clamp(-38px,-7.5cqw,-33px);transition:top .3s ease-in-out,left .3s ease-in-out;filter:drop-shadow(0 2px 1px #00456370)}
.boat svg,.harbor svg{display:block;width:100%;height:auto}
.boat svg{animation:rock 2.1s ease-in-out infinite alternate;transform-origin:50% 90%}
.boat.traveling svg{animation-duration:.3s}
.ledger{display:grid;align-content:center;gap:2px;text-align:center;color:#155567;background:#e4f3ef;border-radius:14px;padding:9px 12px;line-height:1.5;font-size:14px;min-height:68px}
.ledger strong{font:900 clamp(16px,4.6cqw,19px)/1.35 Arial,sans-serif}
.ledger.clear{background:#d5f4d2;color:#095b45}
.ledger.error{background:#ffebd5;color:#974221}
.helm button{flex:1;min-height:44px;padding:0 4px;font-size:clamp(14px,4cqw,16px)}
.helm .help-btn[aria-pressed=true]{background:#ffdc76}
@keyframes rock{from{rotate:-4deg}to{rotate:4deg}}
@keyframes bounce{to{translate:0 -4px}}
@media(max-width:400px){.sailing{padding:11px 9px 18px}}
@media (orientation:landscape) and (min-width:520px) and (max-height:520px){
  .sailing{
    grid-template-columns:minmax(0,1fr) clamp(178px,36%,200px);
    grid-template-rows:auto 1fr auto;
    gap:10px 12px;
    padding:12px 12px 15px
  }
  .sea{grid-column:1;grid-row:1/4;container-type:inline-size;height:100%;min-height:clamp(224px,100dvh - 96px,280px)}
  .voyage,.ledger,.helm{grid-column:2}
  .voyage{display:grid;grid-template-columns:1fr auto;gap:8px 6px;font-size:14px}
  .voyage span:first-child{grid-column:1/-1;justify-self:center;padding:4px 16px}
  .voyage strong,.remaining{white-space:nowrap}
  .ledger{padding:7px 9px;gap:7px;line-height:1.45;text-wrap:balance}
  .ledger strong{font-size:16px}
  .ledger strong span{white-space:nowrap}
  .ledger strong.long span{display:block}
  .helm{gap:6px}
  .helm button{font-size:14px;padding:0 2px;border-radius:11px;white-space:nowrap}
  .helm .soft:first-child{flex:1.48}
}
@media (orientation:landscape) and (min-width:520px) and (max-height:345px){
  .sailing{gap:6px 10px;padding:8px 10px 12px}
  .voyage{row-gap:3px}
  .ledger{font-size:13px;gap:4px;padding:5px 8px}
  .boat{width:29px;margin-top:-31px}
}
@media(prefers-reduced-motion:reduce){.boat,.boat svg,.buoy.suggest::before{transition:none;animation:none}}
</style>
