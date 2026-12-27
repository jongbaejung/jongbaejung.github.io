/* 폰스윙 골프 · 3D 코스 화면 (Three.js)
   - 게임 로직(공·물리·카메라 값)은 그대로 두고, 배경(하늘·지형·코스·나무)만 WebGL로 그린다.
   - 카메라는 기존 2D 투영(pr/sc)과 똑같은 값(cam, F, hor)을 써서 공·깃발 같은 2D 위 그림과 정확히 겹친다.
   - 지형 높이는 게임의 GG.groundZ()를 그대로 써서 물리와 화면이 일치한다.
   - 코스 모양은 홀 데이터(fw·gp·bp·l·ip·tb, 없으면 c·hp·b·l·ip에서 계산) 하나만 쓴다. 지도도 같은 데이터. */
(function(){
'use strict';
const G3D=window.G3D={on:false,ready:false,failed:false,hole:null};
const GG=new Proxy({},{get:(o,k)=>window.GG[k]});
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
let T,renderer,scene,camera,cv3,terrainMat,detailTex,grp,waterMats=[],skyMesh;

function bigBunkers(){
  const K=1.3;if(typeof EXTRA_COURSES==='undefined')return;
  for(const k in EXTRA_COURSES){for(const h of (EXTRA_COURSES[k].holes||[])){if(!k.endsWith('_3d')&&!h.v2&&!h.photo&&!h.real)continue;
    if(h._bb)continue;h._bb=1;
    if(h.bp)h.bp=h.bp.map(P=>{let cx=0,cy=0;P.forEach(q=>{cx+=q[0];cy+=q[1]});cx/=P.length;cy/=P.length;return P.map(q=>[cx+(q[0]-cx)*K,cy+(q[1]-cy)*K])});
    if(h.b)h.b=h.b.map(e=>[e[0],e[1],e[2]*K,e[3]*K,e[4]]);
    if(h.fw&&h.v2)h.fw=h.fw.map(P=>offsetPoly(P,4));
    const KG=1.25;
    if(h.gp&&h.gp.length){h.gp=h.gp.map(P=>{let cx=0,cy=0;P.forEach(q=>{cx+=q[0];cy+=q[1]});cx/=P.length;cy/=P.length;return P.map(q=>[cx+(q[0]-cx)*KG,cy+(q[1]-cy)*KG])})}
    if(h.r)h.r=Math.min(26,h.r*KG);
  }
}}
function load(){
  bigBunkers();
  if(window.THREE){init();return}
  const s=document.createElement('script');s.src=THREE_URL;s.async=true;
  s.onload=init;s.onerror=()=>{G3D.failed=true};document.head.appendChild(s);
}
function init(){
  try{
    T=window.THREE;
    FADE.uCam.value=new T.Vector3();FADE.uDir.value=new T.Vector3(0,0,-1);
    cv3=document.createElement('canvas');cv3.id='cv3';
    cv3.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none';
    const cv=document.getElementById('cv');cv.parentNode.insertBefore(cv3,cv);
    if(getComputedStyle(cv).zIndex==='auto')cv.style.zIndex='1';
    renderer=new T.WebGLRenderer({canvas:cv3,antialias:true,powerPreference:'high-performance'});
    renderer.outputEncoding=T.sRGBEncoding;
    scene=new T.Scene();
    scene.fog=new T.Fog(0xd8ecf7,420,2600);
    camera=new T.PerspectiveCamera(50,1,.3,6000);camera.rotation.order='YXZ';
    scene.add(new T.HemisphereLight(0xf2fbff,0x6a9a4a,.85));
    const sun=new T.DirectionalLight(0xfff6e2,.95);sun.position.set(-.45,.8,-.4);scene.add(sun);
    detailTex=makeDetail();
    buildSky();
    G3D.ready=true;G3D.resize();
    if(window.GG&&GG.hole&&GG.hole.jp&&(GG.hole.v2||GG.hole.photo||GG.hole.real))G3D.build(GG.hole);
  }catch(e){console.warn('3D init 실패',e);G3D.failed=true}
}
G3D.resize=function(){
  if(!G3D.ready)return;
  const d=GG.gfxDpr();
  renderer.setPixelRatio(d);renderer.setSize(innerWidth,innerHeight,false);
};

/* ---------- 도우미 ---------- */
const W3=(x,y,z)=>new T.Vector3(x,z,-y);
function rng(seed){let s=seed%2147483647;if(s<=0)s+=2147483646;return()=>(s=s*16807%2147483647)/2147483647}
function bbox(polys){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const P of polys)for(const p of P){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}return[a,b,c,d]}
function ellPoly(e,n=20){const a=-(e[4]||0)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),o=[];
  for(let i=0;i<n;i++){const t=i/n*Math.PI*2,lx=Math.cos(t)*e[2],ly=Math.sin(t)*e[3];o.push([e[0]+lx*ca+ly*sa,e[1]-lx*sa+ly*ca])}return o}
function circ(x,y,r,n=28){const o=[];for(let i=0;i<n;i++){const t=i/n*Math.PI*2;o.push([x+Math.cos(t)*r,y+Math.sin(t)*r])}return o}

/* 홀 데이터 → 다각형 묶음 (지도와 3D가 같이 쓰는 형태) */
function shapes(h){
  if(h._shp)return h._shp;
  const p=h.c[h.c.length-1];
  const S={fw:[],gp:[],bp:[],l:[],tb:[],ip:h.ip||[]};
  if(h.v2){S.fw=h.fw||[];S.gp=h.gp||[];S.bp=h.bp||[];S.l=h.l||[];S.tb=h.tb||[]}
  else{
    // 예전 데이터: 중심선±반폭 → 페어웨이 띠
    const f=GG.jpFrame(h),L=f.L,Lp=[],Rp=[];
    if(h.par>3){for(let s=12;s<=L-(h.r||12)*.6;s+=6){const q=GG.jAt(h,s),w=GG.jwidth(h,s);Lp.push([q.x+q.nx*w,q.y+q.ny*w]);Rp.push([q.x-q.nx*w,q.y-q.ny*w])}
      if(Lp.length>2)S.fw=[Lp.concat(Rp.reverse())]}
    S.gp=[circ(p[0],p[1],h.r||12)];
    S.bp=(h.b||[]).map(e=>ellPoly(e));
    S.l=(h.l||[]).map(a=>Array.isArray(a[0])?a:ellPoly([a[0],a[1],a[2],a[3],a[4]||0]));
    S.tb=[[[-6,-8],[6,-8],[6,8],[-6,8]]];
  }
  if(h.photo){S.fw=[];S.bp=[];S.l=[];S.tb=[]}
  h._shp=S;return S;
}
G3D.shapes=shapes;

/* ---------- 텍스처 ---------- */
function noiseCanvas(sz,base,amp,seed){
  const c=document.createElement('canvas');c.width=c.height=sz;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,sz,sz);const r=rng(seed),id=g.getImageData(0,0,sz,sz),d=id.data;
  for(let i=0;i<d.length;i+=4){const n=(r()-.5)*amp;d[i]+=n;d[i+1]+=n;d[i+2]+=n*.6}
  g.putImageData(id,0,0);return c;
}
function makeDetail(){
  const c=noiseCanvas(256,'#808080',90,11),g=c.getContext('2d');
  // 잔디 결: 짧은 세로 획
  const r=rng(5);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${r()<.5?0:255},${r()<.5?0:255},0,${r()*.12})`;g.fillRect(r()*256,r()*256,1,2+r()*3)}
  g.filter='blur(.6px)';g.drawImage(c,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
function holeTexture(h,S,ext,trees){
  const [x0,y0,x1,y1]=ext,RES=GG.gfxQual==='low'?2048:3072,TW=RES,TH=Math.min(RES,Math.round(RES*(y1-y0)/(x1-x0)/64)*64||RES);
  const c=document.createElement('canvas');c.width=TW;c.height=TH;const g=c.getContext('2d');
  const kx=TW/(x1-x0),ky=TH/(y1-y0),X=x=>(x-x0)*kx,Y=y=>(y1-y)*ky,M=(m)=>m*kx;
  const path=P=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath()};
  // 숲 바닥
  g.fillStyle='#4f8f36';g.fillRect(0,0,TW,TH);
  const r=rng((h.idx||0)*131+7);
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${r()<.5?10:70},${r()<.5?40:90},${r()<.5?10:30},${.08+r()*.1})`;const s=M(1+r()*4);g.fillRect(r()*TW,r()*TH,s,s)}
  if(h.photo&&h._pimg){
    const m=h.mp,im=h._pimg,wx0=-m[2]*m[6],wyT=m[3]*m[7];
    g.drawImage(im,X(wx0),Y(wyT),im.width*m[6]*kx,im.height*m[7]*ky);
    for(const P of S.ip){path(P);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=M(.5);g.stroke()}
    g.fillStyle='rgba(8,24,8,.30)';
    for(const t of trees){const rr=M(t[2]*.33);g.beginPath();g.ellipse(X(t[0]+t[2]*.35),Y(t[1]-t[2]*.25),rr*1.15,rr*.8,.5,0,7);g.fill()}
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();G3D.texCanvas=c;return t;
  }
  if(h.real){
    const CL=Object.assign({forest:'#3b5a22',rough:'#6f9236',semi:'#7fa641',fairA:'#77ab3f',fairB:'#8bbd4d',green:'#93c95a',greenB:'#a2d468',fringe:'#80b448',sand:'#ead5a6',water:'#2a5d84'},h.real.col||{});
    const grass=(n,cols,len,wid,al)=>{for(let i=0;i<n;i++){const x=r()*TW,y=r()*TH;g.strokeStyle=cols[(r()*cols.length)|0];g.globalAlpha=al*(0.5+r());g.lineWidth=M(wid);g.beginPath();g.moveTo(x,y);g.lineTo(x+M((r()-.5)*len*.5),y-M(len*(.6+r()*.6)));g.stroke()}g.globalAlpha=1};
    const blot=(n,cols,sz,al)=>{for(let i=0;i<n;i++){g.fillStyle=cols[(r()*cols.length)|0];g.globalAlpha=al*(0.4+r());const q=M(sz*(0.4+r()));g.beginPath();g.ellipse(r()*TW,r()*TH,q,q*(.6+r()*.5),r()*3,0,7);g.fill()}g.globalAlpha=1};
    g.lineJoin='round';g.lineCap='round';
    // OB 바깥 숲 바닥
    g.fillStyle=CL.forest;g.fillRect(0,0,TW,TH);blot(2600,['#2c4519','#4a6a2a','#566b2c','#33501d'],3,.35);grass(9000,['#5d7a2e','#2a4016','#6e8a3a'],1.2,.25,.25);
    // 러프
    for(const P of S.ip){g.save();path(P);g.clip();g.fillStyle=CL.rough;g.fillRect(0,0,TW,TH);
      blot(1800,['#839c43','#5e7f2c','#9aa452','#6a8a33'],4,.22);grass(26000,['#8aa548','#56772a','#a7ad5c','#6c8f34','#b8b26a'],1.4,.22,.32);g.restore()}
    // 세미러프 띠 → 페어웨이(잔디 깎은 줄무늬)
    const p0=GG.pin(),dir=Math.atan2(p0.x-h.c[0][0],p0.y-h.c[0][1]);
    for(const P of S.fw){path(P);g.strokeStyle=CL.semi;g.lineWidth=M(5.5);g.stroke();}
    const fwFill=(P)=>{g.save();path(P);g.clip();g.fillStyle=CL.fairA;g.fillRect(0,0,TW,TH);
      g.save();g.translate(X(h.c[0][0]),Y(h.c[0][1]));g.rotate(dir);g.fillStyle=CL.fairB;for(let s2=-1600;s2<1600;s2+=16)g.fillRect(M(s2),-1600*kx,M(8),3200*kx);g.restore();
      grass(14000,['#5f9632','#9ccc5c','#6fa53d'],.7,.16,.22);g.restore();
      g.save();path(P);g.strokeStyle='rgba(60,95,30,.35)';g.lineWidth=M(.35);g.stroke();g.restore()};
    for(const P of S.fw)fwFill(P);
    for(const P of S.tb){path(P);g.strokeStyle=CL.semi;g.lineWidth=M(2.5);g.stroke();fwFill(P)}
    // 물
    for(const P of S.l){path(P);g.strokeStyle='#5d6a3a';g.lineWidth=M(3);g.stroke();path(P);g.strokeStyle='#7d8c4a';g.lineWidth=M(1.2);g.stroke();
      g.save();path(P);g.clip();const [bx0,by0,bx1,by1]=bbox([P]);const gr=g.createLinearGradient(X(bx0),Y(by1),X(bx1),Y(by0));gr.addColorStop(0,'#1f4e72');gr.addColorStop(.5,CL.water);gr.addColorStop(1,'#3a7296');g.fillStyle=gr;g.fillRect(0,0,TW,TH);
      g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=M(.3);for(let i=0;i<500;i++){const x=r()*TW,y=r()*TH;g.beginPath();g.moveTo(x,y);g.lineTo(x+M(2+r()*4),y);g.stroke()}
      path(P);g.strokeStyle='rgba(10,30,40,.45)';g.lineWidth=M(1.6);g.stroke();g.restore()}
    // 그린: 프린지 → 그린(격자 깎기)
    S.gp.forEach((P)=>{path(P);g.strokeStyle=CL.fringe;g.lineWidth=M(4.5);g.stroke();path(P);g.fillStyle='#5cc846';g.fill();
      g.save();path(P);g.clip();g.translate(X(P[0][0]),Y(P[0][1]));g.rotate(dir);g.fillStyle=CL.greenB;g.globalAlpha=.55;for(let s2=-160;s2<160;s2+=4)g.fillRect(M(s2),-200*kx,M(2),400*kx);for(let s2=-160;s2<160;s2+=4)g.fillRect(-200*kx,M(s2),400*kx,M(2));g.globalAlpha=.24;g.strokeStyle='#fff';g.lineWidth=Math.max(1,M(.12));for(let s2=-160;s2<=160;s2+=2){g.beginPath();g.moveTo(M(s2),-200*kx);g.lineTo(M(s2),200*kx);g.stroke();g.beginPath();g.moveTo(-200*kx,M(s2));g.lineTo(200*kx,M(s2));g.stroke();}g.globalAlpha=1;g.restore();
      g.save();path(P);g.clip();grass(3000,['#86bd50','#a9d977'],.4,.1,.2);g.restore();
      path(P);g.strokeStyle='rgba(40,80,25,.28)';g.lineWidth=M(.25);g.stroke()});
    // 벙커
    for(const P of S.bp){path(P);g.strokeStyle='rgba(40,60,20,.55)';g.lineWidth=M(2.2);g.stroke();path(P);g.strokeStyle=CL.semi;g.lineWidth=M(.9);g.stroke();g.fillStyle=CL.sand;g.fill();
      g.save();path(P);g.clip();for(let i=0;i<2000;i++){g.fillStyle=`rgba(${r()<.5?190:255},${r()<.5?160:240},${r()<.5?110:200},.25)`;const q=M(.12+r()*.25);g.fillRect(r()*TW,r()*TH,q,q)}
      g.strokeStyle='rgba(120,90,45,.45)';g.lineWidth=M(1.8);g.translate(M(.8),-M(.8));path(P);g.stroke();g.restore()}
    for(const P of S.ip){path(P);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=M(.5);g.stroke()}
    for(const P of S.l){path(P);g.strokeStyle='rgba(232,53,43,.95)';g.lineWidth=M(.5);g.stroke()}
    g.fillStyle='rgba(8,24,8,.30)';
    for(const t of trees){const rr=M(t[2]*.33);g.beginPath();g.ellipse(X(t[0]+t[2]*.35),Y(t[1]-t[2]*.25),rr*1.15,rr*.8,.5,0,7);g.fill()}
    const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();G3D.texCanvas=c;return t;
  }
  // 러프(플레이 구역)
  g.save();g.lineJoin='round';
  for(const P of S.ip){path(P);g.fillStyle='#6aaa45';g.fill();g.strokeStyle='#5c9a3c';g.lineWidth=M(5);g.stroke();
    g.save();path(P);g.clip();for(let i=0;i<14000;i++){const x=r()*TW,y=r()*TH;g.strokeStyle=`rgba(${r()<.5?30:120},${r()<.5?70:150},${r()<.5?20:50},${.12+r()*.12})`;g.lineWidth=M(.25);g.beginPath();g.moveTo(x,y);g.lineTo(x+M(r()*.6-.3),y-M(.8+r()*.8));g.stroke()}g.restore()}
  // 세미 러프 띠
  for(const P of S.fw){path(P);g.strokeStyle='#78b84e';g.lineWidth=M(6);g.stroke()}
  // 페어웨이 + 잔디 깎은 줄무늬
  const p=GG.pin(),dir=Math.atan2(p.x-h.c[0][0],p.y-h.c[0][1]);
  for(const P of S.fw){
    g.save();path(P);g.clip();g.fillStyle='#93d65f';g.fillRect(0,0,TW,TH);
    g.translate(X(h.c[0][0]),Y(h.c[0][1]));g.rotate(dir);g.fillStyle='rgba(255,255,255,.11)';
    for(let s=-1400;s<1400;s+=24)g.fillRect(-1500*kx,-M(s),3000*kx,M(12));
    g.fillStyle='rgba(0,40,0,.045)';for(let s=-1400;s<1400;s+=14)g.fillRect(M(s),-1500*kx,M(7),3000*kx);
    g.restore();
    g.save();path(P);g.strokeStyle='rgba(225,255,190,.55)';g.lineWidth=M(.45);g.stroke();g.restore();
  }
  // 티박스
  for(const P of S.tb){path(P);g.fillStyle='#74bc4a';g.fill();g.strokeStyle='rgba(30,60,20,.35)';g.lineWidth=M(.6);g.stroke()}
  // 물가(진흙 둑)
  for(const P of S.l){path(P);g.strokeStyle='#5c6a3a';g.lineWidth=M(2.4);g.stroke();g.fillStyle='#1f5e86';g.fill()}
  // 그린: 프린지 → 그린
  S.gp.forEach((P,i)=>{path(P);g.strokeStyle='rgba(225,255,190,.7)';g.lineWidth=M(7.4);g.stroke();path(P);g.strokeStyle='#5fb33c';g.lineWidth=M(7);g.stroke();path(P);g.strokeStyle='#6cc246';g.lineWidth=M(3.4);g.stroke();g.fillStyle=i===0?'#a6e872':'#99de66';g.fill();g.strokeStyle='rgba(20,60,15,.6)';g.lineWidth=M(.35);g.stroke();
    g.save();path(P);g.clip();g.translate(X(P[0][0]),Y(P[0][1]));g.rotate(dir+.6);g.fillStyle='rgba(255,255,255,.06)';for(let s=-120;s<120;s+=4)g.fillRect(-200*kx,M(s),400*kx,M(2));g.restore()});
  // 벙커: 턱 그림자 → 모래
  for(const P of S.bp){
    path(P);g.strokeStyle='rgba(20,50,15,.55)';g.lineWidth=M(2.6);g.stroke();
    path(P);g.strokeStyle='#8fbf5a';g.lineWidth=M(1.0);g.stroke();
    g.fillStyle='#f1e3b6';g.fill();
    g.save();path(P);g.clip();
    const gr=g.createLinearGradient(X(P[0][0])-M(15),Y(P[0][1])-M(15),X(P[0][0])+M(15),Y(P[0][1])+M(15));
    g.globalAlpha=.9;g.fillStyle='#fbf3d6';g.fillRect(0,0,TW,TH);g.globalAlpha=1;
    for(let i=0;i<2600;i++){g.fillStyle=`rgba(${r()<.5?150:255},${r()<.5?120:245},${r()<.5?70:210},${.25})`;const q=M(.15+r()*.3);g.fillRect(r()*TW,r()*TH,q,q)}
    g.strokeStyle='rgba(170,140,85,.28)';g.lineWidth=M(.18);
    for(let s=-60;s<60;s+=.9){g.beginPath();g.moveTo(X(P[0][0])-M(60),Y(P[0][1])+M(s));g.bezierCurveTo(X(P[0][0])-M(20),Y(P[0][1])+M(s+1.2),X(P[0][0])+M(20),Y(P[0][1])+M(s-1.2),X(P[0][0])+M(60),Y(P[0][1])+M(s));g.stroke()}
    g.strokeStyle='rgba(95,72,30,.55)';g.lineWidth=M(2.2);g.translate(M(.9),-M(.9));path(P);g.stroke();
    g.restore()}
  // OB·해저드 선
  for(const P of S.ip){path(P);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=M(.5);g.stroke()}
  for(const P of S.l){g.save();g.beginPath();P.forEach((q,i)=>{const o=1.2;i?g.lineTo(X(q[0]),Y(q[1])):g.moveTo(X(q[0]),Y(q[1]))});g.closePath();g.strokeStyle='rgba(232,53,43,.95)';g.lineWidth=M(.5);g.stroke();g.restore()}
  // 나무 그림자(해 반대쪽으로 비스듬히)
  g.fillStyle='rgba(8,24,8,.30)';
  for(const t of trees){const rr=M(t[2]*.33);g.beginPath();g.ellipse(X(t[0]+t[2]*.35),Y(t[1]-t[2]*.25),rr*1.15,rr*.8,.5,0,7);g.fill()}
  g.restore();
  // 미세 얼룩
  g.globalCompositeOperation='overlay';
  for(let i=0;i<14000;i++){g.fillStyle=`rgba(${r()<.5?0:255},${r()<.5?0:255},${r()<.5?0:255},${.03+r()*.05})`;const s=M(.6+r()*2.5);g.fillRect(r()*TW,r()*TH,s,s)}
  g.globalCompositeOperation='source-over';
  G3D.texCanvas=c;
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
  return t;
}

/* ---------- 하늘 · 먼 산 ---------- */
function buildSky(){
  const geo=new T.SphereGeometry(5000,32,16);
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{top:{value:new T.Color(0x2f7fcf)},mid:{value:new T.Color(0x8cc6ee)},bot:{value:new T.Color(0xe4f1f7)},sun:{value:new T.Vector3(-.45,.32,-.83).normalize()}},
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 top,mid,bot,sun;varying vec3 vD;void main(){float h=vD.y;vec3 c=h>0.?mix(mid,top,smoothstep(0.,.55,h)):bot;c=mix(bot,c,smoothstep(-.02,.12,h));float s=max(dot(vD,sun),0.);c+=vec3(1.,.95,.8)*(pow(s,900.)*1.2+pow(s,24.)*.25);gl_FragColor=vec4(c,1.);}'});
  skyMesh=new T.Mesh(geo,mat);skyMesh.renderOrder=-10;scene.add(skyMesh);
  const cc=document.createElement('canvas');cc.width=256;cc.height=128;const cg=cc.getContext('2d');
  [[70,80,42],[120,62,52],[175,78,40],[100,90,36],[150,92,38]].forEach(([x,y,r])=>{const gr=cg.createRadialGradient(x,y,r*.2,x,y,r);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.7,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');cg.fillStyle=gr;cg.beginPath();cg.arc(x,y,r,0,7);cg.fill()});
  const ct=new T.CanvasTexture(cc),cr=rng(77);
  for(let i=0;i<14;i++){const sp=new T.Sprite(new T.SpriteMaterial({map:ct,fog:false,depthWrite:false,transparent:true,opacity:.92}));
    const a=cr()*Math.PI*2,R=2600+cr()*900,sz=350+cr()*450;sp.position.set(Math.cos(a)*R,380+cr()*700,Math.sin(a)*R);sp.scale.set(sz*2,sz,1);sp.userData.far=true;sp.userData.off=[sp.position.x,sp.position.z];sp.renderOrder=-8;scene.add(sp)}
  // 겹겹이 먼 산 (안개로 흐려짐)
  const cols=[0xc4d6e0,0xa9c9a0,0x86b37a,0x5f9a52];
  cols.forEach((col,k)=>{
    const R=4100-k*620,n=160,pos=[],idx=[],r=rng(31+k*7);const ph=[r()*9,r()*9,r()*9];
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,u=a*(5+k*2);
      const hgt=(k===0?260:90+k*30)*(.55+.45*(Math.sin(u+ph[0])*.5+Math.sin(u*2.3+ph[1])*.3+Math.sin(u*5.1+ph[2])*.2))+40;
      pos.push(Math.cos(a)*R,-30,Math.sin(a)*R, Math.cos(a)*R,hgt,Math.sin(a)*R);
      if(i<n){const b=i*2;idx.push(b,b+1,b+2, b+1,b+3,b+2)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);
    const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide,fog:false}));m.userData.far=true;m.renderOrder=-9;scene.add(m);
  });
}

/* ---------- 지형 ---------- */
function terrainMaterial(tex){
  const m=new T.MeshLambertMaterial({map:tex});
  m.onBeforeCompile=sh=>{
    sh.uniforms.dMap={value:detailTex};
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D dMap;varying vec3 vWP;')
      .replace('#include <map_fragment>','#include <map_fragment>\nfloat dd=texture2D(dMap,vWP.xz*.42).r*.6+texture2D(dMap,vWP.xz*.061).r*.4;diffuseColor.rgb*=.72+.56*dd;');
  };
  return m;
}
function heightAt(x,y,extra){
  let z=GG.groundZ(x,y);
  if(extra){const n=GG.near(x,y),w=GG.jwidth(GG.hole,n.s);const d=n.d-w-55;if(d>0)z+=Math.min(60,d*.16)*(.7+.3*Math.sin(x*.013+y*.009))}
  return z;
}
function buildTerrain(h,S,ext,tex){
  const [x0,y0,x1,y1]=ext,q=(GG.gfxQual==='low')?6:3;
  const nx=Math.min(340,Math.ceil((x1-x0)/q)),ny=Math.min(420,Math.ceil((y1-y0)/q));
  const bb=S.bp.map(P=>[bbox([P]),P]);
  const pos=new Float32Array((nx+1)*(ny+1)*3),uv=new Float32Array((nx+1)*(ny+1)*2),idx=[];
  const ipBox=bbox(S.ip.length?S.ip:[h.c]);let zmin=1e9;
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const x=x0+(x1-x0)*i/nx,y=y0+(y1-y0)*j/ny,k=j*(nx+1)+i;
    const inside=S.ip.some(P=>x>=ipBox[0]-5&&x<=ipBox[2]+5&&y>=ipBox[1]-5&&y<=ipBox[3]+5&&GG.inPoly(P,x,y));
    let z=heightAt(x,y,!inside);
    for(const [B,P] of bb)if(x>=B[0]&&x<=B[2]&&y>=B[1]&&y<=B[3]&&GG.inPoly(P,x,y)){z-=.55;break}
    if(z<zmin)zmin=z;
    pos[k*3]=x;pos[k*3+1]=z;pos[k*3+2]=-y;uv[k*2]=i/nx;uv[k*2+1]=j/ny;
    if(i<nx&&j<ny){const a=k,b=k+1,c=k+nx+1,d=k+nx+2;idx.push(a,b,c, b,d,c)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  terrainMat=terrainMaterial(tex);
  const mesh=new T.Mesh(g,terrainMat);grp.add(mesh);
  // 바깥 바닥(지평선까지 이어지는 숲 바닥)
  const big=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.MeshLambertMaterial({color:0x2a4f22}));
  big.rotation.x=-Math.PI/2;big.position.set((x0+x1)/2,zmin-8,-(y0+y1)/2);grp.add(big);
  return mesh;
}
/* OB(흰색)·해저드(빨간색) 경계: 땅 위에 굵은 선 + 말뚝 */
function offsetPoly(P,d){let A=0;for(let i=0,j=P.length-1;i<P.length;j=i++)A+=(P[j][0]*P[i][1]-P[i][0]*P[j][1]);const sg=A>0?-1:1;
  return P.map((q,i)=>{const a=P[(i-1+P.length)%P.length],b=P[(i+1)%P.length];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;return [q[0]+sg*dy/l*d,q[1]-sg*dx/l*d]})}
function boundary(P,col,w,stakeGap,stakes,lift){
  lift=lift||0;const pts=[];
  for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/2));
    for(let k=0;k<n;k++)pts.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n])}
  if(pts.length<3)return;
  pts.push(pts[0]);
  const v=[],idx=[];
  for(let i=0;i<pts.length;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
    const x=pts[i][0],y=pts[i][1],z=GG.groundZ(x,y)+.09+lift;
    v.push(x-dy*w/2,z,-(y+dx*w/2), x+dy*w/2,z,-(y-dx*w/2));
    if(i<pts.length-1){const k=i*2;idx.push(k,k+1,k+2, k+1,k+3,k+2)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:col,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,fog:true}));m.renderOrder=3;grp.add(m);
  let acc=0;for(let i=1;i<pts.length;i++){acc+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);if(acc>=stakeGap){acc=0;stakes.push([pts[i][0],pts[i][1],col])}}
}
function buildBoundaries(h,S){
  const stakes=[];
  for(const P of S.ip)boundary(P,0xffffff,.5,12,stakes);
  for(const P of S.l)boundary(offsetPoly(P,1.6),0xe8352b,.5,9,stakes,.15);
  if(!stakes.length)return;
  const geo=new T.CylinderGeometry(.09,.09,1.25,6);geo.translate(0,.62,0);
  const capG=new T.CylinderGeometry(.065,.065,.22,6);capG.translate(0,.5,0);
  const post=new T.InstancedMesh(geo,new T.MeshLambertMaterial({color:0xffffff}),stakes.length);
  const M=new T.Matrix4(),C=new T.Color();
  stakes.forEach((s,i)=>{M.makeTranslation(s[0],GG.groundZ(s[0],s[1]),-s[1]);post.setMatrixAt(i,M);post.setColorAt(i,C.set(s[2]))});
  post.instanceMatrix.needsUpdate=true;if(post.instanceColor)post.instanceColor.needsUpdate=true;grp.add(post);
}
function buildWater(S){
  waterMats=[];
  for(const P of S.l){
    const sh=new T.Shape(P.map(p=>new T.Vector2(p[0],p[1])));
    const g=new T.ShapeGeometry(sh);const pa=g.attributes.position;
    let zmin=1e9;for(let i=0;i<pa.count;i++)zmin=Math.min(zmin,GG.groundZ(pa.getX(i),pa.getY(i)));
    // 물은 평평해야 하므로 가장 낮은 곳 기준 + 살짝 띄움 (가장자리는 지형 속으로 묻힘)
    const v=[];for(let i=0;i<pa.count;i++){const x=pa.getX(i),y=pa.getY(i);v.push(x,Math.max(zmin+.25,GG.groundZ(x,y)+.12),-y)}
    g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();
    const m=new T.MeshPhongMaterial({color:0x2a77ad,specular:0xcfefff,shininess:120,transparent:true,opacity:.92,polygonOffset:true,polygonOffsetFactor:-2});
    waterMats.push(m);const mesh=new T.Mesh(g,m);mesh.renderOrder=2;grp.add(mesh);
  }
}
const FADE={uCam:{value:new THREE_V3()},uDir:{value:new THREE_V3()},uLen:{value:200}};
function THREE_V3(){return window.THREE?new window.THREE.Vector3():{x:0,y:0,z:0}}
function fadeMat(mat){
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,FADE);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform vec3 uCam;uniform vec3 uDir;uniform float uLen;varying float vFade;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 ip=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);\n#else\nvec4 ip=modelMatrix*vec4(0.,0.,0.,1.);\n#endif\nvec3 dd=ip.xyz-uCam;float al=dot(dd.xz,uDir.xz);vec2 lat=dd.xz-uDir.xz*al;float wid=9.+al*.05;vFade=(al>-4.&&al<uLen)?mix(.28,1.,smoothstep(wid,wid+8.,length(lat))):1.;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vFade;')
     .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vFade<.99){float bt=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*2.,4.)/4.+.125;if(bt>vFade)discard;}');
  };
}
function buildTrees(h,list){
  const n=list.length;if(!n)return;
  const leafG=new T.SphereGeometry(1,12,9),pineG=new T.ConeGeometry(1,1,8,1),trunkG=new T.CylinderGeometry(.5,.7,1,6);
  leafG.translate(0,0,0);pineG.translate(0,.5,0);trunkG.translate(0,.5,0);
  const leafs=list.filter(t=>!t[3]),pines=list.filter(t=>t[3]);
  const mk=(geo,cnt,col)=>{const mat=new T.MeshLambertMaterial({color:col});fadeMat(mat);const m=new T.InstancedMesh(geo,mat,cnt);m.instanceMatrix.setUsage(T.StaticDrawUsage);grp.add(m);return m};
  const trunks=mk(trunkG,n,0x5a3d22),leaf=mk(leafG,leafs.length,0xffffff),pine=mk(pineG,pines.length,0xffffff);
  const M=new T.Matrix4(),Q=new T.Quaternion(),C=new T.Color(),r=rng((h.idx||0)*17+3);
  let a=0,b=0;
  list.forEach((t,i)=>{
    const z=heightAt(t[0],t[1],t.out),H=t[2],yaw=r()*6.28;Q.setFromAxisAngle(new T.Vector3(0,1,0),yaw);
    M.compose(W3(t[0],t[1],z-.2),Q,new T.Vector3(H*.045,H*.42,H*.045));trunks.setMatrixAt(i,M);
    if(t[3]){M.compose(W3(t[0],t[1],z+H*.22),Q,new T.Vector3(H*.24,H*.82,H*.24));pine.setMatrixAt(b,M);
      pine.setColorAt(b++,C.setHSL(.33+r()*.04,.45,.24+r()*.08))}
    else{M.compose(W3(t[0],t[1],z+H*.62),Q,new T.Vector3(H*(.32+r()*.06),H*(.34+r()*.08),H*(.32+r()*.06)));leaf.setMatrixAt(a,M);
      leaf.setColorAt(a++,C.setHSL(.27+r()*.06,.5+r()*.15,.3+r()*.12))}
  });
  [trunks,leaf,pine].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true});
}
function treeList(h,S,ext){
  const inIp=(x,y)=>S.ip.some(P=>GG.inPoly(P,x,y));
  const c0=h.c[0],clear=(x,y)=>{if(Math.hypot(x-c0[0],y-c0[1])<28)return false;const n=GG.near(x,y);return n.d>(h.par>3?GG.jwidth(h,n.s)+10:16)};
  const base=(h.tr&&h.tr.length?h.tr:GG.jtrees(h)).filter(t=>clear(t[0],t[1])&&!S.gp.some(P=>GG.inPoly(P,t[0],t[1]))&&!S.bp.some(P=>GG.inPoly(P,t[0],t[1]))).map(t=>[t[0],t[1],t[2],t[3],!inIp(t[0],t[1])]);
  const [x0,y0,x1,y1]=ext,r=rng((h.idx||0)*7+101),want=(GG.gfxQual==='low')?900:2400,out=[];
  const fwBlock=(x,y)=>{const n=GG.near(x,y);return n.d<GG.jwidth(h,n.s)+14};
  for(let i=0;i<want*4&&out.length<want;i++){
    const x=x0+r()*(x1-x0),y=y0+r()*(y1-y0);
    if(inIp(x,y)||fwBlock(x,y))continue;
    if(Math.hypot(x-h.c[0][0],y-h.c[0][1])<25)continue;
    out.push([x,y,8+r()*r()*14,r()<.38,true]);
  }
  return base.concat(out);
}

/* ---------- 클럽하우스 · 시그니처 소품 ---------- */
function freeSpot(h,S,cands,minD){
  for(const q of cands){if(S.ip.some(P=>GG.inPoly(P,q[0],q[1])))continue;const n=GG.near(q[0],q[1]);if(n.d<minD)continue;return q}
  return null;
}
function lam(c){return new T.MeshLambertMaterial({color:c})}
function placeGroup(g,x,y,yaw,z){g.position.set(x,(z==null?GG.groundZ(x,y):z),-y);g.rotation.y=yaw;grp.add(g)}
function clubhouse(){
  const g=new T.Group(),wall=lam(0xefe7d8),stone=lam(0x9b8f80),roof=lam(0x2c3640),glass=new T.MeshPhongMaterial({color:0x37607d,specular:0xcfe8ff,shininess:80}),wood=lam(0x8a6544);
  const box=(w,h,d,m,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
  box(46,3,22,stone,0,-1.2,0);                       // 기단
  box(40,8,16,wall,0,4.3,0);                          // 본관
  box(18,6,14,wall,-27,3.3,3);box(18,6,14,wall,27,3.3,3); // 양쪽 날개
  for(let i=-3;i<=3;i++)box(4.2,4.6,.3,glass,i*5.4,4,8.1); // 큰 창
  for(const sx of[-1,1])for(let i=0;i<3;i++)box(3.2,2.8,.3,glass,sx*27+(i-1)*4.8,3.6,10.1);
  const hip=(w,d,hh,x,y,z)=>{const c=new T.Mesh(new T.ConeGeometry(Math.SQRT1_2,1,4,1),roof);c.rotation.y=Math.PI/4;c.scale.set(w*1.12,hh,d*1.12);c.position.set(x,y+hh/2,z);g.add(c)};
  hip(42,18,6,0,8.3,0);hip(20,16,4,-27,6.3,3);hip(20,16,4,27,6.3,3);
  box(14,.4,6,wood,0,5,11.2);for(const sx of[-6,-2,2,6])box(.6,5,.6,wall,sx,2.5,13.5); // 현관 캐노피·기둥
  box(30,.3,10,lam(0x8d8d8d),0,.1,22);               // 주차장/광장
  const car=[0xffffff,0x222222,0x9a1f1f,0x2b4b8a,0xbdbdbd];for(let i=0;i<5;i++){box(2,1.3,4.4,lam(car[i]),-12+i*6,.75,24);box(1.7,.8,2.4,glass,-12+i*6,1.7,24)}
  for(let i=0;i<3;i++){box(.15,12,.15,lam(0xffffff),-8+i*8,6,17);const f=box(2.6,1.6,.05,lam([0xd8262f,0x1f5fbf,0x2e9e4f][i]),-6.6+i*8,11,17)} // 국기 게양대
  return g;
}
function shelter(){
  const g=new T.Group(),wood=lam(0x7b5434),roof=lam(0x5a3b2a);
  for(const x of[-3,3])for(const z of[-2.5,2.5]){const p=new T.Mesh(new T.CylinderGeometry(.18,.18,3,6),wood);p.position.set(x,1.5,z);g.add(p)}
  const r=new T.Mesh(new T.ConeGeometry(5.4,2.2,4),roof);r.rotation.y=Math.PI/4;r.position.y=4.1;g.add(r);
  const b=new T.Mesh(new T.BoxGeometry(4,.5,1),wood);b.position.set(0,.8,0);g.add(b);return g;
}
function signStone(text1,text2){
  const c=document.createElement('canvas');c.width=512;c.height=256;const q=c.getContext('2d');
  q.fillStyle='#5b5650';q.fillRect(0,0,512,256);q.fillStyle='rgba(255,255,255,.06)';for(let i=0;i<300;i++)q.fillRect(Math.random()*512,Math.random()*256,3,3);
  q.fillStyle='#f3e3b0';q.textAlign='center';q.font='800 64px "Noto Sans KR",sans-serif';q.fillText(text1,256,110);q.font='700 46px "Noto Sans KR",sans-serif';q.fillStyle='#fff';q.fillText(text2,256,190);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;
  const g=new T.Group(),m=[lam(0x5b5650),lam(0x5b5650),lam(0x5b5650),lam(0x5b5650),new T.MeshLambertMaterial({map:t}),lam(0x5b5650)];
  const o=new T.Mesh(new T.BoxGeometry(3.4,1.7,.6),m);o.position.y=.85;o.rotation.x=-.12;g.add(o);return g;
}
function flowerBed(cx,cy,yaw){
  const n=70,geo=new T.SphereGeometry(.28,6,4),im=new T.InstancedMesh(geo,lam(0xffffff),n),M=new T.Matrix4(),C=new T.Color(),r=rng(Math.round(cx*7+cy*3));
  const cols=[0xff4f6d,0xffd23f,0xffffff,0xc04cff,0xff8a3d];
  for(let i=0;i<n;i++){const a=r()*6.283,rr=Math.sqrt(r()),x=cx+Math.cos(a)*rr*4.5,y=cy+Math.sin(a)*rr*2.2;M.makeTranslation(x,GG.groundZ(x,y)+.25,-y);im.setMatrixAt(i,M);im.setColorAt(i,C.set(cols[i%5]))}
  im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;grp.add(im);
}
function planSignature(h,S){
  G3D.chSpot=null;G3D.shSpot=null;G3D.chLook=null;
  const c0=h.c[0],c1=h.c[Math.min(3,h.c.length-1)];let dx=c1[0]-c0[0],dy=c1[1]-c0[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;
  const nx=-dy,ny=dx,at=(b,s)=>[c0[0]+dx*b+nx*s,c0[1]+dy*b+ny*s],idx=GG.holeIndex||0,nH=GG.holeCount||18;
  if(idx===nH-1||idx===8){const e=h.c[h.c.length-1],e0=h.c[Math.max(0,h.c.length-4)];let ex=e[0]-e0[0],ey=e[1]-e0[1];const eL=Math.hypot(ex,ey)||1;ex/=eL;ey/=eL;const ea=(b,s)=>[e[0]+ex*b-ey*s,e[1]+ey*b+ex*s],cs=[];for(const b of[70,90,110,140,170])for(const s2 of[0,40,-40,80,-80])cs.push(ea(b,s2));G3D.chSpot=freeSpot(h,S,cs,40);G3D.chLook=e}
  if(!G3D.chSpot&&(idx===0||idx===nH-1||idx===8||idx===9))G3D.chSpot=freeSpot(h,S,[at(5,110),at(5,-110),at(-25,100),at(-25,-100),at(30,130),at(30,-130),at(-95,70),at(-95,-70),at(-120,0),at(-140,60),at(-140,-60)],60);
  if(idx%9===3||idx%9===4)G3D.shSpot=freeSpot(h,S,[at(-30,30),at(-30,-30),at(-45,22),at(-45,-22)],22);
}
function buildSignature(h,S){
  const c0=h.c[0],c1=h.c[Math.min(3,h.c.length-1)];let dx=c1[0]-c0[0],dy=c1[1]-c0[1];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;
  const nx=-dy,ny=dx,yaw=Math.atan2(dx,dy),at=(b,s)=>[c0[0]+dx*b+nx*s,c0[1]+dy*b+ny*s];
  const idx=(GG.holeIndex!=null?GG.holeIndex:0),nH=GG.holeCount||18;
  // 티 옆 표지석 + 꽃밭
  const name=(GG.courseName||'').slice(0,10);
  const st=signStone(name||'HOLE',`${idx+1}번 홀 · PAR ${h.par}`);const sp=at(-4,9);placeGroup(st,sp[0],sp[1],yaw+Math.PI*0.08);
  const fb=at(-9,-10);flowerBed(fb[0],fb[1],yaw);
  // 클럽하우스: 첫 홀·마지막 홀(9·18번) 티 뒤쪽
  if(G3D.chSpot){
    const q=G3D.chSpot;
    {const g=clubhouse();g.scale.setScalar(1.05);let z=1e9;for(const e of[[-25,-12],[25,-12],[-25,12],[25,12]])z=Math.min(z,GG.groundZ(q[0]+e[0],q[1]+e[1]));placeGroup(g,q[0],q[1],(()=>{const L=G3D.chLook||c0;return Math.atan2(L[0]-q[0],L[1]-q[1])})(),z+.2)}
  }
  // 그늘집: 중간 홀(4·5·13·14번 근처)
  if(G3D.shSpot)placeGroup(shelter(),G3D.shSpot[0],G3D.shSpot[1],yaw);
}

/* ---------- 홀 만들기 ---------- */
G3D.build=function(h){
  if(!G3D.ready||!h||!h.jp||!(h.v2||h.photo||h.real)||!h.c){G3D.on=false;if(cv3)cv3.style.display='none';return}
  if((h.photo||(h.real&&h.real.img))&&!h._pimg){const im=new Image();im.onload=()=>{h._pimg=im;if(GG.hole===h)G3D.build(h)};im.src='/courses/'+(h.real&&h.real.img||h.img);G3D.on=false;return}
  try{
    if(grp){scene.remove(grp);grp.traverse(o=>{try{if(o.geometry)o.geometry.dispose();const ms=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);for(const m of ms){if(m.map&&m.map.dispose)m.map.dispose();m.dispose()}}catch(e){}})}
    grp=new T.Group();scene.add(grp);
    const S=shapes(h);
    let [x0,y0,x1,y1]=bbox([h.c].concat(S.ip));
    const m=260;x0-=m;y0-=m*.6;x1+=m;y1+=m;
    planSignature(h,S);
    const keep=(t)=>!(G3D.chSpot&&Math.hypot(t[0]-G3D.chSpot[0],t[1]-G3D.chSpot[1])<48)&&!(G3D.shSpot&&Math.hypot(t[0]-G3D.shSpot[0],t[1]-G3D.shSpot[1])<9)&&Math.hypot(t[0]-h.c[0][0],t[1]-h.c[0][1])>16;
    const trees=treeList(h,S,[x0,y0,x1,y1]).filter(keep);
    const tex=holeTexture(h,S,[x0,y0,x1,y1],trees);
    buildTerrain(h,S,[x0,y0,x1,y1],tex);
    buildWater(S);
    buildBoundaries(h,S);
    buildTrees(h,trees);
    try{buildSignature(h,S)}catch(e){console.warn('signature',e)}
    G3D.hole=h;G3D.on=true;if(cv3)cv3.style.display='block';
  }catch(e){console.warn('3D 홀 생성 실패',e);G3D.on=false;if(cv3)cv3.style.display='none';}
};

/* ---------- 매 프레임 ---------- */
G3D.render=function(t){
  if(!G3D.on||G3D.hole!==GG.hole)return false;
  const n=.3,far=6000,cam=GG.cam,F=GG.F,W=GG.W,Hh=GG.Hh,hor=GG.hor;
  camera.position.set(cam.x,cam.h,-cam.y);
  camera.rotation.set(0,-cam.a,0);
  camera.projectionMatrix.makePerspective(-W/2/F*n,W/2/F*n,hor/F*n,-(Hh-hor)/F*n,n,far);
  if(G3D.dbg){const d=G3D.dbg;scene.fog.far=d.fog||2400;camera.position.set(d.x,d.h,-d.y);camera.rotation.set(d.p||0,-(d.a||0),0);camera.fov=50;camera.aspect=W/Hh;camera.near=1;camera.far=8000;camera.updateProjectionMatrix()}
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  skyMesh.position.copy(camera.position);
  FADE.uCam.value.copy(camera.position);
  {const p=GG.pin(),dx=p.x-cam.x,dy=p.y-cam.y,L=Math.hypot(dx,dy)||1;FADE.uDir.value.set(dx/L,0,-dy/L);FADE.uLen.value=G3D._nofade?0:Math.min(280,L-6)}
  scene.children.forEach(o=>{if(o.userData.far){const f=o.userData.off||[0,0];o.position.x=camera.position.x+f[0];o.position.z=camera.position.z+f[1]}});
  renderer.render(scene,camera);
  return true;
};

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
})();
