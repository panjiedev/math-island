// Local isolated browser profiles only. Test gifts and PINs never touch a real player profile.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {key,initial} from '../src/progress.ts'
import {bosses,makeBossRound} from '../src/boss.ts'
import {makeIslandPuzzle,islandView,islandMove} from '../src/islandPuzzles.ts'
import {shores} from '../src/ocean.ts'
const url=new URL(process.argv[2]||'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
async function run(id,width,height){
  const touch=width<1000
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'zh-CN',reducedMotion:'reduce'})
  const errors=[]
  page.setDefaultTimeout(10500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const click=sel=>touch?page.locator(sel).tap():page.locator(sel).click()
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const fit=async()=>{
    const overflow=await page.locator('dialog[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    assert.ok(overflow.every(n=>n<=1),'Puzzle overflow '+overflow)
  }
  async function site(n){
    const el=page.locator('[data-site-step="'+n+'"]')
    await el.waitFor()
    await fit()
    const board=makeIslandPuzzle(id,n,Number(await el.getAttribute('data-site-seed')))
    let path=[]
    while(!islandView(board,path).solved){
      const idx=islandView(board,path).next
      assert.ok(idx>=0&&path.length<=12)
      await click('[data-island-hint]')
      await click('[data-island-pick="'+idx+'"].guided')
      path=islandMove(board,path,idx).picks
    }
    await page.waitForSelector('[data-onward]')
    assert.equal((await save()).ocean.areas[id].done[n],true)
    await click('[data-onward]')
  }
  async function shop(){
    const pin='342917'
    const balance=shores[id].points
    await click('[data-cash]')
    assert.equal(Number(await page.locator('[data-balance]').innerText()),balance)
    assert.equal(await page.locator('[data-redeem="1"]').isDisabled(),true)
    async function parent(first=false){
      await click('[data-parent]')
      await page.fill('[data-pin]',pin)
      if(first)await page.fill('[data-pin-repeat]',pin)
      await click('[data-unlock]')
      await page.waitForSelector('[data-lock]')
    }
    await parent(true)
    await click('[data-add-gift]')
    await page.fill('[data-gift-name]','彩色铅笔')
    await page.fill('[data-gift-cost]','15')
    await page.fill('[data-gift-stock]','3')
    await click('[data-save-gift]')
    await click('[data-lock]')
    for(const [op,num] of [['refund',1],['deliver',2]]){
      await click('[data-redeem="4"]')
      await click('[data-request]')
      assert.equal((await save()).wallet.balance,balance-15)
      await page.reload()
      await click('[data-land-shop]')
      await parent()
      await click('[data-'+op+'="'+num+'"]')
      await click('[data-resolve]')
      await click('[data-lock]')
      const w=(await save()).wallet
      assert.equal(w.balance,op==='refund'?balance:balance-15)
      assert.equal(w.gifts[3].stock,op==='refund'?3:2)
      assert.equal(w.orders[0].status,op==='refund'?'refunded':'delivered')
    }
    await click('[data-world-close]')
  }
  try{
    await page.goto(url.href)
    await click('[data-ocean]')
    assert.equal(await page.locator('[data-zone]:disabled').count(),3)
    const old=initial()
    delete old.wallet;delete old.ocean
    old.xp=(shores[id].level-1)*100
    await page.evaluate(({k,old})=>localStorage.setItem(k,JSON.stringify(old)),{k:key,old})
    await page.reload()
    await click('[data-ocean]')
    await click('[data-zone="'+id+'"]')
    await click('[data-guardian]')
    assert.equal(await page.locator('[data-boss]').count(),0)
    await click(touch?'[data-route="0"]':'[data-site="0"]')
    await site(0)
    await site(1)
    for(let hit=0;hit<bosses[id].hp;hit++){
      const el=page.locator('[data-boss="'+id+'"][data-hits="'+hit+'"]')
      await el.waitFor()
      if(hit===1){
        await page.reload()
        await click('[data-route="2"]')
        await el.waitFor()
      }
      await fit()
      const round=makeBossRound(id,Number(await el.getAttribute('data-seed')),hit)
      for(const [stage,task] of round.stages.entries()){
        await page.waitForSelector('[data-boss-stage="'+stage+'"]')
        if(hit===0&&stage===0){
          const wrong=task.choices.findIndex((_,i)=>!task.solution.includes(i))
          await click('[data-boss-choice="'+wrong+'"]')
          if(task.solution.length===2)await click('[data-boss-choice="'+task.solution[0]+'"]')
          assert.equal((await save()).ocean.areas[id].hits,0)
        }
        for(const i of task.solution)await click('[data-boss-choice="'+i+'"]')
      }
    }
    await page.waitForSelector('[data-victory]')
    const s=await save()
    assert.equal(s.ocean.areas[id].clears,1)
    assert.equal(s.wallet.balance,shores[id].points)
    assert.equal(s.count,0)
    if(id==='coral')await shop()
    else await click('[data-world-close]')
    await click('[data-again]')
    await click('[data-repeat]')
    await click('[data-home]')
    await page.waitForSelector('[data-atlas]')
    const r=await save()
    assert.equal(r.ocean.here,null)
    assert.equal(r.ocean.areas[id].clears,1)
    assert.deepEqual(r.ocean.areas[id].done,[false,false])
    assert.deepEqual(errors,[])
    console.log('PASS',id,width,height,'unlock, two quests, boss, reload, points, replay'+(id==='coral'?', family rewards':''))
  }catch(e){
    console.error(id,errors,(await page.locator('body').innerText().catch(()=>'' )).slice(-650))
    throw e
  }finally{await page.close()}
}
try{
  const results=await Promise.allSettled([run('coral',390,844),run('ice',844,390),run('volcano',1280,720)])
  for(const r of results)if(r.status==='rejected')throw r.reason
}finally{await browser.close()}
