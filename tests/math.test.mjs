import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ids, makeQuestion, sprint, feedback, shortcutStart } from '../src/math.ts'
import { guidance } from '../src/guidance.ts'
import { variant } from '../src/progress.ts'

// Reconstruct the expected results from the quantities shown to the child.
const checkers = {
  station: [(a,b,c) => b - a - c, (a,b,c,d) => a*b + c*d, (a,b,c,d) => (a - b*c)/d],
  power: [(a,b,c) => a + b*c, (a,b,c) => a*b + c*b, (a,b,c,d) => a*b*c - d],
  mill: [(a,b) => a * b, (a,b) => a / b, (a,b,c) => a*b-c],
  shop: [(a,b) => a+b, (a,b,c) => a-b-c, (a,b,c) => Math.min(a+b,b+c,c+a)],
  cake: [(a,b) => Math.round(1000*a)+b, (a,b,c) => (a-b)/c, (a,b,c) => Math.round(100*a)-b*c],
  build: [(a,b,c) => a + b + a + b - c, (a,b) => 180-a-(a+b), (a,b) => (a-2*b)*b/2],
  dock: [(a,b) => Math.ceil(a / b), (a,b,c) => Math.floor((a-c)/b), (a,b,c,d) => (a+c*d)%b],
  star: [(...v) => Math.max(...v) - Math.min(...v), (a,b,c) => (a + b + c) / 3, (a,b,c) => 10000*a+b+c],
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
        const [a,b] = q.visual.values
        if (place==='mill') {
          assert.ok(a>=100 && a<1000 && b>=10 && b<100)
        }
        if (place==='shop') assert.doesNotMatch(q.explanation, /[×÷]/)
        if (place==='build' && kind===1) assert.equal(2*a+b+Number(q.answer),180)
        if (place==='star' && kind!==2) assert.ok(q.visual.values.every(n => n < 340 && n >= 0))
        assert.ok(Number(q.answer)>0)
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

test('lighthouse shortcuts agree with the displayed problem, working steps and targeted feedback', () => {
  assert.equal(shortcutStart, 4)
  assert.throws(() => makeQuestion('power', 3, 0), RangeError) // reserved for sprint
  assert.throws(() => makeQuestion('power', 7, 0), RangeError)
  const offsets = new Set()
  for (const kind of [4,5,6]) {
    const formulas = new Set(), answers = new Set(), slots = new Set()
    for (let seed = 0; seed < 500; seed++) {
      const q = makeQuestion('power', kind, seed)
      assert.deepEqual(q, makeQuestion('power', kind, seed))
      assert.equal(q.kind, kind)
      assert.equal(q.visual.type, 'power')
      const { values, formula } = q.visual
      const [a,b,c] = values
      assert.equal(values.length, kind === 6 ? 2 : 3)
      assert.equal(formula, values.join(kind === 4 ? ' + ' : kind === 5 ? ' − ' : ' × '))
      assert.ok(q.text.includes(formula))
      checkQuestion(q, kind === 4 ? a+b+c : kind === 5 ? a-b-c : a*b)
      assert.ok(q.explanation.includes(`= ${q.answer} ${q.unit}`))
      const steps = guidance(q)
      assert.deepEqual(steps, q.guide)
      assert.equal(steps.length, 3)
      assert.equal(new Set(steps).size, 3)
      const [look, method, work] = steps
      assert.equal(look, q.hint)
      assert.match(look, /？/)
      let mistake
      if (kind === 4) {
        assert.equal((a+c)%100, 0)
        assert.match(method, /交换律.*结合律/)
        assert.ok(work.includes(`${a} + ${c} = ${a+c}`) && work.includes(String(b)))
        mistake = a+c
        assert.match(feedback(q, String(mistake)), /中间/)
      } else if (kind === 5) {
        assert.ok(a > b+c && (b+c)%100 === 0)
        assert.match(method, /减去.*和/)
        assert.ok(work.includes(`${b} + ${c} = ${b+c}`) && work.includes(String(a)))
        mistake = a-b+c
        assert.match(feedback(q, String(mistake)), /第二笔.*减/)
      } else {
        const diff = Math.abs(b-100), op = b > 100 ? '+' : '−'
        offsets.add(b-100)
        assert.match(method, /分配律/)
        assert.ok(method.includes(`100 ${op} ${diff}`))
        assert.ok(work.includes(`${a*100} ${op} ${a*diff}`))
        mistake = 2*a*100 - a*b
        assert.match(feedback(q, String(mistake)), b > 100 ? /大.*大/ : /小.*小/)
      }
      assert.ok(q.choices.includes(String(mistake)))
      formulas.add(formula)
      answers.add(q.answer)
      slots.add(q.choices.indexOf(q.answer))
    }
    assert.ok(formulas.size > 100 && answers.size > 100)
    assert.equal(slots.size, 4)
  }
  assert.deepEqual(offsets, new Set([-3,-2,-1,1,2,3]))
})

test('lighthouse reviews replace the numbers and answer while keeping the shortcut', () => {
  for (const kind of [4,5,6]) for (let seed = 0; seed < 50; seed++) {
    const original = makeQuestion('power', kind, seed)
    const { q, seed: next } = variant(original, seed)
    assert.notEqual(q.text, original.text)
    assert.notEqual(q.answer, original.answer)
    assert.equal(q.skill, original.skill)
    assert.deepEqual(q, makeQuestion('power', kind, next))
  }
})

test('packing problems always leave a remainder and report the unused capacity correctly', () => {
  for (let seed = 0; seed < 500; seed++) {
    for (const kind of [0, 1, 2]) {
      const q = makeQuestion('dock', kind, seed)
      const [initial, capacity, count, each] = q.visual.values
      const total = kind===0 ? initial : kind===1 ? initial-count : initial+count*each
      assert.ok(capacity >= 10 && capacity <= 99)
      assert.ok(q.choices.every(n=> Number(n)<=10))
      const full = Math.floor(total / capacity)
      const rest = total % capacity
      assert.ok(rest > 0 && rest < capacity)
      if (kind === 0) assert.ok(feedback(q, String(full)).includes('剩 ' + rest + ' 节'))
      if (kind === 1) assert.ok(feedback(q, String(full + 1)).includes('差 ' + (capacity - rest) + ' 节'))
      if (kind === 2) assert.ok(feedback(q, '0').includes('装 ' + total + ' 节'))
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
    assert.ok(Number.isInteger(expected) && expected > 0 && expected < 4000)
    assert.ok(Number(a)>=10 && Number(b)>=10)
    checkQuestion(q, expected)
    seen.add(symbol)
  }
  assert.equal(seen.size, 4)
})
