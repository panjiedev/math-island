<script setup lang="ts">
import {computed} from 'vue'
import {level,type Save} from './progress'
import {missions,progressOf,skins,statusOf,type Mission} from './journey'
import {eventInfo} from './encounters'
import Icon from './Icon.vue'
import SailIcon from './SailIcon.vue'
import SeaRelic from './SeaRelic.vue'
import {islands,shores} from './ocean'
import QuestArt from './QuestArt.vue'

const props=defineProps<{save:Save;rank:string}>()
const emit=defineEmits<{choose:[mission:Mission];event:[];chart:[]}>()
const lv=computed(()=>level(props.save))
const next=computed(()=>missions.find(m=>m.level>lv.value)??(lv.value<8?shores.volcano:null))
const priority={ready:0,open:1,locked:2,done:3}
const list=computed(()=>missions.map(m=>{
  const status=statusOf(props.save,m)
  const progress=progressOf(props.save,m)
  const action=status==='locked'?'未解锁':status==='ready'?'领奖':status==='done'?(m.tier?'再挑战':'已领取'):
    m.tier?'去救援':m.goal==='treasure'?'去寻宝':m.goal==='help'?(props.save.journey.enabled?'去帮忙':'去设置'):'去委托'
  return {m,status,progress,action}
}).sort((a,b)=>priority[a.status]-priority[b.status]))
const special=computed(()=>props.save.journey.enabled&&props.save.journey.active)
</script>
<template>
 <section class="journey">
   <div class="rank-view">
     <div><b>Lv.{{lv}}　{{rank}}</b><small>{{save.xp%100}} / 100 经验</small></div>
     <div class="xp"><i :style="{width:save.xp%100+'%'}"></i></div>
     <p>{{next?'再得 '+(100-save.xp%100)+' 经验，解锁「'+next.name+'」':'全部任务已开放，继续探索海岛吧！'}}</p>
   </div>
   <button class="shelf" data-sea-journal @click="emit('chart')">
     <SailIcon/><span>群岛远航<small>守护 {{islands.filter(k=>save.ocean.areas[k].clears).length}} / 3 座岛</small></span>
     <SeaRelic v-for="id in islands" :key="id" :id="id" :class="{missing:!save.ocean.areas[id].clears}" :title="shores[id].relic"/>
     <Icon name="arrow"/>
   </button>
   <button v-if="special" data-book-event class="surprise" @click="emit('event')">
     <QuestArt :type="special.id"/><span>岛上奇遇 · {{eventInfo[special.id].name}}</span><Icon name="arrow"/>
   </button>
   <div class="log-head"><b>成长之路</b><small>已领奖 {{save.journey.claimed.length}} / {{missions.length}}</small></div>
   <div v-for="{m,status,progress,action} in list" :key="m.level" class="chapter" :class="status" :data-chapter="m.level">
     <div class="picture">
       <QuestArt v-if="m.tier" type="balloon"/>
       <QuestArt v-else-if="m.goal==='help'" type="whale"/>
       <Icon v-else :name="m.goal==='island'?'star':m.goal==='treasure'?'coin':'map'"/>
       <strong>Lv.{{m.level}}</strong>
     </div>
     <div class="detail">
       <b>{{m.name}}</b><em v-if="!m.tier&&status!=='done'"> {{progress}}/{{m.required}}</em>
       <p>{{m.detail}}</p>
       <div v-if="status!=='done'" class="prize"><Icon name="coin"/>{{m.coins}}　+{{m.xp}} 经验
         <span v-if="m.skin"><QuestArt :type="m.skin"/>{{skins[m.skin]}}</span>
       </div>
       <div class="earned" v-else><Icon name="check"/> {{m.skin?'已获得'+skins[m.skin]:'已完成'}}</div>
     </div>
     <button :data-mission="m.level" @click="emit('choose',m)" :disabled="status==='locked'||(status==='done'&&!m.tier)"
       :class="status==='ready'?'primary':'soft'">{{action}}</button>
   </div>
   <p class="rules">每 100 经验升一级。完成委托、寻宝和奇遇都能获得经验。热气球救援只在首次通关时发奖，装扮可在「伙伴」中切换。</p>
 </section>
</template>
<style scoped>
.shelf{display:flex;align-items:center;gap:4px;border:2px solid #acd6de;background:linear-gradient(100deg,#d6f8ff,#fff8d9);border-radius:14px;padding:6px 10px;width:100%;margin-top:12px}
.shelf .sea-relic,.shelf .sail-icon{width:clamp(30px,8vw,43px);height:42px}
.shelf span{margin-right:auto;text-align:left;font-size:14px}
.shelf small{display:block;font-size:11px;color:#386175}
.shelf .missing{filter:grayscale(1);opacity:.39}
@media(max-width:360px){.shelf{padding:4px;gap:1px}}
.journey{padding:17px 20px 22px}
.rank-view{border-radius:17px;padding:14px 19px;color:#fffde7;background:linear-gradient(95deg,#053a5a 6%,#035161e6 51%,#094b540f),url('/art/island.png') 50% 20%/cover;box-shadow:inset 0 0 0 2px #21596b;text-shadow:0 1px 3px #073949}
.rank-view>div:first-child,.log-head,.surprise,.chapter,.prize,.earned,.prize span{display:flex;align-items:center}
.rank-view>div:first-child{gap:14px;font-size:18px}
.rank-view small{font-size:13px}
.xp{height:11px;border-radius:12px;background:#063047;box-shadow:0 0 0 1px #6bc6b0;width:min(240px,100%);padding:2px;margin:9px 0 6px}
.xp i{display:block;height:100%;min-width:4px;background:linear-gradient(#fff980,#9beb55);border-radius:10px}
.rank-view p{font-size:14px;font-weight:700}
.log-head{justify-content:space-between;margin:16px 2px 7px;font-size:17px}
.log-head small{font-size:13px;font-weight:600;color:#577374}
.surprise{background:#e8f7ff;border:2px solid #accfda;gap:8px;color:#165874;width:100%;padding:3px 12px;margin-top:12px;border-radius:14px;font-size:14px}
.surprise .quest-art{width:36px;height:36px}
.surprise .icon{margin-left:auto}
.chapter{position:relative;border:2px solid #abd5c7;box-shadow:0 2px #78ad9f;border-radius:16px;gap:13px;background:linear-gradient(105deg,#e5f9ea,#fffef6);padding:11px 14px;margin-bottom:11px}
.chapter.ready{border-color:#fcc05c;background:linear-gradient(120deg,#ffe992,#fffceb);box-shadow:0 2px #ca863d}
.chapter.locked,.chapter.done{background:#f6f3e7;border-color:#deded0;box-shadow:none}
.locked .picture{filter:saturate(.4);opacity:.8}
.picture{width:56px;text-align:center;flex:none}
.picture .icon,.picture .quest-art{display:block;width:50px;height:48px;margin:auto}
.picture strong{position:relative;display:block;margin:-3px auto 0;background:#17506b;border-radius:20px;color:white;font:bold 13px/20px Arial;width:49px}
.detail{flex:1;min-width:0}
.detail b{font-size:17px}
.detail em{display:inline-block;margin-left:6px;color:#087867;font-size:13px;font-weight:700}
.detail p{font-size:14px;color:#3b606a;line-height:1.4;margin:3px 0}
.chapter button{padding:0 10px;font-size:15px;min-width:76px;min-height:40px}
.chapter button:disabled{opacity:1;box-shadow:none;color:#63787b;background:#ebece4;border:1px solid #cfd7cf}
.prize,.earned{font-size:13px;line-height:1.45;color:#8b5015;font-weight:700;flex-wrap:wrap}
.prize span,.earned{color:#096d65}
.prize .icon,.earned .icon,.prize .quest-art{width:19px;height:19px;margin-right:2px}
.prize span{gap:2px;margin-left:12px}
.rules{font-size:13px;color:#5d726f;margin:14px 3px 0}
@media(max-width:500px){
.journey{padding:12px 9px 16px}.rank-view{padding:10px 12px}.rank-view p,.rank-view small{font-size:12px}.rank-view>div:first-child{font-size:15px;gap:8px}
.chapter{gap:8px;padding:10px 7px}.picture{width:42px}.picture .icon,.picture .quest-art{width:40px;height:40px}.picture strong{width:100%;font-size:12px}
.detail b{font-size:15px}.detail p,.prize,.earned{font-size:12px}.prize span{margin-left:0;width:100%;margin-top:2px}
.chapter button{min-width:60px;font-size:13px;padding:0 5px}.surprise{gap:4px;padding:3px 6px;font-size:13px}
}
</style>
