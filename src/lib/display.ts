import type { Lang } from './catalog'

export function thumbnail(src: string, width: 128 | 320 | 640) {
  return import.meta.env.PROD ? src.replace(/^\/photos\//, '/thumbs/'+width+'/') : src
}

export function duration(minutes: number, lang: Lang) {
  const mr=lang==='mr'
  const num=(n:number)=>n.toLocaleString(mr?'mr-IN':'en-IN')
  const hours=minutes>=90?Math.floor(minutes/60):0
  const rest=minutes-hours*60
  return [hours?num(hours)+(mr?' ता.':' hr'):'',rest?num(rest)+(mr?' मि.':' min'):''].filter(Boolean).join(' ')
}
