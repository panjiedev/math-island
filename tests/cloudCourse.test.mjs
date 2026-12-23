import assert from 'node:assert/strict'
import test from 'node:test'
import { courses, courseNames, makeCourse } from '../src/cloudCourse.ts'

// 只使用孩子看到的算式和云板，独立验算每一跳。
function solve({ prompt, pads }) {
  if (prompt === '哪个数最大？') return Math.max(...pads)
  if (prompt === '哪个数最小？') return Math.min(...pads)
  if (prompt.includes('.')) {
    const [a, b, c = 0] = prompt.match(/\d+(?:\.\d+)?/g).map(n => Math.round(Number(n) * 100))
    if (prompt.includes('□')) return (b - a) / 100
    return (prompt.includes('+') ? a + b : a - b - c) / 100
  }
  const [a, b, c, d] = prompt.match(/\d+/g).map(Number)
  if (d) return prompt.includes('÷') ? a / b + c * d : a * b * c - d
  if (prompt.includes('+')) return prompt.startsWith('(') ? (a + b) * c : a + b * c
  if (prompt.includes('−')) return (a - b) / c
  if (prompt.includes('÷')) return a / b
  return a * b
}

for (const id of courses) {
  test(courseNames[id] + '可复现，每跳有三步提示、唯一正确答案和两次换道', () => {
    const variations = new Set()
    for (let seed = 0; seed < 500; seed++) {
      const gates = makeCourse(id, seed)
      assert.deepEqual(makeCourse(id, seed), gates)
      assert.equal(gates.length, 5)
      assert.equal(new Set(gates.map(g => g.prompt)).size, 5)
      assert.equal(new Set(gates.map(g => g.answer)).size, 3)
      variations.add(gates.map(g => g.prompt).join('|'))
      for (const gate of gates) {
        const { prompt, pads, answer, hint, method, practice, stars } = gate
        assert.ok(prompt.length <= 21)
        assert.equal(new Set([hint, method, practice]).size, 3)
        for (const text of [hint, method, practice]) assert.ok(text.trim() && text.length <= 48)
        assert.equal(pads.length, 3)
        assert.equal(new Set(pads.map(Number)).size, 3)
        for (const pad of pads) {
          assert.ok(pad.length <= 5)
          assert.match(pad, id === 'berry' ? /^\d+\.\d{2,3}$/ : /^\d+$/)
        }
        if (!prompt.includes('哪个数')) {
          assert.equal(new Set(pads.map(p => p.length)).size, 1, '不能按位数猜答案')
        }
        assert.equal(Number(pads[answer]), solve(gate), prompt)
        assert.equal(stars.length, 2)
        for (const lane of [answer, ...stars]) assert.ok([0, 1, 2].includes(lane))
        assert.notEqual(answer, stars[0])
        assert.notEqual(stars[0], stars[1])
      }
    }
    assert.ok(variations.size > 400)
  })
}

test('海风草原每跳都用三位数乘或除以两位数，第 3 跳可以凑整十数巧算', () => {
  for (let seed = 0; seed < 300; seed++) {
    const gates = makeCourse('breeze', seed)
    for (const [i, gate] of gates.entries()) {
      assert.match(gate.prompt, i % 2 ? /^\d{3} ÷ \d\d$/ : /^\d{3} × \d\d$/)
      const [x, y] = gate.prompt.match(/\d+/g).map(Number)
      if (i % 2) {
        assert.equal(x % y, 0)
        assert.ok(x / y > 10)
      } else if (i === 2) {
        assert.ok([1, 9].includes(y % 10))
        assert.ok(gate.practice.includes(String(x * Math.round(y / 10) * 10)))
        assert.ok(gate.practice.includes(y % 10 === 1 ? '加上' : '减去'))
      } else {
        assert.ok(gate.practice.includes(String(x * (y % 10))))
        assert.ok(gate.practice.includes(String(x * (y - y % 10))))
      }
    }
  }
})

test('莓果糖谷比较到千分位，练连续进退位、补数和连减凑整，不做小数乘除', () => {
  for (let seed = 0; seed < 300; seed++) {
    const [compare, sum, diff, gap, chain] = makeCourse('berry', seed)
    const cents = gate => gate.prompt.match(/\d+\.\d\d/g).map(n => Math.round(Number(n) * 100))
    assert.deepEqual(compare.pads.map(p => p.length).sort(), [4, 5, 5])
    assert.equal(new Set(compare.pads.map(s => s.slice(0, 3))).size, 1)
    const [a, b] = cents(sum), [c, d] = cents(diff)
    assert.ok(a % 10 + b % 10 >= 10 && a % 100 + b % 100 >= 100)
    assert.ok(c % 10 < d % 10 && c % 100 < d % 100)
    assert.match(gap.prompt, /^\d\d\.\d\d \+ □ = \d0$/)
    const [, first, second] = cents(chain)
    assert.equal((first + second) % 1000, 0)
    for (const gate of [sum, diff, gap, chain]) assert.doesNotMatch(gate.prompt, /[×÷]/)
  }
})

test('月光星河配对比较括号的作用，练乘除混合和连乘凑整后做减法', () => {
  for (let seed = 0; seed < 300; seed++) {
    const [sum, bracket, mixed, div, chain] = makeCourse('moon', seed)
    assert.equal(bracket.prompt.replace(/[()]/g, ''), sum.prompt)
    assert.notEqual(solve(sum), solve(bracket))
    assert.ok(bracket.pads.includes(String(solve(sum))))
    assert.match(mixed.prompt, /^\d{3} ÷ \d\d \+ \d\d × \d\d$/)
    assert.match(div.prompt, /^\(\d{3} − \d{3}\) ÷ \d\d$/)
    assert.match(chain.prompt, /^(25 × \d\d × 4|125 × \d\d × 8) − \d{3}$/)
  }
})
