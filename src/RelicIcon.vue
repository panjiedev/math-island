<script setup lang="ts">
import type {Relic} from './treasure'
defineProps<{type:Relic|'chest'|'key';unlocked?:boolean}>()
</script>
<template>
<svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="#53372d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" class="relic-art">
 <g v-if="type==='chest'">
   <path d="M7 33V23Q7 10 39 10t34 13v10Z" fill="#9f431c"/>
   <path d="M8 25q28-9 65 0v14H8Z" fill="#e56023"/>
   <path d="M9 32v30q31 12 62 0V32Z" fill="#b75226"/>
   <path d="M10 46q30 6 60 0" stroke="#853619"/>
   <path d="M8 34V21q0-8 17-10l3 6q-10 2-10 7v10m44 0V24q0-5-10-7l3-6q17 2 17 10v13" fill="#ffcf36"/>
   <path d="M10 62V38h9v19q22 6 42 0V38h9v24q-30 11-60 0Z" fill="#ffd43d"/>
   <path d="M5 31q34 5 70 0v10q-34 6-70 0Z" fill="#ffca2d"/>
   <path v-if="unlocked" d="M9 31q30 4 62 0l-4-5H13Z" fill="#fff18a" stroke="#fff3a1"/>
   <rect x="29" y="31" width="22" height="23" rx="5" fill="#ffec78"/>
   <path d="m40 36 6 6-6 7-6-7Z" fill="#00ceb0" stroke="#0b6d6a" stroke-width="2.5"/>
   <path d="M11 34l12 1m35 0 10-1" stroke="#fff8bb"/>
 </g>
 <g v-else-if="type==='gem'">
   <path d="M12 28 26 12h29l13 16-28 40Z" stroke="#163d55" stroke-width="6" fill="#73fffd"/>
   <path d="m26 12 6 16L40 12l10 16 5-16 13 16H12Z" fill="#bfebff" stroke="none"/>
   <path d="M12 28h56L40 68Z" fill="#168ad8" stroke="none"/>
   <path d="M12 28h19l9 40Z" fill="#04badd" stroke="none"/>
   <path d="M30 28 40 13l10 15-10 40Z" fill="#52f6f7" stroke="none"/>
   <path d="m22 23 6-7h8M18 30l12 14" stroke="#f1ffff" stroke-width="4"/>
 </g>
 <g v-else-if="type==='mirror'">
  <path d="M39 42v20M23 68h34L49 58H31Z" stroke-width="8"/>
  <path d="M39 42v20M23 68h34L49 58H31Z" fill="#fbab33" stroke="#ffdd5c" stroke-width="4"/>
  <circle cx="40" cy="32" r="26" fill="#ffbe28"/><circle cx="40" cy="32" r="19" fill="#7771e6"/>
  <path d="M24 36q-5-18 15-20l10 2-21 24Z" stroke="none" fill="#8ce2fa"/>
  <path d="m29 34 13-14m-4 19 10-11" stroke="#fffbed" stroke-width="4"/>
  <path d="m40 4 6 5-6 6-6-6Z" fill="#ff7262" stroke-width="2"/>
 </g>
 <g v-else-if="type==='ship'" transform="rotate(26 40 40)">
   <path d="M31 7H49V23H31Z" fill="#d97933"/>
   <path d="M29 15H51V23H48V29Q61 35 61 42V61Q61 71 40 71T19 61V42Q19 34 32 29V23H29Z" fill="#85f4ed" stroke="#163d55"/>
   <path d="M22 52q16-6 36 0v7q-1 9-18 9t-18-9Z" stroke="none" fill="#2fa3d2"/>
   <path d="m35 36 15-2-2 29-15 1Z" stroke="#90472d" fill="#ffdf84" stroke-width="2.3"/>
   <path d="M33 49h16" stroke="#e1533f" stroke-width="5"/>
   <path d="M27 54V41l4-4" stroke="#fcffff" stroke-width="4"/>
 </g>
 <g v-else transform="rotate(40 40 40)">
  <path d="M35 32h10v20h10v9H46v9H35Z" fill="#ffb224"/>
  <circle cx="40" cy="24" r="18" fill="#ffd54a"/>
  <path d="m40 13 10 10-10 11-10-11Z" fill="#62ede7"/>
  <path d="M26 24q2-10 10-13m3 34v18" stroke="#fff5b0"/>
 </g>
</svg>
</template>
<style scoped>.relic-art{display:block;overflow:visible;flex:none;pointer-events:none}</style>
