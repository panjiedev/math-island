import test from 'node:test'
import assert from 'node:assert/strict'
import {ids} from '../src/math.ts'
import {initial, readSave} from '../src/progress.ts'
import {accessFamily, earnPoints, requestGift} from '../src/rewards.ts'
import {
  attackPower, beginStorm, chapter, cloudMax, damage, finished, forecast, freshStorm,
  lifetimePoints, nextTurn, playerMax, playTurn, pointGoal, prize, restoreStorm,
  stormQuestion, unlocked
} from '../src/storm.ts'

const reload = s => readSave(JSON.stringify(s))
const wrong = q => q.choices.find(answer => answer!==q.answer)
function start(charm='lamp',seed=91) {
  const s = initial()
  s.badges = [...ids]
  s.storm.charm = charm
  assert.ok(beginStorm(s,seed))
  return s
}

test('故事按星徽数或累计积分推进，收齐八枚不同星徽即可开战',() => {
  const s = initial()
  s.storm.charm = 'lamp'
  assert.equal(pointGoal,80)
  for (const [num,expected] of [[0,0],[1,0],[2,1],[4,1],[5,2],[7,2],[8,3]]) {
    s.badges = ids.slice(0,num)
    assert.equal(chapter(s),expected)
    assert.equal(unlocked(s),num===8)
    const other = initial()
    other.wallet.balance = num*10
    assert.equal(chapter(other),expected)
  }
  s.badges = [...ids.slice(0,7),ids[0]]
  s.wallet.balance=pointGoal-1
  assert.equal(unlocked(s),false)
  assert.equal(beginStorm(s,313),false)
  assert.equal(s.storm.turn,null)
  s.wallet.balance=0
  s.badges=[...ids]
  assert.ok(beginStorm(s,313))
})

test('累计积分不受兑换或退款影响，用掉积分后仍可进场，退款不会重复计分',async () => {
  const s = initial()
  s.storm.charm='shell'
  const w = s.wallet
  const family = await accessFamily(w,'482601',true)
  earnPoints(w,pointGoal-1,'委托')
  assert.ok(requestGift(w,1))
  assert.equal(w.balance,49)
  assert.equal(lifetimePoints(w),79)
  assert.ok(family.resolve(w.orders[0].id,'refunded'))
  assert.equal(lifetimePoints(w),79)
  assert.equal(unlocked(s),false)
  earnPoints(w,1,'委托')
  assert.ok(requestGift(w,1))
  assert.equal(unlocked(s),true)
  assert.ok(family.resolve(w.orders[0].id,'delivered'))
  assert.ok(requestGift(w,1))
  assert.equal(w.balance,20)
  assert.equal(lifetimePoints(w),80)
  assert.ok(beginStorm(s,121))
  for (let i=0;i<110;i++) earnPoints(w,1,'委托')
  assert.equal(lifetimePoints(w),190)
})

test('护符选择影响开局体力和攻击，守护不叠加首击，重复开战不重置进度',() => {
  for (const charm of ['shell','lamp']) {
    const s = start(charm,0xffffffff)
    const t = s.storm.turn
    assert.equal(t.health,charm==='lamp'?5:4)
    assert.equal(t.health,playerMax(charm))
    assert.equal(t.cloud,cloudMax)
    assert.equal(attackPower(t,charm),charm==='lamp'?2:3)
    t.move='guard'
    assert.equal(attackPower(t,charm),1)
    assert.ok(playTurn(s,stormQuestion(t).answer))
    assert.equal(t.cloud,cloudMax-1)
    assert.ok(nextTurn(t))
    const before = structuredClone(t)
    assert.equal(attackPower(t,charm),2)
    assert.equal(beginStorm(s,111),false)
    assert.deepEqual(s.storm.turn,before)
    assert.deepEqual(stormQuestion(t),stormQuestion({...t,seed:0,round:0}))
  }
  const s = initial()
  s.badges=[...ids]
  assert.equal(beginStorm(s,0),false)
  s.storm.charm='shell'
  for (const seed of [-1,0.1,2**32,NaN]) assert.equal(beginStorm(s,seed),false)
})

test('回合会保存题目、提示、招式和选择，刷新不重复结算，答对防御才挡雷',() => {
  const s = start('shell')
  const first = s.storm.turn
  assert.equal(nextTurn(first),false)
  assert.equal(playTurn(s,'无效选项'),undefined)
  assert.equal(first.choice,null)
  assert.equal(forecast(first).damage,0)
  const question = stormQuestion(first)
  const hit = playTurn(s,question.answer)
  assert.deepEqual(hit,{correct:true,dealt:3,blocked:false,taken:0})
  assert.ok(nextTurn(first))
  first.hints=2
  first.move='guard'
  const q = stormQuestion(first)
  assert.notEqual(q.text,question.text)
  s.storm = reload(s).storm
  const t = s.storm.turn
  assert.deepEqual(t,first)
  assert.deepEqual(stormQuestion(t),q)
  assert.equal(forecast(t).damage,2)
  assert.deepEqual(damage(t,'shell',wrong(q)),{correct:false,dealt:0,blocked:false,taken:2})
  assert.deepEqual(playTurn(s,q.answer),{correct:true,dealt:1,blocked:true,taken:0})
  assert.deepEqual([t.health,t.cloud],[4,4])
  s.storm = reload(s).storm
  assert.equal(playTurn(s,q.answer),undefined)
  assert.deepEqual(s.storm.turn,t)
  assert.ok(nextTurn(s.storm.turn))
  const next = s.storm.turn
  assert.deepEqual([next.round,next.hints,next.move,next.choice],[2,0,'attack',null])
  assert.equal(forecast(next).damage,1)
  const result = playTurn(s,stormQuestion(next).answer)
  assert.deepEqual(result,{correct:true,dealt:2,blocked:false,taken:1})
  assert.deepEqual([next.health,next.cloud],[3,2])
  const shown = reload(s).storm.turn
  assert.deepEqual(damage(shown,s.storm.charm,shown.choice),result)
})

test('击破最后一层云免受反击，重载与再战不会重复发放首胜奖励',() => {
  let s = start()
  const wallet = structuredClone(s.wallet)
  for (let win=1;win<=2;win++) {
    const t = s.storm.turn
    for (let i=0;i<4;i++) {
      if (i===1) t.move='guard'
      playTurn(s,stormQuestion(t).answer)
      assert.ok(nextTurn(t))
    }
    assert.deepEqual([t.cloud,t.health,forecast(t).damage],[1,4,2])
    assert.equal(playTurn(s,stormQuestion(t).answer).taken,0)
    s = reload(s)
    assert.deepEqual(s.storm.turn,t)
    assert.ok(finished(t))
    assert.equal(t.cloud,0)
    assert.equal(nextTurn(s.storm.turn),false)
    assert.equal(playTurn(s,t.choice),undefined)
    assert.equal(s.storm.wins,win)
    assert.deepEqual([s.coins,s.xp],[prize.coins,prize.xp])
    assert.deepEqual(s.wallet,wallet)
    if (win===1) {
      s.storm.turn=null
      assert.ok(beginStorm(s,307))
    }
  }
})

test('答错受击，体力耗尽后安全返航，不扣除累积奖励',() => {
  const s = start('shell')
  s.coins=31
  s.xp=86
  const t = s.storm.turn
  for (const health of [4,2,1,1,0]) {
    t.move='guard'
    const hit = playTurn(s,wrong(stormQuestion(t)))
    assert.equal(hit.blocked,false)
    assert.deepEqual([t.health,t.cloud],[health,cloudMax])
    assert.equal(nextTurn(t),health>0)
  }
  s.storm = reload(s).storm
  assert.ok(finished(s.storm.turn))
  assert.equal(playTurn(s,stormQuestion(t).answer),undefined)
  assert.deepEqual([s.storm.wins,s.coins,s.xp],[0,31,86])
  s.storm.turn=null
  assert.ok(beginStorm(s,24))
  assert.equal(s.storm.turn.health,4)
})

test('旧档和损坏的回合安全恢复，丢弃无效的题目选择和越界状态',() => {
  const previous = initial()
  delete previous.storm
  assert.deepEqual(reload(previous).storm,freshStorm())
  assert.deepEqual(restoreStorm({wins:-1,charm:'unknown'}),freshStorm())
  const storm = start().storm
  storm.wins=2
  for (const patch of [
    {health:-1},{health:0},{health:6},{cloud:0},{cloud:cloudMax+1},
    {seed:-1},{seed:2**32},{round:1.2},{hints:4},{choice:'乱码'},{move:'free'}
  ]) {
    const restored = restoreStorm({...storm,turn:{...storm.turn,...patch}})
    assert.deepEqual(restored,{wins:2,charm:'lamp',turn:null})
  }
})
