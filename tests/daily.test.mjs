import test from 'node:test'
import assert from 'node:assert/strict'
import { localDay, newDaily, restoreDaily, refreshDay, recordDaily, completed, unclaimed, claimDaily } from '../src/daily.ts'
import { initial, readSave, answer } from '../src/progress.ts'
import { ids, makeQuestion } from '../src/math.ts'

const reload = s => readSave(JSON.stringify(s))
const available = s => unclaimed(s.daily).map(t => t.required)

test('每种活动只推进对应任务，独立首答才累计独立题数', () => {
  for (const [activity, island, focus, sky] of [
    ['quest',    1, 0, 0],
    ['shortcut', 1, 1, 0],
    ['review',   1, 1, 0],
    ['rush',     0, 1, 0],
    ['sky',      0, 0, 1],
  ]) {
    const s = initial()
    recordDaily(s, activity, false)
    assert.deepEqual(s.daily.counts, { island, focus, sky, solo:0 }, activity)
    recordDaily(s, activity, true)
    assert.deepEqual(s.daily.counts, { island:2*island, focus:2*focus, sky:2*sky, solo:1 }, activity)
    assert.deepEqual([s.coins, s.xp, s.count], [0, 0, 0])
  }
})

test('一题同时达成两项时保留每档奖励，跳档领取、刷新、反复点击均不会重复发奖', () => {
  let s = initial()
  s.coins = 8
  s.xp = 42
  const wallet = structuredClone(s.wallet)
  recordDaily(s, 'quest', true)
  recordDaily(s, 'shortcut', true)
  assert.deepEqual(available(s), [])
  assert.equal(claimDaily(s, 1), false)
  recordDaily(s, 'review', true)
  assert.equal(completed(s.daily), 2)
  assert.deepEqual(available(s), [1,2])
  assert.equal(claimDaily(s, 3), false)
  assert.equal(claimDaily(s, 2), true)
  assert.deepEqual([s.coins,s.xp], [38,62])
  const saved = reload(s)
  assert.deepEqual(saved.daily, s.daily)
  s = saved
  assert.equal(claimDaily(s, 2), false)
  assert.deepEqual(available(s), [1])
  recordDaily(s, 'sky', true)
  recordDaily(s, 'sky', true)
  assert.equal(completed(s.daily), 3) // 独立首答已满 5 题，云朵派对只有 2 跳
  assert.deepEqual(available(s), [1,3])
  assert.equal(claimDaily(s, 3), true)
  assert.deepEqual([s.coins,s.xp], [88,92])
  for (let i=0; i<10; i++) {
    recordDaily(s, 'sky', true)
    recordDaily(s, 'shortcut', true)
  }
  assert.deepEqual(s.daily.counts, { island:3, focus:2, sky:3, solo:5 })
  assert.equal(completed(s.daily), 4)
  assert.deepEqual(available(s), [1])
  assert.equal(claimDaily(s, 1), true)
  for (const tier of [0,1,2,3,4,'1']) assert.equal(claimDaily(s, tier), false)
  assert.deepEqual(available(s), [])
  assert.deepEqual([s.coins,s.xp], [103,102])
  assert.deepEqual(s.wallet, wallet)
})

test('按本地日历换日，跨午夜领奖或作答都会先重置任务，已到账奖励保留', () => {
  const before = localDay(new Date(2026,11,31,23,59,59))
  const after = localDay(new Date(2027,0,1,0,0,0))
  assert.equal(before, '2026-12-31')
  assert.equal(after, '2027-01-01')
  const s = initial()
  for (let i=0; i<3; i++) recordDaily(s, 'review', true, before)
  assert.equal(claimDaily(s, 1, before), true)
  refreshDay(s, before)
  assert.deepEqual(available(s), [2])
  assert.equal(claimDaily(s, 2, after), false)
  assert.deepEqual(s.daily, newDaily(after))
  assert.deepEqual([s.coins,s.xp], [15,10])
  for (let i=0; i<3; i++) recordDaily(s, 'sky', false, after)
  assert.equal(claimDaily(s, 1, after), true)
  assert.deepEqual([s.coins,s.xp], [30,20])
  recordDaily(s, 'quest', true, '2027-01-02')
  assert.deepEqual(s.daily, { day:'2027-01-02', counts:{ island:1, focus:0, sky:0, solo:1 }, claimed:[] })
})

test('同日存档修正异常进度，旧日期或未启用每日任务的存档从零开始', () => {
  const day = localDay()
  const restored = restoreDaily({
    day, counts:{ island:999, focus:-1, sky:1.5, solo:'5' }, claimed:[1,1,0,8,'2']
  }, day)
  assert.deepEqual(restored, { day, counts:{ island:3, focus:0, sky:0, solo:0 }, claimed:[1] })
  assert.deepEqual(restoreDaily({ day }, day), newDaily(day))
  const s = initial()
  s.coins = 62
  s.badges = ['power']
  s.daily = { ...restored, day:'2000-01-01' }
  assert.deepEqual(reload(s).daily, newDaily(day))
  delete s.daily
  const old = reload(s)
  assert.deepEqual(old.daily, newDaily(day))
  assert.equal(old.coins, 62)
  assert.deepEqual(old.badges, ['power'])
})

test('原灯塔和简便运算塔的断点、已选项、分步提示分别存取，兼容旧版提示', () => {
  const s = initial()
  s.pending.power = { scores:[true], coins:10, seed:72, choices:[], hint:true, hintLevel:1 }
  s.pending.shortcut = { scores:[true,false], coins:15, seed:91, choices:['123'], hint:true, hintLevel:2 }
  assert.deepEqual(reload(s).pending, s.pending)
  s.pending.shortcut.hintLevel = 3
  delete s.pending.power.hintLevel
  const { pending } = reload(s)
  assert.deepEqual(pending.shortcut, s.pending.shortcut)
  assert.equal(pending.power.hint, true)
  assert.equal(pending.power.seed, 72)
})

test('灯塔原题和简便运算题可同时进入记录及错题本，非法题号不放行', () => {
  const s = initial()
  for (const kind of [0,1,2,4,5,6]) {
    const seed = 123 + kind
    const { place, skill, text, unit, answer:correct, choices } = makeQuestion('power', kind, seed)
    answer(s, {
      place, kind, seed, skill, text, unit, answer:correct,
      first:choices.find(n=>n!==correct), ok:false, hint:false, review:false, tries:2, ms:1000, at:seed
    })
  }
  const saved = reload(s)
  assert.deepEqual(saved.mistakes.map(m=>m.kind), [0,1,2,4,5,6])
  assert.deepEqual(saved.records, s.records)
  assert.deepEqual(saved.mistakes, s.mistakes)
  for (const field of ['records','mistakes']) for (const place of ids) {
    const invalid = [-1,2.5,3,7,'4',null]
    if (place !== 'power') invalid.push(4,5,6)
    for (const kind of invalid) {
      const row = { ...s[field][0], place, kind }
      assert.throws(() => reload({ ...s, [field]:[row] }), /invalid save/, `${field} ${place} ${kind}`)
    }
  }
})
