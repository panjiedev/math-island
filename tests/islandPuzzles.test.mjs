import test from 'node:test'
import assert from 'node:assert/strict'
import {sites,makeIslandPuzzle,islandView,islandMove,heat} from '../src/islandPuzzles.ts'

function guided(board,path=[]){
  for(let step=0;step<18;step++){
    const view=islandView(board,path)
    if(view.solved)return path
    assert.ok(view.hint&&!/undefined|NaN/.test(view.hint))
    if(view.next===-1){
      assert.equal(board.kind,'forge')
      assert.ok(path.length)
      path=path.slice(0,-1)
      continue
    }
    const next=islandMove(board,path,view.next)
    assert.equal(next.message,'')
    assert.notDeepEqual(next.picks,path)
    path=next.picks
  }
  assert.fail('提示未能引导通关')
}

test('六个探索点可以按提示通关，尝试其他选项也能纠错，重进保留同一题',()=>{
  const kinds=new Set()
  for(const id of Object.keys(sites)){
    assert.equal(sites[id].length,2)
    for(const step of [0,1]){
      const variants=new Set()
      for(let seed=0;seed<240;seed++){
        const board=makeIslandPuzzle(id,step,seed)
        kinds.add(board.kind)
        assert.deepEqual(board,makeIslandPuzzle(id,step,seed))
        variants.add(JSON.stringify(board))
        guided(board)
        for(let i=0;i<4;i++)guided(board,islandMove(board,[],i).picks)
      }
      assert.ok(variants.size>=20)
    }
  }
  assert.equal(kinds.size,6)
})

test('珊瑚岛重量成对，找零只能对应一种购买组合',()=>{
  for(let seed=0;seed<300;seed++){
    const {grams}=makeIslandPuzzle('coral',0,seed)
    assert.equal(new Set(grams).size,3)
    assert.deepEqual(grams.slice(0,3).sort(),grams.slice(3).sort())
    assert.ok(grams.every(g=>Number.isInteger(g/10)))
    const {cents,total}=makeIslandPuzzle('coral',1,seed)
    const sums=cents.slice(0,3).flatMap(a=>cents.slice(3).map(b=>a+b))
    assert.equal(new Set(sums).size,9)
    assert.ok(sums.includes(total))
    assert.ok(sums.every(n=>n>0&&n<3000))
  }
})

test('冰桥逐行对称，极光高度与时间、平均数一致',()=>{
  for(let seed=0;seed<300;seed++){
    const bridge=makeIslandPuzzle('ice',0,seed),right=guided(bridge)
    for(const cell of bridge.pattern){
      const mirror=3*Math.floor(cell/3)+(2-cell%3)
      assert.ok(right.includes(mirror))
    }
    const chart=makeIslandPuzzle('ice',1,seed)
    const [a,b,c]=chart.minutes
    assert.equal(a+b+c,chart.mean*3)
    assert.deepEqual(guided(chart),[b/chart.unit-1,5+c/chart.unit-1])
    assert.ok(chart.minutes.every(n=>n>0&&n<=chart.unit*5))
  }
})

test('矿洞恰有三堆无余数，锻造工坊全程正整数且唯一解',()=>{
  for(let seed=0;seed<300;seed++){
    const {tons,load}=makeIslandPuzzle('volcano',0,seed)
    assert.equal(tons.filter(n=>n%load===0).length,3)
    assert.equal(new Set(tons).size,6)
    const forge=makeIslandPuzzle('volcano',1,seed)
    let count=0
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++){
      const path=[i,j,k]
      if(new Set(path).size!==3)continue
      if(path.some((_,index)=>{
        const t=heat(forge,path.slice(0,index+1))
        return !(Number.isInteger(t)&&t>0)
      }))continue
      if(heat(forge,path)===forge.target)count++
    }
    assert.equal(count,1)
    assert.equal(heat(forge,forge.recipe),forge.target)
  }
})
