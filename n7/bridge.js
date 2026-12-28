/* LifeCycle N7 · reader for the two little-endian arrays written by observer.hpp.
 * Public contract: new BrowserPanel(s,files,names,pop,deals), then .meta,
 * .page(query), .life(id), .export(id). No network or browser storage access. */
(() => {
 'use strict';
 const T=74, P=16, H=37, ref=n=>n===0xffffffff?null:n;
 const ages=[[0,17],[18,24],[25,34],[35,44],[45,59],[60,120]];
 const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
 function round(x){
  const n=Math.floor(x);
  if(x-n===0.5)return n%2?n+1:n;
  return Math.round(x)||0
 }
 function vector(bytes,stride,path){
  assert(bytes?.byteLength>0&&bytes.byteLength%(stride*4)===0,'Неверный размер '+path);
  let u=bytes instanceof ArrayBuffer?new Uint8Array(bytes):bytes;
  if(u.byteOffset%4)u=Uint8Array.from(u);
  const a=[u.buffer,u.byteOffset,u.byteLength/4];
  return {i:new Int32Array(...a),u:new Uint32Array(...a),f:new Float32Array(...a),n:a[2]/stride}
 }
 // The source uses SeedSequence + PCG64. Reproduce the order of the
 // household sample and of each initial/entrant roster for uint32 seeds.
 function shuffleGenerator(seed=96361){
  assert(Number.isInteger(seed)&&seed>=0&&seed<=4294967295,'Некорректный seed');
  let mix=0x43b0d7e5;
  function hash(n,mult){n^=mix;mix=Math.imul(mix,mult);n=Math.imul(n,mix);return (n^(n>>>16))>>>0}
  const pool=[seed,0,0,0].map(n=>hash(n,0x931e8875));
  for(let src=0;src<4;src++)for(let dst=0;dst<4;dst++)if(src!==dst){
   const n=Math.imul(pool[dst],0xca01f9dd)-Math.imul(hash(pool[src],0x931e8875),0x4973f715);
   pool[dst]=(n^(n>>>16))>>>0
  }
  mix=0x8b51f9dd;
  const init=[];
  for(let i=0;i<4;i++){
   const a=BigInt(hash(pool[(2*i)%4],0x58f38ded)),b=BigInt(hash(pool[(2*i+1)%4],0x58f38ded));
   init.push(a|(b<<32n))
  }
  const multiplier=47026247687942121848144207491837523525n;
  const stream=BigInt.asUintN(128,((init[2]<<64n|init[3])<<1n)|1n);
  let state=BigInt.asUintN(128,(stream+(init[0]<<64n|init[1]))*multiplier+stream),high=null;
  function next(){
   if(high!==null){const x=high;high=null;return x}
   state=BigInt.asUintN(128,state*multiplier+stream);
   const shift=state>>122n,word=BigInt.asUintN(64,state^(state>>64n));
   const bits=BigInt.asUintN(64,(word>>shift)|(word<<(64n-shift)));
   high=Number(bits>>32n);return Number(bits&0xffffffffn)
  }
  return values=>{
   const ids=values.slice();
   for(let i=ids.length-1;i>0;i--){
    const mask=2**(32-Math.clz32(i))-1;
    let j;
    do{j=next()&mask}while(j>i);
    [ids[i],ids[j]]=[ids[j],ids[i]]
   }
   return ids
  }
 }
 function summary({p,h},i){
  const j=p.u[i+1]*H;
  return {id:p.u[i],sex:p.u[i+5]&1,age:p.i[i+6],flags:p.u[i+5],region:h.u[j+3],
    job:p.i[i+7],income:round(p.f[i+11]),family:h.u[j]}
 }
 function member(p,i){
  return {id:p.u[i],age:p.i[i+6],sex:p.u[i+5]&1,mom:ref(p.u[i+3]),dad:ref(p.u[i+4]),flags:p.u[i+5]}
 }
 function fit({p,h},i,j,subject,state){
  const bit=k=>(p.u[i+5]>>>k)&1;
  switch(state){
   case 1:return bit(1);
   case 2:return bit(3)&&!bit(1);
   case 3:return bit(4);
   case 4:return bit(5);
   case 5:return bit(2);
   case 6:return h.f[j+24]+h.f[j+25]>0;
   case 7:return h.u[j+6]>0;
   case 8:return bit(12);
   case 9:return h.f[j+18]+h.f[j+21]>1;
   case 10:return h.f[j+29]+h.f[j+30]>1;
   case 11:return h.f[j+33]+h.f[j+34]>1;
   case 12:return subject.first>1;
   case 13:return subject.last<T;
   default:return true
  }
 }
 class BrowserPanel {
  constructor(s,files,names,pop,deals={},seed=96361){
   assert(new Uint8Array(new Uint16Array([1]).buffer)[0]===1,'Неподдерживаемый порядок байтов');
   assert(names?.length===85&&pop?.length>=T,'Проверьте регионы и население России.');
   this.deals=deals;this.s=s;this.profiles=new Map();this.data=[];
   const months=[];
   let person_months=0;
   const file=k=>files instanceof Map?files.get(k):files[k];
   for(let t=1;t<=T;t++){
    const p=vector(file(t+'.p'),P,t+'.p'),h=vector(file(t+'.h'),H,t+'.h');
    this.data[t]={p,h};
    const regions=Array(names.length).fill(0),country=Number(pop[t-1]),weight=country/p.n;
    assert(Number.isFinite(weight)&&weight>0,'Неверная численность страны в месяце '+t);
    const totals=new Float64Array(19),houses=new Set(),paid=new Float32Array(p.n);
    let work=0,pension=0,child=0,income=0,count=0;
    for(let k=0;k<h.n;k++){
     const j=k*H,id=h.u[j],start=h.u[j+1],size=h.u[j+2],loc=h.u[j+3];
     assert(start===count&&size>0&&start+size<=p.n&&!houses.has(id)&&loc<regions.length,'Нарушена структура семей в месяце '+t);
     houses.add(id);regions[loc]+=size;
     for(let q=8;q<H;q++){
      const n=h.f[j+q];if(!Number.isFinite(n))throw Error('Неверные суммы в семье '+id);
      if(q>=16&&q<35)totals[q-16]+=n
     }
     for(let end=start+size;count<end;count++){
      const i=count*P,pid=p.u[i],flags=p.u[i+5],age=p.i[i+6];
      if(p.u[i+1]!==k||age<0||age>=135)throw Error('Неверный состав семьи '+id);
      let subject=this.profiles.get(pid);
      if(!subject){
       subject={first:t,last:t-1,rows:new Int32Array(T),rank:0};
       this.profiles.set(pid,subject)
      }
      if(subject.last!==t-1)throw Error('Повтор или пропуск в истории ID '+pid);
      subject.rows[t-1]=i;subject.last=t;
      for(let q=11;q<P;q++)if(!Number.isFinite(p.f[i+q]))throw Error('Неверный доход ID '+pid);
      work+=(flags>>>1)&1;pension+=(flags>>>4)&1;child+=+(age<18);
      paid[count]=p.f[i+11];income+=paid[count]
     }
    }
    assert(count===p.n,'Пропущенные жители в месяце '+t);
    paid.sort();
    const median=Math.fround((paid[(p.n-1)>>1]+paid[p.n>>1])/2);
    const sum=(a,b,unit)=>totals.subarray(a,b).reduce((v,n)=>v+n*weight/unit,0);
    months.push({t,n:p.n,hh:h.n,country,weight,work,pension,child,mean:income/p.n,median,
      deposits:sum(0,6,1e12),notes:totals[6]*weight/1e12,portfolio:totals[7]*weight/1e12,
      loans:sum(8,19,1e9)/1000,mortgage:sum(8,10,1e9)/1000,regions});
    person_months+=p.n
   }
   const first=[],next=[];
   for(const [id,p] of this.profiles)(p.first===1?first:next).push(id);
   const shuffle=shuffleGenerator(seed);first.sort((a,b)=>a-b);next.sort((a,b)=>a-b);
   this.order=shuffle(first).concat(shuffle(next));
   this.order.forEach((id,rank)=>{this.profiles.get(id).rank=rank});
   this.n0=months[0].n;
   this.top=this.spotlight();
   this.meta={s,seed,version:'N7 Joint7',n0:this.n0,unique:this.profiles.size,months,names:[...names],person_months,top:this.top}
  }
  spotlight(){
   const {p,h}=this.data[T],a=this.data[1];
   let best=p.u[0],score=-1,seen=0;
   for(let i=0;i<p.u.length&&seen<2500;i+=P){
    const who=this.profiles.get(p.u[i]),j=p.u[i+1]*H;
    if(who.first!==1||p.i[i+6]<28||p.i[i+6]>=47||!(p.u[i+5]&2)||
     h.u[j+2]<2||h.u[j+2]>5||h.f[j+24]+h.f[j+25]<=0||h.u[j+6]<1||
     p.f[i+11]<=45000||p.f[i+11]>=195000)continue;
    seen++;
    const k=a.p.u[who.rows[0]+1]*H;
    let bank=0;for(let q=16;q<22;q++)bank+=h.f[j+q];
    const rating=3*(a.h.f[k+24]+a.h.f[k+25]<1)+2*(a.h.u[k+6]<h.u[j+6])+(h.u[j+7]>0)+
      (a.h.u[k]!==h.u[j])+(a.h.u[k+3]!==h.u[j+3])+2*(bank>100000&&bank<1800000);
    if(rating>score){best=p.u[i];score=rating}
   }
   return best
  }
  page(q={}){
   if(q instanceof URLSearchParams)q=Object.fromEntries(q);
   const integer=(name,def,min,max)=>{
    const v=Number(q[name]);return Number.isInteger(v)?Math.min(max,Math.max(min,v)):def
   };
   const t=integer('t',74,1,T),lim='limit'in q?integer('limit',this.n0,1,this.n0):Infinity;
   const sex=integer('sex',-1,-1,1),age=integer('age',-1,-1,5),region=integer('region',-1,-1,84),state=integer('state',0,0,13);
   const frame=this.data[t],{p,h}=frame,matched=[];
   for(let index=0;index<Math.min(this.order.length,lim);index++){
    const subject=this.profiles.get(this.order[index]);if(subject.first>t||subject.last<t)continue;
    const i=subject.rows[t-1],j=p.u[i+1]*H;
    if(sex!==-1&&(p.u[i+5]&1)!==sex)continue;
    if(age!==-1&&(p.i[i+6]<ages[age][0]||p.i[i+6]>ages[age][1]))continue;
    if(region!==-1&&h.u[j+3]!==region)continue;
    if(fit(frame,i,j,subject,state))matched.push(i)
   }
   const per=12,total=matched.length;
   let page=integer('page',0,0,Math.max(0,Math.ceil(total/per)-1)),chosen=null;
   if(total&&Number(q.shuffle)===1){
    const ix=Math.floor(total*Math.random());page=Math.floor(ix/per);chosen=p.u[matched[ix]]
   }
   const items=matched.slice(page*per,(page+1)*per).map(i=>summary(frame,i));
   return {total,page,per,items,chosen}
  }
  life(n){
   const id=Number(n),person=this.profiles.get(id);
   if(!person){const err=Error('ID не найден в выбранном прогоне.');err.status=404;throw err}
   const rows=[];
   for(let t=person.first;t<=person.last;t++){
    const frame=this.data[t],{p,h}=frame,i=person.rows[t-1],j=p.u[i+1]*H;
    const household=[],f=h.u[j+1],end=f+h.u[j+2];
    for(let a=f;a<end;a++)household.push(member(p,a*P));
    const rec=summary(frame,i);
    rows.push({...rec,t,sp:ref(p.u[i+2]),mom:ref(p.u[i+3]),dad:ref(p.u[i+4]),
     assets:Array.from(h.f.subarray(j+16,j+24),round),loans:Array.from(h.f.subarray(j+24,j+35),round),
     household,deals:this.deals[t+'.'+rec.family]||[],
     wage:round(p.f[i+12]),pension:round(p.f[i+13]),support:round(p.f[i+14]),studyLoan:round(p.f[i+15]),
     carMade:p.i[i+9],carBought:p.i[i+10],
     ten:h.u[j+4],rural:h.u[j+5],kids:h.u[j+6],cars:h.u[j+7],
     familyIncome:round(h.f[j+8]),current:round(h.f[j+9]),expense:round(h.f[j+10]),
     home:round(h.f[j+11]),extra:round(h.f[j+12]),fx:round(h.f[j+13]),
     interest:round(h.f[j+14]),overdue:round(h.f[j+15])})
   }
   return {id,rank:person.rank+1,rows}
  }
  export(n){
   const columns=['Месяц','ID человека','Возраст','Регион','ID семьи','Человек в семье','Личный доход','Заработок','Пенсия до доплат','Поддержка','Доход семьи','Текущее потребление семьи','Основное жильё','Сбер CA','Сбер SA','Сбер MA','Другие CA','Другие SA','Другие MA','Наличные','Инвестиции','Ипотека С','Ипотека К','КН С','КН К','Прочий остаток','Авто С','Авто К','POS С','POS К','Карты С','Карты К','Пол','Работает','Учится','Получает пенсию','Автомобиль человека','Партнёр ID','Мать ID','Отец ID','Члены семьи ID','События покупок семьи'];
   const labels={home:'Жильё',installment:'Завершение рассрочки',car:'Авто'};
   const escape=v=>{const s=String(v??'');return /[";\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s};
   const records=[columns];
   for(const z of this.life(n).rows){
    const t=z.t-1,month=(2020+Math.floor(t/12))+'-'+String(t%12+1).padStart(2,'0');
    records.push([month,z.id,z.age,this.meta.names[z.region],z.family,z.household.length,z.income,z.wage,z.pension,z.support,z.familyIncome,z.current,z.home,
      ...z.assets,...z.loans,z.sex?'Ж':'М',...[1,5,4,12].map(i=>(z.flags>>>i)&1),z.sp,z.mom,z.dad,z.household.map(u=>u.id).join(' / '),
      z.deals.map(([k,price,loan])=>labels[k]+' '+price+' ₽, кредит '+loan+' ₽').join(' / ')])
   }
   return '\ufeff'+records.map(fields=>fields.map(escape).join(';')).join('\r\n')+'\r\n'
  }
 }
 globalThis.n7Permutation=shuffleGenerator;
 globalThis.BrowserPanel=BrowserPanel
})();

'use strict';
/* The model runs entirely on-device. No remote API, session tokens or analytics. */
globalThis.offlineN7=(()=>{

 let compressed=null,download=null;
 const runs=new Map(),jobs=new Map();
 const response=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json'}});
 const codeFromFragment=new URLSearchParams(location.hash.slice(1)).get('key');
 if(codeFromFragment)history.replaceState(null,'',location.pathname+location.search);
 let initial=codeFromFragment;
 const digest='50adb3ba18bbead9e9d2be96b00496db003a2bc3e12cb24ac5ae6807ba5a940a';
 const ui=id=>document.getElementById(id);
 const fingerprint=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),n=>n.toString(16).padStart(2,'0')).join('');
 const cacheName='LifeCycle-N7-'+digest.slice(0,12);
 const cachePath=new URL('local-only-cache',location.href).href;
 let selected=null,activeCode='',busy=false;
 function explain(txt,ok=false){
   ui('pkgState').textContent=txt;
   ui('pkgState').style.color=ok?'var(--teal)':'var(--muted)';
   ui('choosePackage').textContent=selected?'Заменить файл':'Выбрать файл .n7';
   ui('removePackage').hidden=!selected;
   ui('signIn').disabled=!selected||busy
 }
 async function install(data,remember=true){
   if(data.byteLength!==5784922||await fingerprint(data)!==digest)throw Error('Нужен оригинальный файл LifeCycle-N7.n7 для этой версии.');
   selected=new Uint8Array(data);
   let persistent=!remember;
   if(remember&&ui('cacheConsent').checked)try{
      await (await caches.open(cacheName)).put(cachePath,new Response(data));persistent=true
   }catch{}
   explain(persistent?'Пакет N7 сохранён в этом браузере.':'Пакет N7 готов для этой вкладки.',true);
 }
 async function resume(){
    if(!crypto.subtle||typeof DecompressionStream==='undefined'){
       explain('Нужен современный браузер с поддержкой WebAssembly и HTTPS.');return
    }
    try{
       const r=await (await caches.open(cacheName)).match(cachePath);
       if(r)await install(await r.arrayBuffer(),false)
    }catch{}
    if(!selected)explain('Файл обрабатывается на устройстве.');
    if(initial&&!selected){ui('code').value=initial;initial=null}
 }
 ui('choosePackage').addEventListener('click',()=>ui('pkg').click());
 ui('removePackage').addEventListener('click',async()=>{
   try{await caches.delete(cacheName)}catch{}
   selected=null;download=null;ui('pkg').value='';
   explain('Выберите пакет N7 для запуска.')
 });
 ui('pkg').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;
   ui('loginError').textContent='';
   try{
     if(f.size!==5784922)throw Error('Выберите файл LifeCycle-N7.n7 из закрытого репозитория.');
     await install(await f.arrayBuffer());
     if(ui('code').value)ui('login').requestSubmit()
   }catch(e){ui('loginError').textContent=e.message}
   finally{ui('pkg').value=''}
 };
 const cached=resume();
 async function readAssets(){
   if(!selected)throw Error('Сначала выберите файл LifeCycle-N7.n7.');
   return selected
 }
 async function unlock(text){
  if(!crypto.subtle||typeof DecompressionStream==='undefined')throw Error('Откройте сайт в актуальном браузере по HTTPS.');
  const key=text.trim().replaceAll('-','+').replaceAll('_','/');
  if(!/^[a-zA-Z0-9+/]{43}$/.test(key))return false;
  const bytes=Uint8Array.from(atob(key+'='),c=>c.charCodeAt(0));
  const k=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
  if(!download)download=readAssets().catch(e=>{download=null;throw e});
  const payload=await download;
  try{
    compressed=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12)},k,payload.subarray(12));
    download=null;selected=null;return true
  }catch{return false}
 }
 function launch(n,seed){
   if(!Number.isInteger(n)||n<100||n>3000||!Number.isInteger(seed)||seed<1||seed>2147483647)throw Error('Проверьте параметры расчёта');
   const s='web_'+n+'_'+seed;
   if(jobs.get(s)?.status==='running')return jobs.get(s);
   const job={s,status:'running',message:'Запускаем модель…'};
   jobs.set(s,job);
   const w=new Worker('runner.js');
   const end=(error)=>{
    clearTimeout(deadline);
    if(error){job.status='failed';job.message=error}else{job.status='done';job.message='Готово'}
    w.terminate()
   };
   const deadline=setTimeout(()=>end('Расчёт не завершился за три минуты. Уменьшите число людей и повторите запуск.'),180000);
   w.onmessage=({data})=>{
    if(data.error)return end(data.error);
    if(data.message){job.message=data.message;return}
    if(data.result)try{
      const {files,names,pop,deals}=data.result;
      const panel=new BrowserPanel(s,files,names,pop,deals,seed);
      if(panel.n0!==n)throw Error('Число жителей отличается от заданного.');
      runs.delete(s);runs.set(s,{s,n0:n,seed,panel});
      if(runs.size>4)runs.delete(runs.keys().next().value);
      end()
    }catch(err){end('Не удалось проверить результат. '+err.message)}
   };
   w.onerror=()=>end('Среда расчёта недоступна. Закройте лишние вкладки и обновите страницу.');
   w.postMessage({n,seed,packed:compressed});
   return job
 }
 async function request(url,body){
   const [route,params]=url.split('?'),q=Object.fromEntries(new URLSearchParams(params));
   if(route==='login'){
    try{return (await unlock(body.code))?response({ok:true}):response({},401)}
    catch(e){return response({message:e.message},503)}
   }
   await cached;
   if(initial&&route==='runs'){
    const c=initial;initial=null;
    try{await unlock(c)}catch(e){return response({message:e.message},503)}
   }
   if(!compressed)return response({},401);
   if(route==='runs')return response({min:100,max:3000,canRun:true,runs:Array.from(runs.values(),({s,seed,n0})=>({s,seed,n0})).reverse()});
   if(route==='run')return response(launch(body.n,body.seed));
   if(route==='status')return response(jobs.get(q.s)||{s:q.s,status:'failed',message:'Вкладка перезагружена. Запустите модель заново.'});
   const x=runs.get(q.s)?.panel;
   if(!x)return response({},404);
   try{
    if(route==='meta')return response(x.meta);
    if(route==='list')return response(x.page(q));
    if(route==='life')return response(x.life(Number(q.id)))
   }catch{return response({},404)}
   return response({},404)
 }
 document.addEventListener('click',e=>{
   const a=e.target.closest('a.csv');if(!a)return;
   e.preventDefault();const p=new URL(a.href).searchParams;
   const s=p.get('s'),id=Number(p.get('id'));
   const url=URL.createObjectURL(new Blob([runs.get(s).panel.export(id)],{type:'text/csv;charset=utf-8'}));
   const link=document.createElement('a');link.download='life_'+s+'_'+id+'.csv';link.href=url;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
 });
 return request
})();
