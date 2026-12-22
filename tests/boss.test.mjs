import test from 'node:test'
import assert from 'node:assert/strict'
import {bosses,makeBossRound} from '../src/boss.ts'

const iceChecks=[
  ([a,b])=>[180-a-b,a+b,b-a],
  ([a,b,c])=>[(a+b)*2,a*b,(a+b)*2-c],
  bars=>[bars.reduce((a,b)=>a+b,0),bars.reduce((a,b)=>a+b,0)/3,Math.max(...bars)-Math.min(...bars)],
  ([p,w])=>[p/2,p/2-w,(p/2-w)*w]
]
const fireChecks=[
  ([a,b,c])=>[a*b,a*b-c],
  ([a,b,c])=>[a/b,a/b*c],
  ([a,b,c])=>[a-b,(a-b)/c],
  ([a,b,c,d])=>[a-b*c,(a-b*c)/d],
  ([a,b,c])=>[a*b,Math.ceil(a*b/c)]
]
for(const id of Object.keys(bosses)){
  test(bosses[id].name+' 的每一次攻击都能复现且仅有一个有效解',()=>{
    for(let hit=0;hit<bosses[id].hp;hit++){
      const samples=new Set()
      for(let seed=0;seed<400;seed++){
        const q=makeBossRound(id,seed,hit)
        assert.deepEqual(q,makeBossRound(id,seed,hit))
        samples.add(q.prompt+q.values)
        assert.ok(q.prompt)
        for(const s of q.stages){
          assert.ok(s.hint&&s.caption)
          assert.equal(new Set(s.choices).size,s.choices.length)
        }
        const step=q.stages[0]
        if(id==='coral'){
          const [a,b]=q.values
          const target=[a+b,a-b,5000-a-b][hit]
          const scale=hit===1?1:100
          const nums=step.choices.map(x=>Math.round(Number(x)*scale))
          assert.ok(nums.every(n=>n>0))
          const pairs=[]
          nums.forEach((x,i)=>nums.forEach((y,j)=>{if(i<j&&x+y===target)pairs.push([i,j])}))
          assert.deepEqual(pairs,[[...step.solution].sort()])
        }else if(id==='ice'){
          const expected=iceChecks[hit](q.values)
          const mismatches=step.choices.flatMap((line,i)=>Number(line.match(/\d+/)[0])!==expected[i]?[i]:[])
          assert.equal(mismatches.length,1)
          assert.deepEqual(mismatches,step.solution)
        }else{
          assert.deepEqual(q.stages.map(s=>Number(s.choices[s.solution[0]])),fireChecks[hit](q.values))
          if(hit===4)assert.ok((q.values[0]*q.values[1])%q.values[2])
        }
      }
      assert.ok(samples.size>30)
    }
    for(const hit of [-1,.5,bosses[id].hp])assert.throws(()=>makeBossRound(id,1,hit),RangeError)
  })
}
