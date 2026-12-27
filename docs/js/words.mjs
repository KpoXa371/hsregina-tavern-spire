// Форма существительного при целом числе. Число может выводиться отдельно цветным фрагментом.
export function form(n,one,few,many){
  const value=Math.abs(n), last=value%10
  if(value%100>=11&&value%100<=14)return many
  return last===1?one:last>=2&&last<=4?few:many
}

// Отделяем результат обмена от типа и редкости отдаваемой карты.
export const tradeCaption=label=>label?'→ Получите: '+label:''
