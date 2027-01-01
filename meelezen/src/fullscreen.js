const root=document.documentElement
const enter=root.requestFullscreen||root.webkitRequestFullscreen
const leave=document.exitFullscreen||document.webkitExitFullscreen
const button=document.getElementById('fullscreen')
const notice=document.getElementById('screenNotice')
const supported=!!(enter&&leave)&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
const isPad=/iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
const full=()=>!!(document.fullscreenElement||document.webkitFullscreenElement)
let noticeTimer
function sync(){
  notice.hidden=true
  button.textContent=full()?'Volledig scherm verlaten':'Volledig scherm'
}
function failed(){
  notice.textContent='Volledig scherm lukt niet. Je kunt gewoon blijven meelezen.'
  notice.hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>{notice.hidden=true},5000)
}
function change(exit){
  try{
    const result=exit?leave.call(document):enter.call(root)
    if(result&&result.catch)result.catch(failed)
  }catch{failed()}
}
button.hidden=!supported
button.onclick=()=>{
  document.getElementById('menu').close()
  change(full())
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,sync)
for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,failed)
sync()

// Safari needs the original tap, before any asynchronous microphone requests.
export function expandOnStart(){
  if(isPad&&supported&&!full())change(false)
}
