import {meter} from './core.js'
export function duration(samples){
  const sec=Math.floor(samples/16000)
  if(sec===0&&samples>0)return '< 1 sec'
  const h=Math.floor(sec/3600),m=Math.floor(sec/60)%60
  return [h&&h+' u',m&&m+' min',sec%60&&sec%60+' sec'].filter(Boolean).join(' ')||'0 sec'
}
export function speakers(item){
  const count=new Set(item.turns.filter(t=>t.text.trim()).map(t=>t.id)).size
  return count===1?'1 spreker':count+' sprekers'
}
// Old records only have a creation date and a single audio sample count.
export const sessions=item=>item.sessions||[{at:item.created,samples:item.samples||0}]
export function periods(items,monthly){
  const groups=new Map()
  for(const item of items){
    for(const session of sessions(item)){
      let at=session.at,left=session.samples
      while(left>0){
        const d=new Date(at),y=d.getFullYear(),m=d.getMonth(),day=monthly?1:d.getDate()
        const key=+new Date(y,m,day)
        const end=+new Date(y,m+(monthly?1:0),monthly?1:day+1)
        const part=Math.min(left,(end-at)*16)
        if(!(part>0))break
        if(!groups.has(key))groups.set(key,{key,total:0,rows:new Map()})
        const group=groups.get(key)
        group.total+=part
        const row=group.rows.get(item.id)||{item,at,samples:0}
        row.samples+=part
        group.rows.set(item.id,row)
        at=end
        left-=part
      }
    }
  }
  return [...groups.values()].sort((a,b)=>b.key-a.key)
}
const date=(t,options)=>new Date(t).toLocaleDateString('nl-NL',options)
const day=t=>date(t,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
const short=t=>date(t,{day:'numeric',month:'short'})
const clock=t=>new Date(t).toLocaleTimeString('nl-NL',{hour:'2-digit',minute:'2-digit'})
const price=s=>meter(s)[1]
const $=id=>document.getElementById(id)
function node(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
export function showUsage(items,mode,choose,selected){
  const box=$('conversations')
  box.textContent=''
  const history=mode==='history',monthly=mode==='month'
  $('usageTitle').textContent=history?'Oude gesprekken':'Kosten'
  $('periods').hidden=$('estimate').hidden=history
  for(const id of ['day','month'])$(id).setAttribute('aria-pressed',String(mode===id))
  function entry(item,title,detail,end){
    const button=node('button','')
    const copy=node('span',title)
    copy.append(node('small',detail))
    button.append(copy,node('b',end))
    button.disabled=!choose
    if(choose)button.onclick=()=>choose(item)
    return button
  }
  if(history){
    let label=''
    for(const item of items){
      const heading=day(item.created)
      if(label!==heading)box.append(node('h3',label=heading))
      const ago=Math.floor((Date.now()-item.created)/60000)
      const relative=ago>=0&&ago<60?(ago?' · '+ago+' min geleden':' · zojuist'):''
      box.append(entry(item,clock(item.created)+relative,duration(item.samples)+' · '+speakers(item),item.id===selected?'Huidig':'›'))
    }
  }else{
    for(const group of periods(items,monthly)){
      const title=monthly?date(group.key,{month:'long',year:'numeric'}):day(group.key)
      const details=node('details','')
      details.open=!box.children.length
      const summary=node('summary','')
      const copy=node('span',title)
      const n=group.rows.size
      copy.append(node('small',duration(group.total)+' · '+n+(n===1?' gesprek':' gesprekken')))
      summary.append(copy,node('b',price(group.total)))
      details.append(summary)
      for(const row of [...group.rows.values()].sort((a,b)=>b.at-a.at)){
        details.append(entry(row.item,short(row.at)+' · '+clock(row.at),duration(row.samples),price(row.samples)))
      }
      box.append(details)
    }
  }
  if(!box.children.length)box.append(node('p',history?'Nog geen gesprekken.':'Nog geen audiogebruik.'))
}
