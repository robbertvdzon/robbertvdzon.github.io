import {sessions,showUsage} from './usage.js'
import {pcm16,addContext,Transcript,clean,vocabulary,meter} from './core.js'
const $=id=>document.getElementById(id)
import {normalizeName,demo,defaultTerms,speakerNames,check,connect,stopFrame,canStart,init,closeMessage,storagePrefix} from './connection.js'
const pref=name=>storagePrefix+name
let list=localStorage[pref('terms')]??defaultTerms, note=localStorage[pref('note')]??''
let vocab=vocabulary(list,note)
let size=Number(localStorage[pref('typeSize')])||(innerWidth<680?26:34)
let current=[], active=null, selected=null, example=true
const prefix=pref('meelezen:gesprek:')
const conversations=new Map()
for(const key of Object.keys(localStorage)){
  if(!key.startsWith(prefix))continue
  try{
    const item=JSON.parse(localStorage.getItem(key))
    if(key===prefix+item.id && Array.isArray(item.turns))conversations.set(item.id,item)
  }catch{ $('storageError').hidden=false }
}

function persist(item){
  conversations.set(item.id,item)
  try{
    localStorage.setItem(prefix+item.id,JSON.stringify(item))
    item.unsaved=false
  }catch{item.unsaved=true}
  $('storageError').hidden=![...conversations.values()].some(c=>c.unsaved)
}
function controls(){
  $('number').textContent=String(conversations.size)
  $('termCount').textContent=String(vocab.terms.length)
  $('history').disabled=$('manage').disabled=!!active
  $('new').hidden=!!active
  $('clear').disabled=!!active||!selected
  if(!active)$('start').querySelector('span').textContent='Start'
}
let mode='day'
function displayUsage(){
  const items=[...conversations.values()].sort((a,b)=>b.created-a.created)
  showUsage(items,mode,active?null:item=>{
    $('usage').close()
    select(item)
  },selected?.id)
}
for(const id of ['history','expenses','day','month']){
  $(id).onclick=()=>{
    mode=id==='expenses'?'day':id
    if(active)snapshot(active)
    displayUsage()
    if(!$('usage').hasAttribute('open')){
      $('menu').close()
      $('usage').showModal()
    }
    $('usage').scrollTop=0
  }
}
function select(item){
  following=true
  selected=item
  example=!item
  current=[]
  $('order').value=item?.order||'normal'
  updateMeter(item?.samples||0)
  error('')
  controls()
  draw()
  $('scroll').scrollTop=0
}

$('new').onclick=()=>start(true)
function snapshot(s){
  if(!s.ready)return
  const turns=selected.turns.concat(current)
  if(turns.length||s.samples){
    const previous=selected.samples||0
    const parts=previous?sessions(selected):[]
    persist({...selected,turns,samples:previous+s.samples,order:$('order').value,
      sessions:s.samples?[...parts,{at:s.started,samples:s.samples}]:parts})
  }
}
function resize(delta){
  size=Math.max(18,Math.min(64,size+delta))
  document.documentElement.style.setProperty('--size',size+'px')
  $('fontSize').textContent=size
  $('smaller').disabled=size===18
  $('larger').disabled=size===64
  localStorage[pref('typeSize')]=size
  follow()
}
const pane=$('scroll')
const resume=$('follow')
let following=true
function atBottom(){
  return pane.scrollHeight-pane.clientHeight-pane.scrollTop<=2
}
function syncPosition(){
  if(!active?.ready)return
  following=atBottom()
  resume.hidden=following
}
function follow(){
  if(following)pane.scrollTop=example?0:pane.scrollHeight
  else if(atBottom())syncPosition()
}
pane.addEventListener('scroll',syncPosition,{passive:true})
resume.onclick=()=>{
  following=true
  resume.hidden=true
  follow()
}
addEventListener('resize',()=>{if(active?.ready)follow()})
function draw(){
  const order=$('order').value
  const names=order==='none'?[]:order==='swap'?[...speakerNames].reverse():speakerNames
  const container=$('turns')
  let i=0
  for(const turn of example?demo:(selected?.turns||[]).concat(current)){
    const text=clean(turn.text,vocab.rules,order==='none'?undefined:normalizeName)
    if(!text)continue
    let row=container.children[i++]
    if(!row){
      row=document.createElement('article')
      row.append(document.createElement('b'),document.createElement('p'))
      container.append(row)
    }
    const label=names[turn.id-1]||'Spreker '+turn.id
    row.className='c'+((turn.id-1)%6+1)
    if(row.firstChild.textContent!==label)row.firstChild.textContent=label
    if(row.lastChild.textContent!==text)row.lastChild.textContent=text
  }
  while(container.children.length>i)container.lastChild.remove()
  $('demo').hidden=!example
  $('empty').hidden=!!i
  $('empty').textContent=active?'Wachten op de eerste woorden…':'Klaar voor een gesprek'
  follow()
}
$('order').onchange=()=>{
  if(selected&&!active){
    selected.order=$('order').value
    persist(selected)
  }
  draw()
}
$('smaller').onclick=()=>resize(-2)
$('larger').onclick=()=>resize(2)
$('clear').onclick=()=>{
  if(active||!selected||!confirm('Dit gesprek definitief uit deze browser verwijderen?'))return
  localStorage.removeItem(prefix+selected.id)
  conversations.delete(selected.id)
  $('storageError').hidden=![...conversations.values()].some(c=>c.unsaved)
  select([...conversations.values()].sort((a,b)=>b.created-a.created)[0]||null)
}
function openCorrection(heard=''){
  $('quickError').textContent=''
  $('heard').value=heard
  $('sourcePhrase').textContent=heard?'Vervangt ‘'+heard+'’ in de tekst.':''
  $('desired').value=''
  $('correction').showModal()
  $('desired').focus()
}
function selectedPhrase(){
  const selection=getSelection()
  if(!selection.rangeCount||selection.isCollapsed)return ''
  const range=selection.getRangeAt(0)
  if(!$('turns').contains(range.commonAncestorContainer))return ''
  return selection.toString().trim().replace(/\s+/g,' ')
}
let phrase=''
$('quick').onpointerdown=()=>{phrase=selectedPhrase()}
$('quick').onclick=()=>{
  openCorrection(phrase||selectedPhrase())
  phrase=''
}
$('turns').onclick=e=>{
  if(!e.target.matches('article p'))return
  const selection=selectedPhrase()
  if(selection)return openCorrection(selection)
  const caret=document.caretPositionFromPoint?.(e.clientX,e.clientY)
  const range=caret?null:document.caretRangeFromPoint?.(e.clientX,e.clientY)
  const node=caret?.offsetNode??range?.startContainer
  if(!node||node!==e.target.firstChild)return
  const offset=caret?.offset??range.startOffset
  const words=/[A-Za-z0-9À-ÖØ-öø-ÿĀ-ž]+(?:[-’'][A-Za-z0-9À-ÖØ-öø-ÿĀ-ž]+)*/g
  let match
  while((match=words.exec(node.textContent))){
    if(offset>=match.index&&offset<=match.index+match[0].length)return openCorrection(match[0])
  }
}
$('dismiss').onclick=()=>$('correction').close()
$('quickForm').onsubmit=e=>{
  e.preventDefault()
  try{
    const next=addContext(list,$('heard').value,$('desired').value)
    if(next.length+note.length>6000)throw Error('De context is vol. Maak ruimte in Namen en context.')
    localStorage[pref('terms')]=next
    list=next
    vocab=vocabulary(list,note)
    $('correction').close()
    getSelection().removeAllRanges()
    controls()
    draw()
  }catch(err){
    $('quickError').textContent=err instanceof DOMException?'Opslaan in deze browser lukt niet.':err.message
  }
}
function count(){
  const n=$('names').value.length+$('note').value.length
  $('count').textContent=n+' / 6000'
  $('save').disabled=n>6000
}
$('edit').onclick=()=>{
  $('names').value=list
  $('note').value=note
  count()
  if($('signout'))$('signout').disabled=!!active
  $('settings').showModal()
}
$('names').oninput=$('note').oninput=count
$('cancel').onclick=()=>$('settings').close()
$('preferences').onsubmit=e=>{
  e.preventDefault()
  localStorage[pref('terms')]=list=$('names').value
  localStorage[pref('note')]=note=$('note').value
  vocab=vocabulary(list,note)
  $('settings').close()
  controls()
  draw()
}
function updateMeter(samples){
  const values=meter(samples)
  $('time').textContent=values[0]
  $('cost').textContent=values[1]
}
function error(msg){
  $('error').textContent=msg
  $('error').hidden=!msg
}
function release(s){
  s.stream?.getTracks().forEach(t=>t.stop())
  s.source?.disconnect?.()
  s.node?.disconnect()
  if(s.ctx && s.ctx.state!=='closed')s.ctx.close().catch(()=>{})
}
function finish(s,msg=''){
  if(active!==s)return
  active=null
  resume.hidden=true
  clearTimeout(s.timer)
  clearTimeout(s.connectTimer)
  clearTimeout(s.audioTimer)
  release(s)
  s.ws?.close()
  clearTimeout(s.saveTimer)
  snapshot(s)
  if(s.ready){
    selected=conversations.get(selected.id)||s.previous
    example=!selected
    current=[]
    updateMeter(selected?.samples||0)
  }
  controls()
  if($('usage').hasAttribute('open'))displayUsage()
  $('status').textContent='Microfoon uit'
  $('level').hidden=true
  $('start').disabled=false
  $('start').classList.remove('active')
  error(msg)
  draw()
}
function stop(s){
  if(!s.ready||!s.samples)return finish(s)
  s.stopping=true
  $('status').textContent='Afronden…'
  $('start').disabled=true
  s.timer=setTimeout(()=>finish(s,'Geen eindbericht. De laatste woorden kunnen ontbreken.'),12000)
  if(s.legacy)transmit(s,null)
  else s.node.port.postMessage('flush')
}
function transmit(s,pcm){
  if(s!==active)return
  if(s.ws.readyState!==WebSocket.OPEN||s.ws.bufferedAmount>320000)return finish(s,'De verbinding is te traag of verbroken.')
  if(pcm===null){
    release(s)
    s.ws.send(stopFrame)
    return
  }
  if(!s.samples)clearTimeout(s.audioTimer)
  s.ws.send(pcm)
  s.samples+=pcm.length
  let peak=0
  for(const x of pcm)peak=Math.max(peak,Math.abs(x))
  $('level').value=Math.min(1,peak/6500)
  updateMeter(selected.samples+s.samples)
}
async function start(fresh=false){
  if(!canStart())return
  const s=active={samples:0,transcript:new Transcript(),previous:selected}
  controls()
  error('')
  $('status').textContent='Verbinden…'
  $('start').classList.add('active')
  $('start').querySelector('span').textContent='Annuleer'
  $('clear').disabled=true
  let stage='audio'
  try{
    if(!navigator.mediaDevices?.getUserMedia)return finish(s,'Deze browser heeft geen live microfoontoegang. Open de pagina rechtstreeks in Safari op een apparaat met microfoonondersteuning.')
    const Context=window.AudioContext||window.webkitAudioContext
    try{s.ctx=new Context({sampleRate:16000})}catch{s.ctx=new Context()}
    await s.ctx.resume()
    if(s!==active)return
    stage='server'
    const problem=await check()
    if(problem)return finish(s,problem)
    if(s!==active)return
    stage='module'
    s.legacy=!s.ctx.audioWorklet||!window.AudioWorkletNode||s.ctx.sampleRate!==16000
    if(!s.legacy){
      try{await s.ctx.audioWorklet.addModule(new URL('./mic.js',document.baseURI).href)}
      catch{s.legacy=true}
    }
    if(s!==active)return
    stage='mic'
    s.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true}})
    if(s!==active)return release(s)
    s.stream.getAudioTracks()[0].onended=()=>{if(s===active&&!s.stopping)stop(s)}
    stage='module'
    if(s.legacy){
      s.node=s.ctx.createScriptProcessor(4096,1,1)
      const convert=pcm16(s.ctx.sampleRate)
      s.node.onaudioprocess=e=>{
        if(active===s&&!s.stopping)transmit(s,convert(e.inputBuffer.getChannelData(0)))
      }
    }else{
      s.node=new AudioWorkletNode(s.ctx,'recorder')
      s.node.port.onmessage=e=>transmit(s,e.data)
    }
    s.node.onprocessorerror=()=>finish(s,'De microfoon kon niet worden verwerkt.')
    stage='server'
    const ws=s.ws=connect(vocab,packet=>{
      if(s!==active)return
      clearTimeout(s.connectTimer)
      if(packet.error_code)return finish(s,'Soniox ('+packet.error_code+'). '+
        (packet.reason||'De transcriptie is onderbroken.')+(packet.reference?' Referentie '+packet.reference:''))
      if(packet.ready){
        following=true
        s.ready=true
        s.started=Date.now()
        if(fresh||!selected){
          selected={id:Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),created:Date.now(),turns:[],samples:0,order:$('order').value}

        }
        example=false
        $('status').textContent='Luistert'
        $('level').hidden=false
        $('start').querySelector('span').textContent='Stop'
        updateMeter(selected.samples)
        draw()
        try{
          s.source=s.ctx.createMediaStreamSource(s.stream)
          s.source.connect(s.node)
          s.node.connect(s.ctx.destination)
          s.audioTimer=setTimeout(()=>finish(s,'De browser levert geen microfoonaudio. Controleer het invoerapparaat en start opnieuw.'),5000)
        }catch(err){
          finish(s,'De browser kan de microfoon niet met de audiomodule verbinden ('+err.name+').')
        }
      }
      if(packet.tokens){
        // A transcript update can arrive before Safari dispatches the scroll event.
        syncPosition()
        current=s.transcript.update(packet.tokens)
        if(!s.saveTimer)s.saveTimer=setTimeout(()=>{
          s.saveTimer=null
          if(s===active)snapshot(s)
        },1500)
        draw()
      }
      if(packet.finished)finish(s)
    })
    s.connectTimer=setTimeout(()=>finish(s,'Verbinding opzetten duurt te lang. Probeer opnieuw.'),15000)
    ws.onclose=e=>finish(s,closeMessage(e))
  }catch(e){
    const message={
      server:'De server is niet bereikbaar. Probeer opnieuw.',
      audio:'Web Audio kon niet starten. Probeer een recentere browser.',
      module:'De audiomodule kon niet laden. Controleer de server en vernieuw de pagina.',
      mic:({NotAllowedError:'Geef de browser microfoontoegang in de site-instellingen en in macOS onder Privacy en beveiliging.',
        NotFoundError:'Geen microfoon gevonden. Sluit een microfoon aan.',
        NotReadableError:'De microfoon is niet beschikbaar. Controleer het invoerapparaat.'})[e.name]||'De browser kan de microfoon niet openen.'
    }
    finish(s,message[stage]+' ('+e.name+')')
  }
}
$('start').onclick=()=>active?stop(active):start()
addEventListener('pagehide',()=>{if(active)finish(active)})
init(error)
resize(0)
select([...conversations.values()].sort((a,b)=>b.created-a.created)[0]||null)
