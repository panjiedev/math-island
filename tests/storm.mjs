import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {initial,key} from '../src/progress.ts'
import {stormQuestion,pointGoal,prize} from '../src/storm.ts'

const url = new URL(process.argv[2] ?? 'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
try {
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-CN',reducedMotion:'reduce'})
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror',err => errors.push(err.message))
  const save = initial()
  save.journey.enabled=false
  await page.addInitScript(([k,s]) => {
    if (!localStorage.getItem(k)) localStorage.setItem(k,JSON.stringify(s))
  },[key,save])
  const read = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)),key)
  const tap = selector => page.tap(selector)
  const wait = selector => page.waitForSelector(selector)
  const enter = async () => {
    await wait('[data-place]:enabled')
    await tap('[data-storm]')
    await wait('[data-scene]')
  }
  async function resume() {
    const before = await read()
    await page.reload()
    await enter()
    assert.deepEqual((await read()).storm,before.storm)
  }
  async function callWhale(testWrong=false) {
    await tap('[data-storm-call]')
    await wait('[data-scene=call]')
    await tap('[data-note="2"]')
    if (testWrong) {
      await tap('[data-note="3"]')
      assert.match(await page.innerText('.call [role=status]'),/再试/)
      assert.equal((await read()).storm.turn,null)
    }
    await tap('[data-note="1"]')
    await tap('[data-note="3"]')
    await wait('[data-scene=ready] [data-round="0"]')
  }
  // 动画在减少动态效果模式下只有几十毫秒，记录状态变化，不靠固定时间截帧。
  async function observeScenes() {
    await page.locator('[data-scene]').evaluate(stage => {
      window.scenes = []
      new MutationObserver(() => window.scenes.push(stage.dataset.scene))
        .observe(stage,{attributes:true,attributeFilter:['data-scene']})
    })
  }
  async function choose(round,correct,ending) {
    await wait('[data-round="'+round+'"] [data-storm-answer]')
    const t = (await read()).storm.turn
    assert.equal(t.round,round)
    const q = stormQuestion(t)
    assert.equal(await page.textContent('[data-round] h3'),q.text)
    const choice = correct ? q.answer : q.choices.find(c=>c!==q.answer)
    await tap('[data-storm-answer="'+choice+'"]')
    if (ending) await wait('[data-scene="'+ending+'"] [data-ending]')
    else await wait('[data-turn-next]:enabled')
    const after = (await read()).storm.turn
    assert.equal(after.choice,choice)
    return after
  }

  await page.goto(url.href)
  await enter()
  await wait('[data-scene=story] [data-storm-quests]')
  await tap('[data-charm=lamp]')
  assert.equal(await page.locator('[data-storm-call]').count(),0)
  assert.equal((await read()).storm.charm,'lamp')
  await tap('[data-close]')
  // 只给积分，不给星徽，核对可独立解锁的另一条路线。
  await page.evaluate(([k,points]) => {
    const state=JSON.parse(localStorage.getItem(k))
    state.wallet.balance=points
    localStorage.setItem(k,JSON.stringify(state))
  },[key,pointGoal])
  await resume()
  const before = await read()
  assert.deepEqual(before.badges,[])
  await callWhale(true)
  assert.equal((await read()).storm.turn.health,5)
  await observeScenes()
  for (let i=0;i<5;i++) {
    await choose(i,false,i===4?'lost':null)
    if (i<4) await tap('[data-turn-next]')
  }
  const scenes = await page.evaluate(() => window.scenes)
  assert.ok(scenes.includes('roar') && scenes.includes('hit') && scenes.includes('lost'))
  await tap('[data-epilogue]')
  const lost = await read()
  assert.deepEqual([lost.storm.wins,lost.storm.turn.health,lost.coins,lost.xp],[0,0,before.coins,before.xp])
  assert.deepEqual(lost.wallet,before.wallet)
  await tap('[data-rematch]')
  await tap('[data-charm=shell]')
  await callWhale()
  const first = await choose(0,true)
  assert.deepEqual([first.health,first.cloud],[4,5])
  await tap('[data-turn-next]')
  await tap('[data-move=guard]')
  await tap('[data-hint-next]')
  await resume()
  await wait('[data-move=guard][aria-pressed=true]')
  await wait('[data-hint-step="1"]')
  await observeScenes()
  const defended = await choose(1,true)
  assert.deepEqual([defended.health,defended.cloud],[4,4])
  assert.ok((await page.evaluate(() => window.scenes)).includes('block'))
  await tap('[data-turn-next]')
  const hit = await choose(2,true)
  assert.deepEqual([hit.health,hit.cloud],[3,2])
  await resume()
  assert.match(await page.innerText('.report strong'),/芽芽 −1/)
  await tap('[data-turn-next]')
  await observeScenes()
  await choose(3,true,'won')
  assert.ok((await page.evaluate(() => window.scenes)).includes('strike'))
  await resume()
  await wait('[data-scene=won] [data-ending]')
  await tap('[data-epilogue]')
  await tap('[data-storm-home]')
  await wait('[data-storm]')
  const won = await read()
  assert.deepEqual([won.storm.wins,won.storm.turn],[1,null])
  assert.deepEqual([won.coins,won.xp],[before.coins+prize.coins,before.xp+prize.xp])
  assert.deepEqual(won.wallet,before.wallet)
  assert.deepEqual(errors,[])
  console.log('PASS story, points unlock, melody, charms, attack and guard, both endings, resume and first win reward')
} finally { await browser.close() }
