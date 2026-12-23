import test from 'node:test'
import assert from 'node:assert/strict'
import {
  collectImports, decodeTable, limits, parseTable, recommendSkill, restoreImports, reviewRows, sampleCsv, skills
} from '../src/importBook.ts'
import {localQuestion, topics} from '../src/questionSource.ts'

const rows = parseTable(sampleCsv)
const manual = (text='36 × 98') => ({line:1,text,answer:'3528',first:'',skill:'乘法拆整'})

test('27 个知识点都能关联主岛题型，换数不改变导入的原题',()=>{
  assert.equal(skills.length,27)
  assert.equal(new Set(skills.map(s=>s.skill)).size,27)
  const drafts=skills.map(({skill},i)=>({...manual('原题 '+i),skill}))
  const imports=collectImports(drafts,[])
  assert.deepEqual(imports.map(({place,kind})=>({place,kind})),topics)
  assert.equal(new Set(imports.map(m=>m.id)).size,27)
  for(const m of imports){
    const q=localQuestion(m,75)
    assert.equal(q.skill,m.skill)
    assert.notEqual(q.text,m.text)
    assert.match(m.text,/^原题 \d+$/)
  }
  assert.deepEqual(restoreImports(JSON.parse(JSON.stringify(imports))),imports)
})

test('本地推荐可以修订，未知类型保留到预览，不能自动导入',()=>{
  for(const [text,skill] of [
    ['36 * 98','乘法拆整'],['１３８×１６','三位数乘两位数'],['120÷15','除数是两位数'],
    ['502−237−63','连减巧算'],['1.5 + 2.55','小数进位加法'],['求三角形的第三个角','三角形内角和'],
    ['平均每天几千米？','平均数'],['没有线索','']
  ]) assert.equal(recommendSkill(text),skill)
  const data=parseTable(',36×98,3528\n自选题型,原题,42,30')
  assert.equal(data[0].skill,'乘法拆整')
  assert.match(reviewRows(data,[])[1].error,/知识点/)
  assert.equal(collectImports(data,[]).length,1)
  data[0].skill='乘法分配律'
  data[1].skill='平均数'
  assert.deepEqual(collectImports(data,[]).map(m=>m.kind),[1,1])
})

test('CSV 示例可下载再导入，保留单位、选填空项、BOM、转义引号、逗号与行号',()=>{
  assert.equal(rows.length,2)
  assert.equal(rows[1].answer,'17 页')
  assert.equal(rows[1].first,'')
  const samples=parseTable('\ufeff原题,正确答案,孩子答案,知识点\r\n\r\n"三次得分 12,15,9，\r\n求""平均数""。",12,,平均数\r\n36×98,3528,3564,乘法拆整')
  assert.deepEqual(samples.map(r=>r.line),[3,5])
  assert.equal(samples[0].text,'三次得分 12,15,9，\n求"平均数"。')
  assert.equal(reviewRows(samples,[]).filter(r=>r.error).length,0)
  assert.deepEqual(parseTable(decodeTable(new TextEncoder().encode('\uFEFF'+sampleCsv).buffer)),rows)
  assert.equal(decodeTable(new Uint8Array([0xd6,0xaa,0xca,0xb6,0xb5,0xe3]).buffer),'知识点')
})

test('直接粘贴电子表格支持空白行、可选知识点和孩子答案，与 CSV 相同',()=>{
  assert.deepEqual(parseTable(sampleCsv.replaceAll(',','\t')),rows)
  const data=parseTable('\n题目\t答案\n58×102\t5916\n25×33×4\t3300\n')
  assert.deepEqual(data.map(r=>[r.line,r.skill,r.first]),[[3,'乘法拆整',''],[4,'乘法交换与结合','']])
  assert.equal(parseTable('平均数\t求平均数\t0\t')[0].answer,'0')
})

test('行错误和批内重复原题会跳过，批量导入不会覆盖已有记录或保存无关字段',()=>{
  const existing=collectImports([manual()],[])
  const before=structuredClone(existing)
  const data=parseTable(['乘法拆整,３６*９８,3528','乘法拆整,35 × 98,3430',
    '乘法拆整,35×98,3430','平均数,,3','平均数,平均数题,,9','乘法拆整,35×99,3465,7,多余列',
    '平均数,"未闭合的引号,11,8'].join('\n'))
  const checked=reviewRows(data,existing)
  assert.deepEqual(checked.map(r=>Boolean(r.error)),[true,false,true,true,true,true,true])
  assert.match(checked[0].error,/已经有了/)
  assert.match(checked[5].error,/列数/)
  assert.match(checked[6].error,/引号/)
  assert.deepEqual(collectImports(data,existing).map(m=>m.text),['35 × 98'])
  assert.deepEqual(existing,before)
  assert.throws(()=>parseTable('原题,知识点,正确答案,名字\n题目,平均数,4,无'),/表头/)
})

test('无效存档只跳过坏条目，移除重复 ID、重复题和非允许字段',()=>{
  const [a,b]=collectImports(rows,[])
  const bad=[null,false,{}, { ...a,id:'__proto__'}, {...a,kind:3}, {...b,text:1}, {...b,answer:''},
    {...b,place:'constructor'}, {...b,first:undefined}, {...a,skill:'已过时',extra:'忽略'}, {...b,id:a.id}, {...a,id:b.id},b]
  assert.deepEqual(restoreImports(bad),[a,b])
  assert.deepEqual(restoreImports(undefined),[])
})

test('空表、过大文件、过长字段、单批题量和错题本总量都有上限',()=>{
  assert.throws(()=>parseTable('原题,正确答案'),/至少一道/)
  assert.throws(()=>parseTable('x'.repeat(limits.bytes+1)),/128 KB/)
  assert.throws(()=>decodeTable(new ArrayBuffer(limits.bytes+1)),/128 KB/)
  assert.throws(()=>parseTable('平均数,题目,4\n'.repeat(limits.rows+1)),/50 道/)
  assert.equal(collectImports([manual('x'.repeat(301)),{...manual(),first:'5'.repeat(81)}],[]).length,0)
  const saved=collectImports([manual()],[])[0]
  const full=Array.from({length:201},(_,i)=>({...saved,id:'test-'+i,text:'题目 '+i}))
  assert.equal(restoreImports(full).length,limits.total)
  assert.equal(collectImports(rows,full.slice(0,199)).length,1)
  assert.equal(collectImports(rows,full).length,0)
})
