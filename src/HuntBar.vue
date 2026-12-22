<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {stones,type Expedition,targetFor,combinations} from './treasure'
import RelicIcon from './RelicIcon.vue'
const props=defineProps<{exp:Expedition}>()
const emit=defineEmits<{find:[i:number];exit:[];undo:[i:number];locate:[i:number]}>()
const nums=computed(()=>stones(props.exp.cycle))
const target=computed(()=>targetFor(props.exp.cycle))
const chosen=computed(()=>props.exp.picked)
const total=computed(()=>chosen.value.reduce((n,i)=>n+nums.value[i],0))
const hint=ref('')
watch(()=>chosen.value.join(','),()=>{hint.value=''})
const solution=computed(()=>combinations(nums.value,target.value)[0])
const note=computed(()=>{
  if(chosen.value.length===3){
    const delta=total.value-target.value
    return delta===0?'成功！':'差一点，'+(delta>0?'多了 '+delta:'还差 '+(-delta))+'，点上面的数字放回星石。'
  }
  if(!chosen.value.length)return '走近或点星石收集，恰好选 3 块。'
  return '再找 '+(3-chosen.value.length)+' 块，'+(total.value>=target.value?'总数太大了，试着换一块。':'还差 '+(target.value-total.value)+' 点能量。')
})
function help(){
  const bad=chosen.value.find(i=>!solution.value.includes(i))
  if(bad!==undefined){hint.value='先放回 '+nums.value[bad]+'，换一块试试。';return}
  const idx=solution.value.find(i=>!chosen.value.includes(i))
  if(idx!==undefined){hint.value='去找能量为 '+nums.value[idx]+' 的星石吧。';emit('locate',idx)}
}
</script>
<template>
<div class="hunt-box">
 <div class="goal"><b>寻星行动</b><span>目标 {{target}}</span><button @click="emit('exit')" aria-label="暂停寻星">稍后再玩</button></div>
 <div class="sum">
  <template v-for="n in 3" :key="n">
   <em v-if="n>1">+</em>
   <button :disabled="n>chosen.length" :aria-label="n>chosen.length?'待收集':'放回 '+nums[chosen[n-1]]" @click="hint='';emit('undo',chosen[n-1])">{{n<=chosen.length?nums[chosen[n-1]]:'?'}}</button>
  </template>
  <em>=</em><strong>{{total}}</strong>
 </div>
 <div class="clue"><span aria-live="polite">{{hint||note}}</span><button @click="help">提示</button></div>
</div>
<div class="stone-list">
 <span>点星石前往</span>
 <button v-for="(n,i) in nums" :key="i" :aria-pressed="chosen.includes(i)" :aria-label="(chosen.includes(i)?'放回':'前往')+n"
  :data-pickup="i" @click="hint='';chosen.includes(i)?emit('undo',i):emit('find',i)">
   <RelicIcon type="gem"/><b>{{chosen.includes(i)?'✓':''}}{{n}}</b>
 </button>
</div>
</template>
<style scoped>
.hunt-box,.stone-list{position:absolute;left:50%;transform:translateX(-50%);background:#fff7df;border:3px solid #1b4656;box-shadow:0 4px #193a49,0 11px 26px #0830464f;border-radius:21px;font-weight:700;max-width:calc(100% - 20px);font-variant-numeric:tabular-nums}
.hunt-box{top:var(--top);width:407px;padding:9px 17px;background:linear-gradient(140deg,#143753,#065d68);color:#fffde8}
.goal,.sum,.clue,.stone-list{display:flex;align-items:center;justify-content:space-between;gap:7px}
.goal b{font-size:17px}.goal span{color:#ffe476;margin-right:auto}
.goal button,.clue button{color:#dcffef;font-weight:600;padding:6px;text-decoration:underline;text-underline-offset:3px;font-size:14px;flex:none}
.sum{justify-content:center;margin:6px 0 2px;font-family:Verdana,Arial,sans-serif}
.sum em{font-size:19px}
.sum button,.sum strong{background:#ffe079;color:#55380a;font-size:19px;min-width:62px;border-radius:11px;padding:8px 4px;box-shadow:0 2px #e6a03d}
.sum button:disabled{background:#052c46;color:#8dbfcc;box-shadow:none}
.sum strong{background:none;color:#ffe476;box-shadow:none;font-size:22px;text-align:center}
.clue{font-size:14px;font-weight:500}.clue button{color:#ffe478}
.stone-list{bottom:var(--bottom);padding:6px 12px;font-size:14px;white-space:nowrap}.stone-list button{position:relative;display:grid;justify-items:center;min-width:50px;padding:2px;border-radius:11px;line-height:1.2}
.stone-list button[aria-pressed=true]{background:#b9f2d4;color:#036048}
.stone-list svg{width:34px;height:32px}
@media(max-width:520px){.stone-list{width:370px;gap:2px;padding:6px}.stone-list span{display:none}.stone-list button{font-size:13px;min-width:12%;flex:1}.sum button,.sum strong{min-width:19%;font-size:17px}.sum{gap:4px}.hunt-box{padding:7px 10px}.goal b,.goal span{font-size:15px}.clue{font-size:12px}}
@media(max-height:540px){.hunt-box{width:540px;top:4px;padding:2px 9px;display:grid;grid-template-columns:150px 1fr;gap:4px;font-size:13px}.goal{display:grid;grid-template-columns:auto 1fr;gap:0}.goal b{display:none}.goal button{font-size:13px}.sum{margin:0}.sum button,.sum strong{font-size:15px;padding:6px;min-width:42px}.clue{grid-column:1/-1;justify-content:center;font-size:12px}.clue button{padding:4px}.stone-list{padding:4px}.stone-list svg{display:none}.stone-list button{min-height:34px;display:flex;justify-content:center;align-items:center}}
</style>
