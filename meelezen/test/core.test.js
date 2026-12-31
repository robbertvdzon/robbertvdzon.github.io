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
