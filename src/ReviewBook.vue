<script setup lang="ts">
import {computed,ref} from 'vue'
import Icon from './Icon.vue'
import Sprout from './Sprout.vue'
import TrainingList from './TrainingList.vue'
import {locations} from './places'
import type {Mistake,Save} from './progress'
import type {Topic} from './questionSource'
const props=defineProps<{save:Save;added:number}>()
const emit=defineEmits<{import:[];rush:[];quests:[];retry:[m:Mistake];practice:[topic:Topic];remove:[id:string]}>()
const showingImports=ref(!!props.added||(!props.save.mistakes.length&&!!props.save.imports.length))
const confirmId=ref('')
const count=computed(()=>props.save.mistakes.length+props.save.imports.length)
function remove(id:string){
  emit('remove',id)
  confirmId.value=''
  if(!props.save.imports.length)showingImports.value=false
}
</script>
<template>
  <section class="notebook">
    <div class="head">
      <span><b>把练习册里的错题带上岛</b><small>手动输入、粘贴表格或选文件</small></span>
      <button class="primary" data-import @click="emit('import')">＋ 导入错题</button>
    </div>
    <p class="added" v-if="added" role="status">已导入 {{added}} 道原题，今天的专练已更新。</p>
    <template v-if="count">
      <TrainingList :save="save" @practice="emit('practice',$event)"/>
      <button class="rush-entry" data-rush @click="emit('rush')">
        <Sprout :hat="save.party.hat" aria-hidden="true"/><span>错题冲浪赛<small>从错题里换数出题，限时冲过 3 道浪！</small></span><Icon name="arrow"/>
      </button>
      <div class="tower-switch">
        <button data-island-tab :aria-pressed="!showingImports" @click="showingImports=false">岛上错题 {{save.mistakes.length}}</button>
        <button data-import-tab :aria-pressed="showingImports" @click="showingImports=true">导入原题 {{save.imports.length}}</button>
      </div>
      <template v-if="showingImports">
        <p class="subtle">先在纸上重做，再展开答案核对。专练会随机出同一知识点的新题。原题保存在本机，直到手动移除。</p>
        <div class="entry" v-for="item in save.imports" :key="item.id" data-imported>
          <b>{{item.skill}}</b>
          <p>{{item.text}}</p>
          <details><summary>核对原题答案</summary>
            <p v-if="item.first">上次作答　{{item.first}}</p>
            <p>参考答案　{{item.answer}}</p>
          </details>
          <div v-if="confirmId===item.id" class="split">
            <small>移除这道原题？</small>
            <button @click="confirmId=''">取消</button>
            <button class="soft" data-remove-confirm @click="remove(item.id)">确认移除</button>
          </div>
          <div v-else class="split">
            <button class="remove" data-remove @click="confirmId=item.id">移除原题</button>
            <button class="soft" data-similar @click="emit('practice',item)">同类专练</button>
          </div>
        </div>
      </template>
      <template v-else>
        <p class="subtle">答错或看过提示的知识点会留在这里。换一组数字，独立一次答对就能移出。</p>
        <div v-for="m in save.mistakes" :key="m.place+m.kind" class="entry">
          <b>{{locations[m.place].name}} · {{m.skill}}</b>
          <p>{{m.text}}</p><div class="split"><small>首次选择 {{m.first}}{{m.unit}}　正确答案 {{m.answer}}{{m.unit}}</small><button class="soft" data-retry @click="emit('retry',m)">换数复练</button></div>
        </div>
        <p class="quiet" v-if="!save.mistakes.length">没有待复练的岛上错题啦！</p>
      </template>
    </template>
    <div v-else class="empty-state"><img src="/art/pet.svg" alt=""><h3>没有待复练的题啦！</h3>
      <p class="quiet">有错题后，就能解锁每日专练和限时的「错题冲浪赛」。</p>
      <button class="primary" @click="emit('quests')">去接委托</button>
    </div>
  </section>
</template>
<style scoped>
.head{display:flex;align-items:center;justify-content:space-between;gap:8px;color:#205064}
.head small{display:block;font-size:13px;margin-top:4px}
.head .primary{padding-inline:10px;font-size:15px}
.rush-entry{margin:14px 0}
.added{color:#096859;font-weight:700;margin-top:9px}
.entry{overflow-wrap:anywhere;user-select:text}
.subtle{margin:10px 0}
details{padding:8px;background:#e9f4ea;border-radius:10px;margin-bottom:8px}
summary{font-size:14px;cursor:pointer;color:#13604b;font-weight:bold}
.remove{font-size:14px;color:#82423a;min-height:40px}
@media(max-width:420px){
  section.notebook{padding:14px 11px 19px}
  .head b,.tower-switch button{font-size:14px}
  .head small{font-size:12px}
  .head .primary{padding-inline:6px;font-size:14px}
  .rush-entry small{font-size:12px}
}
</style>
