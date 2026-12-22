// Test free response, dock manipulation, incomplete quests and equipment.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {makeQuestion} from '../src/math.ts'
import {key} from '../src/progress.ts'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const tap=selector=>page.locator(selector).tap()
  const text=t=>page.getByText(t,{exact:true}).tap()
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  async function current(){
    const p=page.locator('[data-question]')
    await p.waitFor()
    const {location,kind,question}=await p.evaluate(el=>({...el.dataset}))
    return makeQuestion(location,Number(kind),Number(question))
  }
  async function go(id){
    await page.waitForSelector('[data-place=power]:enabled')
    await tap('[data-quests]'); await tap('[data-go='+id+']')
  }
  await page.goto(process.argv[2] || 'http://127.0.0.1:5182/')
  await go('dock')
  const q=await current()
  await tap('.change')
  await tap('[aria-label="装入'+(+q.answer-1)+'箱"]')
  await text('发船')
  await page.waitForSelector('.miss')
  await tap('[aria-label="增加"]'); await text('发船')
  await tap('[data-next]')
  const second=await current()
  assert.equal(second.kind,1)
  await page.reload()
  await go('dock')
  assert.deepEqual(await current(),second)
  for(let i=0;i<2;i++){
    const task=await current()
    const label=(task.kind===2?'剩下':'装入')+task.answer+task.unit
    await tap('[aria-label="'+label+'"]')
    assert.equal(await page.locator('[aria-label="'+label+'"]').getAttribute('aria-pressed'),'true')
    await text('发船'); await tap('[data-next]')
  }
  await tap('[data-return]')
  assert.equal((await save()).mistakes.length,1)
  await text('伙伴')
  await text('喂食 · 15 金币')
  await tap('[data-close]')
  assert.equal((await save()).feed,1)
  await go('shop')
  const task=await current()
  await page.locator('.manual input').fill(task.answer)
  await text('确定')
  await tap('[data-next]')
  assert.equal((await save()).records[0].first,task.answer)
  assert.equal((await save()).count,4)
  await tap('[data-close]')
  await text('报告')
  await page.waitForSelector('.stats')
  assert.deepEqual(errors,[])
  console.log('PASS touch navigation, dock manipulation, error recovery, reload, pet, free response, report')
}finally{await browser.close()}
