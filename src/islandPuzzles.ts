export type IslandId='coral'|'ice'|'volcano'
export const sites:Record<IslandId,{name:string;intro:string}[]>={
  coral:[{name:'珍珠贝场',intro:'给珍珠贝配上同样重的砝码。'},{name:'珊瑚小铺',intro:'照着找零小票，找回两件商品。'}],
  ice:[{name:'冰桥',intro:'沿着对称轴，点亮另一半冰面。'},{name:'极光观测站',intro:'根据线索，补全极光统计图。'}],
  volcano:[{name:'矿洞',intro:'找出能恰好装满矿车的矿石堆。'},{name:'锻造工坊',intro:'排列运算符，让熔炉达到目标温度。'}]
}
type Shell={kind:'shell';grams:number[]}
type Shop={kind:'shop';cents:number[];total:number}
type Bridge={kind:'bridge';pattern:number[]}
type Chart={kind:'chart';minutes:number[];mean:number;unit:number}
type Mine={kind:'mine';tons:number[];load:number}
type Forge={kind:'forge';start:number;inputs:number[];target:number;recipe:number[]}
export type IslandPuzzle=Shell|Shop|Bridge|Chart|Mine|Forge
export const symbols=['+','−','×','÷']
export const price=(cents:number)=>(cents/100).toFixed(2)
export const kg=(grams:number)=>(grams/1000).toFixed(2)
export function fire(start:number,value:number,symbol:number){
  return [start+value,start-value,start*value,start/value][symbol]
}
export function heat(board:Forge,picks:number[]){
  return picks.reduce((v,op,i)=>fire(v,board.inputs[i],op),board.start)
}

// 每块符石只用一次。只保留全程为正整数的配方，并排除同一目标的多解。
function recipes(start:number,inputs:number[]){
  const result=new Map<number,number[][]>()
  function walk(path:number[],n:number){
    if(path.length===3){
      const group=result.get(n)??[]
      group.push(path)
      result.set(n,group)
      return
    }
    for(let op=0;op<4;op++){
      if(path.includes(op))continue
      const v=fire(n,inputs[path.length],op)
      if(Number.isInteger(v)&&v>0)walk([...path,op],v)
    }
  }
  walk([],start)
  return Array.from(result).filter(([n,paths])=>n>=100&&n<1000&&paths.length===1&&
    paths[0].includes(2)&&paths[0].includes(3))
}

export function makeIslandPuzzle(id:IslandId,step:0|1,seed:number):IslandPuzzle{
  let state=(seed^Math.imul(step+1,0x9e3779b9))>>>0
  function pick(a:number,b:number){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return a+Math.floor(state/4294967296*(b-a+1))
  }
  function shuffle(values:number[]){
    const copy=[...values]
    for(let i=copy.length-1;i>0;i--){
      const j=pick(0,i)
      ;[copy[i],copy[j]]=[copy[j],copy[i]]
    }
    return copy
  }
  if(id==='coral'){
    if(!step){
      const ones=pick(1,8),tens=pick(1,9)
      const top=shuffle([ones*10,tens*100,tens*100+ones*10])
      const bottom=shuffle(top)
      if(bottom.every((n,i)=>n===top[i]))bottom.push(bottom.shift()!)
      return {kind:'shell',grams:[...top,...bottom]}
    }
    // 两排价格的步长不同，任意两件的总价都不相同。金额始终按分计算。
    const a=pick(481,912),b=pick(911,1225),x=pick(43,71),y=pick(161,233)
    const cents=[...shuffle([a,a+x,a+2*x]),...shuffle([b,b+y,b+2*y])]
    return {kind:'shop',cents,total:cents[pick(0,2)]+cents[pick(3,5)]}
  }
  if(id==='ice'){
    if(!step){
      // 每一行至少一块冰，两侧到中轴线等距。
      const pattern:number[]=[]
      for(let row=0;row<4;row++){
        const cols=shuffle([0,1,2]).slice(0,pick(1,2))
        for(const col of cols)pattern.push(row*3+col)
      }
      return {kind:'bridge',pattern}
    }
    const unit=pick(4,12)
    const values=[[1,2,3],[1,3,5],[2,3,4],[3,4,5]][pick(0,3)]
    const minutes=shuffle(values).map(n=>n*unit)
    return {kind:'chart',minutes,unit,mean:values[1]*unit}
  }
  if(!step){
    const load=pick(16,36)
    const tons=shuffle(Array.from({length:16},(_,i)=>i+10)).slice(0,6)
      .map((n,i)=>n*load+(i<3?0:pick(1,load-1)))
    return {kind:'mine',tons:shuffle(tons),load}
  }
  // 构造一道能整除的步骤，再从全部可解配方中选一组。
  for(let i=0;i<24;i++){
    const factor=pick(12,29),shift=pick(21,97)
    const start=factor*pick(10,26)+(pick(0,1)?shift:-shift)
    const inputs=[shift,factor,pick(11,29)]
    const valid=recipes(start,inputs)
    if(!valid.length)continue
    const [target,paths]=valid[pick(0,valid.length-1)]
    return {kind:'forge',start,inputs,target,recipe:paths[0]}
  }
  return {kind:'forge',start:314,inputs:[26,17,13],target:260,recipe:[0,3,2]}
}

function answer(board:IslandPuzzle):number[]{
  switch(board.kind){
    case 'shell':return [0,1,2].flatMap(i=>[i,board.grams.indexOf(board.grams[i],3)])
    case 'shop':{
      const row=board.cents.slice(0,3).findIndex(x=>board.cents.slice(3).includes(board.total-x))
      return [row,board.cents.indexOf(board.total-board.cents[row],3)]
    }
    case 'bridge':return board.pattern.map(i=>i+2-2*(i%3))
    case 'chart':return [board.minutes[1]/board.unit-1,board.minutes[2]/board.unit+4]
    case 'mine':return board.tons.flatMap((t,i)=>t%board.load===0?[i]:[])
    case 'forge':return board.recipe
  }
}
const limit={shell:6,shop:6,bridge:12,chart:10,mine:6,forge:4}
const lane=(i:number,slots:number)=>Math.floor(i/slots)
export function islandMove(board:IslandPuzzle,picks:number[],i:number){
  const keep=(message='')=>({picks,message})
  const update=(items:number[])=>({picks:items,message:''})
  if(!Number.isInteger(i)||i<0||i>=limit[board.kind])return keep()
  if(board.kind==='shell'){
    const pending=picks.length%2===1
    const last=picks.at(-1)
    if(pending&&last===i)return update(picks.slice(0,-1))
    if(picks.includes(i))return keep()
    if(pending&&last!==undefined){
      if(lane(i,3)===lane(last,3))return update([...picks.slice(0,-1),i])
      if(board.grams[last]!==board.grams[i])return keep('重量不同。1 千克等于 1000 克，再试另一个。')
    }
  }else if(board.kind==='chart'||board.kind==='shop'){
    const count=board.kind==='chart'?5:3
    return update([...picks.filter(n=>lane(n,count)!==lane(i,count)),i])
  }else if(board.kind==='forge'){
    if(picks.length>=3||picks.includes(i))return keep()
    const v=fire(heat(board,picks),board.inputs[picks.length],i)
    if(v<1)return keep('熔炉需要保持温度大于零，试试别的符石。')
    if(!Number.isInteger(v))return keep('这一步除不尽。换一颗符石或撤回上一步。')
  }else if(picks.includes(i))return update(picks.filter(n=>n!==i))
  return update([...picks,i])
}

export function islandView(board:IslandPuzzle,picks:number[]){
  const correct=answer(board)
  const needed=correct.length
  const wrong=picks.find(i=>!correct.includes(i))
  const pending=board.kind==='shell'&&picks.length%2===1?picks.at(-1):undefined
  let next=correct.find(i=>!picks.includes(i))??-1
  if(pending!==undefined&&board.kind==='shell')next=board.grams.findIndex((n,i)=>i!==pending&&n===board.grams[pending])
  if((board.kind==='mine'||board.kind==='bridge')&&wrong!==undefined)next=wrong
  if(board.kind==='forge'){
    next=picks.some((v,i)=>v!==correct[i])?-1:correct[picks.length]??-1
  }
  const solved=picks.length===needed&&(board.kind==='forge'?heat(board,picks)===board.target:wrong===undefined)
  let title='',goal='',note='',hint='',win=''
  switch(board.kind){
    case 'shell':
      title='已配对 '+Math.floor(picks.length/2)+' / 3'
      goal='点上排的珍珠贝和下排的砝码，配成同样重的三对。'
      note='1 千克 = 1000 克。小数点要往哪边移？'
      hint=pending===undefined?'先挑一只发光的珍珠贝。':kg(board.grams[pending])+' 千克 = '+board.grams[pending]+' 克，找到它的搭档。'
      win='三对重量都相同，珍珠贝可以入库啦！'
      break
    case 'shop':{
      title='付 30 元 · 找回 '+price(3000-board.total)+' 元'
      goal='上排买一枚贝壳，下排买一条项链。按小票找回这两件商品。'
      const sum=picks.reduce((a,i)=>a+board.cents[i],0)
      note=picks.length===2?'选了 '+price(sum)+' 元，找回 '+price(3000-sum)+' 元。点同一排换一件。':'已选 '+price(sum)+' 元。先算两件商品一共花了多少钱。'
      hint='一共花了 '+price(board.total)+' 元。试试发光的商品，再算另一件的价格。'
      win='两件共 '+price(board.total)+' 元，找零正好对上啦！'
      break
    }
    case 'bridge':
      title='已铺 '+picks.length+' / '+needed+' 块'
      goal='以虚线为对称轴，点右边的方格，拼出左边的镜像。'
      note='同一行的两块冰，到中间虚线的距离相同。再点可以撤掉。'
      hint=wrong!==undefined?'发光的这块冰在左边没有搭档，点一下撤掉。':'从中线往两边各数 '+(next%3+1)+' 格，补上第 '+(lane(next,3)+1)+' 行。'
      win='冰桥两侧完全对称，通路亮起来了！'
      break
    case 'chart':{
      const [a,b]=board.minutes
      title='每格 '+board.unit+' 分钟'
      goal='三晚平均看到极光 '+board.mean+' 分钟。第二晚比第一晚'+(b>a?'多':'少')+Math.abs(a-b)+' 分钟。点格子补全统计图。'
      note='点第二、三晚对应的高度。先算第二晚，再用三晚总时间减去前两晚。'
      hint=next<5?'第二晚是 '+a+(b>a?' + ':' − ')+Math.abs(a-b)+' = '+b+' 分钟。':'第三晚用 '+board.mean+' × 3 − '+a+' − '+b+' 计算。'
      win='三晚合计 '+board.mean*3+' 分钟，平均 '+board.mean+' 分钟！'
      break
    }
    case 'mine':
      title='每辆矿车装 '+board.load+' 千克'
      goal='每堆单独装车。点出恰好能装满若干车、没有剩余的三堆矿石。'
      note='已选 '+picks.length+' / 3 堆。用每堆质量除以每车装载量，看看有没有余数。'
      if(next>=0){
        const t=board.tons[next]
        hint=t+' ÷ '+board.load+' = '+Math.floor(t/board.load)+(t%board.load?' 余 '+t%board.load+'，撤掉这一堆。':'，这一堆能装满。')
      }
      win='矿车全部装满，向锻造工坊出发！'
      break
    case 'forge':{
      const t=heat(board,picks)
      title='炉温 '+t+' ℃ · 目标 '+board.target+' ℃'
      goal='从左往右逐站调温，选三颗不同的运算符石。每站温度必须是正整数。'
      note=picks.length===3?'温度不对，撤回试试别的顺序。':'第 '+(picks.length+1)+' 站，用当前温度和 '+board.inputs[picks.length]+' 运算。'
      hint=next===-1?'这条路线到不了目标，先撤回一步。':'试试 '+t+' '+symbols[next]+' '+board.inputs[picks.length]+'，再看剩下的符石。'
      win='达到 '+board.target+' ℃，火焰宝剑出炉！'
      break
    }
  }
  return {title,goal,note:solved?win:note,hint,next,solved}
}
