const $=id=>document.getElementById(id)
const menu=$('menu')
$('menuButton').onclick=()=>menu.showModal()
$('closeMenu').onclick=()=>menu.close()
for(const id of ['manage','edit','clear']){
  $(id).addEventListener('click',()=>menu.close(),true)
}
$('back').onclick=()=>{
  $('usage').close()
  menu.showModal()
}
menu.addEventListener('click',e=>{
  if(e.target!==menu)return
  const r=menu.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
})
