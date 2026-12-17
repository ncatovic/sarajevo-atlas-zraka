import {names,full,sites,guid,scales,units,fmt,stamp,pad,dayOf,begin,last,year,preload,read,raw,mean,weather,refresh,cutoff} from './archive.js';
const group=v=>String(v).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const formatted=v=>fmt(v,k>=5&&k<=7?2:1);
import * as T from './three.min.js';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const icons={leaf:'M3 20 15 8M6 17C1 9 8 4 20 3Q21 21 6 17Z',info:'M12 8h.01M12 12v5M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',bars:'M4 20V10M11 20V4M18 20v-7',pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',snow:'M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3 17 21 7M4 11l4-1-1-4M20 13l-4 1 1 4M7 18l1-4-4-1M17 6l-1 4 4 1',hand:'M6 13V7a1.5 1.5 0 0 1 3 0v5-8a1.5 1.5 0 0 1 3 0v8-7a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6H11q-3 0-5-3l-4-6q0-3 4 0',plus:'M5 12h14M12 5v14',minus:'M5 12h14',layers:'m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',up:'m6 15 6-6 6 6',down:'m6 9 6 6 6-6',close:'M5 5l14 14M5 19 19 5',play:'M6 4v16l14-8z',pause:'M6 4h3v16H6zM15 4h3v16h-3z',peak:'M1 19 9 5l4 7 3-5 7 12H1M6 11l3 2 3-2'};
const icon=k=>'<svg viewBox="0 0 24 24" width="17" height="17" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('i[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i));
const airZ=[585,660,710,810,895,1000,1090,1165];
const winter=[
[4,'10:00','Jutarnja inverzija',[263,183,208,141,50,16,2,1]],
[6,'05:00','Izmiješan zrak',[13.7,7.2,8.4,9.1,6.7,8,5,6]],
[7,'08:00','Jutarnja inverzija',[124,99,95,37,8,9,4,1]],
[9,'15:00','Duboka popodnevna inverzija',[308,205,217,229,90,28,2,2]],
[11,'02:00','Dugotrajna noćna inverzija',[458,351,234,67,30,37,17,11]],
[16,'02:00','Dugotrajna noćna inverzija',[505,302,292,68,39,17,13,9]]];
const canvas=$('map'),loader=new T.TextureLoader();
const [dem,meta,aerial,urban,noise]=await Promise.all([fetch('terrain.bin').then(r=>r.arrayBuffer()).then(b=>new Uint16Array(b)),fetch('arhiva/index.json').then(r=>r.json()),...['aerial.webp','urban.png','noise.png'].map(f=>loader.loadAsync(f)),preload(last)]).catch(err=>{$('status').textContent='Osvježi stranicu za ponovno učitavanje.';throw err});
let relief=aerial,classic=null,objects=null,k=0,day=last-13,available=0,driftX=0,driftZ=0,windX=0,windZ=0;
const W=1408,H=1280,d=13.78432833*2,X=(W-1)*d,Z=(H-1)*d;
const geo=(lon,lat)=>[(8192*(lon+180)/360-4509)*256/2*d-X/2,((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)*4096-2979)*256/2*d-Z/2];
function ground(x,z){
 const a=clamp((x+X/2)/d,0,W-1.001),b=clamp((z+Z/2)/d,0,H-1.001),i=(b|0)*W+(a|0);
 return Math.round(mix(mix(dem[i],dem[i+1],a%1),mix(dem[i+W],dem[i+W+1],a%1),b%1));
}
const places=[['Otoka',18.3637,43.8484],['Ilidža',18.3111,43.8301],['Saraj Polje',18.342,43.837],['Bjelave',18.423061,43.867496],['Trebević',18.4499395,43.8399285],['Baščaršija',18.43132,43.85959],['Marijin Dvor',18.4072,43.856],['Dobrinja',18.3482,43.8224],['Hum',18.3919,43.8697],['Grbavica',18.393,43.8497],['Bistrik',18.43516,43.85543],['Tačka na karti',18.36,43.85],['Vijećnica',18.4348,43.859],['Vrelo Bosne',18.269,43.819],['Vogošća',18.344,43.901],['Stup',18.325,43.847],['Mojmilo',18.342,43.842],['Ilijaš',18.27,43.951],['Hreša',18.5,43.87],['Butila',18.307,43.877],['Lukavica',18.37,43.819],['Koševo',18.416,43.874],['Skenderija',18.414,43.855],['Vratnik',18.441,43.863],['Pofalići',18.388,43.861]].map(([name,lon,lat],id)=>{
 const [x,z]=geo(lon,lat),el=document.createElement('button');
 el.className='pin';el.setAttribute('aria-label',name);el.innerHTML='<span>'+(id===4?icon('peak'):'')+name+'<b hidden></b></span><i></i>';el.onclick=()=>selectPlace(id);$('pins').append(el);$('location').add(new Option(name,id));
 return {name,x,z,el,h:ground(x,z)}
});
$('location').options[11].hidden=true;
const points=[0,1,2,3,12].map(i=>places[i]);let cable=false,background=0;
let loc=0,agl=0,dec=true,t=0,playing=false,speed=1,profile=[],surface=[],maxT=13,windTime=0;
const source=document.createElement('canvas');source.width=W;source.height=H;
const ct=source.getContext('2d',{willReadFrequently:true});ct.drawImage(urban.image,0,0);
const pixels=ct.getImageData(0,0,W,H).data;
function urbanFactor(x,z){
 const j=4*(clamp(Math.floor((x/X+.5)*W),0,W-1)+W*clamp(Math.floor((z/Z+.5)*H),0,H-1));
 return .36+(.44*pixels[j]+.14*pixels[j+1]+.12*pixels[j+2])/255;
}
function pAt(h){
 for(let i=1;i<8;i++)if(h<=airZ[i])return mix(profile[i-1],profile[i],clamp((h-airZ[i-1])/(airZ[i]-airZ[i-1]),0,1));
 return profile[7];
}
function factor(x,z){
 if(!dec)return urbanFactor(x,z);
 let a=0,b=0;
 for(let i=0;i<5;i++){if(!Number.isFinite(surface[i]))continue;const l=points[i],dist=(x-l.x)**2+(z-l.z)**2;if(dist<1)return surface[i];a+=surface[i]/dist;b+=1/dist}
 return b?a/b:0;
}
function val(p,h=p.h){return background+pAt(h)*factor(p.x,p.z)}
const palette=['#7ae2de','#ebd478','#ffa046','#ff765c','#ff709f'];
const color=v=>palette[v<12?0:v<38?1:v<95?2:v<210?3:4];
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,10,100000),ray=new T.Raycaster();
let width,height,span,tilt,bearing,zoom,cx,cz,ex=2.5,mobile=false,dirty=true,renderer,mesh,drawFallback;
noise.wrapS=noise.wrapT=T.RepeatWrapping;relief.anisotropy=4;
const uni={advection:new T.Vector2(),tint:0,ratio:1,groundOnly:0,regional:0,ascent:0,relief,urban,noise,clipAt:0,stretch:ex,clock:0,dir:new T.Vector3(),recent:1,profile:new Float32Array(8),pos:points.map(l=>new T.Vector2(l.x,l.z)),amps:new Float32Array(5),smog:1,bounds:new T.Vector2(X,Z)};
const uniforms=Object.fromEntries(Object.entries(uni).map(([k,value])=>[k,{value}]));
// Keep the detailed elevation grid on disk. Adapt mesh density to the visible scale.
const levels=new Map();
function terrain(step){
 if(levels.has(step))return levels.get(step);
 const nx=Math.ceil((W-1)/step),ny=Math.ceil((H-1)/step);
 const xyz=new Float32Array((nx+1)*(ny+1)*3),ix=new Uint32Array(nx*ny*6);
 let q=0,m=0;
 for(let r=0;r<=ny;r++)for(let c=0;c<=nx;c++){
  const x=Math.min(c*step,W-1),z=Math.min(r*step,H-1);
  xyz[q++]=x*d-X/2;xyz[q++]=dem[z*W+x]-500;xyz[q++]=z*d-Z/2;
  if(r<ny&&c<nx){
   const a=r*(nx+1)+c,b=a+nx+1;
   ix[m++]=a;ix[m++]=b;ix[m++]=a+1;ix[m++]=a+1;ix[m++]=b;ix[m++]=b+1;
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setIndex(new T.BufferAttribute(ix,1));
 levels.set(step,g);return g
}
const geometry=terrain(3);
const mat=new T.ShaderMaterial({uniforms,vertexShader:`
varying vec3 wp;
void main(){vec4 v=modelMatrix*vec4(position,1.);wp=v.xyz;gl_Position=projectionMatrix*viewMatrix*v;}`,
fragmentShader:`
varying vec3 wp;
uniform sampler2D relief,urban,noise;
uniform float regional,ascent,clipAt,stretch,clock,recent,smog,profile[8];
uniform vec2 pos[5],bounds,advection;
uniform float amps[5],ratio,groundOnly,tint;
uniform vec3 dir;
vec2 uvAt(vec2 x){return vec2(.5)+x/bounds*vec2(1.,-1.);}
float density(float y){
 float p=profile[0];
 p+= (profile[1]-profile[0])*clamp((y-585.)/75.,0.,1.);
 p+= (profile[2]-profile[1])*clamp((y-660.)/50.,0.,1.);
 p+= (profile[3]-profile[2])*clamp((y-710.)/100.,0.,1.);
 p+= (profile[4]-profile[3])*clamp((y-810.)/85.,0.,1.);
 p+= (profile[5]-profile[4])*clamp((y-895.)/105.,0.,1.);
 p+= (profile[6]-profile[5])*clamp((y-1000.)/90.,0.,1.);
 p+= (profile[7]-profile[6])*clamp((y-1090.)/75.,0.,1.);
 return p;
}
vec3 ramp(float p){
 vec3 c=mix(vec3(.38,.86,.85),vec3(.94,.82,.44),smoothstep(0.,25.,p));
 c=mix(c,vec3(1.,.59,.22),smoothstep(25.,75.,p));
 c=mix(c,vec3(1.,.335,.245),smoothstep(75.,150.,p));
 return mix(c,vec3(.86,.19,.43),smoothstep(150.,300.,p));
}
float basin(vec2 p){return 1.-smoothstep(2800.,5300.,length(max(vec2(0.),abs(p)-vec2(5400.,1800.))));}
float spatial(vec2 p,vec3 built){
 if(recent<.5)return .36+dot(built,vec3(.44,.14,.12));
 float total=0.,div=0.;
 for(int j=0;j<5;j++){if(amps[j]>=0.){vec2 q=p-pos[j];float w=1./max(dot(q,q),1.);total+=w*amps[j];div+=w;}}
 return total/max(div,1.e-15);
}
void main(){
 vec2 uv=uvAt(wp.xz);
 vec3 base=texture2D(relief,uv).rgb;
 float ground=wp.y/stretch+500.;
 float start=ascent>.5?ground:max(ground,clipAt);
 float stepY=(1165.-start)/12.;
 vec3 col=base;
 if(groundOnly>.5 && smog>.5){
 float v=spatial(wp.xz,vec3(0.))*ratio;
 col=mix(base,ramp(v),basin(wp.xz)*(.13+.47*min(1.,v/80.))*(.23+.77*texture2D(urban,uv).r)*(1.-smoothstep(700.,800.,ground)));
 }else if(stepY>0. && smog>.5){
  vec2 flow=advection;
  for(int i=0;i<12;i++){
   float y=start+(float(i)+.5)*stepY;
   vec2 p=wp.xz+(y-ground)*stretch*dir.xz/dir.y;
   vec3 built=texture2D(urban,uvAt(p)).rgb;
   vec3 tex=texture2D(noise,(p-flow+y*vec2(.7,-.55))/6500.).rgb;
   float fine=texture2D(noise,(p+flow*.4+tex.gb*120.)/1580.).r;
   float billow=max(.04,.26+tex.r*.95+fine*.55);
   float source=clamp(built.r*1.32+built.g*.2+built.b*.1,0.,1.);
   float pm=regional+density(y)*spatial(p,built);
   float alpha=basin(p)*(1.-exp(-stepY*.00020*pow(max(0.,pm),.64)*billow*(.24+.76*source)/max(.48,dir.y)));
   vec3 smoke=ramp(pm)*(.84+tex.g*.32)+vec3(.14,.13,.11)*fine;
   col=mix(col,mix(smoke,mix(vec3(.55,.53,.5),vec3(.94,.92,.87),clamp(tex.g*.42+.25+fine*.2,0.,1.)),tint),alpha);
  }
 }
 if(clipAt>0.)col=mix(col,vec3(.37,.99,.91),.74*(1.-smoothstep(1.2,2.8+fwidth(ground)*1.25,abs(ground-clipAt))));
 float edge=smoothstep(0.,.05,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
 gl_FragColor=vec4(mix(vec3(.047,.094,.141),col,edge),1.);
}`});
mesh=new T.Mesh(geometry,mat);scene.add(mesh);
try{const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
if(!context)throw Error('Softverski prikaz');
renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'high-performance'});renderer.setClearColor(0x0c1824)}
catch(e){drawFallback=(await import('./software.js')).fallback(canvas,dem,relief.image,urbanFactor,val,()=>({cam,ex,X,Z,d,cable,k,layer:relief.image,driftX,driftZ,ratio:300/scales[k],natural:$('natural').checked,agl:cable?1:agl,cut:cutLevel(),windTime,dec,smog:uniforms.smog.value>.5,width,height}))}
$('buildrow').hidden=!renderer;
if(renderer)loadBuildings().catch(()=>{$('buildrow').hidden=true});
async function loadBuildings(){
 const bytes=new Uint16Array(await (await fetch('objects.bin')).arrayBuffer()),vertices=[],colors=[],indices=[];
 for(let ptr=0;ptr<bytes.length;){
  const h=bytes[ptr++],n=bytes[ptr++],poly=[];let alt=0;
  for(let i=0;i<n;i++){const x=(bytes[ptr++]+16384)*13.78432833/32-X*.5,z=(bytes[ptr++]+16384)*13.78432833/32-Z*.5;poly.push(new T.Vector2(x,z));alt+=ground(x,z)-500}
  const floor=alt/n,id=vertices.length/3;
  for(const pt of poly){vertices.push(pt.x,floor+h,pt.y);colors.push(1,1,1)}
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(poly,[]))indices.push(id+a,id+b,id+c);
  for(let i=0;i<n;i++){
   const a=poly[i],b=poly[(i+1)%n],j=vertices.length/3,l=.54+.16*(b.x-a.x-a.y+b.y)/Math.max(.01,a.distanceTo(b));
   vertices.push(a.x,floor-9,a.y,b.x,floor-9,b.y,a.x,floor+h,a.y,b.x,floor+h,b.y);
   for(let q=0;q<4;q++)colors.push(l,l,l);
   indices.push(j,j+1,j+2,j+1,j+2,j+3)
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('tone',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
 const bmat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:'attribute vec3 tone; varying vec3 shade; '+mat.vertexShader.replace('wp=v.xyz;', 'wp=v.xyz;shade=tone;'),fragmentShader:'varying vec3 shade; '+mat.fragmentShader.replace('vec3 base=texture2D(relief,uv).rgb;', 'vec3 base=(texture2D(relief,uv).rgb*.72+vec3(.26,.25,.23))*shade;')});
 objects=new T.Mesh(g,bmat);scene.add(objects);position()
}
$('sat').onchange=async()=>{if(!$('sat').checked&&!classic){classic=await loader.loadAsync('relief.webp');classic.anisotropy=4}relief=$('sat').checked?aerial:classic;uniforms.relief.value=relief;dirty=true};
$('build').onchange=position;$('numbers').onchange=placeLabels;$('natural').onchange=()=>update();
// Use the same controls and state in the desktop view and the phone menu.
const drawer=$('phoneMenu'),mobileLayout=matchMedia('(max-width:900px)');
const mobileGroups=[
 [document.querySelector('nav'),'menuLinks'],[$('headline'),'menuWhen'],
 [$('controls'),'menuTools'],[$('scenario'),'menuProfile'],[$('health'),'menuProfile'],
 [$('key'),'menuProfile'],[$('relief'),'menuTools']
].map(([element,id])=>{
 const marker=document.createComment(id);element.before(marker);return {element,marker,id}
});
function setPhoneLayout(){
 if(drawer.open)drawer.close();
 for(const {element,id,marker} of mobileGroups){
  if(mobileLayout.matches)$(id).append(element);else marker.after(element)
 }
 document.body.classList.remove('showTime');
 $('phoneTime').setAttribute('aria-expanded','false');
 $('layers').hidden=true;
}
setPhoneLayout();
mobileLayout.addEventListener('change',()=>{setPhoneLayout();resize();ticks();update()});
$('menuToggle').onclick=()=>{playback(false);drawer.showModal();drawer.scrollTop=0};
$('doneMenu').onclick=()=>drawer.close();
drawer.onclick=e=>{if(e.target===drawer&&e.clientX<drawer.getBoundingClientRect().left)drawer.close()};
drawer.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(button&&['home','wide','north','recent','historic','live'].includes(button.id))drawer.close()
});
$('phoneTime').onclick=()=>{
 const visible=document.body.classList.toggle('showTime');
 $('phoneTime').setAttribute('aria-expanded',String(visible));resize();ticks()
};
$('phonePlay').onclick=()=>$('play').click();
function phoneClock(){
 if(!mobile)return;
 const a=Math.floor(t);
 const date=dec?stamp(dayOf(day)):winter[a][0]+'.1.2020.';
 const clock=dec?pad(a)+':'+pad(Math.floor(t*60)%60):winter[a][1];
 $('shortDay').textContent=date;
 $('shortTime').textContent=clock;
 $('phoneTime').setAttribute('aria-label','Vremenska traka · '+date+' '+clock);
 $('phoneTime').title=$('date').textContent+' · '+$('descr').textContent;
 $('phoneTime').classList.toggle('delayed',dec&&day+t===last&&['old','error'].includes(liveStatus));
}
function resize(){
 width=canvas.clientWidth;height=canvas.clientHeight;mobile=mobileLayout.matches;
 if(renderer){renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2700000/(width*height))));renderer.setSize(width,height,false)}
 position();
}
function reset(){
 [cx,cz]=geo(18.382,43.848);bearing=-.19;tilt=.69;zoom=.93;$('flat').checked=false;position()
}
function position(){
 $('wide').textContent=zoom<.8?'Fokus na Sarajevo':'Šira karta';
 $('wide').setAttribute('aria-pressed',zoom<.8);$('wide').hidden=cable;
 const panel=mobile?0:Math.min(358,width*.31);
 span=(mobile?(width>height*1.6?21100:14900):15400)*width/(width-panel)/zoom;
 const sy=span*height/width,offset=panel/width*.5*span,dy=(mobile?Math.max(0,Math.min(23,height*.055)):22)*span/width;
 cam.left=-span/2+offset;cam.right=span/2+offset;cam.top=sy/2-dy;cam.bottom=-sy/2-dy;
 const target=new T.Vector3(cx,130,cz),dir=uni.dir;
 dir.set(Math.sin(bearing)*Math.cos(tilt),Math.sin(tilt),Math.cos(bearing)*Math.cos(tilt));
 cam.position.copy(target).addScaledVector(dir,40000);cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 $('compass').style.transform='rotate('+bearing+'rad)';if(objects){objects.scale.y=ex;objects.visible=$('build').checked&&zoom>1.15}mesh.geometry=terrain(zoom<.82?4:zoom<1.35?3:zoom<2.8?2:1);mesh.scale.y=ex;mesh.updateMatrixWorld();uniforms.stretch.value=ex;dirty=true;placeLabels()
}
function project(x,y,z){const p=new T.Vector3(x,(y-500)*ex,z).project(cam);return [(p.x+1)*width/2,(1-p.y)*height/2]}
const route=document.createElementNS('http://www.w3.org/2000/svg','svg');
route.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
$('pins').prepend(route);
function cabin(delta){
 const f=clamp(delta/580,0,1),lo=places[10],hi=places[4];
 return {x:mix(lo.x,hi.x,f),z:mix(lo.z,hi.z,f),h:585+delta}
}
function cutLevel(){return cable?585+agl:places[loc].h+agl}
function cableValue(delta){return dec?val(cabin(delta)):pAt(585+delta)}
function placeLabels(){
 route.innerHTML='';
 if(cable){
  function point(delta){const p=cabin(delta);return project(p.x,p.h,p.z)}
  const [a,b]=point(0),[x,y]=point(580),[u,v]=point(agl);
  route.innerHTML='<path d="M'+a+' '+b+' L'+x+' '+y+'" stroke="#091929" stroke-width="5"/><path d="M'+a+' '+b+' L'+x+' '+y+'" stroke="#ebf7fc" stroke-width="2" stroke-dasharray="4 3"/><path d="M'+a+' '+b+' L'+u+' '+v+'" stroke="#72feeb" stroke-width="3"/><circle cx="'+u+'" cy="'+v+'" r="7" fill="#0c2b35" stroke="#8dffef" stroke-width="3"/>';
 }

 const used=mobile?[]:[[0,height*.48-114,Math.max(width*.031,22)+50,height*.48+165],[0,height-200,275,height-110],[0,0,335,210],[0,210,160,262]];
 const order=[...new Set([loc,...(cable?[10]:[]),...(mobile?[0,1,3,2,12,4,5]:[4,1,0,k?12:5,3,2]),6,8,7,9,10,5,12,15,14,13,20,19,17,18,21,23,24,16,22])];
 for(const i of order){
  const p=places[i],el=p.el,active=loc===i;
  el.classList.toggle('active',active);
  const [x,y]=project(p.x,p.h,p.z);
  const j=points.indexOf(p),f=t-Math.floor(t),at=day+Math.floor(t);
  const reading=j>=0&&dec?read(at,j,k):NaN;
  let value=reading;
  if(f&&isFinite(reading))value=mix(reading,read(at+1,j,k),f);
  const estimate=!!f||!!agl;
  if(agl&&dec&&!k&&isFinite(value))value=p.h+agl<=1165&&available>=2?val(p,p.h+agl):NaN;
  const badge=el.querySelector('b'),hasValue=dec&&isFinite(value)&&$('numbers').checked;
  const skip=(!active&&zoom<.8&&[6,15].includes(i))||(!active&&i>12&&((zoom>.83&&[13,14,17,18,19,20].includes(i))||(zoom<1.25&&[16,21,22,23,24].includes(i))))||(cable&&![4,5,10].includes(i))||(!active&&!(cable&&i===10)&&(mobile&&zoom<1.35&&!hasValue&&![0,1,4,k?12:5,...(zoom<.84?[14,13,20]:[])].includes(i)||zoom<1.3&&!(mobile&&hasValue)&&[7,9,10,k?5:12].includes(i)))||x<4||x>width-4||y<6||y>height-10;
  if(skip){el.hidden=true;continue}
  badge.hidden=!hasValue;
  const label=hasValue?(estimate?'≈':'')+formatted(value):'';
  if(hasValue){badge.textContent=label;badge.style.color=color(value*300/scales[k])}
  el.setAttribute('aria-label',p.name+(hasValue?', '+(estimate?'procjena ':'')+formatted(value)+' '+units(k):''));
  const w=(hasValue?label.length*(mobile?7.1:8)+13:0)+p.name.length*(mobile?7.3:8)+(mobile?14:22)+(i===4?24:0);
  const stem=active&&!cable?Math.max(21,y-project(p.x,p.h+agl,p.z)[1]+12):mobile?14:25;
  let chosen;
  for(const [down,len] of [[i===4,stem],[i!==4,stem],[false,stem+43],[true,stem+43],...(mobile?[[false,stem+84],[true,stem+84],[false,stem+123],[true,stem+123]]:[])]){
   const l=clamp(x,w/2+4,width-w/2-4),top=y+(down?len:-len-(mobile?25:32)),rect=[l-w/2-4,top-4,l+w/2+4,top+36];
   if(top<4||rect[3]>height-(mobile?2:114)||used.some(r=>r[0]<rect[2]&&r[2]>rect[0]&&r[1]<rect[3]&&r[3]>rect[1]))continue;
   if(!mobile&&rect[2]>width-Math.max(350,width*.031+320)&&top<510)continue;
   chosen={down,len,rect,l};break;
  }
  if(!chosen){el.hidden=true;continue}
  used.push(chosen.rect);el.hidden=false;el.classList.toggle('down',chosen.down);
  el.style.cssText='left:'+x+'px;top:'+y+'px;--stem:'+chosen.len+'px';el.firstChild.style.transform='translateX('+(chosen.l-x)+'px)';
 }
 if(loc!==11)places[11].el.hidden=true;
}
function focus(p){cx=p.x;cz=p.z;position()}
function selectPlace(id,viaMenu=false){
 const p=places[id];loc=id;$('location').value=id;
 const leaving=cable&&id!==4;
 cable=id===4&&k===0;uniforms.ascent.value=+cable;
 if(leaving&&id!==11)reset();$('wide').hidden=cable;
 $('meters').previousElementSibling.textContent=cable?'Od Bistrika':'Iznad tla';
 $('height').max=cable?580:600;
 $('height').setAttribute('aria-label',cable?'Uspon od donje stanice žičare u metrima':'Visina iznad odabrane lokacije u metrima');
 $('presets').lastChild.textContent=cable?'580':'600';
 if(cable){
  const mid=cabin(290);cx=mid.x;cz=mid.z;
  bearing=-1.01;tilt=.69;zoom=mobile?3.15:2.5;
  $('flat').checked=false;position()
 }
 
 if(id===11)$('location').options[11].hidden=false;
 setAgl(cable?580:0);
 update();if(cable)return;
 const [x,y]=project(p.x,p.h,p.z);
 if(viaMenu&&id>=13&&[13,14,17,18,19,20].includes(id)){zoom=.74;focus(p);return}
 if(viaMenu||x<40||x>width-(mobile?40:365)||y<(mobile?42:110)||y>height-(mobile?42:130))focus(p);
}
function pick(e){
 const b=canvas.getBoundingClientRect();
 ray.setFromCamera(new T.Vector2((e.clientX-b.left)/width*2-1,1-(e.clientY-b.top)/height*2),cam);
 const hit=ray.intersectObject(mesh)[0];
 if(hit){let {x,z}=hit.point;Object.assign(places[11],{x,z,h:ground(x,z)});selectPlace(11)}
}
function scale(v){zoom=clamp(zoom*v,.49,6);position()}
function pan(dx,dy){let a=dx*span/width,b=dy*span/width/Math.sin(tilt);
 cx=clamp(cx-a*Math.cos(bearing)-b*Math.sin(bearing),-X*.43,X*.43);cz=clamp(cz+a*Math.sin(bearing)-b*Math.cos(bearing),-Z*.42,Z*.42)}
const pointers=new Map();let moved=false,origin;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);origin=e;moved=pointers.size>1;$('layers').hidden=true};
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return;
 if(!moved&&Math.hypot(e.clientX-origin.clientX,e.clientY-origin.clientY)<4)return;
 moved=true;
 const dx=e.clientX-p.clientX,dy=e.clientY-p.clientY;pointers.set(e.pointerId,e);
 if(pointers.size===2){
  const other=[...pointers.values()].find(k=>k!==e),dist=a=>Math.max(5,Math.hypot(other.clientX-a.clientX,other.clientY-a.clientY));
  pan(dx*.5,dy*.5);scale(dist(e)/dist(p))
 }else if(e.shiftKey||e.buttons===2)pan(dx,dy);
 else {bearing-=dx*.005;tilt=clamp(tilt+dy*.005,.18,1.565);$('flat').checked=tilt>1.55}
 position()
};
canvas.onpointerup=e=>{pointers.delete(e.pointerId);if(!moved&&e.button===0)pick(e)};
canvas.onpointercancel=e=>pointers.delete(e.pointerId);canvas.oncontextmenu=e=>e.preventDefault();
canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-clamp(e.deltaY,-120,120)*.0018))};
canvas.onkeydown=e=>{if(e.key==='+'||e.key==='=')scale(1.2);if(e.key==='-')scale(.83);if(e.key.startsWith('Arrow')){e.preventDefault();bearing+=({ArrowRight:.1,ArrowLeft:-.1}[e.key]||0);tilt=clamp(tilt+({ArrowUp:.08,ArrowDown:-.08}[e.key]||0),.18,1.565);position()}};
$('north').onclick=()=>{bearing=0;position()};$('plus').onclick=()=>scale(1.3);$('minus').onclick=()=>scale(1/1.3);$('home').onclick=()=>{if(cable||loc>=13)selectPlace(0);reset()};
$('settings').onclick=()=>$('layers').hidden=!$('layers').hidden;
$('names').onchange=e=>$('pins').hidden=!e.target.checked;
$('fog').onchange=()=>update();
$('flat').onchange=e=>{tilt=e.target.checked?1.565:.69;position()};
$('exag').onchange=e=>{ex=e.target.checked?2.5:1;$('relief').textContent='Reljef '+String(ex).replace('.',',')+'×';position()};
$('location').onchange=e=>selectPlace(+e.target.value,true);
$('collapse').onclick=()=>$('collapse').closest('aside').classList.toggle('mini');
const hour=i=>String(i%24).padStart(2,'0')+':00';
const presets=[0,100,200,300,400,500,600];
function setAgl(h){
 const max=cable?580:600;agl=clamp(Math.round(h/5)*5,0,max);$('height').value=agl;$('height').style.setProperty('--fill',agl/max*100+'%');
 uniforms.clipAt.value=agl||cable?cutLevel():0;
 [...$('presets').children].forEach((b,i)=>b.classList.toggle('on',Math.min(presets[i],max)===agl));if(profile.length)readout();placeLabels();dirty=true;
}
presets.forEach(n=>{const b=document.createElement('button');b.textContent=n?n+'':'0 m';b.onclick=()=>setAgl(n);$('presets').append(b)});
$('height').oninput=e=>setAgl(+e.target.value);
function setByChart(e){const r=$('plot').getBoundingClientRect();setAgl((cable?580:600)*(e.clientX-r.left)/r.width)}
$('plot').onpointerdown=e=>{$('plot').setPointerCapture(e.pointerId);setByChart(e)};
$('plot').onpointermove=e=>{if(e.buttons)setByChart(e)};
const pointIndex=()=>points.indexOf(places[loc]),atHour=()=>day+Math.floor(t);
function exposure(){
 const j=pointIndex();
 if(!dec||j<0||!guid[k]||agl)return '';
 const s=mean(atHour(),24,j,k);
 return s.n===24?'24 h · '+formatted(s.avg)+' '+units(k)+'   /   SZO '+guid[k]:'Prosjek za 24 h · '+s.n+'/24 sata'
}
function readout(){
 const p=cable?cabin(0):places[loc],h=p.h+agl,range=cable?580:600;
 const j=pointIndex(),direct=dec&&j>=0&&!agl&&Number.isInteger(t);
 const outside=!cable&&!direct&&Math.hypot(Math.max(0,Math.abs(p.x)-5400),Math.max(0,Math.abs(p.z)-1800))>=5300;
 const over=outside||(k?h>800:h>1165);
 const v=direct?read(day+t,j,k):over||available<2?NaN:cable?cableValue(agl):val(p,h);
 const valid=isFinite(v),base=cable?cableValue(0):val(p);
 const ref=agl||cable?base:dec?read(atHour(),0,k):val(places[0]);
 $('meters').innerHTML=k?h+' <em>m</em>':(agl?'+':'')+agl+' <em>m</em>';
 $('meters').previousElementSibling.textContent=k?'Nadmorska visina':cable?'Od Bistrika':'Iznad tla';
 $('asl').textContent=k?'Prizemni sloj':group(h)+' m n. v.';
 $('pm').innerHTML=valid?(direct?'':'≈')+formatted(v)+' <em>'+units(k)+'</em>':'—';
 $('pm').style.color=valid?color(v*300/scales[k]):'#bccddc';
 $('pm').previousElementSibling.textContent=direct&&valid&&k!==8?'Izmjereno':valid?'Procjena':'Nema podataka';
 const pct=Math.round((v/ref-1)*1000)/10;
 $('change').textContent=!valid?outside?'Izvan obuhvata':over?'Iznad profila':'Bez očitanja':direct?raw(day+t,j,k)?'Privremeno':k===8?'Razlika mjerenja':'Validirano':isFinite(pct)&&ref>0?(pct>0?'+':'')+fmt(pct,Number.isInteger(pct)?0:1)+'% '+(cable?'prema Bistriku':agl?'prema tlu':'prema Otoci'):'Model';
 $('avg').textContent=exposure()||'Utjecaj na zdravlje';
 $('reading').textContent=outside?'Nema dovoljno bliskih stanica za procjenu.':over?k?'Procjena za ovu materiju ograničena je na grad do 800 m.':'Najviši senzor je na oko 1.165 m.':!valid&&direct?'Stanica nema očitanje za ovaj sat. Izaberi drugu lokaciju ili materiju.':available<2?'Nema dovoljno stanica za prostorni prikaz.':k?full[k]+' · Dostupan je samo prikaz pri tlu.':cable?(dec?'Simulirani uspon. Na planini nema istovremenog mjerenja.':'Pomjeri klizač za uspon od Bistrika do Vidikovca.'):'Podigni klizač da sakriješ zrak ispod odabrane visine.';
 $('profile').hidden=outside||!!k||available<2;
 if(outside||k||available<2)return;
 const samples=Array.from({length:range/10+1},(_,i)=>i*10).filter(x=>x+p.h<=1165);
 if(p.h<=1165&&p.h+range>1165)samples.push(1165-p.h);
 const estimate=x=>cable?cableValue(x):val(p,p.h+x);
 const top=Math.max(1,...samples.map(estimate)),py=x=>89-77*estimate(x)/top;
 const pts=samples.map(x=>x*280/range+','+py(x)).join(' '),xx=agl*280/range;
 $('plot').innerHTML='<defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#7be5d4" stop-opacity=".32"/><stop offset="1" stop-color="#7be5d4" stop-opacity=".01"/></linearGradient></defs>'+[15,51,88].map(y=>'<path d="M0 '+y+'H280" stroke="#415161" stroke-dasharray="3 5"/>').join('')+(pts?'<polygon points="0,95 '+pts+' '+samples.at(-1)*280/range+',95" fill="url(#a)"/><polyline points="'+pts+'" stroke="#80e5d5" stroke-width="2.3" fill="none"/>':'')+(over?'':'<path d="M'+xx+' '+py(agl)+'V96" stroke="#f4fffc" stroke-dasharray="3 3"/><circle cx="'+xx+'" cy="'+py(agl)+'" r="4.3" fill="#80e5d5" stroke="#fff" stroke-width="1.5"/>');
 $('plot').setAttribute('aria-label','Procijenjena koncentracija u odnosu na visinu. '+(over?'Iznad raspona mjerenja':formatted(v)+' mikrograma po kubnom metru na '+h+' metara nadmorske visine.'));
}
function update(){

 const a=Math.floor(t),b=Math.min(a+1,maxT),f=t-a,now=day+a;
 if(dec){
  const values=points.map((p,i)=>{const lo=read(now,i,k),hi=read(day+b,i,k);return !f?lo:isFinite(lo)&&isFinite(hi)?mix(lo,hi,f):NaN});
  const finite=values.filter(Number.isFinite);
  available=finite.length;
  const reg=read(now,5,0),next=read(day+b,5,0);
  background=k?0:Math.min(...finite,(f?mix(reg,next,f):reg)||0);
  const shape=+$('shape').value;
  profile=k||shape===1?airZ.map(()=>1):winter[shape][3].map(v=>v/winter[shape][3][0]);
  surface=points.map((p,i)=>(values[i]-background)/pAt(p.h));

  uni.amps.set(surface.map(v=>isFinite(v)?v:-1));
  const m=Math.floor(t*60),time=pad(Math.floor(m/60))+':'+pad(m%60);
  $('date').innerHTML=stamp(dayOf(day))+' <span>· '+time+'</span>';
  $('descr').textContent=(f?'Prijelaz':available+' / 5 stanica')+' · '+(available===0&&!k?'Probaj PM₁₀':available<2?'Bez prostorne procjene':k?'Prizemni prikaz':cable?'Uspon je procjena':'Visine su procjena');
  const w=weather(now);liveLabel();
  $('wx').innerHTML='<div>'+[w.windText,w.temp!=null?fmt(w.temp,0)+' °C':'',w.hum].filter(Boolean).join(' · ')+'</div>'+(w.desc?'<div>Aerodrom · '+w.desc+'</div>':'');
  const angle=(w.angle??0)*Math.PI/180;
  windX=w.angle==null?0:-Math.sin(angle)*w.wind*35;windZ=w.angle==null?0:Math.cos(angle)*w.wind*35;
 }else{
  available=8;background=0;
  profile=winter[a][3].map((v,i)=>mix(v,winter[b][3][i],f));
  $('date').innerHTML=f?winter[a][0]+'. – '+winter[b][0]+'. 1. 2020.':winter[a][0]+'. 1. 2020. <span>· '+winter[a][1]+'</span>';
  $('descr').textContent=f?'Prijelaz između profila':winter[a][2];
  $('wx').textContent='Žičara · 8 mjernih visina';windX=10;windZ=-6;
 }
 uni.profile.set(profile);uniforms.regional.value=background;uniforms.recent.value=+dec;
 uniforms.ratio.value=300/scales[k];uniforms.groundOnly.value=k?1:0;
 uniforms.smog.value=available>=2&&$('fog').checked?1:0;
 uniforms.tint.value=!k&&$('natural').checked?1:0;
 $('key').hidden=!uniforms.smog.value;
 document.querySelector('.keyTitle').innerHTML=names[k]+' <span>'+units(k)+'</span>';
 const scale=[0,25,75,150,300].map(n=>n/300*scales[k]);
 document.querySelector('.num').innerHTML=scale.map((n,i)=>'<span>'+fmt(n,Number.isInteger(n)?0:1)+(i===4?'+':'')+'</span>').join('');
 $('key').classList.toggle('natural',!!uniforms.tint.value);
 $('time').value=t*1000;$('elapsed').style.width=t/(maxT||1)*100+'%';
 document.querySelectorAll('.tick').forEach(e=>{e.classList.toggle('past',t>=+e.dataset.n);e.classList.toggle('on',Math.abs(t-Number(e.dataset.n))<.45)});
 readout();phoneClock();placeLabels();dirty=true
}
let request=0,stopAt=Infinity,hold=0;
function playback(flag){
 if(!flag)stopAt=Infinity;
 playing=flag;
 $('phonePlay').innerHTML=icon(playing?'pause':'play');
 $('phonePlay').setAttribute('aria-label',playing?'Pauziraj':'Pokreni animaciju');
 $('play').innerHTML=icon(playing?'pause':'play');$('play').title=playing?'Pauziraj':'Pokreni animaciju';$('play').setAttribute('aria-label',$('play').title)
}
function jump(n){playback(false);t=clamp(n,0,maxT);hold=0;update()}
function ticks(){
 $('ticks').replaceChildren();
 const n=dec?Math.min(maxT,mobile?4:width>1180?(maxT===13?13:12):8):5;
 for(const v of Array.from({length:n+1},(_,i)=>Math.round(i*maxT/(n||1)))){const el=document.createElement('button');el.className='tick';el.dataset.n=v;el.style.left=v/(maxT||1)*100+'%';el.textContent=dec?hour(v):winter[v][0]+(mobile?'.':'. jan');el.onclick=()=>jump(v);$('ticks').append(el)}
}
function mode(recent,index=0){
 dec=recent;maxT=dec?Math.min(23,last-day):5;$('time').max=maxT*1000;$('phonePlay').disabled=$('play').disabled=!maxT;
 $('cal').hidden=!dec;$('species').disabled=!dec;
 if(!dec)k=0;
 $('species').value=k;
 $('scenario').hidden=!dec||!!k;
 $('naturalrow').hidden=!!k;
 $('presets').hidden=!!k;document.querySelector('.slider').hidden=!!k;
 $('recent').classList.toggle('on',dec);$('historic').classList.toggle('on',!dec);
 $('day').value=dayOf(day);$('dayText').textContent=stamp(dayOf(day));$('prev').disabled=day<=begin;$('next').disabled=day+24>last;
 ticks();jump(index)
}
async function go(i,kind=k,place=loc){
 const seq=++request;
 playback(false);i=clamp(Math.round(i),begin,last);
 $('status').hidden=false;$('status').textContent='Učitavam mjerenja…';
 try{await preload(i);if(dayOf(i)>=dayOf(cutoff)&&last>cutoff&&dayOf(i)!==dayOf(last)){try{await refresh(dayOf(i))}catch{note('Nisu dostupne dopune za ovaj dan. Prikazani su samo učitani podaci.')}}if(seq!==request)return;
  k=kind;day=i-i%24;mode(true,i-day);
  if(place!==loc||cable&&k!==0||place===4&&!k&&!cable)selectPlace(place);else setAgl(k?0:agl);
  $('status').hidden=true;
 }catch(e){$('status').textContent='Podaci nisu učitani. Pokušaj ponovo.';console.error(e)}
}
names.forEach((n,i)=>{const opt=new Option(n,i);opt.title=full[i];$('species').add(opt)});
$('species').onchange=e=>{
 const kind=+e.target.value,i=atHour(),j=pointIndex(),can=points.map((p,id)=>isFinite(read(i,id,kind)));
 let target=loc;
 if((j>=0&&!can[j]||can.filter(Boolean).length===1||cable)&&can.some(Boolean))target=places.indexOf(points[can.indexOf(true)]);
 go(i,kind,target)
};
$('prev').onclick=()=>go(atHour()-24);$('next').onclick=()=>go(atHour()+24);
$('day').onchange=e=>{if(e.target.value&&e.target.validity.valid)go(Date.parse(e.target.value)/36e5+Math.floor(t))};
$('recent').onclick=()=>go(dec?last:day+Math.min(8,last-day),k,dec?loc:0);
$('historic').onclick=()=>{++request;$('status').hidden=true;mode(false);selectPlace(4)};$('shape').onchange=()=>{update();note(({2:'Plitka · koncentracija opada ranije na usponu.',3:'Duboka · zagađen sloj seže više.',1:'Izmiješan · ista koncentracija po visini.'})[$('shape').value])};
$('time').oninput=e=>jump(+e.target.value/1000);$('time').onchange=()=>jump(Math.round(t));
$('play').onclick=()=>{if(!maxT)return;if(t===maxT){t=0;update();hold=1}playback(!playing)};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=String(speed).replace('.',',')+'×'};
function dialog(which){
 if(drawer.open)drawer.close();
 ['stations','annual','method','measures'].forEach((id,i)=>{$(id).hidden=i!==which;$('tab'+i).classList.toggle('on',i===which)});
 if(which===0)archive();
 if(which===3)startComparison();if(which===1)health();if(which===2)profileCompare();
 if(!$('details').open)$('details').showModal();$('details').scrollTop=0;playback(false)
}
for(let i=0;i<4;i++)$('tab'+i).onclick=()=>dialog(i);
$('season').onclick=()=>dialog(0);$('info').onclick=()=>dialog(2);$('advice').onclick=()=>dialog(3);$('health').onclick=()=>dialog(1);
$('close').onclick=()=>$('details').close();$('details').onclick=e=>{if(e.target===$('details'))$('details').close()};
const table=(id,head,rows)=>$(id).innerHTML='<table><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
table('sourceTable',['Jan.',...airZ],winter.map(r=>[r[0]+'. · '+r[1],...r[3].map(x=>String(x).replace('.',','))]));
function example(date,hr,s=0,p=0){$('details').close();reset();return go(Date.parse(date)/36e5+hr,s,p).then(()=>setAgl(0))}
const episodes=[['Jutro 17. 12. 2026.','2026-12-17',8],['17. 12. u 13 h','2026-12-17',13],['Večer prije','2026-12-16',18,0,3],['Vjetar i čišći zrak','2024-01-17',10],['Gusti smog','2024-12-18',21],['Snijeg i zagađenje','2024-01-23',21],['Ljetni ozon','2025-07-15',15,3],['PM₁₀ iz 2014.','2014-01-01',0,1]];
for(const [name,...args] of episodes){const el=document.createElement('button');el.textContent=name;el.onclick=()=>example(...args);$('events').append(el)}
const dataCell=(i,j,l)=>fmt(read(i,j,l),l>=5?2:1)+(raw(i,j,l)?'*':'');
function archive(){
 const i=dec?atHour():day+8,y=year(i);
 $('stationTime').textContent=stamp(dayOf(i))+' · '+hour(i);
 table('pollutants',['Stanica',...names.slice(0,8)],sites.map((s,j)=>[s,...names.slice(0,8).map((n,l)=>dataCell(i,j,l))]));
 $('hourTitle').textContent=names[k]+' · '+stamp(dayOf(i))+' · '+units(k);
 table('hourly',['Sat',...sites],Array.from({length:Math.min(24,last-day+1)},(_,h)=>['<button data-hour="'+h+'">'+hour(h)+'</button>',...sites.map((s,j)=>dataCell(day+h,j,k))]));
 document.querySelectorAll('[data-hour]').forEach(el=>el.onclick=()=>example(dayOf(day),+el.dataset.hour,k,pointIndex()>=0?loc:0));
 $('monthsTitle').textContent=names[k]+' · '+y+'. · '+units(k);
 const cmp=k===6?[3,0]:k===5?[3,4]:k===3?[0,3]:[0,1];
 document.querySelectorAll('.legend span').forEach((el,i)=>el.textContent=sites[cmp[i]]);
 const months='jan feb mar apr maj jun jul aug sep okt nov dec'.split(' ');
 const series=months.map((name,m)=>{const from=Date.UTC(y,m,1)/36e5,end=Date.UTC(y,m+1,1)/36e5;return cmp.map(j=>mean(end-1,end-from,j,k).avg)});
 const high=Math.max(...series.flat().filter(isFinite),.1);
 $('monthly').replaceChildren();
 series.forEach(([v,r],m)=>{
  const btn=document.createElement('button');btn.className='month';
  btn.innerHTML='<div><i style="height:'+((v||0)/high*100)+'%"></i><i style="height:'+((r||0)/high*100)+'%"></i></div>'+months[m];
  btn.onclick=btn.onfocus=btn.onmouseenter=()=>$('monthdata').textContent=months[m]+'. '+y+'. · '+sites[cmp[0]]+' '+formatted(v)+' / '+sites[cmp[1]]+' '+formatted(r)+' '+units(k);
  $('monthly').append(btn);if(m===new Date(i*36e5).getUTCMonth())btn.onclick()
 });
 table('coverage',['Godina','PM₂.₅','PM₁₀','Sva mjerenja','Validirano'],Object.entries(meta).reverse().map(([y,m])=>[y+'.',m.count[0],m.count[1],m.count.reduce((a,b)=>a+b,0),m.valid].map(group)))
}
function health(){
 const j=Math.max(0,pointIndex());
 if(!dec){$('exposure').textContent='Za 24-satne prosjeke odaberi prikaz stanica.';return}
 $('exposure').innerHTML='<h3>'+sites[j]+' · do '+hour(atHour())+' · '+stamp(dayOf(day))+'</h3><div id="dayMean"></div>';
 table('dayMean',['Materija','Sati','Prosjek za 24 h','SZO'],[0,1,2,4,5].map(l=>{
 const q=mean(atHour(),24,j,l);return [names[l],q.n+'/24',q.n===24?fmt(q.avg,l===5?2:1)+' '+units(l):'—',guid[l]+' '+units(l)]}))
}
$('csv').onclick=()=>{
 const rows=[['datum','kraj_sata','stanica','materija','vrijednost','jedinica','status']];
 for(let i=day;i<Math.min(day+24,last+1);i++)sites.forEach((s,j)=>names.slice(0,8).forEach((name,l)=>{
  if(isFinite(read(i,j,l)))rows.push([dayOf(i),hour(i),s,name,String(read(i,j,l)).replace('.',','),units(l),raw(i,j,l)?'privremeno':'validirano'])
 }));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Sarajevo-'+dayOf(day)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
};
const comparison=[[[1349,104],[2352,43.35],[528,9]],[[1347,74],[2346,33.25],[525,7]],[[1349,50],[2350,32],[527,8.2]]];
function windPlot(j){
 document.querySelectorAll('#windPlaces button').forEach((b,i)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)});
 $('windGraph').innerHTML=comparison[j].map(([n,v],i)=>'<div><div>'+['Ispod 1 m/s','1 do &lt;3 m/s','3 m/s i više'][i]+'<small>'+group(n)+' sati</small></div><div><div style="width:'+v/1.1+'%"></div></div><b>'+fmt(Math.round((v+1e-8)*10)/10)+'</b></div>').join('')
}
document.querySelectorAll('#windPlaces button').forEach((b,i)=>b.onclick=()=>windPlot(i));windPlot(0);
function airFlow(){
 const h=+$('thick').value,v=+$('flow').value,Q=2000*h*v;
 $('depthLabel').textContent=h+' m';$('speedLabel').textContent=fmt(v)+' m/s';
 $('calc').innerHTML='<strong>'+group(Q)+' m³/s</strong> kroz zamišljeni presjek<p>Stotinu ventilatora s ukupnim protokom od 10.000 m³/s zajedno bi pokretalo količinu zraka jednaku <b>'+fmt(1000000/Q)+'%</b> tog protoka.</p>'
}
$('thick').oninput=$('flow').oninput=airFlow;airFlow();
document.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>$(b.dataset.part).scrollIntoView({block:'start'}));
document.querySelectorAll('[data-event]').forEach(b=>b.onclick=async()=>{await example(b.dataset.event,+b.dataset.at);if(b.dataset.at==='10'){stopAt=15;hold=1;playback(true)}});
let noticeTimer;
function note(msg){
 clearTimeout(noticeTimer);$('flash').textContent=msg;$('flash').hidden=false;
 noticeTimer=setTimeout(()=>$('flash').hidden=true,4200)
}
function detail(which,id){
 dialog(which);requestAnimationFrame(()=>$(id).scrollIntoView({block:'start'}))
}
function profileCompare(){
 const p=points.includes(places[loc])?places[loc]:places[0],i=day+(dec?Math.floor(t):8),v=read(i,points.indexOf(p),0),bg=Math.min(v,read(i,5,0)||0,...points.map((_,j)=>read(i,j,0)).filter(isFinite));
 if(!Number.isFinite(v)){$('profileTable').textContent='Nedostaje PM₂.₅ na ovoj stanici. Odaberi Otoku 17. 12. 2026.';return}
 const sample=(q,h)=>{if(h>1165)return NaN;if(q===1)return 1;const a=winter[q][3];let j=1;while(j<7&&airZ[j]<h)j++;return mix(a[j-1],a[j],clamp((h-airZ[j-1])/(airZ[j]-airZ[j-1]),0,1))};
 table('profileTable',[p.name+' · µg/m³','Tlo','+100 m','+200 m','+300 m'],[2,3,1].map((q,j)=>[['Plitka','Duboka','Izmiješan'][j],...[0,100,200,300].map(h=>fmt(bg+(v-bg)*sample(q,p.h+h)/sample(q,p.h)))]));
 $('profileTable').insertAdjacentHTML('afterbegin','<b>'+stamp(dayOf(i))+' · '+hour(i)+' · '+p.name+'</b>')
}
$('whyRide').onclick=()=>detail(2,'rideHelp');$('whyShape').onclick=()=>detail(2,'profileHelp');
$('goRide').onclick=()=>{$('details').close();$('historic').click()};
$('relief').onclick=()=>{$('exag').checked=!$('exag').checked;$('exag').dispatchEvent(new Event('change'));note(ex===1?'Prirodna razmjera · 1×':'Nagibi su istaknuti · visine u metrima ostaju iste')};
let liveStatus='loading',checking=false,latestFromSource=null;
function liveLabel(){
 const b=$('live'),current=dec&&day+t===last,checkingCurrent=checking&&current;
 b.classList.toggle('liveNow',current&&liveStatus==='ok');
 b.classList.toggle('archived',current&&(liveStatus==='error'||liveStatus==='old'));
 b.textContent=checkingCurrent?'Provjera…':!current?'Najnovije':liveStatus==='error'?'Sačuvano':liveStatus==='old'?'Zastarjelo':liveStatus==='ok'?'Zadnji sat':'Provjera…';
 b.title=liveStatus==='error'?'Nema veze s FHMZ-om. Prikazan je posljednji sačuvani termin. Pokušaj ponovo.':'FHMZ · posljednji dostupan termin '+stamp(dayOf(last))+' '+hour(last)+' · Osvježi';
}
async function refreshLatest(auto){
 if(checking)return;
 const openCompare=$('details').open&&!$('measures').hidden&&compareHour===last;
 const start=request,before=last,follow=dec&&!playing&&atHour()===last&&Number.isInteger(t);
 checking=true;liveLabel();
 try{
  const status=await refresh();latestFromSource=status.newest;
  liveStatus=status.age<=3&&latestFromSource===last?'ok':'old';
 }catch{liveStatus='error'}
 checking=false;$('day').max=dayOf(last);
 if(start===request&&!playing&&(!auto||follow&&dec&&day+t===before&&(!$('details').open||openCompare&&compareHour===before))){
  await go(last,k,loc);
  if(openCompare&&compareHour===before){compareHour=last;compareNow()}
  if(!auto)note(liveStatus==='error'?'FHMZ nije dostupan. Prikazana su sačuvana mjerenja.':liveStatus==='old'?'Posljednja dostupna mjerenja kasne.':'FHMZ · '+stamp(dayOf(last))+' '+hour(last))
 }else if(dec){
  if(day===last-last%24&&maxT!==last-day){maxT=last-day;$('time').max=maxT*1000;$('phonePlay').disabled=$('play').disabled=!maxT;ticks()}
  $('next').disabled=day+24>last;update()
 }
 liveLabel();
}
$('live').onclick=()=>refreshLatest(false);
let refreshedAt=Date.now();
setInterval(()=>{if(!document.hidden){refreshLatest(true);refreshedAt=Date.now()}},900000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-refreshedAt>900000){refreshLatest(true);refreshedAt=Date.now()}});
function wideMap(){
 if(cable)selectPlace(0);
 reset();zoom=.55;tilt=.83;bearing=-.08;position()
}
$('wide').onclick=()=>{if(zoom<.8){if(loc>=13)selectPlace(0);reset()}else wideMap()};
let compareHour,cmpK=0,devices=100,heating=40;
const cmpStations=$('cmpStation');
sites.slice(0,5).forEach((s,j)=>cmpStations.add(new Option(s,j)));
function startComparison(){
 compareHour=dec?atHour():Math.min(day+8,last);
 cmpK=dec?k:0;
 const selected=pointIndex(),best=points.findIndex((_,j)=>isFinite(read(compareHour,j,cmpK)));
 cmpStations.value=selected>=0?selected:Math.max(0,best);
 compareNow()
}
function compareNow(){
 const j=+cmpStations.value,model=$('approach').value,wind=model==='wind',fan=model==='fans';
 const pollutant=wind?cmpK:fan&&cmpK===1?1:0;
 const i=compareHour,beginning=i-i%24,unit=units(pollutant),val=h=>read(h,j,pollutant);
 const v=val(i),prior=val(i-3),wx=weather(i),scale=fan?Math.exp(-devices*100*3600*+$('fresh').value/(12e3*2e3*+$('depth').value)):1-heating/200;
 const present=isFinite(v),display=x=>fmt(x,pollutant>=5?2:1);
 $('moment').textContent=stamp(dayOf(i))+' · '+hour(i);
 $('cmpName').textContent=names[pollutant]+' · '+(pollutant===8?'razlika':raw(i,j,pollutant)?'privremeno':'stanica');
 $('cmpObs').textContent=present?display(v)+' '+unit:'—';
 $('cmpLabel').textContent=wind?'Promjena za 3 h':fan?'Model za 1 sat':'Model grijanja';
 $('cmpTest').textContent=!present?'—':wind?(isFinite(prior)?(v>prior?'+':'')+display(v-prior)+' '+unit:'—'):display(v*scale)+' '+unit;
 $('cmpOptions').hidden=wind;$('fanParams').hidden=!fan;
 $('cmpTitle').textContent=fan?'Broj ventilatora':'Udio PM₂.₅ od grijanja';
 $('qty').textContent=fan?devices+' × 100 m³/s':heating+'%';
 const q=$('quantity');q.max=fan?500:100;q.step=fan?25:5;q.value=fan?devices:heating;
 q.style.setProperty('--fill',100*q.value/q.max+'%');
 const windInfo=wx.windText?'Vjetar · '+wx.windText+(wx.desc?' · Aerodrom · '+wx.desc:'')+'. ':'Nema podataka o vjetru za ovaj sat. ';
 $('compareText').textContent=(!dec?'Žičara ima zasebne profile. Ovdje su podaci stanice za navedeni datum. ':'')+(wind?windInfo:'')+(!present?'Nema očitanja za odabranu stanicu i sat. Promijeni stanicu ili odaberi drugi sat.':wind?isFinite(prior)?'Tri sata ranije koncentracija je bila '+display(prior)+' '+unit+'. Promjenu ne možemo pripisati samo vjetru.':'Nedostaje očitanje od prije tri sata.':fan?(scale===1?'Bez dotoka čistog zraka koncentracija u modelu ostaje ista.':'Pretpostavljeni pad za jedan sat iznosi '+fmt((1-scale)*100,2)+'%. Model pretpostavlja potpuno miješanje bez novih emisija.'):'Ako se doprinos grijanja prepolovi, ukupni PM₂.₅ bi u ovom primjeru bio niži za '+fmt((1-scale)*100)+'%.');
 $('cmpNote').textContent='Narandžasto · '+names[pollutant]+' na stanici. Tirkizno · '+(wind?'brzina vjetra (m/s), zasebna skala.':'hipotetički proračun.')+' Odaberi stupac za drugi sat.';
 const series=Array.from({length:24},(_,h)=>{const a=beginning+h;return [val(a),wind?weather(a).wind:val(a)*scale]});
 const max=l=>Math.max(.1,...series.map(x=>x[l]).filter(Number.isFinite)),maxP=max(0),maxW=wind?max(1):maxP;
 $('cmpPlot').replaceChildren();
 series.forEach(([a,b],h)=>{
  const btn=document.createElement('button');
  btn.disabled=beginning+h>last||(!Number.isFinite(a)&&!Number.isFinite(b));
  btn.setAttribute('aria-pressed',i===beginning+h);
  btn.title=hour(h)+' · '+display(a)+' '+unit+' · '+display(b)+(wind?' m/s':' '+unit);
  btn.setAttribute('aria-label',btn.title);
  btn.onclick=()=>{compareHour=beginning+h;compareNow()};
  for(const [x,y] of [[a,maxP],[b,maxW]]){
   const el=document.createElement('i');el.style.height=100*x/y+'%';if(!Number.isFinite(x))el.style.visibility='hidden';btn.append(el)
  }
  $('cmpPlot').append(btn)
 });
 $('cmpAxis').innerHTML=[0,6,12,18,23].map(h=>'<span>'+hour(h)+'</span>').join('');
 $('backToMap').onclick=()=>example(dayOf(i),i%24,pollutant,places.indexOf(points[j]))
}
$('quantity').oninput=()=>{if($('approach').value==='fans')devices=+$('quantity').value;else heating=+$('quantity').value;compareNow()};
for(const id of ['cmpStation','approach','depth','fresh'])$(id).onchange=compareNow;

window.onresize=()=>{resize();ticks();update()};
new ResizeObserver(()=>{if(canvas.clientHeight!==height||canvas.clientWidth!==width){resize();ticks();update()}}).observe($('view'));
width=canvas.clientWidth;height=canvas.clientHeight;reset();resize();mode(true,cutoff%24);selectPlace(0);$('status').hidden=true;
let previousFrame=0,rendered=-1;
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-previousFrame)/1000,.65);previousFrame=now;
 if(document.hidden||$('details').open||drawer.open)return;
 if(playing){
  hold-=dt*speed;
  if(hold<=0){
   const next=Math.floor(t)+1;
   t+=dt*speed/(dec?1.35:2.1);
   if(t>=next){t=next;hold=dec?.95:3;if(t>=maxT||t>=stopAt)playback(false)}
   update()
  }
 }
 if(!dirty&&(now-rendered<(renderer?75:180)||k||!uniforms.smog.value||matchMedia('(prefers-reduced-motion: reduce)').matches))return;
 windTime+=Math.min(.25,(now-rendered)/1000);driftX+=dt*windX;driftZ+=dt*windZ;uni.advection.set(driftX,driftZ);uniforms.clock.value=windTime;rendered=now;
 if(renderer)renderer.render(scene,cam);else drawFallback(dirty);
 dirty=false;
}
requestAnimationFrame(animate);

function deepLink(){
 const tag=location.hash.slice(1);
 if(['ventilatori','grijanje','vjetar'].includes(tag)){dialog(3);$('approach').value=({ventilatori:'fans',grijanje:'heat',vjetar:'wind'})[tag];compareNow()}
 if(tag==='inverzija')example('2025-01-21',4);
 if(tag==='okolina')wideMap();
 if(tag==='zicara'){$('historic').click()}
 if(tag==='profil')detail(2,'profileHelp')
}
window.addEventListener('hashchange',deepLink);deepLink();refreshLatest(true);
