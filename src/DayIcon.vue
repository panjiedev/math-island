<template>
<svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke-width="3" stroke="#483229" stroke-linejoin="round" stroke-linecap="round">
  <g transform="rotate(-9 40 40)">
    <rect x="9" y="15" width="62" height="57" rx="10" fill="#efb765"/>
    <rect x="9" y="11" width="62" height="56" rx="10" fill="#fffdea"/>
    <path d="M9 30V20q0-9 9-9h44q9 0 9 9v10Z" fill="#f56757"/>
    <path d="M14 20q0-5 6-5h38" stroke="#ffaf7e"/>
    <rect v-for="x in [22,50]" :key="x" :x="x" y="4" width="8" height="17" rx="4" fill="#ffdc58"/>
    <path d="M18 39h8m-8 10h5m31-10h8m-5 10h5" stroke="#e3bc84"/>
    <path d="m40 32 6 10 11 1-8 9 2 11-11-5-11 5 2-11-8-9 11-1Z" fill="#ffcb32" stroke="#994a1e"/>
    <path d="m30 46 6-1 4-7" stroke="#fff8bd"/>
  </g>
</svg>
</template>
