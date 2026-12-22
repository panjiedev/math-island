import test from 'node:test'
import assert from 'node:assert/strict'
import {initial, readSave} from '../src/progress.ts'
import {claim, combinations, newExpedition, restoreExpedition, stones, targetFor, unlock} from '../src/treasure.ts'

test('每轮寻星有 6 个不同的三位数，恰有一种选法，重进不改变题目',()=>{
  for(let n=0;n<1000;n++){
    const nums=stones(n), target=targetFor(n)
    assert.deepEqual(stones(n),nums)
    assert.equal(nums.length,6)
    assert.equal(new Set(nums).size,6)
    assert.ok(nums.every(x=>Number.isInteger(x)&&x>=100&&x<1000))
    let hits=0
    for(let i=0;i<64;i++){
      const group=nums.filter((_,k)=>i&(1<<k))
      if(group.length===3 && group.reduce((s,v)=>s+v,0)===target) hits++
    }
    assert.equal(hits,1)
    assert.equal(combinations(nums,target).length,1)
  }
})

test('核验选石，每把钥匙仅发奖一次，集齐才能开箱，装扮只在首次获得时自动戴上',()=>{
  const s=initial()
  for(let n=0;n<2;n++){
    assert.equal(unlock(s,'mirror'),true)
    assert.equal(unlock(s,'mirror'),false)
    assert.equal(unlock(s,'ship'),true)
    assert.equal(claim(s),false)
    const right=combinations(stones(n),targetFor(n))[0]
    s.adventure.picked=right.slice(0,2)
    assert.equal(unlock(s,'gem'),false)
    s.adventure.picked.push(stones(n).findIndex((_,i)=>!right.includes(i)))
    assert.equal(unlock(s,'gem'),false)
    s.adventure.picked=right
    assert.equal(unlock(s,'gem'),true)
    assert.equal(claim(s),true)
    assert.equal(claim(s),false)
    assert.deepEqual(s.adventure,{...newExpedition(),cycle:n+1})
    assert.equal(s.coins,(n+1)*140)
    assert.equal(s.xp,(n+1)*125)
    assert.equal(s.count,0)
    assert.deepEqual(s.owned,['basic','rainbow'])
    assert.equal(s.accessory,n===0?'rainbow':'basic')
    s.accessory='basic'
  }
})

test('寻宝进度可恢复，重入忽略重复钥匙、已解谜题的残留状态及无效星石',()=>{
  const s=initial()
  s.adventure={cycle:9,keys:['ship'],hunting:true,picked:[0,3],sailed:1,lit:2}
  assert.deepEqual(readSave(JSON.stringify(s)),s)
  assert.deepEqual(restoreExpedition({...s.adventure,picked:[0,0,-1,6,3],keys:['ship','ship','other']}),s.adventure)
  assert.deepEqual(restoreExpedition({...s.adventure,keys:['gem']}),{...s.adventure,keys:['gem'],hunting:false,picked:[]})
  assert.deepEqual(restoreExpedition({cycle:-1}),newExpedition())
  assert.deepEqual(restoreExpedition({cycle:0,lit:3,sailed:2}),newExpedition())
})

test('原版存档保留奖励、星徽和已答步骤，旧题的尝试不能锁住新题正确选项',()=>{
  const s=initial()
  delete s.syllabus
  delete s.adventure
  s.badges=['mill'];s.coins=56
  s.pending.shop={scores:[true],coins:10,seed:8,hint:true,choices:['9.75']}
  const now=readSave(JSON.stringify(s))
  assert.equal(now.syllabus,2)
  assert.deepEqual(now.adventure,newExpedition())
  assert.deepEqual(now.pending.shop,{scores:[true],coins:10,seed:8,hint:false,choices:[]})
  assert.equal(now.coins,56)
  assert.deepEqual(now.badges,['mill'])
  now.pending.shop.choices.push('1.25')
  assert.deepEqual(readSave(JSON.stringify(now)),now)
})
