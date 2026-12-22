// Run against a local production preview. Use isolated saves for every viewport.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {key} from '../src/progress.ts'
import {combinations, stones, targetFor} from '../src/treasure.ts'
import {makeVoyage} from '../src/sailing.ts'

const url=new URL(process.argv[2] || 'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined})

async function voyage(width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:'reduce',locale:'zh-CN'})
  page.setDefaultTimeout(9500)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400) errors.push(r.url())})
  const click=async sel=>{
    const el=typeof sel==='string'?page.locator(sel):sel
    return touch?el.tap():el.click()
  }
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  async function resume(id){
    await click('[data-close]')
    await page.reload()
    await click('[data-atlas]')
    await click('[data-find="'+id+'"]')
  }
  const fits=async()=>{
    const overflow=await page.locator('dialog[open]').evaluate(d=>
      [d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    assert.ok(overflow.every(n=>n<=1),'Puzzle requires scrolling at '+width+'px: '+overflow)
  }
  try {
    await page.goto(url.href)
    await page.waitForSelector('[data-atlas]')
    if(touch){
      await click('[data-atlas]')
      await click('[data-find="gem"]')
    }else await click('[data-relic="gem"]')
    const right=combinations(stones(0),targetFor(0))[0]
    const spare=stones(0).findIndex((_,i)=>!right.includes(i))
    const button=i=>'[data-pickup="'+i+'"]'
    const selected=i=>page.waitForSelector(button(i)+'[aria-pressed="true"]')
    for(const i of [spare,right[0],right[1]]){
      await click(touch?button(i):'[data-stone="'+i+'"]')
      await selected(i)
    }
    assert.match(await page.locator('.clue').innerText(),/差一点/)
    await click(button(spare))
    await page.reload()
    await page.waitForSelector('[data-stone]:enabled')
    assert.deepEqual((await save()).adventure.picked,right.slice(0,2))
    await click(button(right[2]))
    await click('[data-forward]')
    for(const round of [0,1]){
      const route=makeVoyage(53,round).routes[0]
      for(const [col,row] of route.entries()){
        const buoy='[data-leg="'+col+'"][data-lane="'+row+'"]:enabled'
        await page.waitForSelector(buoy)
        if(!col) await fits()
        await click(buoy)
      }
      if(round===0){
        await click(page.getByText('下一航次',{exact:true}))
        if(!touch) await resume('ship')
      }
    }
    await click('[data-forward]')
    for(const [stage,turns] of [3,4,6].entries()){
      await page.waitForSelector('[data-mirror-stage="'+(stage+1)+'"]')
      await fits()
      for(let i=0;i<turns;i++){
        await click('[data-mirror-hint]')
        await click('[data-mirror-turn].guided')
      }
      if(stage<2) await click('[data-mirror-next]')
      if(!touch&&stage===1) await resume('mirror')
    }
    await page.waitForSelector('[data-claim]')
    assert.equal((await save()).coins,60)
    if(!touch){
      await page.reload()
      await click('[data-atlas]')
      assert.equal(await page.locator('[data-find]:disabled').count(),3)
    }
    await click('[data-claim]')
    await page.getByText('第 1 次寻宝完成！').waitFor()
    await page.reload()
    await page.waitForSelector('[data-atlas]')
    const s=await save()
    assert.equal(s.adventure.cycle,1)
    assert.deepEqual(s.adventure.keys,[])
    assert.equal(s.coins,140)
    assert.equal(s.xp,125)
    assert.equal(s.accessory,'rainbow')
    assert.equal(s.count,0)
    assert.deepEqual(errors,[])
    console.log('PASS',width+'×'+height,'寻星纠错、续玩、两航次、三阵、开箱、保存')
  }catch(e){
    console.error(width,height,errors,await page.locator('body').innerText().catch(()=>''))
    throw e
  }finally{await page.close()}
}
try{
  await voyage(1280,720,false)
  await voyage(390,844,true)
  await voyage(844,390,true)
}finally{await browser.close()}
