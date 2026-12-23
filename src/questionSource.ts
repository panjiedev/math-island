import {ids, makeQuestion, shortcutStart, type Place, type Question} from './math.ts'

export type Topic = {place:Place; kind:number}

// 影怪口算（kind 3）不参加主岛抽题。
export const topics:Topic[] = ids.flatMap(place => {
  const kinds = [0,1,2]
  if (place==='power') kinds.push(shortcutStart,shortcutStart+1,shortcutStart+2)
  return kinds.map(kind => ({place,kind}))
})

export function isTopic(value:unknown):value is Topic {
  if (!value || typeof value!=='object') return false
  const {place,kind} = value as Partial<Topic>
  return topics.some(t => t.place===place && t.kind===kind)
}

// 相邻回合即使用连续种子也能抽到不同的题型。返回副本，避免改动题库。
export function randomTopic(seed:number):Topic {
  const fraction = (Math.imul(seed,0x9e3779b9) >>> 0) / 4294967296
  return {...topics[Math.floor(fraction*topics.length)]}
}

export function localQuestion(topic:Topic,seed:number):Question {
  if (!isTopic(topic) || !Number.isSafeInteger(seed)) throw new RangeError('无效的出题参数')
  return makeQuestion(topic.place,topic.kind,seed)
}

type Request = {topic:Topic; seed:number; avoid?:readonly string[]; signal?:AbortSignal}
// 可选的生成服务选择同类变式，或为给定的数学关系补充新情境。判分权始终在本地。
export type QuestionProposal = {seed:number; wording?:{text:string; answer:string}}
export type QuestionProvider = (request:{topic:Topic; seed:number; signal:AbortSignal}) => Promise<QuestionProposal>
let source:{provider:QuestionProvider; timeoutMs:number}|undefined

/** 默认完全离线。调用 setQuestionProvider() 可移除适配器。 */
export function setQuestionProvider(provider?:QuestionProvider,timeoutMs=2500) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs<=0 || timeoutMs>2147483647) throw new RangeError('无效的超时时间')
  source = provider ? {provider,timeoutMs} : undefined
}

async function suggestQuestion(topic:Topic,seed:number,signal?:AbortSignal) {
  if (!source) return
  const {provider,timeoutMs} = source
  const controller = new AbortController()
  const cancel = () => controller.abort()
  const timer = setTimeout(cancel,timeoutMs)
  signal?.addEventListener('abort',cancel,{once:true})
  try {
    // 即使适配器忽略取消信号，页面也能在超时后继续本地练习。
    const stopped = new Promise<undefined>(resolve => {
      controller.signal.addEventListener('abort',() => resolve(undefined),{once:true})
    })
    const result = await Promise.race([provider({topic:{...topic},seed,signal:controller.signal}),stopped])
    const n = result?.seed
    if (n!==undefined && Number.isInteger(n) && n>=0 && n<=0xffffffff) return result
  } catch {
    // 适配器不可用时，沿用原始种子。
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort',cancel)
  }
}

const compact = (text:string) => text.normalize('NFKC').replace(/\s+/g,'')
  .replace(/[xX*✕]/g,'×').replace(/[-–]/g,'−').replace(/[/]/g,'÷').replace(/[=？?]+$/,'')

// 只允许改写叙述。校对操作数、运算符和答案，语义与适龄审核仍由未来的服务负责。
function adapted(q:Question, wording:QuestionProposal['wording']){
  if (!wording || wording.answer!==q.answer || typeof wording.text!=='string')return q
  const text=wording.text.trim()
  const tokens=(s:string)=>compact(s).match(/\d+(?:\.\d+)?|[+−×÷():]/g)?.join('|')
  if(text.length<5 || text.length>120 || /[<>\r\n]/.test(text) || tokens(text)!==tokens(q.text))return q
  return {...q,text}
}

export async function drawQuestion({topic,seed,avoid=[],signal}:Request):Promise<{q:Question;seed:number}> {
  signal?.throwIfAborted()
  // topic 可能直接来自错题记录。只拷贝这两个字段，不将原题、孩子的答案或去重列表交给适配器。
  const target = {place:topic.place,kind:topic.kind}
  const first = localQuestion(target,seed)
  const excluded = new Set(avoid.map(compact))
  const duplicate = (q:Question) => excluded.has(compact(q.text)) ||
    !!(q.visual.formula && excluded.has(compact(q.visual.formula)))
  if (source) {
    const suggested = await suggestQuestion(target,seed,signal)
    signal?.throwIfAborted()
    if (suggested!==undefined) {
      const base = localQuestion(target,suggested.seed)
      const q = adapted(base,suggested.wording)
      if (!duplicate(base)&&!duplicate(q)) return {q,seed:suggested.seed}
    }
  }
  // 有些题型的数字组合有限，避免在全部用尽时无限重试。
  for (let i=0;i<256;i++) {
    const actual=i===0?seed:(seed+i)>>>0
    const q = i===0 ? first : localQuestion(target,actual)
    if (!duplicate(q)) return {q,seed:actual}
  }
  throw new RangeError('这组题已经练完，请换一组题再试。')
}

export async function generateQuestion(request:Request):Promise<Question> {
  return (await drawQuestion(request)).q
}
