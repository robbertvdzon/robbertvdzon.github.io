import qrcode from 'qrcode-generator'
import jsQR from 'jsqr'

const $=id=>document.getElementById(id)
const prefix='Meelezen:Soniox:1:'
export const validKey=value=>/^[A-Za-z0-9._~-]{1,2048}$/.test(value)&&value!=='soniox-api-key'

export function initQR(getKey){
  const dialog=$('qrDialog'), video=$('camera'), canvas=$('qrCanvas')
  let timer, scanTimer, generation=0
  function stop(){
    generation++
    clearTimeout(timer)
    clearTimeout(scanTimer)
    video.srcObject?.getTracks().forEach(track=>track.stop())
    video.srcObject=null
    canvas.width=canvas.height=0
    dialog.close()
  }
  function begin(scan){
    stop()
    $('qrTitle').textContent=scan?'QR-code scannen':'Sleutel overzetten'
    $('qrInfo').textContent=scan?'Richt de camera op de QR-code in Meelezen.':'Iedereen die deze code scant of fotografeert, kan jouw Soniox-tegoed gebruiken. Toon hem alleen aan je eigen apparaat.'
    $('reveal').hidden=scan
    video.hidden=!scan
    canvas.hidden=true
    dialog.showModal()
    timer=setTimeout(stop,90000)
  }
  $('showQR').onclick=()=>begin(false)
  $('closeQR').onclick=stop
  dialog.oncancel=stop
  addEventListener('pagehide',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  addEventListener('storage',stop)
  $('reveal').onclick=()=>{
    const key=getKey()
    if(!validKey(key))return stop()
    const qr=qrcode(0,'M')
    qr.addData(prefix+key,'Byte')
    qr.make()
    const n=qr.getModuleCount(), size=8
    canvas.width=canvas.height=(n+8)*size
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle='black'
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      if(qr.isDark(y,x))ctx.fillRect((x+4)*size,(y+4)*size,size,size)
    }
    $('reveal').hidden=true
    $('qrInfo').textContent='Kies op je andere apparaat in Meelezen ‘Soniox-sleutel’ en ‘QR-code scannen’. De code verdwijnt hier na 1 minuut.'
    canvas.hidden=false
    clearTimeout(timer)
    timer=setTimeout(stop,60000)
    $('closeQR').focus()
  }
  function readCode(data){
    const code=jsQR(data.data,data.width,data.height,{inversionAttempts:'dontInvert'})
    if(!code)return false
    const key=code.data.slice(prefix.length)
    if(!code.data.startsWith(prefix)||!validKey(key)){
      $('qrInfo').textContent='Dit is geen sleutelcode van Meelezen. Probeer een andere code.'
      return false
    }
    stop()
    $('token').value=key
    $('keyError').textContent='Sleutel gescand. Kies ‘Opslaan’ om te bevestigen.'
    $('keyForm').querySelector('.primary').focus()
    return true
  }
  $('photoButton').onclick=()=>{
    $('photoHint').hidden=false
    $('photo').click()
  }
  $('photoHint').hidden=!document.body.classList.contains('oldSafari')
  $('photo').onchange=()=>{
    const file=$('photo').files[0]
    if(!file)return
    $('photo').value=''
    const id=++generation
    const reader=new FileReader()
    const img=new Image()
    const fail=()=>{$('keyError').textContent='Geen geldige sleutel gevonden. Fotografeer de hele QR-code van dichtbij, zonder spiegeling.'}
    $('keyError').textContent='Foto lezen…'
    reader.onerror=img.onerror=fail
    reader.onload=()=>{img.src=reader.result}
    img.onload=()=>{
      if(id!==generation||!$('credentials').hasAttribute('open'))return
      try{
        const frame=document.createElement('canvas')
        const scale=Math.min(1,1100/Math.max(img.width,img.height))
        frame.width=Math.round(img.width*scale)
        frame.height=Math.round(img.height*scale)
        const ctx=frame.getContext('2d')
        ctx.drawImage(img,0,0,frame.width,frame.height)
        if(!readCode(ctx.getImageData(0,0,frame.width,frame.height)))fail()
        frame.width=0
      }catch{fail()}
    }
    reader.readAsDataURL(file)
  }
  $('scanQR').onclick=async()=>{
    begin(true)
    const id=generation
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
      if(id!==generation){
        stream.getTracks().forEach(track=>track.stop())
        return
      }
      video.muted=true
      video.setAttribute('playsinline','')
      video.srcObject=stream
      clearTimeout(timer)
      timer=setTimeout(()=>{
        stop()
        $('keyError').textContent='Geen camerabeeld. Kies ‘QR-code via foto lezen’.'
      },10000)
      await video.play()
      if(id!==generation)return
      clearTimeout(timer)
      timer=setTimeout(stop,90000)
      const frame=document.createElement('canvas')
      const ctx=frame.getContext('2d',{willReadFrequently:true})
      function scan(){
        if(id!==generation)return
        const w=video.videoWidth,h=video.videoHeight
        if(w&&h&&video.readyState>=2){
          const side=Math.min(w,h)
          frame.width=frame.height=Math.min(512,side)
          ctx.drawImage(video,(w-side)/2,(h-side)/2,side,side,0,0,frame.width,frame.height)
          const data=ctx.getImageData(0,0,frame.width,frame.height)
          if(readCode(data))return
        }
        scanTimer=setTimeout(scan,250)
      }
      scan()
    }catch(err){
      if(id!==generation)return
      stop()
      $('photoHint').hidden=false
      $('keyError').textContent=err.name==='NotAllowedError'?'Geef Meelezen cameratoegang of kies ‘QR-code via foto lezen’.':'Camera niet beschikbaar. Kies ‘QR-code via foto lezen’.'
    }
  }
}
