<script setup lang="ts">
import {useId} from 'vue'
import type {ZoneId} from './boss'
defineProps<{id:ZoneId}>()
const uid=useId()
const paint=(part:string)=>'url(#'+uid+part+')'
const sides=['','translate(160 0) scale(-1 1)']
</script>

<template>
<svg class="boss-art" viewBox="0 0 160 146" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="3.7" aria-hidden="true">
  <defs>
    <linearGradient :id="uid+'gold'" x1=".25" x2=".5" y2="1">
      <stop stop-color="#fffac0"/><stop offset=".4" stop-color="#ffe143"/><stop offset="1" stop-color="#f18813"/>
    </linearGradient>
    <radialGradient :id="uid+'red'" cx=".35" cy=".19" r=".9">
      <stop stop-color="#ffbd6d"/><stop offset=".4" stop-color="#ff6352"/><stop offset="1" stop-color="#be1b3c"/>
    </radialGradient>
    <linearGradient :id="uid+'ice'" x2=".36" y2="1">
      <stop stop-color="#edffff"/><stop offset=".34" stop-color="#71f3ff"/><stop offset="1" stop-color="#3676d5"/>
    </linearGradient>
    <linearGradient :id="uid+'fur'" x1=".4" x2=".53" y2="1">
      <stop stop-color="#fff"/><stop offset=".5" stop-color="#e0fcff"/><stop offset="1" stop-color="#7db3e9"/>
    </linearGradient>
    <linearGradient :id="uid+'scale'" x2=".18" y2="1">
      <stop stop-color="#aa78fa"/><stop offset=".44" stop-color="#7949ca"/><stop offset="1" stop-color="#492572"/>
    </linearGradient>
    <g :id="uid+'eye'" stroke="none">
      <ellipse rx="7.5" ry="10.5" fill="#fffdea"/>
      <ellipse cy=".5" rx="6" ry="9" fill="#271f41"/>
      <circle cx="-2" cy="-3" r="2.5" fill="white"/>
      <path d="M-3 5q3 3 6 0" stroke="#9477df" stroke-width="1.8"/>
    </g>
    <g :id="uid+'gem'" stroke="#245183" stroke-width="2.5">
      <path d="M0 0-10-6l1-17 9-10 10 10v17Z" :fill="paint('ice')"/>
      <path d="M-9-23 0-19 9-23M0-19V-2" stroke="#3f9eca" stroke-width="2"/>
      <path d="M-8-23 0-31-1-20Z" fill="white" stroke="none"/>
    </g>
  </defs>

  <g v-if="id==='coral'" stroke="#742635">
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M49 91Q17 85 9 107q23-9 43 2L36 99Q18 102 18 125q17-18 38-9-16 3-11 21l22-15Z" :fill="paint('red')"/>
      <path d="M51 110Q11 100 25 72l14 4q-3 15 13 16Z" fill="#de3940"/>
      <g class="claw">
        <path d="M30 86C6 84-6 49 17 28l8 25q14-14 9-29c24 14 20 48-4 62Z" :fill="paint('red')"/>
        <path d="M9 54q0-8 5-12m29-3q4 8 0 17" stroke="#ffebaf" stroke-width="4.5"/>
        <path d="M16 77q11-1 23 7l-4 9q-12-4-16-6Z" :fill="paint('gold')" stroke-width="3"/>
      </g>
    </g>
    <path d="M32 92Q21 46 80 46t48 46q-3 34-48 34T32 92Z" :fill="paint('red')"/>
    <path d="M41 93c30-11 45 9 78 0-2 41-75 41-78 0Z" fill="#ffda92" stroke-width="2.5"/>
    <path d="M62 112h36" stroke="#ea9962" stroke-width="3"/>
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M47 62q-3-17 11-17t13 18" fill="#ff764c"/>
      <use :href="'#'+uid+'eye'" x="58" y="64"/>
      <ellipse cx="48" cy="79" rx="7" ry="4" fill="#ff9985" stroke="none"/>
      <path d="m50 50 15 7" stroke-width="4.5"/>
    </g>
    <path d="M69 80q11 3 22 0-10 21-22 0Z" fill="#8f1d36" stroke-width="3"/>
    <path d="M76 86q4-4 9 0-4 5-9 0Z" fill="#ffa0a1" stroke="none"/>
    <g stroke="#803514">
      <path d="M60 46 53 18l17 11L80 9l10 20 17-11-7 28Z" :fill="paint('gold')"/>
      <rect x="57" y="41" width="46" height="9" rx="4.5" :fill="paint('gold')"/>
      <path d="M80 27 87 36 80 44 73 36Z" fill="#50f3ef" stroke-width="2.5"/>
      <circle v-for="point in [[53,18],[80,9],[107,18]]" :key="point[0]" :cx="point[0]" :cy="point[1]" r="4" fill="#fff080" stroke-width="2.7"/>
    </g>
  </g>

  <g v-else-if="id==='ice'" stroke="#263f6e">
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M41 70Q2 76 8 114l8-2q6 19 31-2Z" :fill="paint('fur')"/>
      <path d="M44 107q-22 0-25-14-2-10 11-9" :fill="paint('fur')"/>
      <use :href="'#'+uid+'gem'" transform="translate(27 83) rotate(-38) scale(.88)"/>
      <path d="M69 110q9 31-17 27H32q-7-10 14-23Z" :fill="paint('ice')"/>
      <path d="m46 130-1 6m11-6-1 6" stroke-width="2.4"/>
    </g>
    <path d="M33 68Q31 30 80 24q49 6 47 44l10 35-8-2 2 15-11-2-2 8-18 3-8 6-14-4-11 5-12-9-13 1-6-10-9 3 3-16-9 2Z" :fill="paint('fur')"/>
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M45 55Q3 62 16 18q8 19 38 13Z" :fill="paint('gold')"/>
      <path d="M31 33 26 50m13-16-3 19" stroke="#ac702a" stroke-width="2.3"/>
      <use :href="'#'+uid+'gem'" transform="translate(62 46) rotate(-28)"/>
      <path d="M36 65Q28 33 62 28l11 12" :fill="paint('fur')"/>
    </g>
    <use :href="'#'+uid+'gem'" transform="translate(80 44) scale(1.17)"/>
    <path d="M39 71Q39 41 80 44t41 27q-3 23-41 22T39 71Z" :fill="paint('ice')"/>
    <path d="M32 60Q41 23 76 37l9-4q35 0 42 27l-16-8 1 7-18-10-14 6-13-6-16 9-1-7Z" :fill="paint('fur')"/>
    <g v-for="side in sides" :key="side" :transform="side">
      <use :href="'#'+uid+'eye'" x="59" y="68"/>
      <path d="m46 55 22 6" stroke-width="5"/>
      <ellipse cx="49" cy="78" rx="6" ry="3.5" fill="#f995b1" stroke="none"/>
      <path d="M34 102q-21-10-23 9t30 14q12-6 4-18Z" :fill="paint('ice')"/>
      <path d="m21 115-2 8m12-7-1 8" stroke-width="2.7"/>
    </g>
    <path d="M63 83Q80 93 97 83q13 15 4 25l-8-4-12 13-11-13-10 3q-6-14 3-24Z" :fill="paint('fur')"/>
    <path d="M65 83q15 4 30 0-14 20-30 0" fill="#373571" stroke-width="2.5"/>
    <path d="m66 84 5 10 4-8m10 0 5 8 4-10" fill="#fff" stroke-width="2"/>
    <ellipse cx="80" cy="76" rx="7" ry="4.2" fill="#244076"/>
    <path d="M76 75h4" stroke="#95cdfc" stroke-width="2"/>
  </g>

  <g v-else stroke="#3a1c4e">
    <g v-for="side in sides" :key="side" :transform="side">
      <g class="wing">
        <path d="M44 108C26 88 16 88 5 99q0-48 39-51l13 20Z" :fill="paint('red')"/>
        <path d="M57 70Q44 23 14 28l7 9Q5 54 5 99q9-39 28-42" :fill="paint('scale')"/>
        <path d="M33 58q-8 12-8 35" stroke-width="3"/>
      </g>
      <path d="M65 109q7 31-28 25-7-10 12-24Z" :fill="paint('scale')"/>
      <path d="M34 135q-1-10 11-12-5 5-1 11m4 1q0-9 11-12-5 5-1 11Z" fill="#fff5ce" stroke-width="2.5"/>
    </g>
    <path d="M45 84C21 135 126 148 115 85Z" :fill="paint('scale')"/>
    <path d="M59 96q-20 29 20 36 43-4 21-36Z" :fill="paint('gold')"/>
    <path d="M61 115q20 7 38 0m-30 9q11 5 23 0" stroke-width="2.6" stroke="#ba6329"/>
    <path d="M82 45C45 43 69 16 82 4q-3 15 6 17l4-6q14 22-10 30Z" fill="#ff5d23"/>
    <path d="M79 40q-8-3-1-16 3 8 10 6l-3 10Z" fill="#ffdb37" stroke="none"/>
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M54 59Q26 47 36 8q8 24 35 30Z" :fill="paint('gold')"/>
      <path d="M41 28 55 34m-8 4 8 4" stroke="#b16924" stroke-width="2.4"/>
      <path d="M49 67 24 57q0 14 14 19l-13 3 20 14Z" :fill="paint('red')"/>
      <path d="M42 97q-7 22 9 20l11-9q0-12-12-11" :fill="paint('scale')"/>
    </g>
    <path d="M35 73q-1-42 45-41t45 41q-2 29-45 28T35 73Z" :fill="paint('scale')"/>
    <path d="M80 37 90 49 80 59 70 49Z" :fill="paint('gold')" stroke-width="3"/>
    <g v-for="side in sides" :key="side" :transform="side">
      <path d="M46 59q-3 21 20 18l2-12Z" fill="#ffdd69"/>
      <ellipse cx="59" cy="68" rx="4" ry="7" fill="#32194b"/>
      <circle cx="58" cy="65" r="2.4" fill="white" stroke="none"/>
      <path d="M43 54q9 5 25 9" stroke-width="6"/>
      <path d="M41 77h6m-2 5h6" stroke="#dd9ae7" stroke-width="2.5"/>
    </g>
    <path d="M52 86Q55 72 80 74q29-1 28 15t-28 16Q48 104 52 86Z" fill="#ffcb7e"/>
    <path d="m70 81 2 2m18-2-2 2M58 90q21 7 44 0" stroke-width="3"/>
    <path d="m61 91 4 10 5-8m20 0 5 8 4-10" fill="#fff8db" stroke-width="2"/>
  </g>
</svg>
</template>
