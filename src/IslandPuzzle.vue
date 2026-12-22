<script setup lang="ts">
import {computed, ref, onBeforeUnmount, useId, watch} from 'vue'
import {makeIslandPuzzle,islandMove,islandView,price,kg,symbols,heat,type IslandId} from './islandPuzzles'

const props=defineProps<{id:IslandId;step:0|1;seed:number}>()
const emit=defineEmits<{solved:[];ping:[]}>()
const board=computed(()=>makeIslandPuzzle(props.id,props.step,props.seed))
const history=ref<number[][]>([[]])
const path=computed(()=>history.value.at(-1)!)
const view=computed(()=>islandView(board.value,path.value))
const guided=ref(false)
const warning=ref('')
const uid=useId()
const paint=(s:string)=>'url(#'+uid+s+')'
const src=(s:string)=>'#'+uid+s
const colors=['#ff9c7f','#fbc950','#b69bff','#63e8dc','#ffacc1','#9edbf7']
const row=(n:number)=>Math.floor(n/6)
const col=(n:number)=>n%6
const iceIndex=(n:number)=>row(n)*3+(col(n)%3)
const chartIndex=(day:number,n:number)=>5*(day-2)+n-1
const height=(day:number)=>{
  const b=board.value
  if(b.kind!=='chart')return 0
  if(day===1)return b.minutes[0]
  const pick=path.value.find(i=>Math.floor(i/5)===day-2)
  return pick===undefined?0:(pick%5+1)*b.unit
}
const labels=computed(()=>{
  const b=board.value
  if(b.kind==='shell')return b.grams.map((n,i)=>i<3?kg(n)+' 千克':n+' 克')
  if(b.kind==='mine')return b.tons.map(t=>t+' 千克')
  if(b.kind==='shop')return b.cents.map(c=>price(c)+' 元')
  return []
})
function style(i:number){
  return {chosen:path.value.includes(i),guided:guided.value&&view.value.next===i}
}
function fixed(i:number){
  const at=path.value.indexOf(i)
  return board.value.kind==='shell'&&at>=0&&at<path.value.length-path.value.length%2
}
let timer:number|undefined
function clear(){
  guided.value=false
  warning.value=''
}
function pick(i:number){
  if(view.value.solved)return
  const res=islandMove(board.value,path.value,i)
  clear()
  if(res.message){warning.value=res.message;return}
  if(res.picks===path.value)return
  history.value.push(res.picks)
  if(history.value.length>100)history.value.shift()
  emit('ping')
  if(view.value.solved)timer=window.setTimeout(()=>emit('solved'),650)
}
function back(){
  if(history.value.length===1||view.value.solved)return
  history.value.pop()
  clear();emit('ping')
}
function reset(){
  clearTimeout(timer)
  history.value=[[]]
  clear()
}
watch(board,reset)
onBeforeUnmount(()=>clearTimeout(timer))
</script>

<template>
 <div class="island-game" :class="[id,{won:view.solved}]" :data-site-id="id" :data-site-step="step"
   :data-site-seed="seed" :data-island-solved="view.solved">
  <div class="brief"><b>{{view.title}}</b><div>{{view.goal}}</div></div>
  <div class="scene">
   <svg viewBox="0 0 480 310" preserveAspectRatio="none" class="backdrop" aria-hidden="true">
    <defs>
     <linearGradient :id="uid+'water'" x2=".1" y2="1">
      <stop stop-color="#71f9e5"/><stop offset=".42" stop-color="#25b9cf"/><stop offset="1" stop-color="#1e66aa"/>
     </linearGradient>
     <linearGradient :id="uid+'night'" x2=".3" y2="1">
      <stop stop-color="#222665"/><stop offset=".6" stop-color="#3e70c2"/><stop offset="1" stop-color="#57e8de"/>
     </linearGradient>
     <linearGradient :id="uid+'light'" x2=".18" y2="1">
      <stop stop-color="#69d5ff" stop-opacity="0"/><stop offset=".75" stop-color="#82ffcb" stop-opacity=".45"/><stop offset="1" stop-color="#88efae"/>
     </linearGradient>
     <linearGradient :id="uid+'rock'" x2="0" y2="1">
      <stop stop-color="#2a1e44"/><stop offset=".65" stop-color="#7e3b4b"/><stop offset="1" stop-color="#ff9636"/>
     </linearGradient>
     <linearGradient :id="uid+'lava'" x2="0" y2="1">
      <stop stop-color="#fff479"/><stop offset="1" stop-color="#f25316"/>
     </linearGradient>
     <g :id="uid+'reef'" fill="none" stroke-linecap="round">
      <path v-for="i in 2" :key="i" d="M0 0Q-10 -28 0 -86M-5 -43Q23 -41 17 -68M-2 -23Q-30 -34 -26 -61M-23 -46L-39 -51" :stroke="i===1?'#713c68':'#ff9082'" :stroke-width="i===1?16:10"/>
      <path d="M-4 -77l2 -8M15 -68v10M-29 -56v7" stroke="#ffdc9d" stroke-width="3"/>
     </g>
     <g :id="uid+'mount'">
      <path d="M-105 0L-38 -62 -27 -63 0 -100 19 -68 27 -68 111 0" fill="#738cd4"/>
      <path d="M-75 0L-14 -45 0 -100 20 -59 30 -59 106 0" fill="#abbefb"/>
      <path d="M-42 -58L-36 -65 -28 -65 0 -100 19 -68 28 -68 52 -43 25 -52 20 -44 0 -60 -6 -51 -19 -59" fill="#ddffff"/>
     </g>
     <g :id="uid+'pine'">
      <path d="M0 -75L16 -48 9 -49 21 -30 13 -31 28 -6 0 0 -27 -7 -12 -31 -20 -30 -9 -48 -15 -46Z" fill="#185489"/>
      <path d="M0 -75L15 -49 0 -55 -14 -49ZM-12 -41L0 -46 14 -41 21 -31 0 -36 -20 -30ZM-18 -24L0 -30 18 -24 24 -13 0 -20 -24 -13" fill="#bcf8ff"/>
     </g>
     <g :id="uid+'crystals'" stroke="#50233d" stroke-width="3">
      <path d="M-15 0L-24 -50 -6 -75 5 -52 6 0Z" fill="#ff8358"/>
      <path d="M-11 0L-7 -51 -6 -68 5 -52 8 0" stroke="none" fill="#d23847"/>
      <path d="M0 0L5 -34 24 -53 31 -29 19 0Z" fill="#ffc454"/>
      <path d="M10 0L16 -26 24 -47 29 -30 18 0" stroke="none" fill="#ee6865"/>
     </g>
     <g :id="uid+'glint'" fill="#fff9b6">
      <path d="M0 -10Q2 -1 9 0Q2 1 0 10Q-2 1 -9 0Q-2 -1 0 -10"/>
     </g>
    </defs>
    <g v-if="id==='coral'">
     <rect width="480" height="310" :fill="paint('water')"/>
     <path d="M14 0H85L25 200H-80ZM103 0H148L44 205ZM354 0H441L294 229H216Z" opacity=".25" fill="#fffed1"/>
     <path d="M0 242Q87 274 155 258T316 255Q397 224 480 251V310H0Z" fill="#0d718d"/>
     <path d="M0 289Q80 274 171 289T320 290Q393 300 480 273V310H0Z" fill="#f1d69e"/>
     <use :href="src('reef')" transform="translate(29 296) scale(.95 1.5)"/>
     <use :href="src('reef')" transform="translate(458 289) scale(-.9 1.9)"/>
     <g class="bubbles">
      <circle v-for="n in 18" :key="n" :cx="(n*83)%480" :cy="(n*47)%310" :r="4+n%5" fill="#baffff" fill-opacity=".35" stroke="#c4ffff" stroke-width="2"/>
     </g>
    </g>
    <g v-else-if="id==='ice'">
     <rect width="480" height="310" :fill="paint('night')"/>
     <path d="M-30 125Q45 39 120 63T235 80Q319 24 427 67T505 60V-24H-30Z" :fill="paint('light')"/>
     <path d="M-30 193Q50 151 128 145Q218 143 300 96T488 123V28H-30Z" :fill="paint('light')"/>
     <use :href="src('mount')" transform="translate(62 238) scale(1.34 1.47)"/>
     <use :href="src('mount')" transform="translate(426 248) scale(-1.52 1.64)"/>
     <path d="M0 230Q75 211 131 232T315 238Q386 231 480 215V310H0Z" fill="#8edff3"/>
     <path d="M0 255Q37 247 110 278Q57 285 0 290ZM480 239Q438 232 362 268L480 281Z" fill="#edfaff"/>
     <use :href="src('pine')" transform="translate(28 251)"/>
     <use :href="src('pine')" transform="translate(462 243) scale(1.2)"/>
     <path d="M11 303L55 299H86L116 303 64 306ZM380 291L435 286 479 291 420 294Z" fill="#bcffff"/>
    </g>
    <g v-else>
     <rect width="480" height="310" :fill="paint('rock')"/>
     <path d="M0 154L28 134 53 176 66 159 128 193 180 168 310 193 372 154 409 169 453 118 480 162V290H0Z" fill="#4a2c45"/>
     <path d="M0 191L15 204 61 196 88 211 150 200 195 218 284 188 351 196 413 172 434 181 480 170V310H0Z" fill="#652e3f"/>
     <path d="M0 0H480V48L464 56 445 39 431 79 413 44 398 53 373 29 308 22 259 36 201 27 186 47 155 28 108 39 83 62 69 40 33 48 25 93 0 69Z" fill="#201e39"/>
     <path d="M0 268Q88 246 171 270T330 269Q387 255 480 261V310H0Z" :fill="paint('lava')"/>
     <path d="M0 284Q37 266 104 280T222 294L150 294 70 282ZM326 281Q421 257 455 271L384 275Z" fill="#fffe99"/>
     <use :href="src('crystals')" transform="translate(12 275) scale(1.5)"/>
     <use :href="src('crystals')" transform="translate(465 273) scale(-1.3 1.3)"/>
    </g>
    <g class="twinkle"><use v-for="n in 17" :key="n" :href="src('glint')" :transform="'translate('+(n*119%480)+' '+(n*59%310)+') scale('+(n%2?.7:.42)+')'"/></g>
   </svg>
   <div v-if="labels.length" class="items">
    <button v-for="(label,i) in labels" :key="i" :data-island-pick="i" :class="[style(i),{paired:fixed(i)}]"
     :aria-pressed="path.includes(i)" :disabled="fixed(i)||view.solved" @click="pick(i)">
      <svg viewBox="0 0 112 74" stroke-width="3" stroke-linejoin="round" aria-hidden="true">
       <ellipse cx="56" cy="66" rx="41" ry="6" fill="#102a5e" opacity=".4"/>
       <g v-if="board.kind==='mine'" stroke="#361b3d">
        <path d="M20 42L22 20 41 13 48 17 61 2 83 14 92 36Z" :fill="colors[i]"/>
        <path d="M22 20L41 29 49 17M61 2L64 21 83 14M65 21L70 37" fill="none" stroke="#fff6ac"/>
        <circle v-for="n in [34,77]" :key="n" :cx="n" cy="61" r="11" fill="#9ba3b5"/>
        <path d="M12 29H100L87 56H26Z" fill="#8e6385"/>
        <rect x="9" y="25" width="94" height="9" rx="3" fill="#d29476"/>
        <rect x="40" y="33" width="32" height="22" rx="6" fill="#fee09a"/>
        <text x="56" y="50" fill="#703a27" text-anchor="middle" font-size="18" stroke="none">{{i+1}}</text>
       </g>
       <g v-else-if="board.kind==='shell'&&i>=3" stroke="#153956">
        <circle cx="56" cy="17" r="13" fill="none" stroke-width="8"/>
        <path d="M19 61L33 23Q56 14 80 23L93 61Q55 74 19 61Z" fill="#5086ae"/>
        <path d="M32 24L44 22 35 63 20 60Z" fill="#91d9e7" stroke="none"/>
        <path d="M70 21L80 24 93 60 74 65Z" fill="#245583" stroke="none"/>
        <circle cx="56" cy="43" r="14" fill="#ffcf6a" stroke="#744521"/>
        <path d="M56 31L60 39 69 41 62 47 63 54 56 51 49 54 51 46 44 41 52 39Z" fill="#fffada" stroke="none"/>
       </g>
       <g v-else-if="board.kind==='shop'&&i>=3" stroke="#754047">
        <path d="M15 3Q28 83 56 45Q84 83 97 3" fill="none" stroke="#54294a" stroke-width="8"/>
        <path d="M15 3Q28 83 56 45Q84 83 97 3" fill="none" stroke="#ffde6a" stroke-width="5"/>
        <path d="M56 20L78 42 56 70 34 42Z" :fill="colors[i]" stroke="#ffed88" stroke-width="5"/>
        <path d="M42 42L56 29 50 41 56 55Z" fill="#fff9cd" stroke="none"/>
       </g>
       <g v-else stroke="#633755">
        <path d="M43 60L12 32Q4 14 26 18Q26 5 46 9Q55 -4 67 9Q84 5 87 18Q108 14 101 32L69 60Z" :fill="colors[i]"/>
        <path d="M22 25L53 53 37 18 54 50 56 12 58 50 76 18 60 53 92 25" fill="none" stroke="#ffebb5"/>
        <ellipse cx="56" cy="55" rx="40" ry="12" fill="#fff2b0"/>
        <ellipse cx="56" cy="53" rx="32" ry="8" fill="#a85679" stroke="none"/>
        <circle cx="56" cy="41" r="16" fill="#f5ffff" stroke="#855485"/>
        <path d="M47 47Q62 53 68 36Q72 60 47 52" fill="#b2e5ff" stroke="none"/>
        <circle cx="52" cy="34" r="5" stroke="none" fill="#fff"/>
       </g>
      </svg>
      <span>{{label}}</span><i v-if="path.includes(i)">✓</i>
    </button>
   </div>

   <div v-else-if="board.kind==='bridge'" class="ice-field">
    <template v-for="n in 24" :key="n">
     <div v-if="col(n-1)<3" class="tile" :class="{lit:board.pattern.includes(iceIndex(n-1))}">
      {{board.pattern.includes(iceIndex(n-1))?'✦':''}}
     </div>
     <button v-else :data-island-pick="iceIndex(n-1)" :aria-label="'第'+(row(n-1)+1)+'行右侧第'+(col(n-1)-2)+'格'"
       :aria-pressed="path.includes(iceIndex(n-1))" class="tile" :class="style(iceIndex(n-1))" :disabled="view.solved"
       @click="pick(iceIndex(n-1))">{{path.includes(iceIndex(n-1))?'✦':''}}</button>
    </template>
   </div>

   <div v-else-if="board.kind==='chart'" class="chart">
    <div class="column scale">
     <b v-for="n in 5" :key="n">{{(6-n)*board.unit}}</b>
     <span>分钟</span>
    </div>
    <div class="column" v-for="day in 3" :key="day">
     <button v-for="n in [5,4,3,2,1]" :key="n" :class="{lit:n*board.unit<=height(day),guided:guided&&view.next===chartIndex(day,n)}"
      :data-island-pick="day===1?undefined:chartIndex(day,n)" :disabled="day===1||view.solved"
      :aria-label="'第'+day+'晚 '+(n*board.unit)+' 分钟'" @click="pick(chartIndex(day,n))">
      {{height(day)===n*board.unit?height(day):''}}
     </button>
     <span>第{{day}}晚</span>
    </div>
   </div>

   <div v-else-if="board.kind==='forge'" class="forge">
    <svg viewBox="0 0 300 112" aria-hidden="true">
     <g stroke="#391731" stroke-width="4" stroke-linejoin="round">
      <path d="M64 107V77Q69 8 150 14Q231 8 236 77V107Z" fill="#9c5664"/>
      <path d="M96 107V73Q100 34 150 34Q200 34 204 73V107Z" fill="#341c37"/>
      <path d="M57 93H243V107H57ZM124 6H176L165 40H135Z" fill="#ffb240"/>
      <path d="M104 107Q87 79 117 64L115 78Q139 69 141 40Q172 58 176 77L183 60Q213 82 194 107Z" fill="#ff6634" stroke="none" class="flame"/>
      <path d="M113 107L120 85 128 92 151 61 171 94 183 83 186 107Z" fill="#ffe595" stroke="none"/>
      <path v-for="n in [-1,1]" :key="n" :transform="'translate(150 0) scale('+n+' 1)'"
       d="M85 56L127 19 132 44 91 74Z" fill="#efa549"/>
     </g>
     <text x="150" y="99" fill="#fff" font-size="29" font-weight="900" stroke="#6a2942" stroke-width="6" paint-order="stroke" text-anchor="middle">{{heat(board,path)}}°</text>
    </svg>
    <div class="formula">
      <b>{{board.start}}</b>
      <span v-for="(value,i) in board.inputs" :key="i" :class="{current:i===path.length}"><em>{{symbols[path[i]]??'?'}}</em> {{value}}</span>
    </div>
    <div class="runes">
     <button v-for="(sym,i) in symbols" :key="sym" :data-island-pick="i" :class="style(i)"
      :disabled="path.includes(i)||view.solved||path.length===3" @click="pick(i)">{{sym}}</button>
    </div>
   </div>
  </div>
  <div aria-live="polite" class="note" :class="{error:warning||guided}">{{guided?view.hint:warning||view.note}}</div>
  <div class="actions-row">
   <button data-island-reset :disabled="view.solved" @click="reset">重来</button>
   <button data-island-undo :class="{guided:guided&&view.next===-1}" :disabled="history.length<=1||view.solved" @click="back">撤回</button>
   <button data-island-hint :disabled="view.solved" @click="guided=!guided">{{guided?'收起':'提示'}}</button>
  </div>
 </div>
</template>
<style scoped>
.island-game{display:grid;grid-template-columns:minmax(0,1fr);padding:16px 20px 21px;gap:10px;justify-items:center;text-align:center;font-variant-numeric:tabular-nums}
.brief{font-weight:750;font-size:16px;line-height:1.45;text-wrap:balance}
.brief b{font-size:16px;background:#d8f5eb;color:#006968;border-radius:20px;display:inline-block;padding:4px 13px;margin-bottom:6px}
.ice .brief b{background:#dbedff;color:#1c5090}.volcano .brief b{background:#ffecd1;color:#a3410b}
.scene{position:relative;overflow:hidden;isolation:isolate;border-radius:18px;border:2px solid #254762;width:min(100%,470px);aspect-ratio:1.56;min-height:206px;container-type:inline-size}
.backdrop{position:absolute;inset:0;z-index:-1;width:100%;height:100%}
.items{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,minmax(0,1fr));position:absolute;inset:5% 5%;gap:6% 3%}
.items button{display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;font-size:clamp(12px,4cqw,19px);border:2px solid #ffffff59;border-radius:13%;background:#003e6f36}
.volcano .items button{background:#3a173687;border-color:#ffac605e}
.items svg{min-height:0;width:88%;flex:1;filter:drop-shadow(0 2px 1px #110a2b66)}
.items span{padding:2px 4px;line-height:1.3;white-space:nowrap;background:#fffadf;border:2px solid #1c4862;border-radius:15px;box-shadow:0 2px #23557e;font-weight:800;min-width:90%}
.items .chosen{background:#3bc9a2a8;border-color:#fff48c}
.items .chosen span{background:#fff192}
.items i{position:absolute;right:-3%;top:-5%;border-radius:50%;width:1.45em;color:white;border:2px solid white;background:#118474;font-weight:900;line-height:1.3}
.items .paired{background:#96ebb2a6;border-color:#bdffbf}
.items .paired span{background:#baf5c9}
.ice-field{position:absolute;inset:6% 8%;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr);gap:4px;background:#0a35699e;border-radius:12px;padding:6px}
.ice-field:after{content:'';position:absolute;left:calc(50% - 1px);height:100%;border-right:3px dashed #fff385;pointer-events:none}
.tile{border-radius:15%;display:grid;place-items:center;color:#fff;line-height:1;background:#122e64aa;font-size:clamp(20px,7cqw,32px)}
button.tile{border:2px solid #9edaef85;background:#2860a3c9}
.tile.lit,.tile.chosen{box-shadow:inset 0 -4px 0 #2498d2;background:linear-gradient(140deg,#bdffff,#31bacf 80%);color:#fff;text-shadow:0 1px 3px #0e5e9e;border:2px solid #deffff}
.tile.chosen{animation:rise .24s ease-out}
.chart{position:absolute;inset:3% 7%;display:grid;grid-template-columns:.76fr repeat(3,1fr);gap:6%;background:#09284ed9;border-radius:14px;padding:5px 7% 0 2%}
.column{display:grid;grid-template-rows:repeat(5,1fr) auto;gap:2px;font-size:clamp(13px,4cqw,18px);color:#fff}
.column b{align-self:center;color:#d9f5ff}
.column span{font-size:.94em;font-weight:800;line-height:1.55;white-space:nowrap}
.column button{background:#325691;border-radius:4px;border:1px solid #6691d9}
.column button.lit{background:linear-gradient(90deg,#66f4df,#39d8d7);color:#163c58;border-color:#a4fff7}
.column:nth-child(2) button.lit{background:#ffd870;border-color:#fff4bb}
.forge{position:absolute;inset:4%;display:grid;grid-template-rows:minmax(0,1fr) 20% 25%;gap:5%;align-items:center}
.forge svg{height:100%;width:100%}
.formula,.runes{display:flex;justify-content:center;align-items:center;gap:3%;height:100%;font-size:clamp(16px,5cqw,23px);font-weight:900;color:#fff4d9}
.formula span,.formula b{display:grid;place-items:center;border:2px solid #cf9b91;border-radius:11px;min-width:20%;height:100%;background:#462439}
.formula span{display:flex;justify-content:center;gap:.26em}
.formula .current{border-color:#ffdd7e;background:#853d19}
.formula em{color:#ffcf64}
.runes button{font-size:1.38em;width:20%;height:100%;background:linear-gradient(#fff992,#ffae48);color:#672f20;border:2px solid #702c19;border-radius:14px;box-shadow:0 3px #79311f}
.runes button.chosen{filter:saturate(.4);opacity:.6}
.island-game button.guided{outline:3px solid #ffe769;outline-offset:0;box-shadow:0 0 0 5px #6a3c1d,0 0 16px 6px #ffff96;position:relative;z-index:1}
.note{display:grid;align-items:center;font-size:14px;min-height:42px;font-weight:650;color:#385967;line-height:1.5;text-wrap:balance}
.note.error{color:#a5520c}.won .note{color:#027066}
.actions-row{display:flex;gap:9px;width:min(100%,470px)}
.actions-row button{flex:1;min-height:43px;font-size:15px;white-space:nowrap;background:#e4f5ef;border:2px solid #61a395;box-shadow:0 3px #377974;color:#16585b;border-radius:13px}
.actions-row button:last-child{color:#77440a;background:#ffe498;border-color:#f0ac46;box-shadow:0 3px #a97024}
.actions-row button:disabled{filter:grayscale(.8);opacity:.6}
.twinkle{animation:twinkle 2s ease-in-out infinite alternate}
.bubbles{animation:floatup 4s ease-in-out infinite alternate}
.flame{animation:flicker .55s infinite alternate;transform-origin:150px 107px}
.won .scene{box-shadow:0 0 18px #1db68d;animation:rise .3s ease-out}
@keyframes twinkle{to{opacity:.2}}
@keyframes floatup{to{translate:2px -22px}}
@keyframes flicker{to{scale:1.1 .85}}
@keyframes rise{from{scale:.94}65%{scale:1.02}}
@media(max-width:480px),(max-height:635px){
 .island-game{padding:12px 10px 16px;gap:8px}.brief,.brief b{font-size:14px}.note{font-size:13px}.scene{max-width:380px}
}
@media(max-height:520px) and (orientation:landscape) and (min-width:480px){
 .island-game{grid-template-columns:minmax(0,1.63fr) minmax(164px,1fr);grid-template-rows:repeat(3,auto);align-items:center;gap:10px 14px;padding:11px 13px 16px}
 .scene{grid-area:1/1/4/2;min-height:clamp(196px,100dvh - 100px,270px);aspect-ratio:auto}
 .brief,.note,.actions-row{grid-column:2;width:100%}
 .brief,.brief b,.note{font-size:13px;text-align:left}
 .note{padding:6px 8px;background:#e7f2ec;border-radius:12px;min-height:54px}
 .actions-row{gap:5px}.actions-row button{min-height:39px;border-radius:10px;font-size:13px}
}
@media(max-height:350px){.island-game{gap:7px 10px;padding:8px 10px 12px}.brief,.brief b,.note{font-size:12px}.note{padding:4px 6px}.brief b{padding:4px 6px;margin-bottom:4px}}
</style>
