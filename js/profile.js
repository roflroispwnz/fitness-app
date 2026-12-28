/* ---------- Личный кабинет ---------- */
var calendarExpanded=false;
function cal(){
 var selected=dateOf(S.day),today=dk(new Date()),start=dateOf(S.day);
 var weekdays=["Пн","Вт","Ср","Чт","Пт","Сб","Вс"],cells="",total=7;
 if(calendarExpanded){
  start.setDate(1);
  total=new Date(start.getFullYear(),start.getMonth()+1,0).getDate();
  cells=weekdays.map(function(day){return '<span class="cal-weekday">'+day+'</span>'}).join("");
  cells+='<i></i>'.repeat((start.getDay()+6)%7);
 }else{
  start.setDate(start.getDate()-(start.getDay()+6)%7);
 }
 for(var i=0;i<total;i++){
  var key=dk(start),status="";
  if(workouts[key]){
   if(S.hist[key]===1)status="done";
   else status=S.hist[key]==="m"||key<today?"missed":"planned";
  }
  var label={done:"выполнена",missed:"пропущена",planned:"запланирована"}[status];
  cells+='<button class="cal-day" data-date="'+key+'" aria-label="'+fmt(start)+(label?', тренировка '+label:'')+'" aria-pressed="'+(key===S.day)+'"'+(key===today?' aria-current="date"':'')+'>';
  if(!calendarExpanded)cells+='<small>'+weekdays[(start.getDay()+6)%7]+'</small>';
  cells+='<b>'+start.getDate()+'</b><i class="cal-dot '+status+'"></i></button>';
  start.setDate(start.getDate()+1);
 }
 var toggle=calendarExpanded?"Свернуть календарь":"Раскрыть календарь";
 var monthOptions=Array.from({length:12},function(_,month){
  var name=new Date(2000,month,1).toLocaleString("ru-RU",{month:"long"});
  return '<option value="'+month+'"'+(month===selected.getMonth()?' selected':'')+'>'+name+'</option>';
 }).join("");
 var periodForm='<form id="cal-period-form" hidden><label>Месяц<select name="month">'+monthOptions+'</select></label><label>Год<input name="year" type="number" inputmode="numeric" min="1000" max="9999" required value="'+selected.getFullYear()+'"></label><button type="submit" class="chip">Перейти</button></form>';
 return '<section class="card workout-calendar" aria-label="Календарь тренировок"><div class="cal-toolbar"><button id="cal-toggle" class="chip" aria-expanded="'+calendarExpanded+'" aria-controls="cal-days" aria-label="'+toggle+'" title="'+toggle+'"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M7 3v5m10-5v5M3 11h18"/></svg></button><button type="button" id="cal-period-toggle" aria-controls="cal-period-form" aria-expanded="false" title="Выбрать месяц и год">'+selected.toLocaleDateString("ru-RU",{month:"long"})+" "+selected.getFullYear()+'</button><div class="cal-arrows"><button class="chip" data-period="-1" aria-label="'+(calendarExpanded?'Предыдущий месяц':'Предыдущая неделя')+'">‹</button><button class="chip" data-period="1" aria-label="'+(calendarExpanded?'Следующий месяц':'Следующая неделя')+'">›</button></div></div>'+periodForm+'<div id="cal-days" class="cal">'+cells+'</div>'+
 (calendarExpanded?'<div class="cal-legend mute"><span><i class="cal-dot planned"></i>Запланирована</span><span><i class="cal-dot missed"></i>Пропущена</span><span><i class="cal-dot done"></i>Выполнена</span></div>':'')+'</section>';
}
var bodyProfile=load("body-profile",null);
function recordWeight(value,day=dk(new Date())){
 var log=weightMeasurements(),entry=log.find(item=>item.d===day);
 if(entry)entry.w=value;
 else log.push({d:day,w:value});
 log.sort((a,b)=>a.d.localeCompare(b.d));
 S.wlog=log;
 S.weight=log[log.length-1].w;
 save("weight",S.weight);
 save("wlog",log);
}
function wheelField(name,label,value,min,max,step=1){
  var rows="";
  for(var n=min;n<=max;n+=step)rows+='<div class="wheel-number" data-number="'+n+'">'+n+'</div>';
  if(value>max)rows+='<div class="wheel-number" data-number="'+value+'">'+value+'</div>';
  return '<div><div class="wheel-frame"><div class="metric-wheel" role="spinbutton" tabindex="0" aria-label="'+label+'" aria-valuemin="'+min+'" aria-valuemax="'+Math.max(max,value)+'" aria-valuenow="'+value+'" data-field="'+name+'">'+rows+'</div></div><small>'+label+'</small></div>';
}
function bodyForm(first){
 var grams=Math.round(S.weight*10)*100;
 function card(title,fields){return '<div class="metric-card"><strong>'+title+'</strong><div class="metric-values">'+fields+'</div></div>'}
 return '<form class="body-form">'+card("Ваш вес",wheelField("kg","кг",Math.floor(grams/1000),30,300)+wheelField("grams","г",grams%1000,0,900,100))+
 card("Ваш рост",wheelField("height","см",bodyProfile?bodyProfile.height:175,50,250))+
 card("Ваш возраст",wheelField("age","лет",bodyProfile?bodyProfile.age:25,1,120))+
 '<p class="wheel-error" role="status"></p><button type="button" class="btn">'+(first?"Продолжить":"Сохранить")+'</button></form>';
}
function bindWheels(form){
 var wheels=Array.from(form.querySelectorAll(".metric-wheel")),step=36;
 function position(w){return Math.max(0,Math.min(w.children.length-1,Math.round(w.scrollTop/step)))}
 function read(w){
  return Number(w.children[position(w)].dataset.number);
 }
 function select(w,index){
  index=Math.max(0,Math.min(w.children.length-1,index));
  w.scrollTop=index*step;
  w.setAttribute("aria-valuenow",w.children[index].dataset.number);
 }
 function align(){
  if(form.getClientRects().length && wheels[0].clientHeight)
   wheels.forEach(function(w){select(w,Array.from(w.children).findIndex(function(row){return row.dataset.number===w.getAttribute("aria-valuenow")}))});
 }
 wheels.forEach(function(w){
  w.onscroll=function(){if(w.clientHeight)w.setAttribute("aria-valuenow",read(w))};
  w.onclick=function(event){var row=event.target.closest("[data-number]");if(row)select(w,Array.from(w.children).indexOf(row))};
  w.onkeydown=function(event){
   var deltas={ArrowUp:-1,ArrowDown:1,PageUp:-10,PageDown:10};
   if(event.key in deltas){event.preventDefault();select(w,position(w)+deltas[event.key])}
  };
 });
 align();
 var details=form.closest("details");
 if(details)details.addEventListener("toggle",function(){if(details.open)align()});
 return function(){
  var values={};wheels.forEach(function(w){values[w.dataset.field]=read(w)});
  return values;
 };
}
function bindBody(form,complete){
 var readBody=bindWheels(form);
 function submit(){
  var values=readBody();
  var weight=(1000*values.kg+values.grams)/1000;
  if(weight>300){form.querySelector(".wheel-error").textContent="При весе 300 кг выберите 0 г.";return}
  bodyProfile={height:values.height,age:values.age};
  recordWeight(weight);save("body-profile",bodyProfile);complete();
 }
 form.querySelector("button").onclick=submit;
 form.onsubmit=function(event){event.preventDefault();submit()};
 form.onkeydown=function(event){if(event.key==="Enter" && event.target.tagName==="INPUT"){event.preventDefault();submit()}};
}
function vMe(){
 var now=new Date(),used=Math.floor((now-USER.since)/864e5),left=Math.max(0,Math.ceil((USER.end-now)/864e5));
 return '<h1>Личный кабинет</h1>'+'<div class="card row" style="justify-content:flex-start;gap:14px"><img class="av" style="width:72px;height:72px" src="'+AVS[ME_NAME]+'" alt="'+ME_NAME+'"><div><div class="big">'+ME_NAME+'</div><p class="mute">Участник клуба</p><p class="mute">В клубе с '+fmt(USER.since)+'</p></div></div>'+
 '<div class="card"><h2>Параметры тела</h2><p>'+S.weight.toLocaleString("ru-RU")+' кг · '+(bodyProfile?bodyProfile.height+' см · '+bodyProfile.age+' '+pl(bodyProfile.age,"год","года","лет"):"")+'</p><details id="profile-edit"><summary>Изменить параметры</summary>'+bodyForm(false)+'</details></div>'+
 '<div class="card"><span class="tag">Подписка активна</span><div class="big">до '+fmt(USER.end)+'</div><p class="mute">Продлится автоматически · осталось '+left+' дн.</p><p class="mute">Вы с нами '+used+' дн.</p></div>'+
 '<button class="btn ghost" id="out" style="width:100%;margin-top:12px">Выйти</button>';
}
function bindMe(){bindBody($("#profile-edit form"),render);$("#out").onclick=function(){window.logout()}}
