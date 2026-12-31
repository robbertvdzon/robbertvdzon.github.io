export function vocabulary(lines,note) {
  const terms=new Set(), rules=[]
  for(const line of lines.split('\n')){
    const split=line.indexOf('=')
    const target=line.slice(split+1).trim()
    if(!target) continue
    terms.add(target)
    const source=split<0?'':line.slice(0,split).trim()
    if(source) rules.push([source,target])
  }
  rules.sort((a,b)=>b[0].length-a[0].length)
  return {terms:[...terms],text:note.trim(),rules}
}

export function clean(text,rules,normalize=s=>s){
  let s=text.replace(/(?<![\p{L}\p{N}])(?:u+h+|e+h+|eu+h*|u+h*m+|e+h*m+|h+mm+)(?![\p{L}\p{N}])[,;.…?!]*/giu,' ')
    .replace(/\s+/gu,' ').replace(/ +([.,?!])/g,'$1').trim()
  s=normalize(s)
  for(const [from,to] of rules){
    const literal=from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
    s=s.replace(new RegExp('(?<![\\p{L}\\p{N}])'+literal+'(?![\\p{L}\\p{N}])','giu'),()=>to)
  }
  return s.charAt(0).toUpperCase()+s.slice(1)
}

function append(turns,ids,tokens){
  for(const t of tokens){
    if(!t.text||['<end>','<fin>'].includes(t.text))continue
    const last=turns.at(-1)
    if(t.speaker!=null&&!ids.has(t.speaker))ids.set(t.speaker,ids.size+1)
    const id=ids.get(t.speaker)??last?.id??1
    const start=t.start_ms??last?.end??0,end=t.end_ms??start
    if(last && id===last.id && start-last.end<2000 && (last.text.length<190||!/^\s/.test(t.text))){
      last.text+=t.text
      last.end=end
    }else turns.push({id,text:t.text,end})
  }
}

export class Transcript {
  final=[]
  ids=new Map()
  update(tokens){
    append(this.final,this.ids,tokens.filter(t=>t.is_final))
    // Provisional words and speaker assignments may change with the next response.
    const visible=this.final.slice()
    if(visible.length)visible[visible.length-1]={...visible.at(-1)}
    append(visible,new Map(this.ids),tokens.filter(t=>!t.is_final))
    return visible
  }
}

export function meter(samples){
  const seconds=samples/16000
  const two=x=>String(Math.floor(x)).padStart(2,'0')
  return [two(seconds/60)+':'+two(seconds%60),'≈ $'+(seconds*.12/3600).toFixed(5).replace('.',',')]
}

export function addContext(lines,heard,desired){
  const from=heard.trim(), to=desired.trim()
  if(!to||/[=\r\n]/.test(from+to))throw Error('Vul de juiste tekst in zonder gelijkteken of regeleinde.')
  const correction=from && from!==to
  const entries=lines.split('\n').filter(line=>line.trim())
  if(!correction && vocabulary(lines,'').terms.includes(to))return lines
  const keep=entries.filter(line=>!correction||!line.includes('=')||
    line.split('=')[0].trim().toLowerCase()!==from.toLowerCase())
  return [...keep,correction?from+' = '+to:to].join('\n')
}
