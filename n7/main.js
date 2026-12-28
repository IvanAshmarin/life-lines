'use strict';
const $=s=>document.getElementById(s);
const paths={
people:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 7.5 M18 14a5 5 0 0 1 4 5v2',
globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M2 12h20 M12 2c6 4 6 16 0 20-6-4-6-16 0-20',
left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',play:'M7 5l12 7-12 7Z',pause:'M8 5v14M16 5v14',
tune:'M3 7h3m5 0h10M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q3 0 5-4m4-5q2-3 4-3h3m-3-3 3 3-3 3',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5.5 5.5',
x:'M5 5l14 14M5 19 19 5',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
case:'M3 7h18v14H3ZM8 7V3h8v4M3 12q9 4 18 0M12 13v3',
home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
car:'M3 11l3-7h12l3 7v8H3ZM3 11h18M6 15h2m8 0h2M5 19v2m14-2v2',
bank:'M2 9l10-6 10 6H2Zm3 3v6m4.5-6v6m5-6v6m4.5-6v6M2 21h20',
clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 7v5l3 2',
book:'M3 5q6-2 9 1 3-3 9-1v14q-6-2-9 1-3-3-9-1ZM12 6v14'
};
const icon=k=>`<svg class="icon" viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='pause'?4:1.75}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach(x=>{x.insertAdjacentHTML('afterbegin',icon(x.dataset.i));if(x.title)x.setAttribute('aria-label',x.title)});
const num=(n,k=0)=>n.toLocaleString('ru-RU',{maximumFractionDigits:k}),rub=n=>num(n)+' ₽';
const short=n=>Math.abs(n)>=1e6?num(n/1e6,2)+' млн':Math.abs(n)>=1e4?num(n/1e3,1)+' тыс.':num(n);
const money=n=>short(n)+' ₽', sum=a=>a.reduce((s,n)=>s+n,0), bank=z=>sum(z.assets.slice(0,6)), debt=z=>sum(z.loans),mort=z=>sum(z.loans.slice(0,2));
const has=(z,i)=>!!(z.flags&(1<<i)),age=a=>a===0?'до года':a+' '+(a%100>=11&&a%100<=14?'лет':a%10===1?'год':[2,3,4].includes(a%10)?'года':'лет');
const months='Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ');
const label=(t,brief=false)=>months[(t-1)%12].slice(0,brief?3:12)+' '+(2020+Math.floor((t-1)/12));
const listNames=['Алексей Артём Сергей Антон Иван Никита Дмитрий Степан Илья Михаил Роман Денис Кирилл Матвей Андрей Олег Виктор Пётр Егор Павел Максим Борис Николай Владимир Леонид Фёдор Григорий Вадим Семён Артур Тимур Ярослав','Ирина Анна Юлия Алина Валерия Мария Татьяна Наталья Елена Диана Полина Алёна Надежда Елизавета Вера Светлана Ксения Валентина Софья Екатерина Ольга Оксана Нина Любовь Дарья Лидия Анастасия Александра Виктория Ева Алиса Людмила'].map(a=>a.split(' '));
const hash=z=>(Math.imul(z.id,2654435761)>>>0),nameOf=z=>listNames[z.sex][hash(z)>>>27];
function face(z,size=40){
 const k=hash(z),hair=z.age>64?['#aba49f','#d3c8b7','#79777a'][k%3]:['#493733','#2a2934','#ab6339','#694639','#382e39','#715148'][k%6];
 const [bg,shirt]=[['#e3dbfa','#7462af'],['#fbe6cc','#d68145'],['#cee9e4','#107c70'],['#d9e8ff','#4a78ac'],['#f6dbe0','#b4556b'],['#def0cd','#598953']][(k>>9&31)%6];
 const skin=['#edbc94','#f7cda7','#daa17b','#f4be92'][(k>>12)&3];
 return `<svg aria-hidden="true" class="avatar" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none"><path fill="${bg}" d="M0 0h64v64H0z"/>
 ${z.sex?`<path fill="${hair}" d="M15 46Q12 8 32 9q20-1 18 37q-18 9-35 0"/>`:''}
 <path d="M6 66Q8 45 32 45T58 66" fill="${shirt}"/><path d="M26 39v9q6 8 12 0v-9" fill="${skin}"/>
 <g transform="translate(0 ${z.age<15?3:0})"><path d="M18 26q0-14 14-14t14 14v5q-1 14-14 14T18 31" fill="${skin}"/>
 <path fill="${hair}" d="${z.sex?'M17 33q-3-24 15-23 18 1 15 24l-4-8q-8-2-14-10-3 8-10 10z':k%2?'M17 32q-6-25 16-23 19 0 14 23l-4-11-18 2-4-2z':'M17 32q-2-8 0-11l-2-6q7 0 16-5 20-6 16 22l-5-12q-10 6-21 4z'}"/>
 <g stroke="#402e2c" stroke-width="2.3" stroke-linecap="round"><path d="M26 29v1m12-1v1"/><path d="M29 36q3 3 6 0" stroke-width="1.45"/></g></g></svg>`
}
const jobs=['Руководитель','Специалист','Техник','Сфера услуг','Квалифицированный рабочий','Неквалифицированный рабочий'];
const sectors=['производство','транспорт','торговля','социальная сфера','госсектор','деловые услуги'];
const job=z=>z.job>=0&&z.job<36?jobs[Math.floor(z.job/6)]+' · '+sectors[z.job%6]:'Работает';
function status(z){
 return [has(z,2)?'Отпуск по уходу':has(z,1)?job(z):has(z,3)?'Ищет работу':'',has(z,5)?'Учится':'',has(z,4)?'Получает пенсию':''].filter(Boolean).join(' · ')||(z.age<18?'Ребёнок':'Не работает')
}
const tenure=['Своё жильё','Социальный наём','Другое жильё','Аренда','Комната','У бывшего супруга','У родителей','Нет данных'];
const addOpts=(el,arr,start=-1)=>$(el).innerHTML=arr.map((v,i)=>`<option value="${i+start}">${v}</option>`).join('');
addOpts('month',Array.from({length:74},(_,i)=>label(i+1)),1);
$('years').innerHTML=Array.from({length:7},(_,i)=>`<button data-t="${12*i+1}" style="left:${i*100/6}%">${2020+i}</button>`).join('');
addOpts('age',['Все возрасты','0–17 лет','18–24 года','25–34 года','35–44 года','45–59 лет','60 лет и старше']);
addOpts('state',['Любой статус','Работает','Ищет работу без занятости','Получает пенсию','Учится','В отпуске по уходу','В семье есть ипотека','С детьми в семье','Есть автомобиль','В семье есть вклад','В семье есть автокредит','В семье есть долг по картам','Появились после старта','Выбывают до конца истории'],0);
let s='',t=1,meta,life,projection=147710000,subset='',page=0,mode=0,macroMode=0,country=false,playing=null,serial=0,qserial=0,fetchList,toastId,busy=true;
const query=new URLSearchParams(location.hash.slice(1));
const inputNumber=(key,min,max,alt)=>query.has(key)&&Number.isInteger(+query.get(key))&&+query.get(key)>=min&&+query.get(key)<=max?+query.get(key):alt;
let catalog=[],canRun=false,authRequired=false;
t=inputNumber('t',1,74,1);country=query.get('view')==='country';
mode=inputNumber('mode',0,3,0);macroMode=inputNumber('macro',0,2,0);
projection=inputNumber('population',1,1e9,147710000);

let requested=inputNumber('id',0,5000000,null),detailsOpen=false;
function address(){
 const url=new URLSearchParams({s,id:life.id,t});
 if(mode)url.set('mode',mode);
 if(country){url.set('view','country');if(macroMode)url.set('macro',macroMode)}
 if(subset)url.set('limit',subset);
 if(projection!==147710000)url.set('population',projection);
 history.replaceState(null,'',location.pathname+'#'+url)
}
const m=()=>meta.months[t-1], scale=()=>projection/meta.months[0].country,loc=z=>meta.names[z.region].replace('г. ','');
function notify(msg){clearTimeout(toastId);$('toast').hidden=false;$('toast').textContent=msg;toastId=setTimeout(()=>$('toast').hidden=true,3400)}
async function api(kind,q={}){
 const resp=await request(kind+'?'+new URLSearchParams({s,...q}));
 if(!resp.ok)throw Error(resp.status===404?'ID не найден в выбранном прогоне.':'Не удалось открыть данные прогона.');
 return resp.json()
}
function filters(){return Object.fromEntries(['region','sex','age','state'].map(id=>[id,$(id).value]))}
function reset(){for(const id of ['region','age','sex','state'])$(id).selectedIndex=0;page=0}
function highlight(){
 document.querySelectorAll('.person').forEach(btn=>btn.classList.toggle('active',Number(btn.dataset.id)===life?.id))
}
async function roster(shuffle=false,select=false){
 const seq=++qserial;clearTimeout(fetchList);
 try{
 const f=filters(),r=await api('list',{...f,t,page,shuffle:+shuffle,...(subset?{limit:subset}:{})});
 if(seq!==qserial)return;
 page=r.page;$('count').textContent=num(r.total);$('shuffle').disabled=!r.total;
 $('filterrow').querySelector('span').textContent=subset?'На старте · '+num(+subset):'Отбор в списке';
 $('filterrow').hidden=!subset&&Object.values(f).join()==='-1,-1,-1,0';
 $('roster').innerHTML=r.items.map(z=>`<button class="person" data-id="${z.id}" title="${loc(z)} · ${status(z)}">${face(z)}<span><b>${nameOf(z)}, ${age(z.age)}</b><small>${loc(z)}</small></span><i>${z.id}</i></button>`).join('')||'<p class="empty">Никого нет в этом месяце. Попробуйте другой период или сбросьте фильтры.</p>';
 $('roster').scrollTop=0;$('prior').disabled=page===0;$('more').disabled=(page+1)*r.per>=r.total;$('page').textContent=r.total?num(page+1)+' из '+num(Math.ceil(r.total/r.per)):'0';
 if(r.total&&(shuffle||select))await choose(r.chosen??r.items[0].id);
 highlight();
 const el=$('roster').querySelector('.active');
 if(el)$('roster').scrollTop+=el.getBoundingClientRect().top-$('roster').getBoundingClientRect().top-50;
 }catch(e){if(seq===qserial)notify(e.message)}
}
async function choose(id){
 stop();const seq=++serial;
 try{
  const result=await api('life',{id});if(seq!==serial)return;
  life=result;
  const rows=life.rows;let near=Math.max(rows[0].t,Math.min(t,rows.at(-1).t));
  if(near!==t){notify('Открыт ближайший месяц наблюдения');setTime(near)}
  else render();
  $('pid').value='';highlight();$('directory').classList.remove('selecting');
 }catch(e){if(seq===serial)notify(e.message)}
}
function switchView(on){
 country=on;$('directory').hidden=on;$('russia').hidden=!on;
 $('nation').classList.toggle('selected',on);$('people').classList.toggle('selected',!on);
}
async function init(){
 stop();busy=true;clearTimeout(fetchList);++qserial;++serial;$('orig').disabled=true;$('launch').disabled=true;
 $('settings').disabled=true;$('load').hidden=false;$('directory').hidden=$('russia').hidden=true;
 try{
 meta=await api('meta');life=null;
 addOpts('region',['Все регионы',...meta.names]);reset();
 $('proof').textContent=runTitle(catalog.find(r=>r.s===s))+' · '+num(meta.unique)+' уникальных жителей за период. В начале расчёта — '+num(meta.n0)+'.';
 $('load').hidden=true;switchView(country);busy=false;
 if(requested){
  try{life=await api('life',{id:requested});render()}catch(e){notify(e.message)}requested=null
 }
 if(!life&&subset){
  const first=await api('list',{limit:subset,t});if(!first.total)t=1;
  await choose(first.items[0]?.id??(await api('list',{limit:subset,t})).items[0].id)
 }else if(!life){
  const example=await api('life',{id:meta.top});
  if(example.rows[0].t<=t&&example.rows.at(-1).t>=t){life=example;render()}
  else await choose((await api('list',{t})).items[0].id);
 }
 if(!life)throw Error('Для этого месяца нет истории.');
 await roster();$('settings').disabled=false;$('orig').disabled=false;$('launch').disabled=false
 }catch(e){if(!authRequired)showProblem(e.message)}
}
function charts(host,rows,opts,active,heading){
 const [title,names,vals,format]=opts[active],box=$(host);
 box.innerHTML=`<div class="graphhead"><h2>${heading}</h2><div class="tabs">${opts.map(([title],i)=>`<button data-mode="${i}" class="${i===active?'on':''}">${title}</button>`).join('')}</div></div>
 <div class="legend">${names.map((n,i)=>`<span><i style="background:var(--line${i})"></i>${n}</span>`).join('')}</div><div class="plot"></div>`;
 const slot=box.querySelector('.plot'),w=Math.max(250,slot.clientWidth),h=w>530?204:177,left=w>530?65:53,right=15,top=13,bottom=28,width=w-left-right,height=h-top-bottom;
 const all=rows.map(z=>({t:z.t,v:vals(z)})),seq=all.flatMap(z=>z.v);
 const x=t=>left+width*(t-1)/73,min=Math.min(0,...seq),max=Math.max(1,...seq),len=max-min;
 const pow=10**Math.floor(Math.log10(len/4)),inc=[1,1.5,2,2.5,3,4,5,6,8,10].find(d=>d*pow>=len/4)*pow;
 const maxY=Math.ceil(max/inc)*inc,minY=Math.floor(min/inc)*inc;
 const y=n=>top+height*(maxY-n)/(maxY-minY);
 const colors=['#078577','#8466cc','#cd7635'];
 let svg=`<svg role="img" aria-label="${heading} · ${title}" viewBox="0 0 ${w} ${h}" width="100%" height="${h}"><defs><linearGradient id="tint${host}" x2="0" y2="1"><stop stop-color="#14a692" stop-opacity=".16"/><stop offset="1" stop-color="#14a692" stop-opacity=".008"/></linearGradient></defs>`;
 for(let a=minY;a<=maxY+.00001;a+=inc){
  svg+=`<path d="M${left} ${y(a)}H${w-right}" stroke="#e6eceb"/><text x="${left-9}" y="${y(a)+4}" text-anchor="end">${format?num(a,2):short(a)}</text>`
 }
 for(let i=0;i<7;i+=w<440?2:1){
  svg+=`<text x="${x(1+12*i)}" text-anchor="${i===6?'end':'middle'}" y="${h-4}">${2020+i}</text>`
 }
 for(let i=names.length-1;i>=0;i--){
  const path=all.map((z,j)=>(j?'L':'M')+x(z.t).toFixed(2)+' '+y(z.v[i]).toFixed(2)).join('');
  if(!i)svg+=`<path d="${path}L${x(all.at(-1).t)} ${y(0)}H${x(all[0].t)}Z" fill="url(#tint${host})"/>`;
  svg+=`<path d="${path}" stroke="${colors[i]}" stroke-width="${i?2:2.55}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
 }
 const markers=o=>!o?'':`<path d="M${x(o.t)} ${top-3}V${top+height}" stroke="#778f90" stroke-dasharray="4 3"/>`+o.v.map((n,i)=>`<circle cx="${x(o.t)}" cy="${y(n)}" r="4.5" stroke="white" stroke-width="2" fill="${colors[i]}"/>`).join('');
 slot.innerHTML=svg+`<g class="markers">${markers(all.find(z=>z.t===t))}</g></svg><div class="tip" hidden></div>`;
 const hit=e=>Math.min(74,Math.max(1,1+Math.round(73*(e.clientX-slot.getBoundingClientRect().left-left)/width)));
 const tip=slot.querySelector('.tip'),cursor=slot.querySelector('.markers');
 slot.onpointermove=e=>{
   const n=hit(e),o=all.find(o=>o.t===n);
   if(!o){tip.hidden=true;return}
   cursor.innerHTML=markers(o);tip.hidden=false;
   tip.innerHTML=`<b>${label(n)}</b>`+names.map((k,i)=>`<div>${k} <strong>${format?format(o.v[i]):rub(o.v[i])}</strong></div>`).join('');
   tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(n)+(x(n)>w/2?-tip.offsetWidth-12:12)))+'px';
 };
 slot.onpointerleave=()=>{cursor.innerHTML=markers(all.find(o=>o.t===t));tip.hidden=true};
 slot.onclick=e=>{stop();setTime(hit(e))}
}
const series=[
 ['Доходы',['Личный доход','Доход семьи','Потребление семьи¹'],z=>[z.income,z.familyIncome,z.current]],
 ['Накопления',['В банках','Наличные','Инвестиции'],z=>[bank(z),z.assets[6],z.assets[7]]],
 ['Кредиты',['Ипотека','Прочий кредитный долг'],z=>[mort(z),debt(z)-mort(z)]],
 ['Жильё',['Основное жильё','Другое жильё','Ипотека'],z=>[z.home,z.extra,mort(z)]]
];
function member(z,a){
 const relation=a.id===z.id?'Профиль':z.sp===a.id?'Партнёр':z.mom===a.id?'Мать':z.dad===a.id?'Отец':(a.dad===z.id||a.mom===z.id)?(a.sex?'Дочь':'Сын'):'В семье';
 return `<button data-id="${a.id}" class="kin ${a.id===z.id?'self':''}" title="${relation} · ID ${a.id} · ${age(a.age)}">${face(a,24)}${nameOf(a)}, ${a.age||'<1'}</button>`
}
const kpi=(title,n,desc)=>`<div class="kpi"><small>${title}</small><strong>${n}</strong><span>${desc}</span></div>`;
function profile(z){
 let income='Заработок '+rub(z.wage);
 if(!z.wage)income=z.pension?'Пенсия '+rub(z.pension):z.support?'Поддержка '+rub(z.support):'В этом месяце';
 let family=z.household.slice().sort((a,b)=>(b.id===z.id)-(a.id===z.id));
 $('profile').innerHTML=`<div class="toprow">${face(z,66)}<div class="bio">
 <div class="title"><h1>${nameOf(z)}, ${age(z.age)}</h1><span class="id">ID ${z.id}</span></div>
 <div class="meta"><span>${icon('pin')}${loc(z)}${z.rural?' · село':''}</span><span>${icon('case')}${status(z)}</span></div></div>
 <a class="outlined csv" title="Скачать всю историю человека" href="api/export?s=${encodeURIComponent(s)}&id=${z.id}">${icon('download')}CSV</a></div>
 <div class="family"><small>Семья №${z.family}</small>${family.map(a=>member(z,a)).join('')}</div>
 <div class="metrics">${kpi('Личный доход',rub(z.income),income)}${kpi('Доход семьи',rub(z.familyIncome),'За месяц') }
 ${kpi('Рублёвые счета семьи',rub(bank(z)),'Счета и вклады') }${kpi('Долг семьи',rub(debt(z)),'Все кредиты')}</div>
 <details class="bio-extra" ${detailsOpen?'open':''}><summary>Подробнее о человеке</summary>
 <div>${pairs('Пол',z.sex?'Женский':'Мужской')}${pairs('Образование',has(z,6)?'Высшее':has(z,7)?'Среднее профессиональное':'Нет отметки о вузе или СПО')}
 ${pairs('Заработок',rub(z.wage))}${pairs('Пенсия до доплат',rub(z.pension))}${pairs('Поддержка',rub(z.support))}${pairs('Автомобиль',has(z,12)?'Есть':'Нет')}</div></details>`;
 const detail=$('profile').querySelector('details');detail.ontoggle=()=>{if(detail.isConnected)detailsOpen=detail.open};
}
function timeline(){
 const rows=life.rows,ev=[];
 for(let i=0;i<rows.length;i++){
  const z=rows[i],a=rows[i-1];
  const add=(ic,title,text)=>ev.push({t:z.t,ic,title,text});
  if(!i)add('clock','Начало наблюдения',age(z.age)+' · '+loc(z));
  if(a){
    if(a.region!==z.region)add('pin','Смена региона',loc(a)+' → '+loc(z));
    if(a.family!==z.family)add('people','Смена семьи','№'+a.family+' → №'+z.family);
    if(z.sp!==a.sp)add('people',z.sp==null?'Партнёр больше не указан':'Появился партнёр',z.sp==null?'Изменение связи в модели':'ID '+z.sp);
    const newcomers=z.household.filter(v=>!a.household.some(u=>u.id===v.id)&&v.id!==z.id);
    if(z.family===a.family&&newcomers.length)add('people','Пополнение в семье',newcomers.map(p=>nameOf(p)+', '+age(p.age)).join(' · '));
    if(z.family===a.family&&a.household.length>z.household.length)add('people','Изменился состав семьи','Человек в семье · '+a.household.length+' → '+z.household.length);
    if(has(z,1)!==has(a,1))add('case',has(z,1)?'Начало работы':'Завершение работы',status(z));
    else if(z.job!==a.job&&has(z,1))add('case','Изменение занятости',job(z));
    if(has(z,6)&&!has(a,6))add('book','Высшее образование','Появилась отметка о дипломе');
    if(has(z,7)&&!has(a,7))add('book','Среднее профессиональное образование','Появилась отметка о дипломе');
    if(has(z,4)&&!has(a,4))add('bank','Назначение пенсии',rub(z.pension));
    if(has(z,5)!==has(a,5))add('book',has(z,5)?'Начало учёбы':'Завершение периода учёбы','Изменение статуса');
    if(has(z,2)!==has(a,2))add('people',has(z,2)?'Отпуск по уходу':'Возвращение из отпуска','Изменение статуса');
    if(a.family===z.family&&mort(z)===0&&mort(a)>0)add('home','Ипотечный долг обнулился','Остаток ранее · '+rub(mort(a)));
    if(a.family===z.family&&mort(z)>0&&mort(a)===0&&!z.deals.some(d=>d[0]!=='car'))add('bank','Появилась ипотека',rub(mort(z)));
    if(a.family===z.family&&a.ten!==z.ten&&!z.deals.some(d=>d[0]!=='car'))add('home','Жилищные условия',tenure[z.ten-10]||'Изменение статуса');
  }
  for(const [type,price,credit,owner,resale] of z.deals){
   const car=type==='car',title=type==='installment'?'Завершение рассрочки':(car?'Покупка авто':'Покупка жилья')+(resale?(car?' с пробегом':' на вторичном рынке'):'');
   add(car?'car':'home',title,money(price)+(credit>0?' · в кредит '+money(credit):'')+(car&&owner!==z.id?' · в семье':''))
  }
 }
 if(rows.at(-1).t<74)ev.push({t:rows.at(-1).t,ic:'clock',title:'Конец наблюдения',text:'Последний месяц в модели'});
 const order=ev.filter(z=>z.t<=t).reverse().concat(ev.filter(z=>z.t>t));
 $('events').innerHTML=`<div class="sidehead"><h2>События жизни</h2><small>Человек и семья</small></div><div class="eventscroll">`+order.map(e=>`<button data-t="${e.t}" class="event ${e.t===t?'now':e.t>t?'future':''}"><span class="glyph">${icon(e.ic)}</span><span><b>${e.title}</b><small>${e.text}</small></span><i>${label(e.t,true)}</i></button>`).join('')+'</div>';
}
const pairs=(a,b)=>`<div class="pair"><span>${a}</span><b>${b}</b></div>`;
function finance(z){
 const a=z.assets,l=z.loans;
 const row=(name,j,k,tot=false)=>`<tr class="${tot?'total':''}"><td>${name}</td><td>${num(j)}</td><td>${num(k)}</td></tr>`;
 $('finances').innerHTML=`<div class="sidehead"><h2>Финансы семьи</h2><small>₽ · ${label(t,true)}</small></div>
 <table><thead><tr><th>Остатки</th><th>Сбер</th><th>Конкуренты</th></tr></thead><tbody>
 ${row('Текущие',a[0],a[3])}${row('Накопительные',a[1],a[4])}${row('Вклады',a[2],a[5])}
 ${row('В банках',sum(a.slice(0,3)),sum(a.slice(3,6)),true)}
 ${row('Ипотека',l[0],l[1])}${row('Наличными',l[2],l[3])}${row('Автокредиты',l[5],l[6])}${row('POS',l[7],l[8])}${row('Карты',l[9],l[10])}
 ${row('Долг',l[0]+l[2]+l[5]+l[7]+l[9],l[1]+l[3]+l[6]+l[8]+l[10],true)}</tbody></table>
 ${l[4]?pairs('Остальной долг',rub(l[4])):''}${pairs('Наличные',rub(a[6]))}${pairs('Инвестиции',rub(a[7]))}
 ${pairs('Текущее потребление¹',rub(z.current))}
 <div class="property">${icon('home')}${tenure[z.ten-10]||'Жильё'}${z.home?' · '+money(z.home):''}</div>
 <div class="property">${icon('car')}Автомобилей в семье · ${z.cars}</div>`
}
function personal(){
 const rows=life.rows,z=rows[t-rows[0].t];
 $('personal').hidden=!z;
 if(!z){
  let near=t<rows[0].t?rows[0].t:rows.at(-1).t;
  $('profile').innerHTML=`<h2>${nameOf(rows[0])} · ID ${life.id}</h2><p>В этом месяце человек вне наблюдения. Доступный период — ${label(rows[0].t)} — ${label(rows.at(-1).t)}.</p><button class="primary" data-t="${near}">Открыть · ${label(near)}</button>`;
  return
 }
 profile(z);charts('graph',rows,series,mode,'История по месяцам');timeline();finance(z);
 $('graph').insertAdjacentHTML('beforeend',`<small class="note">${mode===0?'¹ Текущее потребление без крупных покупок. ':''}${mode?'Остатки семьи на конец месяца. ':''}Нажмите на график, чтобы открыть месяц.</small>`)
}
function nation(){
 const v=m(),c=scale(),w=v.weight*c,pop=Math.round(v.country*c),ml=n=>num(n/1e6,2)+' млн',tr=n=>num(n*c,2)+' трлн ₽';
 const sort=v.regions.map((n,id)=>[n,id]).sort((a,b)=>b[0]-a[0]);
 $('russia').innerHTML=`<section class="card overview">
 <div class="sidehead"><div><h1>Россия · ${label(t)}</h1><p>${num(v.n)} жителей в прогоне · вес одного человека ${num(w,2)} · регионов с жителями в выборке — ${v.regions.filter(v=>v>0).length}</p></div><button id="scale" class="outlined">${icon('tune')}Численность</button></div>
 <div class="metrics">${kpi('Население',num(pop),num(meta.n0)+' человек на старте модели')}
 ${kpi('Работают',ml(v.work*w),num(v.work/v.n*100,1)+'% населения')}
 ${kpi('Младше 18 лет',ml(v.child*w),num(v.child/v.n*100,1)+'% населения')}
 ${kpi('Получают пенсию',ml(v.pension*w),num(v.pension/v.n*100,1)+'% населения')}</div></section>
 <div class="columns"><div><section class="card graph" id="nationalgraph"></section><section class="card summary"><h2>Финансы семей</h2>
 ${pairs('Счета и вклады в рублях',tr(v.deposits))}${pairs('Наличные',tr(v.notes))}${pairs('Инвестиции',tr(v.portfolio))}${pairs('Кредитный долг',tr(v.loans))}${pairs('В том числе ипотека',tr(v.mortgage))}
 <p>${meta.n0<2000?'В малой выборке показатели по стране могут сильно колебаться. ':''}Показатели рассчитаны по всем семьям прогона с весами выбранной численности. Доходы на человека учитывают в том числе детей и людей без дохода.</p></section></div>
 <section class="card ranking"><div class="sidehead"><h2>Жители по регионам</h2><small>человек</small></div>
 <p>Выберите регион, чтобы открыть его жителей.</p><div class="regions">
 ${sort.map(([n,i])=>`<button data-region="${i}" style="--pct:${100*n/sort[0][0]}%" ${n?'':'disabled'}><span>${meta.names[i]}</span><b>${num(n*w)}</b></button>`).join('')}</div>
 </section></div>`;
 const a=n=>num(n,2)+' млн',b=n=>num(n,2)+' трлн ₽';
 charts('nationalgraph',meta.months,[
 ['Люди',['Население, млн','Работают','Дети'],z=>[z.country,z.work*z.weight,z.child*z.weight].map(n=>n*c/1e6),a],
 ['Доходы',['Средний, ₽','Медианный, ₽'],z=>[z.mean,z.median]],
 ['Балансы',['Рублёвые счета, трлн ₽','Кредиты','Инвестиции'],z=>[z.deposits*c,z.loans*c,z.portfolio*c],b]
 ],macroMode,'Динамика');
 $('scale').onclick=showSettings
}
function render(){
 if(busy||!life)return;
 $('month').value=t;$('time').value=t;$('time').style.setProperty('--pos',100*(t-1)/73+'%');
 $('prev').disabled=t<=1;$('next').disabled=t>=74;
 const n=m().country*scale();$('pop').textContent=n>=1e6?num(n/1e6,2)+' млн':num(n);
 if(country)nation();else personal();address()
}
function setTime(next){
 if(busy)return;t=Math.min(74,Math.max(1,Number(next)));render();page=0;clearTimeout(fetchList);
 ++qserial;if(!country)fetchList=setTimeout(()=>roster(),105)
}
function stop(){
 clearInterval(playing);playing=null;$('play').innerHTML=icon('play');$('play').title='Проиграть по месяцам';$('play').setAttribute('aria-label',$('play').title)
}
function play(){
 if(busy)return;
 if(playing){stop();return}
 const first=country?1:life.rows[0].t,last=country?74:life.rows.at(-1).t;
 if(t>=last||t<first)setTime(first);
 if(first===last)return;
 $('play').innerHTML=icon('pause');$('play').title='Пауза';$('play').setAttribute('aria-label','Пауза');
 playing=setInterval(()=>{setTime(t+1);if(t>=last)stop()},Number($('speed').value))
}
function preview(){
 const n=meta.n0;$('subset').max=n;
 $('weight').textContent=`На старте один человек модели представляет ${num(Number($('population').value)/n,3)} жителя страны.`
}
function showSettings(){
 stop();$('orig').value=s;$('population').value=projection;$('subset').value=subset;preview();$('dialog').showModal()
}
$('settings').onclick=showSettings;
$('orig').onchange=()=>openRun($('orig').value);
$('population').oninput=preview;
$('default').onclick=()=>{$('population').value=147710000;$('subset').value='';preview()};
$('prefs').onsubmit=async e=>{
 e.preventDefault();$('dialog').close();
 const changedGroup=subset!==$('subset').value;
 projection=Number($('population').value);subset=$('subset').value;
 if(subset&&changedGroup){t=1;switchView(false)}
 if(changedGroup)await init();else render()
};
$('help').onclick=()=>{stop();$('explain').showModal()};
document.querySelectorAll('.close').forEach(el=>el.onclick=()=>el.closest('dialog').close());
$('back').onclick=()=>$('directory').classList.remove('selecting');
$('pick').onclick=()=>{stop();$('directory').classList.add('selecting')};
$('people').onclick=()=>{if(busy)return;stop();switchView(false);$('directory').classList.remove('selecting');render();roster()};
$('nation').onclick=()=>{if(busy)return;stop();switchView(true);render()};
$('search').onsubmit=e=>{e.preventDefault();choose(Number($('pid').value))};
$('prev').onclick=()=>{stop();setTime(t-1)};$('next').onclick=()=>{stop();setTime(t+1)};
$('play').onclick=play;$('speed').onchange=()=>{if(playing){stop();play()}};
$('month').onchange=e=>{stop();setTime(e.target.value)};
$('time').oninput=e=>{stop();setTime(e.target.value)};
$('shuffle').onclick=()=>{stop();roster(true)};$('prior').onclick=()=>{stop();page--;roster()};$('more').onclick=()=>{stop();page++;roster()};
$('filters').onchange=()=>{stop();page=0;roster(false,true)};
$('clear').onclick=()=>{stop();subset='';reset();render();roster()};
document.addEventListener('click',e=>{
 if(busy||!life)return;
 let b=e.target.closest('button');if(!b)return;
 const d=b.dataset;
 if('t' in d){stop();setTime(d.t)}
 if('id' in d)choose(Number(d.id));
 if('mode' in d){stop();if(country)macroMode=Number(d.mode);else mode=Number(d.mode);render()}
 if('region' in d){stop();reset();subset='';$('region').value=d.region;switchView(false);render();roster(false,true)}
});
let sizeId;window.onresize=()=>{clearTimeout(sizeId);sizeId=setTimeout(render,160)};

// A record in the catalogue is always a completed simulation. Pending work
// is followed separately, so a failed run leaves the opened panel intact.
const firstScreen=()=>document.body.classList.contains('first');
const runById=id=>catalog.find(r=>r.s===id);
const runTitle=r=>!r?'Расчёт N7':r.seed==null?(r.label||num(r.n0)+' человек'):num(r.n0)+' чел. · seed '+r.seed;
const savedJob='LifeCycle-N7-pending-v1';
let waiting=null, timer=null, polling=0, failedPoll=null, ready=null;
function remember(job){
 try{if(job)sessionStorage.setItem(savedJob,JSON.stringify(job));else sessionStorage.removeItem(savedJob)}catch{}
}
function recover(){
 try{const item=JSON.parse(sessionStorage.getItem(savedJob));return item&&typeof item.s==='string'?item:null}catch{return null}
}
function firstScreenState(id){
 stop();busy=true;clearTimeout(fetchList);++qserial;++serial;
 document.body.classList.add('first');
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 $('startHere').append($('simulation'));
 $('directory').hidden=$('russia').hidden=true;
 for(const node of ['login','load','problem','welcome'])$(node).hidden=node!==id
}
function showProblem(message){
 firstScreenState('problem');$('reason').textContent=message;
}
function loginNeeded(){
 waiting=null;failedPoll=null;ready=null;
 authRequired=true;++polling;clearInterval(timer);
 firstScreenState('login');$('loginError').textContent='';$('code').focus()
}
async function request(path,data){
 const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),150000);
 const opts={cache:'no-store',signal:ctl.signal};
 if(data!==undefined)Object.assign(opts,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 try{
  const resp=await offlineN7(path,data);
  if(resp.status===401&&path!=='login'){
   loginNeeded();throw Error('Введите код доступа.')
  }
  return resp
 }catch(e){
  if(authRequired&&path!=='login')throw e;
  throw Error('Нет связи с моделью. Проверьте подключение и повторите попытку.')
 }finally{clearTimeout(timeout)}
}
async function json(path,data){
 const resp=await request(path,data);
 let reply;try{reply=await resp.json()}catch{}
 if(!resp.ok||!reply){
  const message=reply?.message||reply?.error;
  const e=Error(typeof message==='string'?message:'Сервис расчётов недоступен. Повторите попытку позже.');
  e.status=resp.status;throw e
 }
 return reply
}
async function loadRuns(){
 const cfg=await json('runs');
 catalog=cfg.runs;canRun=!!cfg.canRun;
 $('launch').hidden=!canRun;
 $('selectRun').hidden=!catalog.length;
 $('orig').replaceChildren(...catalog.map(r=>new Option(runTitle(r),r.s)));
 if(runById(s))$('orig').value=s;
 const lo=cfg.min??100,hi=cfg.max??10000;
 $('n').min=lo;$('n').max=hi;
 $('n').value=Math.min(hi,Math.max(lo,Number($('n').value)));
 $('range').textContent='От '+num(lo)+' до '+num(hi)+' человек. Семьи отбираются целиком.';
 $('seed').min=cfg.seedMin??1;$('seed').max=cfg.seedMax??2147483647;warnSmall();
}
function warnSmall(){ $('smallWarning').hidden=Number($('n').value)>=2000 }
$('n').oninput=warnSmall;
function paintButton(label,spin=false){
 $('launch').querySelector('span').textContent=label;
 $('launch').classList.toggle('spinning',spin)
}
function message(text='',type=''){
 $('runStatus').hidden=!text;
 $('runStatus').className=type;$('runMessage').textContent=text;
 $('elapsed').hidden=type!=='spinning'
}
function submitting(b){
 $('parameters').disabled=$('submitRun').disabled=b;
 $('submitRun').querySelector('span').textContent=b?'Расчёт выполняется…':failedPoll?'Проверить состояние':'Запустить модель';
 if(failedPoll)$('parameters').disabled=true;
}
function enterForm(){
 stop();
 if(ready){const id=ready;ready=null;paintButton('Запустить модель');openRun(id);return}
 if(!waiting&&!failedPoll&&$('runStatus').className!=='error')message();
 $('runner').append($('simulation'));$('runner').showModal()
}
async function openRun(id,initial=false){
 const r=runById(id);
 if(!r)return showProblem('Указанный расчёт недоступен.');
 s=r.s;
 $('runner').close();
 $('startHere').append($('simulation'));
 for(const node of ['login','problem','welcome','load'])$(node).hidden=true;
 document.body.classList.remove('first');
 $('directory').classList.remove('selecting');
 $('orig').value=s;
 if(initial){
  subset=String(inputNumber('limit',1,r.n0,''));
  t=inputNumber('t',1,74,r.seed==null?74:1)
 }else{
  subset='';country=false;mode=0;macroMode=0;requested=null;detailsOpen=false;
  t=r.seed==null?74:1;projection=147710000
 }
 await init()
}
function jobError(error,job=null){
 clearInterval(timer);waiting=null;failedPoll=job;
 if(!job)remember(null);
 submitting(false);paintButton(job?'Проверить расчёт':'Запустить модель');
 if(authRequired)return;
 message(error.message,'error');
 if(!firstScreen()&&!$('runner').open)notify(error.message)
}
async function finishRun(id){
 clearInterval(timer);
 await loadRuns();
 if(!runById(id))throw Error('Расчёт завершён. Обновите список, чтобы открыть результат.');
 waiting=null;failedPoll=null;remember(null);submitting(false);message();
 if(firstScreen()||$('runner').open){
  paintButton('Запустить модель');await openRun(id,id===query.get("s"))
 }else{
  ready=id;paintButton('Открыть расчёт');notify('Расчёт готов. Нажмите «Открыть расчёт» вверху.')
 }
}
function clockStart(started){
 const tick=()=>{$('elapsed').textContent=Math.max(0,Math.floor((Date.now()-started)/1000))+' с'};
 clearInterval(timer);tick();timer=setInterval(tick,1000)
}
async function run(params,resume=false){
 const seq=++polling;
 waiting=params;failedPoll=null;submitting(true);
 paintButton('Идёт расчёт',true);
 clockStart(params.started);message('Подключаемся к модели…','spinning');
 $('n').value=params.n;$('seed').value=params.seed;warnSmall();
 let retryCount=0,reply;
 if(!resume){
  try{reply=await json('run',{n:params.n,seed:params.seed})}
  catch(e){if(seq===polling)jobError(e);return}
  if(seq!==polling)return;
  params.s=reply.s
 }
 if(!params.s)return jobError(Error(reply?.message||'Сервис не выдал номер расчёта.'));
 remember(params);
 while(seq===polling){
  if(!reply){
   try{reply=await json('status?'+new URLSearchParams({s:params.s}));retryCount=0}
   catch(e){
    if(seq!==polling)return;
    if(e.status===404){jobError(Error('Расчёт недоступен. Запустите модель заново.'));return}
    if(++retryCount>=3){jobError(e,params);return}
    message('Восстанавливаем соединение…','spinning');
    await new Promise(resolve=>setTimeout(resolve,2000));continue
   }
  }
  if(seq!==polling)return;
  if(reply.status==='done'){
   try{await finishRun(params.s)}catch(e){if(seq===polling)jobError(e,params)}
   return
  }
  if(!['queued','running'].includes(reply.status)){
   const reason=reply.message||'Расчёт не завершён.';
   jobError(Error(reason+(/смените|другое зерно|другой номер/i.test(reason)?'':' Нажмите «Сменить» и попробуйте другой номер выборки.')));return
  }
  message(reply.message||(reply.status==='queued'?'Расчёт в очереди':'Моделируем жизнь семей…'),'spinning');
  reply=null;
  await new Promise(resolve=>setTimeout(resolve,900))
 }
}
async function start(){
 authRequired=false;
 firstScreenState('load');
 try{
  await loadRuns();
  const prev=null;
  const chosen=runById(query.get('s'));
  if(!catalog.length){
   const replay=/^web_([0-9]{3,4})_([0-9]{1,10})$/.exec(query.get('s')||'');
   if(replay&&+replay[1]>=100&&+replay[1]<=3000&&+replay[2]>=1&&+replay[2]<2147483648){
     $('n').value=+replay[1];$('seed').value=+replay[2];
   }
   if(!canRun)throw Error('Нет сохранённых расчётов. Запуск модели сейчас отключён.');
   firstScreenState('welcome')
  }else{
   if(query.has('s')&&!chosen){
    notify('Этот расчёт недоступен. Открыт первый сохранённый результат.');requested=null
   }
   await openRun((chosen||catalog[0]).s,!!chosen)
  }
  if(authRequired)return;
  if(prev&&canRun&&!runById(prev.s))run(prev,true);
  else{remember(null);submitting(false);paintButton('Запустить модель');message()}
 }catch(e){if(!authRequired)showProblem(e.message)}
}
$('faces').innerHTML=[{id:16,age:30,sex:0},{id:7,age:26,sex:1},{id:5,age:6,sex:0},{id:11,age:67,sex:1}].map(z=>face(z,53)).join('');
$('launch').onclick=enterForm;
$('roll').onclick=()=>{
 if($('runStatus').classList.contains('error'))message();
 const low=Number($('seed').min),high=Math.min(Number($('seed').max),999999);
 $('seed').value=low+Math.floor(Math.random()*(high-low+1))
};
$('retry').onclick=()=>location.reload();
$('simulation').onsubmit=e=>{
 e.preventDefault();if(waiting)return;
 if(failedPoll)run(failedPoll,true);
 else run({n:Number($('n').value),seed:Number($('seed').value),started:Date.now()})
};
$('login').onsubmit=async e=>{
 e.preventDefault();$('signIn').disabled=true;$('signIn').textContent='Открываем модель…';$('loginError').textContent='';
 try{
  const resp=await request('login',{code:$('code').value});
  $('code').value='';
  if(resp.status===401)throw Error('Неверный код доступа. Попробуйте ещё раз.');
  if(!resp.ok)throw Error((await resp.json()).message||'Не удалось загрузить модель.');
  await start()
 }catch(err){$('loginError').textContent=err.message;$('code').focus()}
 finally{$('signIn').disabled=false;$('signIn').textContent='Продолжить'}
};
start();
