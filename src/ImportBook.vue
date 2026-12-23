<script setup lang="ts">
import {computed, nextTick, reactive, ref} from 'vue'
import Icon from './Icon.vue'
import {ids} from './math'
import {locations} from './places'
import {
  collectImports, decodeTable, limits, parseTable, recommendSkill, reviewRows, sampleCsv, skills,
  type ImportedMistake, type ImportRow
} from './importBook'

const props=defineProps<{existing:ImportedMistake[]}>()
const emit=defineEmits<{add:[items:ImportedMistake[]];back:[]}>()
const groups=ids.map(place=>({name:locations[place].name,items:skills.filter(s=>s.place===place)}))
const sampleLink='data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+sampleCsv)
const host=ref<HTMLElement>()
const picker=ref<HTMLInputElement>()
const multiple=ref(false), busy=ref(false)
const entry=reactive({text:'',answer:'',first:'',skill:''})
const source=ref(''), error=ref('')
const rows=ref<ImportRow[]>([])
const selected=computed({
  get:()=>entry.skill||recommendSkill(entry.text),
  set:(value:string)=>entry.skill=value
})
const reviewed=computed(()=>reviewRows(rows.value,props.existing))
const count=computed(()=>reviewed.value.filter(row=>!row.error).length)
const topic=(name:string)=>skills.find(s=>s.skill===name)
function scrollToTop(){
  nextTick(()=>{
    const dialog=host.value?.closest('dialog')
    if(dialog)dialog.scrollTop=0
  })
}
function edit(batch:boolean){
  multiple.value=batch
  error.value=''
  rows.value=[]
  scrollToTop()
}
async function readFile(){
  const file=picker.value?.files?.[0]
  if(!file||busy.value)return
  picker.value!.value=''
  busy.value=true
  error.value=''
  try{
    if(file.size>limits.bytes)throw Error('文件超过 128 KB，请分批导入。')
    if(!/\.(csv|tsv|txt)$/i.test(file.name))throw Error('请选择 CSV、TSV 或 TXT 文件。也可以复制表格内容直接粘贴。')
    source.value=decodeTable(await file.arrayBuffer())
  }catch(e){
    error.value=e instanceof Error?e.message:'无法读取文件，请复制表格内容直接粘贴。'
  }finally{
    busy.value=false
  }
}
function preview(){
  error.value=''
  try{
    const drafts=multiple.value?parseTable(source.value):[{...entry,line:1,skill:selected.value}]
    if(!multiple.value){
      const first=reviewRows(drafts,props.existing)[0]
      if(first.error){error.value=first.error;return}
    }
    rows.value=drafts
    scrollToTop()
  }catch(e){
    error.value=e instanceof Error?e.message:'请按照示例检查表格。'
  }
}
function confirm(){
  if(!count.value||busy.value)return
  const items=collectImports(rows.value,props.existing)
  busy.value=true
  emit('add',items)
}
</script>

<template>
  <section class="import-book" ref="host">
    <div class="intro">
      <Icon name="book"/>
      <div>
        <b>{{rows.length?'核对原题和知识点':'请芽芽出同类练习题'}}</b>
        <p>{{rows.length?'可逐题改选知识点，展开查看练习示例。':'原题留在错题本，按知识点生成每日专练。'}}</p>
      </div>
    </div>
    <template v-if="!rows.length">
      <div class="tabs" role="group" aria-label="导入方式">
        <button data-import-single :aria-pressed="!multiple" @click="edit(false)" :disabled="busy">手动录入</button>
        <button data-import-batch :aria-pressed="multiple" @click="edit(true)" :disabled="busy">批量导入</button>
      </div>
      <form autocomplete="off" @submit.prevent="preview" @input="error=''">
        <template v-if="!multiple">
          <label>原题
            <textarea data-import-text rows="3" v-model="entry.text" :maxlength="limits.text"
              placeholder="例如 36 × 98，怎样算更简便？" />
          </label>
          <div class="pair">
            <label>正确答案
              <input data-import-answer v-model="entry.answer" :maxlength="limits.answer" placeholder="3528">
            </label>
            <label>孩子答案 <small>选填</small>
              <input data-import-first v-model="entry.first" :maxlength="limits.answer" placeholder="3564">
            </label>
          </div>
          <label>知识点 <small v-if="selected&&!entry.skill" class="auto">根据题目推荐，可改选</small>
            <select v-model="selected" data-import-skill>
              <option value="" disabled>请选择最接近的知识点</option>
              <optgroup v-for="g in groups" :key="g.name" :label="g.name">
                <option v-for="t in g.items" :key="t.skill">{{t.skill}}</option>
              </optgroup>
            </select>
          </label>
        </template>
        <template v-else>
          <div class="files">
            <input ref="picker" type="file" hidden data-import-file accept=".csv,.tsv,.txt" @change="readFile">
            <button class="soft" type="button" :disabled="busy" @click="picker?.click()">{{busy?'正在读取…':'选择文件'}}</button>
            <a :href="sampleLink" download="math-island-template.csv" data-import-download>下载 CSV 示例</a>
          </div>
          <p class="note">每行一道，按「知识点、原题、正确答案、孩子答案」分列。可从电子表格复制，或用英文逗号隔开。知识点可留空再选，孩子答案选填。</p>
          <label>粘贴或编辑表格
            <textarea v-model="source" :disabled="busy" data-import-source rows="5" :placeholder="sampleCsv" spellcheck="false"/>
          </label>
          <p class="note">支持 CSV、TSV、TXT。每批最多 {{limits.rows}} 道，128 KB。</p>
        </template>
        <p class="note">仅存本机，勿填个人信息。<span>已存 {{existing.length}} / {{limits.total}} 道。</span></p>
        <p class="error" v-if="error" role="alert">{{error}}</p>
        <div class="buttons">
          <button type="button" class="soft" @click="emit('back')">返回</button>
          <button type="submit" class="primary" data-import-preview :disabled="busy">预览错题<Icon name="arrow"/></button>
        </div>
      </form>
    </template>
    <template v-else>
      <div v-for="(row,i) in reviewed" :key="row.line" class="record" :class="{invalid:row.error}" data-import-row>
        <strong v-if="multiple">第 {{row.line}} 行</strong>
        <p class="problem">{{row.text}}</p>
        <p class="note">正确答案 <b>{{row.answer||'未填写'}}</b><template v-if="row.first">　孩子答案 <b>{{row.first}}</b></template></p>
        <select v-if="!rows[i].error" data-import-choose :aria-label="'第 '+row.line+' 行知识点'" v-model="rows[i].skill">
          <option v-if="!topic(row.skill)" :value="row.skill" disabled>{{row.skill||'请选择知识点'}}</option>
          <optgroup v-for="g in groups" :key="g.name" :label="g.name">
            <option v-for="t in g.items" :key="t.skill">{{t.skill}}</option>
          </optgroup>
        </select>
        <p v-if="row.error" class="error">{{row.error}}</p>
        <details v-else>
          <summary>同类练习示例</summary>
          <p>{{topic(row.skill)?.example}}</p>
        </details>
      </div>
      <div class="review-footer">
        <p v-if="reviewed.length>count" role="status">标出的 {{reviewed.length-count}} 道会跳过。可返回修改后重新预览。</p>
        <div class="buttons">
          <button class="soft" @click="edit(multiple)" data-import-edit>返回修改</button>
          <button class="primary" @click="confirm" :disabled="busy||!count" data-import-confirm>
            确认导入 {{count}} 道
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped>
.import-book{padding:17px 22px 22px}
.intro,.files,.buttons,.pair,.tabs{display:flex;align-items:center;gap:10px}
.intro{padding:11px 13px;border-radius:16px;background:linear-gradient(118deg,#cdf4ea,#e8f5dc);margin-bottom:14px}
.intro .icon{font-size:32px;rotate:-8deg}
.intro b{color:#095e5c;font-size:17px}
.intro p{font-size:14px;margin-top:2px;line-height:1.5}
.tabs{background:#e4eee7;padding:4px;border-radius:14px;gap:4px;margin-bottom:14px}
.tabs button{flex:1;border-radius:11px;min-height:37px;font-size:15px}
.tabs button[aria-pressed=true]{color:white;background:#0c8279;box-shadow:0 2px #075e56}
form{display:grid;gap:12px;grid-template-columns:minmax(0,1fr)}
label{display:block;min-width:0;font-size:15px;font-weight:800}
label small{font-weight:600;color:#546b73}
label .auto{color:#096966}
.pair label{flex:1}
textarea,input:not([hidden]),select{display:block;color:var(--ink);font-family:inherit;font-size:16px;font-weight:500;line-height:1.45;border:2px solid #a3cfca;border-radius:11px;min-width:0;width:100%;min-height:43px;margin-top:5px;padding:8px 10px;background:#fff;user-select:text}
textarea{resize:vertical}
textarea:focus,select:focus,input:focus{outline:2px solid #067e7a;outline-offset:1px}
.files{justify-content:space-between;flex-wrap:wrap}
.files a,summary{color:#026c79;font-weight:700;font-size:14px}
.note{color:#4b6474;font-size:14px;line-height:1.55}
.note span{white-space:nowrap}
.buttons button:last-child{flex:1}
.error{font-size:14px;background:#ffe9cd;padding:6px 9px;color:#863a05;border-radius:9px}
.record{border:2px solid #addacf;border-radius:14px;background:#fff;padding:12px;overflow-wrap:anywhere;margin-bottom:10px}
.record.invalid{background:#fff6e8;border-color:#ecbb84}
.record strong{font-size:13px;color:#06756d}
.record .problem{white-space:pre-wrap;font-size:16px;font-weight:800;margin:2px 0}
.record .note{margin:4px 0 7px}
.record .error,.record details{margin-top:8px}
summary{cursor:pointer;padding:3px 0}
.record details p{padding:8px 10px;background:#e6f5ef;border-radius:9px;margin-top:4px;font-size:14px}
.review-footer{position:sticky;bottom:0;background:#fffaed;padding:7px 0 15px;margin-bottom:-12px}
.review-footer p{font-size:14px;color:#7c3c10;margin-bottom:6px}
@media(max-width:460px),(max-height:520px){
  .import-book{padding:12px 14px 18px}
  .intro{padding:9px 10px}
  .intro .icon{font-size:25px}
  .intro b{font-size:16px}
  .intro p,.note{font-size:13px}
  form{gap:10px}
}
@media(max-width:350px){
  .pair{gap:7px}
  .buttons button{font-size:14px;padding:0 8px}
  label{font-size:14px}
}
</style>
