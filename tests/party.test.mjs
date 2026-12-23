import assert from 'node:assert/strict'
import test from 'node:test'
import { courses, makeCourse } from '../src/cloudCourse.ts'
import { landJump, newParty, restoreParty, sampleTrack, setTrack, startRound } from '../src/party.ts'
import { award, initial, readSave } from '../src/progress.ts'

const reload = s => readSave(JSON.stringify(s))

function finish(s, id, caught) {
  startRound(s.party, id, 31)
  for (let i = 0; i < 4; i++) assert.equal(landJump(s, id, i, caught), undefined)
  return landJump(s, id, 4, caught)
}

test('旧档补上空派对，保留金币、经验、积分、星徽和未完成的委托', () => {
  const old = initial()
  delete old.party
  award(old, 'shop')
  old.pending.mill = { scores:[true], coins:10, seed:17, choices:[], hint:true }
  const s = reload(old)
  assert.deepEqual(s, { ...old, party:newParty() })
  startRound(s.party, 'breeze', 0)
  assert.deepEqual(initial().party, newParty())
})

test('三条赛道分别存档，继续时沿用原题、星路和本跳提示状态', () => {
  const s = initial()
  s.party.wait = true
  for (const [i, id] of courses.entries()) {
    const seed = [0, 728, 0xffffffff][i]
    const gates = startRound(s.party, id, seed)
    assert.deepEqual(gates, makeCourse(id, seed).map(g => ({ ...g, theme:id })))
    landJump(s, id, 0, i)
    s.party.runs[id].helped = true
  }
  const saved = reload(s)
  for (const id of courses) {
    const gates = startRound(saved.party, id, 42)
    assert.deepEqual(gates, startRound(s.party, id, 99))
    assert.deepEqual(saved.party, s.party)
  }
  landJump(saved, 'berry', 1, 2)
  assert.deepEqual(saved.party.runs.berry, { seed:728, step:2, stars:3, clean:1, helped:false })
  assert.deepEqual(saved.party.runs.breeze, s.party.runs.breeze)
  assert.deepEqual(saved.party.runs.moon, s.party.runs.moon)
})

test('拒绝越跳、重复落地或无效星数，只在第五次落地发奖，提示不影响接星', () => {
  const s = initial()
  startRound(s.party, 'moon', 7)
  const caught = [1, 2, 0, 1, 2]
  for (let i = 0; i < 5; i++) {
    if (i === 1 || i === 4) s.party.runs.moon.helped = true
    const before = structuredClone(s)
    landJump(s, 'berry', i, 2)
    landJump(s, 'moon', i + 1, 2)
    landJump(s, 'moon', i - 1, 2)
    for (const n of [-1, 3, 1.5, '2', NaN]) landJump(s, 'moon', i, n)
    assert.deepEqual(s, before)
    const result = landJump(s, 'moon', i, caught[i])
    if (i < 4) {
      assert.equal(result, undefined)
      assert.deepEqual([s.coins, s.xp, s.party.hat, s.party.best], [0, 0, 'none', {}])
    } else {
      assert.deepEqual(result, { stars:6, clean:3, fresh:true, record:false, coins:30, xp:30 })
    }
  }
  assert.deepEqual(s.party.runs, {})
  assert.deepEqual(s.party.best, { moon:6 })
  const saved = reload(s)
  assert.equal(landJump(s, 'moon', 4, 2), undefined)
  assert.deepEqual(s, saved)
  assert.deepEqual(s, { ...initial(), party:s.party, coins:30, xp:30 })
})

test('零星首通也获得对应头饰，重玩不换装，只有超过旧成绩才破纪录', () => {
  let s = initial()
  for (const id of courses) {
    assert.equal(finish(s, id, 0).fresh, true)
    s = reload(s)
    assert.equal(s.party.hat, id)
    assert.equal(s.party.best[id], 0)
  }
  for (const [stars, record] of [[1, true], [1, false], [0, false], [2, true]]) {
    const result = finish(s, 'breeze', stars)
    assert.deepEqual(result, { stars:stars * 5, clean:5, fresh:false, record, coins:10, xp:10 })
    s = reload(s)
    assert.equal(s.party.hat, 'moon')
    assert.deepEqual(s.party.best, { breeze:stars === 2 ? 10 : 5, berry:0, moon:0 })
  }
  assert.deepEqual([s.coins, s.xp], [130, 130])
})

test('自制赛道按每跳的主题出题，若第一颗星恰在正确云板上就调换云板，保留正确值和星路', () => {
  assert.throws(() => startRound(newParty(), 'custom', 1))
  for (const theme of courses) {
    const gates = makeCourse(theme, 24)
    for (const offset of [0, 1, 2]) {
      const p = newParty()
      const track = gates.map(({answer}) => {
        const lane = (answer + offset) % 3
        return { theme, stars:[lane, (lane + 1) % 3] }
      })
      const original = structuredClone(track)
      setTrack(p, track)
      const run = startRound(p, 'custom', 24)
      assert.deepEqual(p.track, original)
      assert.equal(run.length, 5)
      for (const [i, gate] of run.entries()) {
        const source = gates[i]
        assert.equal(gate.theme, theme)
        assert.equal(gate.prompt, source.prompt)
        assert.equal(gate.pads[gate.answer], source.pads[source.answer])
        assert.deepEqual([...gate.pads].sort(), [...source.pads].sort())
        assert.notEqual(gate.answer, gate.stars[0])
        assert.deepEqual(gate.stars, original[i].stars)
      }
    }
  }
})

test('原样保存作品可继续，改主题或星路只清除该作品的进度和纪录', () => {
  const s = initial()
  finish(s, 'breeze', 1)
  startRound(s.party, 'berry', 42)
  landJump(s, 'berry', 0, 2)
  const official = structuredClone(s.party)
  setTrack(s.party, sampleTrack())
  assert.deepEqual(finish(s, 'custom', 2), { stars:10, clean:5, fresh:false, record:false, coins:10, xp:10 })
  assert.equal(s.party.hat, 'breeze')
  assert.equal(s.party.best.custom, 10)
  const mixed = startRound(s.party, 'custom', 53)
  assert.deepEqual(mixed.map(g => g.theme), sampleTrack().map(row => row.theme))
  landJump(s, 'custom', 0, 1)
  const saved = reload(s)
  setTrack(saved.party, sampleTrack())
  assert.deepEqual(saved, s)
  assert.deepEqual(startRound(saved.party, 'custom', 68), mixed)
  for (const patch of [{theme:'moon'}, {stars:[0, 1]}, {stars:[2, 0]}]) {
    const track = sampleTrack()
    Object.assign(track[4], patch)
    const p = reload(s).party
    setTrack(p, track)
    assert.deepEqual(p, { ...official, track })
  }
})

test('忽略异常纪录和未解锁头饰，错误接力点不会影响其他赛道', () => {
  const valid = { seed:0, step:4, stars:8, clean:4, helped:true }
  for (const patch of [
    {seed:-1}, {seed:2 ** 32}, {step:5}, {step:1.5}, {stars:9}, {stars:-1},
    {clean:5}, {clean:-1}, {helped:1}
  ]) {
    const s = initial()
    s.party = {
      wait:'true', hat:'berry',
      best:{ breeze:10, berry:11, moon:-1, custom:7, unknown:8 },
      runs:{ breeze:valid, berry:{ ...valid, ...patch }, moon:null, custom:valid, unknown:valid }
    }
    assert.deepEqual(reload(s).party, { ...newParty(), best:{breeze:10}, runs:{breeze:valid} })
  }
})

test('作品长度、主题或星路非法时丢弃该作品及其成绩，保留官方赛道和设置', () => {
  const p = newParty()
  p.wait = true
  p.best.moon = 5
  p.hat = 'moon'
  const valid = { seed:57, step:0, stars:0, clean:0, helped:false }
  const rest = sampleTrack().slice(1)
  for (const track of [
    null, rest, [null, ...rest], [{theme:'unknown', stars:[0, 1]}, ...rest],
    ...[[1, 1], [0], [0, 1, 2], [-1, 1], [1, 3], [0.5, 1], null].map(stars => [{theme:'moon', stars}, ...rest])
  ]) {
    const restored = restoreParty({ ...p, track, best:{moon:5, custom:10}, runs:{custom:valid} })
    assert.deepEqual(restored, p)
  }
})
