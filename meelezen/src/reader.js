const $=id=>document.getElementById(id)
const menu=$('menu')
$('menuButton').onclick=()=>menu.showModal()
$('closeMenu').onclick=()=>menu.close()
for(const id of ['manage','edit','quick','clear']){
  $(id).addEventListener('click',()=>menu.close(),true)
}
$('conversations').addEventListener('change',()=>menu.close())
menu.addEventListener('click',e=>{
  if(e.target!==menu)return
  const r=menu.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
})
