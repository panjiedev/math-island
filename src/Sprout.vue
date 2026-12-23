<script setup lang="ts">
import type {Hat} from './party'
defineProps<{hat:Hat}>()
const art = import.meta.env.BASE_URL+'art/'
</script>
<template>
  <i class="sprout">
    <img src="/art/pet.svg" alt="芽芽">
    <img v-if="hat!=='none'" :src="art+'hat-'+hat+'.svg'" alt="">
  </i>
</template>
<style scoped>
.sprout{display:block;position:relative;aspect-ratio:1;pointer-events:none;flex:none}
.sprout>img{position:absolute;inset:0;width:100%;height:100%;max-width:none}
</style>
