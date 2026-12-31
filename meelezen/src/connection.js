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
let temporary=''
const getKey=()=>temporary||localStorage.getItem(store)||''

function refresh(){
  $('manage').textContent=getKey()?'Soniox-sleutel wijzigen':'Soniox-sleutel instellen'
  $('forget').hidden=$('showQR').hidden=!getKey()
  $('keyState').textContent=temporary?'Alleen dit tabblad':getKey()?'Bewaard in deze browser':'Nog geen sleutel'
}
function open(){
  refresh()
  $('keyError').textContent=''
  $('remember').checked=!!localStorage.getItem(store)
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
  $('credentials').onclose=()=>{$('token').value=''}
  $('forget').onclick=()=>{
    temporary=''
    localStorage.removeItem(store)
    $('remember').checked=false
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
      if($('remember').checked)localStorage.setItem(store,value)
      else localStorage.removeItem(store)
    }catch{
      $('keyError').textContent='Opslaan lukt niet. Zet het vinkje uit om de sleutel eenmalig te gebruiken.'
      return
    }
    temporary=$('remember').checked?'':value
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
