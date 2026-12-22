<script setup lang="ts">
import type {Zone} from './ocean'
defineProps<{id:Zone}>()
</script>
<template>
<svg class="sea-relic" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">
  <g v-if="id==='coral'" stroke="#62355e">
    <path d="M17 67Q-2 48 10 35Q7 23 22 21Q26 9 41 12Q50 3 61 12Q78 9 80 23Q92 26 90 37Q101 54 81 67Z" fill="#fb96ad"/>
    <path d="M15 37 41 63 24 24M44 16 50 62 60 16M77 26 58 64 88 39" stroke="#fff3d2"/>
    <path d="M8 58Q49 41 92 58Q88 85 51 91Q13 87 8 58Z" fill="#ec6d95"/>
    <ellipse cx="50" cy="61" rx="40" ry="14" fill="#9a4c94"/>
    <circle cx="50" cy="51" r="23" fill="#b4daef"/>
    <circle cx="47" cy="47" r="18" fill="#fff6e9" stroke="none"/>
    <circle cx="42" cy="42" r="8" fill="white" stroke="none"/>
    <path d="M17 69Q49 87 83 69" stroke="#ffdd9a"/>
  </g>
  <g v-else-if="id==='ice'" stroke="#224773">
    <path d="M50 5 81 27 88 61 50 95 12 61 19 27Z" fill="#5592eb"/>
    <path d="m50 6 14 30-14 41-15-41Z" fill="#d3ffff" stroke="#fcffff"/>
    <path d="M21 29 35 36 50 90 15 61Z" fill="#23d5fa" stroke="#d4ffff"/>
    <path d="M79 29 65 36 50 90 85 61Z" fill="#209cdc" stroke="#b8faff"/>
    <path d="M50 6 80 27 88 61 50 95 12 61 20 27Z"/>
  </g>
  <g v-else stroke="#682729">
    <path d="M28 86Q5 69 17 37L29 47Q23 21 52 4Q51 20 68 37L77 23Q102 71 65 88Z" fill="#ff673b"/>
    <path d="M30 73Q26 56 50 27Q82 55 69 75L50 90Z" stroke="#ffe272" fill="#ffcf29"/>
    <path d="M20 63 37 48H64L81 63 50 95Z" fill="#b72743"/>
    <path d="M23 63 77 63M38 50 50 91 63 50" stroke="#ffad52"/>
    <path d="M50 58 58 66 50 79 42 66Z" fill="#ffef82" stroke="none"/>
  </g>
  <path d="M74 6 77 16 87 20 77 24 74 34 70 24 60 20 70 16Z" fill="#ffffe6" stroke="#edaa26" stroke-width="2.4"/>
</svg>
</template>
