import test from 'node:test'
import assert from 'node:assert/strict'
import {makeQuestion} from '../src/math.ts'
import {
  topics, isTopic, randomTopic, localQuestion, generateQuestion, setQuestionProvider
} from '../src/questionSource.ts'

const topic = {place:'power',kind:6}
const seed = 303

test('情境改写保留原题的数学关系，不能覆盖判分、选项、图示或分步提示',async t=>{
  t.after(()=>setQuestionProvider())
  const q=localQuestion(topic,seed)
  const text='帮芽芽算一算。'+q.text
  setQuestionProvider(async()=>({seed,wording:{text,answer:q.answer}}))
  assert.deepEqual(await generateQuestion({topic,seed}),{...q,text})
  for(const wording of [{text,answer:'0'},{text:text.replace('×','+'),answer:q.answer},
    {text:text.replace(/\d+/,'325'),answer:q.answer},{text:'<img>'+text,answer:q.answer}]){
    setQuestionProvider(async()=>({seed,wording}))
    assert.deepEqual(await generateQuestion({topic,seed}),q)
  }
})

test('抽题覆盖主岛 27 种题型，跳过影怪，种子相同可复现',async () => {
  assert.equal(topics.length,27)
  const seen = new Set()
  for (let i=0;i<256;i++) {
    const t = randomTopic(i)
    assert.ok(isTopic(t))
    assert.deepEqual(t,randomTopic(i))
    assert.notDeepEqual(t,randomTopic(i+1))
    seen.add(t.place+'-'+t.kind)
    const expected = makeQuestion(t.place,t.kind,i)
    assert.deepEqual(localQuestion(t,i),expected)
    assert.deepEqual(await generateQuestion({topic:t,seed:i}),expected)
  }
  assert.equal(seen.size,27)
  for (const value of [null,0,'star',{},['power',1],{place:'power',kind:3},{place:'mill',kind:6},
    {place:'moon',kind:0},{place:'star',kind:'1'},{place:'build',kind:-1}]) {
    assert.equal(isTopic(value),false)
    assert.throws(() => localQuestion(value,seed),RangeError)
  }
})

test('去重能识别空格和全角字符，避开原题及近期练过的题',async () => {
  for (const t of topics) {
    const original = localQuestion(t,seed).text
    const avoid = [original.replace(/\s/g,'').replace(/\d/g,c=>String.fromCharCode(c.charCodeAt(0)+0xfee0))]
    for (let i=0;i<8;i++) {
      const q = await generateQuestion({topic:t,seed,avoid})
      assert.notEqual(q.text,original)
      assert.ok(!avoid.includes(q.text))
      assert.equal(q.skill,localQuestion(t,seed).skill)
      avoid.push(q.text)
    }
  }
  const avoid = Array.from({length:256},(_,i) => localQuestion(topic,seed+i).text)
  await assert.rejects(generateQuestion({topic,seed,avoid}),RangeError)
})

test('可选适配器只收到题型、种子和取消信号，题目与答案均本地生成',async t => {
  t.after(() => setQuestionProvider())
  let received
  setQuestionProvider(async request => {
    received = structuredClone({keys:Object.keys(request).sort(),topic:request.topic,seed:request.seed})
    request.topic.kind = 1
    return {seed:617,answer:'错误答案',text:'外部内容'}
  })
  const record = {...topic,text:'孩子的原题',first:'6',answer:'9'}
  const q = await generateQuestion({topic:record,seed,avoid:['其他记录']})
  assert.deepEqual(received,{keys:['seed','signal','topic'],topic,seed})
  assert.deepEqual(q,localQuestion(topic,617))
  assert.equal(record.kind,topic.kind)
  setQuestionProvider()
  assert.deepEqual(await generateQuestion({topic,seed}),localQuestion(topic,seed))
})

test('适配器返回重复题、错误数据、报错或超时时均回退，超时会取消请求',async t => {
  t.after(() => setQuestionProvider())
  const avoid = [localQuestion(topic,617).text]
  let timedSignal
  const bad = [null,{},...['2',-1,1.2,2**32,NaN].map(seed => ({seed})),{seed:617}]
  for (const provider of [
    ...bad.map(value => async () => value),
    () => {throw new Error('未配置')},
    async () => {throw new Error('不可用')},
    ({signal}) => {timedSignal=signal;return new Promise(() => {})}
  ]) {
    setQuestionProvider(provider,20)
    assert.deepEqual(await generateQuestion({topic,seed,avoid}),localQuestion(topic,seed))
  }
  assert.equal(timedSignal.aborted,true)
})

test('退出练习时可以立即取消出题，已取消的请求不会调用适配器',async t => {
  t.after(() => setQuestionProvider())
  const controller = new AbortController()
  const request = {topic,seed,signal:controller.signal}
  let attempts = 0, inner
  setQuestionProvider(({signal}) => {
    attempts++
    inner = signal
    return new Promise(() => {})
  })
  const pending = generateQuestion(request)
  controller.abort()
  await assert.rejects(pending,{name:'AbortError'})
  assert.equal(inner.aborted,true)
  await assert.rejects(generateQuestion(request),{name:'AbortError'})
  assert.equal(attempts,1)
})
