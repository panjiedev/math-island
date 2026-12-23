import Phaser from 'phaser'
import { locations, center, W, H, order, type Point } from './places'
import type {Place} from './math'
import {pickups, relics, relicData, type WalkTarget, type Expedition} from './treasure'
import {courses,type Course} from './cloudCourse'

const len=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1])
const routes=order.map(id=>[center,...locations[id].path])
const start:Point=[836,466]
const scaleDist=(a:Point,b:Point,d:number):Point=>{
  const k=Math.min(1,d/(len(a,b)||1))
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
}
// The plaza and eight lanes share a central junction. Project pointer destinations
// onto them so a child can tap either a building or the path beside it.
function project(p:Point) {
  const n=Math.hypot((p[0]-center[0])/218,(p[1]-center[1])/140)
  const plaza:Point=n<=1?p:[center[0]+(p[0]-center[0])/n,center[1]+(p[1]-center[1])/n]
  let best={pt:plaza,road:-1,seg:0,d:len(p,plaza)}
  routes.forEach((path,i)=>path.slice(1).forEach((b,j)=>{
    const a=path[j],dx=b[0]-a[0],dy=b[1]-a[1]
    const k=Phaser.Math.Clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy),0,1)
    const pt:Point=[a[0]+k*dx,a[1]+k*dy]
    const d=len(p,pt)
    if(d<best.d) best={pt,road:i,seg:j,d}
  }))
  return best
}
function route(from:Point,to:Point):Point[] {
  const a=project(from),b=project(to)
  if(a.road===b.road) {
    if(a.road===-1||a.seg===b.seg) return [b.pt]
    const path=routes[a.road].slice(Math.min(a.seg,b.seg)+1,Math.max(a.seg,b.seg)+1)
    return [...(a.seg>b.seg?path.reverse():path),b.pt]
  }
  const out=a.road===-1?[]:routes[a.road].slice(1,a.seg+1).reverse()
  const into=b.road===-1?[]:routes[b.road].slice(1,b.seg+1)
  return [...out,...into,b.pt]
}

type Hooks = {
  paused:()=>boolean; chase:()=>boolean; completed:()=>boolean; costume:()=>number; petLevel:()=>number
  petHat:()=>Course|'none'
  focus:(x:number)=>void; onReady:()=>void; arrive:(id:Place)=>void; onShade:()=>void;
  moving:(id:Place|null)=>void; caught:()=>void
  expedition:()=>Expedition; visit:(t:WalkTarget)=>void
}
export class Island extends Phaser.Scene {
  constructor(private hooks:Hooks){super('island')}
  pos:Point=[...start]
  private goal:Place|null=null
  private seek:WalkTarget|null=null
  private lastTouch:WalkTarget|null=null
  private steps:Point[]=[]
  private pressed=new Set<string>()
  private boy!:Phaser.GameObjects.Image
  private pet!:Phaser.GameObjects.Image
  private petHat!:Phaser.GameObjects.Image
  private shade!:Phaser.GameObjects.Image
  private petPos:Point=[915,455]
  private ghostPos:Point=[649,420]
  private ink!:Phaser.GameObjects.Graphics
  private fx!:Phaser.GameObjects.Graphics
  private dust:{x:number;y:number;t:number}[]=[]
  private clock=0
  private cooldown=18
  private chaseTime=0
  private lastStep=0
  private down=(e:KeyboardEvent)=>{
    if(this.hooks.paused()||e.altKey||e.ctrlKey||e.metaKey)return
    if(['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyA','KeyD','KeyW','KeyS','ShiftLeft','ShiftRight'].includes(e.code)){
      e.preventDefault()
      this.pressed.add(e.code)
    }
  }
  private up=(e:KeyboardEvent)=>this.pressed.delete(e.code)
  private blur=()=>this.pressed.clear()
  preload(){
    for(const key of ['hero','pet','shade',...courses.map(id=>'hat-'+id)]) {
      this.load.svg(key,'./art/'+key+'.svg',{width:180,height:180})
    }
  }
  create(){
    this.ink=this.add.graphics()
    this.boy=this.add.image(...this.pos,'hero').setOrigin(.5,.92)
    this.pet=this.add.image(...this.petPos,'pet')
    this.petHat=this.add.image(...this.petPos,'hat-'+courses[0]).setVisible(false)
    this.shade=this.add.image(...this.ghostPos,'shade').setVisible(false)
    this.fx=this.add.graphics()
    window.addEventListener('keydown',this.down)
    window.addEventListener('keyup',this.up)
    window.addEventListener('blur',this.blur)
    this.events.once('shutdown',()=>{
      window.removeEventListener('keydown',this.down)
      window.removeEventListener('keyup',this.up)
      window.removeEventListener('blur',this.blur)
    })
    this.hooks.onReady()
  }
  find(t:WalkTarget){
    this.goal=null;this.hooks.moving(null)
    this.seek=t
    this.steps=route(this.pos,typeof t==='number'?pickups[t]:relicData[t].gate)
  }
  travel(id:Place){
    this.seek=null
    this.goal=id; this.steps=route(this.pos,locations[id].path.at(-1)!)
    this.hooks.moving(id)
  }
  walk(p:Point){
    const id=order.find(k=>{const [a,b,c,d]=locations[k].hit;return p[0]>=a&&p[0]<=c&&p[1]>=b&&p[1]<=d})
    const hunt=this.hooks.expedition().hunting
    if(hunt){
      const i=pickups.findIndex(pick=>len(p,pick)<62)
      if(i>=0){this.find(i);return}
    }
    if(id&&!hunt){this.travel(id);return}
    this.seek=null
    if(this.chaseTime>0&&len(p,this.ghostPos)<54){this.challenge();return}
    this.goal=null
    this.hooks.moving(null)
    this.steps=route(this.pos,p)
  }
  home(){
    this.seek=null
    this.goal=null;this.hooks.moving(null)
    this.steps=route(this.pos,start)
  }
  private challenge(){
    this.chaseTime=0;this.cooldown=65;this.shade.visible=false
    this.hooks.caught()
  }
  private manual(dx:number,dy:number,d:number){
    this.steps=[];this.seek=null
    if(this.goal){this.goal=null;this.hooks.moving(null)}
    const mag=Math.hypot(dx,dy)
    const want:Point=[this.pos[0]+dx*d/mag,this.pos[1]+dy*d/mag]
    const lane=project(want)
    this.pos=lane.d<26?want:scaleDist(lane.pt,want,26)
    const e=this.hooks.expedition()
    const targets:WalkTarget[]=e.hunting?pickups.map((_,i)=>i):relics.filter(k=>!e.keys.includes(k))
    const hit=targets.find(t=>len(this.pos,typeof t==='number'?pickups[t]:relicData[t].gate)<35)
    if(hit!==undefined&&hit!==this.lastTouch){
      this.lastTouch=hit;this.pressed.clear();this.hooks.visit(hit);return
    }
    if(hit===undefined)this.lastTouch=null
    if(e.hunting)return
    const near=order.find(k=>len(this.pos,locations[k].path.at(-1)!)<42)
    if(near){this.pressed.clear();this.hooks.arrive(near)}
  }
  update(_time:number,elapsed:number) {
    if(this.hooks.paused()){this.pressed.clear();return}
    const dt=Math.min(elapsed,50)/1000
    this.clock+=dt
    const t=this.clock
    const old=this.pos
    const key=(a:string,b:string)=>+(this.pressed.has(a)||this.pressed.has(b))
    const dx=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
    const dy=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')
    if(dx||dy) this.manual(dx,dy,dt*(key('ShiftLeft','ShiftRight')?535:315))
    else if(this.steps.length){
      let remaining=dt*575
      while(this.steps.length && remaining>0){
        const next=this.steps[0],d=len(this.pos,next)
        this.pos=scaleDist(this.pos,next,remaining)
        if(d<=remaining)this.steps.shift()
        remaining-=d
      }
      if(!this.steps.length && this.seek!==null){
        const t=this.seek; this.seek=null;this.lastTouch=t;this.hooks.visit(t)
      }
      if(!this.steps.length && this.goal){
        const id=this.goal;this.goal=null
        this.hooks.moving(null);this.hooks.arrive(id)
      }
    }
    const [x,y]=this.pos,walk=len(old,this.pos)>.05
    if(walk){
      this.hooks.focus(x)
      if(Math.abs(x-old[0])>.12)this.boy.setFlipX(x<old[0])
      if(t-this.lastStep>.095){this.lastStep=t;this.dust.push({x,y,t})}
    }
    const g=this.ink.clear(),fx=this.fx.clear()
    this.dust=this.dust.filter(p=>t-p.t<.4)
    for(const p of this.dust)g.fillStyle(0xfff3c5,.65-(t-p.t)*1.5).fillCircle(p.x,p.y+2,5+(t-p.t)*14)
    if(this.steps.length) {
      let last=this.pos
      for(const next of this.steps){
        for(let j=15;j<len(last,next);j+=26)g.fillStyle(0xfffbde,.9).fillCircle(...scaleDist(last,next,j),5)
        last=next
      }
      g.lineStyle(4,0xffffff,.8).strokeEllipse(...last,70+6*Math.sin(10*t),30)
    }
    const bounce=walk?Math.abs(Math.sin(t*15))*10:Math.sin(t*3)*2
    const costume=this.hooks.costume()
    if(costume){
      if(costume===4){
        const hues=[0xff7566,0xffd534,0x40e9a2,0x43c7ff,0xc282ff]
        for(let k=0;k<15;k++){
          const angle=k*2*Math.PI/15+t*1.6
          g.fillStyle(hues[k%5],.98).fillEllipse(x+56*Math.cos(angle),y+22*Math.sin(angle),13,9)
        }
        for(const [j,p] of this.dust.entries())g.fillStyle(hues[j%5],.86).fillCircle(p.x,p.y+3,10-(t-p.t)*15)
      } else if(costume===5){
        // 羽翼在角色背后展开，走动时加快拍动。
        const lift=7*Math.sin(t*(walk?14:5))
        for(const side of [-1,1])for(let j=0;j<3;j++){
          const wing=[{x:x+side*24,y:y-34+j*4},
            {x:x+side*(81-j*7),y:y-70+lift+j*18},
            {x:x+side*(76-j*6),y:y-50+lift+j*15},
            {x:x+side*(60-j*4),y:y-34+j*12},
            {x:x+side*32,y:y-22+j*4}]
          g.lineStyle(6,0x08587f).strokePoints(wing,true)
          g.fillStyle([0xfffee1,0x92fcff,0x40d6f5][j]).fillPoints(wing,true)
        }
      } else if(costume===6){
        for(const p of this.dust){
          const a=(t-p.t)/.4
          g.fillStyle(0xa364f3,1-a).fillCircle(p.x,p.y,14-10*a)
          g.fillStyle(0xffdbf1,1-a).fillCircle(p.x,p.y,8-6*a)
        }
        for(let j=0;j<11;j++){
          const a=t*3.2-j*.16
          const spark=Math.max(2,8-j*.65)
          g.fillStyle(j===0?0xffef88:0xe998ff,1-j*.07).fillCircle(x+63*Math.cos(a),y-8+20*Math.sin(a),spark)
        }
      } else if(costume===7){
        g.lineStyle(5,0xffc743).strokeEllipse(x,y+1,106,34)
      } else g.lineStyle(6,[0,0x13cee1,0xc086ff,0xffc528][costume],.9).strokeEllipse(x,y,112,45)
      for(let i=0;i<6;i++)fx.fillStyle(0xfffcbb,.9).fillCircle(x+54*Math.cos(i*1.047+t*2),y-20+22*Math.sin(i*1.047+t*2)-15*Math.sin(t*3+i),3)
    }
    g.fillStyle(0x49331c,.25).fillEllipse(x,y+3,78,25)
    this.boy.setDisplaySize(104,104).setPosition(x,y-bounce).setAngle(walk?Math.sin(t*15)*6:0)
    if(costume===7){
      const cy=y-92-bounce
      const crown=[[-21,2],[-26,-23],[-11,-13],[0,-32],[11,-13],[26,-23],[21,2]].map(([dx,dy])=>({x:x+dx,y:cy+dy}))
      fx.lineStyle(6,0x713512).strokePoints(crown,true).fillStyle(0xffcb23).fillPoints(crown,true)
      fx.lineStyle(4,0xfff294).lineBetween(x-19,cy-4,x+19,cy-4)
      fx.fillStyle(0xe74046).fillCircle(x,cy-10,5)
      for(const i of [1,3,5])fx.fillStyle(0xffeb88).fillCircle(crown[i].x,crown[i].y,4)
    } else fx.fillStyle(0x513521,1).fillTriangle(x-11,y-115-bounce,x+11,y-115-bounce,x,y-101-bounce)
      .fillStyle(0xffdc36,1).fillTriangle(x-8,y-114-bounce,x+8,y-114-bounce,x,y-105-bounce)
    const petTarget:Point=[x+(this.boy.flipX?86:-86),y-42]
    this.petPos=scaleDist(this.petPos,petTarget,Math.min(1,dt*7)*len(this.petPos,petTarget))
    const [px,py]=this.petPos,ps=68+this.hooks.petLevel()*3
    g.fillStyle(0x49331c,.17).fillEllipse(px,py+42,ps*.75,16)
    this.pet.setDisplaySize(ps,ps).setPosition(px,py+Math.sin(4*t)*6).setFlipX(px>x)
    const hat=this.hooks.petHat()
    this.petHat.setVisible(hat!=='none')
    if(hat!=='none'){
      if(this.petHat.texture.key!=='hat-'+hat)this.petHat.setTexture('hat-'+hat)
      this.petHat.setDisplaySize(ps,ps).setPosition(px,this.pet.y).setFlipX(this.pet.flipX)
    }
    if(this.hooks.chase()){
      this.cooldown-=dt
      if(this.cooldown<=0 && !this.steps.length && this.chaseTime===0 && !this.hooks.paused()){
        this.ghostPos=x<836?[1035,432]:[636,432]
        this.chaseTime=11;this.hooks.onShade()
      }
      if(this.chaseTime>0) {
        this.chaseTime=Math.max(this.chaseTime-dt,0)
        this.ghostPos=scaleDist(this.ghostPos,this.pos,dt*85)
        this.shade.setVisible(true).setDisplaySize(82,82).setPosition(this.ghostPos[0],this.ghostPos[1]-30+Math.sin(t*5)*5)
        if(this.chaseTime===0){this.shade.visible=false;this.cooldown=45}
        else if(!this.steps.length&&!this.hooks.paused()&&len(this.pos,this.ghostPos)<48)this.challenge()
      }
    } else {this.chaseTime=0;this.shade.visible=false}
    // Sparkles travel over the waves, bright motes over the eight footpaths.
    for(let i=0;i<47;i++){
      const a=(i*317+69)%W,b=i%2===0?H-5-(i*31)%65:25+(i*57)%36
      const r=Math.sin(t*2.5+i*13.29)
      if(r<.45|| (b<100&&a>135&&a<1500))continue
      fx.fillStyle(0xfffee9,r*.94).fillEllipse(a,b,4,r*20).fillEllipse(a,b,r*18,4)
    }
    if(this.hooks.completed()){
      for(let k=0;k<3;k++)fx.fillStyle(0xffef84,.21).fillCircle(841,67,25+17*k+Math.sin(t*3)*7)
      fx.fillStyle(0xfffaad,.29).fillTriangle(841,65,841+Math.cos(t*1.6)*510,15,841+Math.cos(t*1.6)*510,121)
    }
  }
}
export function runIsland(parent:HTMLElement,scene:Island){
  return new Phaser.Game({type:Phaser.CANVAS,parent,width:W,height:H,scene:[scene],transparent:true,
    banner:false,audio:{noAudio:true},input:{mouse:false,touch:false,keyboard:false},fps:{target:60}})
}
