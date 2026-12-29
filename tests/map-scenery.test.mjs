import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {biomeKeys} from '../docs/js/biomes.mjs'
import {mapArt} from '../docs/js/map-art.mjs'
import {isWinterHoliday} from '../docs/js/winter.mjs'

test('Семь самостоятельных статичных пейзажей с координатами карты',()=>{
 const scenes=biomeKeys.map(id=>mapArt(id))
 assert.equal(new Set(scenes).size,7)
 for(const svg of scenes){
  assert.match(svg,/^<svg [^>]*viewBox="0 0 372 1360"/)
  assert.match(svg,/<path /)
  assert(Buffer.byteLength(svg)<32768)
  assert((svg.match(/<linearGradient\b/g)||[]).length<=3)
  assert.doesNotMatch(svg,/<(?:script|filter|animate\w*|set|image|foreignObject)\b|\bon\w+\s*=|\bfilter=|url\((?!#)|href="(?!#)/i)
  assert.doesNotMatch(svg.replace('xmlns="http://www.w3.org/2000/svg"',''),/https?:|\/\/|data:|javascript:/i)
  for(const [,id] of svg.matchAll(/(?:url\(#|href="#)([\w-]+)/g))assert(svg.includes('id="'+id+'"'),id)
 }
 // В Node нет DOMParser. Разбираем весь набор за один вызов стандартной библиотеки Python.
 execFileSync(process.platform==='win32'?'python':'python3',['-c',`
import json,sys,xml.etree.ElementTree as xml
for source in json.load(sys.stdin):
    root=xml.fromstring(source)
    assert root.tag=='{http://www.w3.org/2000/svg}svg'
    ids=[node.attrib['id'] for node in root.iter() if 'id' in node.attrib]
    assert len(set(ids))==len(ids)
`],{input:JSON.stringify(scenes)})
})

test('Огоньки включаются в декабре и январе по московской дате',()=>{
 for(const day of ['2026-12-01','2026-12-29','2027-01-31'])assert.equal(isWinterHoliday(day),true,day)
 for(const day of ['2026-11-30','2027-02-01','2026-07-15'])assert.equal(isWinterHoliday(day),false,day)
})

test('Карта и гирлянды не перехватывают ввод. Мерцают только лампы, пока разрешено движение',()=>{
 const read=path=>readFileSync(new URL('../docs/'+path,import.meta.url),'utf8')
 const css=read('css/v611.css').replace(/\s/g,'')
 for(const name of ['garlands','map-scenery'])assert.match(css.split('.'+name+'{')[1].split('}')[0],/pointer-events:none/)
 assert.doesNotMatch(css,/filter:|drop-shadow|box-shadow|will-change/)
 for(const mode of ['html[data-power-saving]','html[data-idle-paused]','prefers-reduced-motion:reduce']){
  assert(css.includes(mode))
  assert.match(css.slice(css.indexOf(mode)),/^[^}]*\.winter-lights\{animation:none!important/)
 }
 assert.match(css,/@keyframeswinter-glow\{from\{opacity:[.\d]+\}to\{opacity:[.\d]+\}\}/)
 for(const name of ['winter','map-art'])assert.doesNotMatch(read('js/'+name+'.mjs'),/requestAnimationFrame|setTimeout|setInterval|<filter\b|feGaussianBlur/)
})
