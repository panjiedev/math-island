import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ids, makeQuestion, sprint, feedback } from '../src/math.ts'

// Reconstruct the expected results from the quantities shown to the child.
const checkers = {
  station: [(a,b) => b - a, (a,b) => a * b, (a,b) => a / b],
  power: [(a,b,c) => a + b * c, (a,b,c) => (a + c) * b, (a,b,c) => a * b * c],
  mill: [(a,b) => a * b, (a,b) => a / b, (a,b) => a * b],
  shop: [(a,b) => a + b, (a,b,c) => a - b * c, Math.min],
  cake: [(a,b) => 1000 * a + b, (a,b) => a / b, (a,b) => 100 * a + b],
  build: [(a,b) => a + b + a + b, (a,b) => 180 - a - b, (a,b) => a * b],
  dock: [(a,b) => Math.ceil(a / b), (a,b) => Math.floor(a / b), (a,b) => a % b],
  star: [(...v) => Math.max(...v) - Math.min(...v), (a,b,c) => (a + b + c) / 3, (a,b) => 10000 * a + b],
}

function checkQuestion(q, expected, money = false) {
  assert.ok(q.skill && q.text && q.hint && q.explanation)
  assert.equal(q.answer, money ? expected.toFixed(2) : String(expected))
  assert.equal(q.choices.length, 4)
  assert.equal(new Set(q.choices.map(Number)).size, 4)
  assert.ok(q.choices.includes(q.answer))
  assert.ok(!JSON.stringify(q).match(/NaN|undefined|Infinity/))
  for (const option of q.choices) {
    assert.match(option, money ? /^\d+\.\d{2}$/ : /^\d+$/)
    const response = feedback(q, option)
    assert.ok(response.length > 0)
    assert.equal(response === q.explanation, option === q.answer)
  }
}

test('each place has three replayable activities with valid, varied answers', () => {
  assert.deepEqual(ids, Object.keys(checkers))
  const skills = new Set()
  for (const place of ids) {
    for (let kind = 0; kind < 3; kind++) {
      const texts = new Set()
      const answerSlots = new Set()
      const answers = new Set()
      for (let seed = 0; seed < 500; seed++) {
        const q = makeQuestion(place, kind, seed)
        assert.equal(q.place, place)
        assert.equal(q.visual.type, place)
        assert.equal(q.kind, kind)
        assert.equal(q.unit.length > 0, true)
        assert.deepEqual(q, makeQuestion(place, kind, seed))
        checkQuestion(q, checkers[place][kind](...q.visual.values), place === 'shop')
        if (place === 'star' && kind === 2) assert.ok(q.choices.every(c => c.length <= 6))
        skills.add(q.skill)
        texts.add(q.text)
        answers.add(q.answer)
        answerSlots.add(q.choices.indexOf(q.answer))
      }
      assert.ok(texts.size >= 10, place + ' ' + kind)
      assert.ok(answers.size >= 4)
      assert.equal(answerSlots.size, 4)
    }
  }
  assert.equal(skills.size, 24)
})

test('packing problems always leave a remainder and report the unused capacity correctly', () => {
  for (let seed = 0; seed < 500; seed++) {
    for (const kind of [0, 1, 2]) {
      const q = makeQuestion('dock', kind, seed)
      const [total, capacity] = q.visual.values
      const full = Math.floor(total / capacity)
      const rest = total % capacity
      assert.ok(rest > 0 && rest < capacity)
      if (kind === 0) assert.ok(feedback(q, String(full)).includes('剩 ' + rest + ' 节'))
      if (kind === 1) assert.ok(feedback(q, String(full + 1)).includes('差 ' + (capacity - rest) + ' 节'))
    }
  }
})

test('sprint uses exact mental arithmetic and four distinct answers', () => {
  const ops = {
    '+': (a,b) => a + b, '−': (a,b) => a - b,
    '×': (a,b) => a * b, '÷': (a,b) => a / b,
  }
  const seen = new Set()
  for (let seed = 0; seed < 1000; seed++) {
    const q = sprint(seed)
    assert.equal(q.visual.type, 'sprint')
    assert.equal(q.kind, 3)
    assert.deepEqual(q, sprint(seed))
    const [a, symbol, b] = q.visual.formula.split(' ')
    const expected = ops[symbol](Number(a), Number(b))
    assert.ok(Number.isInteger(expected) && expected > 0 && expected < 100)
    checkQuestion(q, expected)
    seen.add(symbol)
  }
  assert.equal(seen.size, 4)
})
