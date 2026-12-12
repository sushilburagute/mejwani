export function readScores(id:string): number[] | undefined {
  try {
    const values=JSON.parse(localStorage.getItem('rating:'+id)??'null')
    if(Array.isArray(values)&&values.length===3&&values.every(n=>Number.isInteger(n)&&n>=1&&n<=5))return values
  } catch { /* Storage can be blocked or contain a malformed record. */ }
}
