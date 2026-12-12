import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'

// Anonymous repeat votes replace the previous scores atomically.
const update = `
if redis.call('INCR',KEYS[2]) == 1 then redis.call('EXPIRE',KEYS[2],60) end
if tonumber(redis.call('GET',KEYS[2])) > 30 then return {-1} end
local old = redis.call('HGET',KEYS[1],ARGV[1])
if not old then redis.call('HINCRBY',KEYS[1],'count',1) end
for i=1,3 do
  local previous = old and tonumber(string.sub(old,i,i)) or 0
  redis.call('HINCRBY',KEYS[1],tostring(i),tonumber(ARGV[i+1])-previous)
end
redis.call('HSET',KEYS[1],ARGV[1],ARGV[2]..ARGV[3]..ARGV[4])
return redis.call('HMGET',KEYS[1],'count','1','2','3')`

export default {
  async fetch(request) {
    const endpoint=process.env.UPSTASH_REDIS_REST_URL
    const token=process.env.UPSTASH_REDIS_REST_TOKEN
    const error=status=>new Response(null,{status})
    if(!endpoint||!token)return error(503)
    const id=new URL(request.url).searchParams.get('id')
    if(!id||!readdirSync('src/content/dishes').includes(id+'.md'))return error(404)
    const key='mejwani:dish:'+id
    let command=['HMGET',key,'count','1','2','3']
    if(request.method==='POST'){
      if(request.headers.get('content-type')!=='application/json')return error(415)
      const body=await request.json().catch(()=>null)
      if(!body||typeof body.voter!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(body.voter)
        ||!Array.isArray(body.scores)||body.scores.length!==3||!body.scores.every(n=>Number.isInteger(n)&&n>=1&&n<=5))return error(400)
      const ip=request.headers.get('x-vercel-forwarded-for')||'local'
      const bucket=createHash('sha256').update(token+ip).digest('hex')
      command=['EVAL',update,2,key,'mejwani:limit:'+bucket,body.voter,...body.scores]
    }else if(request.method!=='GET')return error(405)
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(4000)})
      if(!response.ok)return error(502)
      const {result}=await response.json()
      const [count,...sums]=result.map(Number)
      if(count===-1)return error(429)
      return Response.json({count,averages:sums.map(sum=>count?sum/count:0)},{headers:{'Cache-Control':'no-store'}})
    }catch{return error(502)}
  }
}
