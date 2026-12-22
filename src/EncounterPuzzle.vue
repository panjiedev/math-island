<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { advance, describe, makeEncounter, type EventId } from './encounters'

const props = defineProps<{id:EventId;seed:number}>()
const emit = defineEmits<{solved:[];ping:[]}>()
const uid = useId()
const paint = (id:string)=>'url(#'+uid+id+')'
const link = (id:string)=>'#'+uid+id
const board = computed(()=>makeEncounter(props.id,props.seed))
const path = ref<number[]>([])
const view = computed(()=>describe(board.value,path.value))
const guided = ref(false)
const rejected = ref<number|null>(null)
const chosen = computed(()=>props.id==='orchard' && path.value.length%2?path.value.at(-1):undefined)
const message = computed(()=>{
  if(guided.value)return view.value.hint
  if(rejected.value!==null){
    if(props.id==='orchard')return '这一筐剩得太少了，换个果筐试试。'
    return view.value.labels[rejected.value]+' 还不是最小的数，末尾补上 0 再比一比。'
  }
  return view.value.message
})
const bubbleX=[12.5,30,50,70,87.5], bubbleY=[34,61,29,61,34]
const basketX=[72,200,328]
const position=(i:number)=>props.id==='whale'
  ? {left:bubbleX[i]+'%',top:bubbleY[i]+'%'}
  : {left:basketX[i]/4+'%'}
const consumed = (i:number)=>props.id!=='orchard' && path.value.includes(i)
const label = (text:string,i:number)=>props.id==='orchard'?'第'+(i+1)+'筐，'+text+'个苹果':text
let timer:ReturnType<typeof setTimeout>|undefined
function change(next:number[]){
  rejected.value=null
  guided.value=false
  path.value=next
}
function pick(i:number){
  if(view.value.solved||consumed(i))return
  const next=advance(board.value,path.value,i)
  if(next===path.value){
    rejected.value=i
    guided.value=false
    return
  }
  change(next)
  emit('ping')
  if(view.value.solved)timer=setTimeout(()=>emit('solved'),650)
}
function undo(){
  const count=props.id==='orchard' && !(path.value.length%2)?2:1
  change(path.value.slice(0,-count))
}
function reset(){
  clearTimeout(timer)
  change([])
}
watch([()=>props.id,()=>props.seed],reset)
onBeforeUnmount(()=>clearTimeout(timer))
</script>

<template>
  <div class="encounter" :class="[id,{won:view.solved}]" :data-event-id="id">
    <div class="brief">
      <b>{{view.status}}</b>
      <div>{{view.goal}}</div>
    </div>
    <div class="scene">
      <svg viewBox="0 0 400 240" class="art" aria-hidden="true">
        <defs>
          <path :id="uid+'star'" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10" fill="#fff9bb"/>
          <g :id="uid+'puff'">
            <path d="M-47 0Q-58 -11 -41 -15Q-36 -32 -18 -22C-14 -48 22 -45 24 -23Q42 -29 44 -15Q63 -10 49 -1Q26 4 -47 0" fill="#fffced"/>
            <path d="M-48 -6Q-28 -5 -22 -12Q-7 -3 7 -9Q36 -8 36 -15Q55 -14 49 -2Q-28 4 -48 -3" fill="#ccecf3"/>
          </g>
          <template v-if="id==='whale'">
            <linearGradient :id="uid+'sea'" x2=".1" y2="1">
              <stop stop-color="#7bf8e0"/><stop offset=".5" stop-color="#2ab3da"/><stop offset="1" stop-color="#2265ac"/>
            </linearGradient>
            <linearGradient :id="uid+'blue'" x2=".15" y2="1">
              <stop stop-color="#64e3fa"/><stop offset="1" stop-color="#3375d1"/>
            </linearGradient>
            <g :id="uid+'coral'" stroke-linecap="round" fill="none">
              <path v-for="n in 2" :key="n" :stroke-width="n===1?14:10" :stroke="n===1?'#67405a':'#ff997e'" d="M0 0Q-7 -21 -1 -62M-3 -38Q-20 -39 -23 -56M-3 -18Q17 -18 17 -39"/>
              <path stroke="#ffc48f" stroke-width="3" d="M-3 -52l1 -9M-24 -55l3 7M15 -38l-1 5"/>
            </g>
          </template>
          <template v-else-if="id==='orchard'">
            <linearGradient :id="uid+'field'" x2="0" y2="1">
              <stop stop-color="#92e6ef"/><stop offset=".48" stop-color="#fff3b8"/><stop offset=".49" stop-color="#cfed78"/><stop offset="1" stop-color="#7cbd57"/>
            </linearGradient>
            <g :id="uid+'apple'" stroke="#854027" stroke-width="2">
              <path d="M0 -7C15 -16 14 7 4 10Q1 12 -2 10C-13 13 -18 -15 0 -7" fill="#ee5445"/>
              <path d="M-9 -2Q-8 -6 -4 -5" stroke="#ffeaaa" fill="none" stroke-width="3"/>
              <path d="M0 -5Q2 -13 -3 -15" fill="none" stroke-width="3"/>
              <path d="M1 -9Q0 -18 11 -16Q9 -9 1 -9" fill="#92cf49" stroke="#457b39"/>
            </g>
            <g :id="uid+'tree'" stroke="#74431e" stroke-width="2.5">
              <path d="M-28 0Q-9 -8 -13 -56L-41 -90L-3 -68L34 -95L11 -57Q7 -10 24 -1" fill="#ab7034"/>
              <path d="M-9 -46Q-4 -28 -12 -10M5 -38V-18" stroke="#e5ac5e" fill="none" stroke-width="4"/>
              <path d="M-67 -67Q-95 -69 -83 -100Q-94 -123 -62 -141Q-43 -177 -6 -158Q29 -174 47 -148Q77 -152 76 -123Q100 -103 78 -84Q77 -54 48 -60Q20 -45 0 -57Q-24 -41 -43 -60Q-63 -52 -67 -67" stroke="#396137" fill="#4baf55"/>
              <path d="M-74 -106Q-84 -132 -56 -138Q-34 -174 -2 -151Q38 -169 40 -143Q80 -146 65 -115Q67 -90 27 -91Q13 -69 -10 -87Q-53 -77 -74 -106" stroke="none" fill="#99d84f"/>
              <path d="M-50 -80l8 -3M-13 -110l5 -4M14 -132l8 3M37 -73l3 -5" stroke="#d7ed67" stroke-width="6"/>
              <use v-for="(pt,i) in [[-64,-95],[-29,-126],[-19,-79],[14,-100],[52,-112],[59,-77]]" :key="i" :href="link('apple')" :x="pt[0]" :y="pt[1]"/>
            </g>
            <g :id="uid+'basket'" stroke="#774726" stroke-width="2.6">
              <ellipse cy="40" rx="60" ry="8" stroke="none" fill="#3c572e" opacity=".35"/>
              <path d="M-51 -15L-44 35Q-2 46 44 35L51 -15Z" fill="#eaa452"/>
              <g fill="none">
                <path d="M-49 -1Q0 9 49 -1M-45 17Q0 26 45 17M-37 -7L-32 36M37 -7L32 36" stroke="#9e5f31"/>
                <path d="M-43 9L-41 13M43 9L41 13" stroke="#fff39e"/>
              </g>
              <use v-for="(pt,i) in [[-30,-30],[1,-33],[30,-31],[-11,-24],[16,-21],[41,-18],[-39,-17]]" :key="i" :href="link('apple')" :transform="'translate('+pt.join(' ')+') scale(1.22)'"/>
              <path d="M-56 -19Q0 -9 56 -19V-7Q0 3 -56 -7Z" fill="#ffcc72"/>
              <path d="M-51 -15Q-1 -7 51 -15" stroke="#ffeaa0" fill="none"/>
            </g>
          </template>
          <template v-else>
            <linearGradient :id="uid+'sky'" x2="0" y2="1">
              <stop stop-color="#77c0f2"/><stop offset=".55" stop-color="#ffdfbf"/><stop offset="1" stop-color="#ffb98d"/>
            </linearGradient>
          </template>
        </defs>
        <g v-if="id==='whale'">
          <rect width="400" height="240" :fill="paint('sea')"/>
          <path d="M50 0L0 85V210L88 0M100 0L57 182L124 0M220 0L230 202L266 0M346 0L400 219V98L370 0" fill="#ebffdb" opacity=".19"/>
          <path d="M0 0V13Q30 24 66 11Q90 24 130 8Q177 27 220 7Q249 23 293 10Q323 25 352 10Q380 21 400 9V0Z" fill="#cbfff1" opacity=".72"/>
          <path d="M0 182Q56 188 88 214Q206 259 350 188L400 182V240H0Z" fill="#244d85"/>
          <path d="M0 208Q80 202 142 232Q313 238 400 205V240H0Z" fill="#328495"/>
          <use :href="link('coral')" x="24" y="230"/>
          <use :href="link('coral')" transform="translate(374 235) scale(-1.18 1.18)"/>
          <path d="M-7 215Q38 225 48 185Q61 176 62 207Q74 193 85 200L76 220L96 235L84 245H0ZM321 243Q303 208 325 213L332 218Q322 173 340 198L357 220Q377 210 415 229V244Z" fill="#34c399" stroke="#205b67" stroke-width="3"/>
          <circle v-for="n in 19" :key="n" :cx="n*113%400" :cy="26+n*39%193" :r="2+n%5" fill="#cffafa" fill-opacity=".35" stroke="#f0ffdd" stroke-width="1.5" opacity=".75"/>
          <g class="whale-body" transform="translate(197 176)">
            <path d="M44 -2Q54 6 65 -7Q51 -9 49 -26Q68 -26 72 -14Q80 -32 94 -26Q95 -10 80 -2Q76 35 8 39Q-47 41 -53 9C-63 -47 28 -60 44 -2" :fill="paint('blue')" stroke="#16395b" stroke-width="3.5"/>
            <path d="M-50 8Q-18 26 1 12Q14 38 61 19Q38 40 -6 37Q-44 33 -50 8" fill="#f4fff9"/>
            <path d="M-48 8Q-37 14 -31 7M-36 -20Q-27 -31 -11 -31" stroke="#244664" fill="none" stroke-width="3"/>
            <path d="M-35 -21Q-27 -32 -11 -32" stroke="#9af8ff" fill="none" stroke-width="5"/>
            <path d="M22 5Q27 18 47 20Q28 38 11 17" fill="#499adc" stroke="#274a71" stroke-width="3"/>
            <ellipse cx="-11" cy="6" rx="8" ry="4" fill="#ffaaa2"/>
            <path v-if="!view.solved" d="M-22 -3Q-17 5 -10 -3" fill="none" stroke="#163651" stroke-width="3"/>
            <g v-else><circle cx="-16" cy="-4" r="6" fill="#163651"/><circle cx="-18" cy="-5" r="2" fill="white"/></g>
            <path d="M-6 -47Q-19 -69 -26 -59Q-30 -51 -6 -47M-3 -47Q2 -68 11 -59Q15 -53 -3 -47" fill="#d2ffff" stroke="#6ce9fe" stroke-width="1.8"/>
          </g>
        </g>
        <g v-else-if="id==='orchard'">
          <rect width="400" height="240" :fill="paint('field')"/>
          <circle cx="152" cy="35" r="23" fill="#fff3a2" stroke="#fffad7" stroke-width="4"/>
          <use :href="link('puff')" x="238" y="53"/>
          <path d="M0 124Q94 65 172 95Q285 72 400 112V139H0Z" fill="#85bc58"/>
          <path d="M0 97Q72 91 216 129Q338 94 400 112V158H0Z" fill="#c1e770"/>
          <use :href="link('tree')" transform="translate(49 143) scale(1.22)"/>
          <use :href="link('tree')" transform="translate(356 138) scale(-1.1 1.1)"/>
          <g v-for="n in 12" :key="n" :transform="'translate('+(n*103%390)+' '+(115+n*37%125)+')'">
            <path d="M0 0L-4 -6L3 -2L7 -7L6 0" fill="#639e4b"/>
            <path d="M8 0l3 -5 4 4 1 5 -6 1Z" fill="#fffcea"/>
            <circle cx="12" cy="1" r="2" fill="#f6aa3b"/>
          </g>
          <g v-for="(x,i) in basketX" :key="i" :transform="'translate('+x+' 177)'">
            <use :href="link('basket')" :class="{'lift':chosen===i}"/>
          </g>
        </g>
        <g v-else>
          <rect width="400" height="240" :fill="paint('sky')"/>
          <circle cx="337" cy="67" r="42" fill="#fff197" stroke="#ffeba2" stroke-width="9" opacity=".85"/>
          <path d="M0 185L89 96L143 160L218 126L282 169L330 118L400 150V240H0Z" fill="#afa2b3"/>
          <path d="M48 137L89 96L118 130L97 124L81 143L73 127ZM298 152L330 118L374 138L337 137L327 146L318 141" fill="#ffe5d5"/>
          <path d="M0 169Q32 124 91 158Q116 115 230 174Q323 149 400 168V240H0Z" fill="#e7a497"/>
          <use :href="link('puff')" x="22" y="72"/>
          <use :href="link('puff')" x="380" y="97"/>
          <use :href="link('puff')" transform="translate(219 94) scale(.55)"/>
          <g stroke="#fff5e8" stroke-width="2.5" fill="none" opacity=".82">
            <path d="M130 25H188q20 -1 15 10q-3 6 -8 1M169 41H124M250 87H289q19 0 13 -11q-6 -6 -8 0M59 111H111"/>
          </g>
          <g :style="{transform:'translate('+(86+path.length*70)+'px,62px)'}" class="kite">
            <g class="kite-tail">
              <path d="M0 38Q37 92 -57 94T-120 153" fill="none" stroke="#805041" stroke-width="2.4"/>
              <path v-for="(p,i) in [[4,59],[-17,87],[-57,94],[-94,98]]" :key="i" :transform="'translate('+p.join(' ')+') rotate('+i*27+')'" d="M-9 -5L-9 6L0 1L9 6V-5L0 -1Z" :fill="i%2?'#ffcb56':'#ef7664'" stroke="#914e42" stroke-width="1.6"/>
              <path d="M0 -42L-38 -10L0 43L38 -10Z" fill="#f76150" stroke="#66334c" stroke-width="3.2"/>
              <path d="M0 -39L-35 -11H0ZM0 -9V39L35 -9Z" fill="#ffdf65"/>
              <path d="M-36 -10H36M0 -40V40" stroke="#743e37" stroke-width="2"/>
              <path d="M0 -24L11 -10L0 9L-11 -10Z" fill="#fff4ca" stroke="#933742" stroke-width="2"/>
              <path d="M0 -18L6 -10L0 2L-6 -10Z" fill="#2aa5b7"/>
            </g>
          </g>
          <g v-for="(x,i) in basketX" :key="i" :transform="'translate('+x+' 211) scale(1.12)'">
            <use :href="link('puff')" :opacity="consumed(i) ? .45 : 1"/>
          </g>
        </g>
        <use v-for="(p,i) in [[128,34],[273,63],[45,22],[355,37],[155,91],[305,104]]" :key="'star'+i" :href="link('star')" :x="p[0]" :y="p[1]" class="twinkle" :style="{animationDelay:(i*.19)+'s'}"/>
      </svg>
      <button v-for="(value,i) in view.labels" :key="i" type="button"
        :style="position(i)" :disabled="view.solved||consumed(i)" :aria-label="label(value,i)"
        :aria-pressed="id==='orchard'?chosen===i:undefined"
        :data-event-pick="i" class="piece"
        :class="{used:consumed(i),selected:chosen===i,guided:guided&&view.next===i,miss:rejected===i}"
        @click="pick(i)">
        <span v-if="id==='orchard'" class="index">{{i+1}}</span>
        <b>{{consumed(i)?'✓':value}}</b>
      </button>
    </div>
    <div class="note" role="status" :class="{hint:guided,miss:rejected!==null}">{{message}}</div>
    <div class="encounter-tools">
      <button type="button" data-event-reset :disabled="view.solved" @click="reset">重来</button>
      <button v-if="id!=='whale'" type="button" data-event-undo :class="{guided:guided&&view.next===-1}" :disabled="!path.length||view.solved" @click="undo">撤回</button>
      <button type="button" data-event-hint :disabled="view.solved" @click="rejected=null;guided=!guided">{{guided?'收起':'提示'}}</button>
    </div>
  </div>
</template>

<style scoped>
.encounter{display:grid;justify-items:center;grid-template-columns:minmax(0,1fr);gap:12px;padding:16px 18px 20px;color:#164359;text-align:center}
.brief{font-size:15px;font-weight:700;line-height:1.5;text-wrap:balance}
.brief b{display:inline-block;font-size:16px;line-height:1.5;border-radius:15px;padding:4px 15px;background:#d5f5ed;color:#055e62;margin-bottom:8px}
.scene{position:relative;width:min(100%,480px);aspect-ratio:5/3;border-radius:19px;overflow:hidden;box-shadow:0 2px 0 2px #daae6f;isolation:isolate;container-type:inline-size}
.art{display:block;width:100%;height:100%;stroke-linecap:round;stroke-linejoin:round}
.piece{position:absolute;display:grid;place-items:center;translate:0;transform:translate(-50%,-50%);color:#103c64;font-size:clamp(13px,5.5cqw,23px);border-radius:16px;font-family:Verdana,Arial,sans-serif;transition:opacity .2s,scale .2s,background .18s}
.piece:active:not(:disabled),.piece:hover:not(:disabled){translate:none;filter:brightness(1.04)}
.whale .piece{width:21%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 33% 24%,white 0 4%,transparent 5%),radial-gradient(circle at 22% 33%,white 0 2%,transparent 3%),radial-gradient(ellipse at 47% 40%,#e7ffff 26%,#c5ffffef 51%,#6ee4f7e0 65%,#dbcaff 73%);border:2px solid #fff;box-shadow:0 3px #225f96,0 6px 9px #10357b55,inset 0 -4px 3px #7194d8;letter-spacing:-.02em}
.whale .piece b{text-shadow:0 1px white}
.whale .piece.used{border:none;box-shadow:none;font-size:27px;color:#fff6a0;text-shadow:0 2px #226899;background:#12577b33}
.orchard .piece{top:68%;height:50%;width:29.5%;gap:1px;grid-template-rows:27% 26% 39%}
.orchard .piece b{grid-row:3;min-width:60%;padding:2px 5px;border-radius:8px;border:2px solid #86562f;box-shadow:0 2px #6e321f;background:#fff9d8;color:#663318;font-size:clamp(15px,5.5cqw,25px)}
.index{border:2px solid #fff9df;box-shadow:0 2px #85501b;background:#185d5b;color:white;border-radius:50%;height:100%;aspect-ratio:1;display:grid;place-items:center;font-size:clamp(11px,4cqw,17px)}
.orchard .piece.selected{transform:translate(-50%,-55%);box-shadow:0 0 0 3px #fff989;background:#fff6981f}
.orchard .piece.selected b{background:#ffec7e}
.lift{transform:translateY(-7px)}
.cloud .piece{top:69%;background:linear-gradient(#fffdf2,#ffdfa2);box-shadow:0 4px #934a2b,0 6px 7px #8448283f,inset 0 0 0 2px #fffaf4;border:2px solid #8d4326;width:26%;height:29%;font-size:clamp(18px,6.5cqw,28px);color:#783921}
.cloud .used{background:#e6f9ee;border-color:#278e90;color:#16756c;box-shadow:0 3px #1c7476}
.piece.guided,.encounter-tools button.guided{outline:3px dashed #0e5158;outline-offset:2px;box-shadow:0 0 0 6px #ffed77}
.piece.miss{outline:4px solid #ec6d54;outline-offset:-3px}
.note{color:#426174;border-radius:12px;font-size:14px;font-weight:700;display:grid;align-items:center;line-height:1.46;min-height:42px;text-wrap:balance}
.note.hint{color:#92470c}.note.miss{color:#ae3929}.won .note{color:#007b61}
.encounter-tools{width:min(100%,480px);display:flex;gap:10px}
.encounter-tools button{flex:1;background:#e4f5ef;border:2px solid #61a395;box-shadow:0 3px #377974;color:#16585b;min-height:43px;border-radius:13px;font-size:15px;white-space:nowrap}
.encounter-tools button:disabled{filter:grayscale(.75);opacity:.6}
.encounter-tools button:last-child{color:#77440a;background:#ffe498;border-color:#f0ac46;box-shadow:0 3px #a97024}
.kite{transition:transform .38s ease-out}
.kite-tail{animation:breeze 3.7s ease-in-out infinite alternate}
.whale-body{animation:swim 3s ease-in-out infinite alternate}
.twinkle{animation:twinkle 1s ease-in-out infinite alternate}
@keyframes twinkle{to{opacity:.24}}
@keyframes swim{to{translate:3px -5px}}
@keyframes breeze{from{rotate:-7deg}to{rotate:6deg}}
@media(max-width:460px){.encounter{gap:9px;padding:14px 11px 19px}.brief{font-size:14px}.brief b{font-size:15px}.note{font-size:13px}.scene{border-radius:14px}}
@media(max-height:640px){.encounter{gap:8px;padding:12px}.scene{max-width:380px}}
@media(max-height:520px) and (orientation:landscape) and (min-width:480px){
  .encounter{grid-template-columns:minmax(0,1.7fr) minmax(164px,1fr);grid-template-rows:repeat(3,auto);align-items:center;gap:10px 14px;padding:12px 14px 17px}
  .scene{grid-area:1/1/4/2}
  .brief,.note,.encounter-tools{grid-column:2;width:100%}
  .brief,.note{font-size:13px;text-align:left;text-wrap:pretty}
  .brief b{font-size:13px;padding:5px 8px;margin-bottom:6px}
  .note{padding:6px 8px;background:#e7f2ec;min-height:56px}
  .note.hint{background:#fff2c4}
  .encounter-tools{gap:6px}
  .encounter-tools button{font-size:13px;border-radius:10px;min-height:39px}
}
@media(max-height:350px){.encounter{gap:6px 12px;padding:8px 10px 13px}.brief,.note{font-size:12px}.brief b{padding:4px;margin-bottom:4px}.note{padding:4px 5px}}
@media(prefers-reduced-motion:reduce){.twinkle,.kite-tail,.whale-body{animation:none}.kite,.piece{transition:none}}
</style>
