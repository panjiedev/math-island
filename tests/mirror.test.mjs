import test from 'node:test'
import assert from 'node:assert/strict'
import { stages, makeBoard, clue, trace, reflect } from '../src/mirror.ts'

test('两种斜镜都使光线转过直角', () => {
  for (const side of [true,false]) {
    for (const [dx,dy] of [[1,0],[0,-1],[-1,0],[0,1]]) {
      const [rx,ry] = reflect([dx,dy],side)
      assert.ok(rx*dx + ry*dy === 0)
      assert.equal(rx*rx+ry*ry,1)
      assert.ok(side ? rx === -dy && ry === -dx : rx === dy && ry === dx)
    }
  }
})

test('逐阵穷举所有镜向和四种地图翻转，每阵只有一个解，不能跳过镜子', () => {
  for (let stage=0; stage<stages; stage++) {
    for (let orientation=0; orientation<4; orientation++) {
      const board = makeBoard(orientation << (stage*2),stage)
      const n = board.mirrors.length
      assert.equal(n,4+2*stage)
      let found = 0
      for (let mask=0; mask<2**n; mask++) {
        board.mirrors.forEach((m,i) => m.slash = Boolean(mask & (1<<i)))
        const ray = trace(board)
        if (ray.stop==='lit') {
          found++
          assert.equal(new Set(ray.touched).size,n)
          assert.equal(clue(board),null)
        } else {
          const tip = clue(board)
          assert.ok(ray.touched.includes(tip.index))
          assert.notEqual(board.mirrors[tip.index].slash,board.goal[tip.index])
        }
      }
      assert.equal(found,1)
    }
  }
})

test('同一种子可复现。跟随提示，初始三阵分别需要转动 3、4、6 次', () => {
  for (let seed=0; seed<256; seed++) {
    for (let stage=0; stage<stages; stage++) {
      const board = makeBoard(seed,stage)
      assert.deepEqual(board,makeBoard(seed,stage))
      for (let i=0;i<[3,4,6][stage];i++) {
        assert.notEqual(trace(board).stop,'lit')
        const m = board.mirrors[clue(board).index]
        m.slash = !m.slash
      }
      assert.equal(trace(board).stop,'lit')
    }
  }
})
