import test from 'node:test'
import assert from 'node:assert/strict'
import { makeVoyage, canSail, chartHint } from '../src/sailing.ts'

const seeds = [0, 1, 123, 0x5719abcd, 0x3c1714bf, 0xffffffff, ...Array.from({length: 200}, (_, i) => i * 7919)]

// 独立按三进制枚举所有行号组合，检验提示路线没有遗漏合法解。
function enumerate({legs}) {
  const paths = []
  for (let code = 0; code < 3 ** legs.length; code++) {
    const path = legs.map((_, i) => Math.floor(code / 3 ** i) % 3)
    if (path.some((row, i) => legs[i][row] == null || Math.abs(row - (path[i - 1] ?? 1)) > 1)) continue
    paths.push({ path, total: path.reduce((s, row, i) => s + legs[i][row], 0) })
  }
  return paths
}

for (const round of [0, 1]) {
  test(`第 ${round + 1} 航次在不同地图中保持多解、里程约束和可达性`, () => {
    for (const seed of seeds) {
      const v = makeVoyage(seed, round)
      assert.deepEqual(v, makeVoyage(seed, round))
      assert.equal(v.legs.length, 3 + round)
      assert.ok(v.legs.flat().includes(null))
      v.legs.forEach((column, col) => {
        assert.equal(column.length, 3)
        assert.equal(new Set(column).size, 3)
        column.forEach((distance, row) => {
          if (distance !== null) assert.ok(Number.isInteger(distance) && distance > 0)
          for (const prev of [0,1,2]) {
            assert.equal(canSail(v.legs, col, prev, row), distance !== null && Math.abs(prev-row) <= 1)
          }
        })
      })
      const possible = enumerate(v)
      const solutions = possible.filter(r => r.total === v.target).map(r => r.path)
      assert.ok(new Set(solutions.map(p => p[0])).size >= 2)
      assert.ok(possible.some(r => r.total !== v.target))
      assert.deepEqual(new Set(v.routes), new Set(solutions))
    }
  })

  test(`第 ${round + 1} 航次的提示从任意可达位置都能用最少回退步数转到正确方向`, () => {
    for (const seed of seeds.slice(0, 32)) {
      const v = makeVoyage(seed, round)
      const paths = enumerate(v)
      const solutions = paths.filter(p => p.total === v.target)
      for (const { path } of paths) {
        for (let n = 0; n <= path.length; n++) {
          const current = path.slice(0, n)
          const tip = chartHint(v, current)
          const keep = n - tip.undo
          const continues = len => solutions.filter(s => current.slice(0,len).every((r,i) => s.path[i] === r))
          assert.ok(keep >= 0 && keep <= n)
          assert.ok(continues(keep).some(s => s.path[keep] === tip.row))
          if (tip.undo) assert.equal(continues(keep + 1).length, 0)
          if (keep === v.legs.length) assert.equal(tip.row, undefined)
        }
      }
    }
  })
}
