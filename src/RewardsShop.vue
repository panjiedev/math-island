<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef} from 'vue'
import RewardArt from './RewardArt.vue'
import {
  accessFamily, awaiting, requestGift,
  type FamilyControls, type Gift, type Order, type Resolution, type Wallet
} from './rewards'

const props=defineProps<{wallet:Wallet}>()
const emit=defineEmits<{explore:[];ping:[]}>()
type Page = 'gifts'|'orders'|'parent'
const panel=ref<HTMLElement>()
const page=ref<Page>('gifts')
const controls=shallowRef<FamilyControls|null>(null)
const message=ref(''), error=ref('')
const selected=ref<Gift>()
const draft=ref<{id:number|null;name:string;cost:number;stock:number}>()
const decision=ref<{order:Order;outcome:Resolution}>()
const pin=ref(''),repeat=ref(''),change=ref(false),busy=ref(false)
const visibleGifts=computed(()=>props.wallet.gifts.filter(g=>g.listed))
const pending=computed(()=>props.wallet.orders.filter(o=>o.status==='pending'))
const createPin=computed(()=>!props.wallet.parent||change.value)
const status={pending:'待家长发放',delivered:'已当面发放',refunded:'积分已退回'}
const time=(ms:number)=>new Date(ms).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})

function top(){
  nextTick(()=>{const host=panel.value?.closest('dialog');if(host)host.scrollTop=0})
}
function clear(){
  message.value=error.value=pin.value=repeat.value=''
  change.value=false
  selected.value=undefined
  draft.value=undefined
  decision.value=undefined
  top()
}
let expiry:number|undefined
let session=0
function lock(){
  session++
  window.clearTimeout(expiry)
  controls.value?.lock()
  controls.value=null
  clear()
}
function renew(){
  if(!controls.value)return
  window.clearTimeout(expiry)
  expiry=window.setTimeout(()=>{
    lock()
    message.value='家长管理已自动锁定。'
  },180_000)
}
function hide(){
  if(document.hidden&&page.value==='parent')lock()
}
onMounted(()=>document.addEventListener('visibilitychange',hide))
onBeforeUnmount(()=>{document.removeEventListener('visibilitychange',hide);lock()})

function show(next:Page){
  lock()
  page.value=next
}
async function authenticate(){
  if(busy.value)return
  message.value=error.value=''
  if(!/^\d{6}$/.test(pin.value)){error.value='请输入 6 位数字口令。';return}
  if(createPin.value&&pin.value!==repeat.value){error.value='两次输入不一样，请核对口令。';return}
  const current=++session
  const active=()=>session===current
  const setup=!props.wallet.parent
  const secret=pin.value
  pin.value=repeat.value=''
  busy.value=true
  try{
    if(change.value){
      const result=await controls.value?.changePin(secret)
      if(!active())return
      if(!result){lock();return}
      clear()
      message.value='新口令已生效。'
    }else{
      const family=await accessFamily(props.wallet,secret,setup,active)
      if(!active()){family?.lock();return}
      if(!family){error.value='口令不对，请家长重新输入。';return}
      controls.value=family
      if(setup)message.value='已设置本机口令。请确认要提供的奖品和数量。'
      top()
    }
    renew()
    emit('ping')
  }catch{
    if(active())error.value='无法在这里验证口令。请使用支持本机验证的浏览器打开 HTTPS 游戏页面。'
  }finally{
    busy.value=false
  }
}
function choose(g:Gift){
  clear()
  selected.value=g
}
function request(){
  const gift=selected.value
  if(!gift)return
  if(!requestGift(props.wallet,gift.id)){
    clear()
    error.value='暂时不能兑换，请检查库存、积分和待发放记录。'
    return
  }
  show('orders')
  message.value='已申请「'+gift.name+'」，请家长在本机查看。'
  emit('ping')
}
function startEdit(g?:Gift){
  clear()
  draft.value=g?{id:g.id,name:g.name,cost:g.cost,stock:g.stock}:{id:null,name:'',cost:30,stock:1}
}
function save(){
  const g=draft.value
  if(!g||!controls.value)return
  if(!controls.value.save(g.id,g.name,g.cost,g.stock)){
    error.value='请填写有效名称、整数积分和数量。待发放的奖品需先处理申请。'
    return
  }
  clear()
  message.value='奖品信息已保存。'
  emit('ping')
}
function review(order:Order,outcome:Resolution){
  clear()
  decision.value={order,outcome}
}
function resolve(){
  const d=decision.value
  if(!d||!controls.value)return
  const ok=controls.value.resolve(d.order.id,d.outcome)
  clear()
  if(ok){
    message.value=d.outcome==='delivered'?'已确认当面发放。':'已退回 '+d.order.cost+' 积分，库存已恢复。'
    emit('ping')
  }else error.value='这份申请已失效。'
}
</script>
<template>
<div class="shop" ref="panel" data-shop @pointerdown="renew" @keydown.stop="renew">
  <div class="balance">
    <RewardArt type="medal"/>
    <div>可用积分<strong data-balance>{{wallet.balance}}</strong></div>
    <button @click="emit('explore')" data-earn>去闯关 ›</button>
  </div>
  <div class="tabs">
    <button data-gifts :aria-pressed="page==='gifts'" @click="show('gifts')">实物奖品</button>
    <button data-orders :aria-pressed="page==='orders'" @click="show('orders')">记录<i v-if="pending.length">{{pending.length}}</i></button>
    <button data-parent :aria-pressed="page==='parent'" @click="show('parent')">家长管理</button>
  </div>
  <p v-if="message" role="status" class="notice-ok">{{message}}</p>
  <p v-if="error" role="alert" class="notice-error">{{error}}</p>
  <template v-if="page==='gifts'">
    <div v-if="selected" class="confirm">
      <RewardArt :type="selected.art"/>
      <h3>兑换「{{selected.name}}」吗？</h3>
      <p>扣除 {{selected.cost}} 积分后，还剩 {{wallet.balance-selected.cost}} 分。</p>
      <p>由家长准备并当面发放。若家长不同意，积分会退回。</p>
      <div class="row">
        <button class="soft" @click="clear">再想想</button>
        <button class="primary" data-request @click="request">确认申请</button>
      </div>
    </div>
    <template v-else>
      <p class="caption">家长自备并发放实物。游戏不下单、不收费。</p>
      <button v-if="!wallet.parent" class="setup" data-setup @click="show('parent')">请家长先设置口令并确认奖品 ›</button>
      <p v-if="!visibleGifts.length" class="empty">货架空空的，请家长来添加奖品吧。</p>
      <div v-for="gift in visibleGifts" :key="gift.id" class="gift">
        <RewardArt :type="gift.art"/>
        <div class="info"><b>{{gift.name}}</b><p><strong>{{gift.cost}} 积分</strong> · 剩 {{gift.stock}} 件</p></div>
        <button class="primary" :data-redeem="gift.id"
          :disabled="!wallet.parent||!gift.stock||wallet.balance<gift.cost||awaiting(wallet,gift.id)" @click="choose(gift)">
          {{awaiting(wallet,gift.id)?'待发放':!gift.stock?'已换完':wallet.balance<gift.cost?'差 '+(gift.cost-wallet.balance)+' 分':'兑换'}}
        </button>
      </div>
      <details>
        <summary>怎么赚取通关积分？</summary>
        <p>主岛委托每处首次完成得 10 分，再次完成得 3 分。寻宝每开一次宝箱得 10 分。</p>
        <p>首次击败珊瑚岛、极光岛、熔岩岛的 BOSS 分别得 30、50、80 分。重新探索并击败 BOSS 得 10 分。</p>
        <p>原有星徽、已完成的委托和开过的宝箱也会计分。金币可在「伙伴」中使用，与积分分开计算。</p>
      </details>
    </template>
  </template>

  <template v-else-if="page==='orders'">
    <h3>兑换记录</h3>
    <p v-if="!wallet.orders.length" class="empty">还没有兑换记录。</p>
    <div v-for="o in wallet.orders" :key="o.id" :data-order="o.id" class="line">
      <div class="info"><b>{{o.name}}</b> · {{o.cost}} 分<p>{{time(o.created)}} 申请</p></div>
      <strong :class="{waiting:o.status==='pending'}">{{status[o.status]}}</strong>
    </div>
    <h3>积分明细<small>最近 100 笔</small></h3>
    <p v-if="!wallet.entries.length" class="empty">去完成委托，赢取第一笔积分吧！</p>
    <div v-for="(entry,i) in wallet.entries" :key="i" class="line">
      <div class="info">{{entry.reason}}<p>{{time(entry.at)}}</p></div>
      <strong :class="{waiting:entry.amount<0}">{{entry.amount>0?'+':''}}{{entry.amount}}</strong>
    </div>
  </template>

  <template v-else>
    <div v-if="controls" class="row">
      <b>家长管理已开启</b>
      <button class="soft" data-lock @click="show('gifts')">锁定并退出</button>
    </div>
    <form v-if="!controls||change" @submit.prevent="authenticate" autocomplete="off">
      <h3>{{change?'更换家长口令':!wallet.parent?'请家长设置本机口令':'请家长输入口令'}}</h3>
      <p>口令仅用于本机确认，奖品和记录只保存在此浏览器。请避免多个窗口同时操作。</p>
      <label>{{createPin?'新口令':'家长口令'}}<input data-pin v-model="pin" inputmode="numeric" type="password" placeholder="6 位数字" maxlength="6" :disabled="busy" autocomplete="off" required></label>
      <label v-if="createPin">再输入一次<input data-pin-repeat v-model="repeat" type="password" inputmode="numeric" placeholder="确认新口令" maxlength="6" :disabled="busy" autocomplete="off" required></label>
      <p v-if="createPin">请单独设置并牢记口令，不要使用支付密码。忘记后无法找回。家长可调整默认奖品和库存。</p>
      <div class="row">
        <button v-if="change" class="soft" type="button" :disabled="busy" @click="clear">取消</button>
        <button type="submit" data-unlock class="primary" :disabled="busy">{{busy?'验证中…':change?'确认更换':!wallet.parent?'设置并管理奖品':'进入家长管理'}}</button>
      </div>
    </form>
    <template v-else-if="decision">
      <div class="confirm">
        <h3>{{decision.outcome==='delivered'?'确认已经当面发放？':'不发放并退回积分？'}}</h3>
        <p>「{{decision.order.name}}」 · {{decision.order.cost}} 积分</p>
        <p>{{decision.outcome==='delivered'?'请先把实物交给孩子。确认后不能撤销，也不会重复扣分。':'孩子会收到全额积分，奖品库存恢复 1 件。'}}</p>
        <div class="row"><button class="soft" @click="clear">返回</button>
          <button class="primary" data-resolve @click="resolve">{{decision.outcome==='delivered'?'已发放':'确认退回'}}</button></div>
      </div>
    </template>
    <form v-else-if="draft" @submit.prevent="save">
      <h3>{{draft.id?'编辑奖品':'新增奖品'}}</h3>
      <label>奖品名称<input data-gift-name v-model.trim="draft.name" placeholder="例如彩色铅笔" maxlength="16" required></label>
      <label>兑换积分<input data-gift-cost v-model.number="draft.cost" type="number" inputmode="numeric" min="1" max="9999" required></label>
      <label>可兑换数量<input data-gift-stock v-model.number="draft.stock" type="number" inputmode="numeric" min="0" max="999" required></label>
      <div class="row"><button class="soft" type="button" @click="clear">取消</button>
        <button class="primary" data-save-gift type="submit">保存奖品</button></div>
    </form>
    <template v-else>
      <h3>待发放 · {{pending.length}}</h3>
      <p class="caption">申请时已扣分并预留 1 件。请先交付实物，再确认发放。</p>
      <div v-for="o in pending" :key="o.id" class="gift manage">
        <div class="info"><b>{{o.name}}</b> · {{o.cost}} 分<p>{{time(o.created)}} 申请</p></div>
        <button class="soft" :data-refund="o.id" @click="review(o,'refunded')">退回</button>
        <button class="primary" :data-deliver="o.id" @click="review(o,'delivered')">发放</button>
      </div>
      <div class="row"><h3>家庭奖品</h3><button class="soft" data-add-gift @click="startEdit()">＋ 新增</button></div>
      <div v-for="g in wallet.gifts" :key="g.id" class="gift manage">
        <div class="info"><b>{{g.name}}</b><p>{{g.cost}} 分 · {{g.stock}} 件{{awaiting(wallet,g.id)?' · 待发放':''}}</p></div>
        <button class="soft" :data-edit-gift="g.id" :disabled="awaiting(wallet,g.id)" @click="startEdit(g)">编辑</button>
        <button class="soft" :data-toggle-gift="g.id" @click="controls.toggle(g.id)">{{g.listed?'下架':'上架'}}</button>
      </div>
      <div class="row"><p class="caption">离开本页或 3 分钟无操作会自动锁定。</p>
        <button class="soft" data-change-pin @click="clear();change=true">改口令</button></div>
    </template>
  </template>
</div>
</template>

<style scoped>
.shop{padding:16px 20px 22px;font-size:15px;overflow-wrap:anywhere;color:#1e4255}
.balance,.row,.line,.gift{display:flex;align-items:center;justify-content:space-between;gap:12px}
.balance{background:radial-gradient(ellipse at 100% 120%,#217379 30%,transparent 31%),radial-gradient(ellipse at 9% 120%,#00686e 33%,transparent 34%),linear-gradient(105deg,#15506a,#138d86);border-radius:18px;box-shadow:inset 0 0 0 2px #115767;color:white;padding:10px 15px;font-size:14px;font-weight:700}
.balance div{flex:1}
.balance strong{font:900 28px/1.15 Arial;color:#ffe586;display:block;margin-top:2px}
.balance .reward-art{width:61px;height:61px;filter:drop-shadow(0 2px #053c5980)}
.balance button{background:#fff8de;border-radius:18px;color:#064f59;font-weight:800;min-height:38px;padding:0 15px;box-shadow:0 3px #0e5459}
.tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#f0e8ce;border-radius:14px;padding:4px;margin:14px 0}
.tabs button{font-size:15px;min-height:36px;color:#566468;border-radius:10px;white-space:nowrap}
.tabs button[aria-pressed=true]{color:#00645d;background:#fffef5;box-shadow:0 2px 4px #70521d33}
.tabs i{display:inline-block;font:bold 12px/18px Arial;min-width:18px;border-radius:20px;margin-left:3px;background:#c74b29;color:#fff}
.shop p{font-size:14px;color:#486475;line-height:1.55}
.shop .notice-ok,.shop .notice-error,.shop .empty{padding:10px 12px;border-radius:13px;margin:10px 0;font-size:14px}
.shop .notice-ok{background:#d6f6e5;color:#026453}
.shop .notice-error{background:#ffead6;color:#99380f}
.shop .empty{background:#f2efe2;text-align:center}
.shop .caption{font-size:13px}
.setup{font-size:14px;width:100%;min-height:39px;padding:6px 8px;margin-top:8px;border-radius:12px;color:#805112;background:#ffedaf}
.gift{border:2px solid #dfdcca;box-shadow:0 2px #d0c8ad;background:#fffff9;border-radius:17px;padding:10px 13px;margin-top:11px}
.gift .reward-art{flex:none;width:66px;height:66px;padding:4px;border-radius:15px;background:#fff0c3}
.gift:nth-of-type(2n) .reward-art{background:#d9f4eb}
.gift:nth-of-type(3n) .reward-art{background:#e5eafe}
.info{min-width:0;flex:1}
.info p{font-size:13px;margin-top:4px}
.info b{font-size:16px}
.info strong,.line strong{color:#057067}
.line strong.waiting{color:#a64c16}
.line{padding:10px 0;border-bottom:1px dashed #cdd3c7}
.line .info p{font-size:12px}
.shop small{font-weight:500;font-size:13px;color:#456476;margin-left:7px}
.shop h3{font-size:17px;margin:15px 0 8px}
.shop details{padding:0 4px;margin-top:12px}
.shop summary{font-size:14px;font-weight:800;cursor:pointer;color:#136760;padding:9px 0}
.shop details p{font-size:13px;margin-top:4px}
.confirm{text-align:center;padding:8px 7px 0}
.confirm .reward-art{width:100px;height:100px}
.confirm p{margin:12px auto}
.shop .row{margin-top:14px;gap:9px}
.row h3{margin:0}
.shop .primary,.shop .soft{font-size:15px;min-height:40px;padding:0 13px;white-space:nowrap}
.shop .primary:disabled{background:#efede4;color:#655d4b;border-color:#cbc8bc;box-shadow:none;filter:none;opacity:1}
.gift .primary{min-width:76px}
.manage{gap:8px}
.manage .primary,.manage .soft{min-width:52px}
.confirm .row,form .row{justify-content:center}
.shop form{margin:16px auto 0;max-width:410px}
.shop label{display:grid;grid-template-columns:92px 1fr;align-items:center;gap:6px;font-weight:700;margin:11px 0}
.shop input{font:inherit;font-weight:500;user-select:text;font-size:16px;color:#153949;padding:10px 11px;min-width:0;width:100%;background:white;border:2px solid #a3bfbd;border-radius:12px}
@media(max-width:450px){
.shop{padding:11px 12px 18px;font-size:14px}
.balance{padding:9px 10px;font-size:12px;gap:8px}
.balance .reward-art{width:46px;height:46px}
.balance button{padding:0 11px;font-size:14px}
.balance strong{font-size:24px}
.tabs{margin:11px 0}.tabs button{font-size:13px}
.gift{gap:8px;padding:9px 8px;border-radius:15px}
.gift .reward-art{width:51px;height:51px;padding:2px}
.shop .primary,.shop .soft{padding:0 9px;font-size:14px;min-width:54px}
.info b{font-size:15px}
.info p,.shop .caption{font-size:12px}
.shop label{grid-template-columns:80px 1fr}
.shop input{padding:9px 7px}
}
@media(max-width:360px){
.shop{padding:8px 8px 10px}
.gift{gap:5px;padding:7px 6px;margin-top:8px}
.tabs{margin:7px 0}
.shop details{margin-top:7px}
.gift .reward-art{width:42px;height:42px}
.gift .primary,.gift .soft{font-size:13px;padding:0 6px;min-width:45px}
}
@media(max-height:520px) and (orientation:landscape){
.shop{padding:10px 15px 16px}
.balance{padding:6px 12px;gap:9px}
.balance strong{font-size:19px;display:inline;margin-left:7px}
.balance button{min-height:31px}
.balance .reward-art{width:36px;height:36px}
.tabs{margin:9px 0}
.confirm .reward-art{width:52px;height:52px}
.confirm h3,.confirm p,.confirm .row{margin:6px auto}
.confirm{padding:0}
.confirm .reward-art{float:left;margin:0 10px}
}
</style>
