// Both the diary picker and the guide use this index.
const foodLemmas=new Map();
for(const line of foodForms){
 const [base,...variants]=line.split(" ");
 for(const word of variants)foodLemmas.set(word,base);
}
const foodAliases=new Map();
for(const line of [
 "гречка греча гречиха гречневый", "помидор томат томатный", "картофель картошка картофельный",
 "курица кура куриный", "индейка индюшка индюшиный", "яйцо яичный", "овсянка овсяный геркулес",
 "сельдь селедка", "свекла буряк", "перловка перловый", "пшено пшенный", "манка манный",
 "оливки оливка маслина", "яблоко яблочко", "творог творожок творожный", "говядина говяжий",
 "свинина свиной", "баранина бараний", "телятина телячий", "рис рисовый", "молоко молочный",
 "макароны макарошки", "петрушка петрушечка", "морковь морковка", "огурец огурчик",
 "семечки семечко семена семя", "сырок сырки", "шоколад шоколадный", "сахар сахарный",
 "вареный отварной варка отварить варить варенный", "жареный жарка жарить обжаренный",
 "запеченный запеченый запекание печеный", "тушеный тушение", "копченый копчение",
 "сушеный сухой сушка", "замороженный заморозка", "готовый приготовление приготовленный",
 "арахис арахисовый", "миндаль миндальный", "банан банановый","апельсин апельсиновый",
 "лимон лимонный", "вишня вишневый", "груша грушевый", "клубника клубничный",
 "бургер гамбургер", "сэндвич сандвич бутерброд", "блин блинчик", "рыба рыбный",
 "йогурт йогуртовый", "цельнозерновой цельнозерновый"
]){
 const words=line.split(" ");
 for(const word of words)foodAliases.set(foodLemmas.get(word)||word,words[0]);
}
function foodTokens(text){
 return text.toLowerCase().replace(/ё/g,"е").replace(/(\d),(\d)/g,"$1.$2").match(/[а-яa-z]+|\d+(?:\.\d+)?/g)||[];
}
function foodRoot(word){
 const base=foodLemmas.get(word)||word;
 return foodAliases.get(base)||base;
}
const catalogWords=foodCatalog.map(p=>{
 const words=foodTokens(p.name);
 if(p.name.includes("грудка")&&!p.name.includes("с кожей"))words.push("филе");
 if(p.name.startsWith("Лосось · Атлантика"))words.push("семга");
 if(p.category==="fish")words.push(/^(Креветки|Краб|Раки|Мидии|Устрицы|Омар|Моллюски|Морской гребешок|Осьминог|Кальмар)/.test(p.name)?"морепродукты":"рыба");
 if(p.category==="nuts"&&/^(Миндаль|Кешью|Макадамия|Фисташки|Пекан|Фундук|Арахис)/.test(p.name))words.push("орехи");
 if(p.category==="meat")words.push("мясо");
 if(p.category==="fruit")words.push(/^(Клубника|Малина|Голубика|Смородина|Клюква|Ежевика|Крыжовник)/.test(p.name)?"ягоды":"фрукты");
 if(p.name.startsWith("Макароны")||p.name.startsWith("Спагетти"))words.push("паста");
 return {words,hasEnglish:/[a-z]{3}/i.test(p.name),roots:new Set(words.map(foodRoot)),english:foodTokens(p.original||"")};
});

// One insertion, deletion, replacement or adjacent transposition.
function similarFoodWord(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return similarFoodWord(b,a);
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function foodMatches(terms,category){
 const exact=[],similar=[];
 const needles=terms.map(word=>({word,root:foodRoot(word)}));
 const primary=needles.map(n=>n.root);
 catalogWords.forEach(({words,roots,english,hasEnglish},index)=>{
  if(category&&foodCatalog[index].category!==category)return;
  let score=0,correction=null;
  for(const {word,root} of needles){
   if(words.includes(word))continue;
   if(roots.has(root)){score++;continue}
   if(word!=="сыр"&&!/^\d/.test(word)&&words.some(w=>w.startsWith(word))){score+=2;continue}
   if(/^[a-z]/.test(word)&&english.some(w=>w.startsWith(word))){score+=3;continue}
   if(correction||word.length<4||/\d/.test(word))return;
   const candidate=words.find(w=>w.length>=4&&similarFoodWord(word,w));
   if(!candidate)return;
   correction={word,candidate};
  }
  if(terms.length){
   if(!primary.includes(foodRoot(words[0])))score+=6;
   if(hasEnglish)score+=2;
  }
  (correction?similar:exact).push({index,score,correction});
 });
 const matches=exact.length?exact:similar;
 if(terms.length)matches.sort((a,b)=>a.score-b.score||foodCatalog[a.index].name.length-foodCatalog[b.index].name.length);
 return matches;
}


function foodSuggestions(terms,matches){
 if(!terms.length||!matches.length)return "";
 const corrected=!!matches[0].correction;
 const last=terms[terms.length-1];
 if(!corrected&&(last.length<2||/^\d/.test(last)))return "";
 const queries=new Set();
 for(const {index,correction} of matches){
  if(corrected){
   queries.add(terms.map(w=>w===correction.word?correction.candidate:w).join(" "));
  }else{
   const word=catalogWords[index].words.find(w=>w!==last&&(w.startsWith(last)||foodRoot(w)===foodRoot(last)));
   if(word)queries.add([...terms.slice(0,-1),word].join(" "));
  }
  if(queries.size===4)break;
 }
 if(!queries.size)return "";
 return '<div class="catalog-suggestions">'+(corrected?'<small role="status">Возможно, вы искали</small>':'')+
  '<div class="food-queries">'+[...queries].map(q=>'<button class="chip" data-query="'+esc(q)+'">'+esc(q)+'</button>').join("")+'</div></div>';
}
