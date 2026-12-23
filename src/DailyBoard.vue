<script setup lang="ts">
import {computed} from 'vue'
import {dailyTasks,tiers,completed,unclaimed,type Daily,type DailyTask} from './daily'
import Icon from './Icon.vue'
import RelicIcon from './RelicIcon.vue'
import PartyBadge from './PartyBadge.vue'
import DayIcon from './DayIcon.vue'
import QuestArt from './QuestArt.vue'

const props=defineProps<{daily:Daily; mistakes:number; upgrade:string}>()
const emit=defineEmits<{go:[task:DailyTask|'review'];claim:[tier:number]}>()
const count=computed(()=>completed(props.daily))
const available=computed(()=>unclaimed(props.daily).length)
const actions={island:'去委托',sky:'去派对',focus:'去巧算',solo:'去练习'}
</script>
<template>
  <section class="daily-board">
    <div class="day-head">
      <DayIcon/>
      <div><h3>{{daily.day.slice(5).replace('-','月')}}日 · 已完成 {{count}}/4</h3>
        <p>{{count>=3?'三档宝箱全都解锁啦！':'任选 3 项，开齐 3 个宝箱。'}}</p></div>
    </div>
    <div class="chests">
      <button v-for="t in tiers" :key="t.required" :data-daily-claim="t.required"
        :disabled="count<t.required||daily.claimed.includes(t.required)"
        :class="{earned:daily.claimed.includes(t.required),ready:count>=t.required}"
        @click="emit('claim',t.required)">
        <b>完成 {{t.required}} 项</b>
        <RelicIcon type="chest" :unlocked="count>=t.required"/>
        <span><Icon name="coin"/> {{t.coins}} 金币</span>
        <span>+{{t.xp}} 经验</span>
        <strong>{{daily.claimed.includes(t.required)?'已领取':count>=t.required?'开宝箱':'差 '+(t.required-count)+' 项'}}</strong>
      </button>
    </div>
    <p role="status" class="status">{{upgrade||(available?'有 '+available+' 个宝箱等你打开！':daily.claimed.length===3?'今天的奖励领齐啦！':daily.claimed.length?'奖励已到账，再完成一项可开下一个宝箱！':'每天零点更新，记得当天开宝箱。')}}</p>
    <div class="goals">
    <slot/>
    <div v-for="task in dailyTasks" :key="task.id" class="day-row" :data-daily-task="task.id"
      :class="{finished:daily.counts[task.id]>=task.goal}">
      <div class="symbol">
        <PartyBadge v-if="task.id==='sky'"/>
        <QuestArt v-else-if="task.id==='focus'" type="scroll"/>
        <Icon v-else :name="task.id==='solo'?'star':'map'"/>
      </div>
      <div class="detail">
        <b>{{task.name}}</b><em>{{daily.counts[task.id]}} / {{task.goal}}</em>
        <p>{{task.detail}}</p>
      </div>
      <div class="ways">
        <Icon v-if="daily.counts[task.id]>=task.goal" name="check"/>
        <template v-else>
          <button :data-daily-go="task.id" @click="emit('go',task.id)">{{actions[task.id]}}</button>
          <button v-if="task.id==='focus'&&mistakes" data-daily-go="review" @click="emit('go','review')">去纠错</button>
        </template>
      </div>
    </div>
    </div>
    <p class="note">委托、云朵派对和错题本里的所有练习都能积累独立答对的题数。进度按本机日期更新，奖励不含家庭积分。</p>
  </section>
</template>
<style scoped>
.daily-board{padding:16px 21px 19px}
.day-head,.day-row,.chests button,.chests span,.ways{display:flex;align-items:center}
.day-head{background:linear-gradient(90deg,#073f62 2%,#07436ad9 56%,#1a478322),url('/art/sky-breeze.webp') left 40%/cover;color:white;gap:12px;border-radius:16px;padding:10px 14px}
.day-head svg{width:54px}
.day-head h3{font-size:18px}
.day-head p{font-size:14px;color:#fffbe0}
.chests{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}
.chests button{flex-direction:column;background:#f1f3f0;border:2px solid #c9d6d3;color:#415969;border-radius:16px;padding:8px 2px 6px;font-size:14px;line-height:1.5}
.chests .relic-art{height:56px;filter:grayscale(.6)}
.chests button:nth-child(2) .relic-art{filter:hue-rotate(160deg)}
.chests button:nth-child(3) .relic-art{filter:hue-rotate(250deg)}
.chests .ready{border-color:#eeab31;background:#fff2be;color:#664014;box-shadow:0 3px #cd7d28}
.chests .ready .relic-art{animation:beckon 2.4s infinite;filter:none}
.chests strong{width:88%;margin-top:5px;line-height:2.2;background:#dce4e3;border-radius:15px}
.ready strong{color:#fff;background:#9f520d}
.chests .earned{color:#145649;background:#dff4e6;border-color:#9ac8b7;box-shadow:none}
.earned strong{background:#bae6cc;color:#134c41}
.earned .relic-art{animation:none!important}
.status{text-align:center;font-weight:800;color:#935119;font-size:14px;margin:10px 0 6px}
.day-row{gap:12px;padding:10px 0;border-top:1px dashed #d2c8b8}
.symbol{flex:0 0 40px}
.symbol svg{width:100%;height:auto;display:block}
.detail{flex:1}
.detail em{margin-left:8px;font:800 13px Arial;color:#126d70}
.detail p,.note{font-size:13px;color:#4b6473}
.ways{flex-direction:column;gap:6px;min-width:74px}
.ways .icon{background:#14866d;color:white;border-radius:50%;padding:3px;width:28px;height:28px}
.ways button{width:100%;border-radius:16px;padding:7px;color:#0e5b60;background:#d9f6ed;font-size:14px;box-shadow:0 2px #67aea2}
.ways button+button{color:#145482;background:#def0ff;box-shadow:0 2px #88b6d5}
.finished .detail b{color:#147063}
.note{margin-top:6px}
@media(max-width:480px){
  .daily-board{padding:12px}
  .day-head{gap:7px;padding:9px}
  .day-head svg{width:42px}
  .day-head h3{font-size:16px}
  .day-head p,.status{font-size:13px}
  .chests{gap:6px}
  .chests button{font-size:13px}
  .chests .relic-art{height:46px}
  .symbol{flex-basis:30px}
  .day-row{gap:7px;font-size:14px}
  .detail p{font-size:12px}
  .ways{min-width:64px}
}
@media(max-width:350px){
  .day-head svg{width:34px}
  .day-head h3{font-size:15px}
  .symbol{display:none}
  .ways{min-width:58px}
  .ways button{font-size:13px}
}
@media(orientation:landscape) and (max-height:545px){
  .daily-board{display:grid;grid-template-columns:44% 1fr;gap:5px 15px;padding:10px 12px}
  .day-head{gap:5px;padding:5px 8px}
  .day-head svg{width:37px}
  .day-head h3{font-size:15px}
  .day-head p,.status,.detail p,.note{font-size:12px;line-height:1.4}
  .goals{grid-column:2;grid-row:1/4}
  .day-row{gap:6px;padding:6px 0;font-size:14px}
  .symbol{flex-basis:26px}
  .ways{min-width:60px}
  .ways button{font-size:13px;padding:5px}
  .chests{margin:0;gap:5px}
  .chests button{font-size:12px;padding-top:4px}
  .chests .relic-art{height:41px}
  .status{margin:3px 0}
  .note{grid-column:1/-1;margin:0}
}
@media(orientation:landscape) and (max-width:650px){
  .symbol{display:none}
}
</style>
