<script setup lang="ts">
import {computed} from 'vue'
import type {Save} from './progress'
import type {Topic} from './questionSource'
import {targets,trainingGoal,progressOf} from './training'
import Icon from './Icon.vue'
const props=defineProps<{save:Save}>()
defineEmits<{practice:[topic:Topic]}>()
const list=computed(()=>targets(props.save))
</script>
<template>
  <div class="plan" v-if="list.length" data-training>
    <h3>今日错题专练 <small>{{save.training.rewarded?'已领 10 金币':'任选一组集齐 2 星，得 10 金币'}}</small></h3>
    <p>根据错题本选出同类新题。独立首答正确得 1 星。</p>
    <button v-for="g in list" :key="g.key" :data-train="g.key" @click="$emit('practice',g)">
      <b>{{g.skill}}</b><span :aria-label="progressOf(save,g)+' 星'">
        <Icon v-for="n in trainingGoal" :key="n" name="star" :class="{dim:n>progressOf(save,g)}"/>
      </span><em>{{progressOf(save,g)===trainingGoal?'再练练':progressOf(save,g)?'继续练':'去专练'}}</em>
    </button>
  </div>
</template>
<style scoped>
.plan{grid-column:1/-1;border:2px solid #c1bee9;border-radius:16px;background:#f2f1ff;color:#443379;padding:11px 12px 6px;margin:9px 0 12px}
h3{font-size:17px;display:flex;align-items:center;gap:3px 10px;flex-wrap:wrap}
h3 small{font-size:13px;font-weight:700;color:#803d0f}
p{font-size:13px;margin:3px 0 6px}
button{width:100%;min-height:46px;border-top:1px dashed #c1bee9;display:flex;align-items:center;gap:10px;text-align:left}
b{flex:1;font-size:15px}
.dim{filter:grayscale(1);opacity:.48}
em{padding:6px 10px;color:white;border-radius:11px;background:#584496;font-size:14px;box-shadow:0 2px #302a68}
@media(max-width:380px){.plan{padding:8px}b{font-size:14px}button{gap:5px}}
</style>
