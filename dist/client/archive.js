import {gunzipSync} from './fflate.js';
export const names=['PM₂.₅','PM₁₀','NO₂','O₃','SO₂','CO','Benzen','H₂S','PM₁₀−₂,₅'],full=['Fine čestice','Lebdeće čestice','Azotni dioksid','Prizemni ozon','Sumpor-dioksid','Ugljenmonoksid','Benzen','Sumporovodik','Krupnije čestice, procjena'],sites=['Otoka','Ilidža','Saraj Polje','Bjelave','Vijećnica','Ivan Sedlo'],guid=[15,45,25,null,40,4],scales=[300,400,120,180,200,6,15,30,100];
export const units=k=>k===5?'mg/m³':'µg/m³',fmt=(v,p=1)=>Number.isFinite(v)?v.toFixed(p).replace('.',','):'—',stamp=dt=>dt.split('-').reverse().join('.')+'.',pad=n=>String(n).padStart(2,'0'),dayOf=i=>new Date(i*36e5).toISOString().slice(0,10),begin=Date.parse('2014-01-01')/36e5,cutoff=Date.parse('2026-12-17')/36e5+13,year=i=>new Date(i*36e5).getUTCFullYear(),jan=y=>Date.UTC(y,0,1)/36e5;
export let last=cutoff;
const data=new Map(),loading=new Map(),fac=[10,10,10,10,10,1000,100,100];
export async function getYear(y){
 if(y<2014||y>2026||data.has(y))return;
 if(!loading.has(y))loading.set(y,fetch('arhiva/'+y+'.bin').then(r=>{if(!r.ok)throw Error('Arhiva');return r.arrayBuffer()}).then(b=>{
  let z=new Uint8Array(b);if(z[0]===31&&z[1]===139)z=gunzipSync(z);
  if(z.length!==112*(Math.min(jan(y+1),cutoff+1)-jan(y)))throw Error('Nepotpun zapis');
  data.set(y,new Uint16Array(z.buffer,z.byteOffset,z.byteLength/2))
 }).finally(()=>loading.delete(y)));
 return loading.get(y)
}
export async function preload(i){await Promise.all([getYear(year(i)),getYear(year(i-24))])}
const hourly=new Map(),meteo=new Map(),fetched=new Set();
function code(i,j,k){
 const y=year(i),base=data.get(y)?.[(i-jan(y))*56+j*8+k];
 if(j===6)return meteo.get(i*8+k)??base??32768;
 if(base&&base<32768)return base;
 return hourly.get(i*48+j*8+k)||base||0
}
export async function refresh(date){
 if(date&&fetched.has(date))return;
 const url='api/sati'+(date?'?datum='+encodeURIComponent(date):'');
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error('FHMZ');
 const d=await r.json();
 if(!Array.isArray(d.records)||!d.records.length)throw Error('Nema podataka');
 let newest=0;
 for(const [i,j,k,v,temp] of d.records){
  const id=i*48+j*8+k,a=Math.round(v*fac[k])+1;
  if(!Number.isFinite(v)||v<0||a>32767)continue;
  if(!temp||!hourly.has(id)||hourly.get(id)>32767)hourly.set(id,a+(temp?32768:0));
  if(j<5)newest=Math.max(newest,i)
 }
 if(!newest)throw Error('Nema gradskih stanica');
 for(const [i,k,v] of d.weather)meteo.set(i*8+k,Math.round(v*[10,100,1,10][k]));
 last=Math.max(last,newest);
 if(date&&date<dayOf(last))fetched.add(date);
 return {newest,age:Date.parse(d.asOf+'Z')/36e5-newest}
}
export function read(i,j,k){
 if(k===8){const v=read(i,j,1)-read(i,j,0);return v>=0?v:NaN}
 const r=code(i,j,k);return r?((r&32767)-1)/fac[k]:NaN
}
export function raw(i,j,k){return k===8?raw(i,j,0)||raw(i,j,1):code(i,j,k)>32767}
export function mean(i,n,j,k){let count=0,sum=0;for(let h=i-n+1;h<=i;h++){const v=read(h,j,k);if(isFinite(v)){sum+=v;count++}}return {n:count,avg:count>=n*.75?sum/count:NaN}}
export function weather(i,airport=false){
 const [temp,s,d,rh,as,ad,type,at]=Array.from({length:8},(_,k)=>{const v=code(i,6,k);return v===32768?null:v>32767?v-65536:v});
 const wind=airport?as:s??as,angle=airport||s==null?ad:d,desc=['','snijeg','kiša','magla koja se ledi','magla','sumaglica'][type]||'';
 const dir=angle==null||!wind?'':['S','SI','I','JI','J','JZ','Z','SZ'][Math.round(angle/45)%8];
 return {wind:wind==null?null:wind/100,angle,desc,temp:temp==null?(at==null?null:at/10):temp/10,windText:wind==null?'':(airport||s==null?'Aerodrom':'Otoka')+' · '+fmt(wind/100)+' m/s '+dir,hum:rh==null?'':Math.round(rh/10)+'%'}
}
