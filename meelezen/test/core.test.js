import test from 'node:test'
import assert from 'node:assert/strict'
import {addContext,clean,vocabulary,Transcript,meter} from '../src/core.js'

test('namen, letterlijke correcties en prijs',()=>{
  const v=vocabulary('Jan Veldman\nJan Feldman = Jan Veldman\nA.B = C',' Kring ')
  assert.deepEqual(v.terms,['Jan Veldman','C'])
  assert.equal(v.text,'Kring')
  assert.equal(clean('Uhhh, Sam en Jan Feldman, A.B en AxB!',v.rules),'Sam en Jan Veldman, C en AxB!')
  assert.deepEqual(meter(3600*16000),['60:00','≈ $0,12000'])
})

test('concept vervangen, spreker terug herkennen en interpunctie behouden',()=>{
  const t=new Transcript()
  const token=(text,speaker,is_final=true)=>({text,speaker,is_final})
  t.update([token('Hoi','A'),token(' Karel','B',false)])
  const output=t.update([token(' Sam','A'),token('!'),token(' Ja','B'),token('<end>'),token(' Prima','A')])
  assert.deepEqual(output.map(t=>[t.id,t.text]),[[1,'Hoi Sam!'],[2,' Ja'],[1,' Prima']])
})

test('snelle context voegt termen toe en vervangt een bestaande correctie',()=>{
  let lines=addContext('Sam','','Jan Veldman')
  assert.equal(addContext(lines,'','Jan Veldman'),lines)
  lines=addContext(lines,'Jan Feldman','Jan Veldman')
  lines=addContext(lines,'jan feldman','Jan de Meer')
  const v=vocabulary(lines,'')
  assert.deepEqual(v.rules,[['jan feldman','Jan de Meer']])
  assert.equal(clean('Dag Jan Feldman!',v.rules),'Dag Jan de Meer!')
  assert.throws(()=>addContext(lines,'','  '))
  assert.throws(()=>addContext(lines,'a=b','c'))
})

test('oude Safari zet 44,1 en 48 kHz in losse buffers om naar 16 kHz',async()=>{
  const {pcm16}=await import('../src/core.js')
  for(const rate of [44100,48000,16000]){
    const convert=pcm16(rate)
    let total=0
    for(let i=0;i<rate;i+=4096){
      const samples=convert(new Float32Array(Math.min(rate-i,4096)).fill(.5))
      total+=samples.length
      assert.equal(samples[0],16384)
    }
    assert.equal(total,16000)
  }
})

import {periods,speakers,duration} from '../src/usage.js'
test('kosten over middernacht, maandgrens, hervatten en oude gesprekken',()=>{
  const at=+new Date(2026,0,31,23,59,59)
  const items=[{id:'a',sessions:[{at,samples:32000},{at:at+86400000,samples:8000}]},
    {id:'b',created:at,samples:16000}]
  for(const monthly of [true,false]){
    const result=periods(items,monthly)
    assert.deepEqual(result.map(g=>g.total),[24000,32000])
    assert.deepEqual(result.map(g=>g.rows.size),[1,2])
  }
  assert.equal(speakers({turns:[1,2,1,3].map(id=>({id,text:'Hoi'}))}),'3 sprekers')
  assert.equal(duration(3600*16000),'1 u')
  assert.equal(duration(61*16000),'1 min 1 sec')
})
