import test from 'node:test'
import assert from 'node:assert/strict'
import { makeFlight, limits, altitude, flightHint } from '../src/balloon.ts'

for (const tier of [1, 2, 3]) {
  test('热气球第 ' + tier + ' 站的升降指令有唯一可达解，提示与高度一致', () => {
    const seen = new Set()
    for (let seed = 0; seed < 500; seed++) {
      const f = makeFlight(tier, seed)
      assert.deepEqual(makeFlight(tier, seed), f)
      assert.ok(f.target > f.start && f.target < 1000)
      assert.ok(f.lift >= 10 && f.lift < 100)
      assert.equal(f.wind > 0, tier === 2)
      assert.equal(f.vent > 0, tier === 3)
      const hits = []
      for (let up = 0; up <= limits.up; up++) {
        for (let down = 0; down <= (tier === 3 ? limits.down : 0); down++) {
          const height = altitude(f, { up, down })
          assert.ok(height > 0)
          assert.equal(height, f.start + up * f.lift - down * f.vent - f.wind)
          if (height === f.target) hits.push({ up, down })
        }
      }
      assert.deepEqual(hits, [f.solution])
      assert.ok(f.solution.up > 0)
      assert.equal(f.solution.down > 0, tier === 3)
      assert.match(flightHint(f, f.solution), /高度刚好/)
      assert.ok(flightHint(f, { up: 0, down: f.solution.down }).includes(f.lift * f.solution.up + ' ÷ ' + f.lift))
      if (tier === 3) assert.ok(flightHint(f, { up: 0, down: 0 }).includes('放气 ' + f.solution.down + ' 次'))
      seen.add(JSON.stringify(f.solution))
    }
    assert.ok(seen.size >= (tier === 3 ? 15 : 5))
  })
}
