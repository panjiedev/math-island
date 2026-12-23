import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {key} from '../src/progress.ts'
import {startRound} from '../src/party.ts'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})
const errors = []
const context = async (width,height,touch) => {
  const page = await browser.newPage({
    viewport:{width,height}, hasTouch:touch, isMobile:touch, locale:'zh-CN',
    reducedMotion:touch?'reduce':'no-preference'
  })
  page.on('pageerror',err => errors.push(err.message))
  page.on('response',res => {if (res.status() >= 400) errors.push(res.url())})
  page.setDefaultTimeout(10500)
  await page.goto(url.href)
  await page.waitForSelector('[data-place]:enabled')
  const click = sel => touch ? page.tap(sel) : page.click(sel)
  const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
  return {page, click, save}
}
async function onScreen(page) {
  const issues = await page.locator('dialog.sky').evaluate(el => {
    const failures = []
    for (const n of el.querySelectorAll('button,[data-prompt],.wait,.instruction,.lobby,.finish,.studio')) {
      const r = n.getBoundingClientRect()
      if (!r.width) continue
      if (r.left<0 || r.right>innerWidth+1 || r.top<0 || r.bottom>innerHeight+1
        || n.scrollWidth>n.clientWidth+2 || n.scrollHeight>n.clientHeight+2) failures.push(n.className)
    }
    return failures
  })
  assert.deepEqual(issues,[])
}

try {
  {
    const {page, click, save} = await context(390,844,true)
    await click('[data-party]')
    for (const [width,height] of [[320,568],[568,320],[844,390],[390,844]]) {
      await page.setViewportSize({width,height})
      await onScreen(page)
    }
    await click('[data-wait]')
    await click('[data-course=breeze]')
    const gates = startRound((await save()).party, 'breeze', 0)
    for (const [i,g] of gates.entries()) {
      await page.waitForSelector('[data-step="'+i+'"]')
      assert.equal(await page.innerText('[data-prompt]'),g.prompt)
      await onScreen(page)
      if (i===0) {
        await click('[data-pad="'+(g.answer+1)%3+'"]')
        assert.ok((await page.innerText('.instruction')).includes(g.hint))
        for (const text of [g.method,g.practice]) {
          await click('[data-party-hint]')
          assert.ok((await page.innerText('.instruction')).includes(text))
        }
      }
      if (i===1) {
        await click('[data-party-hint]')
        await page.reload()
        await click('[data-party]')
        assert.ok(await page.isChecked('[data-wait]'))
        await click('[data-course=breeze]')
        assert.equal(await page.innerText('[data-prompt]'),g.prompt)
        assert.ok((await page.innerText('.instruction')).includes(g.hint))
      }
      await click('[data-pad="'+g.answer+'"]')
      for (const [n,lane] of g.stars.entries()) {
        const star = await page.waitForSelector('[data-star-lane="'+lane+'"]')
        if (n===0) {
          // The first star waits even when the player takes time to find the controls.
          if (i===0) await page.waitForTimeout(2800)
          const rect = await star.boundingBox()
          await page.touchscreen.tap(rect.x+rect.width/2,rect.y+rect.height/2)
        } else await click('[data-steer="'+lane+'"]')
      }
    }
    await page.waitForSelector('[data-party-finish]')
    await onScreen(page)
    await page.setViewportSize({width:568,height:320})
    await onScreen(page)
    await page.setViewportSize({width:390,height:844})
    assert.match(await page.innerText('[data-party-finish]'),/独立答对 3 \/ 5/)
    const s = await save()
    assert.equal(s.party.hat,'breeze')
    assert.equal(s.party.best.breeze,10)
    assert.deepEqual(s.daily.counts,{island:0,focus:0,sky:3,solo:3})
    assert.deepEqual([s.coins,s.xp,s.wallet.balance,s.count],[30,30,0,0])
    await click('[data-close]')
    await click('[data-buddy]')
    assert.ok(await page.isDisabled('[data-hat=moon]'))
    await click('[data-hat=none]')
    assert.equal((await save()).party.hat,'none')
    await click('[data-hat=breeze]')
    await click('[data-close]')
    await click('[data-party]')
    await click('[data-studio]')
    await onScreen(page)
    await click('[data-theme=berry]')
    await click('[data-star="0"][data-lane="2"]')
    await click('[data-save-track]')
    const custom = (await save()).party
    assert.deepEqual(custom.track[0],{theme:'berry',stars:[2,1]})
    const gate = startRound(custom,'custom',0)[0]
    assert.equal(await page.innerText('[data-prompt]'),gate.prompt)
    await click('[data-pad="'+gate.answer+'"]')
    await page.waitForSelector('[data-star-lane="2"]')
    await click('[data-close]')
    await page.reload()
    await click('[data-party]')
    await click('[data-course=custom]')
    assert.equal(await page.innerText('[data-prompt]'),gate.prompt)
    assert.deepEqual((await save()).party,custom)
    await page.close()
    console.log('PASS touch, retry, hints, save, 5 jumps, 10 stars, hats and custom course')
  }
  {
    const {page, click, save} = await context(1280,800,false)
    await click('[data-party]')
    await page.waitForSelector('[data-course=moon]')
    await click('[data-course=moon]')
    const gates = startRound((await save()).party,'moon',0)
    // Real-time flight. Miss the first pair, then steer with number keys and drag.
    for (const [i,g] of gates.slice(0,3).entries()) {
      await page.waitForSelector('[data-step="'+i+'"]')
      await page.keyboard.press(String(g.answer+1))
      for (const lane of g.stars) {
        await page.waitForSelector('[data-star-lane="'+lane+'"]')
        if (i===2) {
          const rect = await page.locator('[data-steer="'+lane+'"]').boundingBox()
          await page.mouse.move(640,420)
          await page.mouse.down()
          await page.mouse.move(rect.x+rect.width/2,420,{steps:5})
          await page.mouse.up()
        } else await page.keyboard.press(String((lane+(i===0?1:0))%3+1))
      }
      await page.waitForSelector('[data-step="'+(i+1)+'"]')
      assert.equal((await save()).party.runs.moon.stars,i*2)
    }
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog.sky',{state:'hidden'})
    assert.equal((await save()).coins,0)
    console.log('PASS keyboard, real-time steering and missed stars')
  }
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
}
