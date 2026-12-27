// Контрольная версия зафиксирована до правок. При пересчёте меняем только текущие серии.
import {readFileSync, writeFileSync} from 'node:fs'
import {draftProbe} from './draft_report.mjs'
import {storyProbe} from './story-probe.mjs'
import {probeEvents} from './event_probe.mjs'
import {audit} from './audit_balance.mjs'
import {probeCards} from './card_probe.mjs'
import {pairedEconomy} from './economy_probe.mjs'
import {stressBuilds} from './stress-builds.mjs'

export async function measurements(){
 const before=JSON.parse(readFileSync(new URL('./reference-v52.json',import.meta.url)))
 const after={audit:await audit({plain:500,secret:200,high:200,daily:80,build:350,summit:350})}
 after.events=probeEvents()
 after.draft=draftProbe()
 after.story=await storyProbe()
 after.cards=probeCards()
 after.economy=pairedEconomy(40)
 after.stress=stressBuilds()
 writeFileSync(new URL('./build-stress.json',import.meta.url),JSON.stringify(after.stress,null,2)+'\n')
 return {before,after}
}
