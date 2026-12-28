var foodCategories=[
 ["dairy","Молоко, йогурт и творог"],
 ["grains","Крупы, каши, хлопья и чипсы"],
 ["eggs-cheese","Яйца, сыры и плавленые сырки"],
 ["poultry","Птица, фарш и субпродукты"],
 ["produce","Овощи, зелень и оливки"]
];
var foodCategory=null, foodGuideScroll=0;
var foodProduct=null, foodProductScroll=0, foodQuery="", pickerMeal=null;

const foodNutrientLabels=["Клетчатка, г","Сахара, г","Насыщенные жиры, г","Холестерин, мг","Натрий, мг","Калий, мг","Кальций, мг","Магний, мг","Железо, мг","Фосфор, мг","Витамин C, мг","Витамин A, МЕ","Витамин B12, мкг"];
function dairyEntry(product){
 var entry={...product,category:"dairy"};
 if(!entry.macros){
  entry.custom=true;
  var values=load("food-label:"+entry.name,null);
  if(values)Object.assign(entry,{kcal:values[0],macros:values.slice(1),per100g:true});
 }
 return entry;
}
const foodCatalog=dairyProducts.map(dairyEntry).concat(additionalFoods,
 foodDataRows.map(([category,photo,id,name,kcal,protein,fat,carbs,...values])=>({
  category,photo,name,kcal,per100g:true,macros:[protein,fat,carbs],
  nutrients:foodNutrientLabels.map((label,i)=>[label,values[i]]).filter(pair=>pair[1]!=null),
  source:["USDA FoodData Central · "+id,"https://fdc.nal.usda.gov/food-details/"+id+"/nutrients"]
 }))
).sort((a,b)=>a.name.localeCompare(b.name,"ru"));
const foodByName=new Map(foodCatalog.map(p=>[p.name,p]));

function resetFoodCatalog(meal=null){
 foodCategory=null;foodProduct=null;foodQuery="";pickerMeal=meal;
 foodGuideScroll=0;foodProductScroll=0;
}
function foodUnit(product){return product.basis==="100 мл"?"мл":"г"}
function portionValues(product,amount){
 return [product.kcal,...product.macros].map(value=>Number((value*amount/100).toFixed(1)));
}
function foodWords(text){
 return text.toLowerCase().replace(/ё/g,"е").replace(/(\d),(\d)/g,"$1.$2").split(/[^а-яa-z0-9.]+/).filter(Boolean).map(word=>{
  if(/^кури(ц|н)/.test(word))return "кури";
  if(/^греч(к|нев)/.test(word))return "гречк";
  if(/^овсян/.test(word))return "овсян";
  if(/^сыр[ауы]?$/.test(word))return "сыр";
  if(/^индей/.test(word))return "индей";
  if(/^грудк/.test(word))return "грудк";
  if(/^яй(ц|чн)/.test(word))return "яйц";
  if(/^помидор|^томат/.test(word))return "томат";
  if(/^картош/.test(word))return "картоф";
  if(/^отварн/.test(word))return "варен";
  if(/^огур/.test(word))return "огур";
  if(/^оливк|^маслин/.test(word))return "оливк";
  return word.replace(/(ая|ое|ый|ые|ой|ий|ие|ого|огося)$/,"");
 });
}
const catalogWords=foodCatalog.map(p=>{
 var words=foodWords(p.name);
 if(p.name.includes("грудка")&&!p.name.includes("с кожей"))words.push("филе");
 return words;
});
function foodResults(){
 var terms=foodWords(foodQuery);
 if(!foodCategory&&!terms.length){
  return '<div class="food-guide-list">'+foodCategories.map(([id,title])=>
   '<button type="button" class="food-guide-tile" data-food-category="'+id+'"><img src="assets/guide/food/'+id+'.jpg" alt="" width="960" height="540"><span>'+esc(title)+'</span></button>'
  ).join("")+'</div>';
 }
 var rows=foodCatalog.map((p,index)=>{
  if(foodCategory&&p.category!==foodCategory[0])return "";
  if(!terms.every(term=>catalogWords[index].some(word=>word.startsWith(term))))return "";
  return '<button class="food-product-row" data-food-product="'+index+'"><span>'+esc(p.name)+'</span><span class="mute">'+
   (p.macros?p.kcal+' ккал<small>на 100 '+foodUnit(p)+'</small>':'Уточнить')+'</span></button>';
 }).join("");
 return '<div class="food-product-list">'+(rows||'<p class="mute">Ничего не найдено. Попробуйте другое название.</p>')+'</div>';
}
function vFoodGuide(){
 var back='<button type="button" class="exercise-guide-icon" id="food-guide-back" aria-label="Назад">'+svg("guideBack")+'</button>';
 if(foodProduct!==null)return vFoodProduct(back);
 var title=foodCategory?foodCategory[1]:pickerMeal===null?"Таблица калорийности":mealNames[pickerMeal];
 return '<section class="nutrition-guide"><header class="exercise-guide-header food-guide-header">'+back+'<h1>'+esc(title)+'</h1></header>'+
  '<label class="exercise-guide-search">'+svg("guideSearch")+'<input type="search" id="catalog-search" aria-label="Поиск продуктов" placeholder="'+(foodCategory?'Поиск в разделе':'Поиск по всем продуктам')+'" value="'+esc(foodQuery)+'"></label>'+
  '<div id="catalog-results">'+foodResults()+'</div></section>';
}
function foodMacros(values){
 return '<dl class="card food-product-macros">'+["Ккал","Белки, г","Жиры, г","Углеводы, г"].map((label,i)=>
  '<div><dt>'+label+'</dt><dd>'+values[i].toLocaleString("ru-RU")+'</dd></div>'
 ).join("")+'</dl>';
}
function foodPortion(product){
 var meal=pickerMeal??0;
 return '<form id="catalog-portion" class="card"><div class="diary-fields"><label>Порция, '+foodUnit(product)+'<input name="amount" type="number" step="0.1" min="0.1" required inputmode="decimal" value="100"></label>'+
  '<label>Приём пищи<select name="meal">'+mealNames.map((name,i)=>'<option value="'+i+'" '+(i===meal?'selected':'')+'>'+name+'</option>').join("")+'</select></label></div>'+
  '<label>Дата<input type="date" name="day" required value="'+foodDate+'"></label>'+
  '<div id="portion-result" aria-live="polite">'+foodMacros(portionValues(product,100))+'</div>'+
  '<button class="btn">Добавить в дневник питания</button></form>';
}
function foodProductIndex(title,label,marker){
 var available=typeof marker==="number";
 return '<h2>'+esc(title)+'</h2><div class="food-product-index'+(available?'':' is-unavailable')+'"><i aria-hidden="true"'+
  (available?' style="--marker:'+marker+'%"':'')+'></i><span>'+esc(label)+'</span></div>';
}
function foodLabelEditor(p){
 var values=p.macros?[p.kcal,...p.macros]:[];
 return '<details class="card catalog-label" '+(p.macros?'':'open')+'><summary>'+(p.macros?'Ваши данные с упаковки':'Уточните состав продукта')+'</summary>'+
  '<p class="mute">Введите КБЖУ на 100 г с упаковки. Данные сохранятся на этом устройстве.</p>'+
  '<form id="catalog-label"><div class="diary-fields">'+foodFields(values,false)+'</div><button class="chip">Сохранить состав</button></form></details>';
}

function vFoodProduct(back){
 var p=foodCatalog[foodProduct];
 var header='<article class="food-product-detail"><header class="food-guide-header">'+back+'</header>'+
  '<img class="food-product-photo" src="assets/guide/food/'+(p.photo||p.category)+'.jpg" alt="" width="800" height="600"><h1>'+esc(p.name)+'</h1>';
 if(!p.macros)return header+foodLabelEditor(p)+'</article>';
 var nutrients=(p.nutrients||[]).map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+value.toLocaleString("ru-RU")+'</dd></div>').join("");
 var density=p.per100g?p.kcal/100:null;
 var factor=p.inflammatoryFactor;
 return header+foodPortion(p)+(p.custom?foodLabelEditor(p):'')+'<h2>Пищевая ценность на 100 '+foodUnit(p)+'</h2>'+foodMacros([p.kcal,...p.macros])+
  '<dl class="food-product-nutrients">'+nutrients+'</dl>'+
  foodProductIndex("Индекс плотности калорий",density===null?"Нет данных на 100 г":density.toLocaleString("ru-RU")+" ккал/г",density===null?null:Math.min(100,density/9*100))+
  (factor?foodProductIndex("Воспалительный фактор",factor.label,factor.marker):"")+
  (p.source?'<p><a class="catalog-source" href="'+esc(p.source[1])+'" target="_blank" rel="noopener noreferrer">'+esc(p.source[0])+' ↗</a></p>':'')+'</article>';
}

function showDiaryMeal(meal){
 resetFoodCatalog();
 S.tab="food";foodProgress=false;openMeal=meal;guidePage=null;
 render();
 var section=document.querySelector('[data-meal="'+meal+'"]');
 section.scrollIntoView({block:"center"});
}
function bindFoodGuide(){
 $("#food-guide-back").onclick=()=>{
  if(foodProduct!==null){
   var index=foodProduct;
   foodProduct=null;render();
   document.querySelector('[data-food-product="'+index+'"]')?.focus({preventScroll:true});
   pageScroller().scrollTo(0,foodProductScroll);
  }else if(foodCategory){
   var id=foodCategory[0];
   foodCategory=null;foodQuery="";render();
   document.querySelector('[data-food-category="'+id+'"]').focus({preventScroll:true});
   pageScroller().scrollTo(0,foodGuideScroll);
  }else if(pickerMeal!==null)showDiaryMeal(pickerMeal);
  else {guidePage=null;render();pageScroller().scrollTo(0,0)}
 };
 if(foodProduct!==null){
  var product=foodCatalog[foodProduct];
  if(product.custom){
   var label=$("#catalog-label");
   label.querySelectorAll("input").forEach(field=>{field.required=true;field.step="0.01"});
   label.onsubmit=e=>{
    e.preventDefault();
    var values=foodValues(label);
    save("food-label:"+product.name,values);
    Object.assign(product,{kcal:values[0],macros:values.slice(1),per100g:true});
    render();pageScroller().scrollTo(0,0);
   };
   if(!product.macros)return;
  }
  var form=$("#catalog-portion"),fields=form.elements;
  fields.amount.oninput=()=>{
   $("#portion-result").innerHTML=fields.amount.validity.valid?foodMacros(portionValues(product,fields.amount.valueAsNumber)):"";
  };
  form.onsubmit=e=>{
   e.preventDefault();
   var amount=fields.amount.valueAsNumber,meal=Number(fields.meal.value);
   var [kcal,...macros]=portionValues(product,amount);
   foodDate=fields.day.value;
   var plan=foodPlan();
   plan[meal][1].push({name:product.name,portion:amount+" "+foodUnit(product),kcal,macros});
   save(foodKey(),plan);showDiaryMeal(meal);
  };
  return;
 }
 var results=$("#catalog-results");
 $("#catalog-search").oninput=e=>{foodQuery=e.target.value;results.innerHTML=foodResults()};
 results.onclick=e=>{
  var row=e.target.closest("[data-food-product]"),tile=e.target.closest("[data-food-category]");
  if(row){
   foodProductScroll=pageScroller().scrollTop;
   foodProduct=Number(row.dataset.foodProduct);
  }else if(tile){
   foodGuideScroll=pageScroller().scrollTop;
   foodCategory=foodCategories.find(c=>c[0]===tile.dataset.foodCategory);
   foodQuery="";
  }else return;
  render();pageScroller().scrollTo(0,0);
 };
}
