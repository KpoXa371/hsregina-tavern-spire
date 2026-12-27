// Технические границы чисел в интерфейсе. Энергия ограничена отдельно.
export const TECH_LIMIT=999, ENERGY_LIMIT=15, POISON_LIMIT=9999
export const ENRICH_LIMIT=TECH_LIMIT, PULSE_LIMIT=3
export const droneLimit=d=>d.type==='energy'?3:TECH_LIMIT
const blockCapacity=9999
export const statGain=(st,key,n)=>Math.max(0,Math.min(n,TECH_LIMIT-(st[key]||0)))
export const blockGain=(b,n)=>Math.max(0,Math.min(n,blockCapacity-(b.block||0)))
export function gainEnergy(b,n=1){
  if(b.energy<ENERGY_LIMIT)b.energy=Math.min(ENERGY_LIMIT,b.energy+n)
}

// Старые партии сохраняют все накопления в пределах разрядности интерфейса.
export function restoreLimits(b){
  if(!b)return
  if(b.block>blockCapacity)b.block=blockCapacity
  for(const key of ['str','dex','enrich','microbots','packPower'])if(b.status?.[key]>TECH_LIMIT)b.status[key]=TECH_LIMIT
  for(const enemy of b.enemies||[]){
    if(enemy.status?.poison>POISON_LIMIT)enemy.status.poison=POISON_LIMIT
    for(const key of ['corrosion','burn'])if(enemy.status?.[key]>TECH_LIMIT)enemy.status[key]=TECH_LIMIT
  }
  if(b.growth>TECH_LIMIT)b.growth=TECH_LIMIT
  for(const d of b.pack||[]){
    for(const key of ['hp','bonus','spring'])if(d[key]>TECH_LIMIT)d[key]=TECH_LIMIT
    const maxJumps=TECH_LIMIT-Number(d.kind==='frog')
    if(d.jumps>maxJumps)d.jumps=maxJumps
  }
  if(b.pulses>PULSE_LIMIT)b.pulses=PULSE_LIMIT
  if(b.energy>ENERGY_LIMIT)b.energy=ENERGY_LIMIT
  for(const d of b.drones||[])if(d.power>droneLimit(d))d.power=droneLimit(d)
}
