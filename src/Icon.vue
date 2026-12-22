<script setup lang="ts">
defineProps<{name:string}>()
</script>
<template>
<svg class="icon" viewBox="0 0 40 40" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.3" aria-hidden="true">
 <g v-if="name==='coin'" stroke="#9c511a">
  <circle cx="20" cy="21" r="16.5" fill="#f7a219"/><circle cx="20" cy="18.5" r="15.8" fill="#ffdf50"/>
  <circle cx="20" cy="18.5" r="11.2" fill="#ffb41f" stroke="#ef9215" stroke-width="2"/>
  <path d="m19.5 9 3.2 6 6.8 1.3-4.8 4.8.8 6.3-6-3.2-5.8 3.2 1-6.5-4.6-4.6 6.6-1.3Z" stroke="none" fill="#fff39b"/>
  <path d="M8 14q2-6 9-7" stroke="#fffcd2"/>
 </g>
 <g v-else-if="name==='star'" stroke="#9c511a">
  <path d="M18 4q2-4 4 0l4.2 8.4 10 1.6q3.2.5 1 3L30 24l1.7 10q.3 3.5-3.1 1.9L20 31.3l-8.6 4.6Q8 37.5 8.3 34L10 24l-7.2-7q-2.2-2.5 1-3l10-1.6Z" fill="#ffce30"/>
  <path d="M7 16l9-1.5 4-8" stroke="#fff9b6" stroke-width="3"/>
  <path d="M20 19l9 13-9-4-8.5 4 3-10Z" stroke="none" fill="#ffaa21"/>
 </g>
 <g v-else-if="name==='map'" stroke="#684321">
  <path d="m4 8 11-4 11 4 10-4v27l-10 5-11-4-11 4Z" fill="#ffdc89"/>
  <path d="m15 5 11 4v26l-11-4Z" fill="#f2b85e" stroke="none"/>
  <path d="M9 28c-1-13 13 1 13-11" stroke-dasharray="2 4"/>
  <path d="M21 15a7 7 0 1 1 14 0q0 4-7 11-7-7-7-11" fill="#f2623d"/>
  <circle cx="28" cy="14" r="2.5" fill="#fff6db" stroke="none"/>
 </g>
 <g v-else-if="name==='book'" stroke="#473825">
  <path d="M7 7q0-3 4-3h21v31H10q-4 0-4-5Z" fill="#ff8853"/>
  <path d="M11 28h22v7H10q-7-1-3-6Z" fill="#fff1c4"/>
  <path d="M12 6v20" stroke="#ffcb81"/><path d="M19 11h8m-8 6h6" stroke="#fffadd" stroke-width="3.5"/>
  <path d="M24 30h6v9l-3-3-3 3Z" fill="#51c2ad" stroke-width="1.6"/>
 </g>
 <g v-else-if="name==='log'" stroke="#354861">
  <rect x="5" y="6" width="30" height="31" rx="5" fill="#65c8ec"/>
  <rect x="9" y="10" width="22" height="23" rx="2" fill="#fff8df" stroke="none"/>
  <path d="M14 10V5l4-1h6l3 1v5Z" fill="#ffcf48"/>
  <path d="M14 27v-4m6 4v-8m6 8V15" stroke="#119891" stroke-width="3.7"/>
 </g>
 <g v-else-if="name==='bolt'" stroke="#874b1a"><path d="m19 3-11 19h10l-4 15 19-23H22l7-11Z" fill="#ffd041"/></g>
 <g v-else stroke="currentColor" stroke-width="3.4">
  <path v-if="name==='close'" d="m10 10 20 20m0-20L10 30"/>
  <path v-else-if="name==='arrow'" d="m15 10 10 10-10 10"/>
  <path v-else-if="name==='check'" d="m6 20 9 9L34 9" stroke-width="5"/>
  <g v-else-if="name==='help'"><path d="M12.5 14a7.5 7.5 0 1 1 12 5.6C21 22 20 22 20 25m0 6v.5" stroke-width="4.7"/></g>
  <g v-else-if="name==='on'||name==='off'">
    <path d="M4 15h6l10-8v26l-10-8H4Z" fill="currentColor" stroke-width="2.8"/>
    <path v-if="name==='on'" d="M26 13q7 7 0 14m5-19q11 12 0 24"/>
    <path v-else d="M26 16l9 9m0-9-9 9"/>
  </g>
  <g v-else-if="name==='hand'" stroke-width="2.5" stroke="#573d29">
   <path fill="#fff6d7" d="M12 28 6 20q-1-6 5-4l4 4V6q2-6 6-1v11q2-5 6-1 3-2 5 2 5-1 5 5l-4 12H17Z"/>
  </g>
  <path v-else d="M10 20h20M20 10v20"/>
 </g>
</svg>
</template>
