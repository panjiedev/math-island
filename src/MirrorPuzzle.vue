<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { clue, cols, makeBoard, rows, stages, trace } from './mirror'
import type { Cell } from './mirror'

const props = defineProps<{seed:number; completed:0|1|2}>()
const emit = defineEmits<{ solved:[]; ping:[]; checkpoint:[n:1|2] }>()
const uid = useId()
const link = (key:string) => '#' + uid + key
const paint = (key:string) => 'url(' + link(key) + ')'
const names = ['月牙浅滩','回声珊瑚礁','交错星湾']
const stage = ref<number>(props.completed)
const board = ref(makeBoard(props.seed,stage.value))
const steps = ref(0)
const guided = ref(false)
const beam = computed(() => trace(board.value))
const lit = computed(() => beam.value.stop === 'lit')
const hint = computed(() => guided.value && !lit.value ? clue(board.value) : null)
const last = computed(() => stage.value === stages - 1)
const message = computed(() => {
  if (lit.value) return last.value ? '三颗星石都亮了！' : '星石亮了，继续向前吧！'
  if (hint.value) return '转动圈里的镜子，让光向' + hint.value.dir + '走。'
  if (!steps.value) return ['看着金光，每面镜子都能让它拐个直角。','光碰到礁石就停。试着从星石往回找。','光线可以交叉，只有镜子能改变方向。'][stage.value]
  if (beam.value.stop === 'rock') return '礁石挡住了光，试试另一个方向。'
  if (beam.value.stop === 'loop') return '光线在绕圈，转一下圈里的镜子。'
  return '光跑出海湾了，再转转蓝镜吧。'
})
const xy = ([x,y]:Cell) => [x*64+32,y*64+32].join(' ')
const points = computed(() => beam.value.path.map(xy).join(' '))
const mirrors = computed(() => board.value.mirrors.map((m,i) => ({...m,i}))
  .sort((a,b) => a.at[1]-b.at[1] || a.at[0]-b.at[0]))
const angle = computed(() => board.value.direction[0] > 0 ? 0 : 180)
let timer: ReturnType<typeof setTimeout> | undefined

function start(n:number) {
  clearTimeout(timer)
  stage.value = n
  board.value = makeBoard(props.seed,n)
  guided.value = false
  steps.value = 0
}
function turn(i:number) {
  if (lit.value) return
  guided.value = false
  const m = board.value.mirrors[i]
  m.slash = !m.slash
  steps.value++
  emit('ping')
  if (!lit.value) return
  if (last.value) timer = setTimeout(() => emit('solved'),650)
  else emit('checkpoint',stage.value===0?1:2)
}
watch(() => props.seed, () => start(props.completed))
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="prism" :data-mirror-stage="stage+1" :data-lit="lit">
    <div class="prism-header">
      <div><b>{{ stage+1 }} / {{ stages }}</b>{{ names[stage] }}</div>
      <span>转动 {{ steps }} 次</span>
    </div>
    <div class="prism-goal">点击蓝镜，让阳光绕过礁石，点亮紫色星石。</div>
    <div class="prism-board">
      <svg viewBox="0 0 384 320" aria-hidden="true" class="prism-svg">
        <defs>
          <linearGradient :id="uid+'sea'" x1="0" y1="0" x2=".2" y2="1">
            <stop stop-color="#24467c"/><stop offset=".56" stop-color="#164565"/><stop offset="1" stop-color="#0e6b7c"/>
          </linearGradient>
          <linearGradient :id="uid+'silver'" x2=".25" y2="1">
            <stop stop-color="#e2fff7"/><stop offset=".46" stop-color="#6fe9fc"/><stop offset="1" stop-color="#259bed"/>
          </linearGradient>
          <radialGradient :id="uid+'shine'">
            <stop stop-color="#fff5a4" stop-opacity=".95"/><stop offset="1" stop-color="#ffd55c" stop-opacity="0"/>
          </radialGradient>
          <pattern :id="uid+'tile'" width="64" height="64" patternUnits="userSpaceOnUse">
            <rect x="2" y="3" width="60" height="60" rx="11" fill="#092e4d" opacity=".52"/>
            <rect x="2" y="2" width="60" height="58" rx="11" fill="#498cbb" opacity=".14" stroke="#6edadf" stroke-width="1.6"/>
            <path d="M4 17Q4 4 16 4H44" stroke="#c1fbff" stroke-opacity=".16" stroke-width="2" fill="none"/>
            <path d="M32 28l4 4-4 4-4-4Z" fill="#8ccee7" opacity=".3"/>
            <circle cx="13" cy="40" r="1.2" fill="#81dbe8" opacity=".2"/>
            <circle cx="46" cy="15" r="1.8" fill="#8fccf3" opacity=".24"/>
          </pattern>
          <g :id="uid+'rock'">
            <ellipse cy="12" rx="24" ry="10" fill="#031c40" opacity=".55"/>
            <path d="M-23 9L-15 -13L-5 -18L9 -15L15 -4L22 2L24 13L12 19H-11Z" fill="#57658b" stroke="#14284c" stroke-width="2.5"/>
            <path d="M-22 9L-13 -11L-5 -16L7 -14L0 -5L-13 -3L-14 10Z" fill="#9aa4cc"/>
            <path d="M-13 10L0 -5L9 -13L14 -3L8 0L2 16H-10Z" fill="#7484ad"/>
            <path d="M-13 10L1 16L9 1L18 4L23 12L12 18H-9ZM0 -5L-7 8L-13 10Z" fill="#37466f"/>
            <path d="M-14 -7L-6 -15L3 -14M9 1L15 -2L19 2" fill="none" stroke="#c1d3df" stroke-width="2"/>
            <path d="M-18 8q-11 -9 -11 -2q0 7 14 8q0 -14 -4 -14q-4 0 1 8M13 -6q-5 -15 0 -16q5 1 3 11q8 -12 11 -8q2 7 -14 13" fill="#4bbcaf" stroke="#163e5b" stroke-width="1.5"/>
            <path d="M-8 18l-4 -9 -3 7 -7 2 7 2 3 6 4 -6 7 -3Z" fill="#ff9f70" stroke="#5b445c" stroke-width="1.4"/>
          </g>
          <g :id="uid+'flash'">
            <path d="M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7" fill="#fff8a5"/>
          </g>
        </defs>
        <rect width="384" height="320" :fill="paint('sea')"/>
        <rect width="384" height="320" :fill="paint('tile')"/>
        <use v-for="(p,i) in board.rocks" :key="'rock'+i" :href="link('rock')" :transform="'translate('+xy(p)+')'"/>
        <g v-for="m in mirrors" :key="'base'+m.i" :transform="'translate('+xy(m.at)+')'">
          <circle cy="3" r="23" fill="#071e3d"/>
          <circle r="23" fill="#193667" :stroke="beam.touched.includes(m.i)?'#ffc352':'#46a9d3'" stroke-width="2.4"/>
          <circle r="18" fill="#285695" stroke="#0a2b52" stroke-width="1.8"/>
          <path d="M-5 -20L0 -24L5 -20L0 -17ZM-5 20L0 24L5 20L0 17Z" fill="#edbd72"/>
          <path v-if="!steps && beam.touched[0]===m.i" d="M-25 -2A24 24 0 0 1 -8 -24l-2 -4 9 4-7 6v-4Q-20 -18 -25 -2" fill="#ffffe8" class="prism-breathe"/>
        </g>
        <g v-if="hint">
          <polyline :points="xy(hint.at)+' '+xy(hint.next)" stroke="#fff5af" stroke-width="4" stroke-dasharray="3 9" fill="none" opacity=".89"/>
          <circle :transform="'translate('+xy(hint.at)+')'" r="28" stroke="#fff8a4" stroke-width="3.6" fill="none" class="prism-breathe"/>
        </g>
        <g fill="none">
          <polyline :points="points" stroke="#ffb01b" stroke-width="14" opacity=".28"/>
          <polyline :points="points" stroke="#ffb12d" stroke-width="6"/>
          <polyline :points="points" stroke="#fff297" stroke-width="3.5"/>
          <polyline :points="points" stroke="#fffff7" stroke-width="3.5" stroke-dasharray="4 17" class="prism-rays"/>
        </g>
        <g v-for="m in mirrors" :key="'m'+m.i" :transform="'translate('+xy(m.at)+')'">
          <g class="prism-turn" :style="{transform:'rotate('+(m.slash?-45:45)+'deg)'}">
            <rect x="-24" y="-6" width="48" height="12" rx="4" fill="#1053ac" stroke="#0a2444" stroke-width="2"/>
            <rect x="-22" y="-5" width="44" height="9" rx="3" :fill="paint('silver')" stroke="#a8ffff" stroke-width="1.6"/>
            <path d="M-12 3L-7 -4H-2L-7 3ZM-5 3L0 -4H2L-3 3Z" fill="#f8fcff"/>
            <path d="M-22 -5V5M22 -5V5" stroke="#ffe799" stroke-width="3"/>
          </g>
          <use v-if="beam.touched.includes(m.i)" :href="link('flash')"/>
        </g>
        <g :transform="'translate('+xy(board.source)+') rotate('+angle+')'">
          <circle r="30" :fill="paint('shine')"/>
          <circle r="22" fill="#7d461e" stroke="#132c45" stroke-width="2"/>
          <circle r="20" fill="#ffcf5d" stroke="#fff3ac" stroke-width="1.6"/>
          <path d="M15 -11L29 0L15 11Z" fill="#fff391" stroke="#c07a2a" stroke-width="2"/>
          <circle r="16" fill="#ec7a30"/>
          <path v-for="n in 8" :key="n" d="M0 -14v3" :transform="'rotate('+n*45+')'" stroke="#fff8a7" stroke-width="2.5"/>
          <circle r="8" fill="#fff4a4" stroke="#fffefa" stroke-width="2"/>
        </g>
        <g :transform="'translate('+xy(board.target)+')'">
          <circle v-if="lit" r="43" :fill="paint('shine')"/>
          <path d="M0 -26L18 -18L26 0L18 18L0 26L-18 18L-26 0L-18 -18Z" fill="#724a86" stroke="#192d4d" stroke-width="2"/>
          <circle r="20" fill="#452976" stroke="#c6a0ed" stroke-width="1.8"/>
          <path d="M0 -21L6 -8L21 -6L10 4L13 18L0 11L-13 18L-10 4L-21 -6L-6 -8Z" :fill="lit?'#ffdf65':'#ba82ff'" :stroke="lit?'#ffffa7':'#f5d9ff'" stroke-width="2.2"/>
          <path d="M0 -18L1 0L-8 4L-18 -5L-5 -6ZM3 0L8 4L12 15L0 9Z" :fill="lit?'#fffbd2':'#e3baff'"/>
          <g v-if="lit" class="prism-breathe">
            <use :href="link('flash')" x="-21" y="-18"/><use :href="link('flash')" x="20" y="21"/><use :href="link('flash')" x="22" y="-18"/>
          </g>
        </g>
        <g v-if="!lit" :transform="'translate('+xy(beam.path[beam.path.length-1])+')'">
          <circle r="12" :fill="paint('shine')"/><use :href="link('flash')"/>
        </g>
      </svg>
      <button v-for="m in mirrors" :key="stage+'-'+m.i" type="button" class="prism-mirror"
        :data-mirror-turn="m.i" :class="{guided:hint?.index===m.i}"
        :aria-label="'第'+(m.at[1]+1)+'行第'+(m.at[0]+1)+'列蓝镜，'+(m.slash?'右高':'左高')+'，点击旋转'"
        :style="{left:(m.at[0]*100/cols)+'%',top:(m.at[1]*100/rows)+'%'}"
        :disabled="lit" @click="turn(m.i)"></button>
    </div>
    <div class="prism-note" role="status" :class="{success:lit,guide:hint}">{{ message }}</div>
    <div class="prism-tools" v-if="!lit">
      <button type="button" data-mirror-reset @click="start(stage)">
        <svg viewBox="0 0 24 24"><path d="M4 9a8.5 8.5 0 1 1 0 7m0-13v6h6"/></svg>本阵重来
      </button>
      <button type="button" data-mirror-hint @click="guided=!guided">
        <svg viewBox="0 0 24 24"><path d="M9 18v-2C1 9 7 3 12 3s11 6 3 13v2Zm1 3h4"/></svg>{{ guided?'收起提示':'提示一步' }}
      </button>
    </div>
    <div v-else class="prism-tools">
      <button type="button" class="prism-go" data-mirror-next :disabled="last" @click="start(stage+1)">{{ last?'宝藏开启中…':'下一阵 →' }}</button>
    </div>
  </div>
</template>

<style scoped>
.prism{display:grid;grid-template-columns:minmax(0,1fr);gap:9px;justify-items:center;color:#173f55;text-align:center}
.prism-header{display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;max-width:448px;font-size:16px;font-weight:900}
.prism-header b{display:inline-block;padding:4px 10px;color:#fff9e5;background:#1b5772;border-radius:10px;margin-right:8px;font-size:14px}
.prism-header span{font-size:13px;color:#486777;font-weight:700}
.prism-goal,.prism-note{font-size:14px;line-height:1.48;font-weight:750;text-wrap:balance}
.prism-note{color:#526877}
.prism-note.success{color:#057659}.prism-note.guide{color:#a05119}
.prism-board{width:min(100%,438px);position:relative;aspect-ratio:6/5;border-radius:18px;box-shadow:0 3px #0f3551,0 5px 0 2px #e2c28b;overflow:hidden;margin-bottom:5px}
.prism-svg{display:block;width:100%;height:100%;stroke-linecap:round;stroke-linejoin:round}
.prism button.prism-mirror{position:absolute;width:16.66666667%;height:20%;padding:0;opacity:1;border:none;background:none;outline-offset:-5px;border-radius:18%;translate:none;touch-action:manipulation}
.prism button.prism-mirror:hover:not(:disabled){background:#92ecff25;translate:none}
.prism button.prism-mirror:active:not(:disabled){background:#ffffab33;translate:none}
.prism button.prism-mirror:focus-visible{outline:3px dashed #f4fbff}
.prism-turn{transition:transform .23s cubic-bezier(.48,0,.22,1.35)}
.prism-rays{animation:prism-flow 1s linear infinite}
.prism-breathe{animation:prism-light 1.1s ease-in-out infinite alternate}
@keyframes prism-flow{to{stroke-dashoffset:-42}}
@keyframes prism-light{to{opacity:.48}}
.prism-tools{display:flex;width:100%;max-width:438px;gap:12px}
.prism-tools button{display:flex;align-items:center;justify-content:center;gap:4px;min-height:44px;flex:1;font-size:15px;color:#1e5960;background:#e0f5ec;border:2px solid #4d928e;border-radius:14px;box-shadow:0 3px #317675}
.prism-tools button[data-mirror-hint]{background:#ffe59b;box-shadow:0 3px #a87430;color:#7c430e;border-color:#efa949}
.prism-tools button.prism-go{color:#fff;background:#108776;box-shadow:0 3px #075557;border-color:#0c756e}
.prism-tools svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
@media (max-height:680px){.prism-board{max-width:360px}.prism{gap:7px}}
@media (max-height:520px) and (orientation:landscape) and (min-width:480px){
  /* Reserve space for the dialog title, board shadow and phone viewport margins. */
  .prism{
    padding:10px 14px 16px;
    grid-template-columns:min(60%,calc(120dvh - 116px)) minmax(0,1fr);
    grid-template-rows:repeat(4,auto);
    align-items:center;
    gap:8px 14px;
  }
  .prism-board{grid-area:1/1/5/2;width:100%;margin:0}
  .prism-header,.prism-goal,.prism-note,.prism-tools{grid-column:2;width:100%}
  .prism-header{font-size:14px;gap:3px;flex-wrap:wrap}
  .prism-header b{margin-right:6px;padding:4px 7px;font-size:13px}
  .prism-header span{font-size:12px}
  .prism-goal,.prism-note{font-size:14px;line-height:1.45;text-align:left;text-wrap:pretty}
  .prism-note{display:grid;align-items:center;min-height:57px;padding:7px 9px;border-radius:12px;background:#e0f2ea;color:#245d64}
  .prism-note.guide{background:#fff0be}
  .prism-tools{flex-direction:column;gap:10px;min-height:98px;justify-content:center}
  .prism-tools button{flex:none}
}
@media (max-height:362px) and (orientation:landscape) and (min-width:480px){
  .prism{row-gap:5px;column-gap:10px}
  .prism-goal,.prism-note{font-size:13px}
  .prism-tools{min-height:44px;flex-direction:row;gap:6px}
  .prism-tools button{flex:1;font-size:13px;gap:3px}
  .prism-tools svg{width:16px;height:16px}
}
@media (prefers-reduced-motion:reduce){.prism-turn{transition:none}.prism-rays,.prism-breathe{animation:none}}
</style>
