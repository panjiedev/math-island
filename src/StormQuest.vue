<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,ref} from 'vue'
import StormStage from './StormStage.vue'
import Icon from './Icon.vue'
import StepGuide from './StepGuide.vue'
import MathArt from './MathArt.vue'
import type {Save} from './progress'
import type {play} from './sound'
import {chapter,lifetimePoints,pointGoal,beginStorm,stormQuestion,nextTurn,weather,forecast,damage,playTurn,
  finished,playerMax,cloudMax,prize,type Charm} from './storm'

const props=defineProps<{save:Save}>()
const emit=defineEmits<{leave:[];quest:[];tone:[type:Parameters<typeof play>[0]]}>()
const s=props.save, storm=s.storm
const t=computed(()=>storm.turn)
const step=computed(()=>chapter(s))
const story=[
  ['深夜的鲸歌','咚、咚、咚！芽芽从沙子里挖出一只会唱歌的海螺。远处的灯塔跟着闪了三下。是谁在给我们发信号？'],
  ['漂来的小纸船','纸船上画着一头鲸，角上缠着黑线。芽芽把纸船贴近海螺。里面传来一句话：“我看不见回家的路了……”'],
  ['藏在雷里的歌','观星台传来一段鲸歌。每当鲸鱼唱出高音，雷云就裹得更紧。芽芽说：“用星光拨开云，别伤到它！”'],
  ['灯塔亮了','蓝光穿透雾墙。雷云鲸就在眼前！它的角被暴风缠住了，快跟着鲸歌点亮航标，帮它找回晴空。']
]
const page=ref(step.value)
const chapterText=computed(()=>story[page.value])
const homecoming=computed(()=>storm.wins>0&&page.value===step.value)
function readChapter(n:number){
  page.value=n
  emit('tone','move')
}
const calling=ref(false), heard=ref(0), offKey=ref(false), rescued=ref(false)
const melody=[2,1,3]
const picking=ref(!storm.charm)
const question=computed(()=>t.value&&stormQuestion(t.value))
const outcome=computed(()=>t.value?.choice?damage(t.value,storm.charm,t.value.choice):null)
const intent=computed(()=>t.value?forecast(t.value):weather[0])
const guide=ref<InstanceType<typeof StepGuide>>()
const root=ref<HTMLElement>()
type Action='strike'|'block'|'hit'|'roar'
const flash=ref<Action>()
const scene=computed(()=>flash.value??(calling.value?'call':!t.value?homecoming.value?'won':'story':
  !t.value.cloud?'won':!t.value.health?'lost':'ready'))
const ended=computed(()=>!!t.value&&finished(t.value)&&!flash.value)
let timer:number
onBeforeUnmount(()=>clearTimeout(timer))
function top(){
  nextTick(()=>{const el=root.value?.closest('dialog');if(el)el.scrollTop=0})
}
function equip(c:Charm){
  storm.charm=c
  picking.value=false
  emit('tone','get')
}
function ring(n:number){
  if(n!==melody[heard.value]){
    offKey.value=true;emit('tone','hint');return
  }
  offKey.value=false
  heard.value++
  emit('tone',n===1?'move':n===2?'correct':'get')
  if(heard.value===3){
    beginStorm(s,Math.floor(Math.random()*0x100000000))
    calling.value=false
    heard.value=0
    top()
  }
}
function animate(actions:Action[]){
  const now=flash.value=actions.shift()
  if(!now){
    if(ended.value)emit('tone',t.value?.cloud?'hint':'win')
    return
  }
  emit('tone',now==='hit'?'error':now==='strike'?'correct':now==='block'?'get':'danger')
  timer=window.setTimeout(()=>animate(actions),matchMedia('(prefers-reduced-motion: reduce)').matches?70:840)
}
function choose(value:string){
  if(flash.value)return
  const result=playTurn(s,value)
  if(!result||!t.value)return
  const actions:Action[]=[]
  if(result.correct&&!result.blocked)actions.push('strike')
  if(result.blocked)actions.push('block','strike')
  else if(result.taken)actions.push('hit')
  else if(!intent.value.damage&&t.value.cloud)actions.push('roar')
  top()
  animate(actions)
}
function advance(){
  if(!t.value||flash.value)return
  nextTurn(t.value)
  top()
}
function returnHome(retry:boolean){
  storm.turn=null
  rescued.value=false
  if(!retry)emit('leave')
  else picking.value=true
  top()
}
</script>
<template>
<section ref="root" class="tempest" :class="{battle:t&&!ended}" :data-scene="scene">
  <div class="theatre">
    <div v-if="t" class="meters" aria-live="polite">
      <div><b>芽芽 {{t.health}} / {{playerMax(storm.charm)}}</b>
        <div class="bar"><i :style="{width:t.health/playerMax(storm.charm)*100+'%'}"></i></div></div>
      <strong>第 {{t.round+1}} 回合</strong>
      <div><b>雷云 {{t.cloud}} / {{cloudMax}}</b>
        <div class="bar"><i :style="{width:t.cloud/cloudMax*100+'%'}"></i></div></div>
    </div>
    <StormStage :scene="scene" :hat="s.party.hat" :guarding="t?.move==='guard'&&!t.choice"
      :charm="storm.charm" :chapter="page" :incoming="intent.damage" :rescued="rescued"/>
    <div v-if="t&&!ended" class="intent" :class="{danger:intent.damage===2}">
      <b>{{intent.name}} · 伤害 {{intent.damage}}</b>{{intent.tip}}
    </div>
    <div v-else-if="!t" class="ribbon">{{calling?'合奏信号':homecoming?'晴空纪念章 · 已守护 '+storm.wins+' 次':'海岛故事 · 第 '+(page+1)+' 章'}}</div>
  </div>
  <div v-if="!t&&!calling" class="plot">
    <div class="reading">
      <h3>{{homecoming?'雷云鲸的邀请':chapterText[0]}}</h3>
      <div v-if="step" class="pages" aria-label="回看已解锁的故事">
        <button v-for="n in step+1" :key="n" :aria-label="'第 '+n+' 章'" :data-chapter="n"
          :aria-pressed="n===page+1" @click="readChapter(n-1)">{{n}}</button>
      </div>
    </div>
    <p>{{homecoming?'海螺里传来熟悉的歌声。“我的角已经好啦！要和我来一场友谊赛吗？”':chapterText[1]}}</p>
    <button v-if="page<step" class="soft full" @click="readChapter(page+1)">听下一章<Icon name="arrow"/></button>
    <template v-else>
    <template v-if="picking">
      <b>芽芽问你：“带哪件宝物出海？”</b>
      <div class="pairs">
        <button data-charm="lamp" @click="equip('lamp')"><span>✦ 星光提灯</span>多带 1 点体力</button>
        <button data-charm="shell" @click="equip('shell')"><span>♫ 回声海螺</span>首回合进攻多打 1 点</button>
      </div>
    </template>
    <div v-else class="charm">
      <span>{{storm.charm==='lamp'?'✦ 提灯亮了！芽芽多了 1 点体力。':'♫ 海螺在唱歌！首回合进攻多打 1 点。'}}</span>
      <button @click="picking=true">换一件</button>
    </div>
    <div v-if="step<3" class="gate">
      <p>集齐 8 枚星徽或累计 {{pointGoal}} 积分解锁 BOSS。已兑换的也算。</p>
      <div><b>星徽 {{s.badges.length}} / 8</b><b>累计积分 {{lifetimePoints(s.wallet)}} / {{pointGoal}}</b></div>
      <progress :value="Math.max(s.badges.length*10,lifetimePoints(s.wallet))" :max="pointGoal"/>
      <small>下一章在 {{[2,5,8][step]}} 枚星徽或 {{[20,50,80][step]}} 积分时开启</small>
    </div>
    <button v-if="step<3" class="primary full" data-storm-quests @click="emit('quest')">去收集星徽<Icon name="arrow"/></button>
    <button v-else-if="!picking" class="primary full" data-storm-call @click="calling=true;emit('tone','danger');top()">回应鲸歌，出发！<Icon name="arrow"/></button>
    </template>
  </div>
  <div v-else-if="!t" class="plot call">
    <h3>听！雷云鲸在呼唤我们</h3>
    <p>跟着灯塔的信号，依次点响三盏航标。</p>
    <div class="notes"><i v-for="(n,i) in melody" :key="n" :class="{lit:i<heard,now:i===heard}">{{n}}</i></div>
    <div class="keys"><button v-for="n in 3" :key="n" :data-note="n" @click="ring(n)">♫ {{n}}</button></div>
    <p role="status">{{offKey?'听听亮起来的这一拍，再试试！':heard?'鲸歌越来越近了！':'三个音符会把雾墙打开。'}}</p>
  </div>
  <div v-else-if="ended&&question" class="plot ending">
    <h3 data-ending>{{!t.cloud?'雷云散了，鲸歌回来了！':'小船被大浪推回了岸边'}}</h3>
    <p>{{!t.cloud?'雷云鲸轻轻碰了碰船头，星光从它的角上流进大海。':'“抓稳！”芽芽抛出救生圈。“下次看到落雷，答对护盾题就能挡住它！”'}}</p>
    <p class="lesson">{{question.explanation}}</p>
    <button v-if="!rescued" class="primary full" data-epilogue @click="rescued=true;emit('tone','get')">{{!t.cloud?'和鲸一起唱最后一段':'抓住救生圈'}}</button>
    <template v-else>
      <p class="last">{{!t.cloud?storm.wins===1?'获得晴空纪念章！首胜 +'+prize.coins+' 金币、+'+prize.xp+' 经验。':'鲸歌和你的声音合在了一起，岛上又多了一道彩虹。':'安全靠岸！金币、积分和星徽都还在。准备好就再试一次。'}}</p>
      <div class="actions"><button data-storm-home class="soft" @click="returnHome(false)">回到主岛</button>
        <button class="primary" data-rematch @click="returnHome(true)">{{!t.cloud?'友谊赛':'再试一次'}}</button></div>
    </template>
  </div>
  <div v-else-if="question" class="play" :data-round="t.round">
    <template v-if="!t.choice">
      <div class="pairs moves" aria-label="选择本回合招式">
        <button data-move="attack" :aria-pressed="t.move==='attack'" @click="t.move='attack'"><span>✦ 星光进攻</span>答对打 {{storm.charm==='shell'&&!t.round?3:2}} 点，不防守</button>
        <button data-move="guard" :aria-pressed="t.move==='guard'" @click="t.move='guard'"><span>◈ 护盾反击</span>答对挡住攻击，反击 1 点</button>
      </div>
      <MathArt v-if="['star','build'].includes(question.place)||question.guide" :q="question" :choice="null" :hint-level="guide?.current??t.hints"/>
      <h3>{{question.text}}</h3>
      <div class="answers">
        <button v-for="v in question.choices" :key="v" :data-storm-answer="v" @click="choose(v)">{{v}} <small>{{question.unit}}</small></button>
      </div>
      <StepGuide ref="guide" :q="question" :level="t.hints" @next="t.hints=Math.min(3,t.hints+1)"/>
    </template>
    <div v-else-if="outcome" class="report" role="status">
      <h3>{{outcome.correct?(outcome.blocked?'护盾反击成功！':'星光击中了乌云！'):'这一招没放出来，看看怎么算'}}</h3>
      <strong>雷云 −{{outcome.dealt}}　芽芽 −{{outcome.taken}}</strong>
      <p>{{question.explanation}}</p>
      <button class="primary" :disabled="!!flash" data-turn-next @click="advance">{{flash?'回合结算中…':'下一回合'}}</button>
    </div>
  </div>
</section>
</template>
<style scoped src="./storm.css"></style>
