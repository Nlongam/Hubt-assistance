// Map only the saved API fields; never substitute example values into a personal profile.
export const MARK_KEYS=['mathScore','literatureScore','foreignLanguageScore','physicsScore','chemistryScore']
export const DISC_KEYS=['dScore','iScore','sScore','cScore']
export const EXAMPLE=['8.5','7.2','8.0','8.4','7.9','28','18','17','37']
export const blank=()=>Array(9).fill('')
function score(value,max){
 if(value===null||value===undefined||typeof value==='boolean'||typeof value==='object'||String(value).trim()==='') return ''
 const n=Number(value)
 return Number.isFinite(n)&&n>=0&&n<=max?String(n):''
}
export function validFields(values){
 return Array.isArray(values)&&values.length===9&&values.every((v,i)=>score(v,i<5?10:100)!=='')&&Math.abs(values.slice(5).reduce((sum,v)=>sum+Number(v),0)-100)<=.050000001
}
export function savedProfile(academic,disc){
 const marks=MARK_KEYS.map(k=>score(academic?.[k],10))
 const scores=DISC_KEYS.map(k=>disc?.found===true?score(disc[k],100):'')
 const values=[...marks,...scores]
 return {values,academicReady:marks.every(v=>v!==''),discReady:scores.every(v=>v!=='')&&Math.abs(scores.reduce((sum,v)=>sum+Number(v),0)-100)<=.050000001,submittedAt:disc?.found===true?disc.submittedAt:null,profileCode:disc?.found===true?disc.profileCode||disc.primaryType:null,academicVersion:academic?.version??null}
}
