import {initQR,validKey} from './qr.js'
export const demo=[
  {id:1,text:'Zullen we morgen samen naar de markt gaan?'},
  {id:2,text:'Graag! Hoe laat spreken we af?'},
  {id:1,text:'Om tien uur bij de bakker?'},
  {id:2,text:'Goed idee. Tot morgen!'}
]
export const defaultTerms=''
export const normalizeName=s=>s
export const storagePrefix='meelezen-pages:'+new URL('.',document.baseURI).pathname+':'
export const speakerNames=['first','second'].map(id=>localStorage.getItem(storagePrefix+id)||'')
export const stopFrame=''
const $=id=>document.getElementById(id)
const store=storagePrefix+'soniox'
const getKey=()=>localStorage.getItem(store)||''

let cancelTest
function refresh(){
  cancelTest?.()
  $('testResult').textContent=''
  const present=!!getKey()
  $('testKey').hidden=$('forget').hidden=$('showQR').hidden=!present
  $('keyState').textContent=present?'Bewaard':'Ontbreekt'
  $('keyPresence').textContent=present?'Bewaard in deze browser':'Geen sleutel aanwezig'
}
function testKey(){
  // Verify a complete recognition round trip with generated silence only.
  const button=$('testKey'), result=$('testResult')
  let ws,done=false
  const timer=setTimeout(()=>end('Geen antwoord. Controleer je verbinding.'),10000)
  function end(message){
    if(done)return
    done=true
    clearTimeout(timer)
    ws?.close()
    button.disabled=false
    result.textContent=message
    cancelTest=null
  }
  cancelTest=()=>end('')
  button.disabled=true
  result.textContent='Opgeslagen sleutel testen…'
  try{
    ws=connect({terms:[],text:''},packet=>{
      if(done)return
      if(packet.error_code)return end(packet.reason||'Soniox meldt een fout.')
      if(packet.ready){
        ws.send(new Int16Array(3200))
        ws.send(stopFrame)
      }
      if(packet.finished)end('Sleutel werkt. Soniox heeft de test afgerond.')
    })
    ws.onclose=()=>end('Test mislukt. Controleer je verbinding en sleutel.')
  }catch{end('De verbinding met Soniox is mislukt.')}
}
function open(){
  refresh()
  $('keyError').textContent=''
  $('testKey').onclick=testKey
  $('credentials').showModal()
}
export function init(error){
  initQR(getKey)
  const ids=['first','second']
  $('edit').addEventListener('click',()=>ids.forEach((id,i)=>{$(id).value=speakerNames[i]}))
  $('preferences').addEventListener('submit',()=>{
    ids.forEach((id,i)=>{
      speakerNames[i]=$(id).value.trim()
      localStorage.setItem(storagePrefix+id,speakerNames[i])
    })
    $('order').options[0].textContent=speakerNames.map((name,i)=>name||'Spreker '+(i+1)).join(' · ')
  },true)
  $('order').options[0].textContent=speakerNames.map((name,i)=>name||'Spreker '+(i+1)).join(' · ')
  refresh()
  $('manage').onclick=open
  $('dismissKey').onclick=()=>$('credentials').close()
  $('credentials').onclose=()=>{cancelTest?.();$('token').value=''}
  $('forget').onclick=()=>{
    if(!confirm('Sleutel uit deze browser verwijderen?'))return
    localStorage.removeItem(store)

    $('token').value=''
    $('keyError').textContent='Sleutel verwijderd uit deze browser.'
    refresh()
  }
  $('keyForm').onsubmit=e=>{
    e.preventDefault()
    const value=$('token').value.trim()
    if(!validKey(value)){
      $('keyError').textContent='Plak alleen de sleutel, zonder aanhalingstekens of spaties.'
      return
    }
    try{
      localStorage.setItem(store,value)
      if(getKey()!==value)throw Error()
    }catch{
      $('keyError').textContent='Opslaan lukt niet. Controleer of Safari websitegegevens mag bewaren.'
      return
    }

    $('credentials').close()
    refresh()
    error('')
  }
  addEventListener('storage',refresh)
}
export function canStart(){
  if(getKey())return true
  open()
  return false
}
export const check=()=>getKey()?null:'Stel eerst je Soniox-sleutel in.'
export const closeMessage=()=>'Verbinding met Soniox verbroken. Controleer je internetverbinding en sleutel.'
export function connect(vocab,receive){
  const terms=vocab.terms,text=vocab.text
  const ws=new WebSocket('wss://stt-rt.soniox.com/transcribe-websocket',['soniox-api-key',getKey()])
  const context={}
  if(terms.length)context.terms=terms
  if(text)context.text=text
  ws.onopen=()=>{
    ws.send(JSON.stringify({model:'stt-rt-v6',audio_format:'pcm_s16le',sample_rate:16000,
      num_channels:1,language_hints:['nl'],enable_speaker_diarization:true,
      ...(terms.length||text?{context}:{})}))
    receive({ready:true})
  }
  ws.onmessage=e=>{
    const packet=JSON.parse(e.data)
    if(packet.error_code){
      packet.reason=({
        400:/context/i.test(packet.error_message)?'Controleer Namen en context.':'Controleer de audio en de instellingen.',
        401:'Soniox accepteert je sleutel niet. Wijzig de Soniox-sleutel.',
        402:'Controleer je Soniox-tegoed.',
        403:'Deze sleutel heeft geen toegang tot live transcriptie.',
        429:'De gebruikslimiet is bereikt. Probeer het later opnieuw.'
      })[packet.error_code]
    }
    receive(packet)
  }
  return ws
}
