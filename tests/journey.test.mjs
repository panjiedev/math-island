import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,readSave,level,answer,award} from '../src/progress.ts'
import {eventIds} from '../src/encounters.ts'
import {
  missions,statusOf,collectReward,finishRescue,drawEvent,finishEvent,newJourney,restoreJourney
} from '../src/journey.ts'

test('升级兼容原版、寻宝版，已得的星徽与宝藏计入进度，未到等级不能提前领奖',()=>{
  const legacy=initial()
  delete legacy.journey
  legacy.xp=399
  legacy.coins=121
  legacy.badges=['dock','shop']
  legacy.adventure.cycle=1
  const s=readSave(JSON.stringify(legacy))
  assert.deepEqual(s.journey,newJourney())
  assert.equal(statusOf(s,missions[0]),'ready')
  assert.equal(collectReward(s,5),false)
  assert.equal(collectReward(s,1),true)
  assert.equal(level(s),5)
  assert.equal(collectReward(s,5),true)
  const saved=readSave(JSON.stringify(s))
  assert.equal(collectReward(saved,5),false)
  assert.equal(saved.coins,221)
  assert.deepEqual(saved.badges,legacy.badges)
  assert.equal(saved.adventure.cycle,1)
})

test('首站三题全看提示，完成委托并领取成长奖励仍可解锁第一关热气球',()=>{
  const s=initial()
  for(let kind=0;kind<3;kind++)answer(s,{place:'mill',kind,hint:true,ok:true})
  assert.equal(collectReward(s,1),false)
  award(s,'mill')
  assert.equal(level(s),1)
  assert.ok(collectReward(s,1))
  assert.equal(level(s),2)
  assert.equal(statusOf(s,missions[1]),'open')
  assert.equal(statusOf(s,missions[2]),'locked')
})

test('三关救援等级独立校验，每次首次通过可获得装扮，重玩不重复发奖',()=>{
  const s=initial()
  for(const tier of [1,2,3]){
    const mission=missions.find(m=>m.tier===tier)
    s.xp=(mission.level-1)*100-1
    assert.equal(finishRescue(s,tier),false)
    s.xp++
    assert.equal(collectReward(s,mission.level),false)
    assert.equal(finishRescue(s,tier),true)
    assert.equal(s.accessory,mission.skin)
    assert.equal(statusOf(s,mission),'done')
    const saved=readSave(JSON.stringify(s))
    assert.equal(finishRescue(s,tier),false)
    assert.deepEqual(s,saved)
  }
  assert.deepEqual(s.owned,['basic','wings','comet','crown'])
  assert.equal(s.coins,180)
  assert.equal(s.count,0)
})

test('每轮随机事件不重复，相邻轮次首尾不同。暂停后事件和种子不变，奖励只能领取一次',()=>{
  let s=initial(),last=null
  for(let cycles=0;cycles<50;cycles++){
    const batch=new Set()
    for(let i=0;i<3;i++){
      assert.ok(drawEvent(s.journey))
      const active={...s.journey.active}
      assert.notEqual(active.id,last)
      last=active.id
      batch.add(last)
      s=readSave(JSON.stringify(s))
      assert.equal(drawEvent(s.journey),false)
      assert.deepEqual(active,s.journey.active)
      assert.ok(finishEvent(s))
      assert.equal(finishEvent(s),false)
    }
    assert.deepEqual(batch,new Set(eventIds))
  }
  assert.equal(s.journey.helped,150)
  assert.equal(s.xp,150*30)
  assert.equal(s.coins,150*25)
  assert.equal(s.count,0)
  assert.equal(statusOf(s,missions[2]),'ready')
  assert.ok(collectReward(s,3))
  s.journey.enabled=false
  assert.equal(drawEvent(s.journey),false)
  assert.equal(finishEvent(s),false)
})

test('清理异常事件存档，终点任务需要全部八个地点',()=>{
  const j=restoreJourney({active:{id:'lost',seed:1},bag:['whale','whale','lost'],last:'lost',
    seen:['cloud','cloud'],claimed:[1,1,9],helped:-1})
  assert.deepEqual(j,{...newJourney(),bag:['whale'],seen:['cloud'],claimed:[1],helped:1})
  const s=initial()
  s.xp=700;s.badges=['station','power','mill','shop','cake','build','dock','dock']
  assert.equal(collectReward(s,7),false)
  s.badges.push('star')
  assert.ok(collectReward(s,7))
  assert.equal(s.coins,200)
  assert.equal(collectReward(s,7),false)
})
