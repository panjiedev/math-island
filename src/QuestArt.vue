<script setup lang="ts">
import {useId} from 'vue'
defineProps<{type:'scroll'|'balloon'|'whale'|'orchard'|'cloud'|'wings'|'comet'|'crown'}>()
const uid=useId()
const paint=(name:string)=>'url(#'+uid+name+')'
</script>

<template>
<svg class="quest-art" viewBox="0 0 96 96" aria-hidden="true" fill="none" stroke="#553329" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  <defs>
    <linearGradient :id="uid+'gold'" x2=".12" y2="1">
      <stop stop-color="#fff7a1"/><stop offset=".46" stop-color="#ffd238"/><stop offset="1" stop-color="#ff8d13"/>
    </linearGradient>
    <radialGradient v-if="type==='balloon'||type==='orchard'||type==='crown'" :id="uid+'red'" cx=".35" cy=".27" r=".75">
      <stop stop-color="#ffaf6e"/><stop offset=".5" stop-color="#ff6244"/><stop offset="1" stop-color="#d5253f"/>
    </radialGradient>
    <linearGradient v-if="type==='wings'||type==='whale'||type==='balloon'" :id="uid+'sea'" x2=".18" y2="1">
      <stop stop-color="#b4fff6"/><stop offset=".42" stop-color="#22e6ec"/><stop offset="1" stop-color="#1682d1"/>
    </linearGradient>
    <linearGradient v-if="type==='comet'" :id="uid+'rose'" x2=".45" y2="1">
      <stop stop-color="#fff3c0"/><stop offset=".38" stop-color="#ff93da"/><stop offset=".84" stop-color="#fb55c3"/><stop offset="1" stop-color="#c843e0"/>
    </linearGradient>
  </defs>

  <g v-if="type==='scroll'" transform="rotate(-9 48 48)">
    <path d="M20 10H78q10 0 10 10v8H65v40q1 15-10 15H16q9-6 5-25Z" fill="#dc8544"/>
    <path d="M9 23Q8 10 20 10h57c-18 5 9 64-12 72H14C28 70 5 43 9 23Z" fill="#ffe39b"/>
    <path d="M16 32q-5-18 7-18h44q-5 10-1 43H19Z" fill="#fff5cf" stroke="none"/>
    <path d="M18 26h35M21 38h15M23 49h9" stroke="#b87537" stroke-width="5"/>
    <path d="M67 82H16C5 82 3 72 7 62h49c-1 11 2 17 11 20Z" fill="#f4ad56"/>
    <path d="M10 68h40" stroke="#fff4b9" stroke-width="5"/>
    <path d="m48 52-8 34 12-5 6 8 7-26 8 21 5-10 11 3-13-29Z" fill="#f44538" stroke-width="3.5"/>
    <path d="m61 28 8 13 15 2-11 11 3 15-15-7-14 7 2-15-11-11 16-2Z" :fill="paint('gold')"/>
    <path d="m48 46 9-1 4-8" stroke="#fffbd5" stroke-width="4"/>
  </g>

  <g v-else-if="type==='balloon'">
    <path d="m32 54 7 24m25-24-7 24" stroke-width="4"/>
    <path d="M37 66C23 54 12 47 12 31 12 14 29 4 48 4s36 10 36 27c0 16-11 23-25 35Z" :fill="paint('red')"/>
    <path d="M39 64C32 54 24 44 24 32 24 15 36 6 48 6s24 9 24 26c0 12-8 22-15 32Z" fill="#ffefaf" stroke="#aa4c35" stroke-width="2.6"/>
    <path d="M44 64C35 36 37 15 48 6c11 9 13 30 4 58Z" :fill="paint('sea')" stroke="#27627a" stroke-width="2.6"/>
    <path d="M16 41Q31 54 37 41q11 12 22 0 6 13 21 0" stroke="#87472a" stroke-width="2.8"/>
    <path d="M20 24q3-6 9-9m3 10 3-7" stroke="#fffdf3" stroke-width="5"/>
    <rect x="34" y="59" width="28" height="8" rx="4" :fill="paint('gold')" stroke-width="3.5"/>
    <path d="M34 74h28l-2 13q-1 5-6 5H42q-5 0-6-5Z" fill="#d88340"/>
    <path d="M38 78h11v10H40Z" fill="#ffbc63" stroke="none"/>
    <rect x="32" y="72" width="32" height="7" rx="3.5" :fill="paint('gold')" stroke-width="3"/>
  </g>

  <g v-else-if="type==='whale'" stroke="#193e5c">
    <path d="M30 34C29 17 6 26 12 14c5-9 17-2 21 9C33 10 48 0 52 10c5 11-14 5-15 24" :fill="paint('sea')" stroke-width="3.5"/>
    <circle cx="58" cy="21" r="4" fill="#50e1fe" stroke-width="3"/>
    <path d="M71 52C62 49 58 39 60 32q11 1 15 9 4-10 16-10 1 15-12 21C77 75 57 88 36 88 17 88 4 77 4 59c0-19 13-31 30-31 22 0 24 22 37 24Z" fill="#3eaefa"/>
    <path d="M7 60Q9 31 34 31c16 0 19 15 31 21-8 9-21 7-34 2Q18 49 7 60Z" :fill="paint('sea')" stroke="none"/>
    <path d="M7 65c14 12 37 10 57 8-19 20-52 14-57-8Z" fill="#fff8df" stroke="none"/>
    <path d="M7 63q12 8 20-1" stroke-width="3.2"/>
    <path d="M19 41q5-6 14-6" stroke="white" stroke-width="5"/>
    <ellipse cx="35" cy="54" rx="5" ry="6" fill="#27334c" stroke="none"/>
    <circle cx="34" cy="52" r="2" fill="white" stroke="none"/>
    <ellipse cx="41" cy="63" rx="5" ry="3" fill="#ff94a0" stroke="none"/>
    <path d="M51 60q8 9 19 6c-1 11-15 16-23 4" fill="#3088e0" stroke-width="3.3"/>
  </g>

  <g v-else-if="type==='orchard'">
    <path d="M17 52Q17 10 49 10T79 52" stroke-width="12"/>
    <path d="M17 52Q17 10 49 10T79 52" stroke="#f9b758" stroke-width="5"/>
    <path d="M48 24q-6-7-5-15"/>
    <path d="M47 19Q49 1 68 4q-3 16-21 15Z" fill="#83db38" stroke-width="3.2"/>
    <path d="M48 23c-23-9-25 20-8 30h16c17-10 14-39-8-30Z" :fill="paint('red')"/>
    <path d="M39 33q1-5 6-5" stroke="#fffcdb"/>
    <g v-for="i in 2" :key="i" :transform="i===1?'translate(26 48) rotate(-12)':'translate(69 48) rotate(15)'">
      <path d="M0-10q-1-10-5-15"/>
      <path d="M0-15Q2-29 19-27 16-15 0-15Z" fill="#79d333" stroke-width="3"/>
      <path d="M0-12c-24-11-25 22-8 27H8c17-5 16-38-8-27Z" :fill="paint('red')"/>
      <path d="M-12-2q1-6 6-6" stroke="#fff7cc"/>
    </g>
    <path d="M10 51H86L76 81q-2 9-28 9T20 81Z" fill="#d97834"/>
    <path d="M16 55h63l-8 23q-23 7-47 0Z" fill="#ffa546" stroke="none"/>
    <path d="M29 56l5 29m33-29-5 29M18 71q30 7 60 0" stroke="#96421c" stroke-width="3"/>
    <path d="M6 46q42 9 84 0l-1 12q-41 10-82 0Z" :fill="paint('gold')"/>
    <path d="M14 52q13 3 23 3" stroke="#fff8aa" stroke-width="3"/>
    <path d="M48 61l10 11-10 11-10-11Z" fill="#ffe574" stroke-width="3"/>
  </g>

  <g v-else-if="type==='cloud'" stroke="#263f65">
    <path d="M22 62C-1 62-3 26 21 25 27 2 60-1 68 23c27-3 34 38 5 39Z" fill="#86bdec"/>
    <path d="M19 49c-17-2-14-22 5-21C29 5 60 4 66 27c24-6 30 22 8 23Z" fill="#e0f6ff" stroke="none"/>
    <path d="M62 28q8-6 16-2M20 27q0 5 4 8" stroke-width="3.5"/>
    <path d="M30 24q3-8 13-9" stroke="white" stroke-width="6"/>
    <path d="M43 35h20L51 52h16L33 92l7-26H25Z" :fill="paint('gold')" stroke="#75411a"/>
    <path d="m35 57 12-17h6" stroke="#fffbc5" stroke-width="4.5"/>
    <path d="M14 69Q2 80 11 84q10 2 3-15ZM81 69Q68 79 77 83q10 3 4-14Z" fill="#31dbfa" stroke-width="3.2"/>
  </g>

  <g v-else-if="type==='wings'">
    <g v-for="i in 2" :key="i" :transform="i===2?'translate(96 0) scale(-1 1)':undefined" stroke="#154969">
      <path d="M45 51C40 32 19 33 7 15 0 22 5 39 14 43 3 44 16 61 25 60 19 66 33 79 45 70Z" :fill="paint('sea')"/>
      <path d="m14 43 13 5m-2 12 7 1" stroke-width="3.1"/>
      <path d="M11 27q3 8 18 13m-11 9 8 4" stroke="#efffff" stroke-width="4"/>
    </g>
    <path d="m48 38 18 15-6 16-12 11-12-11-6-16Z" :fill="paint('gold')" stroke-width="3.5"/>
    <path d="m48 47 10 9-10 15-10-15Z" fill="#15d7cc" stroke="#655126" stroke-width="2.8"/>
    <path d="m45 56 3-4 4 3" stroke="#e7ffff" stroke-width="3"/>
    <path d="M48 10q2 11 12 12-10 2-12 12-1-10-12-12 11-1 12-12Z" :fill="paint('gold')" stroke-width="3"/>
  </g>

  <g v-else-if="type==='comet'" stroke="#52285e">
    <path d="M29 45Q61 36 79 6L73 31Q84 26 92 15 88 49 54 65l20 1Q56 82 32 77Z" fill="#ad62ef"/>
    <path d="M41 51Q65 42 84 29 73 49 47 60Z" fill="#ffa2ee" stroke="none"/>
    <path d="M47 56q19-7 29-18" stroke="#fff3f9" stroke-width="3.5"/>
    <path d="m20 35 16 12 20-6-6 20 12 16-21 1-12 15-7-19-19-7 16-12Z" :fill="paint('rose')"/>
    <path d="m30 56 15-6-5 13 7 8-12-1-5 10-4-10-10-4 11-6-1-11Z" fill="#fff187" stroke="none"/>
    <path d="M33 5q2 11 13 12-10 1-13 12-1-11-12-12Q31 16 33 5Z" fill="#ffd542" stroke-width="3"/>
    <path d="M82 72v14m-7-7h14" stroke="#fe83c9" stroke-width="5"/>
  </g>

  <g v-else>
    <path d="M14 63 8 26l22 14 18-27 18 27 22-14-6 37Z" fill="#b93847"/>
    <path d="M9 30q22 31 29 11l10-26 10 26q7 20 29-11l-8 39q-31-8-62 0Z" :fill="paint('gold')"/>
    <path d="M21 50 15 42l6 20 12-2m31 0 11 2 5-19-10 10" stroke="#fff18c" stroke-width="3.5"/>
    <path d="M48 31 59 45 48 60 37 45Z" :fill="paint('red')" stroke-width="3.3"/>
    <path d="m43 45 5-6" stroke="#fff4cf" stroke-width="3"/>
    <path d="M15 65q33-9 66 0l1 17q-34 8-68 0Z" :fill="paint('gold')"/>
    <path d="M20 69q28-7 56 0" stroke="#fff5af" stroke-width="4.5"/>
    <circle cx="48" cy="73" r="8.5" :fill="paint('red')" stroke-width="3"/>
    <circle cx="26" cy="74" r="5" fill="#17dccc" stroke-width="3"/>
    <circle cx="70" cy="74" r="5" fill="#17dccc" stroke-width="3"/>
    <g :fill="paint('gold')" stroke-width="3.4">
      <circle cx="48" cy="12" r="8.5"/><circle cx="10" cy="26" r="7.5"/><circle cx="86" cy="26" r="7.5"/>
    </g>
  </g>
</svg>
</template>

<style scoped>
.quest-art{display:block;flex:none;pointer-events:none;overflow:visible}
</style>
