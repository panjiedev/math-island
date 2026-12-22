import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,readSave,award} from '../src/progress.ts'
import {bosses} from '../src/boss.ts'
import {islands,shores,arrive,nextSeed,solveSite,strike,restartIsland,complete} from '../src/ocean.ts'

test('旧档仅补记一次通关积分，金币与积分独立',()=>{
  const legacy=initial()
  delete legacy.ocean
  delete legacy.wallet
  legacy.badges=['dock','shop'];legacy.cleared=5;legacy.adventure.cycle=2
  legacy.coins=370;legacy.xp=700
  const now=readSave(JSON.stringify(legacy))
  assert.equal(now.coins,370)
  assert.equal(now.wallet.balance,49)
  assert.equal(now.wallet.entries.length,1)
  const current=readSave(JSON.stringify(now))
  assert.deepEqual(current,now)
  award(current,'shop')
  assert.equal(current.wallet.balance,52)
  award(current,'mill')
  assert.equal(current.wallet.balance,62)
})
for(const id of islands){
  test(shores[id].name+'校验等级、任务、续战与首通奖励，重玩须重新探索',()=>{
    let s=initial()
    s.xp=(shores[id].level-1)*100-1
    assert.ok(!arrive(s,id))
    assert.ok(!solveSite(s,id,0))
    s.xp++
    assert.ok(arrive(s,id))
    assert.equal(strike(s,id),null)
    assert.ok(solveSite(s,id,1))
    assert.equal(solveSite(s,id,1),false)
    assert.equal(strike(s,id),null)
    assert.equal(s.ocean.areas[id].hits,0)
    assert.ok(solveSite(s,id,0))
    assert.equal(restartIsland(s,id),false)
    const seed=nextSeed(s.ocean,id)
    for(let i=0;i<bosses[id].hp-1;i++){
      assert.equal(strike(s,id),null)
      s=readSave(JSON.stringify(s))
      assert.equal(s.ocean.here,id)
      assert.equal(s.ocean.areas[id].hits,i+1)
      assert.equal(s.wallet.balance,0)
      assert.equal(nextSeed(s.ocean,id),seed)
    }
    assert.equal(strike(s,id).points,shores[id].points)
    assert.equal(strike(s,id),null)
    assert.ok(complete(s.ocean,id))
    assert.equal(s.coins,130)
    assert.equal(s.wallet.balance,shores[id].points)
    assert.ok(restartIsland(s,id))
    assert.notEqual(nextSeed(s.ocean,id),seed)
    assert.equal(strike(s,id),null)
    assert.equal(s.ocean.areas[id].hits,0)
    for(const step of [0,1])solveSite(s,id,step)
    for(let i=0;i<bosses[id].hp;i++)strike(s,id)
    assert.equal(s.ocean.areas[id].clears,2)
    assert.equal(s.wallet.balance,shores[id].points+10)
    assert.equal(s.count,0)
  })
}
