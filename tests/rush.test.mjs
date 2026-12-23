import test from 'node:test'
import assert from 'node:assert/strict'
import {ids, makeQuestion} from '../src/math.ts'
import {initial} from '../src/progress.ts'
import {makeRush, practiceList, remaining, startClock, updateClock} from '../src/rush.ts'

function mistake(place, kind, seed=42) {
  const {skill,text,unit,answer,choices} = makeQuestion(place,kind,seed)
  return {place,kind,seed,skill,text,unit,answer,first:choices.find(v=>v!==answer)}
}

test('每种错题单独出现时也能换数冲三关，重玩避开上一组题目', () => {
  assert.deepEqual(makeRush([],17),[])
  for (const place of ids) {
    for (const kind of place==='power'?[0,1,2,4,5,6]:[0,1,2]) {
      for (let seed=0;seed<25;seed++) {
        const m = mistake(place,kind,seed)
        const waves = makeRush([m],seed)
        assert.equal(waves.length,3)
        assert.equal(new Set(waves.map(w=>w.q.answer)).size,3)
        for (const w of waves) {
          assert.equal(w.source,m)
          assert.notEqual(w.q.answer,m.answer)
          assert.deepEqual(w.q,makeQuestion(place,kind,w.seed))
        }
        const replay = makeRush([m],seed,waves)
        assert.equal(new Set([m.text,...waves.map(w=>w.q.text),...replay.map(w=>w.q.text)]).size,7)
      }
    }
  }
})

test('优先覆盖不同题型，同一组种子可复现，不改动错题本或存档', () => {
  const s = initial()
  s.mistakes = ids.map(place=>mistake(place,1))
  const before = structuredClone(s)
  for (let seed=0;seed<100;seed++) {
    const waves = makeRush(s.mistakes,seed)
    assert.deepEqual(waves,makeRush(s.mistakes,seed))
    assert.equal(new Set(waves.map(w=>w.source)).size,3)
    const pair = makeRush(s.mistakes.slice(0,2),seed)
    assert.equal(new Set(pair.map(w=>w.source)).size,2)
    assert.equal(pair[0].source,pair[2].source)
  }
  assert.deepEqual(s,before)
})

const q = makeQuestion('shop',2,55)
const correct = {choice:q.answer}
const wrong = {choice:q.choices.find(x=>x!==q.answer)}

test('暂停和切后台冻结剩余时间，继续后按真实间隔计时，结束时只结算一次', () => {
  const clock = startClock(120,750)
  updateClock(clock,q,'pause',1750)
  assert.equal(remaining(clock,180000),119000)
  assert.equal(updateClock(clock,q,correct,190000),undefined)
  updateClock(clock,q,'hint',200000)
  assert.equal(clock.level,0)
  updateClock(clock,q,'resume',230000)
  updateClock(clock,q,'resume',260000)
  assert.equal(remaining(clock,280000),69000)
  updateClock(clock,q,'pause',300000)
  updateClock(clock,q,'resume',310000)
  assert.equal(updateClock(clock,q,correct,358999),'clean')
  assert.equal(updateClock(clock,q,correct,359000),undefined)
  assert.equal(updateClock(clock,q,'tick',370000),undefined)
  assert.equal(remaining(clock,450000),1)
})

test('截止瞬间与延迟的计时回调都只记超时，不登记任何选择', () => {
  for (const event of [correct,wrong,'pause','hint','tick']) {
    for (const elapsed of [60000,68000]) {
      const clock = startClock(60,500)
      assert.equal(updateClock(clock,q,'tick',60499),undefined)
      assert.equal(updateClock(clock,q,event,500+elapsed),'timeout')
      assert.equal(clock.choice,null)
      assert.equal(clock.level,0)
      assert.equal(remaining(clock,100000),0)
      assert.equal(updateClock(clock,q,correct,120000),undefined)
    }
  }
})

test('看提示后答对算捞星但不算独立，答错后不重复结算', () => {
  for (const [action,result] of [[correct,'hinted'],[wrong,'miss']]) {
    const clock = startClock(60,0)
    for (let i=1; i<6; i++) {
      updateClock(clock,q,'hint',i*1000)
      assert.equal(clock.level,Math.min(3,i))
    }
    assert.equal(updateClock(clock,q,action,5100),result)
    assert.equal(clock.choice,action.choice)
    assert.equal(updateClock(clock,q,correct,6000),undefined)
    assert.equal(clock.outcome,result)
  }
})

test('结算时合并相同错题的入口，推荐顺序为失误、提示、独立', () => {
  const waves = makeRush([mistake('power',4),mistake('shop',1),mistake('dock',0)],123)
  const rows = practiceList(waves,['clean','hinted','timeout'])
  assert.deepEqual(rows.map(r=>r.source),[waves[2].source,waves[1].source,waves[0].source])
  const repeated = makeRush([mistake('power',4)],456)
  const [first,...extra] = practiceList(repeated,['miss','clean','hinted'])
  assert.deepEqual(extra,[])
  assert.deepEqual(first,{source:repeated[0].source,skill:repeated[0].q.skill,total:3,correct:2,clean:1})
})
