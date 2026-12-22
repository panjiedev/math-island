import type {Place} from './math'

export type Point = [number,number]
type Destination = {
  name:string; subject:string; intro:string; label:Point; hit:number[]; path:Point[]; color:string
}
export const locations:Record<Place,Destination> = {
  station: {name:'时光车站',subject:'时间与行程',intro:'海岛列车快出发了，来当一回小站长吧！',label:[461,265],hit:[245,84,675,273],path:[[682,351],[614,323],[539,307],[486,272]],color:'#098787'},
  power: {name:'灯塔电站',subject:'四则运算与运算律',intro:'灯塔需要稳定的能量，帮我调好电路吧！',label:[849,232],hit:[766,0,938,245],path:[[836,322],[833,284],[852,252]],color:'#cf6327'},
  mill: {name:'风车工坊',subject:'多位数乘除法',intro:'今天收了好多麦子，一起算算工坊的产量吧！',label:[1264,270],hit:[1151,27,1403,270],path:[[994,349],[1066,320],[1179,304],[1253,276]],color:'#b87222'},
  shop: {name:'森林商店',subject:'小数的认识与运算',intro:'小店来了新客人，帮忙算一算今天的账单吧！',label:[296,496],hit:[133,290,419,514],path:[[615,433],[561,432],[471,456],[424,462]],color:'#228649'},
  cake: {name:'甜心烘焙屋',subject:'单位换算',intro:'派对马上开始了，准备好烤蛋糕的材料吧！',label:[1418,504],hit:[1253,289,1542,516],path:[[1051,433],[1112,432],[1208,453],[1259,442]],color:'#cf5271'},
  build: {name:'木匠小屋',subject:'图形与测量',intro:'修好木屋的图纸，就能开始搭建新家具啦！',label:[393,723],hit:[222,540,565,742],path:[[677,521],[624,547],[572,587],[538,601]],color:'#1573a9'},
  dock: {name:'补给码头',subject:'装箱与余数',intro:'补给船就要离港，想办法把物资都运走吧！',label:[815,775],hit:[609,630,1075,852],path:[[835,561],[835,595],[828,633]],color:'#007da5'},
  star: {name:'观星台',subject:'统计、平均数与大数',intro:'夜空藏着什么秘密？来读一读观测记录吧！',label:[1308,730],hit:[1142,508,1465,750],path:[[990,516],[1049,555],[1089,592],[1146,620]],color:'#6552ac'}
}
export const order:Place[] = ['shop','mill','dock','station','cake','build','star','power']
export const center:Point=[836,435]
export const W=1672, H=941

