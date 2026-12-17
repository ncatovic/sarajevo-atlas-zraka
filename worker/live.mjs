const ids=[12,13,34,3,17,1],species=['PM₂.₅','PM₁₀','NO₂','O₃','SO₂','CO','Benzen','H2S'];
const clock=()=>{const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Sarajevo',dateStyle:'short',timeStyle:'short',hourCycle:'h23'}).format(new Date());return parts.slice(0,10)+'T'+parts.slice(11,13)+':00:00'};
const iso=d=>d.toISOString().slice(0,10), stamp=t=>t.split('-').reverse().join('.')+'.';
let recent;
async function source(path){
 const signal=typeof AbortSignal.timeout==='function'?AbortSignal.timeout(18000):undefined;
 const res=await fetch('https://zrak.fhmzbih.gov.ba/rest/'+path,{headers:{Accept:'application/json'},redirect:'follow',signal});
 if(!res.ok)throw Error('FHMZ '+res.status);
 if(!(res.headers.get('content-type')||'').includes('json'))throw Error('FHMZ format '+res.status);
 const list=await res.json();
 if(!Array.isArray(list))throw Error('FHMZ');
 return list;
}
async function snapshot(day,now){
 const start=iso(new Date(Date.parse(day)-2*86400000));
 const q=['379','287','657','499','1','2','21','51'].map(x=>'pollutant='+x).concat(ids.map(x=>'stations='+x)).join('&')+'&startDate='+stamp(start)+'&endDate='+stamp(day);
 const measured=kind=>source('pubrep/data/pollutant/Hourly'+kind+'?'+q);
 const lists=await Promise.allSettled([measured('Measured'),measured('Validated'),...[1,2,3,4].map(k=>source('meteo/data?station=12&meteo_data_type='+k+'&begin_date='+stamp(start)+'&end_date='+stamp(day)))]);
 const records=new Map(),weather=[];
 const valid=t=>typeof t==='string'&&/^\d{4}-\d\d-\d\dT\d\d:00:00$/.test(t)&&t<=now&&t.slice(0,10)<=day&&t.slice(0,10)>=start;
 for(let z=0;z<2;z++)for(const r of lists[z].value||[]){
  const j=ids.indexOf(r.id), k=species.indexOf(r.pollutant);
  if(!valid(r.date)||j<0||k<0||!Number.isFinite(r.value)||r.value<0||Math.round(r.value*[10,10,10,10,10,1000,100,100][k])>=32767)continue;
  records.set(r.date+'-'+j+'-'+k,[Date.parse(r.date+'Z')/36e5,j,k,r.value,z===0]);
 }
 for(let k=0;k<4;k++)for(const row of lists[k+2].value||[]){
  if(!Array.isArray(row))continue;
  const [t,v]=row;if(valid(t)&&Number.isFinite(v)&&v>-300&&v<=360&&(k===0||v>=0))weather.push([Date.parse(t+'Z')/36e5,k,v]);
 }
 if(!records.size){
  const diagnostics=lists.map(l=>l.status==='fulfilled'?'rows '+l.value.length:String(l.reason?.message||'missing').replace(/https?:[^ ]+/g,'').slice(0,85));
  throw Object.assign(new Error('Nema podataka'),{diagnostics})
 }
 return {records:[...records.values()],weather,asOf:now};
}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname!='/api/sati')return env.ASSETS?env.ASSETS.fetch(request):new Response('Nije pronađeno',{status:404});
 if(request.method!=='GET')return new Response(null,{status:405});
 const now=clock(),today=now.slice(0,10),date=url.searchParams.get('datum')||today;
 if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<'2026-12-17'||date>today||!Number.isFinite(Date.parse(date))||iso(new Date(date))!==date)return new Response(null,{status:400});
 try{
  if(!recent||recent.date!==date||Date.now()-recent.time>300000)recent={date,time:Date.now(),data:await snapshot(date,now)};
  return Response.json(recent.data,{headers:{'Cache-Control':'private,max-age=120'}});
 }catch(e){console.warn('FHMZ',date,e.diagnostics||e.name);return Response.json({error:'FHMZ trenutno nije dostupan',datum:date,izvori:e.diagnostics||e.name},{status:503})}
}};
