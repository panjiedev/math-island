<script setup lang="ts">
import type {GiftArt} from './rewards'
defineProps<{type:GiftArt|'medal'}>()
</script>
<template>
<svg class="reward-art" viewBox="0 0 96 96" fill="none" stroke="#583b2e" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g v-if="type==='medal'">
    <path d="M28 47 15 85l15-5 8 11 12-36 14 36 7-12 14 3-16-37z" fill="#159caf" stroke="#193e5d"/>
    <path d="m25 72 7-19m41 19-8-20" stroke="#8ff6e4" stroke-width="6"/>
    <circle cx="48" cy="41" r="36" fill="#ed8b20"/>
    <circle cx="48" cy="38" r="33" fill="#ffd254"/>
    <circle cx="48" cy="38" r="25" fill="#ffaf26" stroke="#ce6918"/>
    <path d="m48 16 7 14 15 2-11 11 3 15-14-8-14 8 3-15-11-11 15-2Z" fill="#fffa9c" stroke="#a75916"/>
    <path d="M22 28q4-12 18-16m24 42 2-2" stroke="#fffcd2" stroke-width="5"/>
  </g>
  <g v-else-if="type==='sticker'" transform="rotate(-10 48 48)">
    <rect x="14" y="9" width="68" height="80" rx="9" fill="#aea6e9"/>
    <rect x="14" y="5" width="68" height="79" rx="9" fill="#fffdf3"/>
    <path d="M23 56q10-16 23 0l-1 12-16 6-9-10Z" fill="#76def1" stroke="#3982b3"/>
    <path d="m20 63 15-4 10 9m-10-9 1 12" stroke="#fff" stroke-width="2.8"/>
    <path d="m38 12 6 11 13 2-9 10 2 12-12-6-12 6 2-12-9-10 13-2Z" fill="#ffda52" stroke="#b96623"/>
    <path d="M33 29v2m10-2v2m-8 4q3 3 6 0" stroke-width="2.5"/>
    <path d="M59 39q-11-13 0-16 4-1 6 4 5-8 10-2 5 7-10 19Z" fill="#ff8b99" stroke="#be475f" stroke-width="2.5"/>
    <path d="M59 53v10m-5-5h10" stroke="#388970"/>
    <path d="M82 63H69q-8 0-8 8v13Z" fill="#ffdc91"/>
  </g>
  <g v-else-if="type==='kit'">
    <g transform="rotate(-13 30 58)">
      <rect x="14" y="10" width="24" height="69" rx="3" fill="#ffda68"/>
      <path d="M14 18h10m-10 8h6m-6 9h10m-10 9h6" stroke-width="2.5"/>
    </g>
    <g transform="rotate(10 57 49)">
      <path d="M39 58V22l8-16 8 16v36Z" fill="#fa835d"/>
      <path d="M39 22h16L47 6Z" fill="#fff5d0"/>
      <path d="M47 14V8m0 19v22" stroke="#913828"/>
      <rect x="63" y="5" width="14" height="56" rx="6" fill="#65b6ff"/>
      <path d="M63 16h14" stroke="#fff"/>
    </g>
    <path d="M9 47h78l-6 32q-1 7-10 7H24q-9 0-10-7Z" fill="#24b7a1"/>
    <rect x="6" y="43" width="84" height="14" rx="6" fill="#b2f6d5"/>
    <path d="M18 50h53" stroke="#328778"/>
    <rect x="66" y="50" width="9" height="16" rx="4" fill="#ffc544"/>
    <path d="m39 60 4 6 8 1-6 5 2 7-8-4-7 4 1-7-5-5 8-1Z" fill="#ffe467" stroke-width="2.5"/>
  </g>
  <g v-else-if="type==='book'" transform="rotate(9 48 48)">
    <path d="M23 6h54v80H21q-10-1-10-11V17Q12 6 23 6Z" fill="#409ac3"/>
    <path d="M78 70H20q-9 0-9 8 1 9 10 9h57q-4-8 0-17Z" fill="#fff8d6"/>
    <path d="M21 7v62" stroke="#7fdfed" stroke-width="5"/>
    <path d="M30 54V35h34v19" fill="#fff4bb"/>
    <path d="M26 36 47 17l21 19Z" fill="#ff9369"/>
    <path d="M42 54v-7a6 6 0 1 1 12 0v7Z" fill="#fac16a"/>
    <path d="M26 55h42" stroke="#cbf27c" stroke-width="5"/>
    <path d="M56 77v15l7-5 6 4V77" fill="#ff8b78" stroke-width="2.5"/>
  </g>
  <g v-else>
    <path d="M14 34h68v47q0 6-6 6H20q-6 0-6-6Z" fill="#fd905a"/>
    <path d="M46 31Q5 37 19 14q12-17 27 17ZM50 31Q91 37 77 14 65-3 50 31Z" fill="#58dad0"/>
    <rect x="7" y="29" width="82" height="20" rx="6" fill="#ffcc69"/>
    <path d="M40 29h16v58H40Z" fill="#72e2da"/>
    <circle cx="48" cy="29" r="9" fill="#a9f6cb"/>
    <path d="M24 59v10m-5-5h10m38 4v8m-4-4h8" stroke="#fff7bd"/>
  </g>
</svg>
</template>
