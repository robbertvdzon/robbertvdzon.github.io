// Some iPads render unknown dialog elements as ordinary page content.
const dialogs=document.querySelectorAll('dialog')
if(!dialogs[0].showModal){
  document.body.classList.add('oldSafari')
  // iOS 12 counts space behind Safari's bars in 100vh.
  function fitWindow(){
    document.body.style.height=window.innerHeight+'px'
  }
  fitWindow()
  window.addEventListener('resize',fitWindow)
  window.addEventListener('pageshow',fitWindow)
  for(let i=0;i<dialogs.length;i++){
    const d=dialogs[i]
    d.setAttribute('role','dialog')
    d.showModal=()=>{
      d.setAttribute('open','')
      d.scrollTop=0
      document.body.classList.add('modalOpen')
    }
    d.close=()=>{
      if(!d.hasAttribute('open'))return
      d.removeAttribute('open')
      if(!document.querySelector('dialog[open]'))document.body.classList.remove('modalOpen')
      if(d.onclose)d.onclose()
    }
  }
}
