import assert from 'node:assert/strict'
import test from 'node:test'
import {advance,blow,describe,eventIds,fruitCounts,makeEncounter} from '../src/encounters.ts'

test('鲸歌只接受最小的剩余小数，猜错保留已点的音符',()=>{
  for(let seed=0;seed<400;seed++){
    const board=makeEncounter('whale',seed)
    const labels=describe(board,[]).labels
    assert.equal(new Set(labels).size,5)
    assert.ok(labels.some(n=>/^\d\.\d$/.test(n)))
    assert.ok(labels.some(n=>/^\d\.\d\d$/.test(n)))
    let path=[]
    for(const text of labels.slice().sort((a,b)=>Number(a)-Number(b))){
      const i=labels.indexOf(text)
      assert.deepEqual(advance(board,path,(i+1)%5),path)
      path=advance(board,path,i)
    }
    assert.equal(describe(board,path).solved,true)
  }
})

test('果筐每次转移指定数量，取消或回退不改变总数，不能取出不存在的苹果',()=>{
  for(let seed=0;seed<400;seed++){
    const board=makeEncounter('orchard',seed)
    const total=board.counts.reduce((a,b)=>a+b)
    assert.equal(total/3,board.mean)
    assert.deepEqual(advance(board,[0],0),[])
    let path=[]
    for(let j=0;j<30;j++){
      const old=fruitCounts(board,path)
      const taken=advance(board,path,0)
      if(old[0]<board.size){
        assert.deepEqual(taken,path)
        break
      }
      assert.deepEqual(fruitCounts(board,taken),old)
      path=advance(board,taken,1)
      assert.deepEqual(fruitCounts(board,path),[old[0]-board.size,old[1]+board.size,old[2]])
    }
    let turns=0
    while(!describe(board,path).solved){
      const view=describe(board,path)
      path=advance(board,path,view.next)
      assert.ok(++turns<80)
      assert.equal(fruitCounts(board,path).reduce((a,b)=>a+b),total)
    }
    assert.ok(fruitCounts(board,path).every(n=>n===board.mean))
  }
})

test('风卡所有次序均保持正高度，每张限用一次，只有一种顺序命中目标',()=>{
  const routes=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
  for(let seed=0;seed<400;seed++){
    const board=makeEncounter('cloud',seed)
    let wins=0
    for(const route of routes){
      let height=board.start,path=[]
      for(const i of route){
        const card=board.cards[i]
        height=blow(height,card)
        assert.ok(height>0 && height<1000)
        path=advance(board,path,i)
        assert.deepEqual(advance(board,path,i),path)
      }
      const result=describe(board,path)
      assert.equal(result.solved,height===board.goal)
      if(result.solved)wins++
      else assert.equal(result.next,-1)
    }
    assert.equal(wins,1)
  }
})

test('三种事件同种子可复现，提示引导可达终点，胜利后不可再次操作',()=>{
  for(const id of eventIds){
    const variations=new Set()
    for(let seed=0;seed<400;seed++){
      const board=makeEncounter(id,seed)
      assert.deepEqual(makeEncounter(id,seed),board)
      variations.add(JSON.stringify(board))
      let path=[]
      while(!describe(board,path).solved){
        const {next,hint}=describe(board,path)
        assert.ok(hint && next>=0)
        const after=advance(board,path,next)
        assert.ok(after.length>path.length && after.length<=10)
        path=after
      }
      assert.deepEqual(advance(board,path,0),path)
    }
    assert.ok(variations.size>100)
  }
})
