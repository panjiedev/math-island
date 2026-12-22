<script setup lang="ts">
import {computed,ref,onBeforeUnmount,watch} from 'vue'
import BossArt from './BossArt.vue'
import {bosses,makeBossRound,type ZoneId} from './boss'

const props=defineProps<{id:ZoneId;seed:number;hits:number}>()
const emit=defineEmits<{hit:[];ping:[]}>()
const boss=computed(()=>bosses[props.id])
const round=computed(()=>makeBossRound(props.id,props.seed,Math.min(props.hits,boss.value.hp-1)))
const stage=ref(0)
const task=computed(()=>round.value.stages[stage.value])
const selected=ref<number[]>([])
const phase=ref<'ready'|'miss'|'hit'>('ready')
const guided=ref(false)
const blocked=computed(()=>phase.value==='hit'||props.hits>=boss.value.hp)
const hp=computed(()=>Math.max(0,boss.value.hp-props.hits-(phase.value==='hit'?1:0)))
const values=computed(()=>round.value.values)
const chartLabel=computed(()=>{
  const [a,b]=values.value
  switch(round.value.chart){
    case 'triangle':return '左下角 '+a+' 度，右下角 '+b+' 度'
    case 'garden':return '长 '+a+' 米，宽 '+b+' 米'
    case 'ice':return '周长 '+a+' 米，宽 '+b+' 米'
    case 'bars':return values.value.join(' 枚，')+' 枚'
  }
})
const triangle=computed(()=>{
  if(round.value.chart!=='triangle')return ''
  const [a,b]=values.value.map(x=>Math.tan(x*Math.PI/180))
  const width=37*(1/a+1/b)
  return (81-width/2)+',45 '+(81-width/2+37/a)+',8 '+(81+width/2)+',45'
})
const note=computed(()=>{
  if(blocked.value)return hp.value?'击中！再接再厉！':'最后一击，挑战成功！'
  if(props.id==='coral'&&phase.value==='miss'){
    const sum=selected.value.reduce((n,i)=>n+Number(task.value.choices[i]),0)
    return '选了 '+(props.hits===1?sum+' 厘米。':sum.toFixed(2)+' 元。')+task.value.hint
  }
  if(guided.value||phase.value==='miss')return task.value.hint
  if(props.id==='ice')return '有两条说法正确，找出和图中数据不符的那一条。'
  if(props.id==='volcano')return stage.value?'用刚算出的数完成连击。':'先完成第一步蓄力，再用第二步发射星光！'
  if(selected.value.length)return '已选 '+task.value.choices[selected.value[0]]+'，再选一颗。再点一次可以放回。'
  return '先算出答案，再挑两颗珍珠。两数之和对了就会发射星光！'
})
let timer:number
const moveKey=ref(0)
function restart(){
  window.clearTimeout(timer)
  stage.value=0
  selected.value=[]
  guided.value=false
  phase.value='ready'
}
function pick(index:number){
  if(blocked.value)return
  emit('ping')
  if(phase.value==='miss'){
    phase.value='ready'
    selected.value=[]
  }
  guided.value=false
  const idx=selected.value.indexOf(index)
  if(idx>=0){selected.value.splice(idx,1);return}
  selected.value.push(index)
  if(selected.value.length<task.value.solution.length)return
  moveKey.value++
  if(!selected.value.every(i=>task.value.solution.includes(i))){
    phase.value='miss'
    return
  }
  if(stage.value+1<round.value.stages.length){
    stage.value++
    selected.value=[]
    return
  }
  phase.value='hit'
  timer=window.setTimeout(()=>emit('hit'),900)
}
watch([()=>props.hits,()=>props.id,()=>props.seed],restart)
onBeforeUnmount(()=>window.clearTimeout(timer))
</script>

<template>
  <div class="battle" :class="[id,phase]" :data-boss="id" :data-seed="seed" :data-hits="hits" :data-boss-stage="stage">
    <div class="arena">
      <svg class="scenery" viewBox="0 0 480 184" preserveAspectRatio="none" fill="none" aria-hidden="true">
        <g v-if="id==='coral'">
          <path d="M0 78q22-5 35-17t25 8q19-22 33-23t52 39q45 13 64 4t22-9q32-31 55-18l32-21q25-24 55 2l34 23q58-30 73 6v50H0Z" fill="#64cfbb"/>
          <path d="M0 94h480v90H0Z" fill="#008dba"/>
          <path d="M0 97q72 16 160 7t152 0q80-21 168-2v82H0Z" fill="#12c8cc"/>
          <path d="M0 142q78-43 203-11t277-14v67H0Z" fill="#7beadb"/>
          <g stroke="#e4fffc" stroke-width="3.5" stroke-linecap="round">
            <path d="M149 115h18m13-3h6m34 18h14m30-16h30m-20-4h6m132 7h26"/>
          </g>
          <path d="M0 126q67-12 172 21t160-12 148 5v44H0Z" fill="#ffe598" stroke="#fff6cf" stroke-width="7"/>
          <g v-for="(x,i) in [7,472]" :key="x" :transform="'translate('+x+' 171) scale('+(i?-1:1)+' 1)'">
            <path d="M10 10q19-34-4-92M16-40q18 4 25-21M15-19q25 8 38-10" stroke="#b03556" stroke-width="15" stroke-linecap="round"/>
            <path d="M10 10q19-34-4-92M16-40q18 4 25-21M15-19q25 8 38-10" stroke="#ff856c" stroke-width="10" stroke-linecap="round"/>
            <path d="M11 12C9-6 39-24 40-20q-6 17-17 22 34-9 42-2l-10 12Z" fill="#1ca879"/>
          </g>
        </g>
        <g v-else-if="id==='ice'">
          <path d="M109 91 63 0h76l36 83L167 0h19l10 96 46-96h70l-78 92 58-38-55 57Z" fill="#92f8ec" opacity=".42"/>
          <path d="M0 91 64 47l22 19 78-30 98 65 79-55 36 20 44-31 59 44v93H0Z" fill="#81baec"/>
          <path d="m0 104 65-57-9 28 32-10 77-29-23 25-63 23-15 22Zm269 12 73-70 20 23-24-8-14 27Zm85-36 67-45 44 36-48-13-22 16-11-3Z" fill="#eafcff"/>
          <path d="M0 136q61-46 150-21t132 14q133-49 198 1v54H0Z" fill="#d6fcff"/>
          <path d="M0 160q225-27 480-4v28H0Z" fill="#97deef"/>
          <path d="m0 180 3-93 21 44 18-14 7 63Zm480 0-4-99-22 48-10-14-11 64Z" fill="#70c3ef" stroke="#ebffff" stroke-width="4"/>
          <path d="m0 180 22-48 8 48Zm480 0-28-50-8 50Z" fill="#4c99dd"/>
        </g>
        <g v-else>
          <path d="M0 89 51 60l19 20 93-45h30l62 51 53-24 49 23 71-50h23l29 36v113H0Z" fill="#93445e"/>
          <path d="M82 81q57-17 82-45h28q26 15 42 34l-43-20 22 42-44-43-26 13 6-10Zm313-18 33-28h23l29 36-33-16-1 17-15-26Z" fill="#ff874d"/>
          <path d="M130 51 164 34h27l28 18-37-10-3 11-8-13Z" fill="#ffe276"/>
          <path d="M0 93q42-7 157 23t323-20v88H0Z" fill="#fe6029"/>
          <path d="M142 137q31-9 76-6t110-3m-86 22 25 3 18-4m-112-31h9" stroke="#ffd950" stroke-width="5" stroke-linecap="round"/>
          <path d="M0 117q34-8 160 19l40 39h78l21-39q127-37 181-14v62H0Z" fill="#613258" stroke="#e57a55" stroke-width="5"/>
          <path d="m0 156 142 19-85 9H0Zm383 10 97-26v44h-87Zm-67 0 38-5-32 23h-37Z" fill="#3c2852"/>
        </g>
      </svg>
      <div class="health">
        <b>{{boss.name}}</b>
        <span role="img" :aria-label="'剩余体力 '+hp+' / '+boss.hp">
          <i v-for="j in boss.hp" :key="j" :class="{empty:j>hp}"></i>
        </span>
        <small>{{hp}} / {{boss.hp}}</small>
      </div>
      <div class="ally"><img src="/art/hero.svg" alt="小探险家"/></div>
      <div class="guardian" :class="{defeat:!hp}"><BossArt :id="id"/></div>
      <div v-if="phase!=='ready'" :key="moveKey" class="spell" aria-hidden="true">
        <b class="star">★</b>
        <strong>{{phase==='hit'?'−1':'再试试'}}</strong>
      </div>
    </div>
    <div class="story">
      <b>{{round.prompt}}</b>
      <div v-if="round.chart" class="chart" role="img" :aria-label="chartLabel">
        <svg v-if="round.chart==='triangle'" viewBox="0 0 162 54" aria-hidden="true">
          <polygon :points="triangle" fill="#a2e8ff" stroke="#206095" stroke-width="2.5"/>
          <text x="29" y="42">{{values[0]}}°</text><text x="133" y="42">{{values[1]}}°</text>
        </svg>
        <svg v-else-if="round.chart==='bars'" viewBox="0 0 240 64" aria-hidden="true">
          <path d="M10 61H230" stroke="#396c99" stroke-width="2"/>
          <g v-for="(n,i) in values" :key="i" :transform="'translate('+(i*72+49)+' 60)'">
            <rect x="-21" :y="-n/5" :height="n/5" width="42" fill="#65c8ed" stroke="#396c99" stroke-width="2" rx="2"/>
            <text :y="-n/5-4">{{n}}</text>
          </g>
        </svg>
        <svg v-else viewBox="0 0 240 54" aria-hidden="true">
          <rect x="52" y="3" width="112" height="47" rx="4" fill="#97ddff" stroke="#206095" stroke-width="2.5"/>
          <text x="108" y="31">{{round.chart==='ice'?'周长 ':''}}{{values[0]}} 米</text>
          <text x="200" y="31">{{values[1]}} 米</text>
          <path v-if="round.chart==='garden'" d="M95 50h26" stroke="#fffbea" stroke-width="6"/>
        </svg>
      </div>
    </div>
    <div class="challenge">
      <div class="caption">
        <em>{{boss.move}}{{id==='volcano'?' '+(stage+1)+'/2':''}}</em>
        <b>{{task.caption}}</b>
      </div>
      <div class="tiles" :key="hits+'-'+stage">
        <button v-for="(item,i) in task.choices" type="button" :key="i" :data-boss-choice="i"
          :aria-pressed="selected.includes(i)" :disabled="blocked" @click="pick(i)">
          {{item}}
        </button>
      </div>
      <div class="support">
        <span aria-live="polite"><b v-if="stage">第一步得 {{round.stages[0].choices[round.stages[0].solution[0]]}}。 </b>{{phase==='miss'?'再试试！':''}}{{note}}</span>
        <button data-boss-hint type="button" class="help-btn" @click="guided=!guided" :disabled="blocked||phase==='miss'" :aria-pressed="guided">{{guided?'收起':'提示'}}</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.battle{display:grid;gap:11px;padding:14px 16px 18px;text-align:center;font-variant-numeric:tabular-nums;line-height:1.45;--ink:#185368}
.arena{position:relative;height:clamp(158px,25dvh,210px);border-radius:18px;border:2px solid #175774;overflow:hidden;background:linear-gradient(#20bbe3,#cbfdfa 55%)}
.ice .arena{background:linear-gradient(#3a498c 5%,#358fba 42%,#79e3d8)}
.volcano .arena{background:linear-gradient(#492752,#e55552 34%,#ffaf6e 61%);border-color:#652551}
.scenery,.spell{position:absolute;inset:0;width:100%;height:100%}
.health{position:absolute;top:7px;left:3%;width:94%;display:flex;gap:10px;align-items:center;color:#fff8dc;background:#172943ea;padding:5px 12px;border-radius:16px;font-size:15px;white-space:nowrap}
.health span{flex:1;display:flex;gap:4px}
.health i{flex:1;height:13px;border-radius:4px;background:linear-gradient(#ffb39a,#ff4158 54%,#d7284a);box-shadow:inset 0 0 0 1px #ffdb9c}
.health i.empty{background:#48617b;box-shadow:none}
.health small{font:700 14px Arial}
.ally,.guardian{position:absolute;left:21%;bottom:11%;height:45%;aspect-ratio:1;translate:-50% 0}
.guardian{height:68%;bottom:8%;left:77%}
.ally:before,.guardian:before{content:'';position:absolute;bottom:-2%;left:15%;width:70%;height:16%;border-radius:50%;background:#231e443e}
.ally img,.boss-art{position:relative;width:100%;height:100%;filter:drop-shadow(0 2px 2px #59263e44);animation:breathe 2s ease-in-out infinite}
.ally img{animation-duration:2.6s}
.guardian :deep(.wing),.guardian :deep(.claw){transform-box:fill-box;transform-origin:80% 80%;animation:flap 1.8s ease-in-out infinite alternate}
.hit .ally img{animation:cast .42s ease-out}
.hit .guardian .boss-art{animation:shake .4s .36s ease-out}
.hit .defeat .boss-art{animation:defeat .55s .35s ease-in both}
.miss .ally img{animation:guard .56s ease-in-out}
.star{position:absolute;top:48%;left:24%;color:#fff979;font-size:32px;line-height:1;text-shadow:0 0 11px #fffe85,0 0 4px #f65b0d;-webkit-text-stroke:1px #d17200;animation:shoot .46s linear both}
.spell strong{position:absolute;left:74%;top:34%;color:#fff7ac;-webkit-text-stroke:4px #a42738;paint-order:stroke;font:bold 30px Arial;animation:damage .52s .36s ease-out both}
.miss .star{display:none}
.miss .spell strong{font-size:17px;left:12%;top:31%;animation-delay:0s;animation-duration:1s}
.story{display:grid;align-content:center;justify-items:center;gap:6px;min-height:52px;font-size:18px;text-wrap:pretty}
.chart{height:60px;width:100%;background:#e1f5fa;border-radius:12px;padding:2px;line-height:1}
.chart svg{height:100%;max-width:100%;fill:#184263;font-size:17px;font-weight:800;text-anchor:middle}
.challenge{display:grid;gap:13px;align-content:center}
.caption{display:flex;align-items:center;justify-content:center;gap:9px;font-size:15px}
.caption em{background:#c8f2e9;color:#086050;border-radius:10px;font-style:normal;font-weight:800;font-size:14px;padding:3px 8px;flex:none}
.ice .caption em{background:#d4e8ff;color:#28598d}
.volcano .caption em{background:#ffdfcc;color:#993d1d}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.tiles button{border:2px solid #b85d20;border-radius:14px;min-height:54px;color:#7a330d;font-size:20px;background:linear-gradient(#fff7b1,#ffd36c);box-shadow:0 3px #9d4d29,inset 0 0 0 2px #fff6d0}
.coral .tiles{display:flex;justify-content:space-evenly;gap:4px}
.coral .tiles button{flex:0 1 21%;aspect-ratio:1;max-width:84px;font-size:18px;border-radius:50%;border-color:#228ba1;color:#154661;box-shadow:0 3px #1d637a,inset 0 -4px 4px #75bedb,inset 0 0 0 2px #fff;background:radial-gradient(circle at 30% 15%,white 6%,transparent 8%),radial-gradient(ellipse at 50% 44%,white 28%,#dcfffb 55%,#83d9ee 72%,#c69fee)}
.ice .tiles{grid-template-columns:1fr;gap:9px}
.ice .tiles button{background:linear-gradient(110deg,#bee5ff 8%,#cffaff 8% 11%,transparent 11% 88%,#cffaff 88% 92%,#bee5ff 92%),linear-gradient(#fff,#ccf2ff);border-color:#67a3d8;box-shadow:0 3px #396391;color:#1b4d73;min-height:42px;font-size:16px}
.battle .tiles button[aria-pressed=true]{border-color:#08997c;color:#0c6749;background:#a1f292;box-shadow:0 3px #04785c,inset 0 0 0 3px #e0ffbd}
.battle.miss .tiles button[aria-pressed=true]{border-color:#e58264;color:#994425;background:#ffe0ce;box-shadow:0 3px #ad4934}
.support{display:flex;align-items:center;justify-content:space-between;gap:10px;border-radius:14px;background:#e7f4ef;padding:8px 11px;text-align:left;min-height:60px;color:#266067;font-size:14px}
.miss .support{background:#ffecd4;color:#88401e}
.hit .support{background:#d3f8d4;color:#025542}
.support button{padding:0 10px}
@keyframes breathe{50%{transform:translateY(-4%)}}
@keyframes flap{from{transform:rotate(-6deg)}to{transform:rotate(9deg)}}
@keyframes cast{42%{transform:translate(22%,-12%) rotate(10deg)}}
@keyframes guard{50%{transform:translateX(-9%) rotate(-10deg);filter:drop-shadow(0 0 10px white)}}
@keyframes shoot{from{opacity:0;transform:scale(.2)}25%{opacity:1;top:36%}90%{opacity:1}to{opacity:0;left:73%;transform:scale(1.8) rotate(220deg)}}
@keyframes damage{0%{opacity:0;transform:scale(.4)}40%{opacity:1}100%{opacity:0;transform:translateY(-90%) scale(1.25)}}
@keyframes shake{25%{translate:9% 0;filter:brightness(2)}55%{translate:-5% 3%}75%{translate:3% 0}}
@keyframes defeat{20%{translate:8% 0;filter:brightness(2)}100%{opacity:.1;transform:translateY(30%) rotate(35deg) scale(.3)}}
@media(max-width:450px){
  .battle{gap:8px;padding:10px 10px 16px}
  .story{font-size:16px}
  .caption{font-size:14px;gap:5px}.caption em{font-size:12px;padding:3px 6px}
  .arena{height:clamp(137px,40vw,165px)}
  .health{top:5px;gap:7px;font-size:13px;padding:4px 10px}
  .health i{height:10px}.health small{font-size:12px}
  .coral .tiles button{font-size:clamp(13px,3.8vw,17px);flex-basis:23%}
  .support{font-size:13px;gap:6px;padding:7px}
  .support button{font-size:13px;padding:0 8px}
}
@media(orientation:portrait) and (max-height:660px),(orientation:landscape) and (min-height:581px) and (max-height:715px){
  .battle{gap:6px;padding-block:7px 11px}.challenge{gap:9px}
  .arena{height:125px}.chart{height:50px}
  .story{font-size:15px;min-height:24px}
  .ice .tiles button{min-height:36px;font-size:14px}
  .ice .support{min-height:48px;padding-block:4px}
  .health{top:4px;padding-block:3px;font-size:13px}
}
@media(orientation:landscape) and (min-width:520px) and (max-height:580px){
  .battle{grid-template-columns:1fr 1fr;padding:10px 10px 14px;gap:9px 13px;align-items:center}
  .challenge{grid-area:1/2/3/3;gap:10px}
  .story{font-size:15px;min-height:24px}
  .arena{height:clamp(130px,100dvh - 209px,186px)}
  .health{top:5px;gap:6px;font-size:13px;padding:4px 8px}.health i{height:10px}.health small{font-size:12px}
  .guardian{max-height:120px}
  .caption{flex-wrap:wrap;gap:4px;font-size:14px}.caption em{font-size:13px}
  .support{font-size:13px;padding:6px 8px;gap:5px}.support button{padding:0 7px}
  .coral .tiles button{font-size:14px;flex-basis:23%}
  .ice .tiles button{font-size:14px;min-height:39px}
  .chart{height:53px}
}
@media(orientation:landscape) and (max-height:345px){
  .battle{padding-block:6px 10px;gap:6px 11px}.story{font-size:14px}
  .challenge{gap:8px}.support{font-size:12px}.chart{height:46px}
  .health{top:3px}.ice .tiles button{min-height:36px}
}
@media(prefers-reduced-motion:reduce){.spell{display:none}}
</style>
