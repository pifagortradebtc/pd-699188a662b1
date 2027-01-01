{
const $=i=>document.getElementById(i), esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, phone=()=>innerWidth<=820;
// Ветви рода: ключ, подпись, цвет листвы, от кого
const BR=[
 ['direct','Мартыновка, дом Павла','#8ecbff','pavel_d'],
 ['ivan_d','Мартыновка, дом Ивана','#8ff0c0','ivan_d'],
 ['vasiliy_d','Рожновка','#f3f08a','vasiliy_d'],
 ['gavriil','Шиловичи и Ична','#ffb37a','gavriil'],
 ['stefan_f','Монастырище','#ff8d8d','stefan_f'],
 ['nikita','Новгород-Северский и Воргол','#d9a0ff','nikita'],
 ['evfimiy','Нежин','#7ce8ef','evfimiy'],
 ['root','','#f4f6ff','pop_ivan']];
const BI=Object.fromEntries(BR.map((b,i)=>[b[0],i]));
const HP=[[1600,1],[1650,7],[1780,34],[1840,52],[1930,94],[2000,112]], SP=[[1,0],[7,2],[34,16],[52,50],[72,78],[92,74],[104,40],[112,12]];
const lin=c=>c.convertSRGBToLinear();
const lerpT=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(x<=T[i][0]){const[a,b]=T[i-1],[c,d]=T[i];return b+(d-b)*(x-a)/(c-a)}return T.at(-1)[1]};
const H=y=>lerpT(HP,y);
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const plural=(n,a,b,c)=>n%10==1&&n%100!=11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;

(window.PEOPLE?Promise.resolve(window.PEOPLE):fetch('people.json').then(r=>r.json())).then(start).catch(e=>{$('wait').textContent='Не удалось загрузить дерево. Обновите страницу.';console.error(e)});

function start(P){
const N=Object.fromEntries(P.map(p=>[p.id,p]));
P.forEach(p=>{p.k=[];p.bi=BI[p.br]});P.forEach(p=>p.p&&N[p.p].k.push(p));
const root=P.find(p=>!p.p);
const walk=(p,g)=>{p.g=g;p.m=1;p.lf=p.k.length?0:1;p.k.forEach(c=>{walk(c,g+1);p.m+=c.m;p.lf+=c.lf})};walk(root,1);
const gens=Math.max(...P.map(p=>p.g));
$('sub').textContent=`${P.length} ${plural(P.length,'человек','человека','человек')}, ${gens} ${plural(gens,'поколение','поколения','поколений')}. Внизу поп Иван, 1654 год, вверху наши дни.`;
const full=p=>p.s&&!p.n.includes(p.s)?p.n+' '+p.s:p.n;
const years=p=>{const b=(p.b||'').match(/\d{4}/),d=(p.d||'').match(/\d{4}/);const a=b?(/около/.test(p.b)?'ок. ':'')+b[0]:'',z=d&&!/после/.test(p.d)?d[0]:'';return a&&z?a+' – '+z:a||(z?'† '+z:'')};

// ---------- перечень (работает и без 3D)
const li=p=>`<li><button data-id="${p.id}">${esc(full(p))} <small>${esc(years(p))}</small></button>${p.k.length?'<ul>'+p.k.map(li).join('')+'</ul>':''}</li>`;
let flat=0;                                             // без объёмной графики карточки не открываются, остаётся список
const openList=()=>{$('list').innerHTML=`<div class="top"><h2>Весь род списком</h2><button id="lx">К дереву</button></div><ul>${li(root)}</ul>`;$('list').hidden=false;$('lx').onclick=()=>$('list').hidden=true;$('lx').focus()};
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b&&!flat){$('list').hidden=true;pick(N[b.dataset.id])}});

// ---------- раскладка: высота = год рождения, угол = доля ветви
if(!window.THREE){$('wait').textContent='Объёмная картинка не загрузилась, нужен интернет. Весь род можно посмотреть списком.';flat=1;openList();return}
const V=THREE.Vector3;
root.a=[0,Math.PI*2];
const lay=p=>{const w=c=>Math.pow(c.lf,.82),S=p.k.reduce((s,c)=>s+w(c),0);let a=p.a[0];const span=p.a[1]-p.a[0];
 const o=[...p.k].sort((x,y)=>x.y-y.y);o.forEach(c=>{const d=span*w(c)/S;c.a=[a,a+d];a+=d;lay(c)});};
lay(root);
P.forEach(p=>{const h=H(p.y),t=(p.a[0]+p.a[1])/2,narrow=(p.a[1]-p.a[0])/(Math.PI*2);
 let r=lerpT(SP,h)*(.5+.5*rnd())*(1-Math.pow(narrow,.7)); if(p.z)r*=p.y>1900?.32:.6;
 p.v=new V(Math.cos(t)*r,h,Math.sin(t)*r)});
P.sort((a,b)=>a.g-b.g);P.forEach(p=>{if(p.p){const q=N[p.p].v;p.v.x=p.v.x*.8+q.x*.2;p.v.z=p.v.z*.8+q.z*.2}});
for(let it=0;it<70;it++)for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const a=P[i].v,b=P[j].v,dx=a.x-b.x,dy=(a.y-b.y)*1.3,dz=a.z-b.z,d=dx*dx+dy*dy+dz*dz;
 if(d<56){const f=(7.5-Math.sqrt(d))*.16/(Math.hypot(dx,dz)||1),ux=(dx||rnd()-.5)*f,uz=(dz||rnd()-.5)*f,ka=P[i].g<7?.25:1,kb=P[j].g<7?.25:1;a.x+=ux*ka;a.z+=uz*ka;b.x-=ux*kb;b.z-=uz*kb}}

// ---------- сцена: каждый человек — звезда, родство — светящаяся нить
let R;try{R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,alpha:true})}catch(e){$('wait').textContent='Это устройство не показывает объёмную графику.';flat=1;openList();return}
const DPR=Math.min(devicePixelRatio,phone()?1.75:2);R.setPixelRatio(DPR);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,1,1400),ctl=new THREE.OrbitControls(cam,$('gl'));
Object.assign(ctl,{enableDamping:true,dampingFactor:.08,minDistance:10,maxDistance:480,autoRotate:!calm,autoRotateSpeed:.4,screenSpacePanning:true});
const GOLD='#ffcf5e',U={uYear:{value:2000},uB:{value:-1},uT:{value:0},uH:{value:800},uW:{value:1200},uD:{value:DPR}};
const glow={transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor};
const DIM='float dim(float b){return uB>=0.&&abs(b-uB)>.5&&b>-8.5&&!(b<-7.5&&uB>90.)?.1:1.;}';
const rad=p=>.12+.205*Math.pow(p.m,.52);
const curve=p=>{const q=N[p.p],a=q.v,b=p.v,dy=b.y-a.y,L=a.distanceTo(b),up=q.p?a.clone().sub(N[q.p].v).normalize().lerp(new V(0,1,0),.5).normalize():new V(0,1,0);
 return new THREE.CubicBezierCurve3(a.clone(),a.clone().addScaledVector(up,Math.min(L*.36,Math.max(dy,2)*.8)),b.clone().sub(new V((b.x-a.x)*.25,Math.max(dy*.3,L*.1),(b.z-a.z)*.25)),b.clone())};
P.forEach(p=>{if(p.p)p.c3=curve(p)});
// нить — лента, всегда повёрнутая к зрителю, толщина в точках экрана
function threads(list,gold){const pos=[],nx=[],sd=[],col=[],T=[],B=[],S=[],Wd=[],ix=[],C=new THREE.Color();
 for(const p of list){if(!p.p)continue;const q=N[p.p],n=18,base=pos.length/3,len=p.c3.getLength(),w=gold?3.4:Math.min(3.2,.75+.2*Math.pow(p.m,.5)),c0=new THREE.Color(gold||(q.z&&p.z)?GOLD:BR[q.bi][2]),c1=new THREE.Color(gold||p.z?GOLD:BR[p.bi][2]);
  for(let i=0;i<=n;i++){const t=i/n,o=p.c3.getPoint(t),d=p.c3.getTangent(t);C.copy(c0).lerp(c1,t);for(const k of[-1,1]){pos.push(o.x,o.y,o.z);nx.push(o.x+d.x,o.y+d.y,o.z+d.z);sd.push(k);col.push(C.r,C.g,C.b);T.push(q.y+(p.y-q.y)*t);B.push(gold?-9:p.z?(p.g<9?-9:-8):p.bi);S.push(t*len);Wd.push(w)}
   if(i<n){const a=base+i*2;ix.push(a,a+1,a+2,a+2,a+1,a+3)}}}
 const g=new THREE.BufferGeometry(),at=(k,a,m)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,m));at('position',pos,3);at('nx',nx,3);at('sd',sd,1);at('col',col,3);at('aT',T,1);at('aB',B,1);at('aS',S,1);at('aW',Wd,1);g.setIndex(ix);return g}
const threadM=k=>new THREE.ShaderMaterial({...glow,side:THREE.DoubleSide,uniforms:{...U,uK:{value:k}},
 vertexShader:'attribute vec3 nx,col;attribute float sd,aT,aB,aS,aW;uniform float uW,uH,uD,uB;varying float vS,vT,vL,vA;varying vec3 vC;'+DIM+'void main(){vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.),b=projectionMatrix*modelViewMatrix*vec4(nx,1.);vec2 r=vec2(uW,uH),d=normalize((b.xy/b.w-a.xy/a.w)*r+vec2(1e-5));float near=clamp(110./a.w,.3,2.6);a.xy+=vec2(-d.y,d.x)*sd*(aW*near*2.2+1.)*uD/r*a.w;gl_Position=a;vS=sd;vT=aT;vL=aS;vC=col;vA=dim(aB)*clamp(1.2-a.w/420.,.42,1.);}',
 fragmentShader:'uniform float uYear,uT,uK;varying float vS,vT,vL,vA;varying vec3 vC;void main(){if(vT>uYear)discard;float x=abs(vS),core=exp(-x*x*22.),halo=exp(-x*x*4.)*.32,p=pow(.5+.5*sin(vL*.32-uT*1.5),10.),fresh=exp(-(uYear-vT)*.12)*step(vT,uYear)*step(uYear,1999.5);float a=(core*(.42+p*.5+fresh)+halo*(.5+p*.4))*uK*vA;vec3 c=mix(vC,vec3(1.),core*.35)*a;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*.9);}'});
sc.add(new THREE.Mesh(threads(P),threadM(.72)));
// звёзды
{const g=new THREE.BufferGeometry(),n=P.length,A=(k,f,m=1)=>g.setAttribute(k,new THREE.Float32BufferAttribute(P.flatMap(f),m)),C=new THREE.Color();
 A('position',p=>[p.v.x,p.v.y,p.v.z],3);A('col',p=>{C.set(p.z?GOLD:BR[p.bi][2]);return[C.r,C.g,C.b]},3);A('aT',p=>[p.y]);A('aB',p=>[p.z?-8.6:p.bi]);A('aP',()=>[rnd()*6.28]);
 A('aR',p=>[p.i?1.15:p.g==1?5.4:Math.min(4.6,1.9+.34*Math.pow(p.m,.5)+(p.z?.9:0))]);
 const m=new THREE.ShaderMaterial({...glow,uniforms:U,
 vertexShader:'attribute vec3 col;attribute float aT,aB,aP,aR;uniform float uYear,uT,uH,uD,uB;varying vec3 vC;varying float vA,vR;'+DIM+'void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float on=smoothstep(aT-1.,aT+3.,uYear),born=on*exp(-max(0.,uYear-aT)*.16)*step(uYear,1999.5);float s=aR*uH/-v.z*2.5;s=clamp(s,aR*'+(phone()?'10.':'15.')+',aR*40.);gl_PointSize=s*uD*on*(1.+born*1.1);vC=col;vR=clamp((s-14.)/46.,0.,1.);vA=dim(aB<-8.?-8.:aB)*(.86+.14*sin(uT*1.7+aP*3.))*(1.+born)*clamp(1.35-(-v.z)/760.,.5,1.);}',
 fragmentShader:'varying vec3 vC;varying float vA,vR;void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;float core=exp(-r*r*70.),halo=exp(-r*5.4)*1.15,wide=(1.-r)*(1.-r)*.16;vec2 q=abs(p);float ray=(exp(-q.x*46.)*exp(-q.y*4.6)+exp(-q.y*46.)*exp(-q.x*4.6))*.75*(.35+.65*vR);float e=smoothstep(1.,.72,r);vec3 c=vC*(halo+wide+ray*.8)+vec3(1.)*(core*1.5+ray*.35);c*=vA*e;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*.9);}'});
 const pts=new THREE.Points(g,m);pts.frustumCulled=false;pts.renderOrder=2;sc.add(pts)}
// путь к корню
const pm=new THREE.Mesh(new THREE.BufferGeometry(),threadM(1.25));pm.visible=false;pm.frustumCulled=false;pm.renderOrder=1;sc.add(pm);
const path=p=>{const o=[];while(p){o.push(p);p=p.p&&N[p.p]}return o};
const light=p=>{pm.geometry.dispose();pm.visible=!!(p&&p.p);pm.geometry=pm.visible?threads(path(p),true):new THREE.BufferGeometry()};

// ---------- камера
let fly=null,off=0,offT=0;
const home=()=>{const w=innerWidth/innerHeight,d=w<.8?205/Math.max(w,.42)*.78:w<1.3?285:250;go(new V(0,phone()?44:43,0),new V(d*.62,phone()?70:62,d*.78))};
const go=(t,p,ms=1300)=>{fly={t0:performance.now(),ms:calm?1:ms,a:ctl.target.clone(),b:t,c:cam.position.clone(),d:p}};
const view=()=>{const w=innerWidth,h=innerHeight;cam.aspect=w/h;R.setSize(w,h,false);cam.setViewOffset(w,h,phone()?0:off*w*.5,phone()?off*h*.5:0,w,h);cam.updateProjectionMatrix();U.uW.value=w*DPR/DPR;U.uH.value=h};
cam.position.set(150,20,200);ctl.target.set(0,40,0);
let sel=null,hov=null,br=-1;
function pick(p,stay){sel=p;light(p||null);if(!p){$('card').hidden=true;offT=0;return}
 if(U.uYear.value<p.y+8){setY(2000)}
 card(p);offT=phone()?.42:.2;ctl.autoRotate=false;
 if(!stay)go(p.v.clone(),clear(p,phone()?62:54))}
function clear(p,D){const a=p.v.lengthSq()?Math.atan2(p.v.z,p.v.x):0;return new V(Math.cos(a)*D,D*.2,Math.sin(a)*D).add(p.v)}
const btn=(p,t='')=>`<button data-id="${p.id}">${esc(p.n)} <small>${esc(years(p)||t)}</small></button>`;
const MN='января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ');
const say=s=>{const m=s.match(/^(около |до |после )?(\d\d?)\.(\d\d)\.(\d{4})$/),y=s.match(/^(около |до |после )?(?:(\d\d)\.)?(\d{4})$/);if(m)return (m[1]||'')+(+m[2])+' '+MN[m[3]-1]+' '+m[4]+' года';if(y)return (y[1]||'в ')+(y[2]?MN[y[2]-1]+' ':'')+y[3]+(y[1]?' года':' году');return s.replace(/(\d{4})$/,'$1 годом')};
function card(p){const q=p.p&&N[p.p],f=p.x=='F',pa=path(p),ln=!p.z&&pa.find(a=>a.z);
 const d=[];if(p.b)d.push((f?'Родилась ':'Родился ')+say(p.b)+(p.pl?', '+p.pl:''));
 if(p.d)d.push(p.id=='pop_ivan'?'Упомянут в 1654 году':p.d.startsWith('после ')?`${f?'Последний раз упомянута':'Последний раз упомянут'} ${say(p.d.slice(6))}`:(f?'Умерла ':'Умер ')+say(p.d));
 const C={D:'Родство подтверждено документом.',V:'Прямой записи о родстве нет: это вывод по приходу, отчеству, возрасту и родне. Документы выше показывают, на чём он держится.',U:'Опора: указатель к метрикам, сам лист не прочитан.',S:'Документы выше о нём самом. Что он сын своих родителей, известно от семьи.'};
 $('card').innerHTML=`<button class="x" aria-label="Закрыть карточку">×</button><h2>${esc(full(p))}</h2><p class="d">${p.g}-е поколение${p.br!='root'?', '+esc(BR[p.bi][1]):''}</p>${d.length?`<p>${d.map(esc).join('.<br>')}.</p>`:''}${p.t?`<p>${esc(p.t)}</p>`:''}${p.l?`<h3>${p.l.some(z=>z[1])?p.l.length>1?'Документы':'Документ':'Откуда известно'}</h3><div class="docs">${p.l.map(([t,u])=>u?`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`:`<span>${esc(t)}</span>`).join('')}</div>`:''}
 ${q?`<h3>${q.x=='F'?'Мать':'Отец'}</h3><div class="kin">${btn(q)}</div>`:''}${p.w?`<h3>${f?'Муж':p.w.length>1?'Жёны':'Жена'}</h3><p style="margin:0">${p.w.map(esc).join(', ')}</p>`:''}
 ${p.k.length?`<h3>Дети, ${p.k.length}</h3><div class="kin">${[...p.k].sort((a,b)=>a.y-b.y).map(c=>btn(c)).join('')}</div>`:''}
 ${ln?`<h3>Общий предок с прямой линией</h3><div class="kin">${btn(ln)}</div>`:''}
 ${p.lv||!p.l?.some(z=>z[1])?'':`<p class="d">${C[p.c]||C.D}</p>`}`;
 $('card').hidden=false;$('card').scrollTop=0}
$('card').addEventListener('click',e=>{if(e.target.closest('.x'))return pick(null);const b=e.target.closest('[data-id]');if(b)pick(N[b.dataset.id])});

// ---------- ветви
$('br').innerHTML='<button data-b="all">Всё дерево</button><button data-b="line"><i style="background:#ffcf5e;color:#ffcf5e80"></i>Прямая линия</button>'+BR.slice(0,-1).map((b,i)=>`<button data-b="${i}"><i style="background:${b[2]};color:${b[2]}80"></i>${b[1]}</button>`).join('');
$('br').insertAdjacentHTML('beforeend','<button id="ls">Списком</button>');$('ls').onclick=openList;
const mark=k=>document.querySelectorAll('#br [data-b]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.b==k));mark('all');
$('br').onclick=e=>{const b=e.target.closest('button');if(!b||!b.dataset.b)return;const k=b.dataset.b;mark(k);sel=null;$('card').hidden=true;offT=0;light(null);
 if(k=='all'){br=-1;U.uB.value=-1;home();ctl.autoRotate=!calm}
 else if(k=='line'){br=99;U.uB.value=99;light(N.dima_yura);home();ctl.autoRotate=!calm}
 else{br=+k;U.uB.value=br;const L=P.filter(p=>p.bi==br),c=new THREE.Box3().setFromPoints(L.map(p=>p.v)),m=c.getCenter(new V()),s=c.getSize(new V()).length();const o=new V(m.x,0,m.z).normalize();ctl.autoRotate=false;go(m,m.clone().addScaledVector(o,s*(phone()?1.55:1.05)+18).add(new V(0,6,0)))}};

// ---------- годы
const setY=y=>{U.uYear.value=y;$('y').value=y;$('yv').value=Math.round(y)};let run=0;
$('y').oninput=()=>{run=0;$('play').textContent='Зажечь';setY(+$('y').value)};
$('play').onclick=()=>{if(run){run=0;$('play').textContent='Зажечь';return}pick(null);if(U.uYear.value>=1999)setY(1650);run=1;$('play').textContent='Пауза'};

// ---------- движение по дереву: стрелки на экране и на клавиатуре
const STEP={up:[0,1,0],down:[0,-1,0],left:[-1,0,0],right:[1,0,0],in:[0,0,1],out:[0,0,-1]},KEY={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right','+':'in','=':'in','-':'out'};
const held=new Map(),vel=new V(),want=new V(),sh=new V(),RM=Math.max(...P.map(p=>Math.hypot(p.v.x,p.v.z)))+6,YM=Math.max(...P.map(p=>p.v.y))+6;
const hold=k=>{held.set(k,Infinity);ctl.autoRotate=false;fly=null},free=k=>{if(held.has(k))held.set(k,performance.now()+170)};
const shift=()=>{ctl.target.add(sh);cam.position.add(sh)};
function drive(t,dt){want.set(0,0,0);for(const[k,z]of held){if(t>z){held.delete(k);continue}const s=STEP[k];want.x+=s[0];want.y+=s[1];want.z+=s[2]}
 vel.lerp(want,calm?1:1-Math.exp(-dt*11));if(vel.lengthSq()>1e-5&&!fly){const D=cam.position.distanceTo(ctl.target),v=Math.min(D,260)*.28*dt;
  sh.setFromMatrixColumn(cam.matrixWorld,0).setY(0).normalize().multiplyScalar(vel.x*v);sh.y+=vel.y*v;shift();
  const nd=Math.min(ctl.maxDistance,Math.max(ctl.minDistance,D*Math.exp(-vel.z*dt*.8)));cam.position.sub(ctl.target).multiplyScalar(nd/D).add(ctl.target)}
 // дерево нельзя потерять из виду, как бы его ни двигали
 const o=ctl.target,r=Math.hypot(o.x,o.z),q=r>RM?RM/r:1,y=Math.min(YM,Math.max(-4,o.y));if(q<1||y!=o.y){sh.set(o.x*(q-1),y-o.y,o.z*(q-1));shift()}}
$('nav').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-go]');if(!b||e.button)return;const k=b.dataset.go;if(!STEP[k])return;b.setPointerCapture(e.pointerId);b.classList.add('go');hold(k)});
for(const n of['pointerup','pointercancel','lostpointercapture'])$('nav').addEventListener(n,e=>{const b=e.target.closest('[data-go]');if(b){b.classList.remove('go');free(b.dataset.go)}});
$('nav').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;if(b.dataset.go=='all')document.querySelector('#br [data-b=all]').click();else if(!e.detail){hold(b.dataset.go);free(b.dataset.go)}});
$('nav').addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const k=KEY[e.key];if(!k||e.ctrlKey||e.metaKey||e.altKey||!$('list').hidden||document.activeElement==$('y')||$('card').contains(document.activeElement))return;e.preventDefault();hold(k)});
addEventListener('keyup',e=>{const k=KEY[e.key];if(k)free(k)});addEventListener('blur',()=>held.clear());

addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$('list').hidden)$('list').hidden=true;else pick(null)}});

// ---------- нажатие по человеку
const sp=new V();const shown=p=>p.y<=U.uYear.value;
const at=(x,y,r)=>{let b=null,bd=1e9;for(const p of P){if(!shown(p))continue;sp.copy(p.v).project(cam);if(sp.z>1)continue;const dx=(sp.x+1)/2*innerWidth-x,dy=(1-sp.y)/2*innerHeight-y,d=Math.hypot(dx,dy);if(d<r){const s=d+cam.position.distanceTo(p.v)*.25;if(s<bd){bd=s;b=p}}}return b};
let dn=null;$('gl').addEventListener('pointerdown',e=>{dn=[e.clientX,e.clientY];ctl.autoRotate=false;fly=null});
$('gl').addEventListener('pointerup',e=>{if(dn&&Math.hypot(e.clientX-dn[0],e.clientY-dn[1])<7){const p=at(e.clientX,e.clientY,e.pointerType=='touch'?30:20);if(p)pick(p);else if(sel)pick(null)}dn=null});
$('gl').addEventListener('pointermove',e=>{if(e.pointerType=='mouse'&&!dn){hov=at(e.clientX,e.clientY,18);$('gl').style.cursor=hov?'pointer':''}});

// ---------- подписи
const pool=[...Array(64)].map(()=>{const d=document.createElement('div');d.className='tag';d.hidden=true;$('tags').append(d);return d});let L=[],last=0;
const YR=[1700,1750,1800,1850,1900,1950];
const wide=(s,b)=>s.length*(b?7.9:7.4)+16;
function labels(){const w=innerWidth,h=innerHeight,cd=cam.position.distanceTo(ctl.target),C=[];
 for(const p of P){if(!shown(p))continue;sp.copy(p.v).project(cam);if(sp.z>1||Math.abs(sp.x)>1.05||Math.abs(sp.y)>1.05)continue;const d=cam.position.distanceTo(p.v);
  if(br>=0&&br<9&&p.bi!=br&&!p.z&&p!=sel)continue;if(br==99&&!p.z&&p!=sel)continue;
  let s=p==sel?1e6:p==hov?9e5:0;s+=p.z?900:0;if(p.g==1||p.id=='dima_yura')s+=6000;s+=Math.min(p.m,120)*6*(80/d);s+=5200/d;if(sel&&(p.p==sel.id||sel.p==p.id))s+=4e4;if(d>cd*1.12&&p!=sel)s*=.35;C.push([s,p,d])}
 C.sort((a,b)=>b[0]-a[0]);const B=[],max=phone()?(cd>120?11:16):cd>150?24:40;L=[];
 const hit=r=>B.some(b=>r[0]<b[2]&&r[2]>b[0]&&r[1]<b[3]&&r[3]>b[1]);
 for(const id of['card','time','br','nav']){const e=$(id);if(!e.hidden){const q=e.getBoundingClientRect();B.push([q.left,q.top,q.right,q.bottom])}}{const q=document.querySelector('header').getBoundingClientRect();B.push([q.left,q.top,q.right,q.bottom])}
 for(const[s,p,d]of C){if(L.length>=max)break;sp.copy(p.v).project(cam);const x=(sp.x+1)/2*w,y=(1-sp.y)/2*h,near=d<75,t=p==sel||near?p.n+(years(p)?', '+years(p):''):p.n,W=wide(t,p.z),o=Math.min(26,560/d)+3,r=[x-W/2,y-o-24,x+W/2,y-o];if(r[0]<4||r[2]>w-4)continue;if(hit([r[0]-3,r[1]-2,r[2]+3,r[3]+2]))continue;B.push(r);L.push({v:p.v,t,o:o+24,W,c:'tag'+(p.z?' z':'')+(p==sel?' on':''),a:d>cd*1.12&&p!=sel?.6:1})}
 if(cd>90&&br<0)for(const y of YR)if(y<=U.uYear.value){const r=lerpT(SP,H(y))+14,dir=new V(-Math.cos(ang()),0,Math.sin(ang()));const v=new V(0,H(y),0).addScaledVector(dir,phone()?Math.min(r,40):r+8);sp.copy(v).project(cam);const X=(sp.x+1)/2*w,Y=(1-sp.y)/2*h;if(X>20&&!hit([X-20,Y-12,X+20,Y+12]))L.push({v,t:y+'',o:10,W:36,c:'tag yr',a:.9})}
 pool.forEach((e,i)=>{const l=L[i];e.hidden=!l;if(l){if(e.textContent!=l.t)e.textContent=l.t;e.className=l.c;e.style.opacity=l.a}})}
const ang=()=>Math.atan2(cam.position.x-ctl.target.x,cam.position.z-ctl.target.z);
const place=()=>L.forEach((l,i)=>{sp.copy(l.v).project(cam);pool[i].style.transform=`translate(${((sp.x+1)/2*innerWidth-l.W/2).toFixed(1)}px,${((1-sp.y)/2*innerHeight-l.o).toFixed(1)}px)`});

// ---------- кадр
let pt=performance.now();const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function frame(t){requestAnimationFrame(frame);if(document.hidden)return;const dt=Math.min(.05,(t-pt)/1000);pt=t;if(!calm)U.uT.value+=dt;
 if(run){const y=U.uYear.value+dt*(U.uYear.value<1780?26:14);setY(Math.min(2000,y));if(y>=2000){run=0;$('play').textContent='Зажечь'}}
 if(fly){const k=Math.min(1,(t-fly.t0)/fly.ms),e=ease(k);ctl.target.lerpVectors(fly.a,fly.b,e);cam.position.lerpVectors(fly.c,fly.d,e);if(k>=1)fly=null}
 if(Math.abs(off-offT)>.001){off+=(offT-off)*(calm?1:.12);view()}
 drive(t,dt);ctl.update();document.body.classList.toggle('near',!!sel||cam.position.distanceTo(ctl.target)<150);if(t-last>160){last=t;labels()}place();R.render(sc,cam)}
// сразу рисуем, не дожидаясь следующего кадра: при смене размера холст очищается
const now=()=>{ctl.update();cam.updateMatrixWorld();labels();place();R.render(sc,cam)};
addEventListener('resize',()=>{view();now()});view();home();if(fly){ctl.target.copy(fly.b);cam.position.copy(fly.d);fly=null}now();$('wait').hidden=true;requestAnimationFrame(frame);
const hot=window.claude?.hot;const keep=()=>({id:sel?.id,y:U.uYear.value});hot?.snapshot?.(keep);const back=d=>{if(d?.y)setY(d.y);if(d?.id&&N[d.id])pick(N[d.id])};hot?.ready?hot.ready(back):back(hot?.data);
window.T3={P,N,pick,cam,ctl,U,setY};
}
}
