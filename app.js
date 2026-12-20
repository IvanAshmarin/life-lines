'use strict';
const $=id=>document.getElementById(id);
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]||''}</svg>`;
document.querySelectorAll('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
const fmt=(x,n=0)=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:n});
const rub=x=>x==null?'—':fmt(x)+' ₽';
const years=n=>n+' '+(n%10===1&&n%100!==11?'год':n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?'года':'лет');

const regions=Object.fromEntries(MODEL.regions.map(r=>[r.id,r.name]));
const area=MODEL.regions.slice().sort((a,b)=>a.name.localeCompare(b.name,'ru'));
const tabs=[['UserRound','О себе'],['UsersRound','Семья'],['House','Жильё'],['Wallet','Финансы'],['SlidersHorizontal','Сценарий']];
// The same household can be analysed by product, earmarked goal or liquidity.
// Each partition separately reconciles to cash. Never combine partitions.
const metricGroups=[
 ['Главные показатели',{cash:'Накопления',wealth:'Чистый капитал',income:'Доход семьи',pay:'Личный доход',expense:'Расходы семьи',debt:'Долги',payments:'Платежи по долгам',home:'Недвижимость',securities:'Ценные бумаги'}],
 ['Накопления · где хранятся',{rubCash:'Наличные в рублях',rubAccount:'Текущие счета в рублях',savingsAccount:'Накопительные счета',fixed:'Срочные вклады',fxCash:'Наличная валюта',fxBank:'Валюта в банке'}],
 ['Накопления · цели',{reserve:'Финансовая подушка',depositGoal:'Первоначальный взнос',goods:'Крупные покупки',old:'На пенсию',free:'Без конкретной цели'}],
 ['Накопления · горизонт',{operating:'На текущие нужды',bufferCash:'На ближайшие месяцы',longCash:'На долгий срок'}],
 ['Долги · остатки',{mort:'Ипотека',other:'Потребительские кредиты',studyLoan:'Кредиты на учёбу',studyArrears:'Долги за обучение',arrears:'Прочая просрочка'}],
 ['Платежи за месяц',{mortPaid:'Платёж по ипотеке',otherPaid:'Платёж по потребкредиту',studyPaid:'Погашение долга за учёбу',arrearsPaid:'Погашение просрочки',prepaid:'Досрочное погашение'}],
 ['Расходы за месяц',{current:'Повседневные расходы',housingExpense:'Жильё и ЖКУ',educationExpense:'Расходы на учёбу',lump:'Покупки за свои деньги',creditBuys:'Покупки в кредит'}],
 ['Имущество и вложения',{mainHome:'Основное жильё',extraHome:'Другая недвижимость',claims:'Долги перед семьёй',investment:'Покупка ценных бумаг',disinvestment:'Продажа ценных бумаг'}]
];
const metrics=Object.assign({},...metricGroups.map(g=>g[1]));
const flows=new Set(['income','pay','expense','payments','investment','disinvestment',...Object.keys(metricGroups[5][1]),...Object.keys(metricGroups[6][1])]);
const groupsForChart={
 accounts:['Где хранятся деньги',Object.keys(metricGroups[1][1]),'Рублёвые и валютные остатки разделены. Валюта показана в рублёвом эквиваленте.'],
 goals:['На что отложены деньги',Object.keys(metricGroups[2][1]),'Показано, сколько уже отложено на каждую цель. Это те же накопления, что на счетах и в наличных.'],
 liquidity:['Когда понадобятся деньги',Object.keys(metricGroups[3][1]),'Модель выделяет средства на текущие нужды и запас на ближайшие месяцы. Остаток относится к долгосрочным накоплениям.'],
 debt:['Из чего складывается долг',Object.keys(metricGroups[4][1]),'Остатки на конец месяца. Задолженность за обучение показана отдельно от образовательных кредитов.'],
 payments:['Платежи за месяц',Object.keys(metricGroups[5][1]),'Фактические выплаты, включая проценты. Досрочные взносы показаны отдельно от регулярных платежей.'],
 expense:['На что уходят деньги',Object.keys(metricGroups[6][1]),'Покупка в кредит показана в месяц покупки. Расходы на учёбу включают погашение учебного долга. Не прибавляйте к расходам все платежи по долгам.'],
 home:['Состав недвижимости',['mainHome','extraHome'],'Стоимость жилья до вычета ипотеки. Остаток ипотеки есть в разделе «Долги».'],
 wealth:['Из чего складывается капитал',['cash','securities','home','claims','debt'],'Долги семьи вычитаются из стоимости её активов. На графике состава они показаны ниже нуля.']
};
const notes={
 rubAccount:'Остатки на текущих счетах за вычетом валютной части.',fxBank:'Деньги на валютных счетах в рублёвом эквиваленте.',fxCash:'Иностранная валюта на руках в рублёвом эквиваленте.',
 other:'Остаток потребительских кредитов. Модель учитывает их одной суммой.',
 studyArrears:'Неоплаченная часть стоимости обучения, которую не покрыл кредит.',studyLoan:'Остаток образовательных кредитов членов семьи, включая начисленные проценты.',
 arrears:'Просроченные платежи по жилью и кредитам, кроме учебных долгов.',
 goods:'Сколько отложено на крупные покупки сейчас.',depositGoal:'Сумма, отложенная на первый взнос за жильё.',
 prepaid:'Деньги, внесённые сверх графика по ипотеке или потребительскому кредиту.',
 lump:'Крупные покупки за собственные средства семьи.',creditBuys:'Стоимость покупок, профинансированных новым потребительским кредитом.',
 educationExpense:'Оплата учёбы из бюджета семьи и погашение долга за обучение.',housingExpense:'Аренда, коммунальные платежи и содержание жилья без выплат по ипотеке.',
 claims:'Суммы, которые должны вернуть семье.',securities:'Рыночная стоимость портфеля. Покупки и продажи доступны отдельно в списке показателей.'
};
const colors=['#729bff','#54d3ce','#bea0ff','#f4c578','#f58ea3','#70c1f3'];
let stacked=false,cashBasis='accounts';
const rootKey=key=>['accounts','goals','liquidity'].includes(key)?'cash':key;
const groupKey=()=>metric==='cash'?cashBasis:metric;
const groupNow=()=>groupsForChart[groupKey()];
const parentKey=k=>Object.keys(groupsForChart).find(id=>groupsForChart[id][1].includes(k));
const signFor=k=>metric==='wealth'&&k==='debt'?-1:1;
const swatch=k=>signFor(k)<0?'#f58ea3':colors[groupNow()[1].indexOf(k)];

const defaults={age:30,sex:'M',income:120000,status:'work',region:'R20',rural:'0',education:'bachelor',study:'0',partner:'0',partnerAge:31,partnerIncome:95000,childCount:0,
 housing:'rent',rent:40000,home:8000000,mort:0,rate:10.5,term:180,cash:650000,fxBank:0,fxCash:0,securities:0,other:0,otherTerm:24,
 goals:'0',goalHome:'auto',goalOld:'auto',goalGoods:'auto',homeMonths:60,reserveMonths:3,fixedShare:50,macro:'future',growth:1.2,inflation:5,deposit:7.5,mortgage:11.5,seed:17901,years:10,draws:200};
let profile={...defaults},tab=0,job=null,res=null,idx=0,metric='cash',month=0,showAll=false,showRussia=false,zoom=false;
const opts=(entries,val)=>entries.map(([value,name])=>`<option value="${value}" ${String(val)===String(value)?'selected':''}>${name}</option>`).join('');
const choices=(values)=>values.map((v,i)=>[i,v]);
const field=(key,label,ctrl)=>`<div class="field"><label class="fieldName" for="${key}">${label}</label>${ctrl}</div>`;
const num=(key,label,unit='',min=0,max=1e10,step=1)=>field(key,label,`<div class="box"><input id="${key}" data-field="${key}" value="${profile[key]??''}" type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" required>${unit?`<span class="suffix">${unit}</span>`:''}</div>`);
const money=(key,label,unit='₽')=>field(key,label,`<div class="box"><input type="text" inputmode="numeric" id="${key}" data-field="${key}" data-money value="${profile[key]===''?'':fmt(profile[key])}" maxlength="16" required><span class="suffix">${unit}</span></div>`);
const select=(key,label,o,ic='')=>field(key,label,`<div class="box">${ic?icon(ic,'prefix'):''}<select id="${key}" data-field="${key}">${opts(o,profile[key])}</select>${icon('ChevronDown')}</div>`);
const counter=(key,label,min,max)=>field(key,label,`<div class="box steps"><button type="button" aria-label="Уменьшить — ${label}" data-step="-1">${icon('Minus')}</button><input id="${key}" type="number" data-field="${key}" value="${profile[key]}" inputmode="numeric" min="${min}" max="${max}" required><button type="button" aria-label="Увеличить — ${label}" data-step="1">${icon('Plus')}</button></div>`);
const goal=(key,label)=>select(key,label,[['auto','Определить по модели'],['yes','Да'],['no','Нет']]);
const hint=t=>`<div class="formHint full">${t}</div>`;
const educationLevels=[
 ['school','Общее (школа)','Дальше возможны колледж, бакалавриат или специалитет.'],
 ['vocational','Среднее профессиональное','Дальше возможны бакалавриат или специалитет.'],
 ['bachelor','Бакалавриат','Следующая ступень — магистратура.'],
 ['specialist','Специалитет','Дальше возможны аспирантура или ординатура.'],
 ['master','Магистратура','Дальше возможны аспирантура или ординатура.'],
 ['postgraduate','Аспирантура / ординатура','Это последняя ступень в модели.'],
 ['auto','Определить по модели','Для каждого сценария модель выбирает школу или бакалавриат по признаку высшего образования.']
];
const canStudy=p=>p.age>=18&&p.age<=30&&p.education!=='postgraduate';
function educationHelp(p){
 const note=educationLevels.find(r=>r[0]===p.education)[2];
 return (p.age<=30?note:'При старте после 30 лет новые поступления не моделируются.')+' Пройденные ступени не повторяются. Профессиональные курсы учитываются отдельно.';
}
function section(i){
 const p=profile;
 if(i===0)return counter('age','Возраст',18,95)+`<div class="field"><div class="fieldName">Пол</div><div class="segment" role="group" aria-label="Пол">${[['M','Мужской','Mars'],['F','Женский','Venus']].map(([v,n,ic])=>`<button type="button" data-sex="${v}" aria-pressed="${p.sex===v}">${icon(ic)}${n}</button>`).join('')}</div></div>`+
 select('region','Регион проживания',area.map(r=>[r.id,r.name]),'MapPin')+
 select('education','Завершённое образование',educationLevels.filter(([key],i)=>p.age>=20||i<2||key==='auto'))+
 select('status','Занятость',[['work','Работаю'],['idle','Не работаю'],['pension','На пенсии'],['both','Работаю на пенсии']])+
 money('income','Личный доход в месяц','₽')+
 (MODEL.regions.find(x=>x.id===p.region).urban?'':select('rural','Место проживания',choices(['Город','Село'])))+
 (canStudy(p)?select('study','Учитесь сейчас?',[...choices(['Нет','Да']),['auto','Определить по модели']]):'')+
 hint(`<span id="educationHelp" aria-live="polite">${educationHelp(p)}</span>`);
 if(i===1)return select('partner','Отношения',choices(['Без партнёра','Живём вместе']))+
 (p.partner==='1'?counter('partnerAge','Возраст партнёра',18,95)+money('partnerIncome','Доход партнёра в месяц'):'')+
 select('childCount','Дети до 18 лет',choices(['Нет детей',1,2,3,4,5,6,7,8]))+
 Array.from({length:p.childCount},(_,n)=>counter('kid'+n,`Возраст ребёнка ${n+1}`,0,Math.min(p.age-15,17))).join('')+
 hint('Укажите тех, с кем ведёте общий бюджет. Доходы членов семьи складываются, а расходы, накопления и долги учитываются на всю семью.');
 if(i===2)return select('housing','Где вы живёте?',[['rent','Снимаю жильё'],['own','В своём жилье'],['parent','У родителей']])+
 (p.housing==='rent'?money('rent','Аренда в месяц'):p.housing==='own'?money('home','Стоимость жилья')+money('mort','Остаток ипотеки')+(p.mort>0?num('rate','Ставка по ипотеке','% годовых',0,60,.01)+num('term','Осталось платить','мес.',1,600):''):'')+
 hint((p.housing==='own'?'Укажите стоимость жилья целиком. Если ипотека уже погашена, оставьте остаток равным нулю. ':p.housing==='rent'?'Укажите, сколько семья платит за аренду в месяц. ':'В этом варианте вы живёте у родителей и ведёте отдельный бюджет. ')+'Расходы на коммунальные услуги модель добавляет отдельно.');
 if(i===3)return money('cash','Все деньги семьи')+money('fxCash','Из них наличная валюта')+money('fxBank','Из них валюта в банке')+
 money('securities','Ценные бумаги')+money('other','Кредиты без ипотеки')+(p.other>0?num('otherTerm','Осталось платить','мес.',1,600):'')+
 select('goals','Стратегия накоплений',choices(['Определить по модели','Задать свои цели']))+
 (p.goals==='1'?(p.housing==='own'?'':goal('goalHome','Копить на своё жильё?')+(p.goalHome==='yes'?num('homeMonths','Срок накопления взноса','мес.',1,360):''))+
 goal('goalOld','Копить на пенсию?')+goal('goalGoods','Копить на крупные покупки?')+num('reserveMonths','Желаемый резерв','мес. расходов',0,36,.5)+num('fixedShare','Доля свободных денег во вкладе','%',0,100):'')+
 hint('Все суммы вводите в рублях в ценах 2025 года. Включите в деньги семьи наличные, счета и вклады. Ценные бумаги и недвижимость в эту сумму не входят.');
 return select('macro','Внешние условия',[['future','Базовый сценарий'],['custom','Свои параметры'],['history','Сценарий 17K']])+
 (p.macro==='custom'?num('growth','Рост реальных зарплат','% в год',-30,30,.1)+num('inflation','Инфляция','% в год',0,40,.1)+num('deposit','Ставка по вкладам','% годовых',0,60,.1)+num('mortgage','Ставка по ипотеке','% годовых',0,60,.1):'')+
 num('seed','Номер серии','',1,2000000000)+hint((p.macro==='history'?'Первые три года повторяют внешние условия 2023–2025 годов из 17K. Затем применяются базовые допущения.':p.macro==='future'?'Ежегодно реальные зарплаты растут на 1,2%, инфляция составляет 5%, ставка вклада 7,5%, новой ипотеки 11,5%. Это условные параметры для эксперимента.':'Выбранные параметры действуют на всём горизонте. Реальные цены жилья, аренда и номинальный курс валюты зафиксированы.')+' При одинаковом профиле номер серии воспроизводит те же случайные события. Измените его для нового набора траекторий.');
}
function options(){
 $('years').innerHTML=opts([1,3,5,10,15,20,25,30,40].map(y=>[y,years(y)]),profile.years);
 $('draws').innerHTML=opts([20,50,100,200,300,500].map(v=>[v,fmt(v)]),profile.draws);
 $('yearLabel').textContent=years(profile.years);$('drawLabel').textContent=profile.draws;
}
function renderForm(i=tab){
 tab=i;$('error').hidden=true;
 $('tabs').innerHTML=tabs.map(([ic,n],j)=>`<button role="tab" data-tab="${j}" aria-selected="${tab===j}" class="tab" type="button" aria-controls="fields">${icon(ic)}${n}</button>`).join('');
 $('fields').innerHTML=`<div class="fieldGrid">${section(i)}</div>`;
 options();
}
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b)renderForm(+b.dataset.tab)};
$('tabs').onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();renderForm((tab+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length);$('tabs').children[tab].focus()}};
$('fields').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.sex){profile.sex=b.dataset.sex;for(const btn of b.parentNode.children)btn.setAttribute('aria-pressed',btn===b)}
 if(b.dataset.step){let v=b.parentNode.querySelector('input');v.value=Math.max(+v.min,Math.min(+v.max,+v.value+Number(b.dataset.step)));v.dispatchEvent(new Event('input',{bubbles:true}));v.dispatchEvent(new Event('change',{bubbles:true}))}
};
function updateDependents(k){
 // Retain focus and caret while conditional inputs appear or disappear.
 const ids={mort:['rate','term'],other:['otherTerm'],age:['study']}[k];
 if(!ids)return;
 const visible=k==='age'?canStudy(profile):profile[k]>0;
 if(visible===!!$(ids[0]))return;
 const grid=$('fields').firstElementChild;
 if(!visible){for(const id of ids)$(id).closest('.field').remove();return}
 const temp=document.createElement('div');temp.innerHTML=section(tab);
 for(const id of ids)grid.insertBefore(temp.querySelector('#'+id).closest('.field'),grid.querySelector('.formHint'));
}
$('fields').oninput=e=>{
 const a=e.target,k=a.dataset.field;if(!k)return;
 $('error').hidden=true;
 if(a.hasAttribute('data-money')){
   const pos=a.value.slice(0,a.selectionStart).replace(/\D/g,'').length;
   const digits=a.value.replace(/\s/g,'').replace(/₽$/,'');
   if(!/^\d{0,11}$/.test(digits)){
     profile[k]='';$('error').hidden=false;$('error').textContent='Укажите целую сумму в рублях от 0 до 10 млрд без знаков и копеек.';return;
   }
   const v=digits?+digits:'';a.value=v===''?'':fmt(v);
   let i=0,left=pos;while(i<a.value.length&&left){if(/\d/.test(a.value[i]))left--;i++}
   a.setSelectionRange(i,i);profile[k]=v;
 }else profile[k]=a.type==='number'&&a.value!==''?+a.value:a.value;
 updateDependents(k);
};
$('fields').onchange=e=>{
 const a=e.target,k=a.dataset.field;if(!k)return;
 if(a.tagName==='SELECT')profile[k]=a.value;
 if(k==='region'&&MODEL.regions.find(r=>r.id===a.value).urban)profile.rural='0';
 if(k==='childCount'){for(let i=0;i<+a.value;i++)profile['kid'+i]??=Math.min(4,profile.age-15)}
 if(k==='age'||k==='education'){
   if(profile.age>=18&&profile.age<20&&!['school','vocational','auto'].includes(profile.education))profile.education='school';
   if(!canStudy(profile))profile.study='0';
   if(k==='age')$('education').innerHTML=opts(educationLevels.filter(([key],i)=>profile.age>=20||i<2||key==='auto'),profile.education);
   $('educationHelp').textContent=educationHelp(profile);
   updateDependents('age');
 }
 if(['partner','childCount','housing','region','goals','goalHome','macro'].includes(k)){
  $('fields').innerHTML=`<div class="fieldGrid">${section(tab)}</div>`;
 }
};
for(const k of ['years','draws'])$(k).onchange=e=>{profile[k]=+e.target.value;options()};
$('reset').onclick=()=>{profile={...defaults};renderForm(0)};
function makeConfig(p){
 const invalid=(i,key,msg)=>{renderForm(i);$(key)?.focus();throw Error(msg)};
 for(let i=0;i<tabs.length;i++){
  const t=document.createElement('div');t.innerHTML=section(i);
  for(const a of t.querySelectorAll('input')){
    const name=a.closest('.field').querySelector('label').textContent;
    if(!a.checkValidity()||a.hasAttribute('data-money')&&p[a.id]>1e10)invalid(i,a.id,'Проверьте поле «'+name+'»'+(a.min?' (от '+a.min+' до '+a.max+')':''));
  }
 }
 if(p.age<20&&!['school','vocational','auto'].includes(p.education))invalid(0,'education','В модели высшее образование можно указать с 20 лет.');
 if(p.cash<p.fxBank+p.fxCash)invalid(3,'cash','Сумма валюты не может превышать все деньги семьи.');
 if(p.housing==='rent'&&!p.rent)invalid(2,'rent','Укажите стоимость аренды больше нуля.');
 if(p.housing==='own'&&!p.home)invalid(2,'home','Укажите стоимость жилья больше нуля.');
 const person={age:p.age,sex:p.sex,income:p.income,job:['work','both'].includes(p.status),pen:['pension','both'].includes(p.status),rural:p.rural==='1',housing:p.housing,
   partner:p.partner==='1',children:Array.from({length:+p.childCount},(_,i)=>p['kid'+i]),cash:p.cash,fxBank:p.fxBank,fxCash:p.fxCash,securities:p.securities,other:p.other};
 if(p.goals==='1'){
   Object.assign(person,{goalGoods:p.goalGoods,goalOld:p.goalOld,reserveMonths:p.reserveMonths,fixedShare:p.fixedShare/100});
   if(p.housing!=='own'){person.goalHome=p.goalHome;if(p.goalHome==='yes')person.homeMonths=p.homeMonths}
 }
 if(p.other)person.otherTerm=p.otherTerm;
 if(person.partner)Object.assign(person,{partnerAge:p.partnerAge,partnerIncome:p.partnerIncome});
 if(p.housing==='own'){Object.assign(person,{home:p.home,mort:p.mort});if(p.mort)Object.assign(person,{rate:p.rate/100,term:p.term})}
 if(p.housing==='rent')person.rent=p.rent;
 person.education=p.education;
 if(canStudy(p)&&p.study!=='auto')person.study=p.study==='1';
 const months=p.years*12,replay=p.macro==='history',m=p.macro==='custom'?p:defaults;
 const base={from:1,growth:m.growth/100,inflation:m.inflation/100,deposit:m.deposit/100,mortgage:m.mortgage/100,price:0,rent:0,down:.2};
 const scenario=replay?[...MODEL.replay,{...base,from:37,known:37}].filter(r=>r.from<=months):[base];
 return {person,region:p.region,months,draws:p.draws,seed:p.seed,scenario,replay,custom:p.macro==='custom'};
}
function stop(){if(job)job.terminate();job=null;$('loading').close()}
$('cancel').onclick=stop;$('loading').oncancel=stop;
function compute(cfg){
 const fail=msg=>{stop();if(!$('result').hidden)modal('Расчёт прерван','');else{$('error').hidden=false;$('error').textContent=msg}if(!$('result').hidden)$('content').textContent=msg};
 try{
  $('calcTitle').textContent='Считаем траектории';
  $('progress').value=0;$('progress').max=cfg.draws;$('progressText').textContent='Готовим модель…';$('loading').showModal();
  const url=URL.createObjectURL(new Blob([ENGINE],{type:'text/javascript'}));
  job=new Worker(url); URL.revokeObjectURL(url);
  job.onmessage=({data})=>{
   if(data.error){fail(data.error);return}
   if(data.done){$('progress').value=data.done;$('progressText').textContent=`${data.done} из ${cfg.draws}`;return}
   stop();
   const country=MODEL.russia[cfg.replay?'history':'base'];
   res={...data,cfg,country,ru:country.series,stats:{}};
   res.collection=Story.catalog(res.paths);
   idx=cfg.selected??res.collection.lead;metric='cash';month=cfg.months;showAll=zoom=stacked=false;cashBasis='accounts';showRussia=true;
   $('start').hidden=true;$('example').hidden=true;
   const jump=cfg.focusGrand&&res.collection.rows.find(r=>r.i===idx)?.steps.find(s=>s.kind==='grand');
   Story.open(jump?.t,jump?.kind);
  };
  job.onerror=e=>fail(e.message||'Браузер заблокировал фоновый расчёт.');
  job.postMessage(cfg);
 }catch(e){fail(e.message)}
}
$('profile').onsubmit=e=>{e.preventDefault();try{compute(makeConfig(profile))}catch(e){$('error').hidden=false;$('error').textContent=e.message}};
function demo(selected,variant='example',focusGrand=false){
 const generations=variant==='generations',student=variant==='student';
 const run=student?{
   months:120,scenario:MODEL.russia.base.scenario,
   person:{age:18,sex:'F',job:false,income:0,education:'school',study:true,cash:0,housing:'parent'}
 }:generations?{months:360,scenario:MODEL.russia.history.scenario}:{scenario:MODEL.replay};
 compute({...MODEL.sample,...run,selected,replay:!student,example:true,generations,student,focusGrand});
}
$('example').onclick=()=>demo();
function edit(){if(!$('result').hidden||!$('story').hidden){Story.stop();$('result').hidden=true;$('start').hidden=false;$('example').hidden=false;renderForm(0)}window.scrollTo(0,0)}
const motion=$('motion'),pauseIcon=motion.innerHTML;
motion.onclick=()=>{
 const paused=document.querySelector('.hero').classList.toggle('paused');
 motion.innerHTML=paused?icon('Play'):pauseIcon;
 motion.title=paused?'Включить анимацию':'Приостановить анимацию';
 motion.setAttribute('aria-label',motion.title);
};
function openProfile(animate){
 $('setup').scrollIntoView({block:'start',behavior:animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
 $('profileTitle').focus({preventScroll:true});
}
$('begin').onclick=()=>openProfile(true);
$('brand').onclick=edit;$('edit').onclick=()=>{edit();openProfile(false)};

const selected=()=>res.paths[idx];
const date=(t,long=false)=>{
 if(!t)return 'Старт';
 const y=Math.floor(t/12),m=t%12;
 return [y?(long?years(y):y+' г.'):null,m?m+' мес.':null].filter(Boolean).join(' ');
};
const pathName=i=>'№ '+String(i+1).padStart(3,'0');
function compact(v){
 const n=Math.abs(v),d=n>=1e9?1e9:n>=1e6?1e6:n>=1e3?1e3:1;
 return fmt(v/d,2)+({1:'',1000:' тыс.',1000000:' млн',1000000000:' млрд'})[d];
}
const isFlow=()=>flows.has(metric);
const valueAt=(p,t)=>t>p.last?null:p.metrics[metric][t];
function display(){
 Story.refreshCollection();
 $('metric').innerHTML=metricGroups.map(([name,group])=>`<optgroup label="${name}">${opts(Object.entries(group),metric)}</optgroup>`).join('');
 const {cfg}=res;
 $('resultTitle').textContent=cfg.student?'Пример · От учёбы к работе':cfg.example?'Пример расчёта':'Ваши траектории';
 $('edit').lastChild.textContent=cfg.example?'Вернуться к профилю':'Изменить профиль';
 $('subtitle').textContent=[regions[cfg.region],years(cfg.person.age),cfg.draws+' траекторий',years(cfg.months/12)].join('   ·   ');
 $('note').textContent=cfg.replay?'Условия 17K, первые три года соответствуют 2023–2025 годам.':'Время отсчитывается от старта. Все суммы в ценах 2025 года.';
 $('month').max=cfg.months;
 choose(idx,month);
}
function choose(i,t=res.cfg.months){
 idx=i;month=Math.min(t,selected().last);
 $('pickPath').innerHTML='Траектория '+pathName(idx)+icon('ChevronDown');
 $('pickMobile').innerHTML='Траектория '+pathName(idx)+icon('ChevronDown');
 $('prev').disabled=!i;$('next').disabled=i===res.paths.length-1;
 res.keyEvents=describe(selected());res.eventsAtMonth=null;
 if(showAll)indexEvents();
 renderChart();timeline();$('timeline').scrollTop=0;
}
$('prev').onclick=()=>choose(idx-1);
$('next').onclick=()=>choose(idx+1);
function setMetric(key,mode=false){
 metric=key;
 const group=parentKey(key);
 if(group&&rootKey(group)==='cash')cashBasis=group;
 stacked=!!(mode&&groupNow());
 $('metric').value=key;
 renderChart();timeline();
}
function selectGroup(id){
 if(rootKey(id)==='cash')cashBasis=id;
 setMetric(rootKey(id),true);
}
$('metric').onchange=e=>setMetric(e.target.value,stacked);
$('linesMode').onclick=()=>{stacked=false;renderChart()};
$('stackMode').onclick=()=>{stacked=true;renderChart()};
$('cashModes').onclick=e=>{
 const b=e.target.closest('button[data-basis]');
 if(b)selectGroup(b.dataset.basis);
};
$('totalLink').onclick=()=>selectGroup(parentKey(metric));
$('breakdown').onclick=e=>{
 const b=e.target.closest('button[data-detail]');
 if(!b)return;
 setMetric(b.dataset.detail);
 document.querySelector('.chartHead').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
};
function chartControls(){
 const group=groupNow(),parent=parentKey(metric);
 $('chartModes').hidden=!group&&!parent;
 $('viewSwitch').hidden=!group;
 $('linesMode').setAttribute('aria-pressed',!stacked);
 $('stackMode').setAttribute('aria-pressed',stacked);
 $('cashModes').hidden=metric!=='cash';
 for(const b of $('cashModes').children)b.setAttribute('aria-pressed',b.dataset.basis===cashBasis);
 $('totalLink').hidden=!!group||!parent;
 if(!group&&parent)$('totalLink').innerHTML=icon('ArrowLeft')+groupsForChart[parent][0];
 $('metricNote').hidden=!!group||!notes[metric];
 $('metricNote').textContent=notes[metric]||'';
 chart.setAttribute('aria-label',metrics[metric]+(stacked?' · состав по месяцам · траектория '+pathName(idx):' · все траектории. Для выбора по номеру используйте список траекторий.'));
}
function breakdown(p,t){
 const box=$('breakdown'),group=groupNow();
 box.hidden=!group||t>p.last;
 if(box.hidden)return;
 const [title,keys,help]=group;
 const total=p.metrics[metric][t],share=k=>total>0&&metric!=='wealth'?p.metrics[k][t]/total:0;
 const signed=(v,k)=>signFor(k)*v;
 const money=(v,k)=>rub(Math.round(signed(v,k))||0);
 const parts=keys.map(k=>{
   const ratio=share(k),pct=ratio>0&&ratio<.001?'<0,1':fmt(ratio*100,1);
   return `<button class="part" data-detail="${k}" style="--dot:${swatch(k)}" title="Открыть график «${metrics[k]}»">
     <span class="partLabel">${metrics[k]}</span><span class="partPercent">${ratio>0?pct+'%':''}</span>
     <b>${money(p.metrics[k][t],k)}</b>${showRussia?`<span class="partCountry">${money(res.ru[k][t],k)}</span>`:''}${icon('ChevronRight')}
   </button>`;
 }).join('');
 const bar=metric!=='wealth'&&total>.001?`<div class="mixBar" aria-hidden="true">${keys.map(k=>`<span style="width:${share(k)*100}%;background:${swatch(k)}"></span>`).join('')}</div>`:'';
 box.classList.toggle('noCountry',!showRussia);
 box.innerHTML=`<div class="mixTitle"><h3>${title}</h3><span>${date(t,true)}</span></div>${bar}
 <div class="part cap"><span>Показатель</span><span class="partPercent">${metric==='wealth'?'':'Доля'}</span><span>№ ${String(idx+1).padStart(3,'0')}</span>${showRussia?'<span class="partCountry">Россия</span>':''}<span></span></div>
 ${parts}<p>${help} Нажмите на строку, чтобы открыть отдельный график.</p>`;
}
function drawComposition(g,x,y,p){
 const group=groupNow(),length=p.last+1;
 const top=new Float64Array(length);
 for(const k of group[1]){
  const values=p.metrics[k],negative=signFor(k)<0,base=negative?new Float64Array(length):top;
  if(!values.some(v=>v>.0001))continue;
  const color=swatch(k),at=j=>base[j]+signFor(k)*values[j];
  g.beginPath();
  for(let j=0;j<length;j++)g.lineTo(x(j),y(at(j)));
  for(let j=length-1;j>=0;j--)g.lineTo(x(j),y(base[j]));
  g.closePath();g.fillStyle=color+'ac';g.fill();
  g.beginPath();for(let j=0;j<length;j++)g.lineTo(x(j),y(at(j)));
  g.strokeStyle=color;g.lineWidth=1.2;g.stroke();
  if(!negative)for(let j=0;j<length;j++)top[j]+=values[j];
 }
}

$('russia').onclick=()=>{showRussia=!showRussia;renderChart()};
function stats(){
 if(!res.stats[metric]){
  const out=[],quant=(a,q)=>{const j=(a.length-1)*q,l=Math.floor(j);return a.length?a[l]+(a[Math.ceil(j)]-a[l])*(j-l):null};
  for(let t=0;t<=res.cfg.months;t++){
   const a=res.paths.filter(p=>p.last>=t).map(p=>p.metrics[metric][t]).sort((a,b)=>a-b);
   out.push({lo:quant(a,.1),hi:quant(a,.9),mid:quant(a,.5),n:a.length,min:a[0],max:a.at(-1)});
  }
  res.stats[metric]=out;
 }
 return res.stats[metric];
}
function renderChart(){
 chartControls();
 $('metricText').textContent=metrics[metric];$('tip').hidden=true;
 $('russia').setAttribute('aria-pressed',showRussia);
 $('russia').innerHTML=icon(showRussia?'Check':'Plus')+'Среднее по России';
 if(stacked){
   $('legend').innerHTML=groupNow()[1].map(k=>`<span class="mixKey" style="--dot:${swatch(k)}">${metrics[k]}</span>`).join('')+
    `<span class="focusLine">${metrics[metric]} · ${pathName(idx)}</span>${showRussia?'<span class="avgLine">Россия · всего</span>':''}`;
   $('chartHelp').textContent=selected().metrics[metric].every(v=>Math.abs(v)<.001)&&metric!=='wealth'?
    'В этой траектории показатель равен нулю за весь период. Выберите другую историю.':
    'Перемещайте ползунок или нажмите на график, чтобы увидеть суммы за месяц.';
 }else{
 $('legend').innerHTML=`<span class="focusLine">Траектория ${pathName(idx)}</span><span class="medianLine">Ваша медиана</span>${showRussia?'<span class="avgLine">Россия</span>':''}<span class="allLines">${zoom?'Траектории':'Все траектории'}</span><button id="scale" aria-pressed="${zoom}" title="Изменить масштаб графика">${icon(zoom?'Minus':'Plus')}${zoom?'Весь диапазон':'Приблизить'}</button>`;
 $('scale').onclick=()=>{zoom=!zoom;renderChart()};
 $('chartHelp').textContent=zoom?'Масштаб по центральным 80% значений и выбранным линиям. Края могут быть обрезаны.':'Выберите линию или найдите её по номеру, чтобы посмотреть другую историю.';
 }
 $('unit').textContent=(isFlow()?'₽ в месяц':'₽')+' в ценах 2025 года';
 draw();readout();
}
function readout(){
 const p=selected(),t=month,q=stats()[t],v=valueAt(p,t),state=p.states[t];
 $('month').value=t;
 $('month').style.setProperty('--pos',(t/res.cfg.months*100)+'%');
 const moments=(showAll?res.eventsAtMonth?.[t]:null)??res.keyEvents.filter(e=>e.t===t);
 const keyInfo=moments.map(e=>e.label).join(' · ');
 const change=t&&state?Math.round(v-p.metrics[metric][t-1]):0;
 const delta=change?(change>0?'+':'−')+rub(Math.abs(change)):'без изменений';
 const difference=state?Math.round(v)-Math.round(res.ru[metric][t]):0;
 const rel=difference===0?'На уровне среднего по России':(difference>0?'Выше':'Ниже')+' среднего по России на <b>'+rub(Math.abs(difference))+'</b>';
 const unit=metric==='pay'?'на жителя, включая детей':'на домохозяйство';
 const popLabel=res.cfg.custom?'Россия при базовых условиях':res.cfg.replay?'Россия в сценарии 17K':'Россия в базовом сценарии';
 const item=(label,val,cls='')=>`<div class="read ${cls}"><span>${label}</span><b>${val}</b></div>`;
 $('reading').innerHTML=`<div class="readTop"><strong>${t?'Через '+date(t,true):'На старте'}${state?' · '+years(state.age):''}</strong><span>${q.n} из ${res.cfg.draws} траекторий</span></div>
 <div class="values">${item('Траектория '+pathName(idx),state?rub(v):'Завершена','sel')}${item('Ваша медиана',rub(q.mid))}${showRussia?item('Среднее по России',rub(res.ru[metric][t]),'compare'):item('Средние 80% исходов',q.n?compact(q.lo)+' – '+compact(q.hi)+' ₽':'—')}</div>
 ${showRussia?`<div class="benchmark">${state?(t===0&&isFlow()&&!['income','pay'].includes(metric)?'Операции учитываются с первого месяца.':rel):''}<small>${popLabel} · ${unit}</small></div>`:''}
 <div class="monthline">${state?`<span>${icon('MapPin')}${regions[state.region]}</span><span>${icon('UsersRound')}В семье ${state.n} чел.</span><span>${icon('Wallet')}Доход ${rub(p.metrics.income[t])}</span><span>${icon('Landmark')}Долг ${rub(p.metrics.debt[t])}</span>`:'В этом месяце у выбранной траектории уже нет наблюдений.'}</div>
 ${keyInfo?`<div class="monthEvents"><b>${keyInfo}</b>${t&&state?`<p>${metrics[metric]} · изменение за месяц ${delta}</p>`:''}</div>`:''}`;
 breakdown(p,t);
 for(const el of $('timeline').querySelectorAll('[data-t]'))el.classList.toggle('current',+el.dataset.t===t);
}
const chart=$('chart'),ctx=chart.getContext('2d');
const layer=document.createElement('canvas');
let plot=null;
function draw(){
 if(!res||$('result').hidden)return;
 const W=chart.clientWidth,H=chart.clientHeight;
 if(W<50||H<50)return;
 const scale=Math.min(2,window.devicePixelRatio||1);
 chart.width=layer.width=Math.round(W*scale);chart.height=layer.height=Math.round(H*scale);
 const g=layer.getContext('2d');g.scale(scale,scale);
 const length=res.cfg.months,qs=stats();
 const m=selected().metrics;
 const bounds=stacked?Array.from({length:selected().last+1},(_,t)=>metric==='wealth'?[m.wealth[t]+m.debt[t],-m.debt[t]]:[m[metric][t]]).flat():qs.flatMap((q,t)=>q.n?(zoom?[q.lo,q.hi,valueAt(selected(),t)??q.mid]:[q.min,q.max]):[]);
 if(showRussia)bounds.push(...res.ru[metric].slice(0,length+1));
 const high=Math.max(0,...bounds),low=Math.min(0,...bounds),raw=(high-low||100)/4.7;
 const pow=10**Math.floor(Math.log10(raw)),delta=pow*[1,1.5,2,2.5,3,4,5,6,8,10].find(d=>d*pow>=raw);
 const v0=Math.floor(low/delta)*delta,v1=high===low?delta:Math.ceil(high/delta)*delta;
 const left=W<470?66:76,right=W-15,top=13,bottom=H-30;
 const x=t=>left+(right-left)*t/length,y=v=>bottom-(v-v0)/(v1-v0)*(bottom-top);
 plot={x,y,left,right,top,bottom,length,scale,W,H};
 g.font='12px -apple-system, Arial, sans-serif';g.textAlign='right';g.textBaseline='middle';
 for(let i=0;i<12;i++){
   const v=v0+delta*i;if(v>v1+1e-6)break;
   g.strokeStyle=i===0?'#ffffff2e':'#ffffff17';g.beginPath();g.moveTo(left,y(v));g.lineTo(right,y(v));g.stroke();
   g.fillStyle='#a2a3b0';g.fillText(compact(v),left-10,y(v));
 }
 const ticks=[5,4,3,2].find(n=>n<=(W<475?3:5)&&length%(12*n)===0)||(W<475?3:4);
 for(let i=0;i<=ticks;i++){
   const tt=Math.round(length*i/ticks);
   g.textAlign=i===ticks?'right':i===0?'left':'center';g.fillText(date(tt),x(tt),bottom+18);
 }
 if(!high&&!low){g.textAlign='center';g.fillStyle='#b7b7c8';g.fillText('Все значения равны нулю',(left+right)/2,(top+bottom)/2-12)}
 const line=(vals,last,color,width,dash=[])=>{
  g.beginPath();g.setLineDash(dash);g.lineWidth=width;g.lineJoin='round';g.strokeStyle=color;
  for(let t=0;t<=last;t++){if(vals[t]==null)break;g.lineTo(x(t),y(vals[t]))}
  g.stroke();
 };
 g.save();g.beginPath();g.rect(left,top-1,right-left,bottom-top+2);g.clip();
 if(stacked)drawComposition(g,x,y,selected());
 else for(const v of res.paths)line(v.metrics[metric],v.last,`rgba(72,119,255,${Math.max(.075,Math.min(.27,1.85/Math.sqrt(res.paths.length)))})`,1.15);
 g.restore();
 if(!stacked)line(qs.map(q=>q.mid),length,'#79dcff',2,[5,4]);
 if(showRussia)line(res.ru[metric],length,'#ffb36b',2.6);
 const p=selected();line(p.metrics[metric],p.last,'#030913b5',4.8);
 line(p.metrics[metric],p.last,'#f4f9ff',2.6);
 plot.markers=[];
 if(!stacked)for(const e of res.keyEvents){
   if(e.t>p.last)continue;
   const last=plot.markers.at(-1),cx=x(e.t),cy=y(valueAt(p,e.t));
   if(last?.t===e.t){last.label+=' · '+e.label;continue}
   if(last&&Math.hypot(last.cx-cx,last.cy-cy)<8)continue;
   plot.markers.push({...e,cx,cy});
   g.beginPath();g.arc(cx,cy,3.8,0,Math.PI*2);g.fillStyle='#11151c';g.fill();
   g.lineWidth=2;g.strokeStyle='#f4f9ff';g.stroke();
 }
 overlay();
}
function overlay(hover=null){
 if(!plot)return;
 const {x,y,scale,top,bottom}=plot;
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,chart.width,chart.height);ctx.drawImage(layer,0,0);ctx.scale(scale,scale);
 const t=hover?.t??month,p=res.paths[hover?.id??idx],v=valueAt(p,t);
 if(hover&&hover.id!==idx){
   ctx.save();ctx.beginPath();ctx.rect(plot.left,top,plot.right-plot.left,bottom-top+1);ctx.clip();
   ctx.beginPath();ctx.strokeStyle='#b8c5ffcf';ctx.lineWidth=1.6;
   for(let j=0;j<=p.last;j++)ctx.lineTo(x(j),y(p.metrics[metric][j]));
   ctx.stroke();ctx.restore();
 }
 ctx.beginPath();ctx.moveTo(x(t),top);ctx.lineTo(x(t),bottom);ctx.strokeStyle='#ffffff77';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
 for(const [amt,color] of [[showRussia?res.ru[metric][t]:null,'#ffb36b'],[v,'#f4f9ff']]){
  if(amt==null)continue;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(t),y(amt),5.5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#15151a';ctx.lineWidth=2;ctx.stroke();
 }
}
function nearest(e){
 const {left,right,top,bottom,y,length}=plot,rect=chart.getBoundingClientRect();
 const px=e.clientX-rect.left,py=e.clientY-rect.top;
 if(px<left-3||px>right+5||py<top-5||py>bottom+5)return;
 const t=Math.max(0,Math.min(length,Math.round((px-left)/(right-left)*length)));
 if(stacked)return {id:idx,t,px,py,national:true};
 const marker=plot.markers.find(m=>Math.hypot(m.cx-px,m.cy-py)<(e.pointerType==='touch'?11:7));
 if(marker)return {id:idx,t:marker.t,label:marker.label,px,py};
 // The national line is a benchmark, never a selectable personal history.
 if(showRussia&&Math.abs(py-y(res.ru[metric][t]))<4)return {id:idx,t,px,py,national:true};
 let id=idx,d=Infinity;
 for(let i=0;i<res.paths.length;i++){
   const v=valueAt(res.paths[i],t);if(v==null)continue;
   if(y(v)<top||y(v)>bottom)continue;
   const gap=Math.abs(y(v)-py);if(gap<d){d=gap;id=i}
 }
 return {id:d<18?id:idx,t,px,py};
}
chart.onpointermove=e=>{
 if(!plot||e.pointerType==='touch')return;
 const hit=nearest(e);if(!hit)return chart.onpointerleave();
 const {id,t,px,py}=hit,tip=$('tip');overlay(hit);tip.hidden=false;
 const compare=showRussia?`<b class="country">Россия · ${rub(res.ru[metric][t])}</b>`:'';
 tip.innerHTML=`<span>${pathName(id)} · ${date(t)}</span><strong>${rub(valueAt(res.paths[id],t))}</strong>${compare}${hit.label||''}`;
 if(stacked&&t<=selected().last){
   tip.innerHTML+=groupNow()[1].filter(k=>selected().metrics[k][t]>.001).map(k=>`<span style="color:${swatch(k)}">${metrics[k]} · ${rub(signFor(k)*selected().metrics[k][t])}</span>`).join('');
 }
 tip.style.left=Math.max(2,Math.min(px+12,plot.W-tip.offsetWidth-2))+'px';tip.style.top=Math.max(0,py-tip.offsetHeight-8)+'px';
};
chart.onpointerleave=()=>{$('tip').hidden=true;overlay()};
chart.onclick=e=>{
 const hit=nearest(e);if(!hit)return;
 if(hit.national){month=hit.t;$('tip').hidden=true;overlay();readout()}
 else choose(hit.id,hit.t);
 syncTimeline();
};
$('month').oninput=e=>{month=+e.target.value;overlay();readout();syncTimeline()};
new ResizeObserver(()=>draw()).observe(chart);
function syncTimeline(){
 const tl=$('timeline'),items=[...tl.querySelectorAll('button[data-t]')];
 const target=items.filter(x=>+x.dataset.t<=month).at(-1);
 if(target)tl.scrollTop=target.offsetTop-8;
}
const names={
 kinBirth:['Baby','Пополнение в семье'],depart:['House','Теперь живёт отдельно'],rejoin:['UsersRound','Снова живёт с вами'],firstBirthday:['Calendar','Первый день рождения'],adult:['Milestone','Совершеннолетие'],kinStudy:['School','Начало учёбы'],kinJob:['BriefcaseBusiness','Выход на работу'],
 training:['BookOpen','Профессиональное обучение'],industry:['BriefcaseBusiness','Смена отрасли'],leaveStart:['BriefcaseBusiness','Перерыв в работе'],leaveReturn:['BriefcaseBusiness','Возвращение на работу'],searchStart:['Search','Начало поиска работы'],longSearch:['Search','Год в поисках работы'],
 medicalVisit:['HeartPulse','Визит к врачу'],hospitalQuarter:['HeartPulse','Госпитализация за квартал'],leaveSick:['HeartPulse','Больничный'],healthBetter:['HeartPulse','Самочувствие улучшилось'],healthWorse:['HeartPulse','Самочувствие ухудшилось'],disabilityStart:['HeartPulse','Установлена инвалидность'],disabilityEnd:['HeartPulse','Снята инвалидность'],
 job:['BriefcaseBusiness','Выход на работу'],loss:['BriefcaseBusiness','Потеря работы'],promotion:['TrendingUp','Повышение'],workplace:['BriefcaseBusiness','Смена работы'],profession:['GraduationCap','Новая профессия'],
 pension:['Coins','Начало выплаты пенсии'],birth:['Baby','Рождение ребёнка'],union:['Heart','Начало совместной жизни'],split:['HeartCrack','Расставание'],widow:['Heart','Утрата партнёра'],death:['HeartPulse','Смерть'],guardian:['UsersRound','Назначение опекуна'],
 study:['BookOpen','Начало учёбы'],school:['School','Начало учёбы в школе'],degree:['GraduationCap','Высшее образование'],award:['GraduationCap','Получение диплома'],studyEnd:['BookOpen','Завершение учёбы'],course:['BookOpen','Профессиональное обучение'],admission:['GraduationCap','Поступление'],programChange:['BookOpen','Смена программы'],studyResume:['School','Возвращение к учёбе'],unconfirmedExit:['BookOpen','Прекращение учёбы'],graduateNext:['GraduationCap','Продолжение образования'],endWindow:['BookOpen','Конец наблюдения за учёбой'],
 buy:['House','Покупка жилья'],replace:['KeyRound','Смена собственного жилья'],ownership:['House','Своё жильё'],leaveHome:['House','Выход из собственности'],mortgage:['Landmark','Оформление ипотеки'],mortgageEnd:['Landmark','Ипотека закрыта'],move:['MapPin','Переезд'],relocation:['MapPin','Переезд'],rent:['KeyRound','Аренда жилья'],room:['KeyRound','Аренда комнаты'],secondaryHome:['House','Дополнительная недвижимость'],return:['House','Возвращение к родителям'],backHome:['House','Возвращение в своё жильё'],forced:['House','Вынужденный выезд'],unresolved:['House','Жильё не найдено'],legacy:['HandCoins','Получение наследства'],share:['HandCoins','Доля от продажи'],gift:['HandCoins','Помощь семьи'],short:['Wallet','Нехватка средств'],credit:['Landmark','Потребительский кредит'],creditEnd:['Landmark','Кредит закрыт'],durable:['Wallet','Крупная покупка'],otherBills:['Wallet','Дополнительные расходы'],prepaid:['Coins','Досрочный платёж'],escrowPayment:['House','Взнос на счёт эскроу'],securitiesBuy:['TrendingUp','Покупка ценных бумаг'],kids:['UsersRound','Изменение состава семьи']
};
function describe(p,all=false){
 const rows=[],s=p.states,group={};
 for(const e of p.events)(group[e.month]??=[]).push(e.type);
 for(const {month:t,person,type:k,amount:a} of p.events){
   const b=s[t],has=key=>group[t].includes(key);
   if(['firstJob','returnAfterGap','dismissed','contractEnd','retireExit'].includes(k))continue;
   if(!all&&['medicalVisit','otherBills','durable','prepaid','securitiesBuy','escrowPayment','endWindow','studyEnd','short','unconfirmedExit','graduateNext'].includes(k))continue;
   if(k==='ownership'&&(has('buy')||has('replace'))||k==='move'&&has('relocation')||k==='degree'&&has('award')&&p.events.some(e=>e.month===t&&e.type==='award'&&e.person===person)||
      k==='kids'&&has('death')||k==='death'&&person!==1&&has('widow')||k==='widow'&&person!==1&&has('death'))continue;
   let [ico,label]=names[k]||['Milestone',k],sub='';
   if(k==='birth'&&b){
     const f=p.family.findLast(f=>f.t<=t);
     const baby=[...f.members,...f.apart].find(q=>q.mom===person&&!q.age);
     if(baby?.level===2)label=baby.sex?'Рождение внучки':'Рождение внука';
     else if(baby?.level===1)label=baby.sex?'Рождение дочери':'Рождение сына';
     sub='Живут вместе с вами — '+(b.n-1)+' чел.';
   }
   else if(k==='death'&&person===1){label='Конец жизни';sub='Модель завершила эту траекторию.'}
   else if(k==='death')label='Смерть члена семьи';
   else if(k==='loss'&&person===1&&b){
     if(has('dismissed'))label='Увольнение';
     if(has('contractEnd'))label='Окончание контракта';
     if(has('retireExit'))label='Завершение работы на пенсии';
     sub='Личный доход '+rub(p.metrics.pay[t])+' в месяц';
   }
   else if(k==='kids')sub='Детей до 18 лет в семье — '+a;
   else if(['move','relocation'].includes(k)&&b){sub=regions[b.region]+(a?' · переезд за '+rub(a):'')}
   else if(k==='mortgageEnd'&&has('leaveHome'))label='Ипотека вышла из бюджета';
   else if(k==='creditEnd'&&has('split'))label='Изменились долги семьи';
   else if(k==='promotion'||k==='workplace')sub='Личный доход '+rub(a)+' в месяц';
   else if(a)sub=rub(a)+(['rent','room'].includes(k)?' в месяц':'');
   else if(k==='job'&&person===1&&b){
     if(has('firstJob'))label='Первая работа';
     else if(has('returnAfterGap'))label='Возвращение к работе';
     sub='Личный доход '+rub(p.metrics.pay[t])+' в месяц';
   }
   else if(k==='union'&&b)sub='Доход семьи '+rub(p.metrics.income[t])+' в месяц';
   if(person===1&&b&&['award','admission','studyResume','programChange'].includes(k)){
     const tr=Story.trackAt(p,t),level=k==='award'?tr.awarded:tr.program;
     if(level)label+=' · '+Story.programName(level);
   }
   const personal=['school','study','studyEnd','job','loss','pension','degree','award','course','profession','promotion','workplace','admission','programChange','unconfirmedExit','studyResume','graduateNext','endWindow'];
   if(person!==1&&(personal.includes(k)||['kinBirth','depart','rejoin','firstBirthday','adult','kinJob','kinStudy'].includes(k))){
     const at=p.family.findLast(f=>f.t<=t);
     const q=at.members.find(q=>q.id===person)??at.apart.find(q=>q.id===person);
     const who=q?.level===1?(q.sex?'Дочь':'Сын'):q?.level===2?(q.sex?'Внучка':'Внук'):q?.sp===1?(q.sex?'Партнёрша':'Партнёр'):'Член семьи';
     sub=who+(sub?' · '+sub:'');
   }
   if(person!==1&&k==='split'&&b?.paired)label='Расставание в семье';
   rows.push({ico,label,sub,t,type:k,person,amount:a});
 }
 return rows;
}
function indexEvents(){
 res.eventsAtMonth={};
 for(const e of describe(selected(),true))(res.eventsAtMonth[e.t]??=[]).push(e);
}
function timeline(){
 const p=selected(),v=describe(p,showAll),s=p.states[0];
 const c=res.cfg.person;
 const start=[regions[s.region],(c.sex==='F'?'Женщина':'Мужчина')+(s.paired?' с партнёром':' без партнёра'),s.children?'Детей до 18 лет — '+s.children:'', 'Доход семьи '+rub(p.metrics.income[0])].filter(Boolean).join(' · ');
 v.unshift({ico:'UserRound',label:'Начало пути',sub:start,t:0});
 if(p.last===res.cfg.months)v.push({ico:'Goal',label:'Итог траектории',sub:metrics[metric]+' '+rub(p.metrics[metric][p.last]),t:p.last});
 $('timeline').innerHTML=v.map(({ico,label,sub,t})=>`<button class="event ${month===t?'current':''}" data-t="${t}">
 <span class="eventIcon">${icon(ico)}</span><span class="eBody"><span class="when">${t?'Через '+date(t):'Старт'} · ${years(p.states[Math.min(t,p.last)].age)}</span><b>${label}</b>${sub?`<span class="desc">${sub}</span>`:''}</span></button>`).join('');
 $('key').setAttribute('aria-pressed',!showAll);$('all').setAttribute('aria-pressed',showAll);
}
$('timeline').onclick=e=>{
 const b=e.target.closest('button[data-t]');if(!b)return;
 month=+b.dataset.t;overlay();readout();
 if(innerWidth<900)$('reading').scrollIntoView({block:'center',behavior:'smooth'});
};
for(const id of ['all','key'])$(id).onclick=()=>{showAll=id==='all';if(showAll&&!res.eventsAtMonth)indexEvents();timeline();readout();if(month<selected().last)syncTimeline();else $('timeline').scrollTop=0};


function modal(title,html){
 $('modalTitle').textContent=title;
 $('content').innerHTML=html;
 $('modal').showModal();$('modal').scrollTop=0;
}
$('close').onclick=()=>$('modal').close();
$('modal').onclick=e=>{if(e.target===$('modal')){const b=$('modal').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}};
const descriptions={
 how:['Как это работает',`<h3>1. Заполните профиль</h3><p>Замените пример своими данными. На вкладках «Семья», «Жильё» и «Финансы» проверьте общие расходы и остатки. Все поля уже заполнены примерными значениями, их можно менять.</p>
 <h3>2. Запустите модель</h3><p>Выберите горизонт и число траекторий. Каждый месяц модель разыгрывает возможные события и заново рассчитывает бюджет. Данные не покидают браузер и исчезают при перезагрузке.</p>
 <h3>3. Посмотрите историю</h3><p>Первой открывается история с разными событиями в вашей карьере, образовании и здоровье. Она выбрана для иллюстрации и не отражает частоту исходов. Меню «По темам» позволяет перейти к конкретному событию в любой траектории. В разделе «Семья» можно посмотреть расширенную историю близких. Нажмите на номер главы, чтобы перейти к любому эпизоду. Откройте дерево или карту, чтобы рассмотреть детали. Пробел ставит просмотр на паузу, стрелки переключают главы.</p>
 <h3>4. Выберите другую линию</h3><p>Нажмите на линию на графике или выберите её номер в списке. Нажмите «Смотреть историю» для повторного просмотра с начала. Щёлкните по событию, чтобы перейти к этому месяцу. Ползунок меняет месяц, а меню над графиком — показатель. В режиме «Состав» выберите разрез накоплений или переключитесь на долги, платежи, расходы, недвижимость или капитал. Нажмите на строку под графиком, чтобы сравнить этот показатель во всех траекториях.</p>
 <h3>5. Сравните результаты</h3><p>Оранжевая линия показывает среднее по населению России в модели. Для каждого месяца мы берём все живущие в стране домохозяйства или всех жителей, в зависимости от показателя. Голубой пунктир показывает медиану ваших сценариев. Кнопка CSV сохраняет выбранную историю с показателями по месяцам.</p>`],
 about:['О модели',`<h3>Индивидуальный симулятор 17K</h3><p>Это агентная модель жизненного цикла из проекта ABM Russia. Она использует данные РМЭЗ–ВШЭ (RLMS-HSE), обследования финансов домохозяйств Банка России и региональные показатели Росстата.</p>
 <h3>Как учитывается образование</h3><p>Укажите самую высокую завершённую ступень. Текущая учёба учитывается отдельно. В личной траектории после бакалавриата возможна магистратура, после специалитета или магистратуры — аспирантура либо ординатура. Это допущение симулятора. Второе образование той же или более низкой ступени исключено. Профессиональные курсы остаются доступными.</p>
 <h3>Что попадает на график</h3><p>Накопления включают деньги на счетах, вклады и наличные. Чистый капитал учитывает также имущество, ценные бумаги и долги. «Личный доход» относится к вам, остальные финансовые показатели — к вашей семье. Все суммы в рублях 2025 года.</p>
 <p>Показаны только месяцы жизни участника. После завершения траектории она исключается из расчётов следующих месяцев. Средние 80% — от 10-го до 90-го процентиля. Разброс отражает случайность событий при фиксированных коэффициентах.</p>
 <h3>Условия и ограничения</h3><p>Время отсчитывается от старта без привязки к календарю. Базовый сценарий задаёт постоянные темпы роста реальных зарплат и цен, а также ставки. Их можно изменить во вкладке «Сценарий». В модели сохранены исторические правила, включая особые условия ипотеки в первые 18 месяцев. Региональные различия в доходах и занятости модель воспроизводит с ошибками.</p>
 <p>Эти траектории помогают исследовать сценарии. Они не дают индивидуального прогноза и не предназначены для принятия финансовых решений.</p>`]
};
document.addEventListener('click',e=>{
 const id=e.target.closest('[data-info]')?.dataset.info;
 if(!id)return;
 if(id==='russia'){
  const {country,ru,cfg}=res,t=month;
  modal('Среднее по России',`<p>Для страны отдельно смоделирована популяция из ${fmt(ru.alive[0])} человек в ${fmt(country.n)} домохозяйствах. Выборка охватывает все ${country.regions} регионов модели с учётом их доли в числе домохозяйств.</p>
  <h3>${t?'Через '+date(t,true):'На старте'}</h3>
  <p>В этом месяце в модели ${fmt(ru.alive[t])} жителей и ${fmt(ru.households[t])} домохозяйств. Средний личный доход по всем жителям, включая детей и людей без дохода, составляет ${rub(ru.pay[t])} в месяц. Только среди взрослых он равен ${rub(ru.adultPay[t])}.</p>
  <p>Каждое домохозяйство имеет одинаковый вес при расчёте семейных показателей. Например, сумму всех ипотечных долгов делим на число всех домохозяйств, включая семьи без ипотеки.</p>
  <h3>Как читать график</h3><p>Оранжевая линия соединяет средние по стране за каждый месяц. Ваши возраст, пол, регион и номер серии на неё не влияют. В режиме «Траектории» голубой пунктир показывает медиану ваших личных сценариев. В режиме «Состав» цветные области относятся к выбранной траектории, а оранжевая линия отражает среднее по стране для суммы целиком.</p>
  <p>${cfg.custom?'Для ваших условий сравнение идёт с базовым сценарием России. Пользовательские ставки и темпы роста действуют только на ваши траектории.':cfg.replay?'Для всей страны и вашего профиля используются внешние условия 17K, после третьего года — базовые допущения.':'У страны и личных траекторий одинаковые базовые внешние условия.'} Значения рассчитаны на синтетической популяции. Точность долгосрочного прогноза по стране не проверялась.</p>`);
 }else modal(...descriptions[id]);
});
$('pickPath').onclick=()=>{
 const groups={all:'Все события',career:'Карьера',education:'Образование',health:'Здоровье',birth:'Рождение ребёнка',buy:'Покупка жилья',mortgage:'Ипотека',loss:'Потеря работы',promotion:'Повышение',union:'Начало совместной жизни',move:'Переезд',training:'Обучение',split:'Расставание',pension:'Пенсия',short:'Нехватка средств'};
 modal('Все траектории',`<div class="filters"><label class="box">${icon('Search')}<input type="search" inputmode="numeric" id="search" placeholder="Номер" aria-label="Номер траектории"></label><label class="box"><select id="filter" aria-label="По событию">${opts(Object.entries(groups),'all')}</select>${icon('ChevronDown')}</label></div>
 <div class="pophead"><span id="found"></span><button id="sort">${metrics[metric]} ${icon('ArrowDownUp')}</button></div><div id="list"></div>`);
 const matches=(e,k)=>e.type===k||k==='move'&&e.type==='relocation'||k==='birth'&&e.type==='kinBirth'||
   ['career','education','health'].includes(k)&&Story.topicOf({kind:e.type,events:[e]})===(k==='education'?'study':k);
 let order=0;
 const refresh=()=>{
  const text=$('search').value.trim().replace(/^№\s*/,'').replace(/^0+/,'');
  const k=$('filter').value;
  const rows=res.paths.map((p,i)=>({i,p,v:valueAt(p,res.cfg.months)})).filter(({p,i})=>(!text||String(i+1).includes(text))&&(k==='all'||p.events.some(e=>matches(e,k))));
  if(order)rows.sort((a,b)=>a.v==null?b.v==null?0:1:b.v==null?-1:order*(a.v-b.v));
  $('found').textContent=`Показано ${rows.length} из ${res.cfg.draws}`;
  $('list').innerHTML=rows.map(({i,p,v})=>`<button data-index="${i}" class="pathChoice ${i===idx?'active':''}"><b>${pathName(i)}</b><span>${date(p.last)}</span><strong>${v===null?'Завершена':rub(v)}</strong>${icon(i===idx?'Check':'ChevronRight')}</button>`).join('')||'<p class="hint">Совпадений нет. Измените номер или событие.</p>';
  $('list').scrollTop=0;
 };
 $('search').oninput=$('filter').onchange=refresh;
 $('sort').onclick=()=>{order=order===-1?1:-1;$('sort').textContent=metrics[metric]+(order===1?' ↑':' ↓');refresh()};
 $('list').onclick=e=>{const b=e.target.closest('[data-index]');if(!b)return;const i=+b.dataset.index,k=$('filter').value;
   const hit=res.paths[i].events.find(x=>matches(x,k));
   if(k==='short'||k==='health'||k==='education')showAll=true;
   choose(i,hit?.month);$('modal').close();if(hit)syncTimeline();if(innerWidth<900)$('chart').scrollIntoView({block:'center'})};
 refresh();$('search').focus();
};
$('export').onclick=()=>{
 const p=selected(),all=describe(p,true);
 const rows=[['Месяц','Возраст','Регион','Число членов семьи','Занятость','Детей до 18 лет',...Object.values(metrics),...Object.values(metrics).map(k=>'Россия · '+k),'События','Номер серии траектории','Завершённое образование','Текущая программа']];
 for(let t=0;t<=Math.min(res.cfg.months,p.last+1);t++){
  const b=p.states[t];
  const tr=b&&Story.trackAt(p,t);
  rows.push([t,b?.age??'',b?regions[b.region]:'',b?.n??'',b?.job??'',b?.children??'',...Object.keys(metrics).map(k=>b?Math.round(p.metrics[k][t]):''),...Object.keys(metrics).map(k=>Math.round(res.ru[k][t])),all.filter(x=>x.t===t).map(x=>[x.label,x.sub].filter(Boolean).join(' — ')).join(' / '),p.seed,tr?.completed?Story.programName(tr.completed):'',tr?.program?Story.programName(tr.program):'']);
 }
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='trajectory-'+(idx+1)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
renderForm(0);
