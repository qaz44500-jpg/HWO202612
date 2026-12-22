/* =========================================================
   3D 타자기 화면 (3dmodel/type.glb)
   - 2D 화면(main.js의 DOM)이 상태의 원본. 2D는 화면에서만 숨기고,
     여기서 매 프레임 그 상태를 읽어 3D 모델에 그대로 반영한다.
     (키 눌림, 스위치, 다이얼, 해머, 종이, 문구창, LCD, 진행 LED)
   - 3D에서 누른 키·스위치·다이얼은 main.js의 TW 함수로 2D와 똑같이 처리.
   - three.js를 불러오지 못하거나 WebGL이 없으면 2D 화면이 그대로 보인다.
   모델 단위: glb 원본 좌표(가로 120, 문구창 바 길이 102)
   ========================================================= */
const TW=window.TW;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const html=document.documentElement;

/* ---------- 불러오기 진행률 (타자기 아래) : three.js 0→10%, 모델 10→90%, 조립 90→100% ---------- */
let shownPct=-1;
function setLoad(p){
  p=Math.max(0,Math.min(100,Math.floor(p)));if(p<=shownPct)return;shownPct=p;
  const bar=$('#load3dBar'),t=$('#load3dPct');if(bar)bar.style.width=p+'%';if(t)t.textContent='LOADING 3D · '+p+'%';
}
function fail(err){
  console.error('3D view failed',err);
  const h=$('#view3d');if(h)h.remove();
  html.classList.remove('three-loading','three-on');   // 2D 화면으로
  dispatchEvent(new Event('resize'));                   // 진행률 칸이 빠진 만큼 2D 크기 다시 맞춤
}
setLoad(0);
let THREE,GLTFLoader;
try{
  THREE=await import('three');setLoad(7);
  ({GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'));setLoad(10);
}catch(e){fail(e);throw e}

/* 2D 기계 좌표(px) → 3D: 2D 문구창 바(984px)와 3D 문구창 바(102)를 맞춤 */
const S=102/984;
const MX=px=>(px-525)*S;            // 2D 기계 x → 3D x (2D 기계 가로 1050의 가운데 = 0)
const deg=d=>d*Math.PI/180;

/* 2D 팔레트 (css/style.css :root) */
const C={body:'#D4BD9C',plate:'#F5EBDC',paper:'#FFFAF7',ink:'#1f1d1b',hot:'#FD5800',orange:'#FA7831',
  orangeSkirt:'#A45525',cap:'#FFF6ED',skirt:'#D9D9D9',bar:'#393939',barCap:'#332828',hammer:'#262626'};

/* ---------- 모델 불러오기 ----------
   서버에서는 3dmodel/type.glb를 받으며 진행률 표시.
   파일로 열었을 때(.glb 직접 읽기 불가)는 js/model/p00.js~ 조각(base64)을 받아 조각 수로 진행률 표시 */
const GLB_SIZE=5428952,MODEL_PARTS=16;
async function loadGLB(){
  try{
    const r=await fetch(new URL('../3dmodel/type.glb',import.meta.url));
    if(r.ok){
      const total=+r.headers.get('content-length')||GLB_SIZE;
      if(!r.body)return await r.arrayBuffer();
      const rd=r.body.getReader(),chunks=[];let got=0;
      for(;;){const {done,value}=await rd.read();if(done)break;chunks.push(value);got+=value.length;setLoad(10+80*Math.min(1,got/total))}
      const u=new Uint8Array(got);let o=0;for(const c of chunks){u.set(c,o);o+=c.length}
      return u.buffer;
    }
  }catch(_){}
  const parts=window.TYPE_GLB_PARTS=[];let done=0;
  await Promise.all(Array.from({length:MODEL_PARTS},(_,i)=>new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=new URL('./model/p'+String(i).padStart(2,'0')+'.js',import.meta.url).href;
    s.onload=()=>{done++;setLoad(10+80*done/MODEL_PARTS);s.remove();res()};s.onerror=rej;document.head.appendChild(s);
  })));
  const b=atob(parts.join('')),u=new Uint8Array(b.length);
  for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
  delete window.TYPE_GLB_PARTS;return u.buffer;
}

/* ---------- 렌더러 / 장면 ---------- */
const host=document.createElement('div');host.id='view3d';document.body.prepend(host);
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){fail(e);throw e}   // WebGL 없음 → 2D
renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const canvas=renderer.domElement;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(28,1,1,3000);

scene.add(new THREE.HemisphereLight(0xfff8ee,0x56685a,1.25));
const key=new THREE.DirectionalLight(0xffffff,1.7);key.position.set(60,220,140);key.castShadow=true;
key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-110,right:110,top:110,bottom:-110,near:10,far:600});
key.shadow.bias=-0.0004;key.shadow.normalBias=0.4;scene.add(key);
const fill=new THREE.DirectionalLight(0xfff4e6,0.45);fill.position.set(-120,80,160);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),new THREE.ShadowMaterial({opacity:.22}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);

const std=(o)=>new THREE.MeshStandardMaterial(Object.assign({roughness:.6,metalness:0},o));
const anis=renderer.capabilities.getMaxAnisotropy();
function canvasTex(cv){const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=anis;return t}
/* 2D 캔버스를 붙일 평면 (빛 영향 없이 선명하게) */
function screenPlane(cv,w,h,opt={}){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial(Object.assign({map:canvasTex(cv),transparent:true,toneMapped:false,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2},opt)));
  m.renderOrder=2;return m;
}
/* 메시 정점 색을 영역별로 칠함 (fn(월드좌표,색)) */
function tint(mesh,fn){
  const g=mesh.geometry,p=g.attributes.position,col=new Float32Array(p.count*3),v=new THREE.Vector3(),c=new THREE.Color();
  mesh.updateMatrixWorld(true);
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);fn(v,c);col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
}
const wbox=o=>new THREE.Box3().setFromObject(o);

/* 한 점을 중심으로 메시들을 돌리기 위한 축 그룹 */
function pivot(meshes,at){
  const g=new THREE.Group();g.position.copy(at);scene.add(g);g.updateMatrixWorld(true);
  meshes.forEach(m=>g.attach(m));return g;
}

/* ---------- 2D 글꼴 ---------- */
const FONT=TW.FONT;
function fitText(g,t,maxW){if(g.measureText(t).width<=maxW)return t;while(t.length&&g.measureText(t+'…').width>maxW)t=t.slice(0,-1);return t+'…'}

let ready=false;
const parts={};          // 3D 부품
const keys=[];           // {code,mesh,btn,cv,tex,down}

async function init(){
  const buf=await loadGLB();setLoad(92);
  const gltf=await new Promise((res,rej)=>new GLTFLoader().parse(buf,'',res,rej));setLoad(96);
  const root=gltf.scene;root.scale.setScalar(1000);scene.add(root);root.updateMatrixWorld(true);
  const M={};root.traverse(o=>{if(o.isMesh){M[o.name]=o;o.castShadow=true;o.receiveShadow=true}});
  const node=n=>{let r=null;root.traverse(o=>{if(o.name===n&&!r)r=o});return r};

  /* 본체: 위쪽 하우징(종이 홈·앞뒤 턱)은 크림색, 나머지는 베이지 — 2D와 같은 두 가지 색 */
  const plate=new THREE.Color(C.plate),body=new THREE.Color(C.body);
  tint(M['개체_1'],(v,c)=>c.copy(v.y>36||(v.z<-36.8&&v.y>27.5)?plate:body));
  M['개체_1'].material=std({vertexColors:true,roughness:.62});

  /* 문구창 바·양쪽 캡, 해머, LCD 몸체 */
  M['개체_4'].material=std({color:C.bar,roughness:.5});
  M['개체_8'].material=M['개체_9'].material=std({color:C.barCap,roughness:.5});
  /* 문구창 바를 앞뒤·위아래로 키워 글자를 크게 (종이는 바 밑으로 지나감) */
  parts.bar=pivot([M['개체_4'],M['개체_8'],M['개체_9']],new THREE.Vector3(0,39.91,-44.55));
  parts.bar.scale.set(1,1.3,1.45);parts.bar.updateMatrixWorld(true);
  ['개체_5','개체_6','개체_7'].forEach(n=>M[n].material=std({color:C.hammer,roughness:.45}));
  M['개체_27'].material=std({color:'#413C3C',roughness:.5});

  /* ---- 자판: 모델의 행(z)·순서(x)를 2D 키보드 행·순서와 짝지음 ---- */
  const keyMeshes=node('자판').children.filter(o=>o.isMesh);
  const rowsZ=[];
  keyMeshes.forEach(m=>{const b=wbox(m);m.userData.box=b;m.userData.cz=(b.min.z+b.max.z)/2;m.userData.cx=(b.min.x+b.max.x)/2;
    let r=rowsZ.find(r=>Math.abs(r.z-m.userData.cz)<2.5);if(!r){r={z:m.userData.cz,list:[]};rowsZ.push(r)}r.list.push(m)});
  rowsZ.sort((a,b)=>a.z-b.z);rowsZ.forEach(r=>r.list.sort((a,b)=>a.userData.cx-b.userData.cx));
  const code2el=TW.KEYEL,el2code=new Map(Object.entries(code2el).map(([c,e])=>[e,c]));
  const domRows=$$('#kb .row').map(r=>[...r.querySelectorAll('button.key')]);
  const ray=new THREE.Raycaster();
  rowsZ.forEach((r,ri)=>r.list.forEach((m,ki)=>{
    const btn=domRows[ri]&&domRows[ri][ki];const code=btn&&el2code.get(btn);if(!code)return;
    const b=m.userData.box,isO=code==='Finish';
    const capC=new THREE.Color(isO?C.orange:C.cap),skC=new THREE.Color(isO?C.orangeSkirt:C.skirt);
    tint(m,(v,c)=>c.copy(v.y>b.max.y-0.9?capC:skC));
    m.material=std({vertexColors:true,roughness:.5});
    m.userData.code=code;
    /* 키 윗면 라벨 (2D 키캡 글자를 그대로 옮김) */
    ray.set(new THREE.Vector3(m.userData.cx,b.max.y+20,m.userData.cz),new THREE.Vector3(0,-1,0));
    const h=ray.intersectObject(m)[0];
    const wu=(b.max.x-b.min.x)*0.94,du=(b.max.z-b.min.z)*0.94;
    const cv=document.createElement('canvas');cv.height=128;cv.width=Math.round(128*wu/du);
    const lab=screenPlane(cv,wu,du);
    lab.rotation.x=-Math.PI/2;
    lab.position.set(m.userData.cx,(h?h.point.y:b.max.y)+0.04,m.userData.cz);
    m.add(lab);   // 키와 함께 움직임 (키 메시의 월드 변환 = 단위행렬)
    keys.push({code,mesh:m,btn,cv,tex:lab.material.map,y:0});
  }));
  parts.keys=keys;

  /* ---- 스위치: 모델은 처음 상태(FREE 내림, AUTO·KOR 올림, 전원 켬)로 만들어져 있음 ---- */
  const swPivot=(n)=>{const b=wbox(M[n]);return pivot([M[n]],new THREE.Vector3((b.min.x+b.max.x)/2,26.9,-28.9))};
  const cream=std({color:'#F7EEE2',roughness:.45});
  M['개체_10'].material=M['개체_12'].material=M['개체_13'].material=cream;
  parts.sw=[
    {g:swPivot('개체_10'),sel:'#swFree',on:()=>!$('#swFree').classList.contains('down'),modelOn:false},
    {g:swPivot('개체_13'),sel:'#swAuto',on:()=>!$('#swAuto').classList.contains('down'),modelOn:true},
    {g:swPivot('개체_12'),sel:'#swLang',on:()=>!$('#swLang').classList.contains('down'),modelOn:true},
    {g:swPivot('개체_11'),sel:'#power',on:()=>TW.powerOn,modelOn:true}
  ];
  parts.sw.forEach(s=>{s.a=0;s.g.traverse(o=>{if(o.isMesh)o.userData.sel=s.sel})});

  /* ---- 전원 LED ---- */
  parts.led=M['개체_26'];parts.led.material=std({color:'#6b5a4a',emissive:C.orange,emissiveIntensity:0});

  /* ---- 볼륨 다이얼: 패널 면에 수직인 축으로 회전 ---- */
  const db=wbox(M['개체_3']);
  parts.dialAxis=new THREE.Vector3(0,0.51,0.86).normalize();
  parts.dial=pivot([M['개체_3'],M['개체_28']],new THREE.Vector3(-48,(db.min.y+db.max.y)/2,(db.min.z+db.max.z)/2));
  M['개체_3'].material=M['개체_28'].material=std({color:C.cap,roughness:.45});
  parts.dial.traverse(o=>{if(o.isMesh)o.userData.dial=true});
  parts.dialQ0=parts.dial.quaternion.clone();

  /* ---- 해머(활자표시기) ---- */
  parts.hammer=pivot([M['개체_5'],M['개체_6'],M['개체_7']],new THREE.Vector3(-47,35,-37));
  parts.hammer0=parts.hammer.position.clone();
  parts.barMesh=M['개체_4'];

  /* ---- 배기구멍 진행 LED 17개 (2D 진행 LED 26칸의 진행률을 나눠 표시) ---- */
  /* 본체에 위에서 광선을 쏴 배기구멍(움푹한 곳)의 위치·폭·바닥 높이를 찾음 */
  parts.vents=[];
  const runs=[];let run=null;
  for(let x=-32;x<=32;x+=0.1){
    ray.set(new THREE.Vector3(x,60,-21),new THREE.Vector3(0,-1,0));
    const h=ray.intersectObject(M['개체_1'])[0],gap=h&&h.point.y<20;
    if(gap){if(!run){run={a:x,y:h.point.y};runs.push(run)}run.b=x;run.y=Math.min(run.y,h.point.y)}else run=null;
  }
  /* 배기구멍 안을 채우는 LED 블록 (윗면은 구멍 테두리보다 약간 아래) */
  runs.filter(r=>r.b-r.a>0.4).forEach(r=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry((r.b-r.a)*0.85,3.7,3),std({color:'#3d322c',emissive:C.orange,emissiveIntensity:0,roughness:.4}));
    m.position.set((r.a+r.b)/2,r.y+1.85,-21);m.castShadow=false;scene.add(m);parts.vents.push(m);
  });

  /* ---- 종이: 2D 종이창(923×414px)을 캔버스로 그려 문구창 바 뒤에 세움 ---- */
  buildPaper();
  /* ---- 문구창 바 윗면 글자 ---- */
  buildStrip();
  /* ---- LCD 화면 ---- */
  buildLCD();
  /* ---- 스위치 이름표 (본체 앞턱 위) ---- */
  [['FREE',-35.5],['VOL',-48],['AUTO',34.5],['KOR·ENG',42.5],['POWER',51.5]].forEach(([t,x])=>engrave(t,x,-34.6));

  ready=true;
  setLoad(100);html.classList.remove('three-loading');html.classList.add('three-on');
  resize();
  document.fonts&&document.fonts.ready.then(()=>{dirtyAll()});
  requestAnimationFrame(loop);
}

/* ---------- 이름표: 앞턱 윗면(y 36.46)에 얕게 새긴 글자 ---------- */
function engrave(text,x,z){
  const cv=document.createElement('canvas');cv.width=256;cv.height=48;const g=cv.getContext('2d');
  g.font='26px '+FONT;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#8b7656';
  if('letterSpacing' in g)g.letterSpacing='3px';g.fillText(text,128,25);
  const p=screenPlane(cv,10.7,2.0);p.rotation.x=-Math.PI/2;p.position.set(x,36.5,z);scene.add(p);
}

/* ---------- 종이 ---------- */
/* 2D 종이창(923×414px) + 아래로 본체 속에 들어가는 여분(EXT).
   종이는 해머와 같은 기울기(면 법선 0,0.8,0.6)로 해머 바로 뒤에 놓여, 2D처럼
   현재 인쇄 줄은 바 아래(해머 집게 사이)에 보이고 그 위 줄들은 바 밑을 지나 뒤로 올라간다 */
const PW=923,PH=414,EXT=110,PHC=PH+EXT,PR=2;
const PRINT_Y=TW.PW_H-TW.LINE_GAP+TW.LH/2;   // 2D 종이창에서 현재 줄 가운데 (=388px)
let paperCv,paperG,sheetCv,sheetG,sigImg=null,paperDirty=true,paperKey='';
const PAPER_N=new THREE.Vector3(0,0.8,0.6),PAPER_U=new THREE.Vector3(0,0.6,-0.8);
function buildPaper(){
  paperCv=document.createElement('canvas');paperCv.width=PW*PR;paperCv.height=PHC*PR;paperG=paperCv.getContext('2d');
  sheetCv=document.createElement('canvas');sheetCv.width=PW*PR;sheetCv.height=PHC*PR;sheetG=sheetCv.getContext('2d');
  const w=PW*S,h=PHC*S,LINE_S=1.2;   // 해머 몸통 가운데에서 종이면을 따라 1.2 위 = 집게 사이 = 현재 줄
  const p=screenPlane(paperCv,w,h,{transparent:true,depthWrite:true,side:THREE.DoubleSide});
  p.geometry.translate(MX(58+PW/2),LINE_S+(PRINT_Y-PHC/2)*S,0);
  p.renderOrder=1;
  const g=new THREE.Group();
  g.position.set(0,34.65,-36.95).addScaledVector(PAPER_N,-0.9);   // 해머 몸통 가운데 바로 뒤
  g.rotation.x=-Math.acos(0.6);                                   // 로컬 +y → PAPER_U, +z → PAPER_N
  g.add(p);scene.add(g);
  parts.paper=p;
  /* 서명: 글자는 웹폰트가 적용되도록 캔버스에 직접 씀 */
  const svg=TW.SIG_SVG.replace(/<text[\s\S]*?<\/text>/,'');
  sigImg=new Image();sigImg.onload=()=>paperDirty=true;sigImg.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
  new MutationObserver(()=>paperDirty=true).observe($('.paper-window'),{subtree:true,childList:true,attributes:true,characterData:true});
}
function ty(el){const t=getComputedStyle(el).transform;return t&&t!=='none'?new DOMMatrixReadOnly(t).m42:0}
function drawSheet(el){
  const g=sheetG,Y=ty(el),x0=el.offsetLeft,w=el.offsetWidth,h=el.offsetHeight,cut=el.classList.contains('cut');
  g.setTransform(PR,0,0,PR,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,PW,PHC);
  if(Y>PHC||Y+h<0)return;
  g.fillStyle=C.paper;g.fillRect(x0,Y,w,h);
  g.globalCompositeOperation='destination-out';
  for(let x=x0-4+11.845;x<x0+w+12;x+=23.69){g.beginPath();g.arc(x,Y,8.46,0,Math.PI*2);g.fill();if(cut){g.beginPath();g.arc(x,Y+h,8.46,0,Math.PI*2);g.fill()}}
  g.globalCompositeOperation='source-over';
  const sig=el.querySelector('.sig');
  if(sig&&sigImg&&sigImg.complete){
    const sx=x0+sig.offsetLeft,sy=Y+sig.offsetTop,k=TW.SIG_H/43.4;
    g.drawImage(sigImg,sx,sy,TW.SIG_W,TW.SIG_H);
    g.fillStyle='#231815';g.textAlign='left';g.textBaseline='alphabetic';
    g.font='800 '+(36*k)+'px "Big Shoulders Display","Arial Narrow",Impact,sans-serif';
    if('letterSpacing' in g)g.letterSpacing=(3.6*k)+'px';
    g.fillText('HAND WORK ORANGE',sx+66.01*k,sy+32.4*k);
    if('letterSpacing' in g)g.letterSpacing='0px';
  }
  const lines=el.querySelector('.lines');if(!lines)return;
  const lx=x0+lines.offsetLeft;
  g.font=TW.FS+'px '+FONT;g.textAlign='center';g.textBaseline='middle';
  for(const ln of lines.children){
    const lt=Y+parseFloat(ln.style.top||0);if(lt>PHC||lt+TW.LH<0)continue;
    for(const ch of ln.children){
      const t=ch.textContent;if(!t||t===' ')continue;
      g.globalAlpha=parseFloat(ch.style.opacity||1);
      g.fillStyle=ch.classList.contains('hot')?C.hot:C.ink;
      g.fillText(t,lx+parseFloat(ch.style.left)+parseFloat(ch.style.width)/2,lt+TW.LH/2+1);
    }
  }
  g.globalAlpha=1;
}
function updatePaper(){
  const sheets=[$('#paper'),...$$('.paper-window .sheet')];
  const k=sheets.map(e=>ty(e)+':'+e.offsetHeight).join('|');
  if(k!==paperKey){paperKey=k;paperDirty=true}
  if(!paperDirty)return;paperDirty=false;
  const g=paperG;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,paperCv.width,paperCv.height);
  for(const s of sheets){drawSheet(s);g.drawImage(sheetCv,0,0)}
  /* 2D와 같은 위쪽 페이드(0→90px) */
  const gr=g.createLinearGradient(0,0,0,90*PR);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(1,'rgba(0,0,0,0)');
  g.globalCompositeOperation='destination-out';g.fillStyle=gr;g.fillRect(0,0,paperCv.width,90*PR);g.globalCompositeOperation='source-over';
  parts.paper.material.map.needsUpdate=true;
}

/* ---------- 문구창 바 글자 ---------- */
/* 글자 크기: 2D 19.5px → 24px (Share Tech Mono 24px의 글자 폭 = 12px 칸 그대로라 종이 칸과 위치가 맞음) */
const BW=984,BR=3,TXT=24/19.5;
let BH=40,stripCv,stripG,stripDirty=true,stripKey='';
function buildStrip(){
  /* 키운 바의 윗면을 광선으로 찾아, 앞뒤 두 점을 지나는 면에 글자판을 붙임 */
  const bb=wbox(parts.barMesh),rc2=new THREE.Raycaster(),pts=[];
  const zf=bb.max.z-(bb.max.z-bb.min.z)*0.18,zb=bb.min.z+(bb.max.z-bb.min.z)*0.18;
  for(const z of [zf,zb]){rc2.set(new THREE.Vector3(0,bb.max.y+10,z),new THREE.Vector3(0,-1,0));const h=rc2.intersectObject(parts.barMesh)[0];pts.push(h?h.point:new THREE.Vector3(0,bb.max.y,z))}
  const along=pts[1].clone().sub(pts[0]),len=along.length()*1.25;
  BH=len/S;
  stripCv=document.createElement('canvas');stripCv.width=BW*BR;stripCv.height=Math.round(BH*BR);stripG=stripCv.getContext('2d');
  const p=screenPlane(stripCv,102,len);
  p.rotation.x=-Math.PI/2+Math.atan2(along.y,-along.z);
  p.position.copy(pts[0]).add(pts[1]).multiplyScalar(.5);p.position.y+=0.06;scene.add(p);parts.strip=p;
  new MutationObserver(()=>stripDirty=true).observe($('.bar'),{subtree:true,childList:true,attributes:true,characterData:true});
}
function updateStrip(){
  const inner=$('.ruler-inner');if(!inner)return;
  const cs=getComputedStyle(inner),tx=cs.transform!=='none'?new DOMMatrixReadOnly(cs.transform).m41:0,op=parseFloat(cs.opacity);
  const k=tx+':'+op;if(k!==stripKey){stripKey=k;stripDirty=true}
  if(!stripDirty)return;stripDirty=false;
  const g=stripG;g.setTransform(BR,0,0,BR,0,0);g.clearRect(0,0,BW,BH);
  g.textBaseline='middle';
  for(const s of inner.children){
    const cl=s.classList;const x=tx+parseFloat(s.style.left||0);if(x>BW||x<-400)continue;
    let size=19.5,col='#fff',al=1;
    if(cl.contains('rc')){if(cl.contains('nl')){size=15;al=.35}else if(cl.contains('done'))al=.28;else if(cl.contains('cur'))col=C.orange}
    else if(cl.contains('rsrc')){size=16;al=.55}else if(cl.contains('rfree')){size=17;al=.6}
    g.globalAlpha=al*op;g.fillStyle=col;g.font=(size*TXT)+'px '+FONT;
    if(cl.contains('rc')){g.textAlign='center';g.fillText(s.textContent,x+parseFloat(s.style.width||12)/2,BH/2+1)}
    else{g.textAlign='left';g.fillText(s.textContent,x,BH/2+1)}
  }
  const si=$('.seginfo');
  if(si&&si.textContent){g.globalAlpha=.45*(TW.powerOn?1:0);g.fillStyle='#fff';g.font='15px '+FONT;g.textAlign='center';g.fillText(si.textContent,BW-22-17,BH/2+1)}
  g.globalAlpha=1;parts.strip.material.map.needsUpdate=true;
}

/* ---------- LCD (앞면 52×7) ---------- */
let lcdCv,lcdG,lcdKey='';
function buildLCD(){
  lcdCv=document.createElement('canvas');lcdCv.width=1040;lcdCv.height=140;lcdG=lcdCv.getContext('2d');
  const n=new THREE.Vector3(0,0.5,0.866);
  const p=screenPlane(lcdCv,51.2,6.6,{transparent:false});p.rotation.x=-Math.atan2(n.y,n.z);
  p.position.set(0,30.64,-27.34).addScaledVector(n,0.05);scene.add(p);parts.lcd=p;
}
function updateLCD(){
  const s=TW.lcd,k=JSON.stringify(s);if(k===lcdKey)return;lcdKey=k;
  const g=lcdG,W=lcdCv.width,H=lcdCv.height;
  const gr=g.createLinearGradient(0,0,0,H);
  if(s.on){gr.addColorStop(0,'#b9c497');gr.addColorStop(1,'#a3ae80')}else{gr.addColorStop(0,'#77806a');gr.addColorStop(1,'#6c745f')}
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  const sh=g.createLinearGradient(0,0,0,18);sh.addColorStop(0,'rgba(0,0,0,.28)');sh.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sh;g.fillRect(0,0,W,18);
  if(s.on){
    g.fillStyle='#232f1d';g.textBaseline='middle';
    if('letterSpacing' in g)g.letterSpacing='2px';
    g.font='40px '+FONT;g.textAlign='right';const sw=g.measureText(s.side).width;g.fillText(s.side,W-26,46);
    g.textAlign='left';g.fillText(fitText(g,s.l1,W-80-sw),26,46);
    g.font='32px '+FONT;g.fillText(fitText(g,s.l2,W-52),26,100);
    if('letterSpacing' in g)g.letterSpacing='0px';
  }
  parts.lcd.material.map.needsUpdate=true;
}

/* ---------- 키 라벨: 2D 키캡의 글자 위치·크기·색을 그대로 캔버스에 ---------- */
let labelMode='';
function drawKeyLabel(k){
  const g=k.cv.getContext('2d'),W=k.cv.width,H=k.cv.height;g.clearRect(0,0,W,H);
  const cap=k.btn.querySelector('.cap');if(!cap)return;
  const cr=cap.getBoundingClientRect();if(!cr.height)return;
  const sc=H/cr.height*1.04;          // 2D 키캡 높이 → 캔버스 높이 (3D 키캡 윗면이 조금 좁아 살짝 키움)
  const walker=document.createTreeWalker(cap,NodeFilter.SHOW_TEXT);let n;
  while((n=walker.nextNode())){
    const t=n.textContent.trim();if(!t)continue;
    const el=n.parentElement,cs=getComputedStyle(el);
    const rg=document.createRange();rg.selectNodeContents(n);const r=rg.getBoundingClientRect();
    let op=1;for(let e=el;e&&e!==cap.parentElement;e=e.parentElement)op*=parseFloat(getComputedStyle(e).opacity);
    const fs=parseFloat(cs.fontSize)*(cr.height/cap.offsetHeight)*sc;
    g.font=cs.fontWeight+' '+fs+'px '+cs.fontFamily;g.fillStyle=cs.color;g.globalAlpha=op;
    if('letterSpacing' in g)g.letterSpacing=(parseFloat(cs.letterSpacing)||0)*sc+'px';
    g.textAlign='center';g.textBaseline='middle';
    g.fillText(t,W/2+((r.left+r.right)/2-(cr.left+cr.right)/2)*sc,H/2+((r.top+r.bottom)/2-(cr.top+cr.bottom)/2)*sc);
  }
  g.globalAlpha=1;k.tex.needsUpdate=true;
}
function updateKeyLabels(force){
  const mode=document.body.className+'|'+TW.inputMode;
  if(!force&&mode===labelMode)return;labelMode=mode;keys.forEach(drawKeyLabel);
}
function dirtyAll(){paperDirty=stripDirty=true;lcdKey='';updateKeyLabels(true)}

/* ---------- 매 프레임: 2D 상태를 3D에 반영 ---------- */
const v3=new THREE.Vector3(),q=new THREE.Quaternion();
let last=performance.now();
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const ease=1-Math.exp(-dt*28);
  /* 키 */
  for(const k of keys){
    const c=k.btn.classList,t=c.contains('down')?-1.4:c.contains('latched')?-0.7:0;
    k.y+=(t-k.y)*(t<k.y?1:ease);k.mesh.position.y=k.y;
  }
  updateKeyLabels(false);
  /* 스위치: 모델 자세 기준 ±22° */
  for(const s of parts.sw){const t=s.on()===s.modelOn?0:(s.modelOn?deg(22):deg(-22));s.a+=(t-s.a)*ease;s.g.rotation.x=s.a}
  /* 전원 LED */
  parts.led.material.emissiveIntensity+=((TW.powerOn?2.2:0)-parts.led.material.emissiveIntensity)*ease;
  /* 다이얼: 2D와 같은 −135°(OFF)~+135°(100) */
  const ang=-deg(TW.volume*2.7-135);q.setFromAxisAngle(parts.dialAxis,ang);parts.dial.quaternion.copy(q).multiply(parts.dialQ0);
  /* 해머: 2D 해머의 실제(애니메이션 중) 위치·튕김을 그대로 */
  const hm=$('#hammer');if(hm){
    const cs=getComputedStyle(hm),cx=78+parseFloat(cs.left)+parseFloat(cs.width)/2;
    let dx=0,dy=0;if(cs.transform&&cs.transform!=='none'){const m=new DOMMatrixReadOnly(cs.transform);dx=m.m41;dy=m.m42}
    parts.hammer.position.copy(parts.hammer0).addScaledVector(PAPER_U,-dy*S);parts.hammer.position.x=MX(cx+dx);   // 튕김은 종이면을 따라
  }
  /* 배기구멍 진행 LED */
  const lv=$$('#grille .slot').reduce((a,s)=>a+(parseFloat(s.style.getPropertyValue('--lv'))||0),0)/26;
  const nv=parts.vents.length;
  parts.vents.forEach((m,i)=>{const t=Math.max(0,Math.min(1,lv*nv-i))*2.2;m.material.emissiveIntensity+=(t-m.material.emissiveIntensity)*ease});
  updatePaper();updateStrip();updateLCD();
  renderer.render(scene,camera);
  requestAnimationFrame(loop);
}

/* ---------- 카메라: 기계와 종이 전체가 화면에 들어오도록 ----------
   기본 시점 = 탑뷰에서 앞쪽으로 30° 기울임. 마우스 오른쪽 버튼 드래그로 시점 회전, 휠로 줌,
   빈 곳 더블클릭으로 기본 시점 복귀 */
const BOUNDS=[];[-62,62].forEach(x=>[0,42].forEach(y=>[-64,30].forEach(z=>BOUNDS.push(new THREE.Vector3(x,y,z)))));
[-48,48].forEach(x=>BOUNDS.push(new THREE.Vector3(x,60,-72)));     // 종이 윗끝
const TARGET=new THREE.Vector3(0,24,-16);
const VIEW0={yaw:0,pitch:deg(60)};          // pitch = 수평면에서 올려다본 각 (90° = 탑뷰)
const view={yaw:VIEW0.yaw,pitch:VIEW0.pitch,fit:300,zoom:1};   // 거리 = fit(창에 꼭 맞는 거리) × zoom(휠)
const ZOOM_MIN=0.35,ZOOM_MAX=2.2;
const viewDir=(yaw,pitch)=>new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
function placeCamera(){
  camera.position.copy(TARGET).addScaledVector(viewDir(view.yaw,view.pitch),view.fit*view.zoom);
  camera.lookAt(TARGET);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function resize(){
  const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;
  /* 거리는 기본 시점 기준으로 맞춤 (회전해도 크기 유지) */
  const keep={yaw:view.yaw,pitch:view.pitch,zoom:view.zoom};view.yaw=VIEW0.yaw;view.pitch=VIEW0.pitch;view.zoom=1;
  let lo=50,hi=2000;
  for(let i=0;i<30;i++){
    view.fit=(lo+hi)/2;placeCamera();
    const ok=BOUNDS.every(p=>{v3.copy(p).project(camera);return Math.abs(v3.x)<0.94&&v3.y<0.96&&v3.y>-0.9});
    if(ok)hi=view.fit;else lo=view.fit;
  }
  view.fit=hi;view.yaw=keep.yaw;view.pitch=keep.pitch;view.zoom=keep.zoom;placeCamera();
}addEventListener('resize',()=>{if(ready)resize()});

/* ---------- 입력: 3D 키·스위치·다이얼 ---------- */
const rc=new THREE.Raycaster(),np=new THREE.Vector2();
function pick(e){
  const r=canvas.getBoundingClientRect();np.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
  rc.setFromCamera(np,camera);
  for(const h of rc.intersectObjects(scene.children,true)){
    for(let o=h.object;o;o=o.parent){const u=o.userData;if(u.code||u.sel||u.dial)return u}
    if(h.object!==ground&&!h.object.material.transparent)return null;   // 앞에 다른 물체가 가리면 무시
  }
  return null;
}
const held=new Map();let drag=null,orbit=null;
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
  if(!ready)return;
  if(e.button===2){   /* 오른쪽 버튼: 시점 회전 */
    e.preventDefault();orbit={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch};
    try{canvas.setPointerCapture(e.pointerId)}catch(_){}canvas.style.cursor='grabbing';return;
  }
  if(e.button!==0)return;
  const u=pick(e);if(!u)return;e.preventDefault();
  if(u.code){TW.vkDown(u.code);held.set(e.pointerId,u.code);try{canvas.setPointerCapture(e.pointerId)}catch(_){}}
  else if(u.sel)TW.click(u.sel);
  else if(u.dial){drag={id:e.pointerId,x:e.clientX,y:e.clientY,v:TW.volume};try{canvas.setPointerCapture(e.pointerId)}catch(_){}}
});
canvas.addEventListener('pointermove',e=>{
  if(orbit&&e.pointerId===orbit.id){
    view.yaw=Math.max(deg(-80),Math.min(deg(80),orbit.yaw-(e.clientX-orbit.x)*0.006));
    view.pitch=Math.max(deg(8),Math.min(deg(89),orbit.pitch+(e.clientY-orbit.y)*0.006));
    placeCamera();return;
  }
  if(drag&&e.pointerId===drag.id){TW.setVolume(drag.v+((e.clientX-drag.x)-(e.clientY-drag.y))*.6);return}
  if(ready&&e.pointerType==='mouse')canvas.style.cursor=pick(e)?'pointer':'default';
});
const release=e=>{const c=held.get(e.pointerId);if(c){TW.vkUp(c);held.delete(e.pointerId)}if(drag&&drag.id===e.pointerId)drag=null;if(orbit&&orbit.id===e.pointerId){orbit=null;canvas.style.cursor='default'}};
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);canvas.addEventListener('lostpointercapture',release);
/* 휠: 다이얼 위에서는 음량, 그 밖에서는 줌인·줌아웃 */
canvas.addEventListener('wheel',e=>{
  if(!ready)return;e.preventDefault();const u=pick(e);
  if(u&&u.dial){TW.setVolume(TW.volume+(e.deltaY<0?5:-5));return}
  const d=e.deltaMode===1?e.deltaY*33:e.deltaY;          // 줄 단위 휠도 픽셀로
  view.zoom=Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,view.zoom*Math.exp(d*0.0012)));placeCamera();
},{passive:false});
canvas.addEventListener('dblclick',e=>{if(!ready)return;const u=pick(e);if(u&&u.dial)TW.setVolume(TW.volume>0?0:TW.lastVol);else if(!u){view.yaw=VIEW0.yaw;view.pitch=VIEW0.pitch;view.zoom=1;placeCamera()}});

init().catch(fail);
