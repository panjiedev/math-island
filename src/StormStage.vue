<script setup lang="ts">
import {useId} from 'vue'
import Sprout from './Sprout.vue'
import StormWhale from './StormWhale.vue'
import type {Hat} from './party'
import type {Charm} from './storm'

defineProps<{
  scene:'story'|'call'|'ready'|'strike'|'block'|'hit'|'roar'|'won'|'lost'
  hat:Hat
  guarding?:boolean
  chapter?:number
  charm?:Charm|null
  incoming?:number
  rescued?:boolean
}>()
const id=useId()
const paint=(part:string)=>'url(#'+id+part+')'
const stars=[[23,22,6],[52,78,4],[117,33,6],[162,13,3],[184,81,8],[218,55,4],[252,27,8],
  [282,65,5],[319,18,4],[336,93,7],[352,54,5],[403,23,4],[505,15,8],[602,49,7],[611,119,5],[622,26,3]]
const spectrum=['#ff7182','#ffbc61','#fff5a5','#7affc9','#7eddff','#bb90ff']
</script>

<template>
<div class="storm-stage" :class="[scene, 'chapter-'+chapter]" aria-hidden="true">
  <svg class="panorama" viewBox="0 0 640 238" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <defs>
      <linearGradient :id="id+'sky'" x2="0" y2="1">
        <stop stop-color="#151d5c"/><stop offset=".42" stop-color="#5244ad"/><stop offset=".79" stop-color="#b06ece"/><stop offset="1" stop-color="#ffada4"/>
      </linearGradient>
      <linearGradient :id="id+'day'" x2="0" y2="1">
        <stop stop-color="#1979d8"/><stop offset=".64" stop-color="#4be2fc"/><stop offset="1" stop-color="#ffefae"/>
      </linearGradient>
      <linearGradient :id="id+'sea'" x2="0" y2="1">
        <stop stop-color="#73b3fd"/><stop offset=".24" stop-color="#3c85e9"/><stop offset=".64" stop-color="#0c58c0"/><stop offset="1" stop-color="#182977"/>
      </linearGradient>
      <linearGradient :id="id+'mist'" x2=".08" y2="1">
        <stop stop-color="#93daff"/><stop offset=".38" stop-color="#9289e6"/><stop offset="1" stop-color="#6752bc" stop-opacity=".25"/>
      </linearGradient>
      <linearGradient :id="id+'beam'">
        <stop stop-color="#fff9b4" stop-opacity=".04"/><stop offset="1" stop-color="#fff9b4" stop-opacity=".7"/>
      </linearGradient>
      <radialGradient :id="id+'glow'">
        <stop stop-color="#fffbd7"/><stop offset=".35" stop-color="#ffbd83" stop-opacity=".5"/><stop offset="1" stop-color="#ffc680" stop-opacity="0"/>
      </radialGradient>
      <radialGradient :id="id+'aura'">
        <stop stop-color="#41faff" stop-opacity=".8"/><stop offset="1" stop-color="#4287ff" stop-opacity="0"/>
      </radialGradient>
      <path :id="id+'flare'" d="M0-1Q.15-.12 .8 0 .13 .13 0 1-.12 .12-.8 0-.12-.13 0-1Z" fill="currentColor"/>
      <path :id="id+'cloud'" d="M0 55q1-14 21-13Q23 19 51 25C56-8 114-7 116 30Q134 24 141 40Q164 34 167 50Q180 50 184 59Z" :fill="paint('mist')"/>
      <path :id="id+'star'" d="M1-20 8-7 21-5 11 6 13 19 0 13-13 19-11 6-21-5-7-7Z" fill="#ffda45" stroke="#fffdd4" stroke-width="3"/>
      <g :id="id+'shell'" stroke="#6f3057" stroke-width="2.7">
        <path d="M-14 20C-36 10-27-14-9-19 11-25 30-9 27 8Q26 19 17 24L9 14Q-4 25-14 20Z" fill="#ff9587"/>
        <path d="M-14 20C-29 8-19-12-7-13 6-15 18-7 16 6 14 19-4 21-10 13-17 4-10-6-3-5 9-5 10 9 1 9Q-5 9-3 4" fill="#ffdb9c"/>
        <path d="M-14-3q1-5 8-6m12-4q10 4 13 11" stroke="#fffbe1" stroke-width="3"/>
      </g>
      <g :id="id+'ring'" stroke="#38255b" stroke-width="3.6">
        <circle r="21" fill="#fff7df"/>
        <circle r="15" stroke="#f24a38" stroke-width="11" stroke-dasharray="12 11.56" transform="rotate(-22)"/>
        <circle r="9" fill="currentColor"/>
      </g>
      <path :id="id+'song'" d="M-27-40v-26l28-5v26q2 10-12 8-10-5 5-12v-11l-15 3v18q-4 10-14 4-7-6 8-9ZM21-39v-14l12 5-2 4-6-2v14q-4 8-11 3-5-6 7-7Z"/>
    </defs>

    <!-- Twilight, the beacon, and its reflection. -->
    <rect width="640" height="171" :fill="paint('sky')"/>
    <circle cx="288" cy="150" r="142" :fill="paint('glow')" opacity=".54"/>
    <g v-if="scene==='won'" class="sunrise">
      <rect width="640" height="171" :fill="paint('day')"/>
      <path v-for="(color,i) in spectrum" :key="color" :d="'M46 168Q260 '+(-134+i*14)+' 475 168'" :stroke="color" stroke-width="8"/>
    </g>
    <g class="moon" v-else>
      <circle cx="78" cy="43" r="53" :fill="paint('glow')" opacity=".76"/>
      <path d="M80 19a24 24 0 1 0 19 38Q62 59 80 19Z" fill="#fff0a4" stroke="#fffbdc" stroke-width="2"/>
      <use :href="'#'+id+'flare'" transform="translate(91 35) scale(7)" color="#fff9de"/>
      <path d="m171 66 99-56m27 30 49-25" stroke="#b4ccff" opacity=".45"/>
    </g>
    <g color="#fff6c4">
      <circle v-for="n in 64" :key="n" :cx="(37*n)%641" :cy="(n*17+n*n)%111+3" :r=".4+(n%4)*.35" fill="white" opacity=".72"/>
      <use v-for="([x,y,size],i) in stars" :key="x" class="twinkle" :style="{animationDelay:(i%5)*-.5+'s'}"
        :href="'#'+id+'flare'" :transform="'translate('+x+' '+y+') scale('+size+')'"/>
    </g>
    <g class="mist" :opacity="scene==='won' ? .28 : .76">
      <use :href="'#'+id+'cloud'" transform="translate(-86 49) scale(1.14)"/>
      <use :href="'#'+id+'cloud'" transform="translate(137 95) scale(.64)"/>
      <use :href="'#'+id+'cloud'" transform="translate(301 88) scale(.7)"/>
      <use :href="'#'+id+'cloud'" transform="translate(513 42) scale(1.32)"/>
    </g>
    <path d="M-5 101Q47 78 93 127T164 144Q185 101 213 136L244 155L310 161Q341 112 395 124L581 157Q597 107 650 128V172H-5Z" fill="#564cb0" opacity=".84"/>
    <path d="M-5 109Q38 99 71 132L154 164L209 157L281 162L554 160Q596 145 650 108V172H-5Z" fill="#313780"/>
    <g stroke="#352865" stroke-width="2">
      <path d="M214 163Q218 150 235 151Q247 142 255 149Q263 139 276 144Q291 131 306 150Q322 149 324 164" fill="#3b4489"/>
      <path d="M241 151Q247 142 255 149Q263 139 276 144Q291 131 306 150Q285 141 276 151L258 154Z" fill="#536bbb" stroke="none"/>
      <path d="m266 144 5-37h13l5 36Z" fill="#ffe8c4"/>
      <path d="m270 113 15 6 1 8-17-6Zm-2 16 20 7 1 7-22-6Z" fill="#e86863" stroke="none"/>
      <path d="M265 107h25l-3 4h-19ZM269 107V96h17v11" fill="#ffd954"/>
      <path d="M265 97 278 87 290 97Z" fill="#f3736e"/>
      <path d="M278 87v-5"/>
    </g>
    <path class="light" d="M0 26 279 101 0 114Z" :fill="paint('beam')"/>
    <path v-if="scene==='story'&&chapter===3" d="M278 101 658 7 658 195Z" fill="#56f4ff" opacity=".54"/>
    <circle cx="277" cy="101" r="24" :fill="paint('glow')"/>
    <path d="M0 164H640V238H0Z" :fill="paint('sea')"/>
    <path d="M215 164h128m-104 4h61m-45 6h56m-83 9h40m-32 7h64m-54 9h25m17-12h24" stroke="#ffdec0" stroke-width="2.5" opacity=".75"/>
    <path d="M0 164h171m-134 9h35m87 6h52m139-5h57m62-9h201m-76 7h39m-278 14h35m158 0h92" stroke="#bdffff" opacity=".8" stroke-width="2"/>
    <ellipse cx="474" cy="196" rx="119" ry="12" fill="#222b77" opacity=".54"/>
    <ellipse cx="125" cy="212" rx="101" ry="10" fill="#131758" opacity=".63"/>
    <g class="swell">
      <path d="M-32 200Q-9 183 14 188T88 200L168 203Q178 188 208 194T285 205Q327 180 383 192T477 205T579 190T674 185V246H-32Z" fill="#193692" opacity=".7"/>
      <path d="M-6 191q15-9 38 0m175 4q21 0 38 7m66-7q24-10 52-6m13 2 18 4m106 10q38-4 54-11m9-3q38-14 78-2" stroke="#79d7ff" stroke-width="3"/>
      <path d="M223 211h13m69 7h36m37-18h9m6 9h34m45 2h14m-57 12h31m123-22h37m-63 11h16" stroke="#3e9ae6" stroke-width="3"/>
    </g>
  </svg>

  <svg v-if="scene==='story'||(scene==='won'&&rescued)" class="clue" viewBox="-46 -86 92 125" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <circle r="48" :fill="paint('glow')"/>
    <g v-if="chapter===1" class="paper">
      <path d="M-39 8 24-26 37 14 5 24Z" stroke="#332d72" stroke-width="3" fill="#ffebb7"/>
      <path d="M17-36 7 5 26 14Z" fill="#fffef1" stroke="#332d72" stroke-width="3"/>
      <path d="m-42-8 51 14 33-23-10 32-23 12-40-9Z" fill="#fffde7" stroke="#332d72" stroke-width="3"/>
      <path d="m10 8 1 15 18-9 8-23Z" fill="#ffd88f"/>
      <path d="M-43 26q11-7 21-2 8 4 14 2t15 1q9 4 17-3t19-6" stroke="#87f9ff" stroke-width="5"/>
    </g>
    <use v-else-if="chapter===0" :href="'#'+id+'shell'" class="paper"/>
    <g v-else>
      <use :href="'#'+id+'star'"/>
      <use :href="'#'+id+'flare'" transform="translate(33 -4) scale(10)" color="white"/>
    </g>
    <g v-if="chapter!==1" class="notes" fill="#ffe563" stroke="#fff" stroke-width="2.4">
      <use :href="'#'+id+'song'" stroke="#373071" stroke-width="7"/>
      <use :href="'#'+id+'song'"/>
    </g>
  </svg>

  <div class="pilot">
    <div class="boat">
      <Sprout :hat="hat"/>
      <svg viewBox="0 0 200 174" fill="none" stroke="#38255b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M16 120Q65 142 188 110Q178 154 155 165Q117 177 50 166Q29 151 16 120Z" fill="#dd572d"/>
        <path d="M30 138q32 19 136-4l-12 18q-43 14-107 7Z" fill="#ff9637" stroke="none"/>
        <path d="m70 158 62-3" stroke="#f96932"/>
        <path d="M13 115Q82 138 190 103l-4 16Q99 149 17 129Z" fill="#ffda51"/>
        <path d="M21 121q27 8 68 7m43-5 47-11" stroke="#fff9cd" stroke-width="4.4"/>
        <use v-if="scene!=='lost'" :href="'#'+id+'ring'" x="68" y="142" color="#c64332"/>
        <path d="m145 116 8 10 14-1-6 12 4 12-14-3-11 7-1-14-9-8 12-4Z" fill="#fff067"/>
        <g v-if="charm" class="charm">
          <circle cx="171" cy="94" r="40" :fill="paint('glow')" stroke="none"/>
          <g v-if="charm==='lamp'" stroke-width="3">
            <circle cx="169" cy="76" r="7"/>
            <path d="M155 85h28l-4 24-20 2Z" fill="#fff791"/>
            <path d="M152 86q15-19 33-3l-1 4-30 2Zm4 28 3-6 21-2 5 6Z" fill="#fd8853"/>
            <use :href="'#'+id+'flare'" transform="translate(169 97) scale(10)" stroke="none" color="white"/>
          </g>
          <use v-else :href="'#'+id+'shell'" transform="translate(168 97) rotate(8) scale(.68)"/>
        </g>
        <path d="M11 164q-13-17-4-19 4-1 16 14-7-15 0-15 5 0 11 12 9-12 24 7 7-6 20 4m67-2q20-21 25-11 10-21 16-15 3 3-5 16l16-6" stroke="#bcfcff" stroke-width="5" fill="#339fee"/>
      </svg>
    </div>
    <svg v-if="guarding||scene==='block'" class="shield" viewBox="0 0 200 174" fill="none" stroke-linejoin="round">
      <path d="M4 112Q-5 8 94 3Q201 3 198 110" fill="#4aefff" fill-opacity=".21" stroke="#9cffff" stroke-width="4"/>
      <path d="M24 62q10-28 37-37" stroke-linecap="round" stroke="#efffff" stroke-width="6"/>
      <path d="M177 56q-7 8-23 8-1 31 23 43 24-12 23-43-16 0-23-8Z" fill="#188ffa" stroke="#caffff" stroke-width="3"/>
      <path d="m165 80 9 9 14-17" stroke="white" stroke-width="6"/>
    </svg>
  </div>

  <div class="levitate">
    <StormWhale class="actor" :happy="scene==='won'" :sleeping="scene==='story'&&chapter!==3"
      :charging="scene==='roar'||scene==='block'||scene==='hit'" :tangled="scene!=='story'||chapter!==0"/>
  </div>

  <svg class="panorama" viewBox="0 0 640 238" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g class="current">
      <path d="M-44 196Q-4 192 28 210T128 218T228 221Q273 227 317 216T420 228T523 219T681 210V268H-44Z" fill="#139fdf"/>
      <path d="M-44 196Q-4 192 28 210T128 218T228 221Q273 227 317 216T420 228T523 219T681 210" stroke="#97f4ff" stroke-width="4"/>
      <path d="M-5 213q46 29 112 16m83-6q45 9 73 4m21-4q36-9 53-6m201 7q42-14 82-11" stroke="#51dbff" stroke-width="5"/>
    </g>
    <g v-if="scene==='lost'" class="breaker">
      <path d="M455 262Q330 170 203 159Q91 149 108 191Q114 174 160 209L193 260Z" fill="#148ce1" stroke="#72ddff" stroke-width="4"/>
      <path d="M356 223Q307 156 242 172Q192 136 166 164Q114 146 108 191Q137 172 170 207" stroke="white" stroke-width="9"/>
      <circle cx="187" cy="126" r="6" fill="white"/><circle cx="147" cy="142" r="4" fill="#6cfaff"/>
    </g>
    <g v-if="scene==='strike'" class="comet">
      <path d="M-103-3Q-62-16 0-5V8Q-46 15-103-3" :fill="paint('beam')"/>
      <circle r="49" :fill="paint('glow')"/>
      <use :href="'#'+id+'star'"/>
      <path d="m-13-2 7-2 6-10" stroke="#fffde3" stroke-width="3"/>
      <use :href="'#'+id+'flare'" transform="translate(-44 -11) scale(8)" color="#fff"/>
      <use :href="'#'+id+'flare'" transform="translate(-63 8) scale(5)" color="#fff"/>
    </g>
    <g v-if="scene==='call'||scene==='roar'" class="charge">
      <circle cx="353" cy="37" r="105" :fill="paint('glow')"/>
      <circle v-for="r in [40,60]" :key="r" cx="353" cy="37" :r="r" stroke="#fffabc" stroke-width="3"/>
      <path d="M269-5 303 30 267 27 319 66M453-9 410 20 432 22 403 42" stroke="#ffef7d" stroke-width="5"/>
      <use :href="'#'+id+'flare'" transform="translate(353 37) scale(35)" color="#fff"/>
    </g>
    <g v-if="(scene==='hit'||scene==='block')&&incoming===1" class="waterball">
      <path d="M89 8Q27-37 4-27Q-38-12-18 15Q5 38 68 7" fill="#22aeed" stroke="#b3ffff" stroke-width="4"/>
      <path d="M-16 1Q-10-28 19-18L57-5Q20-9 17-2" stroke="#fff" stroke-width="5"/>
      <circle cx="50" cy="-20" r="5" fill="#88fcff"/><circle cx="70" cy="17" r="6" fill="white"/>
    </g>
    <g v-else-if="(scene==='hit'||scene==='block')&&incoming!==0" class="lightning">
      <path :id="id+'bolt'" :d="'M361 32 274 62 295 67 223 91 252 98 '+(scene==='hit'?'139 138':'200 121')+'M383 44 347 80 363 80 290 126 307 129 217 154'"/>
      <use :href="'#'+id+'bolt'" stroke="#ffce2e" stroke-width="14"/>
      <use :href="'#'+id+'bolt'" stroke="#fffde5" stroke-width="6"/>
      <path d="M278 73 229 62 233 54 204 53M282 86 293 120 280 115 285 134" stroke="#fffc9b" stroke-width="4"/>
    </g>
    <g v-if="['strike','hit','block'].includes(scene)"
      :transform="scene==='strike'?'translate(356 139)':scene==='hit'?'translate(130 135)':'translate(205 120)'">
      <g class="burst">
        <circle r="85" :fill="paint(scene==='block'?'aura':'glow')"/>
        <circle r="39" stroke="#fffedf" stroke-width="4"/>
        <path v-for="n in 12" :key="n" :transform="'rotate('+n*30+')'" d="M-3 45 0 67 3 45Z" :fill="n%2?'white':'#ffde61'"/>
        <use :href="'#'+id+'flare'" transform="scale(43)" color="#fff"/>
      </g>
    </g>
    <g v-if="scene==='won'">
      <g v-for="([x,y,size],i) in stars" :key="i" :transform="'translate('+x+' '+(y*1.8)+') scale('+size/13+')'">
        <g class="shower" :style="{animationDelay:(i%5)*.14+'s'}"><use :href="'#'+id+'star'"/></g>
      </g>
    </g>
  </svg>
  <svg v-if="scene==='lost'" class="buoy" :class="{safe:rescued}" viewBox="-29 -29 58 58" color="#278de3">
    <g class="paper">
      <use :href="'#'+id+'ring'"/>
      <path d="M-27 13q6-4 12 0t13 0 13 0 13 0" fill="none" stroke="#bfffff" stroke-linecap="round" stroke-width="4.2"/>
    </g>
  </svg>
</div>
</template>

<style scoped>
.storm-stage{position:relative;isolation:isolate;width:100%;aspect-ratio:640/238;min-height:154px;overflow:hidden;pointer-events:none;container-type:size;background:#32347f}
.panorama,.boat svg,.shield,.boat,.actor{position:absolute;inset:0;width:100%;height:100%;display:block}
.pilot{position:absolute;bottom:8%;left:19%;width:34%;width:min(34%,92cqh);aspect-ratio:200/174;transform:translateX(-50%)}
.story .pilot,.call .pilot,.won .pilot{width:min(34%, max(62cqh, 106cqh - 43px))}
.clue{position:absolute;bottom:11%;left:43%;width:14%;height:52%;overflow:visible;transform:translateX(-50%)}
.paper{animation:float 2s ease-in-out infinite alternate}
.notes{animation:sing 2.7s ease-in-out infinite}
.charm{animation:gift .44s ease-out;transform-origin:168px 94px}
.boat{transform-origin:50% 86%;animation:bob 2.9s ease-in-out infinite alternate}
.boat .sprout{position:absolute;left:15%;bottom:20%;width:68%}
.shield{overflow:visible;animation:shield .35s ease-out}
.levitate{position:absolute;width:50%;height:94%;right:1%;top:3%;animation:float 2.7s ease-in-out infinite alternate}
@container (min-aspect-ratio:16/5){.levitate{right:5%}.pilot{left:22%}}
.actor{transform-origin:50% 54%}
.twinkle{animation:sparkle 1.45s ease-in-out infinite alternate}
.mist{animation:drift 14s ease-in-out infinite alternate}
.swell{animation:drift 3s ease-in-out infinite alternate-reverse}
.current{animation:drift 3.7s ease-in-out infinite alternate}
.light{transform-origin:277px 101px;animation:beacon 6s ease-in-out infinite alternate}
.story .actor{opacity:.85;filter:brightness(.7)}
.story.chapter-0 .actor{opacity:.53;filter:brightness(.4)}
.story.chapter-3 .actor{opacity:1;filter:none}
.call .actor{animation:arrive 1.25s ease-out}
.strike .actor{animation:recoil .85s ease-out}
.strike .boat{animation:push .8s ease-out}
.roar .actor{animation:flex .8s ease-in-out}
.charge{animation:charge .84s ease-out both;transform-origin:353px 37px}
.comet{animation:shoot .82s ease-out both}
.burst{animation:impact .42s .36s ease-out both}
.lightning{animation:zap .66s ease-out both}
.waterball{animation:splash .78s ease-in-out both}
.block .actor,.hit .actor{animation:lunge .8s ease-out}
.hit .boat{animation:toss .82s ease-out}
.lost .boat{animation:retreat 1.9s ease-in-out forwards}
.breaker{animation:break-wave 1.85s ease-out both}
.buoy{position:absolute;width:14%;bottom:7%;left:36%;overflow:visible;animation:throw-ring 1.8s ease-in-out}
.buoy.safe{animation:catch-ring .91s ease-in-out both}
.won .actor{animation:celebrate 1.85s ease-out}
.won .clue{width:20%;height:66%;animation:gift .5s ease-out}
.sunrise{animation:dawn 1.36s ease-out}
.shower{animation:rain 2s ease-out both}
@keyframes sparkle{from{opacity:.34}to{opacity:1}}
@keyframes sing{0%{opacity:0;transform:translateY(20px)}30%,65%{opacity:1}100%{opacity:0;transform:translateY(-18px)}}
@keyframes gift{0%{transform:scale(.3)}65%{transform:scale(1.18)}}
@keyframes splash{0%{opacity:0;transform:translate(393px,130px)}20%{opacity:1}53%{opacity:1;transform:translate(212px,130px)}70%,100%{opacity:0;transform:translate(155px,130px)}}
@keyframes beacon{0%{transform:rotate(3deg);opacity:.3}50%{opacity:.89}100%{transform:rotate(-21deg);opacity:.27}}
@keyframes drift{from{transform:translateX(-13px)}to{transform:translateX(15px)}}
@keyframes bob{from{transform:translateY(1.7%) rotate(-3deg)}to{transform:translateY(-1.6%) rotate(2deg)}}
@keyframes float{from{transform:translateY(-2%)}to{transform:translateY(3%)}}
@keyframes shield{from{opacity:.2;transform:scale(.4)}to{opacity:1;transform:scale(1)}}
@keyframes arrive{0%{transform:translate(55%,77%) rotate(-25deg) scale(.5);opacity:0}51%{transform:translate(-8%,-6%) rotate(-8deg) scale(1.04)}76%{transform:translate(2%,4%) rotate(6deg)}}
@keyframes recoil{0%,44%{transform:none}58%{transform:translate(10%,-2%) rotate(9deg)}72%{transform:translate(4%,2%) rotate(-3deg)}}
@keyframes push{0%,100%{transform:none}15%{transform:translate(-4%,2%) rotate(-6deg)}40%{transform:translate(4%,-8%) rotate(4deg)}}
@keyframes flex{0%,100%{transform:none}54%{transform:scale(1.06) rotate(6deg)}}
@keyframes charge{0%{transform:scale(1.6);opacity:0}50%{transform:scale(1);opacity:1}100%{transform:scale(.27);opacity:0}}
@keyframes shoot{0%{transform:translate(164px,144px) scale(.4);opacity:0}12%{opacity:1}30%{transform:translate(252px,79px) rotate(-15deg) scale(1.15)}52%{transform:translate(357px,137px) rotate(21deg);opacity:1}59%,100%{transform:translate(370px,145px) scale(.2);opacity:0}}
@keyframes impact{0%{opacity:0;transform:scale(.23)}30%{opacity:1}100%{opacity:0;transform:scale(1.33)}}
@keyframes zap{0%,20%{clip-path:inset(0 0 0 60%);opacity:0}58%{clip-path:inset(0);opacity:1}100%{clip-path:inset(0 50% 0 0);opacity:0}}
@keyframes lunge{0%,100%{transform:none}21%{transform:translateX(3%) rotate(4deg)}45%{transform:translateX(-8%) rotate(-7deg)}}
@keyframes toss{0%,42%{transform:none}62%{transform:translate(-8%,-6%) rotate(-10deg)}82%{transform:translate(1%,3%) rotate(6deg)}}
@keyframes retreat{0%{transform:none}25%{transform:translate(7%,-5%) rotate(-6deg)}48%{transform:translate(-10%,-12%) rotate(-10deg)}68%{transform:translate(-13%,4%) rotate(6deg)}100%{transform:translate(-8%,1%) rotate(-2deg)}}
@keyframes break-wave{0%{transform:translate(220px,87px)}43%{transform:translate(-39px,-12px)}100%{transform:translate(-331px,73px)}}
@keyframes throw-ring{0%,38%{transform:translate(-200%,-5%) scale(.75)}72%{transform:translate(-56%,-127%) rotate(180deg)}100%{transform:rotate(360deg)}}
@keyframes catch-ring{0%{transform:none}65%{transform:translate(-108%,-26%) scale(1.14)}100%{transform:translate(-179%,-13%) scale(.78)}}
@keyframes celebrate{0%{transform:translateY(4%) scale(.86)}39%{transform:translateY(-5%) rotate(7deg)}60%{transform:translateY(4%) rotate(-6deg)}80%{transform:translateY(-2%) rotate(2deg)}}
@keyframes dawn{from{opacity:0}to{opacity:1}}
@keyframes rain{0%{transform:translateY(-260px) rotate(-40deg);opacity:0}36%{opacity:1}100%{transform:translateY(140px) rotate(75deg);opacity:0}}
@media(prefers-reduced-motion:reduce){
  .storm-stage *{animation:none!important}
  .comet{transform:translate(260px,114px)}
  .waterball{transform:translate(246px,114px)}
  .charge,.burst{opacity:.7}
  .breaker{transform:translate(-30px,29px)}
  .buoy.safe{transform:translate(-179%,-13%) scale(.78)}
}
</style>
