"""Проверка всех иллюстраций в браузерном формате без зависимости от DOM."""
import json
from pathlib import Path
import re
import subprocess
import unittest
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
import * as C from './docs/js/content.mjs'
import * as art from './docs/js/art.mjs'
import {sceneArt} from './docs/js/lore.mjs'
import {biomeKeys} from './docs/js/biomes.mjs'
import {biomeFoes} from './docs/js/biome-foes.mjs'
const images = Object.fromEntries([...biomeKeys,'vault'].map(name=>[name,sceneArt(name)]))
images['shop/shelf']=art.tavernShelf()
images['shop/counter']=art.counterArt()
for (const [fn,catalogue] of [
  ['heroArt',C.HEROES], ['spiritArt',{wolf:1,frog:1,phoenix:1,bear:1}],
  ['enemyArt',C.ENEMIES], ['cardArt',C.CARDS],
  ['potionArt',C.POTIONS], ['relicArt',C.RELICS], ['icon',C.STATUS],
  ['nodeArt', {fight:1,elite:1,shop:1,rest:1,event:1,boss:1}]
]) {
  const designs = new Set()
  for (const id of Object.keys(catalogue)) {
    const svg = art[fn](id)
    const stamp = svg.replaceAll(/av[0-9]+-/g, 'art-')
    if (designs.has(stamp) && fn!=='icon') throw Error('Повтор рисунка '+id)
    designs.add(stamp)
    images[fn+'/'+id]=svg
  }
}
const scenes=new Set([...biomeKeys,'vault'].map(k=>images[k].replaceAll(/av[0-9]+-/g,'art-')))
if(scenes.size!==8)throw Error('У биома нет собственной сцены')
if(!biomeFoes.every(({id})=>images['enemyArt/'+id]))throw Error('Неполный бестиарий')
for(const mode of ['portrait','waist','face','full']){
  for(const pose of ['base','shop','follow','love','shock','smug','walk','victory-wheel','positive-finish','rage','sad','sit-grounded'])
    images['mascot/'+pose+'/'+mode]=art.mascotArt(pose,mode)
}
process.stdout.write(JSON.stringify(images))
"""

def validate_paths(doc, name):
    """Отлавливает неполные команды, которые XML-парсер пропускает."""
    arity = dict(m=2, l=2, c=6, s=4, q=4, t=2, h=1, v=1, a=7, z=0)
    for path in doc.iter("{http://www.w3.org/2000/svg}path"):
        data = path.attrib["d"]
        assert data[:1] in ("M", "m"), name
        for cmd, args in re.findall(r"([a-df-zA-DF-Z])([^a-df-zA-DF-Z]*)", data):
            values = re.findall(r"[-+]?(?:[0-9]*\.)?[0-9]+(?:[Ee][-+]?\d+)?", args)
            n = arity[cmd.lower()]
            if n:
                assert values and len(values) % n == 0, (name, data)
            else:
                assert not values, (name, data)


def validate_art():
    images = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e", SCRIPT], cwd=ROOT, timeout=30
    ))
    identifiers = set()
    for name, svg in images.items():
        doc = ElementTree.fromstring(svg)
        assert doc.tag == "{http://www.w3.org/2000/svg}svg", name
        assert doc.attrib["viewBox"].startswith("0 0 "), name
        assert not re.search(r"undefined|NaN|Infinity|#@", svg), name
        validate_paths(doc, name)
        defined = [e.attrib["id"] for e in doc.iter() if "id" in e.attrib]
        assert len(defined) == len(set(defined)), name
        assert identifiers.isdisjoint(defined), name
        assert set(re.findall(r"url\(#(.*?)\)", svg)).issubset(defined), name
        identifiers.update(defined)
    return len(images)


class ArtTests(unittest.TestCase):
    def test_art(self):
        self.assertGreater(validate_art(), 150)


if __name__ == "__main__":
    print(validate_art(), "SVG OK")

