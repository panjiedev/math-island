import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ids, makeQuestion, sprint } from '../src/math.ts'
import { guidance } from '../src/guidance.ts'

function checkSteps(q) {
  const before = structuredClone(q)
  const steps = guidance(q)
  assert.deepEqual(q, before)
  assert.equal(steps.length, 3)
  assert.equal(new Set(steps).size, 3)
  for (const step of steps) {
    assert.ok(typeof step === 'string' && step.trim())
    assert.notEqual(step, q.explanation)
    assert.doesNotMatch(step, /NaN|undefined|Infinity|\.\d{3,}/)
  }
  if (q.guide) assert.deepEqual(steps, q.guide)
  else {
    assert.match(steps[0], /？/)
    assert.match(steps[2], /\d.*？$/)
  }
  return steps[2]
}

test('all island questions have three distinct steps without changing the question', () => {
  for (const place of ids) for (let kind = 0; kind < 3; kind++) {
    for (let seed = 0; seed < 80; seed++) checkSteps(makeQuestion(place, kind, seed))
  }
})

test('a question can supply its own steps, including a new version of an existing task', () => {
  const guide = ['先观察', '再拆分', '最后合并']
  const q = makeQuestion('power', 1, 30)
  assert.deepEqual(guidance({ ...q, guide }), guide)
})

test('working steps preserve money precision, measurement conversions and place values', () => {
  for (let seed = 0; seed < 200; seed++) {
    const step = (place, kind) => {
      const q = makeQuestion(place, kind, seed)
      return [guidance(q)[2], ...q.visual.values]
    }
    const [carry, apples, pears] = step('shop', 0)
    const fen = n => Math.round(n * 100) % 10
    assert.ok(carry.includes(`${fen(apples)} + ${fen(pears)} = ${fen(apples)+fen(pears)}`))
    const [change, paid, oranges, melon] = step('shop', 1)
    assert.ok(change.includes(`${paid.toFixed(2)} − ${(oranges+melon).toFixed(2)}`))
    const [compare, ...prices] = step('shop', 2)
    const [low, mid] = prices.sort((a,b) => a-b)
    assert.ok(compare.includes(`${low.toFixed(2)} + ${mid.toFixed(2)}`))
    const [flour, kg] = step('cake', 0)
    assert.ok(flour.includes(`${kg.toFixed(2)} 千克 = ${Math.round(kg*1000)} 克`))
    const [ribbon, m, cm, boxes] = step('cake', 2)
    assert.ok(ribbon.includes(`${m.toFixed(2)} 米 = ${Math.round(m*100)} 厘米`))
    assert.ok(ribbon.includes(`${cm*boxes} 厘米`))
    const [stars, myriad, ones] = step('star', 2)
    assert.ok(stars.includes(String(ones).padStart(4,'0')))
    assert.ok(stars.includes(`${myriad * 10000 + ones} 颗`))
  }
})

test('dock hints distinguish an extra box, the quotient and the remainder', () => {
  for (let seed = 0; seed < 100; seed++) for (const kind of [0,1,2]) {
    const q = makeQuestion('dock', kind, seed)
    const [a,b,c,d] = q.visual.values
    const total = kind === 0 ? a : kind === 1 ? a-c : a+c*d
    const [_, method, last] = guidance(q)
    assert.ok(last.includes(`${total} ÷ ${b}`))
    if (kind === 0) {
      assert.match(method, /再准备一箱/)
      assert.ok(last.includes(`${Math.floor(a/b)}（箱）……${a%b}（节）`))
    } else assert.match(last, kind === 1 ? /商是多少/ : /余数是多少/)
  }
})

test('mental maths adjusts in the right direction and scales whole tens correctly', () => {
  const seen = new Set()
  for (let seed = 0; seed < 400; seed++) {
    const q = sprint(seed)
    const [a,b] = q.visual.values
    const op = q.visual.formula.split(' ')[1]
    const last = checkSteps(q)
    if (op === '+' || op === '−') {
      seen.add(op + b)
      const rounded = op === '+' ? a+100 : a-100
      assert.ok(last.includes(`${a} ${op} 100 = ${rounded}`))
      assert.match(last, Number(q.answer) > rounded ? /加上 1/ : /减去 1/)
    } else {
      seen.add(op)
      if (op === '×') assert.ok(last.includes(`${a} × ${b/10} = ${Number(q.answer)/10}`))
      else assert.ok(last.includes(`${a/10} ÷ ${b/10}`))
    }
  }
  assert.equal(seen.size, 6)
})
