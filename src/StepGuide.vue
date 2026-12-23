<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {guidance} from './guidance'
import type {Question} from './math'
import Icon from './Icon.vue'

const props=defineProps<{q:Question; level:number}>()
const emit=defineEmits<{next:[]}>()
const steps=computed(()=>guidance(props.q))
const titles=['看题目','学方法','试着算']
const current=ref(props.level)
const panel=ref<HTMLElement>()
// 图示跟随正在回看的步骤，存档仍保留已读过的最远一步。
defineExpose({current})
watch(()=>[props.level,props.q],()=>current.value=props.level)
watch(current,()=>panel.value?.scrollIntoView({block:'nearest'}),{flush:'post'})
function next(){
  if(current.value<props.level) current.value++
  else if(props.level<3) emit('next')
}
</script>
<template>
  <button v-if="!level" class="help-btn" type="button" data-hint-next @click="next"><Icon name="bolt"/>分步提示</button>
  <div v-else ref="panel" class="steps" :data-hint-step="current">
    <div class="trail">
      <button v-for="(title,i) in titles" :key="title" type="button" :disabled="i>=level"
        :aria-pressed="current===i+1" @click="current=i+1"><i>{{i+1}}</i>{{title}}</button>
    </div>
    <div class="advice">
      <p aria-live="polite">{{steps[current-1]}}</p>
      <button v-if="current<3" type="button" class="help-btn" data-hint-next @click="next">下一步<Icon name="arrow"/></button>
    </div>
  </div>
</template>
<style scoped>
.steps{width:100%;text-align:left;color:#164553;background:#f4fbf4;border-radius:14px;border:2px solid #a7d5c7;padding:9px 12px}
.trail,.trail button,.advice{display:flex;align-items:center;gap:7px}
.trail{gap:clamp(8px,3vw,18px);margin-bottom:6px}
.trail button{gap:4px;color:#097569;font-size:14px;white-space:nowrap;min-height:30px}
.trail i{width:21px;height:21px;display:grid;place-items:center;background:#ddf1e6;color:#075a52;border:1px solid;border-radius:50%;font:800 14px Arial}
.trail [aria-pressed=true] i{background:#08776c;color:white;border-color:#08776c}
.trail [aria-pressed=true]{text-decoration:underline 2px;text-underline-offset:4px}
.trail :disabled,.trail :disabled i{color:#687783;background:none}
.advice p{font-size:16px;line-height:1.5;font-weight:600;flex:1;margin:0}
.advice .help-btn{gap:0;padding:0 4px 0 9px;white-space:nowrap}
@media(max-width:460px),(max-height:540px){
  .steps{padding:5px 8px 8px}
  .trail{gap:8px;margin-bottom:3px}
  .trail button{font-size:13px}
  .advice p{font-size:14px}
  .advice .help-btn{font-size:13px;min-height:34px}
}
@media(max-width:355px){.trail i{width:18px;height:18px;font-size:12px}.trail{gap:5px}.trail button{gap:2px;font-size:12px}}
</style>
