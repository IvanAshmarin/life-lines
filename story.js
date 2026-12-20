'use strict';
const Story=(()=>{
 const familyAt=(p,t)=>p.family.findLast(f=>f.t<=t).members;
 const childOf=(q,id)=>id!=null&&(q.mom===id||q.dad===id);
 const ageText=q=>q.age?years(q.age):'до года';
 const principal=group=>group.find(q=>q.id===1);
 function role(q,group){
   const you=principal(group);
   if(q.id===1)return 'Вы';
   if(q.id===you.sp)return q.sex?'Партнёрша':'Партнёр';
   if(childOf(q,1))return q.sex?'Дочь':'Сын';
   if(childOf(q,you.sp))return q.sex?'Дочь партнёра':'Сын партнёра';
   if(q.level===2)return q.sex?'Внучка':'Внук';
   if(q.level===3)return q.sex?'Правнучка':'Правнук';
   return 'Член семьи';
 }
 function status(q,full=false){
   const tags=[];
   if(q.leave)tags.push('Перерыв в работе');
   else if(q.job)tags.push(q.id===1?'Работаете':'Работает');
   if(q.study)tags.push(q.id===1?'Учитесь':'Учится');
   if(q.pen)tags.push('На пенсии');
   if(q.away)tags.push('Живёт отдельно');
   if(tags.length)return full?tags.join(' · '):q.away?'Отдельно':tags[0];
   return q.age<1?'Младенец':q.age<7?(q.sex?'Дошкольница':'Дошкольник'):q.age<18?'Не учится':q.id===1?'Не работаете':'Не работает';
 }
 const kinAt=(p,t)=>{
   const f=p.family.findLast(f=>f.t<=t);
   return f.apart.length?[...f.members,...f.apart]:f.members;
 };
 const familyTypes=new Set(['birth','kinBirth','union','rejoin','firstBirthday','adult','depart','school','split','widow','death','kinStudy','kinJob']);
 const topics={
   career:['Карьера','BriefcaseBusiness','#8bc2ff','promotion job loss workplace profession industry leaveStart leaveReturn pension longSearch searchStart'],
   study:['Образование','GraduationCap','#baa5ff','training course award degree admission studyResume programChange graduateNext unconfirmedExit study studyEnd school'],
   health:['Здоровье','HeartPulse','#79dcc4','healthBetter healthWorse hospitalQuarter leaveSick disabilityStart disabilityEnd medicalVisit'],
   home:['Жильё и переезды','MapPin','#92cbdc','relocation move buy replace ownership leaveHome mortgage mortgageEnd rent room secondaryHome'],
   finance:['Финансы','Wallet','#f3d581','credit creditEnd legacy durable prepaid short securitiesBuy saving budget'],
   family:['Семья','UsersRound','#ffbc82','birth kinBirth union split widow death depart rejoin firstBirthday adult kinStudy kinJob'],
   life:['Ваш путь','Route','#b6c8ef','roundAge intro end ended']
 };
 const subjectTypes=new Set(['career','study','health']);
 const topicsByCode=Object.fromEntries(Object.entries(topics).flatMap(([k,item])=>item[3].split(' ').map(code=>[code,k])));
 function theme(kind,person=1){
   const key=topicsByCode[kind]||'life';
   return person!==1&&subjectTypes.has(key)?'family':key;
 }
 const topicOf=c=>theme(c.kind,c.events?.[0]?.person);
 const trackAt=(p,t)=>p.track.findLast(v=>v.t<=t);
 const rating=['Хорошая','Удовлетворительная','Плохая'];
 const occupations=['Руководитель','Специалист','Техник','Работник сферы услуг','Квалифицированный рабочий','Рабочий без квалификации'];
 const sectors=['Производство','Транспорт','Торговля','Социальная сфера','Госсектор','Деловые услуги'];
 const programs=['','Общее (школа)','Среднее профессиональное','Бакалавриат','Специалитет','Магистратура','Аспирантура / ординатура','Другая программа'];
 const programName=n=>programs[n]||'Учёба';
 const jobTitle=(p,t)=>{
   const a=trackAt(p,t),s=p.states[t];
   return s.job?(occupations[Math.floor(a.pair/6)]||'Работаете'):a.seeking?'Ищете работу':s.pen?'На пенсии':s.study?'Учитесь':'Не работаете';
 };
 const typeOfArt=n=>n>=18?'life':n>=9?'moments':'scenes';
 // Score distinct themes, not the frequency of a single event.
 function highlights(paths){
   let lead=0,top=-1;
   const byTopic={};
   for(const [key,def] of Object.entries(topics)){
     if(key==='family'||key==='life')continue;
     byTopic[key]={codes:def[3].split(' ').filter(k=>!['move','ownership','saving','budget','studyEnd','graduateNext'].includes(k)),items:[]};
   }
   for(const [i,p] of paths.entries()){
     const found={};
     for(const e of p.events){
       if(!e.month||e.month>p.last)continue;
       const k=theme(e.type,e.person);
       if(!byTopic[k]?.codes.includes(e.type))continue;
       // One diploma can also change the degree flag in the very same step.
       if(e.type==='degree'&&p.events.some(a=>a.type==='award'&&a.person===e.person&&a.month===e.month))continue;
       const hits=found[k]??=new Map();
       if(!hits.has(e.type))hits.set(e.type,e.month);
     }
     let score=0;
     for(const [k,hits] of Object.entries(found)){
       const order=byTopic[k].codes.filter(code=>hits.has(code));
       byTopic[k].items.push({i,hits,order});
       const routine=k==='health'&&hits.size===1&&hits.has('medicalVisit');
       score+=subjectTypes.has(k)?(routine?2:12):4;
       score+=Math.min(3,hits.size-1);
       if(hits.has('promotion'))score+=7;
       if(hits.has('award')||hits.has('degree'))score+=3;
       if(hits.has('training')||hits.has('admission'))score+=2;
       if(hits.has('healthBetter')||hits.has('healthWorse'))score+=1;
     }
     if(score>top){top=score;lead=i}
   }
   for(const g of Object.values(byTopic))g.items.sort((a,b)=>g.codes.indexOf(a.order[0])-g.codes.indexOf(b.order[0])||b.order.length-a.order.length||a.i-b.i);
   return {byTopic,lead};
 }
 // Browse actual arrivals. A return to the initial size can still be a new birth.
 function catalog(paths){
   const rows=paths.map((p,i)=>{
     let before=[],peak=0,steps=[];
     for(const f of p.family){
       const g=[...f.members,...f.apart];
       peak=Math.max(peak,g.length);
       if(f.t)for(const q of g){
         if(before.some(old=>old.id===q.id))continue;
         const kind=q.level>=2?'grand':q.level===1?'child':q.sp===1?'partner':null;
         if(kind)steps.push({t:f.t,kind,id:q.id,label:role(q,g)});
       }
       before=g;
     }
     const births=steps.filter(s=>s.kind!=='partner').length;
     const grand=steps.filter(s=>s.kind==='grand').length;
     const score=(peak>p.states[0].n?1000:0)+grand*12+births*8+steps.length*2+Math.min(p.moves.length,1)*3+
       Math.min(1,p.last/36)-(steps[0]?.t||0)/Math.max(1,p.last);
     return {i,steps,peak,start:p.states[0].n,births,grand,score};
   }).filter(r=>r.steps.length).sort((a,b)=>b.score-a.score||a.i-b.i);
   return {rows,...highlights(paths)};
 }
 const weights={
   move:13,relocation:13,birth:12,kinBirth:12,death:11,widow:11,union:11,split:11,depart:10,rejoin:10,
   buy:10,replace:9,school:10,pension:10,degree:12,award:12,admission:11,mortgage:8,mortgageEnd:8,
   promotion:13,loss:10,job:10,profession:7,workplace:7,study:7,studyResume:7,firstBirthday:4,adult:6,
   kinStudy:8,kinJob:8,leaveHome:6,ownership:6,leaveStart:6,leaveReturn:6,legacy:6,industry:5,rent:5,
   room:5,training:11,credit:6,creditEnd:5,secondaryHome:5,course:10,short:5,programChange:6,
   durable:4,securitiesBuy:5,prepaid:4,leaveSick:7,hospitalQuarter:9,disabilityStart:7,disabilityEnd:7,
   healthBetter:10,healthWorse:10,medicalVisit:3,searchStart:6,graduateNext:9,studyEnd:5,unconfirmedExit:7,
   longSearch:7,roundAge:5,saving:6
 };
 function chapters(p,focus={}){
   const requested=e=>e.type===focus.kind&&e.t===focus.t&&
     (!subjectTypes.has(topicsByCode[e.type])||e.person===1);
   const byTime=new Map();
   function add(e){
     if(e.t<=0||e.t>p.last||!weights[e.type])return;
     if(!byTime.has(e.t))byTime.set(e.t,[]);
     byTime.get(e.t).push(e);
   }
   const allEvents=describe(p,true);
   const oneOff=new Set(['durable','securitiesBuy','prepaid','medicalVisit','hospitalQuarter','short']);
   const best=new Map();
   for(const e of allEvents){
     if(!oneOff.has(e.type)){add(e);continue}
     if(e.type===focus.kind){if(requested(e))add(e);continue}
     if(!best.has(e.type)||best.get(e.type).amount<e.amount)best.set(e.type,e);
   }
   for(const e of best.values())add(e);
   const target=[100000,500000,1e6,2e6,5e6,1e7,2e7,5e7,1e8].find(x=>p.metrics.cash[0]<x);
   let saved=false;
   for(let t=1;t<=p.last;t++){
     const age=p.states[t].age;
     if(age%10===0&&t<p.last-2&&age!==p.states[t-1].age)add({t,type:'roundAge',person:1,ico:'Calendar'});
     if(!saved&&p.metrics.cash[t]>=target){
       add({t,type:'saving',amount:target,ico:'PiggyBank'});saved=true;
     }
   }
   const moments=[];
   for(const [t,events] of byTime){
     events.sort((a,b)=>+requested(b)-+requested(a)||weights[b.type]-weights[a.type]);
     const grouped=new Map();
     for(const e of events){
       let category=theme(e.type,e.person);
       if(['move','relocation'].includes(e.type)||familyTypes.has(e.type))category=e.type;
       const k=category+'-'+e.person;
       if(!grouped.has(k))grouped.set(k,[]);
       grouped.get(k).push(e);
     }
     for(const part of grouped.values())moments.push({t,events:part,kind:part[0].type});
   }
   const limit=Math.min(24,7+Math.ceil(p.last/18));
   const keep=[],count={},repeated={};
   const familyLimit=focus.family?Infinity:Math.max(1,Math.floor(limit/5));
   const addScene=c=>{
     if(!c||keep.includes(c))return;
     keep.push(c);
     const k=topicOf(c);count[k]=(count[k]||0)+1;
     repeated[c.kind]=(repeated[c.kind]||0)+1;
   };
   const value=c=>{
     const gap=Math.min(...keep.map(other=>Math.abs(other.t-c.t)));
     return weights[c.kind]+Math.min(3,gap/8)-3*(repeated[c.kind]||0)-1.4*(count[topicOf(c)]||0);
   };
   const pick=pool=>pool.reduce((a,b)=>!a||value(b)>value(a)?b:a,null);
   const firstJob=p.events.find(e=>e.type==='firstJob'&&e.person===1);
   for(const c of moments){
     if(c.events.some(requested)||['move','relocation','buy'].includes(c.kind)||
        (c.kind==='job'&&c.t===firstJob?.month&&topicOf(c)==='career')||
        (focus.family&&topicOf(c)==='family'&&familyTypes.has(c.kind)))addScene(c);
   }
   // A relative's diploma or job never substitutes for the participant's own.
   for(const k of ['career','study','health','home','finance','family']){
     if(count[k])continue;
     addScene(pick(moments.filter(c=>topicOf(c)===k)));
   }
   while(keep.length<limit){
     const n=pick(moments.filter(c=>!keep.includes(c)&&
       (topicOf(c)!=='family'||(count.family||0)<familyLimit)&&
       !(c.kind==='medicalVisit'&&count.health)));
     if(!n||value(n)<1)break;
     addScene(n);
   }
   // If a job loss is followed on screen by a promotion, show the return to work too.
   const workScenes=keep.filter(c=>topicOf(c)==='career').sort((a,b)=>a.t-b.t);
   for(const [i,c] of workScenes.entries()){
     const last=workScenes[i-1];
     if(c.kind!=='promotion'||last?.kind!=='loss')continue;
     addScene(moments.find(m=>m.kind==='job'&&topicOf(m)==='career'&&m.t>last.t&&m.t<c.t));
   }
   // Keep the start of the actual program in the story, if it was observed.
   for(const c of keep.slice()){
     if(c.kind!=='award'||topicOf(c)!=='study')continue;
     const start=p.events.findLast(e=>e.person===1&&e.month<c.t&&['admission','programChange','studyResume'].includes(e.type));
     if(start)addScene(moments.find(m=>m.t===start.month&&topicOf(m)==='study'));
   }
   const ended=p.events.find(e=>e.person===1&&e.type==='death');
   const all=[{t:0,kind:'intro'},...keep.sort((a,b)=>a.t-b.t||weights[b.kind]-weights[a.kind]),{t:p.last,kind:ended?'ended':'end',at:ended?.month}];
   for(let j=0;j<3;j++){
     let i=1;
     const span=k=>all[k].t-all[k-1].t;
     for(let k=2;k<all.length;k++)if(span(k)>span(i))i=k;
     if(span(i)<48&&(all.length>2||span(i)<6))break;
     all.splice(i,0,{t:all[i-1].t+Math.floor(span(i)/2),kind:'budget'});
   }
   return all;
 }
 const listOf=items=>new Intl.ListFormat('ru').format(items);
 const lengthText=n=>{
   const y=Math.floor(n/12),m=n%12;
   return [y?years(y):'',m?m+(m===1?' месяц':m<5?' месяца':' месяцев'):''].filter(Boolean).join(' ');
 };
 const familySize=n=>['','вы живёте одни','вас двое','вас трое','вас четверо','вас пятеро','вас шестеро','вас семеро'][n]||'в семье '+n+' чел.';
 function narrate(p,c,prior=0){
   const {t,kind,events=[]}=c;
   const b=p.states[t],m=p.metrics,g=familyAt(p,t),prev=familyAt(p,Math.max(0,t-1));
   const main=principal(g),was=principal(prev);
   const personal=trackAt(p,t),priorTrack=trackAt(p,Math.max(0,t-1));
   const person=events[0]?.person,amount=events[0]?.amount;
   const who=kinAt(p,t).find(q=>q.id===person),me=person===1;
   const subject=who?role(who,g):'Член семьи';
   const scene=(image,title,body)=>{
     return {image,title,body:body.replaceAll(' ₽','\u00a0₽')};
   };
   const money=k=>rub(m[k][t]);
   const cashChange=from=>{
     const delta=Math.round(m.cash[t])-Math.round(m.cash[from]);
     return delta?'Накопления '+(delta>0?'выросли':'сократились')+' на '+rub(Math.abs(delta))+'.':'Сумма накоплений осталась прежней.';
   };
   const household=b.n===1?'Ваш доход':'Общий доход семьи';
   const earnings=household+' в этом месяце — '+money('income')+'.';
   const jobPay=me?'Ваш доход за месяц — '+money('pay')+'.':earnings;
   const now=g.filter(q=>q.id!==1).map(q=>role(q,g).toLowerCase());
   const started=p.states[0],initial=familyAt(p,0);
   const otherIncome=m.income[t]-m.pay[t];
   const everyone=g.length===1?'Вы живёте '+(main.sex?'одна.':'один.'):g.length<=4&&new Set(now).size===now.length?'С вами '+(now.length===1?'живёт ':'живут ')+listOf(now)+'.':'В семье '+g.length+' чел.';
   const purchase=events.find(e=>['buy','replace'].includes(e.type));
   const rent=events.find(e=>['rent','room'].includes(e.type));
   const lease=rent?.amount?'За аренду вы платите '+rub(rent.amount)+' в месяц.':'';
   switch(kind){
     case 'intro':{
       const work=b.job?'Вы работаете'+(b.study?' и учитесь':'')+'. Ваш доход — '+money('pay')+' в месяц.':b.study?'Вы учитесь.'+(personal.program?' Ваша программа — '+programName(personal.program).toLowerCase()+'.':''):personal.seeking?'Вы ищете работу.':b.pen?'Вы получаете пенсию.':'Сейчас вы не работаете.';
       const home=b.owner?'У вас своё жильё'+(b.loan?' в ипотеке':'')+'.':b.ten==='rent'?'За аренду вы платите '+rub(res.cfg.person.rent)+' в месяц.':'';
       return scene(0,'Вам '+years(b.age)+'.',[work,home].filter(Boolean).join(' '));
     }
     case 'birth':case 'kinBirth':{
       const extended=kinAt(p,t),previous=kinAt(p,t-1);
       const baby=extended.find(q=>q.age===0&&(kind==='kinBirth'?q.id===person:q.mom===person)&&!previous.some(v=>v.id===q.id));
       const older=extended.filter(q=>q.id!==baby?.id&&q.level===1).sort((a,b)=>b.age-a.age);
       if(baby?.level>=2){
         const name=role(baby,extended).toLowerCase();
         const then=initial.find(q=>q.id===baby.mom);
         const mother=extended.find(q=>q.id===baby.mom);
         const thenText=then&&mother&&mother.level===1?'Когда всё начиналось, вашей дочери '+(then.age?'было '+ageText(then):'не было и года')+'. Сейчас ей '+ageText(mother)+'. ':'';
         const title=(baby.sex?'У вас родилась ':'У вас родился ')+name+'.';
         return scene(11,title,thenText+(baby.away?'Ребёнок живёт отдельно от вас.':baby.level===2&&mother&&!mother.away?'Теперь в доме три поколения.':'В дереве появилась ещё одна ветвь.'));
       }
       const own=baby?.level===1;
       const title=own?(baby.sex?'У вас родилась дочь.':'У вас родился сын.'):'В семье родился ребёнок.';
       const line=own&&older[0]?.age?(older[0].sex?'Старшей дочери':'Старшему сыну')+' уже '+ageText(older[0])+'.':'';
       const count=baby?.away?'Ребёнок живёт отдельно от вас.':'Теперь '+familySize(g.length)+'.';
       return scene(4,title,[line,count,main.leave?'У вас перерыв в работе.':''].filter(Boolean).join(' '));
     }
     case 'firstBirthday':{
       const to=({Дочь:'Дочери',Сын:'Сыну',Внучка:'Внучке',Внук:'Внуку'})[subject]||'Ребёнку';
       const then=kinAt(p,0).some(q=>q.id===person);
       const body=then?'В начале истории ребёнку ещё не было года.':(who?.sex?'С её рождения':'С его рождения')+' прошёл год.';
       return scene(14,to+' исполнился год.',body+' Вам сейчас '+years(b.age)+'.');
     }
     case 'adult':return scene(14,subject+' встречает совершеннолетие.',(who?.sex?'Ей':'Ему')+' исполнилось 18 лет. '+(who?.away?'Вы живёте отдельно.':'Вы по-прежнему живёте вместе.'));
     case 'depart':return scene(10,subject+' живёт отдельно.', 'В семейном дереве связь остаётся. С этого месяца у вас разные бюджеты.');
     case 'rejoin':return scene(9,subject+' снова с вами.',everyone+' '+earnings);
     case 'kinStudy':return scene(2,subject+' начинает учиться.',(who?.sex?'Ей ':'Ему ')+ageText(who)+'. Вы живёте отдельно.');
     case 'kinJob':return scene(15,subject+' выходит на работу.', 'Вы ведёте раздельные бюджеты. Ваш доход в этом месяце — '+money('pay')+'.');
     case 'roundAge':return scene(14,'Вам исполняется '+years(b.age)+'.',everyone+' '+(b.owner?'У вас своё жильё.':earnings));
     case 'durable':return scene(13,'Большая покупка.', 'В этом месяце вы тратите '+rub(amount)+' на товары длительного пользования. '+cashChange(t-1));
     case 'securitiesBuy':return scene(16,'Новые вложения.','Вы покупаете ценные бумаги на '+rub(amount)+'. К концу месяца портфель семьи стоит '+money('securities')+'.');
     case 'prepaid':return scene(16,'Досрочный платёж.', 'Вы вносите '+rub(amount)+' сверх графика. Общий долг семьи в конце месяца — '+money('debt')+'.');
     case 'saving':return scene(16,'Новая отметка.','Впервые с начала истории у вас в накоплениях '+rub(amount)+' или больше. На старте было '+rub(m.cash[0])+'.');
     case 'short':return scene(5,'Денег не хватает.', 'Покрыть все расходы не удаётся. '+earnings);
     case 'programChange':return scene(20,subject+(me?' меняете':' меняет')+' программу учёбы.',
       me?programName(priorTrack.program)+' → '+programName(personal.program)+'. '+(b.job?'Вы совмещаете учёбу с работой.':''):earnings);
     case 'longSearch':return scene(15,'Год в поисках работы.',jobPay+' '+cashChange(Math.max(0,t-12)));
     case 'healthBetter':case 'healthWorse':{
       const better=kind==='healthBetter';
       const grades=['хорошее','удовлетворительное','плохое'];
       const from=grades[priorTrack.rating],to=grades[personal.rating];
       const trend=from&&to?'Год назад вы оценивали своё здоровье как '+from+'. Сейчас — как '+to+'.':'Изменилась ежегодная самооценка здоровья.';
       const visit=p.events.findLast(e=>e.type==='medicalVisit'&&e.month>t-12&&e.month<=t);
       const detail=!visit?'':visit.month===t?' В этом месяце вы были у врача.':' Последний визит к врачу был '+lengthText(t-visit.month)+' назад.';
       return scene(better?23:22,better?'Вы чувствуете себя лучше.':'Самочувствие ухудшилось.',trend+detail);
     }
     case 'medicalVisit':{
       const last=p.events.findLast(e=>e.type==='medicalVisit'&&e.month<t);
       const line=last?'С предыдущего обращения прошло '+date(t-last.month,true)+'.':'Это первое обращение за медицинской помощью с начала истории.';
       return scene(21,'Визит к врачу.',line+' Причина обращения в модели не указана.');
     }
     case 'searchStart':return scene(26,'Вы ищете работу.', 'Начинается поиск нового места. '+jobPay);
     case 'unconfirmedExit':case 'studyEnd':return scene(20,subject+(me?' завершаете учёбу.':' завершает учёбу.'), kind==='unconfirmedExit'?'В этом месяце учёба прервалась. Данных о получении диплома нет.':jobPay);
     case 'graduateNext':return scene(12,subject+(me?' продолжаете учиться.':' продолжает учиться.'),me&&personal.program?'После выпуска вы переходите на новую программу. '+programName(personal.program)+'.':jobPay);
     case 'leaveSick':return scene(17,'Вы на больничном.',jobPay+' '+cashChange(t-1));
     case 'hospitalQuarter':return scene(17,'Госпитализация.','В этом квартале вы попадаете в больницу. Модель учитывает сам факт госпитализации без точной даты и длительности лечения.');
     case 'disabilityStart':case 'disabilityEnd':return scene(21,events[0].label+'.','В модели изменился статус инвалидности. '+jobPay);
     case 'union':{
       const couple=!was.sp&&main.sp;
       const text=couple&&prev.length===1?'Ещё месяц назад вы жили '+(main.sex?'одна':'один')+'. Теперь '+familySize(g.length)+'.':everyone;
       return scene(3,couple?'Вы начинаете жить вместе.':'Новая пара в семье.',text+' '+(couple&&g.length===2&&otherIncome>0&&m.pay[t]>0?'Вместе вы получаете '+money('income')+' в месяц.':earnings));
     }
     case 'split':{
       const together=was.sp&&!main.sp;
       const first=together?p.family.findLast(f=>f.t<t&&principal(f.members).sp!==was.sp):null;
       const start=first?p.family.find(f=>f.t>first.t&&principal(f.members).sp===was.sp)?.t:0;
       const time=together&&t>start?'В этой истории вы прожили вместе '+(start?'':'как минимум ')+lengthText(t-start)+'. ':'';
       return scene(7,together?'Вы расстались.':'Расставание в семье.',time+(g.length===1?'Теперь вы ведёте бюджет самостоятельно.':everyone)+' '+lease);
     }
     case 'widow':
     case 'death':return scene(7,'Утрата в семье.',(was.sp&&!main.sp?'В этой истории уходит из жизни ваш партнёр.':'В этой истории уходит из жизни один из близких.')+' '+everyone);
     case 'school':{
       const then=initial.find(q=>q.id===person);
       const first=who&&then&&then.age<who.age?(who.sex?'В начале истории ей было ':'В начале истории ему было ')+(then.age?ageText(then):'меньше года')+'. Теперь '+(who.sex?'ей ':'ему ')+ageText(who)+'. ':'';
       const pupil=who&&childOf(who,1)&&g.some(q=>childOf(q,1)&&q.age<who.age)?(who.sex?'Старшая дочь':'Старший сын'):subject;
       return scene(2,pupil+(me?' идёте':' идёт')+' в школу.',first+'Впереди первый учебный год.');
     }
     case 'admission':case 'study':case 'studyResume':case 'degree':case 'award':{
       const diploma=['degree','award'].includes(kind);
       const name=diploma?personal.awarded:personal.program;
       const next=me&&personal.program&&diploma?' Дальше — '+programName(personal.program).toLowerCase()+'.':'';
       const title=diploma?(me?' получаете диплом.':' получает диплом.'):kind==='studyResume'?(me?' возвращаетесь к учёбе.':' возвращается к учёбе.'):(me?' начинаете учиться.':' начинает учиться.');
       const degreeName=me&&diploma&&({3:'бакалавра',4:'специалиста',5:'магистра'})[name];
       const headline=degreeName?'Вы получаете диплом '+degreeName+'.':subject+title;
       const program=me&&name&&!degreeName?programName(name)+'. ':'';
       const info=program+(me&&b.job?(diploma?'К моменту выпуска у вас есть работа.':'Вы совмещаете учёбу с работой.'):jobPay);
       return scene(diploma?12:20,headline,info+next);
     }
     case 'pension':return scene(7,'Первая пенсия.',subject+(me?' начинаете':' начинает')+' получать пенсию'+(who?.job?(me?' и продолжаете работать':' и продолжает работать'):'')+'. '+jobPay);
     case 'move':case 'relocation':{
       const move=p.moves.find(m=>m.t===t);
       if(!move)return scene(6,'Переезд.',regions[b.region]+'. '+(lease||earnings));
       return scene(6,'Новый регион.',regions[move.from]+' → '+regions[move.to]+'. '+(move.cost?'Переезд обошёлся в '+rub(move.cost)+'. ':'')+(lease||''));
     }
     case 'buy':case 'replace':{
       const rented=p.states[t-1].ten==='rent';
       const line=rented?'Ещё месяц назад вы снимали жильё. Теперь покупаете своё за ':'Вы покупаете жильё за ';
       return scene(1,kind==='buy'?'Ключи от своего жилья.':'Новый дом.',line+rub(purchase.amount)+'. '+(b.loan?'Остаток по ипотеке — '+money('mort')+'.':cashChange(t-1)));
     }
     case 'mortgage':return scene(1,'Теперь с ипотекой.','На конец месяца по ипотеке осталось выплатить '+money('mort')+'. '+earnings);
     case 'mortgageEnd':return scene(1,b.owner?'Ипотека закрыта.':'Смена жилья.','У семьи больше нет ипотечного долга. '+earnings);
     case 'rent':case 'room':return scene(1,kind==='room'?'Вы снимаете комнату.':'Съёмное жильё.',lease+' '+earnings);
     case 'ownership':case 'leaveHome':return scene(1,b.owner?'Теперь своё жильё.':'Смена жилья.',(lease||everyone)+' '+earnings);
     case 'kids':return scene(7,'Время перемен.',(g.length<prev.length?everyone:'В семье изменилось число несовершеннолетних детей.')+' '+earnings);
     case 'loss':return scene(26,me?events[0].label+'.':subject+' больше не работает.',jobPay+' '+cashChange(t-1));
     case 'job':{
       const gap=t-1-p.states.findLastIndex((s,i)=>i<t&&s.job);
       const back=me&&gap>0&&gap<t;
       const detail=back?'Перерыв длился '+lengthText(gap)+'. ':me&&b.study?'Теперь вы совмещаете работу с учёбой. ':'';
       return scene(15,back?'Вы снова работаете.':me?events[0].label+'.':subject+' выходит на работу.',detail+jobPay);
     }
     case 'promotion':case 'profession':case 'industry':case 'workplace':case 'leaveStart':case 'leaveReturn':{
       const title=({promotion:'Вас повысили',profession:'Вы меняете профессию',workplace:'Вы меняете работу',industry:'Вы меняете отрасль',leaveStart:'Перерыв в работе',leaveReturn:'Вы возвращаетесь к работе'})[kind]+'.';
       const image=({promotion:18,profession:25,workplace:24,industry:25,leaveStart:26,leaveReturn:24})[kind];
       const from=sectors[priorTrack.pair%6],to=sectors[personal.pair%6];
       const changedRole=Math.floor(priorTrack.pair/6)!==Math.floor(personal.pair/6);
       let note=from&&to&&from!==to?from+' → '+to+'. ':'';
       if(changedRole&&priorTrack.pair>=0&&personal.pair>=0)note=jobTitle(p,t-1)+' → '+jobTitle(p,t)+'. ';
       if(!note&&kind==='promotion'){
         const prev=p.events.findLast(e=>e.type==='promotion'&&e.month<t);
         note=prev?'С прошлого повышения прошло '+lengthText(t-prev.month)+'. ':'Это первое повышение с начала истории. ';
       }
       if(!note&&kind==='workplace')note='В этом месяце вы переходите к другому работодателю. ';
       const pay='Ваш доход за месяц — '+money('pay')+', месяцем раньше — '+rub(m.pay[t-1])+'.';
       return scene(image,title,note+pay);
     }
     case 'training':case 'course':{
       if(!me)return scene(19,subject+' проходит обучение.',earnings);
       const promotion=p.events.findLast(e=>e.type==='promotion'&&e.person===1&&e.month<t&&t-e.month<=12);
       const detail=personal.kind===1?'Курс связан с вашей работой. ':personal.kind===2?'Вы осваиваете навыки за пределами своей профессии. ':promotion?'Вас повысили '+lengthText(t-promotion.month)+' назад. ':'';
       const fund=personal.funded==='employer'?'Обучение оплачивает работодатель.':personal.funded==='self'?'Вы оплачиваете обучение сами.':b.job?'Вы совмещаете учёбу с работой.':'В этом месяце вы не работаете.';
       return scene(19,personal.kind===1?'Вы повышаете квалификацию.':'Вы проходите новый курс.',detail+fund);
     }
     case 'credit':return scene(5,'Покупка в кредит.','Семья берёт потребительский кредит на '+rub(amount)+'. Сумма всех долгов теперь составляет '+money('debt')+'.');
     case 'creditEnd':return scene(0,events[0].label+'.',earnings+' '+cashChange(t-1));
     case 'legacy':return scene(7,'Наследство.','Семья получает в наследство '+rub(amount)+'. '+cashChange(t-1));
     case 'secondaryHome':return scene(1,'Ещё одно жильё.','Общая стоимость недвижимости семьи теперь составляет '+money('home')+'.');
     case 'budget':{
       const excess=Math.round(m.income[t]-m.expense[t]);
       const change='За '+lengthText(t-prior)+' '+cashChange(prior).toLowerCase();
       const line=excess?'В этом месяце '+(excess>0?'доходы превысили расходы':'расходы превысили доходы')+' на '+rub(Math.abs(excess))+'.':earnings;
       return scene(16,prior?'Проходит время.':'Первые перемены.',change+' '+line);
     }
     case 'ended':return scene(8,'Здесь эта история обрывается.','В этом сценарии модель учла риск смерти. На экране — последний месяц жизни. Это один из возможных исходов.');
     case 'end':{
       const summary=[];
       if(personal.promotions)summary.push('За это время вас повысили '+personal.promotions+' '+(personal.promotions%10>=2&&personal.promotions%10<=4&&Math.floor(personal.promotions/10)%10!==1?'раза':'раз')+'.');
       if(!started.degree&&b.degree)summary.push('Вы получили высшее образование.');
       else if(personal.courses)summary.push('Пройдено курсов — '+personal.courses+'.');
       const initialHealth=trackAt(p,0).rating;
       if(initialHealth!=null&&personal.rating!=null&&initialHealth!==personal.rating)summary.push('Своё здоровье вы оцениваете '+(personal.rating<initialHealth?'лучше':'хуже')+', чем на старте.');
       if(p.moves.length)summary.push(started.region!==b.region?'В начале пути — '+regions[started.region]+', теперь — '+regions[b.region]+'.':'Вы вернулись в исходный регион.');
       if(!started.owner&&b.owner)summary.push('У вас появилось своё жильё.');
       if(!started.pen&&b.pen)summary.push('Вы начали получать пенсию.');
       if(!summary.length&&started.job!==b.job)summary.push(b.job?'Теперь вы работаете.':'Сейчас вы не работаете.');
       summary.push('За '+lengthText(t)+' '+cashChange(0).toLowerCase());
       return scene(8,'Вам '+years(b.age)+'.',summary.slice(0,3).join(' '));
     }
   }
 }


 // Embedded regional outlines. Use the same projection at country and route scale.
 const atlas=MODEL.atlas.regions;
 const geography=Object.values(atlas).map(a=>`<path d="${a.d}"/>`).join('');
 function regionalMap(p,t,focus=false){
   const current=p.states[t].region,route=p.moves.filter(m=>m.t<=t);
   const last=route.at(-1),dest=atlas[current];
   let w=1040,h=MODEL.atlas.height+30,x=-20,y=-15;
   if(focus&&last){
     const a=atlas[last.from],b=atlas[last.to];
     w=Math.max(42,Math.abs(a.x-b.x)*1.45,Math.abs(a.y-b.y)*3.2);
     h=w*.52;x=(a.x+b.x-w)/2;y=(a.y+b.y-h)/2;
   }
   const k=w/1040;
   const places=new Set(route.flatMap(m=>[m.from,m.to]));
   places.delete(current);
   const lines=route.map(m=>{
     const a=atlas[m.from],b=atlas[m.to],midX=(a.x+b.x)/2,midY=(a.y+b.y)/2;
     const lift=Math.min(h*.32,Math.hypot(a.x-b.x,a.y-b.y)*.38);
     const vertical=Math.abs(b.y-a.y)>Math.abs(b.x-a.x);
     const d=`M${a.x} ${a.y} Q${midX+(vertical?lift:0)} ${midY-(vertical?0:lift)} ${b.x} ${b.y}`;
     return `<path class="${m.t===t?'fly':''}" pathLength="1" d="${d}"/>`;
   }).join('');
   function stamp(id,origin){
     const a=atlas[id],left=a.x<x+w/2;
     const name=regions[id].replace(' без автономного округа','').replace(' без автономных округов','').replace(' область',' обл.').replace('Республика ','Респ. ').replace('автономный округ','АО');
     const label=name.length>17?(origin?'Старт':'Финиш'):name;
     const near=Math.abs(dest.y-atlas[last.from].y)<h*.23;
     const dx=near?0:k*(left?40:-40);
     const dy=near?(origin?-50:70)*k:k*12;
     return `<text x="${a.x+dx}" y="${a.y+dy}" text-anchor="${near?'middle':left?'start':'end'}" fill="${origin?'#ffddac':'#f4f9ff'}" font-size="${k*38}" stroke-width="${k*13}" stroke-linejoin="round" stroke="#101b2c" paint-order="stroke">${label}</text>`;
   }
   return `<svg aria-hidden="true" viewBox="${x} ${y} ${w} ${h}" class="countryArt">
     <g fill="#283d59" fill-rule="evenodd" stroke="#101c2c" stroke-width="${Math.max(.15,1.35*k)}">${geography}</g>
     <path fill="#599eea" fill-rule="evenodd" d="${dest.d}"/>
     <g fill="none" stroke="#ffd293" stroke-width="${5.5*k}" stroke-linecap="round">${lines}</g>
     ${[...places].map(id=>`<circle cx="${atlas[id].x}" cy="${atlas[id].y}" r="${12*k}" fill="#ffc375"/>`).join('')}
     <g transform="translate(${dest.x},${dest.y}) scale(${k})" class="location">
       <circle r="41" fill="#6baeff" opacity=".23"/><circle r="23" fill="#4592f9"/><circle r="12" fill="white"/>
     </g>
     ${focus&&last?stamp(last.from,true)+stamp(last.to,false):''}
   </svg>`;
 }
 const face=q=>`<span class="avatar ${q.id===1?'self':q.age<18?'young':'adult'}">${icon(q.age<2?'Baby':q.study?'GraduationCap':q.pen?'Flower2':q.job?'BriefcaseBusiness':q.age<18?'Sparkles':'UserRound')}</span>`;
 function tree(g,before,expanded=false){
   // Arrange parents and children by generation. Only link recorded relatives.
   const generation=new Map(g.filter(q=>q.level!=null).map(q=>[q.id,q.level]));
   for(let j=0;j<g.length;j++)for(const q of g){
     if(generation.has(q.id))continue;
     if(generation.has(q.sp))generation.set(q.id,generation.get(q.sp));
     else for(const id of [q.mom,q.dad])if(generation.has(id))generation.set(q.id,generation.get(id)+1);
   }
   const rows=[];
   for(const q of [...g].sort((a,b)=>(a.id===1?-1:b.id===1?1:b.age-a.age))){
     const n=generation.get(q.id)??0;
     (rows[n]??=[]).push(q);
   }
   const depth=rows.length,cols=Math.max(...rows.filter(Boolean).map(r=>r.length));
   const newcomer=q=>before.length&&!before.some(other=>other.id===q.id);
   const pts=new Map();
   rows.forEach((row,i)=>row.forEach((q,j)=>{
     const x=50+(j-(row.length-1)/2)*Math.min(46,100/row.length);
     pts.set(q.id,{x,y:100*(i+.5)/depth});
   }));
   let links='',members='';
   for(const q of g){
     const {x,y}=pts.get(q.id),mate=pts.get(q.sp);
     const parents=[pts.get(q.mom),pts.get(q.dad)].filter(Boolean);
     if(mate&&mate.x>x)links+=`<path pathLength="1" class="pair ${newcomer(q)||!before.some(o=>o.id===q.sp)?'sprout':''}" d="M${x} ${y}H${mate.x}"/>`;
     if(parents.length){
       const px=parents.reduce((s,a)=>s+a.x,0)/parents.length;
       const py=parents[0].y,mid=(y+py)/2;
       links+=`<path pathLength="1" class="${newcomer(q)?'sprout':''}" d="M${px} ${py} V${mid-2} Q${px} ${mid} ${px+Math.sign(x-px)*Math.min(2,Math.abs(x-px)/2)} ${mid} H${x-Math.sign(x-px)*Math.min(2,Math.abs(x-px)/2)} Q${x} ${mid} ${x} ${mid+2} V${y}"/>`;
     }
     const old=before.find(other=>other.id===q.id);
     const changed=!old||status(q,true)!==status(old,true);
     members+=`<span data-member="${q.id}" class="relative ${changed?'arrive':''} ${newcomer(q)?'newMember':''} ${q.away?'away':''} ${q.level>=2?'descendant':''}" style="left:${x}%;top:${y}%">
       ${face(q)}<strong>${role(q,g)} <span>· ${ageText(q)}</span></strong><small>${status(q)}</small></span>`;
   }
   return `<span class="branches ${cols>=3?'tight':''} ${depth===1?'oneRow':''} ${depth>=3?'manyRows':''} ${cols>=4?'manyCols':''} ${cols>=6?'packed':''}" style="--rows:${depth};--columns:${cols}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links}</svg>${members}</span>`;
 }
 let frames=[],pos=0,playing=false,elapsed=0,speed=1,frameId=0,tickAt=0;
 const current=()=>frames[pos];
 function moreFamily(){
   const p=selected(),t=observedMonth(),g=kinAt(p,t);
   const people=g.map(q=>{
     const parents=g.filter(other=>childOf(q,other.id)).map(v=>v.id===1?'вы':role(v,g).toLowerCase());
     const relation=parents.length?(parents.length>1?'Родители — ':'Родитель — ')+listOf(parents):'';
     return `<div class="detailRow">${face(q)}<span><b>${role(q,g)} · ${ageText(q)}</b><small>${status(q,true)}${relation?' · '+relation:''}</small></span></div>`;
   }).join('');
   modal('Семейное дерево',`<p>${t?'Через '+date(t,true):'На старте'}. В вашем домохозяйстве ${p.states[t].n} чел.${g.some(q=>q.away)?' Пунктиром отмечены те, кто живёт отдельно. Их деньги в бюджет семьи не входят.':''}</p><div class="treeLarge">${tree(g,g,true)}</div>${people}`);
 }
 function observedMonth(){return $('story').hidden?Math.min(month,selected().last):current().t}
 function moreMap(){
   const p=selected(),t=observedMonth(),route=p.moves.filter(m=>m.t<=t);
   const rows=route.map(m=>`<div class="detailRow">${icon('Route')}<span><b>${regions[m.from]} → ${regions[m.to]}</b><small>Через ${date(m.t,true)}${m.cost?' · '+rub(m.cost):''}</small></span></div>`).join('');
   modal('Карта переездов',`<p>${t?'Через '+date(t,true):'На старте'} · ${regions[p.states[t].region]}</p>
    <div class="mapLarge">${regionalMap(p,t,route.length===1)}</div>
    ${rows||'<p>С начала истории регион не менялся.</p>'}
    <p class="mapSource">Точки обозначают регионы модели. Путь между ними условный. Контуры регионов Natural Earth, общественное достояние.</p>`);
 }
 function budget(p,t){
   const money=k=>compact(p.metrics[k][t])+' ₽';
   const line=Array.from(p.metrics.cash.slice(0,t+1));
   const hi=Math.max(...line),lo=Math.min(...line),x=i=>3+136*i/Math.max(1,t);
   const y=a=>hi===lo?21:34-28*(a-lo)/(hi-lo);
   const points=line.map((a,i)=>x(i).toFixed(2)+','+y(a).toFixed(2)).join(' ');
   return `<div><span>Личный доход в месяц</span><strong>${money('pay')}</strong></div>
    <div><span>Накопления</span><strong>${money('cash')}</strong></div>
    ${t?`<svg viewBox="0 0 144 40" role="img" aria-label="Накопления с начала истории"><polyline points="${points}" pathLength="1"/><circle cx="${x(t)}" cy="${y(line.at(-1))}" r="3.2"/></svg>`:`<div><span>Долги</span><strong>${money('debt')}</strong></div>`}`;
 }


 function refreshCollection(){
   for(const id of ['familyStories','familyResults'])$(id).innerHTML=icon('Layers3')+'<span>По темам</span>'+icon('ChevronDown');
 }
 function showTopics(first='career'){
   const {byTopic}=res.collection;
   const keys=[...Object.keys(byTopic),'family'];
   const defaultKey=keys.find(k=>byTopic[k]?.items.length)||'career';
   const active=byTopic[first]?.items.length?first:defaultKey;
   modal('Истории по темам',`<div class="topicTiles">${keys.map(k=>{
     const [label,ico,color]=topics[k];
     return `<button data-key="${k}" style="--accent:${color}">${icon(ico)}${label}</button>`;
   }).join('')}</div>
   <div id="topicFilters"><label class="box"><select id="topicSelect" aria-label="Событие в истории"></select>${icon('ChevronDown')}</label>
   <div id="topicCount" aria-live="polite"></div></div>
   <a id="studyDemo" class="generationLink" href="?demo=student#student-007" target="_blank" rel="noopener" hidden>${icon('GraduationCap')}Пример · От учёбы к работе ${icon('ArrowUpRight')}</a>
   <div id="topicList"></div>`);
   const area=$('topicList'),select=$('topicSelect');
   function update(k){
     if(k==='family'){$('modal').close();showCollection();return}
     const group=byTopic[k];
     $('studyDemo').hidden=k!=='study'||res.cfg.student;
     $('content').querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===k));
     const options=group.codes.map(code=>[code,names[code][1],group.items.filter(r=>r.hits.has(code)).length]).filter(row=>row[2]);
     select.innerHTML=`<option value="">Все события темы</option>`+options.map(([code,label,n])=>`<option value="${code}">${label} · ${n}</option>`).join('');
     const refresh=()=>{
       const rows=group.items.filter(r=>!select.value||r.hits.has(select.value));
       $('topicCount').textContent=rows.length+' из '+res.paths.length+' траекторий'+(subjectTypes.has(k)?' · только ваши события':'');
       area.innerHTML=rows.map(({i,hits,order})=>{
         const kind=select.value||order[0],t=hits.get(kind),label=names[kind][1];
         return `<div class="kinChoice" style="--accent:${topics[k][2]}">
           <button data-story="${i}" aria-label="История ${pathName(i)} с начала"><span class="startIcon">${icon('Play')}</span>
            <span><b>${pathName(i)}<em>${years(res.paths[i].states[t].age)}</em></b><small>${label}</small></span></button>
           <button data-story="${i}" data-at="${t}" data-kind="${kind}" aria-label="${label}, история ${pathName(i)}">К событию <small>${date(t)} ${icon('ChevronRight')}</small></button>
         </div>`;
       }).join('')||'<p class="kinEmpty">В этой серии таких событий нет. Попробуйте другую тему или более длинный горизонт.</p>';
       area.scrollTop=0;
     };
     select.onchange=refresh;refresh();
   }
   $('content').querySelectorAll('[data-key]').forEach(btn=>btn.onclick=()=>update(btn.dataset.key));
   area.onclick=e=>{
     const btn=e.target.closest('[data-story]');
     if(!btn)return;
     $('modal').close();idx=+btn.dataset.story;month=selected().last;
     open(+btn.dataset.at||0,btn.dataset.kind);
   };
   update(active);
 }

 function showCollection(){
   const rows=res.collection.rows;
   const options=[
     ['Рост',r=>r.peak>r.start,'peak'],
     ['Дети',r=>r.steps.some(s=>s.kind==='child'),'child'],
     ['Внуки',r=>r.grand,'grand'],
     ['Пара',r=>r.steps.some(s=>s.kind==='partner'),'partner']
   ];
   const groups=options.map(([label,filter,key])=>({label,key,items:rows.filter(filter)}));
   const initial=groups.findIndex(g=>g.items.length);
   modal('Семейные истории',`<p>В ${groups[0].items.length} из ${res.paths.length} траекторий семья становится больше, чем на старте. В списке можно открыть историю с начала или сразу перейти к событию.</p>
     <div class="kinTabs">${groups.map((g,i)=>`<button data-kin="${i}">${g.label}<b>${g.items.length}</b></button>`).join('')}</div>
     <div id="kinChoices"></div>
     ${res.cfg.generations?'':`<a class="generationLink" href="?demo=family#generations-034-grand" target="_blank" rel="noopener">${icon('GitFork')}Три поколения · К рождению внучки ${icon('ArrowUpRight')}</a>`}`);
   const area=$('kinChoices');
   const update=j=>{
     const g=groups[j];
     $('content').querySelectorAll('[data-kin]').forEach((el,k)=>el.setAttribute('aria-pressed',j===k));
     area.innerHTML=g.items.map(row=>{
       const {i,steps,start,peak}=row;
       const s=g.key==='peak'?steps[0]:steps.find(s=>s.kind===g.key);
       const people=steps.map(a=>a.label.toLowerCase());
       const extra=people.length>4?' и ещё '+(people.length-4):'';
       const changes=people.slice(0,4).join(' · ')+extra;
       const jump=s.kind==='partner'?'К союзу':s.kind==='grand'?'К внукам':'К рождению';
       return `<div class="kinChoice">
         <button data-story="${i}" aria-label="Смотреть историю ${pathName(i)} с начала">
          <span class="startIcon">${icon('Play')}</span>
          <span><b>${pathName(i)}<em>${peak>start?start+' → '+peak+' чел.':'до '+peak+' чел.'}</em></b><small>${changes}</small></span>
         </button>
         <button data-story="${i}" data-at="${s.t}" data-kind="${s.kind}" aria-label="${jump}, история ${pathName(i)}">${jump}<small>${date(s.t)} ${icon('ChevronRight')}</small></button>
       </div>`;
     }).join('')||'<p class="kinEmpty">В этой серии таких событий нет. Для семейной истории с внуками откройте отдельный длинный пример или увеличьте горизонт следующего расчёта.</p>';
     area.scrollTop=0;
   };
   $('content').querySelectorAll('[data-kin]').forEach(el=>el.onclick=()=>update(+el.dataset.kin));
   area.onclick=e=>{
     const btn=e.target.closest('[data-story]');
     if(!btn)return;
     $('modal').close();
     idx=+btn.dataset.story;
     month=selected().last;
     open(+btn.dataset.at||0,btn.dataset.kind||'family');
   };
   update(Math.max(0,initial));
 }
 function showChapters(){
   modal('Главы истории '+pathName(idx),`<div id="chapterList">${frames.map((f,i)=>`<button data-go="${i}" aria-current="${pos===i?'step':'false'}">
     <span class="still" style="background-image:var(--${typeOfArt(f.image)});background-position:${photoPosition(f.image)}"></span>
     <span><small>${date(f.t,true)} · ${years(selected().states[f.t].age)}</small><b>${f.title}</b></span>${icon('ChevronRight')}</button>`).join('')}</div>`);
   $('chapterList').onclick=e=>{
     const btn=e.target.closest('[data-go]');
     if(!btn)return;
     $('modal').close();seek(+btn.dataset.go);
   };
   $('chapterList').querySelector('[aria-current=step]').scrollIntoView({block:'nearest'});
 }
 function photoPosition(image){
   const grid=['.6%','50%','99.4%'];
   return grid[image%3]+' '+grid[Math.floor(image%9/3)];
 }
 function updateTree(p,c,t){
   const root=$('tree'),prev=pos?kinAt(p,frames[pos-1].t):[],g=kinAt(p,t);
   const last=new Map([...root.querySelectorAll('[data-member]')].map(node=>[node.dataset.member,node.getBoundingClientRect()]));
   const depth=Math.max(0,...g.map(q=>q.level||0));
   const highlight=familyTypes.has(c.kind)||c.kind==='end'&&depth>0;
   $('story').classList.toggle('familyFocus',highlight||depth>=2);
   $('story').classList.toggle('extendedTree',depth>=2);
   $('treeNumber').textContent=g.length;
   $('kin').setAttribute('aria-label','Раскрыть семейное дерево');
   root.innerHTML=tree(g,prev);
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&pos){
     for(const el of root.querySelectorAll('[data-member]')){
       const old=last.get(el.dataset.member);
       if(!old)continue;
       const b=el.getBoundingClientRect();
       el.animate([{translate:`${old.x-b.x}px ${old.y-b.y}px`},{translate:'0px 0px'}],{duration:570,easing:'cubic-bezier(.22,.7,.3,1)'});
     }
   }
 }

 function bioRows(p,t,topic){
   const b=p.states[t],tr=trackAt(p,t);
   const sector=tr.pair>=0?sectors[tr.pair%6]:'—';
   const studies=tr.completed?programName(tr.completed):b.degree?'Высшее':'Без высшего';
   const grade=rating[tr.rating]||'Нет оценки';
   const visits=p.events.filter(e=>e.month<=t&&e.month>t-12&&e.type==='medicalVisit').length;
   const m=p.metrics;
   const money=k=>compact(m[k][t])+' ₽';
   
   const edu=['GraduationCap','Завершённое образование',studies];
   const currentStudy=['BookOpen','Учёба сейчас',b.study?programName(tr.program):'Не учитесь'];
   const job=['BriefcaseBusiness','Занятость',jobTitle(p,t)];
   const health=['HeartPulse','Оценка здоровья',grade];
   const type=b.owner?b.loan?'Ипотека':'Собственное жильё':b.ten==='rent'?'Аренда':b.ten==='room'?'Аренда комнаты':'Другое жильё';
   const data={
    career:[job,['Layers3','Отрасль',sector],['TrendingUp','Повышения с начала',String(tr.promotions)]],
    study:[edu,currentStudy,['BookOpen','Пройдено курсов',String(tr.courses)]],
    health:[health,['Clock','Год назад',t<12?'Нет оценки':rating[trackAt(p,t-12).rating]||'Нет оценки'],['Calendar','Месяцы с визитами',t&&tr.rating!=null?visits+' из '+Math.min(12,t):'Нет данных']],
    home:[['House','Жильё',type],['KeyRound','Недвижимость',money('home')],['Landmark','Ипотечный долг',money('mort')]],
    finance:[['Wallet','Доход семьи',money('income')],['Banknote','Расходы',money('expense')],['Landmark','Долги',money('debt')]],
    life:[job,edu,b.study?currentStudy:health]
   };
   return data[topic]||data.life;
 }
 
 function bioCard(p,t,k){
   const active=k==='family'?'life':k;
   const title=active==='life'?'Ваш профиль':topics[active][0];
   const rows=bioRows(p,t,active);
   const header=`<span class="insetHeading">${title}${icon('Maximize2')}</span>`;
   return header+`<span class="bioList">${rows.map(([ico,label,value],i)=>`<span class="bioRow" style="--delay:${i*.11}s">
     <span class="bioSymbol">${icon(ico)}</span><span><small>${label}</small><strong>${value}</strong></span></span>`).join('')}</span>`;
 }
 function moreBio(){
   const p=selected(),t=observedMonth();
   const blocks=['career','study','health'].map(k=>{
     const events=describe(p,true).filter(e=>e.t<=t&&theme(e.type,e.person)===k);
     const items=bioRows(p,t,k).map(([,label,v])=>`<div class="bioFact"><span>${label}</span><b>${v}</b></div>`).join('');
     return `<section class="bioDetail" style="--accent:${topics[k][2]}"><h3>${icon(topics[k][1])}${topics[k][0]}</h3>
       ${items}${events.length?`<details><summary>События · ${events.length}</summary>${events.reverse().map(e=>`<div class="bioFact"><span>${date(e.t)}</span><b>${e.label}</b></div>`).join('')}</details>`:''}</section>`;
   }).join('');
   modal('Ваш профиль',`<p>${date(t,true)} · ${years(p.states[t].age)} · ${regions[p.states[t].region]}</p>${blocks}
    <p class="mapSource">Профессия, отрасль и исходная оценка здоровья заданы моделью. Самооценка обновляется раз в год. Визиты учитываются по месяцам, госпитализации — по кварталам. Эти данные не содержат медицинских диагнозов.</p>`);
 }
 function updateSide(p,c,t){
   const k=topicOf(c),family=k==='family';
   $('story').style.setProperty('--accent',topics[k][2]);
   $('kin').hidden=!family;
   $('bio').hidden=family;
   $('kinQuick').hidden=family;
   $('bioQuick').hidden=!family;
   if(family)updateTree(p,c,t);
   else{
     $('story').classList.remove('familyFocus','extendedTree');
     $('bio').innerHTML=bioCard(p,t,k);
   }
 }

 function paint(){
   const p=selected(),c=current(),t=c.t,s=p.states[t];
   const move=p.moves.find(m=>m.t===t&&['relocation','move'].includes(c.kind));
   const sameMonth=pos>0&&frames[pos-1].t===t;
   const visual=document.createElement('div');
   visual.className=move?'routeArt':'photo';
   if(move)visual.innerHTML=regionalMap(p,t,true);
   else{
     visual.style.backgroundImage='var(--'+typeOfArt(c.image)+')';
     visual.style.backgroundPosition=photoPosition(c.image);
   }
   const art=$('art');
   while(art.children.length>1)art.firstElementChild.remove();
   art.append(visual);
   const time=c.kind==='ended'?'Последний месяц':sameMonth&&c.kind!=='end'?'В том же месяце':t?'Через '+date(t,true):'Начало истории';
   const focus=c.events?.[0],k=topicOf(c);
   const tag=c.kind==='intro'?'Один из сценариев':c.kind==='end'||c.kind==='ended'?'Итоги':topics[k][0];
   $('sceneTag').innerHTML='<span>'+icon(focus?.ico||topics[k][1])+' '+tag+'</span>';
   $('sceneTag').hidden=!!move;
   const label=c.kind==='intro'?regions[s.region]:c.kind==='end'?'Финал':years(s.age);
   $('narration').innerHTML=`<div class="sceneTime">${time}<i></i>${label}</div><h2>${c.title}</h2><p>${c.body}</p>`;
   $('budget').innerHTML=budget(p,t);
   updateSide(p,c,t);
   $('place').innerHTML=icon('MapPin')+regions[s.region];
   $('smallMap').innerHTML=regionalMap(p,t);
   $('chapterCount').textContent='Глава '+(pos+1)+' из '+frames.length;
   $('backScene').disabled=pos===0;
   $('nextScene').setAttribute('aria-label',pos===frames.length-1?'Перейти ко всем траекториям':'Следующая глава');
   $('nextScene').innerHTML=icon(pos===frames.length-1?'ArrowRight':'ChevronRight');
   [...$('chapters').children].forEach((b,i)=>{
     b.setAttribute('aria-current',i===pos?'step':'false');
     b.firstElementChild.style.transform='scaleX('+(i<pos?1:0)+')';
   });
 }
 function stop(){
   $('art').replaceChildren();
   cancelAnimationFrame(frameId);
   playing=false;
   $('story').hidden=true;
   frames=[];
 }
 function finish(){
   stop();
   $('result').hidden=false;
   display();
   window.scrollTo(0,0);
   $('resultTitle').focus({preventScroll:true});
 }
 function seek(i){
   if(i>=frames.length){finish();return}
   pos=Math.max(i,0);elapsed=0;tickAt=performance.now();
   paint();
 }
 function tick(ts){
   if(!playing)return;
   if(!document.hidden&&!$('modal').open)elapsed+=Math.min(150,Math.max(0,ts-tickAt))*speed;
   tickAt=ts;
   const progress=elapsed/current().duration;
   $('chapters').children[pos].firstElementChild.style.transform='scaleX('+Math.min(1,progress)+')';
   if(progress>=1)seek(pos+1);
   if(playing)frameId=requestAnimationFrame(tick);
 }
 function play(value){
   cancelAnimationFrame(frameId);
   playing=value;
   const b=$('playScene');
   b.innerHTML=playing?pauseIcon:icon('Play');
   b.title=playing?'Пауза':'Продолжить';
   b.setAttribute('aria-label',b.title);
   tickAt=performance.now();
   if(playing)frameId=requestAnimationFrame(tick);
 }
 function open(startAt=0,kind=''){
   $('result').hidden=true;
   $('story').hidden=false;
   $('storyName').textContent='История '+pathName(idx);
   const p=selected();
   refreshCollection();
   $('tree').replaceChildren();
   $('art').replaceChildren();
   const family=['family','grand','child','partner'].includes(kind);
   frames=chapters(p,{family,t:startAt,kind}).map((c,i,all)=>{
     const text=narrate(p,c,all[i-1]?.t);
     return {...c,...text,duration:Math.min(8200,Math.max(3800,950+(text.title.length+text.body.length)*40))};
   });
   $('chapters').innerHTML=frames.map((c,i)=>`<button data-scene="${i}" aria-label="Глава ${i+1}, ${date(c.t,true)}" title="${date(c.t,true)} · ${c.title}" style="--tone:${topics[topicOf(c)][2]}"><span></span></button>`).join('');
   const start=frames.findIndex(f=>f.t===startAt&&(!family?f.kind===kind&&topicOf(f)===topicsByCode[kind]:kind==='partner'?f.kind==='union':['birth','kinBirth'].includes(f.kind)));
   seek(startAt?Math.max(0,start):0);
   window.scrollTo(0,0);
   $('storyName').focus({preventScroll:true});
   play(!matchMedia('(prefers-reduced-motion: reduce)').matches);
 }
 function bind(){
   $('chapters').onclick=e=>{
     const b=e.target.closest('[data-scene]');
     if(b)seek(+b.dataset.scene);
   };
   $('kin').onclick=$('familyHere').onclick=moreFamily;
   $('journey').onclick=$('mapHere').onclick=moreMap;
   $('skipStory').onclick=finish;
   $('playScene').onclick=()=>play(!playing);
   $('nextScene').onclick=()=>seek(pos+1);
   $('backScene').onclick=()=>seek(pos-1);
   $('pace').onclick=()=>{
     speed=({1:1.5,1.5:2,2:.75,.75:1})[speed];
     $('pace').textContent=fmt(speed,2)+'×';
     $('pace').setAttribute('aria-label','Скорость воспроизведения '+$('pace').textContent);
   };
   $('watchPath').onclick=$('watchMobile').onclick=()=>open();
   $('familyStories').onclick=$('familyResults').onclick=()=>showTopics();
   $('bio').onclick=$('bioQuick').onclick=$('bioHere').onclick=moreBio;
   $('kinQuick').onclick=moreFamily;
   $('chapterMenu').onclick=showChapters;
   $('pickMobile').onclick=()=>$('pickPath').click();
   document.addEventListener('keydown',e=>{
     if($('story').hidden||$('modal').open||e.altKey||e.ctrlKey||e.metaKey)return;
     if(e.key==='ArrowRight')seek(pos+1);
     else if(e.key==='ArrowLeft')seek(pos-1);
     else if(e.code==='Space'&&(!e.target.closest('button')||e.target===$('playScene')))play(!playing);
     else return;
     e.preventDefault();
   });
 }
 return {open,stop,bind,chapters,narrate,tree,regionalMap,familyAt,kinAt,catalog,refreshCollection,topicOf,trackAt,bioRows,programName};
})();
if(typeof document!=='undefined'){
 Story.bind();
 // Only built-in examples can be opened from a link.
 const requested=location.hash.match(/^#(example|generations|student)-(\d{1,3})(-grand)?$/);
 const exampleNumber=Number(requested?.[2]);
 if(exampleNumber>=1&&exampleNumber<=MODEL.sample.draws)demo(exampleNumber-1,requested[1],!!requested[3]);
}
