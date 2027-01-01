import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const server=createServer(async(req,res)=>{
  const pathname=req.url.split('?')[0]
  const path=pathname.split('/')[2]||'index.html'
  if(!/^\/meelezen\/[a-z.]*$/.test(pathname))return res.writeHead(404).end()
  const mime={js:'text/javascript',css:'text/css',html:'text/html'}[path.split('.')[1]]
  const data=await readFile(new URL('../../docs/meelezen/'+path,import.meta.url))
  res.writeHead(200,{'Content-Type':mime}).end(data)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']})
try{
  const legacy=process.argv.includes('--legacy')
  const page=await b.newPage({viewport:legacy?{width:768,height:960}:{width:375,height:720}})
  function oldSafari(){
    Object.defineProperty(navigator,'userAgent',{value:'iPad OS 12_5_8'})
    HTMLDialogElement.prototype.showModal=undefined
    HTMLDialogElement.prototype.close=undefined
    window.webkitAudioContext=window.AudioContext
    window.AudioContext=window.AudioWorkletNode=undefined
    crypto.randomUUID=undefined
    Element.prototype.replaceChildren=undefined
    Array.prototype.at=String.prototype.matchAll=undefined
  }
  if(legacy)await page.addInitScript(oldSafari)
  page.setDefaultTimeout(4500)
  page.on('pageerror',err=>console.log(err.message))
  page.on('console',msg=>{if(msg.type()==='error')console.log(msg.text())})
  await page.addInitScript(()=>{
    window.WebSocket=class{
      static OPEN=1
      readyState=1
      bufferedAmount=0
      constructor(url,protocols){
        window.partial=text=>this.onmessage({data:JSON.stringify({tokens:[{speaker:'b',text,is_final:false}]})})
        window.sent={url,protocols}
        setTimeout(()=>this.onopen(),0)
      }
      send(data){
        if(data==='')this.onmessage({data:JSON.stringify({finished:true})})
        else if(typeof data==='string')window.sent.config=JSON.parse(data)
        else if(!window.sent.audio){
          window.sent.audio=data.length
          this.onmessage({data:JSON.stringify({tokens:[{speaker:'a',text:'Voorbeeldzin',is_final:true}]})})
        }
      }
      close(){}
    }
  })
  await page.goto('http://127.0.0.1:'+server.address().port+'/meelezen/')
  const checkToolbar=async()=>{
    const button=await page.locator('#start').boundingBox()
    const transcript=await page.locator('#scroll').boundingBox()
    assert.ok(button.y>=0 && button.y+button.height<=transcript.y)
    assert.equal(await page.locator('#fullscreen').count(),0)
    assert.ok(await page.evaluate(()=>!document.fullscreenElement))
  }
  await checkToolbar()
  await page.click('#menuButton')
  await page.click('#edit')
  await page.click('#settings summary')
  await page.fill('#first','Sam')
  await page.fill('#second','Kim')
  await page.fill('#names','Klein meer = Kleinmeer')
  await page.click('#save')
  assert.equal(await page.textContent('#turns b'),'Sam')
  await page.click('#start')
  await page.fill('#token','test-only')
  await page.click('#keyForm .primary')
  await page.reload()
  await page.waitForSelector('#keyState:text("Bewaard")',{state:'attached'})
  assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
  await page.click('#start')
  await page.waitForSelector('#turns p:text("Voorbeeldzin")')
  assert.equal(await page.isVisible('#new'),false)
  await checkToolbar()
  assert.ok(await page.evaluate(()=>document.getElementById('scroll').clientHeight/innerHeight>.88))
  assert.equal(await page.isVisible('#follow'),false)
  const pane=page.locator('#scroll')
  const bottom=()=>pane.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight<=2)
  await page.evaluate(()=>window.partial('Lange zin. '.repeat(120)))
  assert.ok(await bottom())
  const before=await pane.evaluate(el=>{
    el.scrollTop-=240
    const top=el.scrollTop
    window.partial('Meer tekst. '.repeat(170))
    return top
  })
  await page.waitForSelector('#follow')
  assert.equal(await pane.evaluate(el=>el.scrollTop),before)
  assert.ok(await page.evaluate(()=>document.querySelector('#dock').scrollWidth<=document.querySelector('#dock').clientWidth))
  await page.click('#follow')
  assert.ok(await bottom())
  assert.equal(await page.isVisible('#follow'),false)
  await pane.evaluate(el=>el.scrollTop=0)
  await page.waitForSelector('#follow')
  await pane.evaluate(el=>el.scrollTop=el.scrollHeight)
  await page.waitForSelector('#follow',{state:'hidden'})
  await page.evaluate(()=>window.partial('Nieuwe woorden. '.repeat(220)))
  assert.ok(await bottom())
  await page.evaluate(()=>window.partial(''))
  const fontSize=()=>page.locator('#turns p').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
  const initialSize=await fontSize()
  await page.click('#menuButton')
  await page.click('#larger')
  assert.equal(await fontSize(),initialSize+2)
  await page.click('#smaller')
  await page.click('#closeMenu')
  await page.click('#start')
  await page.waitForSelector('#start span:text("Start")')
  assert.equal(await page.isVisible('#new'),true)
  assert.equal(await page.isVisible('#manage'),false)
  assert.equal(await page.evaluate(()=>document.body.scrollWidth<=innerWidth),true)
  const sent=await page.evaluate(()=>window.sent)
  assert.equal(sent.url,'wss://stt-rt.soniox.com/transcribe-websocket')
  assert.deepEqual(sent.protocols,['soniox-api-key','test-only'])
  if(legacy)assert.ok(sent.audio>0)
  else assert.equal(sent.audio,1600)
  assert.deepEqual(sent.config.context,{terms:['Kleinmeer']})
  assert.equal(await page.textContent('#turns b'),'Sam')
  // Resume, start a separate conversation and verify both after reloading.
  async function record(button){
    await page.evaluate(()=>{window.sent=null})
    await page.click(button)
    await page.waitForFunction(()=>window.sent?.audio>0)
    await page.waitForSelector('#start span:text("Stop")')
    await page.click('#start')
    await page.waitForSelector('#start span:text("Start")')
  }
  await record('#start')
  assert.equal(await page.locator('#turns p').count(),2)
  await record('#new')
  assert.equal(await page.locator('#turns p').count(),1)
  await page.reload()
  await page.click('#menuButton')
  await page.click('#expenses')
  for(const period of ['day','month']){
    await page.click('#'+period)
    await page.locator('#conversations details:not([open])').evaluateAll(nodes=>nodes.forEach(n=>n.open=true))
    assert.equal(await page.locator('#conversations button').count(),2)
    assert.match(await page.textContent('#conversations summary'),/≈ \$/)
  }
  await page.click('#back')
  await page.click('#history')
  assert.equal(await page.locator('#conversations button').count(),2)
  assert.match(await page.textContent('#conversations'),/1 spreker/)
  assert.ok(!(await page.textContent('#conversations')).includes('Voorbeeldzin'))
  await page.locator('#conversations button').nth(1).click()
  assert.equal(await page.locator('#turns p').count(),2)
  await page.click('#turns p >> nth=0',{position:{x:12,y:14}})
  await page.fill('#desired','Testzin')
  await page.click('#quickForm .primary')
  assert.equal(await page.textContent('#turns p'),'Testzin')
  page.once('dialog',d=>d.accept())
  await page.click('#menuButton')
  await page.click('#clear')
  await page.reload()
  await page.waitForSelector('#turns p:text("Testzin")')
  assert.equal(await page.textContent('#number'),'1')
  await page.click('#quick')
  assert.equal(await page.locator('#quickForm input:visible').count(),1)
  await page.fill('#desired','Nieuwe term')
  await page.click('#quickForm .primary')
  await page.click('#menuButton')
  await page.click('#manage')
  await page.click('#testKey')
  await page.waitForSelector('#testResult:text("Sleutel werkt")')
  await page.click('#showQR')
  assert.equal(await page.isVisible('#qrCanvas'),false)
  await page.click('#reveal')
  const image=await page.locator('#qrCanvas').evaluate(el=>el.toDataURL())
  const receiver=await b.newPage({viewport:{width:375,height:740}})
  receiver.setDefaultTimeout(5000)
  if(legacy)await receiver.addInitScript(oldSafari)
  await receiver.goto(page.url())
  await receiver.evaluate(async src=>{
    const img=new Image()
    img.src=src
    await img.decode()
    const c=document.createElement('canvas')
    c.width=c.height=640
    const ctx=c.getContext('2d')
    navigator.mediaDevices.getUserMedia=async()=>{
      window.cameraStream=c.captureStream(10)
      setTimeout(()=>ctx.drawImage(img,0,0,640,640),100)
      return window.cameraStream
    }
  },image)
  await receiver.click('#menuButton')
  await receiver.click('#manage')
  await receiver.click('#scanQR')
  await receiver.waitForSelector('#keyError:text("Sleutel gescand")')
  assert.equal(await receiver.inputValue('#token'),'test-only')
  assert.equal(await receiver.evaluate(()=>window.cameraStream.active),false)
  assert.equal(await receiver.locator('#remember').count(),0)
  await receiver.fill('#token','')
  await receiver.setInputFiles('#photo',{name:'qr.png',mimeType:'image/png',buffer:Buffer.from(image.split(',')[1],'base64')})
  await receiver.waitForSelector('#keyError:text("Sleutel gescand")')
  assert.equal(await receiver.inputValue('#token'),'test-only')
  await receiver.click('#keyForm .primary')
  await receiver.reload()
  await receiver.waitForSelector('#keyState:text("Bewaard")',{state:'attached'})
  await receiver.close()
  if(await page.isVisible('#closeQR'))await page.click('#closeQR')
  assert.equal(await page.locator('#qrCanvas').evaluate(el=>el.width),0)
  page.once('dialog',d=>d.accept())
  await page.click('#forget')
  await page.reload()
  await page.waitForSelector('#keyState:text("Ontbreekt")',{state:'attached'})
  await page.click('#menuButton')
  await page.click('#manage')
  await page.fill('#token','test-only')
  await page.click('#keyForm .primary')
  await page.reload()
  await page.waitForSelector('#keyState:text("Bewaard")',{state:'attached'})
  if(legacy){
    await page.evaluate(()=>{
      // Simulate Safari showing browser bars while CSS viewport units stay large.
      Object.defineProperty(window,'innerHeight',{value:innerHeight-60,configurable:true})
      dispatchEvent(new Event('resize'))
      const turns=document.querySelector('#turns')
      turns.textContent='Een lange zin om te scrollen. '.repeat(400)
      const scroll=document.querySelector('#scroll')
      scroll.scrollTop=scroll.scrollHeight
      window.scrollTo(0,100)
    })
    await checkToolbar()
    assert.ok(await page.evaluate(()=>{
      const scroll=document.querySelector('#scroll')
      return scroll.scrollTop>0 && window.scrollY===0 &&
        document.querySelector('header').getBoundingClientRect().top===0 &&
        scroll.getBoundingClientRect().bottom===innerHeight
    }))
  }
  console.log('Pages OK')
}finally{await b.close();server.close()}
