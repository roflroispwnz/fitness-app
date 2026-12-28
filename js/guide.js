/* ---------- Справочник ---------- */
var guideTitles=["Упражнения","Спортивное питание","Состав и таблица калорийности продуктов","Энциклопедия"];
var guidePage=null;
var armGroups=[
 ["biceps","Руки бицепс",/бицепс/],
 ["triceps","Руки трицепс",/трицепс/],
 ["forearms","Предплечье",/предплеч/]
];
var muscleGroups=[
 ["chest","Грудь",/грудь/],
 ["back","Спина",/спин[аы]|поясница|широчайшие|трапеции/],
 ["legs","Ноги",/ноги|квадрицепс|бедра/],
 ["glutes","Ягодичные",/ягодицы/],
 ["shoulders","Дельты",/плечи|дельты/],
 ["arms","Руки",/бицепс|трицепс|предплеч/],
 ["abs","Пресс",/пресс|мышцы живота/],
 ["stretching","Растяжка",/растяж/]
];
var guideExercises=Array.from(new Map(Object.values(DAYS).flatMap(function(day){
 return day.ex.map(function(ex){return [ex.n,ex]});
})).values()).concat(guideExtraExercises, chestExercises, backExercises, legExercises, gluteExercises, shoulderExercises, bicepsExercises, tricepsExercises, forearmExercises, absExercises, stretchingExercises);
const exerciseSearchAliases = {
 "Разгибание рук V-образной рукояткой":"Разгибание рук в блоке с V-рукоятью",
 "Разгибание рук с гантелью из-за головы":"Разгибание рук из-за головы с гантелью стоя",
 "Молоты": "Сгибание рук с гантелями хватом «молот»",
 "Сгибание рук на нижнем блоке": "Сгибание рук в блоке",
 ...chestSearchAliases,
 "Подъём гантелей через стороны": "Махи гантелями в стороны стоя",
 "Подъём гантелей перед собой": "Махи гантелями перед собой",
 "Отведения на задние дельты лёжа": "Махи на заднюю дельту на наклонной скамье",
 "Боковой поворот плеча внутрь стоя с резинкой": "Боковой поворот плеча вовнутрь стоя с резинкой",
 "Отведение одной руки в сторону лёжа боком на наклонной лавке": "Отведения одной руки в сторону лёжа боком на наклонной лавке",
 "Гудмонинг": "Доброе утро",
 "Подъём таза со штангой": "Ягодичный мост со штангой на скамье",
 "Ягодичный мостик на полу": "Ягодичный мост лёжа на полу",
 "Зашагивания на тумбу с гантелями": "Подъёмы на платформу",
 "Приседания со штангой с широкой постановкой ног": "Сумо присед со штангой",
 "Воздушные приседания с отведением бедра в сторону": "Присед с отведением ноги",
 "Присед": "Приседания со штангой",
 "Разгибание ног сидя": "Разгибание ног в тренажёре сидя",
 "Тяга верхнего блока к груди": "Вертикальная тяга широким прямым хватом к груди",
 "Тяга гантели одной рукой с опорой": "Тяга гантели одной рукой на скамье",
 "Горизонтальная тяга в блоке широким хватом": "Горизонтальная тяга блока сидя широким хватом"
};
var exerciseThumbnails={
 "Гиперэкстензия":"hyperextension",
 "Присед":"squat",
 "Жим гантелей сидя":"seated-dumbbell-press",
 "Разгибание ног сидя":"leg-extension",
 "Отведения на задние дельты лёжа":"rear-delt-fly",
 "Гудмонинг":"good-morning",
 "Сгибание рук с EZ-грифом стоя":"ez-bar-curl",
 "Подъём гантелей на бицепс стоя с пронацией":"dumbbell-curl",
 "Подтягивания":"pull-up",
 "Становая тяга":"deadlift",
 "Горизонтальная тяга в блоке широким хватом":"cable-row",
 "Шраги с гантелями":"shrug",
 "Молоты":"hammer-curl",
 "Жим штанги":"barbell-bench-press",
 "Жим гантелей лёжа":"dumbbell-bench-press",
 "Сведение рук в тренажёре":"pec-deck",
 "Французский жим с EZ-грифом":"ez-bar-triceps-extension",
 "Разгибание рук V-образной рукояткой":"cable-pushdown"
};
var exerciseGuide={group:null,query:"",savedOnly:false,videoOnly:false,exercise:null,scroll:0};
var savedExercises=new Set(load("guide-saved-exercises",[]));
Object.assign(ICON,{
 guideBack:'<path d="M20 12H4m6-6-6 6 6 6"/>',
 guideSearch:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
 guideSave:'<path d="M6 3h12v18l-6-5-6 5z"/>',
 guideFilter:'<path d="M3 4h18l-7 8v7l-4 2v-9z"/>'
});
function normalizeExerciseSearch(value){
 return value.toLocaleLowerCase("ru").replace(/ё/g,"е").replace(/[«»"“”]/g,"");
}
function exerciseImageUrl(name){
 return 'assets/guide/exercises/'+name+'.jpg?v='+(name==='gl-smith-kick'?7:5);
}
function exerciseGuideResults(){
 var group=exerciseGuide.group;
 var query=normalizeExerciseSearch(exerciseGuide.query.trim()).replace(/^предплечье$/,"предплеч");
 if((!group || group[0]==="arms") && !query && !exerciseGuide.savedOnly && !exerciseGuide.videoOnly){
  var groups=group ? armGroups : muscleGroups;
  return '<div class="exercise-muscles">'+groups.map(function(item){
   return '<button type="button" class="muscle-tile" data-muscle="'+item[0]+'" style="background-image:linear-gradient(90deg,#082738 6%,#082738a8 38%,transparent 63%),url(assets/guide/muscles/'+item[0]+'.jpg)">'+item[1]+'</button>';
  }).join("")+'</div>';
 }
 var results=guideExercises.filter(function(ex){
  var matches=normalizeExerciseSearch(ex.n+" "+ex.m+" "+(exerciseSearchAliases[ex.n]||"")).includes(query);
  return matches && (!group || group[2].test(ex.m.toLocaleLowerCase("ru"))) &&
   (!exerciseGuide.savedOnly || savedExercises.has(ex.n)) && (!exerciseGuide.videoOnly || ex.video);
 });
 if(group && !results.length && !query && !exerciseGuide.savedOnly && !exerciseGuide.videoOnly){
  return '<p class="mute">В этом разделе пока нет упражнений.</p>';
 }
 if(group && ["shoulders","biceps","triceps"].includes(group[0])){
  results.sort(function(a,b){return a.n.localeCompare(b.n,"ru")});
 }
 return results.map(function(ex){
  var thumbnail=ex.thumbnail||exerciseThumbnails[ex.n];
  var preview=thumbnail?'<span class="exercise-guide-thumb"><img src="'+exerciseImageUrl(thumbnail)+'" alt="" width="64" height="64" loading="lazy"></span>':'<span></span>';
  return '<button type="button" class="exercise-guide-row" data-guide-exercise="'+guideExercises.indexOf(ex)+'">'+preview+'<span>'+esc(ex.n)+'</span></button>';
 }).join("") || '<p class="mute">Упражнения не найдены.</p>';
}
function vExerciseDetail(ex){
 var id=exerciseThumbnails[ex.n], instruction=ex.instructions||exerciseInstructions[id];
 var thumbnail=ex.thumbnail||id;
 var showDemo=id && (ex.video || !["hammer-curl","pull-up","dumbbell-curl","ez-bar-triceps-extension","cable-pushdown"].includes(id));
 var photo=thumbnail?'<div class="exercise-demo"><img src="'+exerciseImageUrl(thumbnail)+'" alt="Положение тела при выполнении: '+esc(ex.n)+'" width="480" height="480"></div>':'';
 var demo=ex.video?'<video muted playsinline loop preload="metadata" poster="assets/guide/exercises/'+id+'.jpg" src="'+esc(ex.video)+'" aria-label="'+esc(ex.n)+'"></video>':
  '<canvas width="360" height="280" role="img" aria-label="Схема движения: '+esc(ex.n)+'"></canvas>';
 return '<article class="exercise-guide exercise-detail"><div class="exercise-detail-tools">'+
  '<button type="button" class="exercise-guide-icon" id="exercise-guide-back" aria-label="К списку упражнений">'+svg("guideBack")+'</button>'+
  '<button type="button" class="exercise-guide-icon" id="exercise-detail-save" aria-label="В избранном" aria-pressed="'+savedExercises.has(ex.n)+'">'+svg("guideSave")+'</button></div>'+
  (showDemo?'<div class="exercise-demo">'+demo+'<button type="button" class="chip" id="exercise-demo-toggle">Воспроизвести</button></div>':photo)+
  '<h1>'+esc(ex.n)+'</h1><p class="mute">'+esc(ex.m)+'</p>'+
  (instruction?'<p>'+esc(instruction[0])+'</p><h2>Как выполнять</h2><ol class="exercise-steps">'+instruction.slice(1).map(function(step){return '<li><span>'+esc(step)+'</span></li>'}).join("")+'</ol>':'')+'</article>';
}
function bindExerciseDetail(ex){
 $("#exercise-guide-back").onclick=function(){
  var index=guideExercises.indexOf(ex);
  exerciseGuide.exercise=null;render();
  var row=document.querySelector('[data-guide-exercise="'+index+'"]');
  if(row)row.focus({preventScroll:true});
  pageScroller().scrollTo(0,exerciseGuide.scroll);
 };
 $("#exercise-detail-save").onclick=function(){
  if(savedExercises.has(ex.n))savedExercises.delete(ex.n);
  else savedExercises.add(ex.n);
  save("guide-saved-exercises",Array.from(savedExercises));
  this.setAttribute("aria-pressed",savedExercises.has(ex.n));
 };
 var toggle=$("#exercise-demo-toggle"), video=$(".exercise-demo video");
 if(!toggle)return;
 if(video){
  video.muted=true;
  video.onplay=function(){toggle.textContent="Пауза"};
  video.onpause=function(){toggle.textContent="Воспроизвести"};
  toggle.onclick=function(){if(video.paused)video.play().catch(function(){});else video.pause()};
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)video.play().catch(function(){});
 }else mountExerciseMotion($(".exercise-demo canvas"),toggle,exerciseThumbnails[ex.n]);
}
function vExerciseGuide(){
 if(exerciseGuide.exercise)return vExerciseDetail(exerciseGuide.exercise);
 return '<section class="exercise-guide"><header class="exercise-guide-header"><button type="button" class="exercise-guide-icon" id="exercise-guide-back" aria-label="Назад">'+svg("guideBack")+'</button><h1>'+
 (exerciseGuide.group?exerciseGuide.group[1]:"Упражнения")+'</h1><div class="exercise-guide-tools">'+
 '<button type="button" class="exercise-guide-icon" id="exercise-saved" aria-label="Только избранные упражнения" aria-pressed="'+exerciseGuide.savedOnly+'">'+svg("guideSave")+'</button>'+
 '<button type="button" class="exercise-guide-icon" id="exercise-video" aria-label="Только упражнения с видеозаписью" aria-pressed="'+exerciseGuide.videoOnly+'">'+svg("guideFilter")+'</button></div></header>'+
 '<label class="exercise-guide-search">'+svg("guideSearch")+'<input type="search" id="exercise-search" aria-label="Поиск упражнений" placeholder="Поиск" value="'+esc(exerciseGuide.query)+'"></label>'+
 '<div id="exercise-guide-results">'+exerciseGuideResults()+'</div></section>';
}
function bindExerciseGuide(){
 if(exerciseGuide.exercise){bindExerciseDetail(exerciseGuide.exercise);return}
 var results=$("#exercise-guide-results");
 function updateResults(){results.innerHTML=exerciseGuideResults()}
 function openPage(){render();pageScroller().scrollTo(0,0)}
 $("#exercise-guide-back").onclick=function(){
  if(armGroups.includes(exerciseGuide.group)){
   exerciseGuide.group=muscleGroups.find(function(item){return item[0]==="arms"});
   exerciseGuide.query="";
   exerciseGuide.savedOnly=exerciseGuide.videoOnly=false;
  }else if(exerciseGuide.group)exerciseGuide.group=null;
  else guidePage=null;
  openPage();
 };
 $("#exercise-search").oninput=function(){exerciseGuide.query=this.value;updateResults()};
 [["#exercise-saved","savedOnly"],["#exercise-video","videoOnly"]].forEach(function(item){
  $(item[0]).onclick=function(){
   exerciseGuide[item[1]]=!exerciseGuide[item[1]];
   this.setAttribute("aria-pressed",exerciseGuide[item[1]]);
   updateResults();
  };
 });
 results.onclick=function(event){
  var group=event.target.closest("[data-muscle]");
  if(group){exerciseGuide.group=muscleGroups.concat(armGroups).find(function(item){return item[0]===group.dataset.muscle});openPage();return}
  var button=event.target.closest("[data-guide-exercise]");
  if(!button)return;
  exerciseGuide.scroll=pageScroller().scrollTop;
  exerciseGuide.exercise=guideExercises[Number(button.dataset.guideExercise)];
  openPage();
 };
}
function vGuide(){
 if(guidePage===null)return '<h1 class="guide-title">Справочник</h1>'+guideTitles.map(function(title,i){return '<button class="guide-tile tile-'+i+'" data-guide="'+i+'"><span>'+title+'</span></button>'}).join("");
 if(guidePage===0)return vExerciseGuide();
 if(guidePage===1)return vNutritionGuide();
 if(guidePage===2)return vFoodGuide();
 var content='<h2>Повторение</h2><p>Одно полное выполнение движения.</p><h2>Подход</h2><p>Серия повторений одного упражнения.</p><h2>Интервал отдыха</h2><p>Пауза между подходами.</p>';
 return '<button id="guide-back" class="chip">‹ Справочник</button><h1>'+guideTitles[guidePage]+'</h1><div class="card">'+content+'</div>';
}
function bindGuide(){
 if(guidePage===0){bindExerciseGuide();return}
 if(guidePage===1){bindNutritionGuide();return}
 if(guidePage===2){bindFoodGuide();return}
 document.querySelectorAll("[data-guide]").forEach(function(b){b.onclick=function(){
  guidePage=Number(b.dataset.guide);
  exerciseGuide={group:null,query:"",savedOnly:false,videoOnly:false,exercise:null,scroll:0};
  Object.assign(nutritionGuide,{item:null,query:"",scroll:0,product:null,categoryQuery:"",categoryScroll:0});
  resetFoodCatalog();
  render();pageScroller().scrollTo(0,0);
 }});
 if($("#guide-back"))$("#guide-back").onclick=function(){guidePage=null;render();pageScroller().scrollTo(0,0)};
}
