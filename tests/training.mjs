import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {key} from '../src/progress.ts'
import {makeQuestion} from '../src/math.ts'

const url=new URL(process.argv[2]??'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-CN',reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(8000)
  const tap=selector=>page.tap(selector)
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const ready=()=>page.waitForSelector('[data-place=power]:enabled')
  const count=selector=>page.locator(selector).count()

  await page.goto(url.href)
  await ready()
  await tap('[data-reviews]')
  assert.equal(await count('[data-training]'),0)
  await tap('[data-import]')
  await page.fill('[data-import-text]','36 × 98')
  await page.fill('[data-import-answer]','3528')
  await page.fill('[data-import-first]','3564')
  assert.equal(await page.inputValue('[data-import-skill]'),'乘法拆整')
  await tap('[data-import-preview]')
  await tap('[data-import-confirm]')
  await page.waitForSelector('[data-imported]')
  const original=(await read()).imports[0]
  assert.deepEqual([original.text,original.answer,original.first],['36 × 98','3528','3564'])

  // 同时遇到已有原题、批内重复、同类新题、错误分类和缺答案的行。
  await tap('[data-import]')
  await tap('[data-import-batch]')
  const csv=[
    '知识点,原题,正确答案,孩子答案',
    '乘法拆整,36 * 98,3528,3518',
    '乘法拆整,37 × 99,3663,3763',
    '乘法拆整,37*99,3663,',
    '未归类,32、38、44 的平均数是多少？,38,39',
    '平均数,求 10 和 20 的平均数,,12'
  ].join('\r\n')
  await page.setInputFiles('[data-import-file]',{name:'practice.csv',mimeType:'text/csv',buffer:Buffer.from(csv)})
  await page.waitForFunction(()=>document.querySelector('[data-import-source]').value.includes('未归类'))
  await tap('[data-import-preview]')
  assert.equal(await count('[data-import-row].invalid'),4)
  await page.locator('[data-import-choose]').nth(3).selectOption('平均数')
  assert.equal(await count('[data-import-row].invalid'),3)
  assert.deepEqual((await read()).imports,[original])
  await tap('[data-import-confirm]')
  await page.waitForSelector('[data-train=star-1]')
  const before=await read()
  assert.equal(before.imports.length,3)
  assert.deepEqual(before.imports.find(m=>m.id===original.id),original)
  assert.equal(await count('[data-imported]'),3)
  assert.equal(await count('[data-train]'),2)
  assert.equal(await page.locator('[data-train]').first().getAttribute('data-train'),'power-6')
  assert.equal(before.mistakes.length,0)

  async function solve(place,kind,mode,stars) {
    const quiz=page.locator(`[data-question][data-location="${place}"][data-kind="${kind}"]`)
    const seed=Number(await quiz.getAttribute('data-question'))
    const {imports,training}=await read()
    const avoid=[...imports.filter(m=>m.place===place&&m.kind===kind).map(m=>m.text),...training.recent]
    const q=makeQuestion(place,kind,seed)
    assert.equal(await quiz.locator('.question h3').innerText(),q.text)
    assert.ok(!avoid.includes(q.text))
    if(mode==='hint')await tap('[data-hint-next]')
    if(mode==='retry')await tap(`[data-choice="${q.choices.find(x=>x!==q.answer)}"]`)
    await tap(`[data-choice="${q.answer}"]`)
    await page.waitForSelector('[data-next]')
    assert.equal(await page.innerText('[data-tally]'),`★ ${stars} / 2`)
    const saved=await read()
    assert.equal(saved.training.scores[place+'-'+kind]??0,stars)
    assert.equal(saved.training.recent.at(-1),q.text)
    return saved
  }

  await tap('[data-close]')
  await tap('[data-daily]')
  await tap('[data-train=power-6]')
  await solve('power',6,'hint',0)
  await tap('[data-next]')
  await solve('power',6,'retry',0)
  await tap('[data-next]')
  const one=await solve('power',6,'clean',1)
  assert.equal(one.coins,before.coins)
  assert.equal(one.daily.counts.solo,1)
  await page.reload()
  await ready()
  await tap('[data-daily]')
  await page.waitForSelector('[data-train=power-6] [aria-label="1 星"]')
  assert.deepEqual((await read()).training,one.training)
  await tap('[data-train=power-6]')
  const two=await solve('power',6,'clean',2)
  assert.equal(two.training.rewarded,true)
  assert.equal(two.coins,before.coins+10)
  assert.equal(two.daily.counts.solo,2)
  await tap('[data-next]')
  await page.waitForSelector('[data-daily-task]')
  await tap('[data-train=star-1]')
  await solve('star',1,'clean',1)
  await tap('[data-next]')
  const second=await solve('star',1,'clean',2)
  assert.equal(second.coins,two.coins)
  assert.deepEqual(second.imports,before.imports)
  assert.deepEqual(second.records,before.records)
  assert.deepEqual(second.wallet,before.wallet)
  await tap('[data-next]')
  await tap('[data-close]')
  await tap('[data-reviews]')

  // 只剩两道同类导入题时，仍能冲浪、结算并跳回该知识点的专练。
  await page.locator('[data-imported]').filter({hasText:'平均数'}).locator('[data-remove]').tap()
  assert.equal((await read()).imports.length,3)
  await tap('[data-remove-confirm]')
  assert.equal(await count('[data-train]'),1)
  const remaining=await read()
  assert.equal(remaining.imports.length,2)
  assert.equal(remaining.mistakes.length,0)
  await tap('[data-rush]')
  await tap('[data-rush-start]')
  for(let i=0;i<3;i++){
    const wave=page.locator(`[data-rush-step="${i}"][data-location=power][data-kind="6"]`)
    const q=makeQuestion('power',6,Number(await wave.getAttribute('data-question')))
    await tap(`[data-rush-choice="${q.answer}"]`)
    await tap('[data-rush-next]')
  }
  await page.waitForSelector('[data-rush-finish]')
  assert.equal(await count('[data-rush-practice]'),1)
  await tap('[data-rush-practice]')
  await page.waitForSelector('[data-location=power][data-kind="6"] [data-tally]')
  await tap('[data-close]')
  const after=await read()
  assert.equal(after.coins,two.coins)
  assert.deepEqual(after.training,remaining.training)
  assert.deepEqual(after.imports,remaining.imports)
  for(let left=1;left>=0;left--){
    await page.locator('[data-remove]').first().tap()
    await tap('[data-remove-confirm]')
    assert.equal(await count('[data-train]'),left)
  }
  await page.reload()
  await ready()
  await tap('[data-reviews]')
  assert.equal(await count('[data-rush],[data-training],[data-imported]'),0)
  assert.deepEqual((await read()).imports,[])
  assert.deepEqual(errors,[])
  console.log('PASS original imports, deduplication, training stars, reload, daily bonus, rush and removal')
} finally {await browser.close()}
