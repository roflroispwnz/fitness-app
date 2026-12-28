/* ---------- Питание ---------- */
function weightMeasurements(){
 // Старые версии добавляли пять демонстрационных недель перед первым замером.
 var demo=[86,85.2,84.5,83.8,83],log=S.wlog;
 var hasDemo=log.length>demo.length && demo.every(function(w,i){
  return log[i].w===w && Date.parse(log[i+1].d)-Date.parse(log[i].d)===7*86400000;
 });
 return hasDemo ? log.slice(demo.length) : log;
}

var selectedWeightDay=null;
function kg(value){
 return value.toLocaleString("ru-RU",{maximumFractionDigits:3})+" кг";
}
function weightChange(value){
 var grams=Math.round(value*1000);
 return grams===0?"Без изменений":(grams>0?"+":"−")+kg(Math.abs(grams)/1000);
}

function weightChart(log){
 var last=log.length-1,selected=log.findIndex(entry=>entry.d===selectedWeightDay);
 if(selected<0)selected=last;
 var point=log[selected],firstTime=Date.parse(log[0].d),span=Date.parse(log[last].d)-firstTime;
 var weights=log.map(entry=>entry.w);
 var low=Math.min(...weights),high=Math.max(...weights);
 var pad=Math.max(0.1,(high-low)*0.15);
 var x=entry=>span?48+248*(Date.parse(entry.d)-firstTime)/span:172;
 var y=w=>122-108*(w-low+pad)/(high-low+2*pad);
 var grid="",dates="",prevX=-Infinity;
 for(var i=0;i<3;i++){
  var value=low-pad+(high-low+2*pad)*i/2;
  grid+='<path d="M48 '+y(value)+'H296" stroke="var(--line)"/><text x="42" y="'+(y(value)+4)+'" text-anchor="end">'+value.toLocaleString("ru-RU",{maximumFractionDigits:2})+'</text>';
 }
 log.forEach((entry,index)=>{
  var pos=x(entry);
  if(index!==last&&(pos-prevX<53||296-pos<53&&index!==0))return;
  prevX=pos;
  dates+='<text x="'+pos+'" y="144" text-anchor="middle">'+entry.d.slice(8)+'.'+entry.d.slice(5,7)+'</text>';
 });
 var points=log.map(entry=>x(entry)+','+y(entry.w)).join(" ");
 var dots=log.map(entry=>'<circle cx="'+x(entry)+'" cy="'+y(entry.w)+'" r="3" fill="var(--brand)"/>').join("");
 return '<div class="row weight-readout"><button class="chip" data-step="-1" aria-label="Предыдущий замер" '+(!selected?'disabled':'')+'>‹</button>'+
  '<div aria-live="polite"><b>'+kg(point.w)+'</b><small>'+fmt(dateOf(point.d))+'</small><small>'+(selected?'К прошлому замеру '+weightChange(point.w-log[selected-1].w):'Первый замер')+'</small></div>'+
  '<button class="chip" data-step="1" aria-label="Следующий замер" '+(selected===last?'disabled':'')+'>›</button></div>'+
  '<svg id="weight-plot" viewBox="0 0 320 152" role="img" aria-label="Замеры веса в килограммах по датам" data-index="'+selected+'">'+
  '<g fill="var(--mute)" font-size="11">'+grid+dates+'</g>'+
  '<path d="M'+x(point)+' 8V127" stroke="var(--brand)" opacity=".45"/>'+
  '<polyline points="'+points+'" fill="none" stroke="var(--brand)" stroke-width="2.8" stroke-linejoin="round"/>'+dots+
  '<circle cx="'+x(point)+'" cy="'+y(point.w)+'" r="5" fill="var(--brand)" stroke="var(--ink)" stroke-width="2"/></svg>';
}

function wcard(){
 var log=weightMeasurements(),first=log[0],last=log[log.length-1],today=dk(new Date());
 var current=last?.w,goal=S.goalW;
 var start=first?Math.round((goal-first.w)*1000):0;
 var remaining=last?Math.round((goal-current)*1000):0;
 var percent=start?Math.min(100,Math.max(0,(1-remaining/start)*100)):remaining?0:100;
 var status=!remaining?"Цель достигнута":(start*remaining<0?"Цель пройдена на ":remaining>0?"Осталось набрать ":"Осталось снизить вес на ")+kg(Math.abs(remaining)/1000);
 var stats=last?'<div class="weight-stats"><div>Ваш вес<b>'+kg(current)+'</b></div><div>Цель<b>'+kg(goal)+'</b></div></div>'+
  (log.length>1?'<div class="row"><span class="mute">С '+fmt(dateOf(first.d))+' · '+kg(first.w)+'</span><b>'+weightChange(current-first.w)+'</b></div>'+
  (start?'<progress max="100" value="'+percent+'"></progress><div class="row"><span>'+status+'</span><b>'+Math.floor(percent+1e-8)+'%</b></div>':'<p>'+status+'</p>'):
  '<p class="mute">'+status+'. Первый замер сохранён. Добавьте вес за другой день, чтобы увидеть изменение в килограммах.</p>'):
  '<p>Сохраните первый замер, чтобы отслеживать вес по датам.</p>';
 return '<section class="card weight-panel">'+(last?'<div id="weight-chart">'+weightChart(log)+'</div>':'')+stats+
  '<details><summary>Изменить цель'+(!last?' · '+kg(goal):'')+'</summary><form id="weight-goal"><label>Цель, кг<input id="gw" type="number" step="0.001" min="30" max="300" required value="'+goal+'"></label><button class="chip">Сохранить</button></form></details></section>'+
  '<form class="card weight-entry" id="weight-entry"><h2>Записать вес</h2><div class="diary-fields"><label>Дата<input id="weight-date" type="date" required max="'+today+'" value="'+today+'"></label>'+
  '<label>Вес, кг<input id="w" type="number" inputmode="decimal" step="0.001" min="30" max="300" required value="'+(last?.d===today?current:"")+'"></label></div>'+
  '<small class="mute">Один замер в день. Повторная запись за ту же дату заменит предыдущую.</small><button class="btn" id="ws">Сохранить замер</button></form>';
}

function bindWeight(){
 var info=$(".bmi-info");
 if(info)info.onclick=()=>{
  var help=$("#bmi-help");
  help.hidden=!help.hidden;
  info.setAttribute("aria-expanded",String(!help.hidden));
 };
 var log=weightMeasurements(),chart=$("#weight-chart");
 if(chart)chart.onclick=e=>{
  var plot=$("#weight-plot"),button=e.target.closest("[data-step]");
  var index=Number(plot.dataset.index);
  if(button)index+=Number(button.dataset.step);
  else if(plot.contains(e.target)){
   var pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(plot.getScreenCTM().inverse()).x;
   var nearest=Infinity;
   plot.querySelectorAll("circle").forEach((dot,i)=>{
    var distance=Math.abs(dot.cx.baseVal.value-pos);
    if(i<log.length&&distance<nearest){nearest=distance;index=i}
   });
  }else return;
  selectedWeightDay=log[index].d;
  chart.innerHTML=weightChart(log);
  if(button)chart.querySelector('[data-step="'+button.dataset.step+'"]').focus({preventScroll:true});
 };
 $("#weight-date").onchange=e=>{
  $("#w").value=log.find(entry=>entry.d===e.target.value)?.w??"";
 };
 $("#weight-entry").onsubmit=e=>{
  e.preventDefault();
  selectedWeightDay=$("#weight-date").value;
  recordWeight($("#w").valueAsNumber,selectedWeightDay);
  render();
 };
 $("#weight-goal").onsubmit=e=>{
  e.preventDefault();
  S.goalW=$("#gw").valueAsNumber;save("goalw",S.goalW);render();
 };
}

var foodDate=dk(new Date()),foodMonth=false,foodProgress=false,openMeal=-1;
var foodLabels=["Ккал","Белки","Жиры","Углеводы"];
var mealNames=["Завтрак","Обед","Перекус","Ужин"];
function foodKey(day=foodDate){return "diary:"+day}
function foodPlan(){return load(foodKey(),mealNames.map(name=>[name,[]]))}
function foodNumber(value){return value.toLocaleString("ru-RU",{maximumFractionDigits:1})}

function foodCalendar(){
 var date=dateOf(foodDate),today=dk(new Date()),start=dateOf(foodDate);
 var measurements=new Set(weightMeasurements().map(entry=>entry.d));
 var days=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],cells="",count=7;
 if(foodMonth){
  start.setDate(1);
  count=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
  cells=days.map(day=>'<small class="cal-weekday">'+day+'</small>').join("")+'<i></i>'.repeat((start.getDay()+6)%7);
 }else start.setDate(start.getDate()-(start.getDay()+6)%7);
 for(var i=0;i<count;i++){
  var key=dk(start),logged=load(foodKey(key),[]).some(meal=>meal[1].length);
  var weighed=measurements.has(key);
  cells+='<button class="cal-day" data-food-date="'+key+'" aria-label="'+fmt(start)+'" aria-pressed="'+(foodDate===key)+'"'+(today===key?' aria-current="date"':'')+'>'+
   (foodMonth?'':'<small>'+days[(start.getDay()+6)%7]+'</small>')+'<b>'+start.getDate()+'</b><span><i class="cal-dot '+(logged?'planned':'')+'"></i><i class="cal-dot '+(weighed?'done':'')+'"></i></span></button>';
  start.setDate(start.getDate()+1);
 }
 return '<section class="card diary-calendar"><div class="cal-toolbar">'+
  '<button class="diary-link" id="food-month" aria-expanded="'+foodMonth+'">'+date.toLocaleDateString("ru-RU",{month:"long",year:"numeric"}).replace(" г.","")+(foodMonth?' ⌃':' ⌄')+'</button>'+
  '<div class="cal-arrows"><button class="chip" data-shift="-1" aria-label="Назад">‹</button><button class="chip" data-shift="1" aria-label="Вперёд">›</button></div></div>'+
  '<div class="cal">'+cells+'</div>'+(foodMonth?'<div class="cal-legend mute"><span><i class="cal-dot planned"></i>Питание</span><span><i class="cal-dot done"></i>Вес</span></div>':'')+'</section>';
}

function foodFields(values,required){
 return foodLabels.map((label,i)=>'<label>'+label+(i?', г':'')+'<input type="number" step="0.1" inputmode="decimal" min="'+(required?0.1:0)+'" name="val'+i+'" value="'+(values[i]??'')+'" '+(required||!i?'required':'')+'></label>').join("");
}
function foodValues(form){
 return foodLabels.map((_,i)=>{
  var field=form.elements['val'+i];
  return field.value===''?null:field.valueAsNumber;
 });
}
function foodSummary(plan){
 var entries=plan.flatMap(meal=>meal[1]),limits=load("diary-targets",[]);
 var totals=foodLabels.map((_,i)=>entries.reduce((sum,item)=>sum+(i?item.macros?.[i-1]??0:item.kcal),0));
 var percent=i=>Math.round(totals[i]/limits[i]*100);
 var bars=foodLabels.slice(1).map((label,i)=>{
  var k=i+1;
  return '<div><small>'+label+'</small><b>'+foodNumber(totals[k])+(limits[k]?' / '+foodNumber(limits[k]):'')+' г</b>'+
   (limits[k]?'<progress max="100" value="'+percent(k)+'"></progress>':'')+'</div>';
 }).join("");
 var incomplete=entries.some(item=>!item.macros||item.macros.includes(null));
 return '<section class="card diary-summary"><div class="row"><div><small class="mute">Калории за день</small><div class="diary-total">'+foodNumber(totals[0])+
  (limits[0]?' <small>/ '+foodNumber(limits[0])+'</small>':'')+' <small>ккал</small></div></div>'+
  (limits[0]?'<div class="diary-ring" style="--pct:'+Math.min(100,percent(0))+'%"><b>'+percent(0)+'%</b></div>':'<button id="set-targets" class="chip">Задать норму</button>')+
  '</div><div class="diary-macros">'+bars+'</div>'+(incomplete?'<small class="mute">БЖУ указаны не для всех продуктов.</small>':'')+
  '<details id="diary-targets" '+(!limits.length?'hidden':'')+'><summary>Изменить дневную норму</summary><form class="food-form"><div class="diary-fields">'+foodFields(limits,true)+'</div><button class="btn">Сохранить</button> <button class="chip" type="button" id="clear-targets">Сбросить</button></form></details></section>';
}

function diaryMeal([title,items],m){
 var paths=["M3 16h18M6 16a6 6 0 0 1 12 0M12 3v3M4 7l2 2M20 7l-2 2M6 20h12","M3 11h18a9 9 0 0 1-18 0ZM8 7V4m4 3V3m4 4V4","M5 5h12v8a6 6 0 0 1-12 0ZM17 7h2a3 3 0 0 1 0 6h-2M4 21h15","M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"];
 var sum=items.reduce((total,item)=>total+item.kcal,0);
 return '<details class="card diary-meal" data-meal="'+m+'" '+(m===openMeal?'open':'')+'><summary>'+
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[m]+'"/></svg>'+esc(title)+'<small>'+foodNumber(sum)+' ккал</small></summary>'+
  items.map((item,i)=>'<button class="food-edit row" data-food-item="'+i+'"><b>'+esc(item.name)+'</b><span>'+esc(item.portion)+' · '+foodNumber(item.kcal)+' ккал ✎</span></button>').join("")+
  '<div data-food-editor></div><div class="diary-actions"><button class="chip" data-food-add>+ Добавить продукт</button><button class="diary-link" data-manual>Вручную</button></div></details>';
}

function bmiCard(){
 var log=weightMeasurements(),height=bodyProfile?.height;
 if(!height||!log.length)return "";
 var area=(height/100)**2,bmi=S.weight/area;
 var change=Math.round((S.weight-log[0].w)/area*10)/10;
 var adult=bodyProfile.age>=20;
 var bands=[
  [18.5,"Недостаточный вес","#78baff"],
  [25,"Норма","#40dfae"],
  [30,"Избыточный вес","#f6d267"],
  [35,"Ожирение I степени","#ffab62"],
  [40,"Ожирение II степени","#ff8181"],
  [Infinity,"Ожирение III степени","#ff647d"]
 ];
 var band=bands.find(([limit])=>bmi<limit);
 var position=Math.max(0,Math.min(100,(bmi-12)/33*100));
 var scale=bands.map(([limit,,color],i)=>{
  var from=i?bands[i-1][0]:12,to=Math.min(limit,45);
  return '<span style="flex:'+(to-from)+';background:'+color+'">'+(i?'<small>'+foodNumber(from)+'</small>':'')+'</span>';
 }).join("");
 // Границы с шагом 0,1 кг внутри интервала 18,5 ≤ ИМТ < 25.
 var min=Math.ceil(185*height*height/10000)/10;
 var max=(Math.ceil(250*height*height/10000)-1)/10;
 var delta=change?(change>0?"+":"−")+foodNumber(Math.abs(change)):"Без изменений";
 return '<section class="card bmi-card"><div class="row"><h2>ИМТ и прогресс</h2>'+
  '<button class="bmi-info" aria-label="Что такое ИМТ?" aria-controls="bmi-help" aria-expanded="false">i</button></div>'+
  '<div id="bmi-help" hidden><p>Индекс массы тела показывает соотношение веса и роста. Для расчёта делим вес в килограммах на квадрат роста в метрах.</p>'+
  '<p>Для всех замеров используем текущий рост из профиля. ИМТ не различает мышцы и жировую ткань, поэтому у людей с развитой мускулатурой он может быть повышен.</p>'+
  (adult?'<p>Зелёный участок соответствует ИМТ от 18,5 до 25, не включая 25. Это общий ориентир для взрослых. Категорию определяем до округления.</p>':'')+
  '<a href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html" target="_blank" rel="noopener noreferrer">Категории ИМТ по CDC ↗</a></div>'+
  '<div class="row"><div><small class="mute">Ваш ИМТ</small><strong>'+bmi.toLocaleString("ru-RU",{minimumFractionDigits:1,maximumFractionDigits:1})+'</strong></div>'+
  (adult?'<b class="bmi-badge" style="--tone:'+band[2]+'">'+band[1]+'</b>':'')+'</div>'+
  (adult?'<div class="bmi-scale" aria-hidden="true">'+scale+'<i style="left:'+position+'%"></i></div>'+
  '<div class="row bmi-stat"><span>Норма при росте '+height+' см</span><b>'+foodNumber(min)+'–'+kg(max)+'</b></div>':
  '<p class="mute">До 20 лет ИМТ оценивают с учётом возраста и пола. Взрослая шкала здесь не применяется.</p>')+
  (log.length>1?'<div class="row bmi-stat"><span>Изменение с '+fmt(dateOf(log[0].d))+'</span><b>'+delta+'</b></div>':
  '<p class="mute">Динамика ИМТ появится после второго замера.</p>')+'</section>';
}

function vFood(){
 if(pickerMeal!==null)return vFoodGuide();
 var plan=foodPlan();
 return '<section class="diary"><div class="row"><h1>Питание</h1>'+
  (foodProgress?'':'<button class="diary-link" id="food-today" aria-label="Вернуться к сегодняшней дате" title="Сегодня">'+fmt(dateOf(foodDate))+'</button>')+'</div>'+
  '<div class="diary-tabs">'+["Дневник питания","Прогресс веса"].map((label,i)=>'<button class="chip" data-food-tab="'+i+'" aria-pressed="'+(foodProgress===!!i)+'">'+label+'</button>').join("")+'</div>'+
  (foodProgress?wcard()+bmiCard():
   foodCalendar()+foodSummary(plan)+'<div class="row diary-heading"><h2>Приёмы пищи</h2></div>'+plan.map(diaryMeal).join(""))+'</section>';
}

function bindFood(){
 if(pickerMeal!==null)return bindFoodGuide();
 document.querySelectorAll("[data-food-tab]").forEach(button=>button.onclick=()=>{
  foodProgress=button.dataset.foodTab==="1";
  render();
 });
 if(foodProgress)return bindWeight();
 function selectDate(key){foodDate=key;openMeal=-1;render()}
 $("#food-today").onclick=()=>{foodMonth=false;selectDate(dk(new Date()))};
 $("#food-month").onclick=()=>{foodMonth=!foodMonth;render()};
 document.querySelectorAll("[data-food-date]").forEach(b=>b.onclick=()=>selectDate(b.dataset.foodDate));
 document.querySelectorAll("[data-shift]").forEach(b=>b.onclick=()=>{
  var date=dateOf(foodDate),step=Number(b.dataset.shift);
  if(foodMonth)date.setMonth(date.getMonth()+step,1);
  else date.setDate(date.getDate()+step*7);
  selectDate(dk(date));
 });
 var targets=$("#diary-targets");
 if($("#set-targets"))$("#set-targets").onclick=()=>{
  targets.hidden=false;targets.open=true;targets.querySelector("input").focus();
 };
 targets.querySelector("form").onsubmit=e=>{
  e.preventDefault();save("diary-targets",foodValues(e.target));render();
 };
 $("#clear-targets").onclick=()=>{save("diary-targets",[]);render()};
 document.querySelectorAll("[data-meal]").forEach(bindDiaryMeal);
}

function bindDiaryMeal(section){
 var m=Number(section.dataset.meal),editor=section.querySelector("[data-food-editor]"),add=section.querySelector("[data-food-add]");
 function edit(index,previous){
  var plan=foodPlan(),items=plan[m][1],item=items[index]||previous;
  add.parentElement.hidden=true;
  editor.innerHTML='<form class="food-form"><label>Название<input name="product" required maxlength="120"></label>'+
   '<label>Порция<input name="portion" required maxlength="50" placeholder="150 г"></label>'+
   '<small class="mute">На всю порцию · БЖУ по желанию</small><div class="diary-fields">'+foodFields([item?.kcal,...(item?.macros||[])],false)+'</div>'+
   '<div class="diary-actions"><button class="btn">Сохранить</button><button type="button" class="chip" data-cancel>Отмена</button>'+
   (items[index]?'<button type="button" class="diary-link" data-remove>Удалить</button>':'')+'</div></form>';
  var form=editor.firstElementChild,f=form.elements;
  f.product.value=item?.name||"";
  f.portion.value=item?.portion||"";
  f.product.focus();
  function calculate(){
   var product=foodByName.get(f.product.value.trim());
   if(!product?.macros)return;
   var unit=foodUnit(product);
   if(!f.portion.value)f.portion.value="100 "+unit;
   var match=f.portion.value.trim().match(/^(\d+(?:[.,]\d+)?)\s*(г|мл)?$/i);
   if(!match||match[2]&&match[2].toLowerCase()!==unit)return;
   portionValues(product,Number(match[1].replace(",","."))).forEach((value,i)=>f["val"+i].value=value);
  }
  f.product.oninput=f.portion.oninput=calculate;
  function commit(){
   save(foodKey(),plan);openMeal=m;render();
   document.querySelector('[data-meal="'+m+'"] [data-food-add]').focus({preventScroll:true});
  }
  form.onsubmit=e=>{
   e.preventDefault();
   f.product.value=f.product.value.trim();f.portion.value=f.portion.value.trim();
   if(!form.reportValidity())return;
   var portion=f.portion.value,values=foodValues(form);
   if(/^\d+(?:[.,]\d+)?$/.test(portion))portion+=" "+foodUnit(foodByName.get(f.product.value)||{});
   items[index]={addedAt:Date.now(),name:f.product.value,portion,kcal:values[0],macros:values.slice(1)};
   commit();
  };
  form.querySelector("[data-cancel]").onclick=()=>{editor.replaceChildren();add.parentElement.hidden=false;add.focus()};
  if(items[index])form.querySelector("[data-remove]").onclick=()=>{items.splice(index,1);commit()};
 }
 add.onclick=()=>{resetFoodCatalog(m);render();pageScroller().scrollTo(0,0)};
 var manual=section.querySelector("[data-manual]");
 manual.onclick=()=>edit(foodPlan()[m][1].length);
 manual.addEventListener("repeat-food",e=>edit(foodPlan()[m][1].length,e.detail));
 section.querySelectorAll("[data-food-item]").forEach(b=>b.onclick=()=>edit(Number(b.dataset.foodItem)));
}
