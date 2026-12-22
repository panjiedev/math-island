export type GiftArt = 'sticker'|'kit'|'book'|'gift'
export type Gift = {
  id:number; name:string; cost:number; stock:number; listed:boolean; art:GiftArt
}
type Credential = {salt:string; verifier:string}
export type Resolution = 'delivered'|'refunded'
export type Order = {
  id:number; giftId:number; name:string; cost:number
  status:'pending'|Resolution; created:number; closed:number|null
}
type Entry = {amount:number; reason:string; at:number}
export type Wallet = {
  balance:number; parent:Credential|null
  gifts:Gift[]; orders:Order[]; entries:Entry[]
}

export function newWallet():Wallet {
  return {
    balance:0, parent:null, orders:[], entries:[],
    gifts:[
      {id:1,name:'探险贴纸',cost:30,stock:3,listed:true,art:'sticker'},
      {id:2,name:'文具套装',cost:60,stock:2,listed:true,art:'kit'},
      {id:3,name:'故事绘本',cost:120,stock:1,listed:true,art:'book'}
    ]
  }
}

const natural=(n:unknown):n is number=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0
const positive=(n:unknown):n is number=>natural(n)&&n>0
const label=(name:unknown)=>typeof name==='string'&&name.trim().length>0
const uniqueIds=(items:{id:number}[])=>new Set(items.map(item=>item.id)).size===items.length
const isPin=(pin:string)=>/^[0-9]{6}$/.test(pin)

export function restoreWallet(raw?:Partial<Wallet>):Wallet {
  if(raw===undefined)return newWallet()
  // Never turn a corrupted credential or outstanding request into an empty account.
  if(!raw||!natural(raw.balance)||
    !(raw.parent===null||(raw.parent&&/^[a-f0-9]{32}$/.test(raw.parent.salt)&&/^[a-f0-9]{64}$/.test(raw.parent.verifier)))||
    !Array.isArray(raw.gifts)||!raw.gifts.every(g=>g&&positive(g.id)&&label(g.name)&&positive(g.cost)&&natural(g.stock)
      &&typeof g.listed==='boolean'&&['sticker','kit','book','gift'].includes(g.art))||!uniqueIds(raw.gifts)||
    !Array.isArray(raw.orders)||!raw.orders.every(o=>o&&positive(o.id)&&positive(o.giftId)&&label(o.name)&&positive(o.cost)
      &&natural(o.created)&&(o.status==='pending'?o.closed===null:(o.status==='delivered'||o.status==='refunded')&&natural(o.closed)))||
    !uniqueIds(raw.orders)||!Array.isArray(raw.entries)||!raw.entries.every(e=>e&&Number.isSafeInteger(e.amount)&&label(e.reason)&&natural(e.at)))
    throw Error('兑换记录无法读取')
  const {balance,parent,gifts,orders,entries}=raw
  if((orders.length&&!parent)||orders.some(o=>!gifts.some(g=>g.id===o.giftId)))throw Error('奖品记录不完整')
  return {balance,parent,gifts,orders,entries}
}

function credit(wallet:Wallet,amount:number,reason:string){
  const balance=wallet.balance+amount
  if(!natural(balance))throw Error('积分超出范围')
  wallet.entries.unshift({amount,reason,at:Date.now()})
  wallet.entries.length=Math.min(100,wallet.entries.length)
  wallet.balance=balance
}
export function earnPoints(wallet:Wallet,points:number,reason:string):void{
  if(positive(points)&&label(reason))credit(wallet,points,reason.trim())
}

const nextId=(items:{id:number}[])=>items.reduce((n,i)=>Math.max(n,i.id),0)+1
export const awaiting=(w:Wallet,id:number)=>w.orders.some(o=>o.giftId===id&&o.status==='pending')

export function requestGift(wallet:Wallet,id:number):boolean{
  const gift=wallet.gifts.find(g=>g.id===id)
  if(!wallet.parent||!gift?.listed||gift.stock<=0||wallet.balance<gift.cost||awaiting(wallet,id))return false
  const order:Order={id:nextId(wallet.orders),giftId:id,name:gift.name,cost:gift.cost,status:'pending',created:Date.now(),closed:null}
  credit(wallet,-gift.cost,'申请 · '+gift.name)
  gift.stock--
  wallet.orders.unshift(order)
  return true
}

const hex=(bytes:Uint8Array)=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('')
async function derive(pin:string,salt:string){
  const source=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits'])
  const material=await crypto.subtle.deriveBits({
    name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:600_000,hash:'SHA-256'
  },source,256)
  return {salt,verifier:hex(new Uint8Array(material))}
}
async function newCredential(pin:string){
  return derive(pin,hex(crypto.getRandomValues(new Uint8Array(16))))
}

// Only the local verifier is stored. The unlocked controls live in memory while the parent tab is open.
export type FamilyControls={
  lock:()=>void
  save:(id:number|null,name:string,cost:number,stock:number)=>boolean
  toggle:(id:number)=>boolean
  resolve:(id:number,outcome:Resolution)=>boolean
  changePin:(pin:string)=>Promise<boolean>
}
export async function accessFamily(wallet:Wallet,pin:string,setup:boolean,stillHere=()=>true):Promise<FamilyControls|null>{
  if(!isPin(pin)||setup!==!wallet.parent)return null
  const previous=wallet.parent
  const candidate=previous?await derive(pin,previous.salt):await newCredential(pin)
  if(!stillHere()||wallet.parent!==previous||(previous&&candidate.verifier!==previous.verifier))return null
  if(!previous)wallet.parent=candidate
  let credential=wallet.parent
  let locked=false
  function active(){return !locked&&wallet.parent===credential}
  return {
    lock(){locked=true},
    save(id,name,cost,stock){
      if(!active()||!label(name)||name.trim().length>16||!positive(cost)||cost>9999||!natural(stock)||stock>999)return false
      const draft={name:name.trim(),cost,stock}
      if(id===null){
        wallet.gifts.push({...draft,id:nextId(wallet.gifts),listed:true,art:'gift'})
        return true
      }
      const gift=wallet.gifts.find(g=>g.id===id)
      if(!gift||awaiting(wallet,id))return false
      Object.assign(gift,draft)
      return true
    },
    toggle(id){
      const gift=wallet.gifts.find(g=>g.id===id)
      if(!active()||!gift)return false
      gift.listed=!gift.listed
      return true
    },
    resolve(id,outcome){
      const order=wallet.orders.find(o=>o.id===id)
      if(!active()||order?.status!=='pending'||(outcome!=='delivered'&&outcome!=='refunded'))return false
      const gift=wallet.gifts.find(g=>g.id===order.giftId)
      if(!gift)return false
      if(outcome==='refunded'){
        credit(wallet,order.cost,'退回 · '+order.name)
        gift.stock++
      }
      order.status=outcome
      order.closed=Date.now()
      return true
    },
    async changePin(next){
      if(!active()||!isPin(next))return false
      const fresh=await newCredential(next)
      if(!active())return false
      wallet.parent=fresh
      credential=wallet.parent
      return true
    }
  }
}
