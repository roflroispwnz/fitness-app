var foodCategories=[
 ["dairy","Молоко, йогурт и творог"],
 ["grains","Крупы, каши, хлопья и чипсы"],
 ["eggs-cheese","Яйца, сыры и плавленые сырки"],
 ["poultry","Птица, фарш и субпродукты"],
 ["produce","Овощи, зелень и оливки"],
 ["fruit","Фрукты и ягоды"],
 ["meat","Мясо и мясные продукты"],
 ["fish","Рыба и морепродукты"],
 ["nuts","Орехи и семена"],
 ["bread","Хлеб и выпечка"],
 ["pasta","Макароны и бобовые"],
 ["oils","Масла и жиры"],
 ["desserts","Сладости и десерты"],
 ["drinks","Напитки"],
 ["sauces","Соусы и приправы"],
 ["dishes","Супы и готовые блюда"],
 ["fastfood","Фастфуд"]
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
 foodDataRows.concat(extraFoodRows).map(([category,photo,id,name,kcal,protein,fat,carbs,...values])=>({
  category,photo,id,name,kcal,original:values[foodNutrientLabels.length],per100g:true,macros:[protein,fat,carbs],
  nutrients:foodNutrientLabels.map((label,i)=>[label,values[i]]).filter(pair=>pair[1]!=null),
  source:["USDA FoodData Central · "+id,"https://fdc.nal.usda.gov/food-details/"+id+"/nutrients"]
 }))
).sort((a,b)=>a.name.localeCompare(b.name,"ru"));
const foodByName=new Map(foodCatalog.map(p=>[p.name,p]));

var recentAll=false,recentExpanded=false,recentItems=[],recentSelection=null;

function foodSearchHistory(){return load("food-search-history",[])}
function rememberFoodSearch(){
 var query=foodQuery.trim().replace(/\s+/g," ");
 if(!query)return;
 var others=foodSearchHistory().filter(q=>q.toLowerCase()!==query.toLowerCase());
 save("food-search-history",[query,...others].slice(0,10));
}
function searchHistoryView(){
 var history=foodSearchHistory();
 if(!history.length)return "";
 return '<section class="food-history"><div class="row"><h2>Вы искали</h2><button class="diary-link" data-clear-search>Очистить</button></div>'+
  '<div class="food-queries">'+history.map(q=>'<button class="chip" data-query="'+esc(q)+'">'+esc(q)+'</button>').join("")+'</div></section>';
}

// Читаем сам дневник, чтобы учитывать старые записи, исправления и удаления.
function recentDiaryItems(meal){
 var days=[];
 try{
  for(var i=0;i<localStorage.length;i++){
   var key=localStorage.key(i);
   if(/^fit:diary:\d{4}-\d{2}-\d{2}$/.test(key))days.push(key.slice(4));
  }
 }catch{return []}
 var items=new Map();
 for(var day of days.sort().reverse()){
  var entries=load(day,[]).flatMap(([,list],m)=>meal===null||meal===m?list:[]);
  entries.reverse().sort((a,b)=>(b.addedAt||0)-(a.addedAt||0));
  for(var entry of entries){
   var name=entry.name.trim().toLowerCase().replace(/ё/g,"е");
   if(!items.has(name))items.set(name,entry);
   if(items.size===30)return [...items.values()];
  }
 }
 return [...items.values()];
}
function recentFoodView(){
 recentItems=recentDiaryItems(recentAll?null:pickerMeal);
 var rows=recentItems.slice(0,recentExpanded?30:4).map((item,i)=>
  '<button class="food-product-row" data-recent="'+i+'"><span>'+esc(item.name)+'</span><span class="mute">'+foodNumber(item.kcal)+' ккал<small>'+esc(item.portion)+'</small></span></button>'
 ).join("");
 return '<section class="recent-food"><h2>Недавние</h2><div class="diary-tabs">'+
  [mealNames[pickerMeal],"Все приёмы"].map((label,i)=>'<button class="chip" data-recent-scope="'+i+'" aria-pressed="'+(!!i===recentAll)+'">'+label+'</button>').join("")+'</div>'+
  (rows||'<p class="mute">Здесь появятся продукты, которые вы добавите в дневник.</p>')+
  (recentItems.length>4?'<button class="diary-link" data-expand-recent>'+(recentExpanded?'Свернуть':'Показать все ('+recentItems.length+')')+'</button>':'')+
  '</section><h2>Все продукты</h2>';
}

function resetFoodCatalog(meal=null){
 recentAll=false;recentExpanded=false;recentItems=[];recentSelection=null;
 foodCategory=null;foodProduct=null;foodQuery="";pickerMeal=meal;
 foodGuideScroll=0;foodProductScroll=0;
}
function foodUnit(product){return product.basis==="100 мл"?"мл":"г"}
function portionValues(product,amount){
 return [product.kcal,...product.macros].map(value=>Number((value*amount/100).toFixed(1)));
}
function foodResults(){
 var terms=foodTokens(foodQuery);
 if(!foodCategory&&!terms.length){
  return searchHistoryView()+(pickerMeal===null?'':recentFoodView())+'<div class="food-guide-list">'+foodCategories.map(([id,title])=>
   '<button type="button" class="food-guide-tile" data-food-category="'+id+'"><img loading="lazy" src="assets/guide/food/'+id+'.jpg" alt="" width="960" height="540"><span>'+esc(title)+'</span></button>'
  ).join("")+'</div>';
 }
 var matches=foodMatches(terms,foodCategory?.[0]);
 var suggestion=foodSuggestions(terms,matches);
 var rows=matches.map(({index})=>{
  var p=foodCatalog[index];
  return '<button class="food-product-row" data-food-product="'+index+'"><span>'+esc(p.name)+'</span><span class="mute">'+
   (p.macros?p.kcal+' ккал<small>на 100 '+foodUnit(p)+'</small>':'Уточнить')+'</span></button>';
 }).join("");
 return suggestion+'<div class="food-product-list">'+(rows||'<p class="mute">Ничего не найдено. Попробуйте другое название.</p>')+'</div>';
}
function vFoodGuide(){
 var back='<button type="button" class="exercise-guide-icon" id="food-guide-back" aria-label="Назад">'+svg("guideBack")+'</button>';
 if(foodProduct!==null)return vFoodProduct(back);
 var title=foodCategory?foodCategory[1]:pickerMeal===null?"Таблица калорийности":mealNames[pickerMeal];
 return '<section class="nutrition-guide"><header class="exercise-guide-header food-guide-header">'+back+'<h1>'+esc(title)+'</h1></header>'+
  '<label class="exercise-guide-search">'+svg("guideSearch")+'<input type="search" id="catalog-search" maxlength="120" autocomplete="off" aria-label="Поиск продуктов" placeholder="'+(foodCategory?'Поиск в разделе':'Поиск по всем продуктам')+'" value="'+esc(foodQuery)+'"></label>'+
  '<div id="catalog-results">'+foodResults()+'</div></section>';
}
function foodMacros(values){
 return '<dl class="card food-product-macros">'+["Ккал","Белки, г","Жиры, г","Углеводы, г"].map((label,i)=>
  '<div><dt>'+label+'</dt><dd>'+values[i].toLocaleString("ru-RU")+'</dd></div>'
 ).join("")+'</dl>';
}
function foodPortion(product){
 var meal=pickerMeal??0;
 var amount=recentSelection?.amount??100;
 return '<form id="catalog-portion" class="card"><div class="diary-fields"><label>Порция, '+foodUnit(product)+'<input name="amount" type="number" step="0.1" min="0.1" required inputmode="decimal" value="'+amount+'"></label>'+
  '<label>Приём пищи<select name="meal">'+mealNames.map((name,i)=>'<option value="'+i+'" '+(i===meal?'selected':'')+'>'+name+'</option>').join("")+'</select></label></div>'+
  '<label>Дата<input type="date" name="day" required value="'+foodDate+'"></label>'+
  '<div id="portion-result" aria-live="polite">'+foodMacros(portionValues(product,amount))+'</div>'+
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

// A few sheets have uneven rows or columns. Their measured boundaries are
// in tile units, so the first and last edges are always 0 and the tile count.
function photoAxis(index,count,edges){
 const start=edges?.[index]??index;
 const end=edges?.[index+1]??index+1;
 const inset=0.025;
 const scale=100/(end-start-2*inset);
 return {size:count*scale,offset:-(start+inset)*scale};
}
const foodPhotos=new Map();
foodPhotoSheets.forEach(({columns,products,columnsAt,rowsAt},sheet)=>{
 const rows=products.length/columns;
 const horizontal=Array.from({length:columns},(_,i)=>photoAxis(i,columns,columnsAt));
 const vertical=Array.from({length:rows},(_,i)=>photoAxis(i,rows,rowsAt));
 products.forEach((key,i)=>{
  if(key==null)return;
  foodPhotos.set(key,{sheet,x:horizontal[i%columns],y:vertical[Math.floor(i/columns)]});
 });
});

function foodProductPhoto(product){
 const frame=foodPhotos.get(product.id??product.name);
 if(!frame){
  // The original acidophilus cards have individual full-size photos.
  if(!product.photo?.startsWith("acidophilus-"))return "";
  return '<img class="food-product-photo" src="assets/guide/food/'+product.photo+'.jpg" alt="" width="800" height="600">';
 }
 const {sheet,x,y}=frame;
 const style='width:'+x.size+'%;height:'+y.size+'%;left:'+x.offset+'%;top:'+y.offset+'%';
 return '<div class="food-product-photo food-photo-frame"><img src="assets/guide/food/photos/'+sheet+'.webp" alt="" style="'+style+'"></div>';
}

function vFoodProduct(back){
 var p=foodCatalog[foodProduct];
 var header='<article class="food-product-detail"><header class="food-guide-header">'+back+'</header>'+
  foodProductPhoto(p)+'<h1>'+esc(p.name)+'</h1>';
 if(!p.macros)return header+foodLabelEditor(p)+'</article>';
 var nutrients=(p.nutrients||[]).map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+value.toLocaleString("ru-RU")+'</dd></div>').join("");
 var density=p.per100g?p.kcal/100:null;
 var factor=p.inflammatoryFactor;
 return header+(p.original?'<p class="mute">'+esc(p.original)+'</p>':'')+foodPortion(p)+(p.custom?foodLabelEditor(p):'')+'<h2>Пищевая ценность на 100 '+foodUnit(p)+'</h2>'+foodMacros([p.kcal,...p.macros])+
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
   var selector=recentSelection?'[data-recent="'+recentSelection.index+'"]':'[data-food-product="'+index+'"]';
   recentSelection=null;foodProduct=null;render();
   document.querySelector(selector)?.focus({preventScroll:true});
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
   plan[meal][1].push({addedAt:Date.now(),name:product.name,portion:amount+" "+foodUnit(product),kcal,macros});
   save(foodKey(),plan);showDiaryMeal(meal);
  };
  return;
 }
 var results=$("#catalog-results");
 var search=$("#catalog-search");
 search.oninput=()=>{foodQuery=search.value;results.innerHTML=foodResults()};
 search.onkeydown=e=>{
  if(e.key==="Enter"&&!e.isComposing&&results.querySelector("[data-food-product]")){
   rememberFoodSearch();search.blur();
  }
 };
 results.onclick=e=>{
  var row=e.target.closest("[data-food-product]"),tile=e.target.closest("[data-food-category]");
  var button=e.target.closest("button");
  if(!button)return;
  var data=button.dataset;
  if("query" in data){
   search.value=data.query;search.oninput();search.focus({preventScroll:true});return;
  }
  if("clearSearch" in data||"recentScope" in data||"expandRecent" in data){
   if("clearSearch" in data)save("food-search-history",[]);
   if("recentScope" in data){recentAll=data.recentScope==="1";recentExpanded=false}
   if("expandRecent" in data)recentExpanded=!recentExpanded;
   results.innerHTML=foodResults();return;
  }
  if("recent" in data){
   var item=recentItems[Number(data.recent)],product=foodByName.get(item.name);
   var amount=parseFloat(item.portion.replace(",","."));
   var matches=product?.macros&&amount&&item.portion===amount+" "+foodUnit(product)&&
    portionValues(product,amount).every((value,i)=>value===(i?item.macros?.[i-1]:item.kcal));
   if(!matches){
    var meal=pickerMeal;
    showDiaryMeal(meal);
    var manual=document.querySelector('[data-meal="'+meal+'"] [data-manual]');
    manual.dispatchEvent(new CustomEvent("repeat-food",{detail:item}));
    return;
   }
   foodProductScroll=pageScroller().scrollTop;
   recentSelection={amount,index:data.recent};
   foodProduct=foodCatalog.indexOf(product);
  }else if(row){
   rememberFoodSearch();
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
