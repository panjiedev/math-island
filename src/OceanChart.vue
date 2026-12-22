<script setup lang="ts">
import {level,type Save} from './progress'
import {islands,shores,accessible,complete,type Zone} from './ocean'
import {bosses} from './boss'
import BossArt from './BossArt.vue'
import RewardArt from './RewardArt.vue'
const props=defineProps<{save:Save}>()
const emit=defineEmits<{sail:[id:Zone];home:[];shop:[]}>()
function summary(id:Zone){
  const a=props.save.ocean.areas[id]
  if(!accessible(props.save.xp,id))return '再得 '+((shores[id].level-1)*100-props.save.xp)+' 经验解锁'
  if(complete(props.save.ocean,id))return '已获得'+shores[id].relic+' · 可重玩'
  if(a.done.every(Boolean))return 'BOSS 剩余 '+(bosses[id].hp-a.hits)+' 点体力'
  return '探索 '+a.done.filter(Boolean).length+' / 2　'+(a.clears?'重玩 10':'首通 '+shores[id].points)+' 积分'
}
</script>
<template>
<section class="chart">
 <div class="compass"><b>探险家 Lv.{{level(save)}}</b><button @click="emit('shop')" data-chart-shop><RewardArt type="medal"/>{{save.wallet.balance}} 积分 · 兑换 ›</button></div>
 <p>完成岛上两处探索，挑战守关 BOSS。进度自动保存。</p>
 <button v-for="id in islands" :key="id" :data-zone="id" :disabled="!accessible(save.xp,id)" @click="emit('sail',id)"
   class="sea-card" :style="{'--hue':shores[id].hue}">
    <img :src="'./art/'+id+'.png'" alt="">
    <div class="zone-copy">
      <div><b>{{shores[id].name}}</b><small>Lv.{{shores[id].level}}</small></div>
      <strong>{{bosses[id].name}} · {{shores[id].skill}}</strong>
      <span>{{summary(id)}}</span>
    </div>
    <div class="guardian"><BossArt :id="id"/><span>{{!accessible(save.xp,id)?'未解锁':save.ocean.here===id?'继续探索':complete(save.ocean,id)?'再登岛':'出航 ›'}}</span></div>
 </button>
 <button class="soft full" @click="emit('home')" data-dock>回到主岛 · 做委托赚经验</button>
</section>
</template>
<style scoped>
.chart{padding:13px 19px 22px}
.compass,.compass button,.sea-card,.zone-copy>div{display:flex;align-items:center}
.compass{justify-content:space-between}
.compass b{font-size:18px}
.compass button{background:#fff0cd;gap:4px;color:#814717;border-radius:16px;padding:3px 11px 3px 4px;font-size:14px;box-shadow:inset 0 0 0 1px #edc890}
.compass .reward-art{width:32px;height:33px}
.chart>p{font-size:14px;margin:8px 0;color:#506974;line-height:1.5}
.sea-card{width:100%;border-radius:18px;background:var(--hue);position:relative;isolation:isolate;margin:12px 0;text-align:left;padding:14px;min-height:120px;border:2px solid var(--hue);box-shadow:0 3px var(--hue);justify-content:space-between;color:white}
.sea-card img,.sea-card:before{inset:0;position:absolute;width:100%;height:100%;object-fit:cover;border-radius:16px;z-index:-2}
.sea-card:before{content:"";z-index:-1;background:linear-gradient(95deg,var(--hue) 6%,color-mix(in srgb,var(--hue) 91%,transparent) 30%,transparent 80%),linear-gradient(0deg,#16203b47,transparent)}
.sea-card:disabled{filter:saturate(.44)}
.zone-copy{display:grid;gap:7px;text-shadow:0 2px 4px #102b3e}
.zone-copy b{font-size:23px;letter-spacing:.06em}
.zone-copy small{font:bold 13px/1 Arial;background:#fff5cf;color:#663500;text-shadow:none;padding:4px 7px;border-radius:10px;margin-left:9px}
.zone-copy strong{font-size:15px;color:#efffff}
.zone-copy span{font-size:14px;background:#0420348f;border-radius:8px;padding:5px 9px;width:fit-content}
.guardian{position:relative;display:grid;justify-items:center;align-self:stretch;width:100px}
.guardian .boss-art{width:113px;height:103px;position:absolute;top:-16px;filter:drop-shadow(0 3px 2px #13223175)}
.guardian span{position:relative;align-self:end;border:2px solid #713b0f;background:linear-gradient(#fff598,#ffbf42);box-shadow:0 2px #5f2e13;color:#562900;text-align:center;font-size:15px;border-radius:16px;min-width:88px;padding:4px 8px}
.sea-card:disabled .guardian span{background:#f1f1ec;color:#36495e;border-color:#2e475e;box-shadow:0 2px #2e475e}
@media(max-width:510px){
 .chart{padding:12px 10px 20px}.compass b{font-size:15px}.chart>p{font-size:13px}
 .sea-card{padding:11px 9px;min-height:111px}.zone-copy{gap:6px}
 .zone-copy b{font-size:19px}.zone-copy strong,.zone-copy span{font-size:12px}
 .guardian{width:75px}.guardian .boss-art{width:86px;height:84px;top:-8px}.guardian span{min-width:70px;font-size:13px}
 .zone-copy small{font-size:12px}.compass button{font-size:12px}
}
@media(max-height:540px) and (orientation:landscape){
 .chart{padding:6px 12px 14px}.chart>p{display:none}
 .sea-card{padding:5px 12px;min-height:72px;margin:7px 0}.zone-copy{grid-template-columns:auto auto;align-items:center;gap:4px 11px}
 .zone-copy b{font-size:17px}.zone-copy strong{font-size:13px}.zone-copy span{font-size:12px;grid-column:1/-1;padding:3px 6px}
 .guardian{width:85px}.guardian .boss-art{top:-12px;width:74px;height:66px}.guardian span{min-width:68px;font-size:12px;padding:2px 5px}
}
</style>
