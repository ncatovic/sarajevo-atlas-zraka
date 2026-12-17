// Software rasterizer for devices without WebGL. Cache terrain when the camera is still.
export function fallback(canvas,dem,base,urban,val,state){
 const ctx=canvas.getContext('2d'),src=document.createElement('canvas');
 src.width=base.width;src.height=base.height;
 const aux=src.getContext('2d');aux.drawImage(base,0,0);
 let layer=base,map=aux.getImageData(0,0,base.width,base.height).data;
 let key='',image,shade,xPos,zPos,altitude,urbanity,colors,alpha;
 function raster(s){
  const {cam,ex,X,Z,d,width,height}=s,scale=Math.min(1.3,Math.sqrt(960000/width/height)),w=canvas.width=Math.round(width*scale),h=canvas.height=Math.round(height*scale);
  const tr=cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).elements;
  image=ctx.createImageData(w,h);
  shade=image.data;xPos=new Float32Array(w*h);zPos=new Float32Array(w*h);altitude=new Float32Array(w*h);urbanity=new Float32Array(w*h);
  colors=new Float32Array(w*h*3);alpha=new Float32Array(w*h);
  const depth=new Float32Array(w*h).fill(Infinity);
  const px=new Float32Array(dem.length),py=new Float32Array(dem.length),pz=new Float32Array(dem.length);
  const step=cam.right-cam.left>11500?3:cam.right-cam.left>6500?2:1;
  for(let row=0;row<1279+step;row+=step)for(let col=0;col<1407+step;col+=step){
   const i=Math.min(1279,row)*1408+Math.min(1407,col);
   const x=(i%1408)*d-X*.5,z=(i/1408|0)*d-Z*.5,y=(dem[i]-500)*ex;
   px[i]=(tr[0]*x+tr[4]*y+tr[8]*z+tr[12]+1)*w/2;
   py[i]=(1-tr[1]*x-tr[5]*y-tr[9]*z-tr[13])*h/2;
   pz[i]=tr[2]*x+tr[6]*y+tr[10]*z+tr[14]
  }
  function tri(i,j,k){
   const l=Math.max(0,Math.ceil(Math.min(px[i],px[j],px[k]))),r=Math.min(w-1,Math.max(px[i],px[j],px[k]));
   if(l>r)return;
   const u=Math.max(0,Math.ceil(Math.min(py[i],py[j],py[k]))),b=Math.min(h-1,Math.max(py[i],py[j],py[k]));
   const ax=px[j]-px[i],ay=py[j]-py[i],bx=px[k]-px[i],by=py[k]-py[i],det=ax*by-ay*bx;
   if(Math.abs(det)<1e-5)return;
   for(let y=u;y<=b;y++)for(let x=l;x<=r;x++){
    const q=((x-px[i])*by-(y-py[i])*bx)/det,f=((y-py[i])*ax-(x-px[i])*ay)/det,g=1-q-f;
    if(Math.min(q,f,g)<-1e-6)continue;
    const value=pz[i]*g+pz[j]*q+pz[k]*f,p=y*w+x;
    if(value>=depth[p])continue;
    depth[p]=value;
    const sx=(i%1408)*g+(j%1408)*q+(k%1408)*f,sy=(i/1408|0)*g+(j/1408|0)*q+(k/1408|0)*f;
    const tx=sx*d-X*.5,tz=sy*d-Z*.5;
    xPos[p]=tx;zPos[p]=tz;altitude[p]=dem[i]*g+dem[j]*q+dem[k]*f;urbanity[p]=urban(tx,tz);
    const pos=4*(Math.round(sx*src.width/1408)+Math.round(sy*src.height/1280)*src.width);
    for(let c=0;c<3;c++)shade[p*4+c]=map[pos+c];
    shade[p*4+3]=255;
   }
  }
  for(let y=0;y<1279;y+=step)for(let x=0;x<1407;x+=step){
   let i=y*1408+x,j=i+Math.min(1407-x,step),l=i+1408*Math.min(step,1279-y);
   tri(i,j,l);tri(j,j+l-i,l)
  }

 }
 const pal=[[98,221,215],[240,210,110],[255,150,56],[255,86,62],[221,48,110]];

 let dest;
 return function draw(dirty){
  const s=state();if(layer!==s.layer){layer=s.layer;aux.drawImage(layer,0,0);map=aux.getImageData(0,0,base.width,base.height).data;key=''}
  const k=[s.width,s.height,s.ex,...s.cam.matrixWorld.elements,s.cam.right].join();
  if(k!==key){raster(s);key=k;dirty=true;dest=ctx.createImageData(canvas.width,canvas.height)}
  const a=dest.data;
  for(let p=0;p<altitude.length;p++){
   const h=altitude[p];if(!h)continue;
   if(dirty){
    const y=Math.max(h,s.agl&&!s.cable?s.cut:0),city=urbanity[p];
    const v=s.smog&&(s.k||y<=1165)?val({x:xPos[p],z:zPos[p],h:y})*s.ratio:0;
    const m=v<25?v/25:v<75?1+(v-25)/50:v<150?2+(v-75)/75:Math.min(3.999,3+(v-150)/150);
    for(let c=0;c<3;c++)colors[3*p+c]=pal[m|0][c]*(1-m%1)+pal[(m|0)+1][c]*(m%1);
    alpha[p]=s.k?(s.smog?(.13+.47*Math.min(1,v/80))*Math.max(.2,city)*Math.max(0,Math.min(1,(800-y)/100)):0):Math.min(.88,(1-Math.exp(-v*.027))*Math.min(1,(1165-y)/240)*Math.min(1,city*1.08));
    alpha[p]*=Math.min(1,Math.max(0,(5300-Math.hypot(Math.max(0,Math.abs(xPos[p])-5400),Math.max(0,Math.abs(zPos[p])-1800)))/2500));
    if(s.natural&&!s.k){colors[3*p]=210;colors[3*p+1]=207;colors[3*p+2]=201}
    if(s.agl&&Math.abs(h-s.cut)<4){alpha[p]=.9;colors.set([109,255,239],3*p)}
   }
   let f=alpha[p];
   if(f>0&&!s.k){let x=(xPos[p]-s.driftX)*.003-s.windTime*.06,z=(zPos[p]-s.driftZ)*.003+s.windTime*.1;f*=.91+.12*Math.sin(x+Math.sin(z*2))+.08*Math.sin(z-x*3)}
   for(let c=0;c<3;c++)a[p*4+c]=shade[p*4+c]*(1-f)+colors[3*p+c]*f;
   a[p*4+3]=255;
  }
  ctx.putImageData(dest,0,0)
 }
}
