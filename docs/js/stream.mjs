// Изолированные потоки случайных чисел не зависят от действий в других комнатах.
export function stream(seed){
  let h=2166136261
  for(const c of seed) h=Math.imul(h^c.charCodeAt(0),16777619)
  return ()=>{
    h=(h+0x6d2b79f5)|0
    let x=Math.imul(h^(h>>>15),1|h)
    x^=x+Math.imul(x^(x>>>7),61|x)
    return ((x^(x>>>14))>>>0)/4294967296
  }
}
