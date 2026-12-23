import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,readSave} from '../src/progress.ts'
import {newTraining,restoreTraining,train,targets,sources,progressOf,topicKey,refreshTraining} from '../src/training.ts'
import {drawQuestion,localQuestion,setQuestionProvider,topics} from '../src/questionSource.ts'
import {localDay} from '../src/daily.ts'

function item(i,id=i){
  const t=topics[i], q=localQuestion(t,id)
  return {...t,id:'sample-'+id,text:q.text,skill:q.skill,answer:q.answer,first:''}
}
test('一组原题保留多条，日计划按错题频次选出重点、轮换其余知识点',()=>{
  const s=initial()
  assert.deepEqual(targets(s),[])
  s.imports=[item(0),item(1),item(2),item(3),item(4),item(3,9)]
  s.mistakes=[{...item(3,10),unit:'格',seed:10}]
  assert.equal(sources(s).length,5)
  assert.equal(sources(s).find(t=>topicKey(t)===topicKey(item(3))).importId,undefined)
  const seen=new Set()
  for(let i=1;i<=4;i++){
    refreshTraining(s,'2026-04-0'+i)
    const today=targets(s)
    assert.equal(today.length,3)
    assert.equal(today[0].key,topicKey(item(3)))
    assert.equal(today[0].count,3)
    assert.equal(new Set(today.map(t=>t.key)).size,3)
    today.forEach(t=>seen.add(t.key))
  }
  assert.equal(seen.size,5)
  assert.equal(s.imports.length,6)
})
test('同类独立首答集星、刷新续练、跨天清零，专练奖励每天只领一次',()=>{
  let s=initial()
  const [a,b]=s.imports=[item(0),item(1)]
  train(s,a,false)
  assert.equal(progressOf(s,a),0)
  train(s,a,true)
  s=readSave(JSON.stringify(s))
  assert.equal(progressOf(s,a),1)
  assert.equal(train(s,a,true),true)
  assert.equal(s.coins,10)
  assert.equal(train(s,a,true),false)
  assert.equal(progressOf(s,a),2)
  assert.equal(train(s,b,true),false)
  assert.equal(train(s,b,true),false)
  assert.equal(s.coins,10)
  assert.equal(s.wallet.balance,0)
  assert.equal(s.count,0)
  assert.equal(s.imports.length,2)
  train(s,b,true,'2030-03-01')
  assert.equal(progressOf(s,a),0)
  assert.equal(train(s,b,true,'2030-03-01'),true)
  assert.equal(s.coins,20)
})
test('旧档和不合法的练习状态不会损坏其他存档',()=>{
  const s=initial()
  delete s.training
  delete s.imports
  s.coins=62
  const old=readSave(JSON.stringify(s))
  assert.deepEqual(old.training,newTraining())
  assert.equal(old.coins,62)
  assert.deepEqual(old.imports,[])
  assert.deepEqual(restoreTraining({day:localDay(),scores:{unrelated:5,'shop-1':-4},recent:[0,{}]}),newTraining())
})
test('出题去重识别课本裸算式，并保留最终种子供重现',async t=>{
  t.after(()=>setQuestionProvider())
  const topic={place:'power',kind:6}
  const q=localQuestion(topic,103)
  const avoid=[q.visual.formula.replace('×','*')+' = ?']
  const next=await drawQuestion({topic,seed:103,avoid})
  assert.notEqual(next.q.text,q.text)
  assert.deepEqual(next.q,localQuestion(topic,next.seed))
  setQuestionProvider(async()=>({seed:203}))
  const supplied=await drawQuestion({topic,seed:103})
  assert.equal(supplied.seed,203)
  assert.deepEqual(supplied.q,localQuestion(topic,203))
})
