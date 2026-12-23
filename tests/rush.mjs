import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {initial, key} from '../src/progress.ts'
import {makeQuestion} from '../src/math.ts'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
try {
  const page = await browser.newPage({viewport:{width:390,height:844},locale:'zh-CN'})
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror',err => errors.push(err.message))
  const save = initial()
  const {place,kind,skill,text,unit,answer,choices} = makeQuestion('power',4,123)
  save.mistakes.push({place,kind,skill,text,unit,answer,first:choices.find(x=>x!==answer),seed:123})
  await page.addInitScript(({key,save}) => localStorage.setItem(key,JSON.stringify(save)),{key,save})
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key)
  const click = selector => page.click(selector)
  const hidden = value => page.evaluate(v => {
    if (v) Object.defineProperty(document,'hidden',{value:true,configurable:true})
    else delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  },value)

  await page.goto(url.href)
  await page.waitForSelector('[data-place]:enabled')
  await click('[data-reviews]')
  await click('[data-rush]')
  const before = await read()
  await page.clock.install({time:new Date().setHours(12,0,0,0)})
  await click('[data-rush-start]')
  const used = new Set([text])
  for (const [i,outcome] of ['timeout','hinted','clean'].entries()) {
    const {question,location,kind:k} = await page.locator(`[data-rush-step="${i}"]`).evaluate(el => ({...el.dataset}))
    assert.equal(location,place)
    assert.equal(+k,kind)
    const q = makeQuestion(location,+k,+question)
    assert.ok(!used.has(q.text))
    used.add(q.text)
    if (i===0) {
      await page.clock.fastForward(4000)
      await hidden(true)
      await page.waitForSelector('[data-rush-resume]')
      const paused = await page.innerText('[data-rush-time]')
      await page.clock.fastForward(68000)
      await hidden(false)
      assert.equal(await page.innerText('[data-rush-time]'),paused)
      await click('[data-rush-resume]')
      await page.clock.fastForward(61000)
    } else if (i===1) {
      await click('[data-hint-next]')
      await click('[data-hint-next]')
      assert.equal(await page.textContent('.wave [data-rewrite]'),'= '+q.visual.labels[0])
      await click(`[data-rush-choice="${q.answer}"]`)
    } else await page.keyboard.press(String(q.choices.indexOf(q.answer)+1))
    await page.waitForSelector(`[data-rush-outcome="${outcome}"]`)
    if (i===0) assert.deepEqual(await read(),before)
    await click('[data-rush-next]')
  }
  await page.waitForSelector('[data-rush-finish]')
  const {daily,...after} = await read()
  assert.deepEqual(daily.counts,{island:0,focus:2,sky:0,solo:1})
  delete before.daily
  assert.deepEqual(after,before)
  assert.equal(await page.locator('[data-rush-practice]').count(),1)
  await click('[data-rush-practice]')
  await page.waitForSelector(`[data-question][data-location="${place}"][data-kind="${kind}"]`)
  assert.deepEqual(errors,[])
  console.log('PASS rush countdown, pause, hint, independent answer, daily progress and review handoff')
} finally {
  await browser.close()
}
