<script setup lang="ts">
import {computed, ref} from 'vue'
import Icon from './Icon.vue'
import {courses, courseNames, type Course} from './cloudCourse'
import type {Track} from './party'

const props = defineProps<{track:Track; hasRecord?:boolean}>()
const emit = defineEmits<{save:[track:Track]; cancel:[]}>()
const copy = (track:Track):Track => track.map(({theme, stars}) => ({theme, stars:[...stars]}))
const draft = ref(copy(props.track))
const willReset = computed(() => props.hasRecord && draft.value.some(({theme,stars}, i) => {
  const original = props.track[i]
  return theme !== original.theme || stars.some((lane,n) => lane !== original.stars[n])
}))
const index = ref(0)
const step = computed(() => draft.value[index.value])
const subjects = {breeze:'乘除法', berry:'小数', moon:'两步运算'}
const sky = (id:Course) => `url("${import.meta.env.BASE_URL}art/sky-${id}.webp")`
const lanes = ['左', '中', '右']

function place(star:number, lane:number) {
  const pair = step.value.stars
  const other = 1 - star
  if (pair[other] === lane) pair[other] = pair[star]
  pair[star] = lane
}
</script>
<template>
  <button class="sky-back" data-studio-back @click="emit('cancel')"><Icon name="arrow"/> 返回</button>
  <div class="studio">
    <h2>我造的赛道</h2>
    <div class="workbench">
      <div class="jumps" role="group" aria-label="选择要布置的跳跃">
        <button v-for="(jump,i) in draft" :key="i" :data-jump="i" :aria-pressed="i===index"
          :aria-label="`第${i+1}跳，${courseNames[jump.theme]}，从${lanes[jump.stars[0]]}到${lanes[jump.stars[1]]}`"
          :style="{backgroundImage:sky(jump.theme)}" @click="index=i">
          <b>{{i+1}}</b>
          <span class="route" aria-hidden="true">
            <svg viewBox="0 0 6 4" preserveAspectRatio="none">
              <line :x1="jump.stars[0]*2+1" y1="3" :x2="jump.stars[1]*2+1" y2="1"/>
            </svg>
            <Icon v-for="(lane,n) in jump.stars" :key="n" name="star"
              :style="{left:((lane+.5)/3*100)+'%', top:n?'25%':'75%'}"/>
          </span>
        </button>
      </div>
      <div class="caption" :class="{reset:willReset}">
        <b aria-live="polite">第 {{index+1}} 跳</b> <span>选风景，点「+」移动星星</span>
      </div>
      <div class="station">
        <div class="themes" role="group" aria-label="换风景和题目">
          <button v-for="id in courses" :key="id" :data-theme="id" @click="step.theme=id" :aria-pressed="step.theme===id">
            <i :style="{backgroundImage:sky(id)}"></i>
            <span>{{courseNames[id]}}<small>{{subjects[id]}}</small></span>
            <Icon v-if="step.theme===id" name="check"/>
          </button>
        </div>
        <div class="scene" :style="{backgroundImage:sky(step.theme)}" role="group" aria-label="星星的位置">
          <div class="labels"><b>第 2 颗</b><b>第 1 颗</b></div>
          <div class="route">
            <svg viewBox="0 0 6 4" preserveAspectRatio="none" aria-hidden="true">
              <line :x1="step.stars[0]*2+1" y1="3" :x2="step.stars[1]*2+1" y2="1"/>
            </svg>
            <template v-for="(lane,n) in step.stars" :key="n">
              <button v-for="(label,i) in lanes" :key="i" :data-star="n" :data-lane="i" :aria-pressed="lane===i"
                :aria-label="`第${n+1}颗星放在${label}道`" :style="{gridRow:2-n}" @click="place(n,i)">
                <Icon v-if="lane===i" name="star"/>
                <Icon v-else name="plus"/>
              </button>
            </template>
          </div>
        </div>
      </div>
      <footer>
        <span v-if="willReset" class="record-note" role="status">保存会清空这条赛道的进度和纪录</span>
        <span v-else class="invite">造好啦？邀爸爸妈妈来挑战！</span>
        <button class="primary" data-save-track @click="emit('save',copy(draft))">保存并开玩<Icon name="arrow"/></button>
      </footer>
    </div>
  </div>
</template>
<style scoped>
.studio{height:100%;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:12px 18px 26px;gap:16px}
h2{color:#fff9de;font-size:clamp(22px,4vw,32px);-webkit-text-stroke:6px #174465;paint-order:stroke fill;text-shadow:0 5px #174465;letter-spacing:.06em}
.workbench{width:min(710px,100%);padding:24px;margin:auto 0;border:3px solid #183c56;border-radius:26px;background:#fff9e7;box-shadow:inset 0 -5px #f7d895,0 6px #15334c,0 12px 20px #1937654d}
.jumps{display:grid;grid-template-columns:repeat(5,1fr);gap:14px}
.jumps button,.scene,.themes i{background:#91e4f3 left center/cover}
.jumps button{position:relative;display:flex;align-items:center;border:2px solid #38647b;border-radius:14px;height:clamp(50px,10dvh,78px);box-shadow:0 3px #38647b}
.jumps b{border:2px solid;border-radius:50%;background:#fffdf1;font:900 15px/24px Arial;position:absolute;width:28px;top:-6px;left:-6px}
.jumps button[aria-pressed=true]{border-color:#ffb315;box-shadow:0 0 0 2px #ffb315,0 4px #b7640a}
.jumps button[aria-pressed=true] b{background:#ffdf4a;color:#6b3912}
.route{position:relative;flex:1;height:100%;display:grid;grid-template:repeat(2,1fr)/repeat(3,1fr)}
.route>svg:not(.icon){position:absolute;inset:0;width:100%;height:100%;filter:drop-shadow(0 1px 2px #175073)}
.route line{stroke:#fffddd;stroke-width:3;stroke-dasharray:4 7;stroke-linecap:round;vector-effect:non-scaling-stroke}
.jumps .route{margin:0 4% 0 21%;pointer-events:none}
.jumps .icon{position:absolute;transform:translate(-50%,-50%);width:clamp(15px,3vw,24px);height:auto}
.jumps line{stroke-width:2;stroke-dasharray:none}
.caption{display:flex;align-items:center;gap:12px;margin:23px 0 14px;color:#355b6a;font-size:16px;font-weight:700}
.caption b{font-size:18px;padding:3px 13px;color:white;background:#087f76;border-radius:20px}
.station{display:grid;grid-template-columns:35% 1fr;gap:16px}
.themes{display:grid;gap:10px}
.themes button{position:relative;display:flex;align-items:center;gap:10px;border:2px solid #b4d5cf;border-radius:15px;background:white;text-align:left;min-height:clamp(53px,10dvh,78px);padding:4px}
.themes i{align-self:stretch;flex:0 0 36%;border-radius:10px}
.themes small{display:block;margin-top:2px;font-size:13px;color:#466578}
.themes button[aria-pressed=true]{background:#d8faf0;border-color:#098478;box-shadow:0 2px #098478}
.themes .icon{position:absolute;right:0;top:0;background:#098478;color:white;border-radius:50%;border:2px solid #fff}
.scene{display:flex;align-items:center;padding:6px 10px;border-radius:18px;border:2px solid #214964;box-shadow:inset 0 0 0 2px #fff9}
.labels{display:grid;grid-template-rows:1fr 1fr;align-items:center;height:100%}
.labels b{background:#11365bd9;color:#fff;border-radius:16px;font-size:14px;padding:4px 9px}
.route button{position:relative;display:grid;place-items:center}
.route button .icon{width:clamp(35px,6.5dvh,55px);height:auto}
.route button[aria-pressed=false] .icon{background:#f3fffee0;border:2px dashed #1c546e;border-radius:50%;color:#1c546e}
.route button[aria-pressed=true] .icon{scale:1.25;filter:drop-shadow(0 3px #8f521b) drop-shadow(0 0 6px #fffa87);animation:pop .25s ease-out}
footer{display:flex;gap:12px;justify-content:center;align-items:center;margin-top:22px;font-weight:700;color:#426373}
.record-note{color:#954019}
footer button{padding-left:26px;min-height:48px}
@media(max-width:620px){
  .studio{padding:15px 8px 16px}
  .workbench{padding:15px 10px 19px;border-radius:19px}
  .jumps{gap:7px}
  .jumps button{border-radius:10px;height:clamp(44px,8dvh,62px)}
  .jumps b{font-size:12px;line-height:17px;width:21px}
  .jumps .route{height:78%;align-self:flex-end}
  .caption{margin:16px 0 10px;gap:7px;font-size:13px}
  .caption b{font-size:14px;padding:3px 9px}
  .station{grid-template-columns:1fr;gap:12px}
  .themes{grid-template-columns:repeat(3,1fr);gap:6px}
  .themes button{display:grid;gap:3px;text-align:center;border-radius:11px;font-size:14px}
  .themes i{height:clamp(30px,6dvh,50px);border-radius:7px}
  .themes small{font-size:12px;margin-top:0}
  .scene{height:clamp(128px,27dvh,225px);padding:3px 6px}
  .labels b{font-size:12px;padding:4px 7px}
  footer{flex-direction:column;font-size:13px;gap:7px;margin-top:12px}
  footer button{min-height:43px}
}
@media(max-width:350px){h2{font-size:19px}}
@media(max-height:590px) and (orientation:portrait){
  .studio{gap:10px;padding-bottom:12px}
  .invite{display:none}
}
@media(max-height:560px) and (orientation:landscape){
  .studio{padding:7px 12px 13px;gap:8px}
  h2{font-size:21px}
  .workbench{max-width:630px;padding:10px 16px 14px}
  .jumps button{height:43px}
  .jumps b{font-size:12px;line-height:18px;width:22px}
  .jumps .route{height:100%}
  .jumps .icon{width:17px}
  .caption{font-size:13px;margin:9px 0 6px}
  .caption b{font-size:14px}
  .station{grid-template-columns:36% 1fr;gap:12px}
  .themes{grid-template-columns:1fr;gap:5px}
  .themes button{display:flex;gap:6px;min-height:39px;padding:3px;border-radius:10px;font-size:13px}
  .themes i{height:auto;flex-basis:27%;border-radius:6px}
  .themes small{display:inline;margin-left:4px;font-size:11px}
  .themes .icon{width:18px;height:18px}
  .scene{height:auto}
  footer{flex-direction:row;font-size:13px;margin-top:8px}
  footer button{min-height:36px;font-size:14px}
}
@media(max-height:370px) and (orientation:landscape){
  .studio{padding:6px 8px 10px;gap:10px}
  h2{font-size:19px}
  .workbench{display:grid;grid-template-columns:1fr auto;row-gap:7px;padding:8px 12px 10px}
  .jumps,.station{grid-column:span 2}
  .jumps button{height:37px}
  .themes button{min-height:38px}
  .caption,footer{margin:0}
  footer{grid-area:2/2}
  .invite,.caption.reset span{display:none}
  footer button{min-height:32px;padding:0 6px 0 12px}
}
</style>
