let ctx:AudioContext|undefined
export function play(type:'correct'|'error'|'win'|'move'|'get'|'hint'|'danger',enabled:boolean) {
  if (!enabled || !window.AudioContext) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state==='suspended') void ctx.resume().catch(()=>{})
    const seq={correct:[660,880],error:[311,247],win:[523,659,784,1046,1318],move:[520,660],get:[932,1244],hint:[440],danger:[277,233,277]}[type]
    seq.forEach((hz,i)=>{
      const c=ctx!,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+i*.105
      o.frequency.value=hz; o.type=type==='error'||type==='danger'?'triangle':'sine'
      g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.088,t+.018)
      g.gain.exponentialRampToValueAtTime(.0001,t+.36)
      o.connect(g).connect(c.destination);o.start(t);o.stop(t+.4)
    })
  } catch { /* Sound is optional. */ }
}
