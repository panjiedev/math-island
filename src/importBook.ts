import {localQuestion, topics, type Topic} from './questionSource.ts'

type Fields = {skill:string; text:string; answer:string; first:string}
export type ImportedMistake = Topic & Fields & {id:string}
export type ImportRow = Fields & {line:number; error?:string}

export const limits = {total:200, rows:50, bytes:128*1024, text:300, answer:80}
export const sampleCsv = [
  '知识点,原题,正确答案,孩子答案',
  '乘法拆整,36 × 98,3528,3564',
  '平均数,三天分别读了 12、18、21 页，平均每天读多少页？,17 页,'
].join('\r\n')

// 与本地出题器共用知识点，导入表中无需填写地点、编号或内部标识。
export const skills = topics.map(t => {
  const {skill, text} = localQuestion(t, 48)
  return {...t, skill, example:text}
})
const findSkill = (name:string) => skills.find(s => s.skill===name)
const normalize = (s:string) => s.normalize('NFKC').replace(/\s/g,'').replace(/[*✕]/g,'×').replace(/[−–]/g,'-')

// 只为没有手选知识点的题推荐。没有把握时请家长选择，预览中可以逐题改选。
const clues: [RegExp,string][] = [
  [/平均每|平均数|求平均/,'平均数'],
  [/条形图|统计图/,'条形统计图'],
  [/个万|万位|万级/,'大数的组成与更新'],
  [/三角形|内角和/,'三角形内角和'],
  [/面积/,'已知周长求面积'],
  [/周长|篱笆|围栏/,'周长与门宽'],
  [/剩下.*(分装|袋)|试吃/,'预留后分装'],
  [/千克|公斤|吨|克.*克/,'小数质量换算'],
  [/厘米|分米|毫米/,'长度换算与应用'],
  [/找回|找零|找给/,'购物找零'],
  [/比大小|最便宜|最少要.*元/,'小数比较与选购'],
  [/\d\.\d+.*\+|\+.*\d\.\d+/,'小数进位加法'],
  [/停车|到站|中途.*停/,'实际行驶时间'],
  [/余程|还要.*小时/,'剩余行程'],
  [/每小时|千米\/时/,'分段求路程'],
  [/余数|余几/,'合并后求余数'],
  [/至少.*箱|至少.*辆/,'进一法装箱'],
  [/装满.*箱|满箱/,'预留后整箱发货'],
  [/库存|生产.*运走/,'产量与库存'],
  [/分配律|×\d+[+-]\d+×/,'乘法分配律'],
  [/×\d+×/,'乘法交换与结合'],
  [/\d+-\d+-\d+/,'连减巧算'],
  [/\d+\+\d+\+\d+/,'加法凑整'],
  [/^[^0-9]*(?:(?:9[789]|10[123])×\d+|\d+×(?:9[789]|10[123]))\D*$/,'乘法拆整'],
  [/[+-].*[×÷/]|[×÷/].*[+-]/,'混合运算'],
  [/\d[÷/]\d{2}(?!\d)/,'除数是两位数'],
  [/\d{3}×\d{2}(?!\d)/,'三位数乘两位数']
]
export function recommendSkill(text:string) {
  if(text.length>limits.text)return ''
  const s=normalize(text).replace(/[xX]/g,'×')
  return skills.find(t=>s.includes(t.skill))?.skill ?? clues.find(([pattern])=>pattern.test(s))?.[1] ?? ''
}

export function decodeTable(bytes:ArrayBuffer) {
  if (bytes.byteLength>limits.bytes) throw Error('文件超过 128 KB，请分批导入。')
  for (const encoding of ['utf-8','gb18030']) {
    try {return new TextDecoder(encoding,{fatal:true}).decode(bytes)}
    catch { /* 部分中文电子表格会导出 GBK 编码。 */ }
  }
  throw Error('文件无法识别，请保存为 UTF-8 CSV，或直接粘贴表格。')
}

// 允许双引号包住逗号、换行，连续两个双引号代表一个字面引号。保留原始行号以便回表修改。
function splitTable(source:string) {
  const input=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
  const delimiter=input.split('\n').find(s=>s.trim())?.includes('\t')?'\t':','
  const records:{line:number; cells:string[]; error:string}[]=[]
  let line=1, start=1, cells:string[]=[], field='', quoted=false, closed=false, error=''
  function finishLine() {
    if (error||cells.some(Boolean)) records.push({line:start,cells,error})
    if (records.length>limits.rows+1) throw Error('每批最多 50 道，请拆成几批导入。')
    cells=[]
    error=''
    start=++line
  }
  for(let i=0;i<input.length;i++){
    const c=input[i]
    if(quoted){
      if(c==='"'){
        if(input[i+1]==='"'){field+='"';i++}
        else {quoted=false;closed=true}
      }else{
        if(c==='\n')line++
        field+=c
      }
    }else if(c===delimiter||c==='\n'){
      cells.push(field.trim())
      field=''
      closed=false
      if(c==='\n')finishLine()
    }else if(c==='"'&&!field&&!closed)quoted=true
    else if(closed&&c.trim())error='引号后多出内容，请检查分隔符。'
    else field+=c
  }
  if(quoted){error='这一行的双引号未闭合。';finishLine()}
  return records
}

const headers = new Map<string,keyof Fields>([
  ['知识点','skill'],['题型','skill'],['错题类型','skill'],
  ['原题','text'],['题目','text'],['题干','text'],
  ['正确答案','answer'],['答案','answer'],
  ['孩子答案','first'],['孩子的答案','first'],['错误答案','first'],['学生答案','first']
])
export function parseTable(source:string):ImportRow[] {
  if(new TextEncoder().encode(source).length>limits.bytes)throw Error('内容超过 128 KB，请分批粘贴。')
  const records=splitTable(source)
  let columns:(keyof Fields)[]=['skill','text','answer','first']
  const head=records[0]?.cells.map(c=>headers.get(c))??[]
  if(head.includes('text')&&head.includes('answer')){
    if(head.includes(undefined)||new Set(head).size!==head.length||records[0].error)
      throw Error('表头有多余或重复的列，请参照示例修改。')
    columns=head as (keyof Fields)[]
    records.shift()
  }
  if(!records.length)throw Error('请粘贴至少一道错题，或选择有题目的表格。')
  if(records.length>limits.rows)throw Error('每批最多 50 道，请拆成几批导入。')
  return records.map(({line,cells,error})=>{
    const row:ImportRow={line,skill:'',text:'',answer:'',first:''}
    if(error)row.error=error
    else if(cells.length>columns.length || cells.length<columns.length-(columns.at(-1)==='first'?1:0))
      row.error='列数不对。请用英文逗号或制表符分列，题内英文逗号用双引号包住。'
    columns.forEach((key,i)=>row[key]=cells[i]??'')
    if(!row.skill&&!row.error)row.skill=recommendSkill(row.text)
    return row
  })
}

function fieldError({text,answer,first}:Fields) {
  if(!text)return '请补充原题。'
  if(!answer)return '请补充正确答案。'
  if(text.length>limits.text)return '原题最多 300 字。'
  if(answer.length>limits.answer||first.length>limits.answer)return '每个答案最多 80 字。'
  if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/.test(text+answer+first))return '内容含无法识别的字符。'
  return ''
}

export function reviewRows(rows:ImportRow[],existing:readonly ImportedMistake[]) {
  const seen=new Set(existing.map(m=>normalize(m.text)))
  let room=limits.total-existing.length
  return rows.map(row=>{
    const cleaned={...row,text:row.text.trim(),answer:row.answer.trim(),first:row.first.trim()}
    const key=normalize(cleaned.text)
    let error=row.error||fieldError(cleaned)
    if(!error){
      if(seen.has(key))error='这道原题已经有了。'
      else if(!findSkill(cleaned.skill))error=cleaned.skill?'没有这个知识点，请重新选择。':'请选择知识点。'
      else if(room<=0)error='已达到 200 道上限。'
      else {seen.add(key);room--}
    }
    return {...cleaned,error}
  })
}

export function collectImports(rows:ImportRow[],existing:readonly ImportedMistake[]):ImportedMistake[] {
  if(rows.length>limits.rows)throw Error('每批最多 50 道，请拆成几批导入。')
  return reviewRows(rows,existing).filter(r=>!r.error).map(({text,answer,first,skill})=>{
    const {place,kind}=findSkill(skill)!
    const id='i'+Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')
    return {id,place,kind,skill,text,answer,first}
  })
}

export function restoreImports(raw:unknown):ImportedMistake[] {
  const result:ImportedMistake[]=[]
  if(!Array.isArray(raw))return result
  const ids=new Set<string>(), seen=new Set<string>()
  for(const item of raw){
    if(!item||typeof item!=='object')continue
    const {id,place,kind}=item
    if(typeof id!=='string'||!/^[\w-]{1,64}$/.test(id)||id in Object.prototype||ids.has(id))continue
    const topic=skills.find(s=>s.place===place&&s.kind===kind)
    if(!topic||typeof item.text!=='string'||typeof item.answer!=='string'||typeof item.first!=='string')continue
    const row={id,place,kind,skill:topic.skill,text:item.text.trim(),answer:item.answer.trim(),first:item.first.trim()}
    if(fieldError(row))continue
    const key=normalize(row.text)
    if(seen.has(key))continue
    ids.add(id)
    seen.add(key)
    result.push(row)
    if(result.length===limits.total)break
  }
  return result
}
