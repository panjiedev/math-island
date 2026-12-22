export const eventIds = ['whale','orchard','cloud'] as const
export type EventId = typeof eventIds[number]
export const eventInfo:Record<EventId,{name:string;intro:string}> = {
  whale:{name:'鲸歌回响',intro:'按小数大小戳破泡泡，唤醒小鲸鱼。'},
  orchard:{name:'果园均分',intro:'把刚摘下的苹果平均分给三个果筐。'},
  cloud:{name:'风筝乘风',intro:'排好风卡，让风筝飞到指定高度。'}
}

type Bubbles = {id:'whale'; cents:number[]; order:number[]}
type Baskets = {id:'orchard'; counts:number[]; size:number; mean:number}
type Wind = {symbol:'+'|'−'|'×'; value:number}
type Kite = {id:'cloud'; start:number; goal:number; cards:Wind[]; order:number[]}
type Board = Bubbles | Baskets | Kite

export function blow(height:number,card:Wind){
  if(card.symbol==='+')return height+card.value
  if(card.symbol==='−')return height-card.value
  return height*card.value
}

export function makeEncounter(id:EventId,seed:number):Board{
  let state = seed >>> 0
  const pick = (lo:number,hi:number)=>{
    state = (Math.imul(state,1664525)+1013904223)>>>0
    return lo+Math.floor(state/4294967296*(hi-lo+1))
  }
  function shuffle<T>(a:T[]){
    for(let i=a.length-1;i>0;i--){
      const j = pick(0,i)
      ;[a[i],a[j]]=[a[j],a[i]]
    }
    return a
  }
  if(id==='whale'){
    // 用整数表示百分之一，穿插一位和两位小数，刻意考查末尾补零。
    const base = pick(1,9)*100, mid = base+pick(3,7)*10
    const cents = shuffle([base+pick(1,9), mid-pick(1,9), mid, mid+pick(1,9), base+pick(81,99)])
    if(cents.every((c,i)=>!i||c>cents[i-1])) cents.reverse()
    const order = cents.map((_,i)=>i).sort((a,b)=>cents[a]-cents[b])
    return {id,cents,order}
  }
  if(id==='orchard'){
    // 正负差均是每次搬运数量的整数倍，最短解只需搬运三到五次。
    const size = [6,8,12,15][pick(0,3)]
    const mean = size*pick(11,19)+pick(1,size-1)
    const first = pick(1,2), second = pick(2,3), sign = pick(0,1)?1:-1
    const counts = shuffle([first,second,-first-second]).map(v=>mean+v*size*sign)
    return {id,size,mean,counts}
  }
  // 加减相邻时可以交换顺序。把乘法夹在中间，并让增减量不同，保证唯一解。
  const start = pick(45,82)
  const add:Wind={symbol:'+',value:pick(21,39)}
  const sub:Wind={symbol:'−',value:pick(11,19)}
  const mul:Wind={symbol:'×',value:pick(3,7)}
  const route = pick(0,1)?[add,mul,sub]:[sub,mul,add]
  const cards = shuffle([add,mul,sub])
  const order = route.map(c=>cards.indexOf(c))
  const goal = route.reduce(blow,start)
  return {id,start,goal,cards,order}
}

export function fruitCounts(board:Baskets,path:number[]){
  const values = board.counts.slice()
  for(let i=1;i<path.length;i+=2){
    values[path[i-1]]-=board.size
    values[path[i]]+=board.size
  }
  return values
}

type View = {
  labels:string[]
  goal:string
  status:string
  message:string
  hint:string
  // -1 指向撤回按钮。已过关时不再需要提示或操作。
  next:number
  solved:boolean
}
export const decimal = (n:number)=>String(n/100)

export function describe(board:Board,path:number[]):View{
  if(board.id==='whale'){
    const solved = path.length===board.cents.length
    const next = board.order[path.length]??-1
    const labels = board.cents.map(decimal)
    return {
      goal:'从小到大点破泡泡，帮小鲸鱼唱出旋律。',
      labels,next,solved,
      status:'已唱 '+path.length+' / '+board.cents.length+' 个音符',
      message:solved?'小鲸鱼醒来啦！':path.length?'已唱 '+path.map(i=>labels[i]).join(' ＜ '):'小数点对齐后，从高位到低位依次比较。',
      hint:solved?'':'剩下的数中，'+labels[next]+' 最小。'
    }
  }
  if(board.id==='orchard'){
    const counts = fruitCounts(board,path)
    const solved = counts.every(n=>n===board.mean)
    const most = counts.indexOf(Math.max(...counts))
    const least = counts.indexOf(Math.min(...counts))
    const source = path.length%2?path[path.length-1]:undefined
    const switchSource = source!==undefined && counts[source]<=board.mean
    const next = source===undefined?most:switchSource?source:least
    const guide = source===undefined?'从第 '+(most+1)+' 筐取。':switchSource?'再点原筐，换一筐取。':'移到第 '+(least+1)+' 筐。'
    return {
      labels:counts.map(String),next,solved,
      goal:'先点多的筐，再点少的筐。每次移 '+board.size+' 个，让三筐一样多。',
      status:'共 '+board.mean*3+' 个苹果',
      message:solved?'每筐正好 '+board.mean+' 个苹果！':source===undefined?'把三个数的和除以 3，算算每筐应该有多少个。':'已选第 '+(source+1)+' 筐，点另一筐放入苹果，点原筐取消。',
      hint:board.mean*3+' ÷ 3 = '+board.mean+'，'+guide
    }
  }
  const labels = board.cards.map(c=>c.symbol+c.value)
  const height = path.map(i=>board.cards[i]).reduce(blow,board.start)
  const solved = path.length===3 && height===board.goal
  const wrong = path.some((v,i)=>v!==board.order[i])
  const next = wrong?-1:board.order[path.length]??-1
  const trail = path.map(i=>labels[i]).join(' → ')
  return {
    labels,next,solved,
    goal:'每张风卡用一次，按点击顺序改变高度。',
    status:'现在 '+height+' 米　目标 '+board.goal+' 米',
    message:solved?'风筝飞到目标高度啦！':path.length===3?'比目标'+(height>board.goal?'高了 ':'低了 ')+Math.abs(height-board.goal)+' 米，撤回或重来试试。':path.length?'从 '+board.start+' 米出发，已用 '+trail:'先加减再乘，和先乘再加减，结果有什么不同？',
    hint:next===-1?'这个顺序到不了目标，先撤回一步。':'试试 '+labels[next]+' 这张风卡，高度会变成 '+blow(height,board.cards[next])+' 米。'
  }
}

// path 是有效点击记录。连续两次点同一筐取消选择，不扣水果。
export function advance(board:Board,path:number[],i:number){
  const current=describe(board,path)
  if(current.solved || !Number.isInteger(i) || i<0 || i>=current.labels.length) return path
  if(board.id==='whale' && current.next!==i) return path
  if(board.id==='cloud' && path.includes(i))return path
  if(board.id==='orchard'){
    if(path.length%2 && path.at(-1)===i)return path.slice(0,-1)
    if(path.length%2===0 && Number(current.labels[i])<board.size)return path
  }
  return [...path,i]
}
