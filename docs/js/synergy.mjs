import {CARDS,RELICS} from './content.mjs'

// Порядок веток стабилен и может использоваться для разрешения ничьих.
export const heroBuilds=Object.freeze({
  keeper:Object.freeze(['bastion','ward','rush','tavern','regulars']),
  chrono:Object.freeze(['zero','ether','loop','tempest','paradox']),
  alchemist:Object.freeze(['plague','blood','thorn','synthesis','mutagen']),
  mech:Object.freeze(['drone','magnet','battery','foundry','micros']),
  pack:Object.freeze(['altar','leap','hunt','fusion','barrow']),
  pirate:Object.freeze(['bounty','broadside','boarding','flagship','blackMark']),
  dragon:Object.freeze(['roar','forms','cinders','hoard','scarletWing'])
})

// Синергии классовых карт без собственной ветки в Коллекции.
// Простой добор, защита и универсальные атаки остаются нейтральными.
const themes={
  bastion:['toast','warden','barricade','bash','applause','feast'],
  ward:['bubble','oath','crown'],
  rush:['goldleaf','crown'],
  zero:['arc','pulse','delay','rift','lag','rewind'],
  ether:['pulse','delay','stasis','rewind','hour'],
  loop:['tick','cloak','delay','replay','stasis','rewind','hour','supernova'],
  tempest:['spark','jolt','coil','epoch'],
  plague:['flask','mist','catalyst','sting','sap','smog','distill','plague','elixir'],
  blood:['syringe','harvest','smog','distill','elixir'],
  thorn:['hedge','thornshot','pike','shell','briar']
}

// Общие реликвии учитываются только у героя с подходящей веткой.
// У ряда предметов есть вторая связь помимо основной ветки из arsenal.
const equipment={
  bastion:['moon','buckler','anchor','needle','ironVeil'],
  rush:['anvil','quill','leaf','magpie'],
  zero:['flute'],
  ether:['match'],
  plague:['fang'],
  thorn:['thorn','sun','bloodOath'],
  magnet:['glassBell','paladin'],
  leap:['sunFur'],
  boarding:['pin'],
  flagship:['brassFuse']
}

// Индекс строится один раз. Выдача не изменяет build в картотеке и не
// выделяет новый массив для каждого кандидата при каждом броске.
const neutral=Object.freeze([])
function index(catalog,links,allowed){
  const result=Object.create(null)
  for(const [hero,branches] of Object.entries(heroBuilds)){
    const table=result[hero]=Object.create(null)
    for(const [id,entry] of Object.entries(catalog)){
      if(!allowed(entry,hero))continue
      const matches=branches.filter(key=>entry.build===key||links[key]?.includes(id))
      if(matches.length)table[id]=Object.freeze(matches)
    }
  }
  return result
}
const cards=index(CARDS,themes,(c,hero)=>c.hero===hero&&!c.basic)
const relics=index(RELICS,equipment,(r,hero)=>!r.starter&&(!r.set||r.set===hero))
export const cardBranches=(id,hero)=>cards[hero]?.[id]??neutral
export const relicBranches=(id,hero)=>relics[hero]?.[id]??neutral
