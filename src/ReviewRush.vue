<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import Icon from './Icon.vue'
import Sprout from './Sprout.vue'
import StepGuide from './StepGuide.vue'
import MathArt from './MathArt.vue'
import type {Mistake, Save} from './progress'
import type {play} from './sound'
import {makeRush, practiceList, remaining, startClock, updateClock, type Action, type Duration, type Outcome} from './rush'
import {sources} from './training'

const props = defineProps<{save:Save}>()
const emit = defineEmits<{
  back:[]; practice:[mistake:Mistake]; tone:[type:Parameters<typeof play>[0]]; solved:[independent:boolean]
}>()
const seed = () => Math.floor(Math.random()*0x100000000)
const waves = ref(makeRush(sources(props.save),seed()))
const index = ref(-1)
const current = computed(() => waves.value[index.value])
const guide = ref<InstanceType<typeof StepGuide>>()
const results = ref<Outcome[]>([])
const earned = (o:Outcome) => o==='clean' || o==='hinted'
const stars = computed(() => results.value.filter(earned).length)
const clean = computed(() => results.value.filter(r=>r==='clean').length)
const practice = computed(() => practiceList(waves.value,results.value))
const seconds = ref<Duration>(60)
const now = ref(0)
const clock = ref(startClock(seconds.value,0))
const left = computed(() => remaining(clock.value,now.value))
const active = computed(() => !!current.value && clock.value.since!==null)
const heading = {
  clean:'独立答对，捞到一颗星！', hinted:'借助提示，捞到一颗星！',
  miss:'看看这道题怎么算', timeout:'时间到啦，慢慢看做法'
}
const root = ref<HTMLElement>()
const nextButton = ref<HTMLButtonElement>()
function toTop() {
  nextTick(() => { const dialog=root.value?.closest('dialog'); if (dialog) dialog.scrollTop=0 })
}
function advance() {
  if (index.value!==results.value.length-1 || !waves.value.length) return
  index.value++
  toTop()
  if (!current.value) { emit('tone',stars.value?'win':'move'); return }
  now.value = performance.now()
  clock.value = startClock(seconds.value,now.value)
  emit('tone','move')
}
function replay() {
  waves.value = makeRush(sources(props.save),seed(),waves.value)
  index.value = -1
  results.value = []
  toTop()
}
function act(action:Action) {
  if (!current.value) return
  now.value = performance.now()
  const outcome = updateClock(clock.value,current.value.q,action,now.value)
  if (!outcome) {
    if (action==='hint' && active.value) emit('tone','hint')
    return
  }
  results.value.push(outcome)
  nextTick(() => nextButton.value?.scrollIntoView({block:'nearest'}))
  if (earned(outcome)) {
    emit('tone','correct')
    emit('solved',outcome==='clean')
  } else emit('tone',outcome==='timeout'?'hint':'error')
}
function visibility() {
  if (document.hidden && active.value) act('pause')
}
function keyboard(e:KeyboardEvent) {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || !current.value) return
  if (active.value && /^[1-4]$/.test(e.key)) {
    e.preventDefault()
    act({choice:current.value.q.choices[Number(e.key)-1]})
  } else if (clock.value.outcome && e.key==='Enter' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    advance()
  }
}
watch(active,(running,_,cleanup) => {
  if (!running) return
  const timer = window.setInterval(() => act('tick'),125)
  cleanup(() => window.clearInterval(timer))
})
onMounted(() => {
  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('keydown',keyboard)
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange',visibility)
  window.removeEventListener('keydown',keyboard)
})
</script>
<template>
  <section ref="root" class="rush" :class="{playing:current}">
    <div class="surf" :class="{still:current && !active && !clock.outcome}" aria-hidden="true">
      <svg viewBox="0 0 600 150" preserveAspectRatio="none">
        <circle cx="500" cy="25" r="32" fill="#fffbdc" opacity=".35"/>
        <circle cx="500" cy="25" r="23" fill="#fff294"/>
        <path d="M-30 51Q-14 27 7 37C12 5 59 -3 66 31Q92 21 99 43Q119 41 122 51Z
          M247 39Q252 23 272 27C280 3 315 6 318 26Q347 18 349 38Z
          M519 44Q526 32 539 33Q549 8 573 22Q589 4 605 29V44Z" fill="#fffdf2"/>
        <g fill="none" stroke="#356076" stroke-width="2.5" stroke-linecap="round">
          <path d="M142 25q9-2 13 5q6-7 13-5M175 11q5-2 8 3q3-5 9-4M397 27q5-2 8 3q3-5 9-4"/>
        </g>
        <path d="M0 74Q32 35 55 63Q79 37 110 66Q128 52 174 75M312 76Q350 48 387 63Q430 31 497 75" fill="#63c6b7"/>
        <path d="M487 77Q518 60 528 65Q549 48 600 64V80" fill="#ffdc80" stroke="#8f7141" stroke-width="2"/>
        <g stroke="#78482f" stroke-linejoin="round" stroke-width="2.5">
          <path d="M575 65Q572 42 561 29L565 27Q583 42 584 65" fill="#e89f4c"/>
          <path d="M563 29Q543 16 533 32Q541 31 543 35Q538 37 538 51Q557 42 563 34Q558 49 566 53Q574 44 571 32Q586 39 594 30Q578 17 568 23Q569 7 553 5Q552 18 563 29Z" fill="#5ac960" stroke="#186455"/>
          <circle cx="567" cy="30" r="5" fill="#dc9028"/><circle cx="559" cy="31" r="4" fill="#c2792a"/>
        </g>
        <path d="M0 75H600V150H0" fill="#179dcc"/>
        <path d="M0 78Q37 91 83 80T180 80T265 80T355 80T449 80T534 80T625 80V150H0" fill="#31dacc"/>
        <path d="M-10 109Q15 84 41 102T106 101T169 101T232 101T295 101T358 101T421 101T484 101T547 101T610 101V160H-10Z"
          stroke="#d9fffa" stroke-width="5" fill="#138eca"/>
        <g class="foam" fill="none" stroke="#8ff4ee" stroke-width="4" stroke-linecap="round">
          <path d="M-9 120h20m35-4h33m52 3h8m53-2h26m84 0h31m88-3h30m76 2h26m27 10h32"/>
          <path d="M-10 138Q16 123 39 135T91 135T143 135T195 135T247 135T299 135T351 135T403 135T455 135T507 135T559 135T611 135"/>
        </g>
      </svg>
      <div v-for="(_,i) in waves" :key="i" class="buoy" :class="{done:results[i], missed:results[i] && !earned(results[i])}"
        :style="{left:((results[i]?24:35)+25*i)+'%'}">
        <Icon name="star"/>
      </div>
      <div class="surfer" :style="{left:(10+25*results.length)+'%'}">
        <div :key="results.length" :class="{hop:earned(results[results.length-1])}">
          <Sprout :hat="save.party.hat"/>
          <svg viewBox="0 0 128 36">
            <path d="M10 14Q-3 2 1 25Q6 32 24 30M22 26Q-2 3 13 4Q21 5 29 18" fill="#f3fffe"/>
            <path d="M16 17L120 3Q130 4 117 15Q101 30 22 27Z" fill="#eb643d" stroke="#693328" stroke-width="3"/>
            <path d="M16 17Q40 10 78 11L120 3Q111 17 23 21Z" fill="#ffda6b"/>
          </svg>
        </div>
      </div>
    </div>
    <div v-if="!waves.length" class="intro">
      <h3>错题本已经清空啦！</h3>
      <button class="soft" data-rush-back @click="emit('back')">返回错题本</button>
    </div>
    <template v-else-if="index<0">
      <div class="intro">
        <h3>陪芽芽冲过三道浪！</h3>
        <p>错题换数字，答对一题捞一颗星。</p>
        <div class="durations" role="group" aria-label="每题的答题时间">
          <button v-for="s in ([60,120] as const)" :key="s" :aria-pressed="seconds===s" :data-rush-seconds="s" @click="seconds=s">
            <Icon v-if="s===seconds" name="check"/>{{s===60?'标准':'轻松'}}<b>每题 {{s}} 秒</b>
          </button>
        </div>
        <p class="note">答对可计入每日任务。冲浪不改错题本、正确率、金币、经验和家庭积分。<br>岛上错题可通过换数复练移出，导入的原题由家长保留或移除。</p>
      </div>
      <div class="actions">
        <button class="soft" data-rush-back @click="emit('back')">返回错题本</button>
        <button class="primary" data-rush-start @click="advance">出发冲浪<Icon name="arrow"/></button>
      </div>
    </template>
    <div v-else-if="current" class="wave" :data-rush-step="index" :data-location="current.q.place"
      :data-kind="current.q.kind" :data-question="current.seed">
      <div class="hud">
        <b>第 {{index+1}} / 3 关</b>
        <span>{{current.q.skill}}</span>
        <strong role="timer" data-rush-time :class="{urgent:left<=10000 && active}">{{Math.ceil(left/1000)}} 秒</strong>
        <button v-if="active" data-rush-pause @click="act('pause')">暂停</button>
      </div>
      <div class="countdown"><i :style="{width:left/(seconds*10)+'%'}"></i></div>
      <div v-if="!active && !clock.outcome" class="intro">
        <h3>暂停中，时间也停住啦</h3>
        <button class="primary" data-rush-resume @click="act('resume')">继续冲浪<Icon name="arrow"/></button>
      </div>
      <template v-else>
        <MathArt v-if="current.q.place==='star' || current.q.place==='build' || current.q.guide"
          :q="current.q" :choice="clock.choice" :hint-level="guide?.current??clock.level"/>
        <h3>{{current.q.text}}</h3>
        <div class="answers">
          <button v-for="(choice,i) in current.q.choices" :key="choice" :data-rush-choice="choice" @click="act({choice})"
            :disabled="!active" :class="{right:clock.outcome && current.q.answer===choice,wrong:clock.outcome==='miss' && choice===clock.choice}">
            <small>{{clock.outcome && current.q.answer===choice?'✓':choice===clock.choice?'×':i+1}}</small>
            <b>{{choice}}</b>{{current.q.unit}}
          </button>
        </div>
        <div v-if="clock.outcome" role="status" class="answer" :data-rush-outcome="clock.outcome" :class="{got:earned(clock.outcome)}">
          <div><b>{{heading[clock.outcome]}}</b><p>{{current.q.explanation}}</p></div>
          <button ref="nextButton" class="primary" data-rush-next @click="advance">{{index===2?'看成绩':'下一关'}}<Icon name="arrow"/></button>
        </div>
        <StepGuide v-else ref="guide" :q="current.q" :level="clock.level" @next="act('hint')"/>
      </template>
    </div>
    <div v-else data-rush-finish>
      <div class="intro">
        <h3>{{stars===3?'三颗星都捞到了！':'冲到岸边啦！'}}</h3>
        <b><Icon name="star"/> 捞到 {{stars}} / 3 颗星　独立答对 {{clean}} / 3</b>
        <p>选一项继续练习。导入的原题会保留在错题本里。</p>
      </div>
      <button v-for="row in practice" :key="row.skill" class="review" data-rush-practice
        :data-location="row.source.place" :data-kind="row.source.kind" @click="emit('practice',row.source)">
        <span>{{row.skill}}<small>捞星 {{row.correct}} / {{row.total}} · 独立答对 {{row.clean}} 次</small></span>{{row.source.importId?'同类专练':'换数复练'}}<Icon name="arrow"/>
      </button>
      <div class="actions">
        <button class="soft" data-rush-back @click="emit('back')">返回错题本</button>
        <button class="primary" data-rush-replay @click="replay">换一组再玩</button>
      </div>
    </div>
  </section>
</template>
<style scoped>
.rush{padding:15px 20px 24px}
.surf{position:relative;isolation:isolate;height:clamp(106px,21dvh,156px);overflow:hidden;border-radius:18px;background:linear-gradient(#3ec8fc,#c9fcff 50%,#189cc9 51%);border:2px solid #1983a7}
.surf>svg{position:absolute;inset:0;width:100%;height:100%}
.foam{animation:drift 2s ease-in-out infinite alternate}
.surfer{position:absolute;z-index:1;width:clamp(62px,16vw,108px);max-width:20%;bottom:11%;transform:translateX(-50%);transition:left .66s ease-in-out}
.surfer>div{animation:bob 1.9s ease-in-out infinite}
.surfer .hop{animation:hop .68s ease-out,bob 1.9s .68s ease-in-out infinite}
.surfer .sprout{width:75%;margin:0 auto -11%}
.surfer svg{display:block;width:100%}
.buoy{display:grid;place-items:center;position:absolute;top:46%;transform:translate(-50%,-50%);font-size:clamp(21px,5vw,32px);filter:drop-shadow(0 2px 3px #fffc95)}
.buoy:not(.done){animation:bob 2s ease-in-out infinite}
.buoy.done{top:25%;scale:.8;transition:top .5s .35s,left .5s .35s,scale .5s .35s}
.buoy.missed{opacity:.6;filter:grayscale(1)}
.surf.still *{animation-play-state:paused}
@keyframes drift{from{translate:-1% -1%}to{translate:1% 2%}}
@keyframes bob{50%{rotate:4deg;translate:0 -5%}}
@keyframes hop{50%{rotate:-13deg;translate:0 -26%}}
.intro{display:grid;justify-items:center;gap:10px;margin:17px 0;text-align:center}
.intro h3{font-size:22px;color:#08746c}
.intro .note{font-size:14px;color:#436174}
.durations,.hud,.answers button,.answer,.review{display:flex;align-items:center}
.durations{width:min(390px,100%);gap:12px;margin:4px 0}
.durations button{flex:1;position:relative;background:#fff;border:2px solid #b6d5d2;box-shadow:0 2px #a4c5c5;border-radius:15px;padding:9px 4px;font-size:16px}
.durations button[aria-pressed=true],.answers button.right{background:#d8faec;color:#075c54;border-color:#138675;box-shadow:0 2px #12826f}
.durations b{display:block;font-size:14px;margin-top:4px}
.durations svg{position:absolute;top:6px;right:7px;border-radius:50%;background:#138675;color:white;width:20px;height:20px}
.hud{gap:10px;min-height:36px;margin-top:8px;font-weight:700;font-size:15px}
.hud b{background:#d7f6e8;color:#08746c;padding:4px 10px;border-radius:16px;white-space:nowrap}
.hud strong{margin-left:auto;font-size:18px;font-variant-numeric:tabular-nums;white-space:nowrap}
.hud .urgent{color:#ba4617}
.hud button{padding:7px 11px;background:#ddf1fa;color:#105571;border-radius:12px;white-space:nowrap}
.countdown{height:7px;background:#b9dbe4;border-radius:6px;overflow:hidden;margin:6px 0 13px}
.countdown i{display:block;height:100%;background:#099e92}
.wave h3{line-height:1.55}
.wave .math-art{height:auto;width:min(100%,300px);margin:0 auto 7px}
.answers{display:grid;grid-template-columns:1fr 1fr;gap:11px;margin:16px 0}
.answers button{justify-content:center;border:2px solid #b6d5d6;box-shadow:0 3px #9cbbbd;background:#fff;border-radius:15px;min-height:57px;gap:5px;font-size:15px}
.answers b{font-size:23px}
.answers small{display:grid;place-items:center;width:22px;line-height:22px;background:#e4f0f5;border-radius:50%;font-weight:800}
.answers button.wrong{color:#9c4219;background:#ffead8;border-color:#f0a26d;box-shadow:0 2px #bf6f39}
.answer{gap:12px;background:#ffebd4;color:#783410;justify-content:space-between;border-radius:14px;padding:10px 14px}
.answer.got{background:#dcf7e9;color:#07534d}
.answer button{scroll-margin-bottom:16px}
.answer p{margin-top:3px}
.review{width:100%;padding:9px 12px;background:#e5f6ef;border:2px solid #99cdbe;border-radius:14px;margin-top:8px;color:#09665e}
.review span{margin-right:auto;text-align:left;color:#183c56}
.review small{display:block;margin-top:3px;color:#476476}
@media(min-width:551px) and (min-height:531px){
  .playing .surf{height:clamp(90px,14dvh,142px)}
  .playing .surfer{width:clamp(70px,10dvh,100px)}
}
@media(max-width:550px){
  .rush{padding:10px 12px 20px}
  .surf{height:clamp(92px,26vw,135px)}
  .intro{gap:8px;margin:12px 0}
  .intro h3,.wave h3{font-size:17px}
  .hud{gap:6px;font-size:13px}
  .hud b,.hud button{padding:5px 8px}
  .hud strong,.review{font-size:15px}
  .answers{gap:9px;margin:12px 0 15px}
  .answers small{display:none}
  .answers button{position:relative;min-height:51px;font-size:14px;gap:4px}
  .answers .right small,.answers .wrong small{display:grid;position:absolute;right:2px;top:-6px;font-size:13px;line-height:17px;width:17px;color:white;background:#087468}
  .answers .wrong small{background:#ac491e}
  .answers b{font-size:20px}
  .answer{padding:9px;flex-direction:column;align-items:stretch;gap:7px}
  .answer p,.intro p{font-size:14px}
}
@media(max-height:530px) and (orientation:landscape){
  .wave .math-art{float:left;width:40%;margin:0 12px 4px 0}
  .wave .answer,.wave .steps{clear:both}
  .wave .steps{display:flex;align-items:center;gap:12px;padding-block:4px}
  .wave :deep(.advice){flex:1}
  .rush{padding:8px 13px 15px}
  .surf{height:73px}
  .surf circle{transform-box:fill-box;transform-origin:center;scale:.55 1}
  .surfer{width:56px}
  .buoy{font-size:20px}
  .hud{margin:3px 0;min-height:29px;font-size:14px}
  .hud button{padding:4px 9px}
  .countdown{margin:2px 0 5px}
  .intro{margin:6px 0;gap:5px}
  .intro h3,.wave h3{font-size:16px}
  .intro p,.answer p{font-size:13px}
  .durations button{padding:5px}
  .answers{margin:7px 0 10px;gap:7px}
  .answers button{min-height:40px;font-size:14px}
  .answers b{font-size:18px}
  .answer{padding:6px 10px}
  .actions{margin-top:10px}
  .playing .surf{height:46px}
  .playing .surfer{width:39px}
  .playing .buoy{font-size:16px}
  .rush{padding-bottom:10px}
}
@media(max-height:660px) and (orientation:portrait){
  .wave .math-art{max-height:98px}
  .playing .surf{height:58px}
  .playing .surfer{width:46px}
  .playing .answers{gap:7px;margin:8px 0 10px}
  .playing .answers button{min-height:44px}
  .playing .wave h3{font-size:16px}
  .playing .countdown{margin:3px 0 6px}
  .playing .hud{margin-top:4px}
}
</style>
