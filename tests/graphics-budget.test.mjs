import test from 'node:test'
import assert from 'node:assert/strict'

test('Разрешение таверны, атмосферы и боевых эффектов зависит от экрана и экономии заряда',async()=>{
 const media={matches:true}
 let eco=false
 globalThis.matchMedia=()=>media
 globalThis.window={devicePixelRatio:3}
 globalThis.document={documentElement:{hasAttribute:name=>name==='data-power-saving'&&eco}}
 try{
  const {sceneryRatio,atmosphereRatio,fxRatio}=await import('../docs/js/display-budget.mjs')
  const ratios=()=>[sceneryRatio(),atmosphereRatio(),fxRatio()]
  assert.deepEqual(ratios(),[1.5,.55,1.25])
  eco=true
  assert.deepEqual(ratios(),[1,.55,1])
  media.matches=false
  assert.deepEqual(ratios(),[1,1.5,1])
  eco=false
  assert.deepEqual(ratios(),[1.5,1.5,2])
  window.devicePixelRatio=1.25
  assert.deepEqual(ratios(),[1.25,1.25,1.25])
  delete window.devicePixelRatio
  assert.deepEqual(ratios(),[1,1,1])
 }finally{
  delete globalThis.window
  delete globalThis.document
  delete globalThis.matchMedia
 }
})
