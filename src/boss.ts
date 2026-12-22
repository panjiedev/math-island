export type ZoneId='coral'|'ice'|'volcano'
export const bosses: Record<ZoneId,{name:string; hp:number; move:string}> = {
  coral: {name:'潮汐蟹王', hp:3, move:'双珠破盾'},
  ice: {name:'冰晶雪怪', hp:4, move:'冰晶识破'},
  volcano: {name:'熔岩飞龙', hp:5, move:'两步连击'}
}

type Step = {caption:string; choices:string[]; solution:number[]; hint:string}
type Chart = 'bars'|'triangle'|'garden'|'ice'
export type BossRound = {
  prompt:string
  values:number[]
  stages:Step[]
  chart?:Chart
}
type Pick=(a:number,b:number)=>number
function shuffle<T>(items:T[],pick:Pick) {
  for(let i=items.length-1;i>0;i--){
    const j=pick(0,i)
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
}

// 珍珠以整数分或厘米计量。两组各有一颗干扰珠，比组内的正确珠偏大。
// 两组之间的差距大于干扰量，保证只有一个配对能凑出目标。
function coral(k:number, pick:Pick):BossRound {
  const money=(n:number)=>(n/100).toFixed(2)
  const pair=(total:number,unit:string,hint:string):Step=>{
    const a=Math.floor(total/2)-pick(19,43), b=total-a
    const nums=shuffle([a,b,a+pick(2,15),b+pick(2,15)],pick)
    return {
      caption:'两颗珍珠相加（'+unit+'）',
      choices:nums.map(n=>unit==='元'?money(n):String(n)),
      solution:[nums.indexOf(a),nums.indexOf(b)],hint
    }
  }
  if(k===0){
    const a=pick(113,228)*10+pick(6,9),b=pick(57,145)*10+pick(5,9)
    return {
      prompt:`贝壳项链 ${money(a)} 元，珊瑚手链 ${money(b)} 元。各买一条要付多少元？`,
      values:[a,b],stages:[pair(a+b,'元','把两个价格的小数点对齐，分位相加满 10 向角位进 1。')]
    }
  }
  if(k===1){
    const length=pick(354,823),used=pick(116,217)
    return {
      prompt:`渔网绳原长 ${money(length)} 米，剪下 ${used} 厘米。还剩多少厘米？`,
      values:[length,used],stages:[pair(length-used,'厘米','1 米是 100 厘米。先把米换成厘米，再减去剪掉的长度。')]
    }
  }
  const a=pick(1324,2148),b=pick(705,1435)
  return {
    prompt:`买海螺花了 ${money(a)} 元，买鱼竿花了 ${money(b)} 元。付 50 元，找回多少元？`,
    values:[a,b],stages:[pair(5000-a-b,'元','先算海螺和鱼竿的总价，再从 50.00 元里减掉总价。')]
  }
}

// 一次只改变一条结论。图形或柱状图和所有断言使用同一组已知量。
function ice(k:number,pick:Pick):BossRound {
  const broken=pick(0,2)
  const round=(chart:Chart,values:number[],prompt:string,facts:[string,number,string][],hint:string):BossRound=>{
    const choices=facts.map(([label,n,u],i)=>label+' '+(i===broken?n+pick(1,8):n)+u)
    return {chart,values,prompt,stages:[{caption:'点碎唯一说错的冰晶',choices,solution:[broken],hint}]}
  }
  if(k===0){
    const a=pick(43,56),b=a+pick(8,17)
    return round('triangle',[a,b],'观察三角形冰山，检查三个角。',[
      ['顶角是',180-a-b,'°'],['两个底角之和是',a+b,'°'],['右角比左角大',b-a,'°']
    ],'三角形三个内角共 180°。先求底角之和，再求顶角和两个底角的差。')
  }
  if(k===1){
    const a=pick(23,36),b=pick(12,21),gate=pick(3,8),perim=(a+b)*2
    return round('garden',[a,b,gate],`长方形雪场围栏留出 ${gate} 米宽的门。`,[
      ['雪场周长是',perim,' 米'],['雪场面积是',a*b,' 平方米'],['需用围栏',perim-gate,' 米']
    ],'周长是一条长加一条宽再乘 2，面积是长乘宽。围栏要扣除门宽。')
  }
  if(k===2){
    const avg=pick(90,155),low=pick(23,43),high=pick(24,43)
    return round('bars',shuffle([avg-low,avg+high,avg+low-high],pick),'三天收集的雪晶数（枚）',[
      ['三天合计',3*avg,' 枚'],['日均',avg,' 枚'],['最多比最少多',low+high,' 枚']
    ],'将三根柱子上的数相加，除以 3 求平均数。最高与最低相减求差。')
  }
  const a=pick(24,39),b=pick(13,22)
  return round('ice',[2*(a+b),b],'根据周长与宽，推算长方形冰面大小。',[
    ['长与宽之和是',a+b,' 米'],['长是',a,' 米'],['面积是',a*b,' 平方米']
  ],'先求周长的一半，减去宽得到长。面积等于长乘宽。')
}

function volcano(k:number,pick:Pick):BossRound {
  const step=(caption:string,answer:number,wrong:number[],hint:string):Step=>{
    const nums=Array.from(new Set([answer,...wrong.filter(x=>x>0&&Number.isInteger(x))]))
    for(let d=1;nums.length<3;d++)if(!nums.includes(answer+d))nums.push(answer+d)
    const choices=shuffle(nums.slice(0,3),pick)
    return {caption,choices:choices.map(String),solution:[choices.indexOf(answer)],hint}
  }
  if(k===0){
    const a=pick(123,356),b=pick(12,27),c=pick(251,845),n=a*b
    return {prompt:`每天采 ${a} 块矿石，采了 ${b} 天。运走 ${c} 块后还剩几块？`,values:[a,b,c],stages:[
      step('共采了几块？',n,[n-a,n+100],'用每天的数量乘天数，别漏掉十位上的乘积。'),
      step('剩下几块？',n-c,[n+c,n-c+100],'从采到的矿石总数中减去运走的块数。')
    ]}
  }
  if(k===1){
    const per=pick(13,35),count=pick(16,26),use=pick(6,12),n=per*count
    return {prompt:`${n} 升水均分给 ${count} 个水箱。${use} 个水箱里有多少升？`,values:[n,count,use],stages:[
      step('每箱有多少升？',per,[per+2,per-1],'总水量除以水箱个数，可以用乘法验算。'),
      step(`${use} 箱共有多少升？`,per*use,[per*(use-1),per*use+10],'每箱的水量乘使用的箱数。')
    ]}
  }
  if(k===2){
    const reserve=pick(123,218),per=pick(22,38),n=per*pick(13,22)
    return {prompt:`${n+reserve} 枚能量石，留 ${reserve} 枚备用，其余每包 ${per} 枚。能装几包？`,values:[n+reserve,reserve,per],stages:[
      step('有多少枚可以装包？',n,[n+reserve,n-10],'备用的部分不能装包，要从总数中先减掉。'),
      step('能装几包？',n/per,[n/per+2,n/per-1],'能装包的数量除以每包的数量。')
    ]}
  }
  if(k===3){
    const speed=pick(52,86),hours=pick(2,5),next=pick(32,49),rest=pick(3,7),n=next*rest
    return {prompt:`全程 ${n+speed*hours} 千米，先以每小时 ${speed} 千米行驶 ${hours} 小时。余程每小时 ${next} 千米，还要几小时？`,values:[n+speed*hours,speed,hours,next],stages:[
      step('还剩多少千米？',n,[n+speed,n+10],'先用原速度乘时间，再用全程减去已行路程。'),
      step('还要几小时？',rest,[rest+hours,rest+1],'剩余路程除以新的速度，已经用掉的时间不再算进来。')
    ]}
  }
  const a=pick(25,46),b=pick(12,19),n=a*b
  let cap=pick(24,36)
  while(n%cap===0)cap++
  const full=Math.floor(n/cap)
  return {prompt:`${a} 支队伍，每队 ${b} 人。每船限坐 ${cap} 人，同时撤离至少要几艘船？`,values:[a,b,cap],stages:[
    step('总共有多少人？',n,[n-a,n+b],'每队人数乘队数，先求出所有人的数量。'),
    step('至少要几艘船？',full+1,[full,full+2],'用总人数除以载客量。没坐满一船的队员也需要一艘船。')
  ]}
}

export function makeBossRound(id:ZoneId,seed:number,hits:number):BossRound {
  if(!Number.isInteger(hits)||hits<0||hits>=bosses[id].hp)throw new RangeError('无效的战斗轮次')
  let n=(seed^Math.imul(hits+1,0x45d9f3b))>>>0
  const pick:Pick=(a,b)=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return a+Math.floor(n/4294967296*(b-a+1))
  }
  return {coral,ice,volcano}[id](hits,pick)
}
