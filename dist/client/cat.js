import * as T from './three.js';
export function mountCat(stage,hint){
 const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});const renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):softwareCat();
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.1,60);
 camera.position.set(0,1.4,13);camera.lookAt(0,.2,0);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
 const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o};
 const sphere=new T.SphereGeometry(1,32,20),mats=new Map();
 function mesh(parent,geo,color,x,y,z){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.78}));
  const o=new T.Mesh(geo,mats.get(color));o.position.set(x,y,z);parent.add(o);return o;
 }
 function ball(p,c,x,y,z,a,b=a,d=a){const o=mesh(p,sphere,c,x,y,z);o.scale.set(a,b,d);return o}
 function line(p,c,r,pts){return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),16,r,8,false),c,0,0,0)}
 const peach=0xffad60,cream=0xfff4df,ink=0x352134,rose=0xf28486,ginger=0xcf693b,purple=0x6941cd;
 const kitty=group(scene,0,-.1),head=group(kitty,0,.84,.12);
 const tail=group(kitty,.64,-1.38,-.39);
 line(tail,peach,.215,[[0,0,0],[.88,.08,0],[1.22,.65,0],[1.13,1.14,0]]);
 ball(tail,cream,1.13,1.14,0,.226);
 ball(kitty,peach,0,-.76,0,1.06,1.21,.88);
 ball(kitty,cream,0,-.97,.51,.72,.86,.44);
 ball(kitty,purple,0,-.13,0,1.03,.25,.96);
 ball(kitty,0xffc044,0,-.31,1,.19);
 ball(head,peach,0,0,0,1.49,1.18,1.14);
 const eyes=[],ears=[],paws=[];
 for(const s of [-1,1]){
  const ear=group(head,s*.98,.76,-.05);ear.rotation.z=-s*.35;ears.push(ear);
  const shape=new T.Shape();shape.moveTo(-.6,-.22);shape.quadraticCurveTo(-.5,.34,-.105,.92);shape.quadraticCurveTo(0,1.05,.105,.92);shape.quadraticCurveTo(.5,.34,.6,-.22);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.32,bevelThickness:.1,bevelSize:.09,bevelSegments:5});
  mesh(ear,geo,peach,0,0,-.18);
  mesh(ear,geo,rose,0,.06,.24).scale.set(.57,.68,.2);
  const eye=group(head,s*.56,.04,1.055);eyes.push(eye);
  ball(eye,ink,0,0,0,.163,.211,.105);ball(eye,0xffffff,-.04,.075,.095,.047);
  ball(head,rose,s*.91,-.19,.88,.19,.085,.075);
  ball(head,cream,s*.18,-.26,1.075,.305,.213,.105);
  line(head,ink,.023,[[0,-.26,1.19],[s*.12,-.36,1.19],[s*.235,-.3,1.18]]);
  for(let j=0;j<2;j++)line(head,ink,.016,[[s*.96,-.28-j*.13,.84],[s*1.32,-.28-j*.2,.75],[s*1.64,-.24-j*.23,.69]]);
  ball(kitty,peach,s*.79,-1.34,.1,.52,.52,.66);
  const paw=group(kitty,s*.51,-.65,.73);paws.push(paw);
  ball(paw,peach,0,-.43,0,.322,.65,.32);ball(paw,cream,0,-.945,.09,.35,.275,.36);
 }
 ball(head,0x9d4754,0,-.21,1.202,.115,.077,.061);
 for(let j=-1;j<=1;j++){const stripe=ball(head,ginger,j*.32,.9-j*j*.02,.66,.082,.29,.07);stripe.rotation.x=-.72;stripe.rotation.z=j*.18}
 const shadow=ball(scene,0xe2dbf5,0,-1.97,0,1.83,.06,1.05);
 scene.add(new T.HemisphereLight(0xfff8fa,0xffdfeb,1.83));
 const key=new T.DirectionalLight(0xfff3da,2.05);key.position.set(-4,7,5);scene.add(key);
 const rim=new T.DirectionalLight(0xe5d8ff,1.45);rim.position.set(5,3,-3);scene.add(rim);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let x=0,y=0,action=0,start=-5000,frame,last=0,stopped=false;
 function draw(ms){
  if(stopped)return;
  if(!reduced.matches)frame=requestAnimationFrame(draw);
  if(ms-last<32&&!reduced.matches)return;last=ms;
  const t=reduced.matches?0:ms*.001,p=Math.min(1,(ms-start)/1050),pulse=Math.sin(p*Math.PI);
  const hop=action===1?pulse:0;
  kitty.position.y=-.1+.49*hop;shadow.scale.x=1.83-.33*hop;
  kitty.rotation.y=action===3?Math.PI*2*p:0;
  head.position.y=.84+.038*Math.sin(2.1*t);
  head.rotation.y+=(x*.35-head.rotation.y)*.18;
  head.rotation.x+=(-y*.22-head.rotation.x)*.18;
  head.rotation.z=.055*Math.sin(t*1.65)+(action===2?.31*pulse:0);
  tail.rotation.z=.19+.23*Math.sin(2.7*t);tail.rotation.y=.29*Math.sin(1.6*t);
  const blink=t%3.9;
  eyes.forEach((eye,i)=>eye.scale.y=action===2&&i===0&&pulse>.35?.09:blink>3.65?Math.max(.07,Math.abs(blink-3.775)*8):1);
  ears[0].rotation.z=.35+.15*Math.pow(Math.max(0,Math.sin(t*2)),14);
  paws[1].rotation.z=action===0?pulse*(2.35+.34*Math.sin(19*p)):0;
  if(p===1)hint.textContent='Tap the cat to play';
  renderer.render(scene,camera);
 }
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const half=Math.max(2.95,2.6*h/w);camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=-camera.left;camera.updateProjectionMatrix();renderer.setSize(w,h,false);if(reduced.matches)draw(performance.now())}
 stage.replaceChildren(renderer.domElement);
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 stage.onpointermove=e=>{if(reduced.matches)return;const r=stage.getBoundingClientRect();x=(e.clientX-r.left)/r.width*2-1;y=1-(e.clientY-r.top)/r.height*2};
 stage.onpointerleave=()=>{x=y=0};
 let count=0;
 stage.onclick=()=>{action=count++%4;start=performance.now();hint.textContent=['Hello!','Hop!','Purr…','One more spin!'][action];if(reduced.matches){eyes[0].scale.y=count%2?.1:1;renderer.render(scene,camera)}};
 const reset=()=>{cancelAnimationFrame(frame);start=-5000;x=y=0;draw(performance.now())};
 reduced.addEventListener('change',reset);reset();
 return ()=>{stopped=true;cancelAnimationFrame(frame);observer.disconnect();reduced.removeEventListener('change',reset);scene.traverse(o=>o.geometry?.dispose());mats.forEach(m=>m.dispose());renderer.dispose()};
}

// Orthographic depth buffer for browsers with WebGL disabled.
function softwareCat(){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d');
 let w,h,depth,image,previous=-1;
 const v=new T.Vector3(),m=new T.Matrix4(),light=new T.Vector3(-.45,.64,.72).normalize();
 return {domElement,setPixelRatio(){},dispose(){},setSize(width,height){
  w=domElement.width=Math.round(width*1.3);h=domElement.height=Math.round(height*1.3);
  image=ctx.createImageData(w,h);depth=new Float32Array(w*h);previous=-1;
 },render(scene,camera){
  const now=performance.now();if(previous>=0&&now-previous<58&&!matchMedia('(prefers-reduced-motion: reduce)').matches)return;previous=now;
  scene.updateMatrixWorld();camera.updateMatrixWorld();depth.fill(Infinity);image.data.fill(0);
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry,pos=g.attributes.position,n=g.attributes.normal,idx=g.index?.array;
   const normal=new T.Matrix3().getNormalMatrix(o.matrixWorld);
   m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(o.matrixWorld);
   const col=o.material.color.clone().convertLinearToSRGB(),pixels=image.data;
   const pts=new Float32Array(pos.count*4);
   for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(m);const j=i*4;
    pts[j]=(v.x+1)*w/2;pts[j+1]=(1-v.y)*h/2;pts[j+2]=v.z;
    pts[j+3]=.79+.25*Math.max(0,v.fromBufferAttribute(n,i).applyNormalMatrix(normal).dot(light));
   }
   for(let i=0;i<(idx?.length??pos.count);i+=3){
    const a=(idx?idx[i]:i)*4,b=(idx?idx[i+1]:i+1)*4,c=(idx?idx[i+2]:i+2)*4;
    const x=pts[a],y=pts[a+1],u=pts[b]-x,vv=pts[b+1]-y,r=pts[c]-x,s=pts[c+1]-y,det=u*s-r*vv;
    if(det>=-1e-7)continue;
    const right=Math.min(w-1,Math.ceil(Math.max(x,x+u,x+r))),bottom=Math.min(h-1,Math.ceil(Math.max(y,y+vv,y+s))),left=Math.max(0,Math.floor(Math.min(x,x+u,x+r)));
    for(let py=Math.max(0,Math.floor(Math.min(y,y+vv,y+s)));py<=bottom;py++)for(let px=left;px<=right;px++){
     const f=((px-x)*s-(py-y)*r)/det,k=((py-y)*u-(px-x)*vv)/det,l=1-f-k;
     if(f<-.0001||k<-.0001||l<-.0001)continue;
     const index=py*w+px,z=l*pts[a+2]+f*pts[b+2]+k*pts[c+2];
     if(depth[index]<=z)continue;
     depth[index]=z;const intensity=255*(l*pts[a+3]+f*pts[b+3]+k*pts[c+3]),j=index*4;
     pixels[j]=col.r*intensity;pixels[j+1]=col.g*intensity;pixels[j+2]=col.b*intensity;pixels[j+3]=255;
    }
   }
  });ctx.putImageData(image,0,0);
 }};
}
