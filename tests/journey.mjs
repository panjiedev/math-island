// Run with the local production preview on 5182. All progress stays in isolated test pages.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {initial,key} from '../src/progress.ts'
import {makeQuestion} from '../src/math.ts'
import {makeFlight} from '../src/balloon.ts'
import {makeEncounter,describe,advance} from '../src/encounters.ts'
const url=new URL(process.argv[2] || 'http://127.0.0.1:5182/')
assert.ok(['localhost','127.0.0.1','[::1]'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})

async function run(width,height,tier,kind){
  const mobile=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,locale:'zh-CN',reducedMotion:'reduce'})
  p.setDefaultTimeout(13000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const act=selector=>mobile?p.locator(selector).tap():p.locator(selector).click()
  const save=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const seedSave=s=>p.evaluate(({k,s})=>localStorage.setItem(k,JSON.stringify(s)),{k:key,s})
  const fit=async()=>{
    const overflow=await p.locator('dialog[open]').evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
    assert.ok(overflow.every(n=>n<=1),'Mini game overflow '+overflow)
  }
  async function help(){
    await p.waitForSelector('[data-event-id]')
    await fit()
    const before=await save()
    const {id,seed}=before.journey.active
    assert.equal(await p.locator('[data-event-id]').getAttribute('data-event-id'),id)
    const board=makeEncounter(id,seed)
    let path=[]
    while(!describe(board,path).solved){
      const {next}=describe(board,path)
      assert.ok(next>=0&&path.length<14)
      await act('[data-event-hint]')
      await act('[data-event-pick="'+next+'"].guided')
      path=advance(board,path,next)
    }
    await p.waitForSelector('[data-payout]')
    const after=await save()
    assert.equal(after.coins,before.coins+25)
    assert.equal(after.xp,before.xp+30)
    assert.equal(after.count,before.count)
    assert.equal(after.journey.active,null)
    assert.equal(after.journey.helped,before.journey.helped+1)
    return id
  }
  try{
    await p.goto(url.href)
    await p.waitForSelector('[data-atlas]')
    if(!mobile){
      await act('[data-journey]')
      assert.equal(await p.locator('[data-mission]:disabled').count(),6)
      await act('[data-mission="1"]')
      await act('[data-go="power"]')
      await act('[data-tower="power"]')
      for(let i=0;i<3;i++){
        const el=p.locator('[data-kind="'+i+'"]')
        const q=makeQuestion('power',i,Number(await el.getAttribute('data-question')))
        await act('[data-choice="'+q.answer+'"]')
        await act('[data-next]')
      }
      await act('[data-book]')
      await act('[data-mission="1"]')
      await p.waitForSelector('[data-payout]')
      assert.equal((await save()).xp,125)
      assert.match(await p.locator('.upgrade').innerText(),/山崖接应/)
      await act('[data-book]')
    }else{
      const prior=initial()
      delete prior.journey
      prior.xp=(tier*2-1)*100
      prior.badges=['dock'];prior.encounter=false;prior.coins=89
      await seedSave(prior)
      await p.reload()
      await act('[data-journey]')
      assert.equal(await p.locator('[data-chapter="1"].ready').count(),1)
    }
    await act('[data-mission="'+tier*2+'"]')
    const flight=p.locator('[data-balloon-tier="'+tier+'"]')
    await flight.waitFor()
    await fit()
    const {solution}=makeFlight(tier,Number(await flight.getAttribute('data-seed')))
    await act('[data-balloon-plus="up"]')
    await act('[data-balloon-fly]')
    await p.waitForSelector('[data-flight-state="retry"]')
    await act('[data-balloon-reset]')
    for(const control of ['up','down']){
      for(let i=0;i<solution[control];i++)await act('[data-balloon-plus="'+control+'"]')
    }
    await act('[data-balloon-fly]')
    await p.waitForSelector('[data-payout]')
    await act('[data-prize-close]')
    await p.reload()
    await p.waitForSelector('[data-atlas]')
    const won=await save()
    assert.equal(won.accessory,['wings','comet','crown'][tier-1])
    assert.ok(won.journey.claimed.includes(tier*2))
    if(!mobile){
      await p.waitForSelector('[data-event]')
      const rolled=(await save()).journey.active
      await act('[data-event]')
      await act('[data-close]')
      await p.reload()
      await p.waitForSelector('[data-event]')
      assert.deepEqual((await save()).journey.active,rolled)
      await act('[data-event]');await act('[data-skip]')
      assert.equal((await save()).coins,won.coins)
      assert.equal((await save()).journey.active,null)
      await act('[aria-label="冒险指南"]')
      await act('[data-events-toggle]')
      await act('[data-close]')
      assert.equal((await save()).journey.enabled,false)
    }
    const fixture=await save()
    fixture.journey.enabled=true
    fixture.journey.active={id:kind,seed:8921}
    fixture.journey.bag=[];fixture.journey.last=kind
    await seedSave(fixture)
    await p.reload()
    await act('[data-event]')
    assert.equal(await help(),kind)
    await act('[data-book]')
    await act('[data-mission="3"]')
    assert.notEqual(await help(),kind)
    await act('[data-book]')
    await act('[data-mission="3"]')
    await p.waitForSelector('[data-payout]')
    assert.ok((await save()).journey.claimed.includes(3))
    assert.deepEqual(errors,[])
    console.log('PASS',width,height,'rescue',tier,kind,'arrival, rewards, saved progress')
  }catch(e){
    console.error(width,height,errors,await p.locator('body').innerText().catch(()=>''))
    throw e
  }finally{await p.close()}
}

try{
  await Promise.all([run(1280,720,1,'whale'),run(390,844,2,'orchard'),run(844,390,3,'cloud')])
}finally{await browser.close()}
