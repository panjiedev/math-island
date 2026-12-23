<script setup lang="ts">
import {useId} from 'vue'

defineProps<{happy?:boolean; sleeping?:boolean; charging?:boolean; tangled?:boolean}>()
const id=useId()
const paint=(part:string)=>'url(#'+id+part+')'
</script>

<template>
<svg class="storm-whale" viewBox="0 0 300 210" fill="none" stroke="#242356" stroke-width="4"
  stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
  <defs>
    <radialGradient :id="id+'back'" cx=".22" cy=".16" r=".82">
      <stop stop-color="#b8fffc"/><stop offset=".26" stop-color="#47e9fc"/>
      <stop offset=".57" stop-color="#3684ed"/><stop offset=".88" stop-color="#5054cc"/><stop offset="1" stop-color="#483783"/>
    </radialGradient>
    <linearGradient :id="id+'fan'" x1=".15" y1="0" x2=".56" y2="1">
      <stop stop-color="#beffff"/><stop offset=".21" stop-color="#28e2fc"/><stop offset=".69" stop-color="#4968de"/><stop offset="1" stop-color="#6e3db7"/>
    </linearGradient>
    <radialGradient :id="id+'cloud'" cx=".28" cy=".12" r=".84">
      <stop stop-color="#fff"/><stop offset=".31" stop-color="#d4edff"/>
      <stop offset=".68" :stop-color="happy?'#98edff':'#9183f4'"/><stop offset="1" :stop-color="happy?'#5daff4':'#6350b8'"/>
    </radialGradient>
    <linearGradient :id="id+'pearl'" x1=".5" x2=".5" y2="1">
      <stop stop-color="#fffef4"/><stop offset=".58" stop-color="#dcfaff"/><stop offset="1" stop-color="#87bfee"/>
    </linearGradient>
    <linearGradient :id="id+'gold'" x1=".3" x2=".6" y2="1">
      <stop stop-color="#ffffe0"/><stop offset=".45" stop-color="#ffe854"/><stop offset="1" stop-color="#ff8c1a"/>
    </linearGradient>
    <g :id="id+'eye'">
      <ellipse rx="11.7" ry="14.5" fill="#fff" stroke-width="3"/>
      <ellipse cx="-2" cy="1" rx="9" ry="12.6" fill="#2a1945" stroke="none"/>
      <path d="M-8 6q5 7 11 0" stroke="#a879fa" stroke-width="3"/>
      <circle cx="-5" cy="-4" r="3.7" fill="#fff" stroke="none"/>
      <circle cx="2" cy="2" r="1.7" fill="#fff" stroke="none"/>
    </g>
    <path :id="id+'spark'" d="M0-13Q2-2 10 0 2 2 0 13-2 2-10 0-2-2 0-13" stroke="none"/>
  </defs>

  <!-- The tail and the far flipper sit behind the head. -->
  <path d="M57 136Q35 136 8 154c-9 10 27 19 60 1" :fill="paint('fan')"/>
  <g class="tail">
    <path d="M202 113Q239 135 251 94C221 93 223 61 237 47Q257 51 263 75Q280 65 296 79Q289 108 259 105Q254 141 215 149Z" :fill="paint('fan')"/>
    <path d="M235 62q0 14 9 22m25 7 13-6" stroke="#e0ffff" stroke-width="4.5"/>
    <path d="M244 110q10 7 16 6l-4 9q-12-1-19-8Z" :fill="paint('gold')" stroke-width="3"/>
  </g>

  <!-- A bank of clouds curls around the crown. -->
  <g :fill="paint('cloud')">
    <path d="M63 69C39 36 66 19 85 29C93 5 119 6 131 15C157-7 186 8 191 26C219 8 246 32 235 54Q229 64 218 63C247 73 248 105 220 111L173 132Z"/>
    <path d="M76 66Q63 53 81 42Q96 35 98 49C99 12 151 12 156 40C165 20 198 31 194 52C212 39 232 59 221 79Q216 85 209 85C233 96 219 124 195 117Z" stroke-width="3.3"/>
    <path d="M160 48q4-14 15-8t2 13m37-18q8-5 11 2t-6 10m-25 25q11-16 18-2" stroke="#fff" stroke-width="5"/>
    <path d="M133 34q-19-4-20 15t19 20c18-2 23-17 15-25q-7-7-14-3" stroke="#5558b9" stroke-width="3"/>
  </g>
  <g fill="#fff9ae">
    <use :href="'#'+id+'spark'" transform="translate(190 16) scale(.85)"/>
    <use :href="'#'+id+'spark'" transform="translate(233 84) scale(.7)"/>
  </g>

  <!-- The wide forehead tapers into the upward sweep of the tail. -->
  <path d="M237 111Q214 116 194 92C172 66 143 51 92 54C53 54 24 79 26 122C29 169 78 194 137 184Q204 175 237 135" :fill="paint('back')"/>
  <path d="M34 96Q56 47 133 64" stroke="#e3ffff" stroke-width="5"/>
  <g fill="#8ff9ff" stroke="none">
    <ellipse cx="149" cy="78" rx="7" ry="4" transform="rotate(22 149 78)"/>
    <circle cx="164" cy="88" r="4"/>
    <circle cx="150" cy="96" r="2.8"/>
    <circle cx="198" cy="130" r="3.5"/>
    <circle cx="206" cy="123" r="2"/>
  </g>
  <path d="M35 147C59 133 81 136 108 144Q134 155 175 145Q189 140 190 145C176 172 155 183 122 185Q57 188 35 147Z" :fill="paint('pearl')" stroke-width="3"/>
  <path d="M61 143q29 33 108 21m-98-4q14 13 38 15" stroke="#85b7e4" stroke-width="3"/>
  <g class="flipper">
    <path d="M161 141C184 127 195 149 229 158C246 163 229 183 200 181C177 180 164 170 157 158" :fill="paint('fan')"/>
    <path d="M173 144q6-2 15 4m26 13 6 2" stroke="#bfffff" stroke-width="4"/>
    <use :href="'#'+id+'spark'" transform="translate(197 162) rotate(-20) scale(.77)" fill="#fffcd3"/>
  </g>

  <!-- Lightning horn and the little golden thunder mark. -->
  <path d="M76 73 34 41l19-2L30 8l59 28-18 6 27 17Z" :fill="paint('gold')"/>
  <path d="m47 22 26 13-14 5 15 18-24-14 13-2Z" fill="#fffcc1" stroke="none"/>
  <path d="M69 74q7-17 27-20l5 8q-20 5-25 18Z" :fill="paint('gold')" stroke-width="3"/>
  <g v-if="tangled" :class="{clear:happy}">
    <path d="M49 42q7-15 25-13M43 34q19 8 35-9m-21 37c-2-10 16-16 24-10 23 14 39 6 37-4q-1-8-8-4m-44 28q-3-13 22-16" stroke="#2b214c" stroke-width="5"/>
    <path d="M50 41q12-10 22-10m-11 27 6-5m7 9 8-4" stroke="#8061bc" stroke-width="2"/>
  </g>
  <path d="m184 91-18 24 12-1-10 18 28-24-13 1 12-11Z" :fill="paint('gold')" stroke-width="2.7"/>
  <use :href="'#'+id+'spark'" transform="translate(91 49) scale(.7)" fill="#ffffc2"/>

  <g stroke="none" fill="#ff94bd">
    <ellipse cx="39" cy="133" rx="9" ry="4.6" transform="rotate(14 39 133)"/>
    <ellipse cx="135" cy="136" rx="13" ry="5.6" transform="rotate(-10 135 136)"/>
  </g>
  <path v-if="happy" d="M39 117q9-18 18 0m47 1q13-23 27-1" stroke-width="6"/>
  <path v-else-if="sleeping" d="M38 114q8 12 18 1m48 1q13 13 26-1" stroke-width="5"/>
  <g v-else>
    <use :href="'#'+id+'eye'" transform="translate(49 115) scale(.78 .9)"/>
    <use :href="'#'+id+'eye'" transform="translate(117 116)"/>
    <path d="m37 92 23 11m42 0 30-14" stroke-width="7"/>
  </g>
  <g v-if="happy||charging">
    <path d="M64 131q18 6 36 0-3 23-18 23t-18-23Z" fill="#522252" stroke-width="3.2"/>
    <path d="M72 146q10-9 20 0-11 13-20 0" fill="#ff94a1" stroke="none"/>
    <path d="m67 133 9 1-6 6m27-7-9 1 6 6" fill="#fff" stroke-width="1.7"/>
  </g>
  <path v-else-if="sleeping" d="M74 133q8 5 16 0"/>
  <g v-else>
    <path d="M68 130q13-7 27 0" stroke-width="4.6"/>
    <path d="m84 128 10 2-6 7Z" fill="white" stroke-width="2.5"/>
  </g>
</svg>
</template>

<style scoped>
.storm-whale{display:block;overflow:visible}
.tail{transform-origin:221px 126px;animation:swim 2.9s ease-in-out infinite alternate}
.flipper{transform-origin:162px 149px;animation:paddle 2s ease-in-out infinite alternate}
.clear{animation:unravel 1s ease-out both;transform-origin:83px 49px}
@keyframes unravel{to{transform:translateY(-40px) scale(1.7) rotate(-22deg);opacity:0}}
@keyframes swim{from{transform:rotate(-5deg)}to{transform:rotate(10deg)}}
@keyframes paddle{from{transform:rotate(-7deg)}to{transform:rotate(12deg)}}
@media(prefers-reduced-motion:reduce){.tail,.flipper,.clear{animation:none}.clear{opacity:0}}
</style>
