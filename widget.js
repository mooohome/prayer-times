const ZONE='America/New_York';
const zoned=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const getOffset=new Intl.DateTimeFormat('en-US',{timeZone:ZONE,timeZoneName:'shortOffset'});
const dateFull=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'});
const monthFull=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'UTC',month:'long'});
const dateMid=new Intl.DateTimeFormat('ar-EG-u-nu-latn',{timeZone:'UTC',weekday:'short',day:'numeric'});
const names=['الفجر','الظهر','العصر','المغرب','العشاء'];
const fridayNames=['الجمعة الأولى','الجمعة التانية','الجمعة التالتة'];
const solars=['قبل الشروق بـ30 دقيقة','','','بعد الغروب بـ5 دقايق',''];
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const utc=date=>Date.parse(`${date}T00:00:00Z`);
export const localDay=now=>{
 const p=Object.fromEntries(zoned.formatToParts(now).map(({type,value})=>[type,value]));
 return `${p.year}-${p.month}-${p.day}`;
};
export const addDay=(date,n)=>new Date(utc(date)+86400000*n).toISOString().slice(0,10);
export function stamp(date,mins){
 const guess=utc(date)+mins*60000;
 const offset=getOffset.formatToParts(guess+5*3600000).find(p=>p.type==='timeZoneName').value;
 const m=offset.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
 if(!m) throw new Error('Could not resolve mosque time zone');
 return guess-(m[1]==='-'?-1:1)*(Number(m[2])*60+Number(m[3]||0))*60000;
}
export function nextFixed(days,now){
 const key=localDay(now);
 for(const date of [key,addDay(key,1)]){
  const info=days[date]; if(!info) continue;
  const events=info.p.map((minutes,index)=>({minutes,name:names[index],id:`p${index}`}));
  info.j?.forEach(([minutes],index)=>events.push({minutes,name:fridayNames[index],id:`j${index}`}));
  const next=events.filter(x=>x.minutes!==null).map(x=>({...x,date,ms:stamp(date,x.minutes)})).sort((x,y)=>x.ms-y.ms).find(x=>x.ms>now);
  if(next) return next;
 }
 return null;
}
function time(min){
 const b=document.createElement('bdi'); b.dir='ltr';
 const h=Math.floor(min/60); b.textContent=`${h%12||12}:${pad(min%60)} ${h<12?'ص':'م'}`; return b;
}
function row(name,value,id){
 const r=document.createElement('div'); r.className='row'; r.dataset.event=id;
 const n=document.createElement('strong'); n.textContent=name;
 const v=document.createElement('span'); v.className='value'; v.append(value);
 r.append(n,v); return r;
}
function option(value,label){const o=document.createElement('option');o.value=value;o.textContent=label;return o;}
export function mount(days,{clock=Date.now}={}){
 const dates=Object.keys(days).sort(); const months=[...new Set(dates.map(d=>d.slice(0,7)))];
 let mode='now',lastDay='',lastNext='',chosen=dates.includes(localDay(clock()))?localDay(clock()):dates.at(-1);
 function selectDate(date){
  $('month').value=date.slice(0,7);
  $('day').replaceChildren(...dates.filter(d=>d.startsWith($('month').value)).map(d=>option(d,dateMid.format(utc(d)))));
  $('day').value=date; chosen=date;
 }
 $('month').replaceChildren(...months.map(m=>option(m,`${monthFull.format(utc(`${m}-01`))} ${m.slice(0,4)}`)));
 selectDate(chosen);
 function schedule(date){
  const info=days[date];
  $('day-label').textContent=dateFull.format(utc(date));
  $('status').hidden=!!info;
  $('status').textContent=date>dates.at(-1)?'الجدول الموجود بينتهي يوم 2 يناير 2027. مفيش مواقيت منشورة هنا بعد التاريخ ده.':'التاريخ ده مش موجود في الجدول.';
  $('rows').replaceChildren(); $('jummah').replaceChildren(); $('fridays').hidden=!info?.j;
  if(!info) return;
  for(const [i,min] of info.p.entries()) $('rows').append(row(names[i],min!==null?time(min):(i===1?'مواعيد الجمعة تحت':solars[i]),`p${i}`));
  info.j?.forEach(([start,end],i)=>{
   const range=document.createDocumentFragment(); range.append(time(start),' إلى ',time(end));
   $('jummah').append(row(['الجمعة الأولى','الجمعة التانية','الجمعة التالتة'][i],range,`j${i}`));
  });
 }
 function renderClock(force=false){
  const now=clock();const today=localDay(now);const next=nextFixed(days,now);
  if(mode==='now'&&(force||today!==lastDay)) schedule(today);
  lastDay=today;
  const token=mode==='now'&&next?`${next.date}/${next.id}`:'';
  if(force||token!==lastNext){
   for(const r of $('schedule').querySelectorAll('.row')) r.classList.toggle('active',next?.date===today&&mode==='now'&&r.dataset.event===next?.id);
   lastNext=token;
  }
  if(mode!=='now') return;
  $('countdown').hidden=!next;
  $('next-name').textContent=next?.name??'مفيش موعد تاني في الجدول';
  if(next){
   const rem=Math.max(0,Math.ceil((next.ms-now)/1000));
   $('countdown').textContent=`${pad(Math.floor(rem/3600))}:${pad(Math.floor(rem/60)%60)}:${pad(rem%60)}`;
   const tag=next.date===today?'النهارده':'بكرة';
   $('next-detail').replaceChildren(`${tag} الساعة `, time(next.minutes),' بتوقيت المسجد');
  } else $('next-detail').textContent='تقدر تراجع الجدول أو تشوف آخر تحديثات المسجد.';
 }
 function activate(newMode){
  mode=newMode;
  $('now-tab').setAttribute('aria-pressed',String(mode==='now'));
  $('year-tab').setAttribute('aria-pressed',String(mode==='year'));
  $('hero').hidden=mode==='year'; $('chooser').hidden=mode==='now';
  $('schedule-heading').textContent=mode==='now'?'إقامات النهارده':'إقامات اليوم المختار';
  if(mode==='year') schedule(chosen);
  renderClock(true);
 }
 const onNow=()=>activate('now'),onYear=()=>activate('year');
 const onMonth=()=>{selectDate(dates.find(d=>d.startsWith($('month').value)));activate('year');};
 const onDay=()=>{chosen=$('day').value;activate('year');};
 const bindings=[['now-tab','click',onNow],['year-tab','click',onYear],['month','change',onMonth],['day','change',onDay]];
 for(const [id,type,fn] of bindings) $(id).addEventListener(type,fn);
 activate('now');const timer=setInterval(renderClock,1000);
 return ()=>{clearInterval(timer);for(const [id,type,fn] of bindings) $(id).removeEventListener(type,fn);$('rows').replaceChildren();$('jummah').replaceChildren();};
}
