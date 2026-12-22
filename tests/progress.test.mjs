import test from 'node:test'
import assert from 'node:assert/strict'
import { ids, makeQuestion } from '../src/math.ts'
import { initial, readSave, answer, award, level, variant } from '../src/progress.ts'

// 用真实题目和选项构造已结算的作答。first 始终是首次选择，即使后来改对了。
function attempt(place, kind, seed, { ok = true, hint = false, review = false } = {}) {
  const q = makeQuestion(place, kind, seed)
  return {
    place, kind, seed, skill: q.skill, text: q.text, unit: q.unit, answer: q.answer,
    first: ok ? q.answer : q.choices.find(v => v !== q.answer),
    ok, hint, review, tries: ok ? 1 : 2, ms: 3300, at: 1700000000000 + seed
  }
}

test('首次进入岛屿时新建空档，不同存档不共享集合', () => {
  const fresh = readSave(null)
  assert.equal(level(fresh), 1)
  assert.equal(fresh.count, 0)
  assert.deepEqual(fresh.badges, [])
  const other = initial()
  answer(other, attempt('mill', 1, 9, { ok: false }))
  award(other, 'mill')
  other.owned.push('ribbon')
  assert.deepEqual(fresh, initial())
})

test('存读档保留小数精度、待复习内容、徽章、宠物和设置', () => {
  const s = initial()
  const record = attempt('shop', 0, 42, { ok: false })
  assert.match(record.answer, /^\d+\.\d{2}$/)
  answer(s, record)
  award(s, 'shop')
  Object.assign(s, { petName: '雪球', sound: false, feed: 2, greeted: true, encounter: false })
  const restored = readSave(JSON.stringify(s))
  assert.deepEqual(restored, s)
  assert.deepEqual(restored.records[0], record)
  assert.equal(restored.mistakes[0].first, record.first)
  const next = variant(restored.mistakes[0], 100)
  assert.deepEqual(next.q, makeQuestion(record.place, record.kind, next.seed))
})

test('拒绝破损的存档、未知地点、错误题型及非法奖励数值', () => {
  assert.throws(() => readSave('{'))
  for (const change of [
    { version: 0 }, { records: {} }, { mistakes: [null] },
    { badges: ['unknown'] }, { coins: -1 }, { xp: 1.5 }, { correct: '9' },
    { records: [{ ...attempt('shop', 0, 12), kind: 99 }] }
  ]) {
    assert.throws(() => readSave(JSON.stringify({ ...initial(), ...change })))
  }
})

test('普通首答、看提示后首答与纠错的经验和金币分开结算', () => {
  const s = initial()
  assert.equal(answer(s, attempt('mill', 2, 0)), 10)
  assert.deepEqual([s.coins, s.xp, s.count, s.correct, s.mistakes.length], [10, 15, 1, 1, 0])
  assert.equal(answer(s, attempt('power', 0, 1, { hint: true })), 5)
  assert.deepEqual([s.coins, s.xp, s.count, s.mistakes.length], [15, 23, 2, 1])
  assert.equal(answer(s, attempt('dock', 0, 2, { ok: false })), 5)
  assert.deepEqual([s.coins, s.xp, s.count, s.mistakes.length], [20, 31, 3, 2])
  assert.equal(s.records[0].tries, 2)
  assert.equal(s.records[0].ok, false)
})

test('独立复习只移除对应地点和题型的错题，同类错题始终保留最新一次', () => {
  const s = initial()
  for (const [place, kind, seed] of [['dock', 0, 1], ['dock', 1, 2], ['build', 0, 3], ['dock', 0, 4]]) {
    answer(s, attempt(place, kind, seed, { ok: false }))
  }
  assert.equal(s.mistakes.length, 3)
  assert.deepEqual(s.mistakes.map(m => m.seed), [2, 3, 4])
  const keep = s.mistakes.slice(0, 2)
  answer(s, attempt('dock', 0, 5))
  assert.equal(s.mistakes.length, 3, '普通任务通过不能代替专门复习')
  answer(s, attempt('dock', 0, 6, { review: true }))
  assert.deepEqual(s.mistakes, keep)
  assert.deepEqual([s.count, s.correct], [6, 2])
})

test('复习先错后对或使用提示仍需复练，独立首答正确才移出队列', () => {
  const s = initial()
  answer(s, attempt('star', 1, 9, { ok: false }))
  for (const options of [{ ok: false }, { hint: true }, {}]) {
    const { seed } = variant(s.mistakes[0], s.mistakes[0].seed)
    const current = attempt('star', 1, seed, { review: true, ...options })
    const assisted = !current.ok || current.hint
    assert.equal(answer(s, current), assisted ? 5 : 10)
    assert.equal(s.records[0].review, true)
    assert.equal(s.mistakes.length, assisted ? 1 : 0)
    if (assisted) assert.equal(s.mistakes[0].seed, current.seed)
  }
})

test('所有地点的换数题可复现，原题种子也能换出不同题目和答案', () => {
  for (const place of ids) {
    for (const kind of [0, 1, 2]) {
      for (const seed of [0, 42, 12345, 0xffffffff]) {
        const original = attempt(place, kind, seed, { ok: false })
        const { q, seed: next } = variant(original, seed)
        assert.equal(q.place, place)
        assert.equal(q.kind, kind)
        assert.equal(q.skill, original.skill)
        assert.notEqual(q.text, original.text)
        assert.notEqual(q.answer, original.answer)
        assert.ok(q.choices.includes(q.answer))
        assert.deepEqual(q, makeQuestion(place, kind, next))
      }
    }
  }
})

test('首通徽章唯一，重复完成仍获较少奖励，经验每满 100 升一级', () => {
  const s = initial()
  for (const place of ids.slice(0, 3)) assert.equal(award(s, place), true)
  assert.deepEqual([s.coins, s.xp, s.cleared, level(s)], [75, 90, 3, 1])
  assert.equal(award(s, ids[0]), false)
  assert.deepEqual([s.coins, s.xp, s.cleared, level(s)], [85, 100, 4, 2])
  assert.deepEqual(s.badges, ids.slice(0, 3))
})

test('仅保留最近 500 条详情，累计作答和正确数不随截断减少', () => {
  const s = initial()
  for (let n = 0; n < 502; n++) answer(s, attempt('cake', 2, n, { ok: n % 2 === 0 }))
  const restored = readSave(JSON.stringify(s))
  assert.equal(restored.records.length, 500)
  assert.equal(restored.records[0].seed, 501)
  assert.equal(restored.records.at(-1).seed, 2)
  assert.deepEqual([restored.count, restored.correct], [502, 251])
  assert.equal(restored.mistakes.length, 1)
})
