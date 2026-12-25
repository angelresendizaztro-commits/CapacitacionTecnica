if(new URLSearchParams(location.search).has('cam')) document.body.classList.add('en-cam');
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let MODE='vmc';

/* ===================== HERRAMIENTAS ===================== */
const TT={
  vmc:{
    endmill:{n:'Cortador plano (end mill)',u:'Ø'},
    ballmill:{n:'Cortador punta bola',u:'Ø'},
    facemill:{n:'Planeador (face mill)',u:'Ø'},
    drill:{n:'Broca',u:'Ø'},
    centerdrill:{n:'Broca de centros',u:'Ø'},
    tap:{n:'Machuelo métrico',u:'M'},
    chamfer:{n:'Avellanador 90°',u:'Ø'}},
  lathe:{
    turn:{n:'Buril ext. desbaste (CNMG)',u:'R'},
    finish:{n:'Buril ext. acabado (VNMG)',u:'R'},
    groove:{n:'Ranurador / tronzador',u:'Ancho'},
    thread:{n:'Buril de roscado 60°',u:'R'},
    drill:{n:'Broca al centro',u:'Ø'},
    bore:{n:'Barra de mandrinar (interior)',u:'R'}}
};
const TOOLS={
  vmc:[{t:1,type:'endmill',d:10},{t:2,type:'drill',d:8.5},{t:3,type:'facemill',d:50},{t:4,type:'ballmill',d:6},{t:5,type:'centerdrill',d:3},{t:6,type:'tap',d:10},{t:7,type:'chamfer',d:10}],
  lathe:[{t:1,type:'turn',d:0.8},{t:2,type:'finish',d:0.4},{t:3,type:'groove',d:3},{t:4,type:'thread',d:0.2},{t:5,type:'drill',d:12},{t:6,type:'bore',d:0.4}]
};
const TAP_PITCH={3:.5,4:.7,5:.8,6:1,8:1.25,10:1.5,12:1.75,14:2,16:2,20:2.5,24:3};
function toolDesc(tl){
  if(!tl) return 'Sin herramienta';
  const T=TT[MODE][tl.type]; if(!T) return 'T'+tl.t;
  let v=T.u==='Ø'?`Ø${tl.d}`:T.u==='M'?`M${tl.d}`:T.u==='Ancho'?`${tl.d} mm`:`R${tl.d}`;
  return `T${tl.t} · ${T.n} ${v}`;
}

/* ===================== EJEMPLOS ===================== */
const EXL={
  vmc:[['contorno','1 · Contorno recto (G00/G01)'],['arcos','2 · Arcos (G02/G03)'],['barrenos','3 · Barrenado (G81/G83)'],['completa','4 · Pieza completa: planeado, barrenos y machuelo'],['errores','5 · Ejercicio: encuentra los errores']],
  lathe:[['cilindrado','1 · Careado y cilindrado'],['perfil','2 · Perfil con G71 / G70'],['ranura','3 · Ranurado y barrenado'],['errores','4 · Ejercicio: encuentra los errores']]
};
const EX={vmc:{
contorno:`%
O0001 (CONTORNO RECTO)
(MATERIAL 100 X 80 X 20 - CERO EN ESQUINA INFERIOR IZQUIERDA, CARA SUPERIOR)
G21 G17 G40 G49 G80 G90
T1 M06 (CORTADOR 10 MM)
G54 G00 X10. Y10.
S1500 M03
G43 H01 Z25. M08
Z2.
(PRIMERA PASADA)
G01 Z-3. F150.
X90. F300.
Y70.
X10.
Y10.
(SEGUNDA PASADA)
Z-6. F150.
X90. F300.
Y70.
X10.
Y10.
G00 Z25. M09
M05
G28 G91 Z0.
G90
M30
%`,
arcos:`%
O0002 (CONTORNO CON ARCOS G02/G03)
(MATERIAL 100 X 80 X 20 - CERO EN ESQUINA INFERIOR IZQUIERDA)
G21 G17 G40 G49 G80 G90
T1 M06 (CORTADOR 10 MM)
G54 G00 X25. Y10.
S2000 M03
G43 H01 Z25. M08
Z2.
G01 Z-2. F150.
X75. F400.
G03 X85. Y20. R10.
G01 Y60.
G03 X75. Y70. R10.
G01 X25.
G03 X15. Y60. R10.
G01 Y20.
G03 X25. Y10. R10.
G00 Z2.
(CIRCULO COMPLETO CON I/J)
X35. Y40.
G01 Z-4. F150.
G02 X35. Y40. I15. J0. F300.
G00 Z25. M09
M05
G28 G91 Z0.
G90
M30
%`,
barrenos:`%
O0003 (BARRENADO G81 Y G83)
(MATERIAL 100 X 80 X 20)
G21 G17 G40 G49 G80 G90
T2 M06 (BROCA 8.5 MM)
G54 G00 X20. Y20.
S1200 M03
G43 H02 Z25. M08
(G81: BARRENADO SIMPLE)
G99 G81 X20. Y20. Z-8. R2. F120.
X80.
Y60.
X20.
G80
(G83: BARRENADO CON PICOTEO)
G98 G83 X50. Y40. Z-19. R2. Q4. F100.
G80
G00 Z25. M09
M05
G28 G91 Z0.
G90
M30
%`,
completa:`%
O0004 (PIEZA COMPLETA)
(MATERIAL 100 X 80 X 20)
G21 G17 G40 G49 G80 G90
(PLANEADO)
T3 M06 (PLANEADOR 50 MM)
G54 G00 X-30. Y20.
S1200 M03
G43 H03 Z25. M08
Z2.
G01 Z-1. F300.
X130. F600.
G00 Y60.
G01 X-30.
G00 Z25. M09
M05
(BROCA DE CENTROS)
T5 M06 (BROCA DE CENTROS 3 MM)
S2000 M03
G43 H05 Z25. M08
G99 G81 X20. Y20. Z-3. R2. F100.
X80.
Y60.
X20.
G80
G00 Z25. M09
(BARRENADO PARA MACHUELO M10)
T2 M06 (BROCA 8.5 MM)
S1100 M03
G43 H02 Z25. M08
G99 G83 X20. Y20. Z-19. R2. Q5. F110.
X80.
Y60.
X20.
G80
G00 Z25. M09
(MACHUELADO M10 X 1.5)
T6 M06 (MACHUELO M10)
S300 M03
G43 H06 Z25. M08
G99 G84 X20. Y20. Z-16. R5. F450.
X80.
Y60.
X20.
G80
G00 Z25. M09
M05
G28 G91 Z0.
G90
M30
%`,
errores:`%
O0005 (EJERCICIO: ENCUENTRA LOS ERRORES)
(MATERIAL 100 X 80 X 20)
G21 G17 G90
T1 M06 (CORTADOR 10 MM)
G00 X20. Y20.
G43 H01 Z25.
G00 Z-3.
G01 X80.
Y60. F250.
G02 X20. Y60. R25.
G01 Y20.
G00 Z25.
%`},
lathe:{
cilindrado:`%
O1001 (CAREADO Y CILINDRADO)
(BARRA D50 - CERO EN LA CARA FRONTAL)
G21 G18 G40 G99
G28 U0. W0.
T0101 (BURIL DE DESBASTE)
G50 S2500
G96 S180 M03
G00 X54. Z2. M08
(CAREADO)
G00 Z0.
G01 X-1.6 F0.15
G00 Z2.
X54.
(CILINDRADO EN 3 PASADAS)
X46.
G01 Z-40. F0.25
X52.
G00 Z2.
X42.
G01 Z-40.
X52.
G00 Z2.
X40.
G01 Z-40. F0.15
X52.
G00 X100. Z50. M09
M05
M30
%`,
perfil:`%
O1002 (PERFIL CON G71 / G70)
(BARRA D50 - CERO EN LA CARA FRONTAL)
G21 G18 G40 G99
T0101 (BURIL DE DESBASTE)
G50 S2500
G96 S180 M03
G00 X52. Z2. M08
(CAREADO)
G00 Z0.
G01 X-1.6 F0.15
G00 Z2.
X52.
(DESBASTE)
G71 P10 Q20 U0.4 W0.1 D1.5 F0.25
N10 G00 X16.
G01 Z0. F0.12
X20. Z-2.
Z-15.
G03 X30. Z-20. R5.
G01 Z-30.
X40. Z-35.
Z-50.
N20 X52.
G00 X100. Z50.
(ACABADO)
T0202 (BURIL DE ACABADO)
G96 S220 M03
G00 X52. Z2.
G70 P10 Q20
G00 X100. Z50. M09
M05
M30
%`,
ranura:`%
O1003 (RANURADO Y BARRENADO)
(BARRA D50 - CERO EN LA CARA FRONTAL)
G21 G18 G40 G99
T0303 (RANURADOR 3 MM)
G97 S800 M03
G00 X54. Z-20. M08
G01 X40. F0.05
G00 X54.
Z-30.
G01 X40. F0.05
G00 X54.
G00 X100. Z50.
T0505 (BROCA 12 MM)
G97 S700 M03
G00 X0. Z5.
G83 Z-30. R2. Q6. F0.1
G80
G00 Z50.
X100. M09
M05
M30
%`,
errores:`%
O1004 (EJERCICIO: ENCUENTRA LOS ERRORES)
(BARRA D50)
G21 G18 G99
T0101
G96 S180 M03
G00 X46. Z2.
G00 Z-30.
G01 X52.
G00 Z2.
X40.
G01 Z-90. F0.2
X52.
G00 X100. Z50.
M30
%`}};
const PROGS={vmc:EX.vmc.contorno, lathe:EX.lathe.cilindrado};

/* ===================== AJUSTES ===================== */
function num(v,d){ const n=parseFloat(v); return isFinite(n)?n:d; }
function readSettings(){
  const tools={}; for(const tl of TOOLS[MODE]) tools[tl.t]=tl;
  const rapid=Math.max(100,num($('#rapidRate').value,10000));
  if(MODE==='vmc'){
    const sx=Math.max(1,num($('#stX').value,100)), sy=Math.max(1,num($('#stY').value,80)), sz=Math.max(2,num($('#stZ').value,20));
    const c=$('#stOrigin').value==='c', out=Math.min(sz-1,Math.max(1,num($('#stVise').value,10)));
    return {mode:'vmc',sx,sy,sz,x0:c?-sx/2:0,y0:c?-sy/2:0,jawTop:-out,tools,rapid,home:[0,0,60]};
  }
  const D=Math.max(2,num($('#stD').value,50)), L=Math.max(5,num($('#stL').value,80)), F=Math.max(0,num($('#stF').value,1));
  return {mode:'lathe',D,R:D/2,L,F,tools,rapid,home:[D/2+35,0,45],jawLen:25};
}

/* ===================== LÉXICO COMÚN ===================== */
function fmtG(n){ return 'G'+(n<10?'0':'')+n; }
function lexLine(raw){
  let s=raw.replace(/\([^)]*\)/g,' '), warn=null;
  if(s.includes('(')){ warn='Comentario sin cerrar: falta ")"'; s=s.replace(/\(.*$/,''); }
  if(s.includes(')')){ warn='Paréntesis ")" sin abrir'; s=s.replace(/\)/g,' '); }
  s=s.replace(/;.*$/,'').trim().toUpperCase();
  if(s[0]==='/') s=s.slice(1);
  if(!s||s==='%') return {empty:true,warn};
  const words=[];
  const rest=s.replace(/([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))/g,(m,l,v)=>{words.push([l,parseFloat(v)]);return ' ';});
  const G=[],M=[],v={},dup=[];
  for(const [l,x] of words){ if(l==='G')G.push(Math.round(x*10)/10); else if(l==='M')M.push(x); else { if(l in v && l!=='N') dup.push(l); v[l]=x; } }
  return {G,M,v,dup,bad:rest.trim(),warn};
}
function newCtx(S){
  const C={segs:[],msgs:[],errLines:{},once:new Set(),S};
  C.add=(line,level,msg,key)=>{
    if(key){ if(C.once.has(key)) return; C.once.add(key); }
    C.msgs.push({line,level,msg});
    if(line){ if(level==='error') C.errLines[line]='e'; else if(level==='warn'&&C.errLines[line]!=='e') C.errLines[line]='w'; }
  };
  C.seg=(a,b,rapid,line,state,rate,extra)=>{
    const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    C.segs.push(Object.assign({a:a.slice(),b:b.slice(),rapid,line,len,time:len/(Math.max(rate,0.1)/60),state},extra||{}));
  };
  return C;
}
function arc2(a,b,cw,R,I,J){
  let cx,cy;
  if(R!=null){
    const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
    if(d<1e-6) return {err:'Con R no se puede hacer un círculo completo; usa I/J (I/K en torno)'};
    if(d>2*Math.abs(R)+1e-4) return {err:`Radio R demasiado pequeño: el mínimo posible para esa distancia es ${(d/2).toFixed(3)} mm`};
    const h=Math.sqrt(Math.max(0,R*R-d*d/4)),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,ux=dx/d,uy=dy/d,sg=(cw?-1:1)*(R>0?1:-1);
    cx=mx+sg*h*(-uy); cy=my+sg*h*ux;
  } else { cx=a[0]+I; cy=a[1]+J; }
  const r=Math.hypot(a[0]-cx,a[1]-cy); if(r<1e-6) return {err:'Radio cero: revisa los valores del centro del arco'};
  const r2=Math.hypot(b[0]-cx,b[1]-cy); let warn=null;
  if(R==null && Math.abs(r-r2)>0.05) warn=`El punto final no está sobre el arco (diferencia de radio ${Math.abs(r-r2).toFixed(3)} mm)`;
  const a1=Math.atan2(a[1]-cy,a[0]-cx), a2=Math.atan2(b[1]-cy,b[0]-cx);
  let sw=cw?a1-a2:a2-a1; while(sw<=1e-9) sw+=2*Math.PI; while(sw>2*Math.PI+1e-9) sw-=2*Math.PI;
  if(R==null && Math.hypot(b[0]-a[0],b[1]-a[1])<1e-6) sw=2*Math.PI;
  const n=Math.min(720,Math.max(8,Math.ceil(sw*r/0.4))), pts=[];
  for(let k=1;k<=n;k++){ const f=k/n, ang=a1+(cw?-1:1)*sw*f; pts.push(k===n?[b[0],b[1],f]:[cx+r*Math.cos(ang),cy+r*Math.sin(ang),f]); }
  return {pts,warn};
}
function commonLine(C,ln,L){
  if(L.warn) C.add(ln,'warn',L.warn);
  if(L.bad) C.add(ln,'error',`No se reconoce: "${L.bad}"`);
  for(const d of L.dup) C.add(ln,'warn',`La letra ${d} aparece dos veces en el bloque`);
}
function endChecks(C,st,lines,sawEnd){
  if(!sawEnd) C.add(0,'warn','El programa no termina con M30 (o M02).');
  if(st.ended && st.endLine){
    const after=lines.slice(st.endLine).some(l=>l.replace(/\([^)]*\)/g,'').replace(/;.*$/,'').replace('%','').trim()!=='');
    if(after) C.add(st.endLine,'info','Las líneas después de M30 no se ejecutan');
    if(st.spindle!=='OFF') C.add(st.endLine,'info','El husillo sigue encendido al terminar: se recomienda M05 antes de M30');
    if(st.coolant) C.add(st.endLine,'info','El refrigerante sigue encendido al terminar: se recomienda M09 antes de M30');
  }
}

/* ===================== INTÉRPRETE FRESADORA ===================== */
const CYC_V=new Set([73,81,82,83,84,85,86,89]);
function parseVMC(text,S){
  const C=newCtx(S), lines=text.split(/\r?\n/), H=S.home;
  const st={pos:H.slice(),abs:true,inch:false,motion:0,feed:0,feedMM:0,S:0,spindle:'OFF',coolant:false,tool:null,next:null,g43:true,
            retInit:true,cyc:{R:null,Z:null,Q:null,P:0},cycInit:H[2],ended:false,endLine:0};
  let sawEnd=false;
  const snap=()=>({modal:`${fmtG(st.motion)} ${st.abs?'G90':'G91'} ${st.inch?'G20':'G21'}`,inch:st.inch,feed:st.feed,
    funit:st.inch?'in/min':'mm/min',S:st.S,rpm:st.spindle==='OFF'?0:st.S,spindle:st.spindle,coolant:st.coolant,tool:st.tool});
  const mv=(a,b,rapid,ln,state,F)=>{ C.seg(a,b,rapid,ln,state,rapid?S.rapid:Math.max(F||0,1)); st.pos=b.slice(); };
  for(let i=0;i<lines.length;i++){
    const ln=i+1; if(st.ended) break;
    const L=lexLine(lines[i]); if(L.warn&&L.empty) C.add(ln,'warn',L.warn); if(L.empty) continue;
    commonLine(C,ln,L);
    const {G,M,v}=L;
    if('O' in v && Object.keys(v).length===1 && !G.length && !M.length) continue;
    for(const ax of ['A','B','C']) if(ax in v) C.add(ln,'warn',`Eje rotativo ${ax} no se simula`,'rot'+ax);
    for(const ax of ['U','W']) if(ax in v) C.add(ln,'warn',`La letra ${ax} es de torno; en fresadora usa G91 para incremental`,'uw');
    let dwell=false,home=false,cycStart=false;
    for(const g of G){
      if([0,1,2,3].includes(g)) st.motion=g;
      else if(g===4) dwell=true;
      else if(g===17){} else if(g===18||g===19) C.add(ln,'warn','Solo se simula el plano XY (G17)','plane');
      else if(g===20) st.inch=true; else if(g===21) st.inch=false;
      else if(g===28) home=true;
      else if(g===40){} else if(g===41||g===42) C.add(ln,'info','Compensación de radio G41/G42 no se simula: se dibuja el centro de la herramienta','comp');
      else if(g===43) st.g43=true; else if(g===49) {}
      else if([94,15,69,50,64,61,187].includes(g)){} else if(g>=54&&g<=59){}
      else if(g===53) C.add(ln,'info','G53 se simula como coordenadas de pieza','g53');
      else if(g===80) st.motion=80;
      else if(CYC_V.has(g)){ st.motion=g; cycStart=true; }
      else if(g===90) st.abs=true; else if(g===91) st.abs=false;
      else if(g===98) st.retInit=true; else if(g===99) st.retInit=false;
      else if(g===96||g===97) C.add(ln,'info',`${fmtG(g)} es de torno; en fresadora la velocidad se da con S en RPM`,'g9697');
      else C.add(ln,'warn',`${fmtG(g)} no está soportado por el simulador`);
    }
    const u=st.inch?25.4:1;
    if('F' in v){ if(v.F<=0) C.add(ln,'error','El avance F debe ser mayor que cero'); st.feed=v.F; st.feedMM=v.F*u; }
    if('S' in v) st.S=v.S;
    if('T' in v) st.next=v.T;
    for(const m of M){
      if(m===3||m===4){ st.spindle=m===3?'CW':'CCW'; if(!st.S) C.add(ln,'warn','Husillo encendido sin velocidad S'); }
      else if(m===5) st.spindle='OFF';
      else if(m===6){
        if(st.next==null) C.add(ln,'error','M06 sin número de herramienta T');
        else { const tl=S.tools[st.next]; if(!tl){ C.add(ln,'error',`T${st.next} no existe en la tabla de herramientas`); st.tool={t:st.next,type:'endmill',d:10}; } else st.tool=tl; st.g43=false; }
      }
      else if(m===8) st.coolant=true; else if(m===9) st.coolant=false;
      else if(m===0||m===1) C.add(ln,'info',m===0?'M00: paro de programa (presiona Inicio de ciclo para continuar)':'M01: paro opcional');
      else if(m===30||m===2){ st.ended=true; st.endLine=ln; sawEnd=true; }
      else if(m===97||m===98||m===99) C.add(ln,'warn',`M${m} (subprogramas) no se simula`);
      else C.add(ln,'info',`M${String(m).padStart(2,'0')} se ignora en el simulador`);
    }
    if('T' in v && !M.includes(6)) C.add(ln,'info',`T${v.T} solo preselecciona la herramienta; se carga con M06`,'tpre');
    const state=snap(), before=C.segs.length;
    const hasXYZ=('X' in v)||('Y' in v)||('Z' in v);
    const tgt=()=>{ const p=st.pos.slice(); ['X','Y','Z'].forEach((a,k)=>{ if(a in v){ const val=v[a]*u; p[k]=st.abs?val:p[k]+val; } }); return p; };
    const needTool=()=>{ if(!st.tool) C.add(ln,'error','No hay herramienta cargada en el husillo (falta T_ M06)','notool'); };
    const zMove=('Z' in v)||CYC_V.has(st.motion);
    if(st.tool && !st.g43 && zMove && !home) C.add(ln,'warn',`Falta G43 H${String(st.tool.t).padStart(2,'0')} después del cambio de herramienta (compensación de longitud)`,'g43'+st.tool.t+'_'+i);
    if(st.tool && !st.g43 && zMove) st.g43=true;

    if(dwell){ C.seg(st.pos,st.pos,false,ln,state,1,{time:v.P||0}); C.segs[C.segs.length-1].time=v.P||0; }
    else if(home){
      const axes=['X','Y','Z'].filter(a=>a in v), all=!axes.length;
      if(all||('Z' in v)){ const q=st.pos.slice(); q[2]=H[2]; mv(st.pos,q,true,ln,state); }
      if(all||('X' in v)||('Y' in v)){ const q=st.pos.slice(); if(all||'X' in v) q[0]=H[0]; if(all||'Y' in v) q[1]=H[1]; mv(st.pos,q,true,ln,state); }
    } else if(st.motion===0 && hasXYZ){ mv(st.pos,tgt(),true,ln,state); }
    else if(st.motion===1 && hasXYZ){
      needTool();
      if(!st.feed) C.add(ln,'error','G01 sin avance F: la máquina marcará alarma. Agrega F (ej. F200.)');
      mv(st.pos,tgt(),false,ln,state,st.feedMM||100);
    } else if((st.motion===2||st.motion===3) && (hasXYZ||'I' in v||'J' in v||'R' in v)){
      needTool();
      if(!st.feed) C.add(ln,'error',`${fmtG(st.motion)} sin avance F: la máquina marcará alarma`);
      const a=st.pos.slice(), b=tgt();
      if(!('R' in v)&&!('I' in v)&&!('J' in v)){ C.add(ln,'error',`${fmtG(st.motion)} requiere R o I/J`); st.pos=b; }
      else {
        const r=arc2([a[0],a[1]],[b[0],b[1]],st.motion===2,'R' in v?v.R*u:null,(v.I||0)*u,(v.J||0)*u);
        if(r.err){ C.add(ln,'error',r.err); st.pos=b; }
        else { if(r.warn) C.add(ln,'warn',r.warn); let p=a; for(const q of r.pts){ const np=[q[0],q[1],a[2]+(b[2]-a[2])*q[2]]; mv(p,np,false,ln,state,st.feedMM||100); p=np; } }
      }
    } else if(CYC_V.has(st.motion)){
      if(cycStart) st.cycInit=st.pos[2];
      if('R' in v) st.cyc.R=v.R*u; if('Z' in v) st.cyc.Z=v.Z*u; if('Q' in v) st.cyc.Q=Math.abs(v.Q*u); if('P' in v) st.cyc.P=v.P;
      if(('X' in v)||('Y' in v)||cycStart){
        needTool();
        const g=st.motion, init=st.cycInit;
        if(st.cyc.Z==null||st.cyc.R==null) C.add(ln,'error',`${fmtG(g)} requiere Z (profundidad) y R (plano de retorno)`);
        else {
          if(!st.feed) C.add(ln,'error',`${fmtG(g)} sin avance F`);
          if(g===84 && st.tool){
            if(st.tool.type!=='tap') C.add(ln,'warn',`G84 es para machuelo, pero la herramienta T${st.tool.t} es "${TT.vmc[st.tool.type]?.n||st.tool.type}"`,'g84t'+ln);
            else { const p=TAP_PITCH[Math.round(st.tool.d)]; if(p&&st.S){ const exp=st.S*p; if(Math.abs(st.feedMM-exp)>exp*0.03) C.add(ln,'warn',`Avance de machuelado incorrecto: para M${st.tool.d}×${p} a S${st.S} usa F${exp.toFixed(0)}. (F = RPM × paso)`,'g84f'); } }
          }
          if((g===81||g===83||g===73) && st.tool && ['endmill','facemill','ballmill'].includes(st.tool.type)) C.add(ln,'info',`Ciclo de barrenado con "${TT.vmc[st.tool.type].n}": verifica que sea la herramienta correcta`,'drt'+st.tool.t);
          const Rz=st.abs?st.cyc.R:init+st.cyc.R, Zd=st.abs?st.cyc.Z:Rz+st.cyc.Z;
          if(Zd>Rz) C.add(ln,'error','La profundidad Z está por encima del plano R');
          const x=('X' in v)?(st.abs?v.X*u:st.pos[0]+v.X*u):st.pos[0], y=('Y' in v)?(st.abs?v.Y*u:st.pos[1]+v.Y*u):st.pos[1], F=st.feedMM||100;
          mv(st.pos,[x,y,st.pos[2]],true,ln,state);
          mv(st.pos,[x,y,Rz],true,ln,state);
          let peck=(g===83||g===73);
          if(peck && !st.cyc.Q){ C.add(ln,'error',`${fmtG(g)} requiere Q (profundidad de cada picoteo)`); peck=false; }
          if(peck){
            let d=Rz;
            while(d>Zd+1e-6){
              const nd=Math.max(d-st.cyc.Q,Zd);
              if(d!==Rz) mv(st.pos,[x,y,d+0.5],true,ln,state);
              mv(st.pos,[x,y,nd],false,ln,state,F); d=nd;
              if(d>Zd+1e-6) mv(st.pos,[x,y,g===83?Rz:d+0.5],true,ln,state);
            }
          } else mv(st.pos,[x,y,Zd],false,ln,state,F);
          if(g===82||g===89){ C.seg(st.pos,st.pos,false,ln,state,1); C.segs[C.segs.length-1].time=st.cyc.P||0; }
          const ret=st.retInit?Math.max(init,Rz):Rz, feedOut=(g===84||g===85||g===89);
          if(g===84 && st.spindle==='OFF') C.add(ln,'error','Machuelado G84 con husillo apagado');
          mv(st.pos,[x,y,Rz],!feedOut,ln,state,F);
          if(ret>Rz) mv(st.pos,[x,y,ret],true,ln,state);
        }
      }
    } else if(st.motion===80 && hasXYZ) C.add(ln,'warn','Hay coordenadas pero no hay movimiento activo después de G80: agrega G00 o G01');
    if(C.segs.length===before) C.seg(st.pos,st.pos,true,ln,state,1);
  }
  endChecks(C,st,lines,sawEnd);
  return C;
}

/* ===================== INTÉRPRETE TORNO ===================== */
function parseLathe(text,S){
  const C=newCtx(S), lines=text.split(/\r?\n/), H=S.home;
  const nIdx={}; lines.forEach((l,i)=>{ const m=l.replace(/\([^)]*\)/g,'').match(/^\s*\/?\s*N\s*(\d+)/i); if(m) nIdx[+m[1]]=i; });
  const st={pos:H.slice(),inch:false,motion:0,feed:0,perRev:true,css:false,S:0,maxRPM:0,spindle:'OFF',coolant:false,tool:null,
            cycStart:null,dr:{R:null,Z:null,Q:null},g71:{d:null,e:0.5},ended:false,endLine:0};
  let sawEnd=false, skipTo=-1;
  const rpmAt=r=>{ if(st.spindle==='OFF') return 0; if(!st.css) return st.S; const D=Math.max(2*Math.abs(r),1);
    return Math.min((st.inch?12*25.4:1000)*st.S/(Math.PI*D), st.maxRPM||4000); };
  const rateAt=r=>{ const u=st.inch?25.4:1; if(st.perRev) return Math.max(st.feed*u*(rpmAt(r)||500),1); return Math.max(st.feed*u,1); };
  const snap=()=>({modal:`${fmtG(st.motion)} ${st.perRev?'G99':'G98'} ${st.css?'G96':'G97'} ${st.inch?'G20':'G21'}`,inch:st.inch,feed:st.feed,
    funit:st.perRev?(st.inch?'in/rev':'mm/rev'):(st.inch?'in/min':'mm/min'),S:st.S,css:st.css,maxRPM:st.maxRPM,
    rpm:rpmAt(st.pos[0]),spindle:st.spindle,coolant:st.coolant,tool:st.tool});
  const mv=(a,b,rapid,ln,state)=>{ C.seg(a,b,rapid,ln,state,rapid?S.rapid:rateAt((a[0]+b[0])/2)); st.pos=b.slice(); };
  const tgt=(v,base)=>{ const u=st.inch?25.4:1, p=(base||st.pos).slice(); if('X' in v) p[0]=v.X*u/2; if('U' in v) p[0]+=v.U*u/2; if('Z' in v) p[2]=v.Z*u; if('W' in v) p[2]+=v.W*u; return p; };
  const hasXZ=v=>('X' in v)||('Z' in v)||('U' in v)||('W' in v);
  const contour=(P,Q,start,ln)=>{
    if(!(P in nIdx)||!(Q in nIdx)){ C.add(ln,'error',`No se encontraron los bloques N${P} y/o N${Q} del perfil`); return null; }
    const i0=nIdx[P], i1=nIdx[Q]; if(i1<i0){ C.add(ln,'error','Q debe estar después de P'); return null; }
    let pos=start.slice(), motion=0; const out=[]; const u=st.inch?25.4:1;
    for(let i=i0;i<=i1;i++){
      const L=lexLine(lines[i]); if(L.empty) continue; const v=L.v;
      for(const g of L.G) if([0,1,2,3].includes(g)) motion=g;
      if(!hasXZ(v)) continue;
      const b=tgt(v,pos), F=('F' in v)?v.F:null;
      if(motion===2||motion===3){
        const r=arc2([pos[2],pos[0]],[b[2],b[0]],motion===2,'R' in v?v.R*u:null,(v.K||0)*u,(v.I||0)*u);
        if(r.err){ C.add(i+1,'error',r.err); out.push({p:b,rapid:false,F,line:i+1}); }
        else r.pts.forEach(q=>out.push({p:[q[1],0,q[0]],rapid:false,F,line:i+1}));
      } else out.push({p:b,rapid:motion===0,F,line:i+1});
      pos=b;
    }
    if(!out.length){ C.add(ln,'error','El perfil P-Q no tiene movimientos'); return null; }
    return {pts:out,end:i1};
  };
  for(let i=0;i<lines.length;i++){
    const ln=i+1; if(st.ended) break; if(i<=skipTo) continue;
    const L=lexLine(lines[i]); if(L.warn&&L.empty) C.add(ln,'warn',L.warn); if(L.empty) continue;
    commonLine(C,ln,L);
    const {G,M,v}=L;
    if('O' in v && Object.keys(v).length===1 && !G.length && !M.length) continue;
    if('Y' in v) C.add(ln,'warn','El torno de 2 ejes no tiene eje Y','ylathe');
    let dwell=false,home=false,g50=false,once=null,cycStart=false; const prevMotion=st.motion;
    for(const g of G){
      if([0,1,2,3].includes(g)) st.motion=g;
      else if(g===4) dwell=true;
      else if(g===18){} else if(g===17||g===19) C.add(ln,'warn','En torno se trabaja en el plano XZ (G18)','plane');
      else if(g===20) st.inch=true; else if(g===21) st.inch=false;
      else if(g===28) home=true;
      else if(g===40){} else if(g===41||g===42) C.add(ln,'info','Compensación de radio de punta G41/G42 no se simula','comp');
      else if(g===50) g50=true;
      else if(g===96) st.css=true; else if(g===97) st.css=false;
      else if(g===98) st.perRev=false; else if(g===99) st.perRev=true;
      else if(g===70||g===71) once=g;
      else if(g===72||g===73||g===74||g===75||g===76) C.add(ln,'warn',`${fmtG(g)} no está soportado por el simulador`);
      else if(g===90||g===92||g===94){ st.motion=g; cycStart=true; if(!hasXZ(v)) C.add(ln,'warn',`En torno, ${fmtG(g)} es un ciclo fijo (${g===90?'cilindrado':g===92?'roscado':'careado'}), no el modo absoluto. Quítalo de la línea de seguridad`); }
      else if(g===81||g===83){ st.motion=g; }
      else if(g===80) st.motion=80;
      else if(g===91) C.add(ln,'warn','En torno el incremental se programa con U (X) y W (Z), no con G91','g91');
      else if(g===53||(g>=54&&g<=59)||g===43||g===49){}
      else C.add(ln,'warn',`${fmtG(g)} no está soportado por el simulador`);
    }
    const u=st.inch?25.4:1;
    if(g50){ if('S' in v) st.maxRPM=v.S; if(('X' in v)||('Z' in v)) C.add(ln,'warn','G50 con X/Z cambia el sistema de coordenadas; no se simula'); }
    else if('S' in v) st.S=v.S;
    if('F' in v && !once){
      if(v.F<=0) C.add(ln,'error','El avance F debe ser mayor que cero');
      st.feed=v.F;
      if(st.perRev && v.F*u>1.5) C.add(ln,'warn',`F${v.F} por revolución es muy alto. ¿Querías G98 (avance por minuto)?`);
      if(!st.perRev && v.F*u<5) C.add(ln,'warn',`F${v.F} por minuto es muy bajo. ¿Querías G99 (avance por revolución)?`);
    }
    if('T' in v){
      const T=v.T, tn=T>=100?Math.floor(T/100):T;
      if(T<100) C.add(ln,'info',`En torno se usa el formato T${String(T).padStart(2,'0')}${String(T).padStart(2,'0')} (herramienta + corrector)`,'tfmt');
      else if(T%100===0) C.add(ln,'info',`T${String(T).padStart(4,'0')} cancela el corrector de la herramienta`);
      const tl=S.tools[tn]; if(!tl){ C.add(ln,'error',`T${tn} no existe en la tabla de herramientas`); st.tool={t:tn,type:'turn',d:0.8}; } else st.tool=tl;
    }
    for(const m of M){
      if(m===3||m===4){ st.spindle=m===3?'CW':'CCW'; if(!st.S) C.add(ln,'warn','Husillo encendido sin velocidad S'); }
      else if(m===5) st.spindle='OFF';
      else if(m===6) C.add(ln,'info','En torno no se usa M06: la torreta cambia con T0101','m6');
      else if(m===8) st.coolant=true; else if(m===9) st.coolant=false;
      else if(m===0||m===1) C.add(ln,'info',m===0?'M00: paro de programa':'M01: paro opcional');
      else if(m===30||m===2){ st.ended=true; st.endLine=ln; sawEnd=true; }
      else C.add(ln,'info',`M${String(m).padStart(2,'0')} se ignora en el simulador`);
    }
    if(st.css && st.spindle!=='OFF' && !st.maxRPM) C.add(ln,'warn','G96 sin G50: limita las RPM máximas con G50 S____ antes de usar velocidad de corte constante','g50');
    const state=snap(), before=C.segs.length;
    const needTool=()=>{ if(!st.tool) C.add(ln,'error','No hay herramienta seleccionada (falta T0101)','notool'); };
    const negX=p=>{ const tl=st.tool; if(tl && !['drill','bore'].includes(tl.type) && p[0]<-(tl.d*2+0.2)/2-0.05) C.add(ln,'warn','La herramienta pasa del centro (X negativo)','negx'+ln); };

    if(once===71){
      if(!('P' in v)){ if('U' in v) st.g71.d=v.U*u; if('R' in v) st.g71.e=v.R*u; }
      else {
        needTool();
        const D=('D' in v)?v.D*u:st.g71.d, Ua=(v.U||0)*u, Wa=(v.W||0)*u;
        if('F' in v) st.feed=v.F;
        if(!D||D<=0) C.add(ln,'error','G71 requiere la profundidad de corte (D en una línea, o U en la línea G71 U_ R_)');
        if(!st.feed) C.add(ln,'error','G71 sin avance F');
        const ct=contour(v.P,v.Q,st.pos,ln);
        if(ct && D>0){
          skipTo=ct.end;
          const start=st.pos.slice(), z0=start[2], r0=start[0], e=st.g71.e||0.5;
          const P=ct.pts.map(q=>[q.p[0]+Ua/2,q.p[2]+Wa]);
          for(let k=1;k<P.length;k++) if(P[k][0]<P[k-1][0]-1e-6) { C.add(ln,'warn','El perfil del G71 no es creciente en X (tipo II): el simulador lo trata como tipo I','g71m'); break; }
          const rMin=Math.min(...P.map(p=>p[0]));
          const zEnd=lvl=>{ if(P[0][0]>=lvl) return null; for(let k=1;k<P.length;k++){ const A=P[k-1],B=P[k]; if(B[0]>=lvl){ const t=(lvl-A[0])/((B[0]-A[0])||1e-9); return A[1]+(B[1]-A[1])*Math.max(0,Math.min(1,t)); } } return P[P.length-1][1]; };
          for(let r=r0-D; r>rMin+1e-6; r-=D){
            const ze=zEnd(r); if(ze==null||ze>=z0) continue;
            mv(st.pos,[r,0,z0],true,ln,state); mv(st.pos,[r,0,ze],false,ln,state);
            mv(st.pos,[r+e,0,ze+e],false,ln,state); mv(st.pos,[r+e,0,z0],true,ln,state);
          }
          mv(st.pos,[P[0][0],0,z0],true,ln,state);
          for(const p of P) mv(st.pos,[p[0],0,p[1]],false,ln,state);
          const last=P[P.length-1]; if(last[0]<r0) mv(st.pos,[r0,0,last[1]],true,ln,state);
          mv(st.pos,start,true,ln,state);
        }
      }
      st.motion=prevMotion;
    } else if(once===70){
      needTool();
      if(!('P' in v)||!('Q' in v)) C.add(ln,'error','G70 requiere P y Q (inicio y fin del perfil)');
      else { const ct=contour(v.P,v.Q,st.pos,ln);
        if(ct){ const start=st.pos.slice(); for(const q of ct.pts){ if(q.F!=null) st.feed=q.F; mv(st.pos,q.p,q.rapid,q.line,state); } mv(st.pos,start,true,ln,state); } }
      st.motion=prevMotion;
    } else if(dwell){ C.seg(st.pos,st.pos,false,ln,state,1); C.segs[C.segs.length-1].time=v.P||0; }
    else if(home){
      const all=!hasXZ(v);
      if(all||('X' in v)||('U' in v)){ const q=st.pos.slice(); q[0]=H[0]; mv(st.pos,q,true,ln,state); }
      if(all||('Z' in v)||('W' in v)){ const q=st.pos.slice(); q[2]=H[2]; mv(st.pos,q,true,ln,state); }
    } else if(st.motion===0 && hasXZ(v)){ mv(st.pos,tgt(v),true,ln,state); }
    else if(st.motion===1 && hasXZ(v)){
      needTool(); if(!st.feed) C.add(ln,'error','G01 sin avance F: la máquina marcará alarma. Agrega F (ej. F0.2)');
      const b=tgt(v); negX(b); mv(st.pos,b,false,ln,state);
    } else if((st.motion===2||st.motion===3) && (hasXZ(v))){
      needTool(); if(!st.feed) C.add(ln,'error',`${fmtG(st.motion)} sin avance F`);
      const a=st.pos.slice(), b=tgt(v);
      if(!('R' in v)&&!('I' in v)&&!('K' in v)){ C.add(ln,'error',`${fmtG(st.motion)} requiere R o I/K`); st.pos=b; }
      else { const r=arc2([a[2],a[0]],[b[2],b[0]],st.motion===2,'R' in v?v.R*u:null,(v.K||0)*u,(v.I||0)*u);
        if(r.err){ C.add(ln,'error',r.err); st.pos=b; }
        else { if(r.warn) C.add(ln,'warn',r.warn); for(const q of r.pts) mv(st.pos,[q[1],0,q[0]],false,ln,state); } }
    } else if((st.motion===90||st.motion===92||st.motion===94) && hasXZ(v)){
      needTool(); if(!st.feed) C.add(ln,'error',`${fmtG(st.motion)} sin avance F`);
      if(cycStart||!st.cycStart) st.cycStart=st.pos.slice();
      const s=st.cycStart, t=tgt(v,s), g=st.motion;
      if(g===92 && st.tool && st.tool.type!=='thread') C.add(ln,'warn','G92 es de roscado, pero la herramienta no es de roscar','g92t');
      if(g===94){ mv(st.pos,[s[0],0,t[2]],true,ln,state); mv(st.pos,[t[0],0,t[2]],false,ln,state); mv(st.pos,[t[0],0,s[2]],false,ln,state); mv(st.pos,s,true,ln,state); }
      else { mv(st.pos,[t[0],0,s[2]],true,ln,state); mv(st.pos,[t[0],0,t[2]],false,ln,state); mv(st.pos,[s[0],0,t[2]],g===92,ln,state); mv(st.pos,s,true,ln,state); }
    } else if(st.motion===81||st.motion===83){
      if('R' in v) st.dr.R=v.R*u; if('Z' in v) st.dr.Z=v.Z*u; if('Q' in v) st.dr.Q=Math.abs(v.Q*u);
      if(('Z' in v)||('X' in v)){
        needTool();
        if(st.dr.Z==null||st.dr.R==null) C.add(ln,'error',`${fmtG(st.motion)} requiere Z (profundidad) y R (inicio)`);
        else {
          if(!st.feed) C.add(ln,'error',`${fmtG(st.motion)} sin avance F`);
          if(st.tool && st.tool.type!=='drill') C.add(ln,'warn','Ciclo de barrenado sin broca seleccionada','drl');
          const x=('X' in v)?v.X*u/2:st.pos[0], init=st.pos[2], Rz=st.dr.R, Zd=st.dr.Z;
          if(Math.abs(x)>0.01) C.add(ln,'warn','En torno los barrenos se hacen al centro (X0)','x0');
          mv(st.pos,[x,0,init],true,ln,state); mv(st.pos,[x,0,Rz],true,ln,state);
          if(st.motion===83 && st.dr.Q){ let d=Rz; while(d>Zd+1e-6){ const nd=Math.max(d-st.dr.Q,Zd); if(d!==Rz) mv(st.pos,[x,0,d+0.5],true,ln,state); mv(st.pos,[x,0,nd],false,ln,state); d=nd; if(d>Zd+1e-6) mv(st.pos,[x,0,Rz],true,ln,state); } }
          else { if(st.motion===83) C.add(ln,'error','G83 requiere Q (profundidad de cada picoteo)'); mv(st.pos,[x,0,Zd],false,ln,state); }
          mv(st.pos,[x,0,Math.max(init,Rz)],true,ln,state);
        }
      }
    } else if(st.motion===80 && hasXZ(v)) C.add(ln,'warn','Hay coordenadas pero no hay movimiento activo después de G80: agrega G00 o G01');
    if(C.segs.length===before) C.seg(st.pos,st.pos,true,ln,state,1);
  }
  endChecks(C,st,lines,sawEnd);
  return C;
}

/* ===================== MATERIAL ===================== */
const VPROF={endmill:()=>0,facemill:()=>0,tap:()=>0,ballmill:(d,R)=>R-Math.sqrt(Math.max(0,R*R-d*d)),drill:d=>d*0.6,centerdrill:d=>d*0.6,chamfer:d=>d};
function newMat(S){
  if(S.mode==='vmc'){
    const c=Math.max(S.sx,S.sy)/170, nx=Math.ceil(S.sx/c), ny=Math.ceil(S.sy/c);
    return {kind:'vmc',c,nx,ny,x0:S.x0,y0:S.y0,sz:S.sz,h:new Float32Array(nx*ny)};
  }
  const zmin=-(S.L+S.jawLen), zmax=S.F, n=Math.min(2400,Math.ceil((zmax-zmin)/0.08)), dz=(zmax-zmin)/n;
  const rad=new Float32Array(n).fill(S.R), inn=new Float32Array(n);
  return {kind:'lathe',zmin,zmax,n,dz,rad,inn,R:S.R};
}
function carvePoint(M,p,tl,dry){
  let sum=0,mx=0;
  if(M.kind==='vmc'){
    const R=(tl?tl.d:10)/2, prof=VPROF[tl?tl.type:'endmill']||VPROF.endmill, z=p[2];
    if(z>=-1e-4 && prof(0,R)===0) return {sum,mx};
    const c=M.c, i0=Math.max(0,Math.floor((p[0]-R-M.x0)/c)), i1=Math.min(M.nx-1,Math.floor((p[0]+R-M.x0)/c));
    const j0=Math.max(0,Math.floor((p[1]-R-M.y0)/c)), j1=Math.min(M.ny-1,Math.floor((p[1]+R-M.y0)/c)), R2=R*R, floor=-M.sz;
    for(let j=j0;j<=j1;j++){ const cy=M.y0+(j+.5)*c-p[1], row=j*M.nx;
      for(let i=i0;i<=i1;i++){ const cx=M.x0+(i+.5)*c-p[0], d2=cx*cx+cy*cy; if(d2>R2) continue;
        const k=row+i, hz=M.h[k]; if(hz<=floor+1e-4) continue;
        let zz=z+prof(Math.sqrt(d2),R); if(zz<floor) zz=floor;
        if(hz>zz){ const dd=hz-zz; sum+=dd; if(dd>mx) mx=dd; if(!dry) M.h[k]=zz; } } }
    return {sum:sum*c*c,mx};
  }
  const type=tl?tl.type:'turn', r=p[0], z=p[2];
  let zA,zB;
  if(type==='groove'){ zA=z; zB=z+tl.d; }
  else if(type==='drill'){ zA=z; zB=z+tl.d*0.3+0.5; }
  else if(type==='thread'){ zA=z-1.6; zB=z+1.6; }
  else { const rn=Math.max(tl?tl.d:0.8,0.05); zA=z; zB=z+Math.max(4,rn+1); }
  const i0=Math.max(0,Math.floor((zA-M.zmin)/M.dz)), i1=Math.min(M.n-1,Math.floor((zB-M.zmin)/M.dz));
  for(let i=i0;i<=i1;i++){
    const zc=M.zmin+(i+.5)*M.dz, ro=M.rad[i], ri=M.inn[i]; if(ro<=ri+1e-5) continue;
    if(type==='drill'||type==='bore'){
      let t;
      if(type==='drill'){ const Rr=tl.d/2; t=Math.min(Rr,(zc-z)/0.6)+Math.abs(r); if(zc<z) continue; }
      else { const rn=Math.max(tl.d,0.05), dzz=zc-z; if(dzz<0) continue; t= dzz>=rn? r : r-rn+Math.sqrt(Math.max(0,rn*rn-(rn-dzz)*(rn-dzz))); }
      if(t>ri){ const nt=Math.min(t,ro), dd=nt-ri; sum+=dd; if(dd>mx) mx=dd; if(!dry) M.inn[i]=nt; }
    } else {
      let t;
      if(type==='groove') t=r;
      else if(type==='thread') t=r+Math.abs(zc-z)*1.732;
      else { const rn=Math.max(tl?tl.d:0.8,0.05), dzz=zc-z; if(dzz<0) continue; t= dzz>=rn? r : r+rn-Math.sqrt(Math.max(0,rn*rn-(rn-dzz)*(rn-dzz))); }
      if(ro>t){ const nt=Math.max(t,ri), dd=ro-nt; sum+=dd; if(dd>mx) mx=dd; if(!dry) M.rad[i]=nt; }
    }
  }
  return {sum:sum*M.dz,mx};
}
function carveSeg(M,a,b,tl,dry){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  let step; if(M.kind==='vmc') step=Math.max(M.c*0.6,(tl?tl.d:10)*0.02); else step=0.1;
  const n=Math.max(1,Math.ceil(len/step)); let sum=0,mx=0;
  for(let k=0;k<=n;k++){ const f=k/n; const r=carvePoint(M,[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f],tl,dry); sum+=r.sum; if(r.mx>mx) mx=r.mx; }
  return {sum,mx};
}
function holderHit(S,p,tl){
  if(S.mode==='vmc'){
    const R=(tl?tl.d:10)/2, X0=S.x0,X1=S.x0+S.sx,Y0=S.y0,Y1=S.y0+S.sy, x=p[0],y=p[1],z=p[2];
    const inX=x+R>X0-12 && x-R<X1+12;
    if(inX && z<S.jawTop-0.01 && ((y+R>Y0-16 && y-R<Y0) || (y+R>Y1 && y-R<Y1+16))) return 'jaw';
    if(x+R>X0-18 && x-R<X1+18 && y+R>Y0-40 && y-R<Y1+40 && z<-S.sz-0.5) return 'base';
    return null;
  }
  const type=tl?tl.type:'turn';
  if(type==='drill'||type==='bore') return null;
  if(p[2]<-S.L+0.05 && p[0]<S.R+24) return 'chuck';
  return null;
}
function verify(C,S){
  const M=newMat(S);
  for(const s of C.segs){
    if(s.len<=0) continue;
    const tl=s.state.tool;
    const dx=s.b[0]-s.a[0], dy=s.b[1]-s.a[1], dz=s.b[2]-s.a[2];
    const n=Math.max(1,Math.ceil(s.len/1.5));
    for(let k=0;k<=n;k++){ const f=k/n, p=[s.a[0]+dx*f,s.a[1]+dy*f,s.a[2]+dz*f]; const h=holderHit(S,p,tl);
      if(h==='jaw'){ C.add(s.line,'error','¡Choque con las mordazas de la prensa! Revisa la profundidad Z y la posición X/Y.','hold'); break; }
      if(h==='base'){ C.add(s.line,'warn','La herramienta atraviesa la pieza: verifica que no toque las paralelas ni la prensa.','base'+s.line); break; }
      if(h==='chuck'){ C.add(s.line,'error','¡Choque con las mordazas del chuck! La herramienta llega a la zona de sujeción.','hold'); break; } }
    if(s.rapid){ const r=carveSeg(M,s.a,s.b,tl,true); if(r.mx>0.05) C.add(s.line,'error','Movimiento rápido G00 contra el material: ¡riesgo de choque! Entra al material con G01 y avance F.','rap'+s.line); }
    const r=carveSeg(M,s.a,s.b,tl,false);
    s.cut=r.sum>0.002;
    if(s.cut && !s.rapid){
      const st=s.state;
      if(st.spindle==='OFF') C.add(s.line,'error','Corte con el husillo apagado (falta M03/M04 antes de cortar).','spoff');
      if(!st.coolant) C.add(s.line,'warn','Corte sin refrigerante: falta M08 antes de cortar. La herramienta se calienta y se desgasta.','cool');
      if(S.mode==='vmc' && tl){
        const lat=Math.hypot(dx,dy);
        if(['drill','centerdrill','tap'].includes(tl.type) && lat>0.01) C.add(s.line,'warn',`${TT.vmc[tl.type].n}: no debe moverse lateralmente dentro del material`,'lat'+s.line);
        if(tl.type==='facemill' && lat<0.01 && dz<0 && r.mx>0.2) C.add(s.line,'warn','El planeador no debe entrar en vertical al material: entra por fuera de la pieza','fmv');
      }
      if(S.mode==='lathe' && tl && tl.type==='drill' && Math.abs(dx)>0.01) C.add(s.line,'warn','La broca no debe moverse en X dentro del material','ldx'+s.line);
      if(S.mode==='lathe' && tl && tl.type==='groove' && Math.abs(dz)>0.01 && r.mx>0.3) C.add(s.line,'info','Movimiento en Z con ranurador: usa pasadas ligeras','grz');
    }
  }
}



/* ===================== 3D: ESCENA ===================== */
const SQ=Math.SQRT1_2, V3=THREE.Vector3;
const U3=new V3(0,SQ,-SQ), N3=new V3(0,SQ,SQ), X3=new V3(1,0,0);
const cv=$('#cv'), viewEl=$('#view');
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x0b1329); scene.fog=new THREE.Fog(0x0b1329,7000,16000);
const pmrem=new THREE.PMREMGenerator(renderer); scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const camera=new THREE.PerspectiveCamera(36,1,5,40000); camera.position.set(3000,1500,3800);
const controls=new OrbitControls(camera,cv); controls.enableDamping=true; controls.dampingFactor=0.08; controls.maxPolarAngle=Math.PI*0.52;
controls.minDistance=30; controls.maxDistance=10000; controls.screenSpacePanning=true; controls.target.set(0,0,0);
scene.add(new THREE.HemisphereLight(0xe3ecff,0x1b2434,0.7));
const sun=new THREE.DirectionalLight(0xffffff,1.6); sun.position.set(1800,3400,2600); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-1700,right:1700,top:1700,bottom:-1700,near:500,far:9000}); sun.shadow.bias=-0.0015; sun.shadow.normalBias=4; scene.add(sun);
const fillL=new THREE.DirectionalLight(0xa9c8ff,0.45); fillL.position.set(-2200,900,-1500); scene.add(fillL);
const workLight=new THREE.PointLight(0xffffff,0.55,0,0); workLight.position.set(0,900,300); scene.add(workLight);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(14000,14000),new THREE.MeshStandardMaterial({color:0x0f1a30,roughness:.95}));
floor.rotation.x=-Math.PI/2; floor.position.y=-950; floor.receiveShadow=true; scene.add(floor);
const gridH=new THREE.GridHelper(14000,70,0x1e3557,0x132544); gridH.position.y=-948; scene.add(gridH);

const MS=(c,r,m,extra)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:m},extra||{}));
const M3={white:MS(0xe9edf2,.5,.05),panel:MS(0xd6dce4,.45,.1),grey:MS(0xa3adb9,.45,.35),dark:MS(0x252e3c,.65,.25),navy:MS(0x1d4ed8,.42,.25),
  navyD:MS(0x172554,.5,.2),steel:MS(0xc9d1db,.28,.9),cast:MS(0x6b7889,.55,.45),black:MS(0x10151d,.6,.3),gold:MS(0xd4a94a,.32,.75),
  carbide:MS(0xbcc5d0,.28,.85),insert:MS(0x2b313b,.38,.6),orange:MS(0xf97316,.45,.1),red:MS(0xdc2626,.4,.1),green:MS(0x16a34a,.4,.1),
  glass:new THREE.MeshStandardMaterial({color:0xa5d8ff,roughness:.05,metalness:.1,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide})};

function mk(geo,mat,parent,x=0,y=0,z=0){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; if(parent) parent.add(m); return m; }
function bx(x0,x1,y0,y1,z0,z1,mat,parent){ return mk(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),mat,parent,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2); }
function wbx(x0,x1,y0,y1,z0,z1,mat,parent){ return bx(x0,x1,z0,z1,-y1,-y0,mat,parent); }
function cylY(r0,r1,y0,y1,mat,parent,seg=32,x=0,z=0){ return mk(new THREE.CylinderGeometry(r1,r0,y1-y0,seg),mat,parent,x,(y0+y1)/2,z); }
function cylX(r,x0,x1,mat,parent,seg=40,y=0,z=0){ const m=mk(new THREE.CylinderGeometry(r,r,x1-x0,seg),mat,parent,(x0+x1)/2,y,z); m.rotation.z=Math.PI/2; return m; }
function canvasTex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); if(draw) draw(x,w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; t.cctx=x; t.cw=w; t.ch=h; return t; }
function labelPlane(text,sub,w,h,parent,x,y,z){
  const t=canvasTex(1024,Math.max(64,Math.round(1024*h/w)),(c,W,H)=>{ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#13305a'); g.addColorStop(1,'#0a192f'); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.fillStyle='#3b82f6'; c.fillRect(0,H-Math.max(6,H*.08),W,Math.max(6,H*.08)); c.textBaseline='middle';
    let f=H*0.42, fs=H*0.3; c.font=`900 ${f}px system-ui,Segoe UI,Arial`; let tw=c.measureText(text).width; c.font=`800 ${fs}px system-ui,Arial`; let sw=sub?c.measureText(sub).width:0;
    const k=Math.min(1,(W-90)/(tw+sw+(sub?40:0))); f*=k; fs*=k;
    c.font=`900 ${f}px system-ui,Segoe UI,Arial`; c.fillStyle='#fff'; c.fillText(text,28,H*0.46);
    if(sub){ c.font=`800 ${fs}px system-ui,Arial`; c.fillStyle='#60a5fa'; c.textAlign='right'; c.fillText(sub,W-28,H*0.46); } });
  return mk(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({map:t,roughness:.6}),parent,x,y,z);
}
const TEXC={};
function stripeTex(key,base,line,helix){
  if(TEXC[key]) return TEXC[key];
  const t=canvasTex(64,256,(c,W,H)=>{ c.fillStyle=base; c.fillRect(0,0,W,H); c.strokeStyle=line; c.lineWidth=helix?9:6;
    if(helix){ for(let k=-6;k<10;k++){ c.beginPath(); c.moveTo(0,k*40); c.lineTo(W,k*40+64); c.stroke(); } }
    else { for(let y=0;y<H;y+=16){ c.beginPath(); c.moveTo(0,y); c.lineTo(W,y+4); c.stroke(); } } });
  t.wrapS=t.wrapT=THREE.RepeatWrapping; TEXC[key]=t; return t;
}
const dotTex=canvasTex(64,64,(c,W)=>{ const g=c.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.6,'rgba(255,255,255,.9)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,W,W); });

/* ===================== GABINETE COMÚN ===================== */
function enclosure(R,o){
  const E=new THREE.Group(); R.add(E); const walls=[];
  const {W,zb,zf,H0,H1,op}=o, t=30;
  const wall=(x0,x1,y0,y1,z0,z1,n)=>{ const mat=M3.white.clone(); mat.transparent=true; const m=bx(x0,x1,y0,y1,z0,z1,mat,E); m.castShadow=false;
    walls.push({m,mat,n:new V3(...n),c:m.position.clone(),op:1}); return m; };
  wall(-W/2-t,-W/2,H0,H1,zb,zf-t,[-1,0,0]); wall(W/2,W/2+t,H0,H1,zb,zf-t,[1,0,0]);
  wall(-W/2-t,W/2+t,H0,H1,zb-t,zb,[0,0,-1]); wall(-W/2-t,W/2+t,H1,H1+t,zb-t,zf,[0,1,0]);
  const fr=(x0,x1,y0,y1,mat)=>{ const m=bx(x0,x1,y0,y1,zf-t,zf,mat||M3.white,E); m.castShadow=false; return m; };
  fr(-W/2-t,op.x0,H0,H1+t); fr(op.x1,W/2+t,H0,H1+t); fr(op.x0,op.x1,op.y1,H1+t); fr(op.x0,op.x1,H0,op.y0);
  bx(-W/2-t,W/2+t,op.y1+8,op.y1+30,zf,zf+3,M3.navy,E);
  labelPlane(o.label,o.model,Math.min(1000,op.x1-op.x0-60),Math.max(70,(H1-op.y1)*0.62),E,(op.x0+op.x1)/2,(op.y1+30+H1)/2+8,zf+2);
  bx(op.x0-6,op.x1+6,op.y0-6,op.y0,zf-t-6,zf+4,M3.dark,E);
  const doors=[];
  for(const d of o.doors){ const g=new THREE.Group(); E.add(g); const w=d.x1-d.x0, h=op.y1-op.y0+70, y0=op.y0-35;
    bx(-w/2,w/2,y0,y0+46,-10,10,M3.panel,g); bx(-w/2,w/2,y0+h-46,y0+h,-10,10,M3.panel,g);
    bx(-w/2,-w/2+46,y0,y0+h,-10,10,M3.panel,g); bx(w/2-46,w/2,y0,y0+h,-10,10,M3.panel,g);
    const gl=mk(new THREE.PlaneGeometry(w-92,h-92),M3.glass,g,0,y0+h/2,0); gl.castShadow=false; gl.renderOrder=5;
    const hx=d.handle>0?w/2-80:-w/2+80; bx(hx-12,hx+12,y0+h*0.33,y0+h*0.62,10,44,M3.dark,g);
    g.position.set((d.x0+d.x1)/2,0,zf+16); doors.push({g,closed:(d.x0+d.x1)/2,open:d.open});
  }
  bx(-W/2-50,W/2+50,-950,H0,zb-70,zf+70,M3.dark,R);
  bx(-W/2-50,W/2+50,-770,-730,zf+70,zf+74,M3.navy,R);
  bx(-W/2-50,W/2+50,-950,-900,zb-70,zf+90,M3.black,R);
  const SL=new THREE.Group(); SL.position.set(W/2-150,H1+t,zb+170); R.add(SL);
  cylY(9,9,0,110,M3.steel,SL,12);
  const lamps=[0x22c55e,0xf59e0b,0xef4444].map((c,i)=>{ const mat=new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.08,roughness:.3,transparent:true,opacity:.92});
    cylY(30,30,110+i*54,160+i*54,mat,SL,24); return mat; });
  cylY(33,33,272,284,M3.dark,SL,24);
  const PD=new THREE.Group(); PD.position.set(o.pendX,230,zf+10); PD.rotation.y=-0.5; R.add(PD);
  cylY(16,16,-880,-240,M3.steel,PD,12,0,-60);
  bx(-190,190,-270,270,-60,30,M3.white,PD); bx(-190,190,230,270,-60,31,M3.navy,PD);
  const scr=canvasTex(512,320); mk(new THREE.PlaneGeometry(310,195),new THREE.MeshBasicMaterial({map:scr,toneMapped:false}),PD,0,95,31);
  const cols=[0x334155,0x334155,0x334155,0x1d4ed8,0x334155,0x16a34a];
  for(let r=0;r<3;r++) for(let c=0;c<6;c++) bx(-150+c*56,-110+c*56,-60-r*46,-28-r*46,30,40,new THREE.MeshStandardMaterial({color:cols[(r+c)%6],roughness:.5}),PD);
  const es=cylY(26,26,0,22,M3.red,PD,24,120,-215); es.rotation.x=Math.PI/2; es.position.set(120,-215,42);
  const es2=cylY(30,30,0,8,MS(0xfacc15,.5,.1),PD,24); es2.rotation.x=Math.PI/2; es2.position.set(120,-215,32);
  return {E,walls,doors,lamps,scr};
}

/* ===================== FRESADORA VMC ===================== */
function buildVMC(S){
  const R=new THREE.Group(); scene.add(R);
  const W=2200, zb=-950, zf=760, H0=-650, H1=1350;
  const enc=enclosure(R,{W,zb,zf,H0,H1,op:{x0:-720,x1:720,y0:-520,y1:840},pendX:W/2+170,
    doors:[{x0:-720,x1:0,open:-1050,handle:1},{x0:0,x1:720,open:1050,handle:-1}],label:'CAPACITACIÓN TÉCNICA',model:'VMC-500'});
  bx(-W/2,W/2,H0-12,H0,zb,zf-30,M3.cast,R);
  bx(-720,720,H0,-560,-780,640,M3.cast,R);
  for(const x of [-300,300]) bx(x-30,x+30,-560,-540,-720,600,M3.steel,R);
  bx(-400,400,-560,1250,-940,-560,M3.panel,R); bx(-400,400,1210,1250,-940,-560,M3.navy,R);
  for(const x of [-260,260]) bx(x-26,x+26,-360,1230,-560,-540,M3.steel,R);
  const saddle=new THREE.Group(); R.add(saddle);
  bx(-440,440,-540,-468,-310,310,M3.cast,saddle);
  for(const z of [-150,150]) bx(-560,560,-468,-462,z-26,z+26,M3.steel,saddle);
  const table=new THREE.Group(); table.position.set(0,-400,0); saddle.add(table);
  bx(-580,580,-62,0,-215,215,M3.grey,table);
  for(const z of [-125,0,125]) bx(-580,580,-9,0.6,z-9,z+9,M3.black,table);
  const work=new THREE.Group(); table.add(work);
  const xc=S.x0+S.sx/2, yc=S.y0+S.sy/2; work.position.set(-xc,40+S.sz,yc);
  const X0=S.x0,X1=S.x0+S.sx,Y0=S.y0,Y1=S.y0+S.sy,zb2=-S.sz;
  wbx(X0-20,X1+20,Y0-46,Y1+110,zb2-40,zb2,M3.navy,work);
  wbx(X0-12,X1+12,Y0-18,Y0,zb2,S.jawTop,M3.steel,work);
  wbx(X0-12,X1+12,Y1,Y1+18,zb2,S.jawTop,M3.steel,work);
  wbx(X0-14,X1+14,Y1+18,Y1+46,zb2,S.jawTop-3,M3.navy,work);
  wbx(xc-10,xc+10,Y1+110,Y1+175,zb2-28,zb2-8,M3.steel,work);
  wbx(xc-60,xc+60,Y1+170,Y1+180,zb2-24,zb2-12,M3.dark,work);
  const partG=new THREE.Group(); work.add(partG);
  const head=new THREE.Group(); R.add(head);
  bx(-245,245,150,880,-560,175,M3.white,head); bx(-245,245,840,880,-560,175,M3.navy,head);
  bx(-160,160,880,1060,-500,-210,M3.dark,head);
  cylY(110,110,24,150,M3.white,head,48); cylY(66,72,0,24,M3.dark,head,48);
  labelPlane('CT','',90,60,head,0,620,176);
  const spin=new THREE.Group(); head.add(spin);
  cylY(34,34,-16,0,M3.steel,spin,40); cylY(22,30,-46,-16,M3.steel,spin,40);
  const notch=bx(-36,36,-12,-4,-6,6,M3.dark,spin);
  const toolG=new THREE.Group(); spin.add(toolG);
  const hose=[]; for(let k=0;k<18;k++) hose.push(mk(new THREE.SphereGeometry(k===17?4.5:5,14,10),k===17?M3.orange:(k%2?M3.navy:M3.navyD),head));
  return {kind:'vmc',R,enc,saddle,table,work,partG,head,spin,toolG,hose,xc,yc,tip:new V3(),toolKey:null,noz:new V3(),aim:new V3()};
}
function toolLen(tl){ if(!tl) return 0; const R=tl.d/2; if(tl.type==='facemill') return 30; if(tl.type==='centerdrill') return 34; return Math.min(Math.max(R*3.2,18),60)+(tl.type==='drill'?R*0.6:0); }
function vmcTool(tl){
  const g=new THREE.Group(); if(!tl) return g;
  const R=tl.d/2, L=toolLen(tl), type=tl.type, shR=Math.min(Math.max(R,3),10);
  cylY(shR+9,shR+9,L,L+34,M3.steel,g,32);
  const flute=(r,y0,y1,gold)=>{ const t=stripeTex(gold?'dg':'cg',gold?'#d6b060':'#c2cbd6',gold?'#6b4a12':'#3a4553',true).clone(); t.needsUpdate=true; t.repeat.set(2,Math.max(1,(y1-y0)/(r*4)));
    return cylY(r,r,y0,y1,new THREE.MeshStandardMaterial({map:t,roughness:.3,metalness:.75}),g,32); };
  if(type==='endmill'){ const fl=Math.min(L-6,Math.max(R*3,12)); flute(R,0,fl); cylY(shR,shR,fl,L,M3.carbide,g); }
  else if(type==='ballmill'){ mk(new THREE.SphereGeometry(R,28,14,0,Math.PI*2,Math.PI/2,Math.PI/2),M3.carbide,g,0,R,0); const fl=Math.min(L-6,Math.max(R*3,12)); flute(R,R,fl); cylY(shR,shR,fl,L,M3.carbide,g); }
  else if(type==='drill'){ const c=mk(new THREE.ConeGeometry(R,R*0.6,32),M3.gold,g,0,R*0.3,0); c.rotation.x=Math.PI; flute(R,R*0.6,L*0.82,true); cylY(Math.min(R,shR),Math.min(R,shR),L*0.82,L,M3.gold,g); }
  else if(type==='centerdrill'){ const Rb=Math.max(R*2.2,4); cylY(R,R,0,R*1.6,M3.gold,g,24); const c=mk(new THREE.ConeGeometry(Rb,(Rb-R)*1.73,32),M3.gold,g,0,R*1.6+(Rb-R)*0.865,0); c.rotation.x=Math.PI; cylY(Rb,Rb,R*1.6+(Rb-R)*1.73,L,M3.gold,g,32); }
  else if(type==='facemill'){ cylY(R,R,0,24,M3.cast,g,48); cylY(R*0.75,22,24,30,M3.cast,g,48); cylY(18,18,30,L,M3.steel,g,24);
    for(let k=0;k<8;k++){ const a=k/8*Math.PI*2; const ins=bx(-5,5,0,9,-3,3,M3.gold,g); ins.position.set((R-4)*Math.cos(a),4.5,(R-4)*Math.sin(a)); ins.rotation.y=-a; } }
  else if(type==='tap'){ const t=stripeTex('tap','#d6b060','#6b4a12',false).clone(); t.needsUpdate=true; t.repeat.set(1,Math.max(1,L*0.6/(R*2)));
    cylY(R*0.55,R,0,R*0.5,M3.gold,g,24); cylY(R,R,R*0.5,L*0.62,new THREE.MeshStandardMaterial({map:t,roughness:.3,metalness:.75}),g,32); cylY(R*0.8,R*0.8,L*0.62,L,M3.gold,g,24); }
  else if(type==='chamfer'){ cylY(R*0.15,R,0,R*0.85,M3.carbide,g,32); cylY(R,R,R*0.85,R*0.85+6,M3.carbide,g,32); cylY(shR,shR,R*0.85+6,L,M3.carbide,g); }
  return g;
}

/* ===================== TORNO ===================== */
function buildLathe(S){
  const R=new THREE.Group(); scene.add(R);
  const W=2300, zb=-900, zf=700, H0=-650, H1=950;
  const enc=enclosure(R,{W,zb,zf,H0,H1,op:{x0:-780,x1:560,y0:-520,y1:720},pendX:W/2+230,
    doors:[{x0:-780,x1:560,open:1150,handle:-1}],label:'CAPACITACIÓN TÉCNICA',model:'CT-250 TORNO'});
  bx(-W/2,W/2,H0-12,H0,zb,zf-30,M3.cast,R);
  const zJ0=-(S.L+S.jawLen), Rc=Math.max(S.R+62,100);
  bx(zJ0-600,zJ0-75,-650,430,-470,380,M3.white,R); bx(zJ0-600,zJ0-75,395,430,-470,380,M3.navy,R);
  labelPlane('CT-250','',200,70,R,zJ0-337,250,381);
  cylX(Rc*0.9,zJ0-78,zJ0-62,M3.cast,R,48);
  const bed=mk(new THREE.BoxGeometry(2000,980,200),M3.cast,R); bed.rotation.x=-Math.PI/4; bed.position.copy(new V3(100,0,0).addScaledVector(U3,450).addScaledVector(N3,-360));
  for(const o of [150,700]){ const r=mk(new THREE.BoxGeometry(1900,56,26),M3.steel,R); r.rotation.x=-Math.PI/4; r.position.copy(new V3(100,0,0).addScaledVector(U3,o).addScaledVector(N3,-247)); }
  const spinG=new THREE.Group(); R.add(spinG);
  cylX(Rc,zJ0-62,zJ0,M3.steel,spinG,56); cylX(Rc*0.55,zJ0-0.5,zJ0+0.5,M3.cast,spinG,40);
  for(let k=0;k<3;k++){ const a=k*2*Math.PI/3;
    const j=mk(new THREE.BoxGeometry(S.jawLen,32,30),M3.steel,spinG,zJ0+S.jawLen/2,(S.R+16)*Math.cos(a),(S.R+16)*Math.sin(a)); j.rotation.x=a;
    const j2=mk(new THREE.BoxGeometry(S.jawLen-8,16,30),M3.steel,spinG,zJ0+(S.jawLen-8)/2,(S.R+40)*Math.cos(a),(S.R+40)*Math.sin(a)); j2.rotation.x=a;
    const sl=mk(new THREE.BoxGeometry(4,Rc-S.R-30,36),M3.dark,spinG,zJ0+1,(S.R+30+(Rc-S.R-30)/2)*Math.cos(a+Math.PI/3),(S.R+30+(Rc-S.R-30)/2)*Math.sin(a+Math.PI/3)); sl.rotation.x=a+Math.PI/3; }
  const partG=new THREE.Group(); spinG.add(partG);
  const tx=Math.max(S.F+320,360);
  bx(tx,tx+320,-600,170,-320,280,M3.white,R); bx(tx,tx+320,140,170,-320,280,M3.navy,R);
  cylX(44,tx-140,tx,M3.steel,R,32); const lc=mk(new THREE.ConeGeometry(30,50,32),M3.steel,R,tx-165,0,0); lc.rotation.z=Math.PI/2;
  const turretG=new THREE.Group(); R.add(turretG); const discG=new THREE.Group(); turretG.add(discG);
  const disc=mk(new THREE.CylinderGeometry(172,172,90,8),M3.white,discG); disc.rotation.z=Math.PI/2; disc.rotation.y=Math.PI/8;
  for(let k=0;k<8;k++){ const a=k*Math.PI/4; const b=mk(new THREE.BoxGeometry(84,24,64),M3.cast,discG,0,170*Math.cos(a),170*Math.sin(a)); b.rotation.x=a; }
  cylX(120,45,270,M3.navy,turretG,40);
  const slide=mk(new THREE.BoxGeometry(320,340,120),M3.cast,R); slide.rotation.x=-Math.PI/4;
  const carr=mk(new THREE.BoxGeometry(380,760,90),M3.grey,R); carr.rotation.x=-Math.PI/4;
  const toolG=new THREE.Group(); R.add(toolG); toolG.rotation.x=-Math.PI/4;
  const hose=[]; for(let k=0;k<18;k++) hose.push(mk(new THREE.SphereGeometry(k===17?4.5:5,14,10),k===17?M3.orange:(k%2?M3.navy:M3.navyD),R));
  return {kind:'lathe',R,enc,spinG,partG,turretG,discG,slide,carr,toolG,hose,tip:new V3(),toolKey:null,noz:new V3(),aim:new V3(),idx:0};
}
function extr(pts,depth,mat,parent){ const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))); const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:false}); g.translate(0,0,-depth/2); return mk(g,mat,parent); }
function latheTool(tl){
  const g=new THREE.Group(); if(!tl) return g; const type=tl.type;
  const lb=(x0,x1,y0,y1,z0,z1,m)=>bx(x0,x1,y0,y1,z0,z1,m,g);
  if(type==='turn'||type==='finish'){
    extr(type==='turn'?[[0,0],[11.8,2.1],[11.8,14],[0,11.9]]:[[0,0],[13.7,2.9],[23,13],[9.4,10.1]],5,M3.gold,g);
    lb(3,17,5,14,-6,6,M3.insert); lb(4,26,9,80,-11,11,M3.dark);
  } else if(type==='groove'){ const w=tl.d; lb(0,w,0,13,-2,2,M3.gold); lb(-0.6,w+0.6,13,36,-1.8,1.8,M3.steel); lb(-6,w+16,36,80,-12,12,M3.dark); }
  else if(type==='thread'){ extr([[-2,3.5],[0,0],[2,3.5]],4,M3.gold,g); lb(-3,3,3.5,11,-2,2,M3.gold); lb(-5,16,11,80,-11,11,M3.dark); }
  else if(type==='drill'){ const Rr=tl.d/2; const c=mk(new THREE.ConeGeometry(Rr,Rr*0.6,32),M3.gold,g,Rr*0.3,0,0); c.rotation.z=Math.PI/2;
    const t=stripeTex('dg','#d6b060','#6b4a12',true).clone(); t.needsUpdate=true; t.repeat.set(2,Math.max(1,110/(Rr*4)));
    const b=mk(new THREE.CylinderGeometry(Rr,Rr,105,32),new THREE.MeshStandardMaterial({map:t,roughness:.3,metalness:.75}),g,Rr*0.6+52.5,0,0); b.rotation.z=Math.PI/2; b.userData.spinAxis='x';
    lb(100,140,-Rr-14,Rr+14,-Rr-14,Rr+14,M3.dark); }
  else if(type==='bore'){ extr([[0,0],[-3,-5],[4,-5]],3,M3.gold,g); const b=mk(new THREE.CylinderGeometry(5,5,132,24),M3.steel,g,65,-9,0); b.rotation.z=Math.PI/2; lb(100,142,-34,16,-22,22,M3.dark); }
  return g;
}

/* ===================== PIEZA 3D ===================== */
const partMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.6,side:THREE.DoubleSide});
let PART=null;
function buildPartVMC(){
  const M=MAT, nx=M.nx, ny=M.ny, c=M.c;
  const loop=[]; for(let i=0;i<nx;i++) loop.push(i); for(let j=1;j<ny;j++) loop.push(j*nx+nx-1); for(let i=nx-2;i>=0;i--) loop.push((ny-1)*nx+i); for(let j=ny-2;j>0;j--) loop.push(j*nx);
  const nTop=nx*ny, nSk=loop.length, nv=nTop+nSk*2+4;
  const pos=new Float32Array(nv*3), col=new Float32Array(nv*3);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ const k=j*nx+i; pos[k*3]=M.x0+(i+.5)*c; pos[k*3+2]=-(M.y0+(j+.5)*c); }
  loop.forEach((k,m)=>{ for(const b of [0,1]){ const v=nTop+m*2+b; pos[v*3]=pos[k*3]; pos[v*3+2]=pos[k*3+2]; pos[v*3+1]=b?-M.sz:0; } });
  const bb=nTop+nSk*2; const cx=[M.x0+c/2,M.x0+(nx-.5)*c], cy=[-(M.y0+c/2),-(M.y0+(ny-.5)*c)];
  [[0,0],[1,0],[1,1],[0,1]].forEach(([a,b],q)=>{ pos[(bb+q)*3]=cx[a]; pos[(bb+q)*3+1]=-M.sz; pos[(bb+q)*3+2]=cy[b]; });
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.BufferAttribute(pos,3)); geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const side=[]; for(let m=0;m<nSk;m++){ const a=nTop+m*2, b=nTop+((m+1)%nSk)*2; side.push(a,b,b+1,a,b+1,a+1); }
  side.push(bb,bb+2,bb+1,bb,bb+3,bb+2);
  const mesh=new THREE.Mesh(geo,partMat); mesh.castShadow=true; mesh.receiveShadow=true;
  MACH.partG.clear(); MACH.partG.add(mesh);
  PART={kind:'vmc',mesh,geo,loop,nTop,nSk,side};
  updPartVMC();
}
function updPartVMC(){
  const M=MAT, P=PART, nx=M.nx, ny=M.ny, pos=P.geo.attributes.position.array, col=P.geo.attributes.color.array, sz=M.sz;
  for(let k=0;k<nx*ny;k++){ const h=M.h[k]; pos[k*3+1]=h; const d=-h;
    let r,g,b; if(d<=1e-4){ r=.62;g=.66;b=.71; } else if(d>=sz-1e-3){ r=.35;g=.42;b=.52; } else { const t=Math.pow(d/sz,.7); r=.86+(.28-.86)*t; g=.9+(.45-.9)*t; b=.95+(.72-.95)*t; }
    col[k*3]=r; col[k*3+1]=g; col[k*3+2]=b; }
  P.loop.forEach((k,m)=>{ const v=P.nTop+m*2; pos[v*3+1]=M.h[k]; for(const b of [0,1]){ const w=v+b; col[w*3]=.58; col[w*3+1]=.62; col[w*3+2]=.68; } });
  for(let q=0;q<4;q++){ const w=P.nTop+P.nSk*2+q; col[w*3]=.5; col[w*3+1]=.55; col[w*3+2]=.6; }
  const idx=[], fl=-sz+1e-3;
  for(let j=0;j<ny-1;j++) for(let i=0;i<nx-1;i++){ const a=j*nx+i, b=a+1, c=a+nx, d=c+1;
    if(M.h[a]<=fl&&M.h[b]<=fl&&M.h[c]<=fl&&M.h[d]<=fl) continue; idx.push(a,c,b,b,c,d); }
  for(const v of P.side) idx.push(v);
  P.geo.setIndex(idx); P.geo.attributes.position.needsUpdate=true; P.geo.attributes.color.needsUpdate=true; P.geo.computeVertexNormals(); P.geo.computeBoundingSphere();
}
function updPartLathe(){
  const M=MAT, S=SET; MACH.partG.children.forEach(o=>o.geometry&&o.geometry.dispose()); MACH.partG.clear();
  const pieces=[]; let cur=null;
  for(let i=0;i<M.n;i++){ const ro=M.rad[i], ri=M.inn[i], empty=ro<=ri+1e-4;
    if(empty){ cur=null; continue; } if(!cur){ cur=[]; pieces.push(cur); } cur.push(i); }
  for(const pc of pieces){
    const runs=[]; let r=null;
    for(const i of pc){ const ro=+M.rad[i].toFixed(3), ri=+M.inn[i].toFixed(3); if(r&&r.ro===ro&&r.ri===ri) r.i1=i; else { r={i0:i,i1:i,ro,ri}; runs.push(r); } }
    const z=i=>M.zmin+i*M.dz, pts=[];
    const a=runs[0], b=runs[runs.length-1];
    pts.push(new THREE.Vector2(a.ri,z(a.i0)));
    for(const q of runs){ pts.push(new THREE.Vector2(q.ro,z(q.i0))); pts.push(new THREE.Vector2(q.ro,z(q.i1+1))); }
    for(let k=runs.length-1;k>=0;k--){ const q=runs[k]; pts.push(new THREE.Vector2(q.ri,z(q.i1+1))); pts.push(new THREE.Vector2(q.ri,z(q.i0))); }
    const geo=new THREE.LatheGeometry(pts,56);
    const p=geo.attributes.position, colA=new Float32Array(p.count*3);
    for(let k=0;k<p.count;k++){ const rr=Math.hypot(p.getX(k),p.getZ(k)); const raw=Math.abs(rr-S.R)<0.03;
      colA[k*3]=raw?.55:.88; colA[k*3+1]=raw?.6:.91; colA[k*3+2]=raw?.67:.95; }
    geo.setAttribute('color',new THREE.BufferAttribute(colA,3)); geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,partMat); m.rotation.z=-Math.PI/2; m.castShadow=true; m.receiveShadow=true; MACH.partG.add(m);
  }
}
function updPart(){ if(!MACH) return; if(MODE==='vmc'){ if(!PART||PART.kind!=='vmc') buildPartVMC(); else updPartVMC(); } else updPartLathe(); MATDIRTY=false; LASTPART=performance.now(); }

/* ===================== MÁQUINA: CONSTRUCCIÓN Y POSE ===================== */
let MACH=null, MACHKEY='', PATHO=null;
function disposeTree(o){ o.traverse(c=>{ if(c.geometry) c.geometry.dispose(); }); }
function buildMachine(){
  if(MACH){ scene.remove(MACH.R); disposeTree(MACH.R); }
  PART=null; MACH=MODE==='vmc'?buildVMC(SET):buildLathe(SET);
  MACH.enc.E.visible=$('#optEnc').checked;
  for(const d of MACH.enc.doors) d.g.position.x=DOORS.open?d.open:d.closed;
  DOORS.cur=DOORS.open?1:0;
}
function toW(p){ return MODE==='vmc'?new V3(p[0],p[2],-p[1]):new V3(p[2],p[0]*SQ,-p[0]*SQ); }
function setPose(p,tl){
  const key=tl?`${tl.t}|${tl.type}|${tl.d}`:'none';
  if(MODE==='vmc'){
    if(key!==MACH.toolKey){ MACH.toolG.clear(); MACH.toolG.add(vmcTool(tl)); MACH.toolKey=key; }
    const L=toolLen(tl); MACH.toolG.position.y=-80-L;
    MACH.table.position.x=MACH.xc-p[0]; MACH.saddle.position.z=p[1]-MACH.yc;
    const tipY=-400+40+SET.sz+p[2]; MACH.head.position.y=tipY+L+80; MACH.tip.set(0,tipY,0);
    const R=tl?tl.d/2:6, base=new V3(-210,170,150), tipL=new V3(-(R+26),-80-L*0.45,30), ctl=new V3(-320,-20,210);
    MACH.hose.forEach((s,k)=>{ const t=k/(MACH.hose.length-1), a=1-t; s.position.set(a*a*base.x+2*a*t*ctl.x+t*t*tipL.x,a*a*base.y+2*a*t*ctl.y+t*t*tipL.y,a*a*base.z+2*a*t*ctl.z+t*t*tipL.z); });
    MACH.head.updateMatrixWorld(); MACH.noz.copy(MACH.hose[MACH.hose.length-1].getWorldPosition(new V3())); MACH.aim.copy(MACH.tip).add(new V3(0,3,0));
  } else {
    if(key!==MACH.toolKey){ MACH.toolG.clear(); MACH.toolG.add(latheTool(tl)); MACH.toolKey=key; MACH.idx=tl?(tl.t-1):0; }
    const Tw=toW(p), axial=tl&&(tl.type==='drill'||tl.type==='bore');
    const C=axial?Tw.clone().addScaledVector(U3,120).addScaledVector(X3,185):Tw.clone().addScaledVector(U3,252);
    MACH.turretG.position.copy(C); MACH.toolG.position.copy(Tw); MACH.tip.copy(Tw);
    MACH.slide.position.copy(C).addScaledVector(U3,200).addScaledVector(N3,-150);
    MACH.carr.position.set(C.x,0,0).addScaledVector(U3,440).addScaledVector(N3,-262);
    const base=C.clone().addScaledVector(U3,40).addScaledVector(X3,150).addScaledVector(N3,110), tipW=Tw.clone().addScaledVector(U3,40).addScaledVector(N3,36).addScaledVector(X3,26), ctl=base.clone().lerp(tipW,.5).addScaledVector(N3,90);
    MACH.hose.forEach((s,k)=>{ const t=k/(MACH.hose.length-1), a=1-t; s.position.set(a*a*base.x+2*a*t*ctl.x+t*t*tipW.x,a*a*base.y+2*a*t*ctl.y+t*t*tipW.y,a*a*base.z+2*a*t*ctl.z+t*t*tipW.z); });
    MACH.noz.copy(tipW); MACH.aim.copy(Tw);
  }
}

/* ===================== TRAYECTORIA 3D ===================== */
const LM={fAll:new THREE.LineBasicMaterial({color:0x22d3ee,transparent:true,opacity:.3,depthTest:false}),
  rAll:new THREE.LineDashedMaterial({color:0xff6b4a,dashSize:4,gapSize:3,transparent:true,opacity:.3,depthTest:false}),
  fDone:new THREE.LineBasicMaterial({color:0x22d3ee}), rDone:new THREE.LineDashedMaterial({color:0xff6b4a,dashSize:4,gapSize:3}),
  cur:new THREE.LineBasicMaterial({color:0xffffff})};
function buildPath(){
  if(PATHO){ PATHO.g.parent&&PATHO.g.parent.remove(PATHO.g); disposeTree(PATHO.g); }
  const g=new THREE.Group(); (MODE==='vmc'?MACH.work:MACH.R).add(g);
  const map=MODE==='vmc'?(p=>[p[0],p[2],-p[1]]):(p=>[p[2],p[0]*SQ,-p[0]*SQ]);
  const f=[],r=[],cumF=[],cumR=[]; let nf=0,nr=0;
  for(const s of PR.segs){ cumF.push(nf); cumR.push(nr); if(s.len===0) continue; const a=map(s.a), b=map(s.b); if(s.rapid){ r.push(...a,...b); nr++; } else { f.push(...a,...b); nf++; } }
  cumF.push(nf); cumR.push(nr);
  const mkL=(arr,mat,dash)=>{ const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(arr,3)); const l=new THREE.LineSegments(geo,mat); if(dash) l.computeLineDistances(); l.frustumCulled=false; g.add(l); return l; };
  const o={g,map,cumF,cumR,fAll:mkL(f,LM.fAll),rAll:mkL(r,LM.rAll,1),fDone:mkL(f,LM.fDone),rDone:mkL(r,LM.rDone,1)};
  o.fAll.renderOrder=o.rAll.renderOrder=10;
  const cg=new THREE.BufferGeometry(); cg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)); o.cur=new THREE.Line(cg,LM.cur); o.cur.frustumCulled=false; g.add(o.cur);
  PATHO=o; updPath();
}
function updPath(){
  if(!PATHO||!PR) return; const n=Math.min(SIM.i,PR.segs.length), all=$('#optAll').checked, rap=$('#optRapid').checked, prog=!JOG.on||true;
  PATHO.fAll.visible=all; PATHO.rAll.visible=all&&rap; PATHO.rDone.visible=rap;
  PATHO.fDone.geometry.setDrawRange(0,PATHO.cumF[n]*2); PATHO.rDone.geometry.setDrawRange(0,PATHO.cumR[n]*2);
  const s=PR.segs[SIM.i];
  if(!JOG.on && s && SIM.t>0 && s.len>0 && (!s.rapid||rap)){ const a=PATHO.map(s.a), b=PATHO.map(curPos()); const arr=PATHO.cur.geometry.attributes.position.array; arr.set(a,0); arr.set(b,3); PATHO.cur.geometry.attributes.position.needsUpdate=true; PATHO.cur.visible=true; LM.cur.color.set(s.rapid?0xff6b4a:0x22d3ee); }
  else PATHO.cur.visible=false;
}

/* ===================== PARTÍCULAS (viruta y refrigerante) ===================== */
const PMAX=2200, PP=[]; const pGeo=new THREE.BufferGeometry();
pGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PMAX*3),3)); pGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(PMAX*3),3));
const pMat=new THREE.PointsMaterial({size:5*Math.min(window.devicePixelRatio||1,2),sizeAttenuation:false,map:dotTex,vertexColors:true,transparent:true,depthWrite:false,alphaTest:.05});
// chorro de refrigerante (siempre visible cuando M08 está activo)
const coolG=new THREE.Group(); scene.add(coolG); coolG.visible=false;
const coolOuter=new THREE.Mesh(new THREE.CylinderGeometry(2.5,7,1,16,1,true),new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide}));
const coolCore=new THREE.Mesh(new THREE.CylinderGeometry(1.2,3,1,12,1,true),new THREE.MeshBasicMaterial({color:0xbae6fd,transparent:true,opacity:.75,depthWrite:false,side:THREE.DoubleSide}));
const coolSplash=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),new THREE.MeshBasicMaterial({color:0x7dd3fc,transparent:true,opacity:.35,depthWrite:false}));
[coolOuter,coolCore,coolSplash].forEach(m=>{ m.renderOrder=20; coolG.add(m); });
const UPV=new V3(0,1,0);
function updCoolStream(on,now){
  coolG.visible=!!(on&&MACH&&$('#optFx').checked); if(!coolG.visible) return;
  const A=MACH.noz, B=MACH.aim, d=B.clone().sub(A), L=Math.max(d.length(),1);
  const q=new THREE.Quaternion().setFromUnitVectors(UPV,d.clone().normalize());
  for(const m of [coolOuter,coolCore]){ m.position.copy(A).addScaledVector(d,.5); m.quaternion.copy(q); m.scale.set(1,L,1); }
  const f=Math.sin(now/45)*.5+.5; coolOuter.material.opacity=.28+.14*f; coolCore.material.opacity=.6+.25*(1-f);
  coolSplash.position.copy(B); const sc=9+4*f; coolSplash.scale.set(sc,sc*.55,sc);
}
const pts=new THREE.Points(pGeo,pMat); pts.frustumCulled=false; scene.add(pts);
const CC=[[.85,.66,.30],[.70,.52,.22],[.55,.62,.72],[.93,.80,.48],[.40,.47,.58]], CD=[[.96,.62,.04],[.98,.57,.24],[.49,.29,.12],[.23,.51,.96],[.63,.38,.03]];
function addP(q){ if(PP.length<PMAX) PP.push(q); }
function emitChips(vol){
  if(!$('#optFx').checked||vol<=0||!MACH) return; const v=curView(), st=v.state; if(!st||st.spindle==='OFF') return;
  const dry=!st.coolant, n=Math.min(16,Math.max(3,Math.ceil(vol*(MODE==='vmc'?0.35:4)))), cols=dry?CD:CC, T=MACH.tip, tl=st.tool;
  for(let k=0;k<n;k++){ const life=.7+Math.random()*.9, col=cols[(Math.random()*cols.length)|0];
    if(MODE==='vmc'){ const R=(tl?tl.d:10)/2, a=Math.random()*Math.PI*2, dir=st.spindle==='CCW'?-1:1, sp=140+Math.random()*260;
      addP({x:T.x+R*Math.cos(a),y:T.y+1+Math.random()*2,z:T.z+R*Math.sin(a),vx:(Math.sin(a)*dir+Math.cos(a)*.3)*sp,vy:120+Math.random()*260,vz:(-Math.cos(a)*dir+Math.sin(a)*.3)*sp,g:1400,life,max:life,col,chip:1}); }
    else { const s=80+Math.random()*260; addP({x:T.x+1,y:T.y+1,z:T.z,vx:30+Math.random()*160,vy:s,vz:40+Math.random()*180,g:1400,life,max:life,col,chip:1}); }
  }
}
function emitCoolant(){
  if(!$('#optFx').checked||!MACH) return; const A=MACH.noz, B=MACH.aim, d=B.clone().sub(A), L=d.length(); d.normalize();
  for(let k=0;k<10;k++){ const sp=650+Math.random()*250, j=()=>(Math.random()-.5)*0.1*sp;
    addP({x:A.x,y:A.y,z:A.z,vx:d.x*sp+j(),vy:d.y*sp+j(),vz:d.z*sp+j(),g:0,life:L/sp,max:L/sp,col:[.45,.8,1],drop:1}); }
}
function updParts(dt){
  const pos=pGeo.attributes.position.array, col=pGeo.attributes.color.array; let n=0;
  for(let i=PP.length-1;i>=0;i--){ const q=PP[i]; q.life-=dt;
    if(q.life<=0){ if(q.drop&&!q.spl&&$('#optFx').checked){ for(let k=0;k<2;k++) PP.push({x:q.x,y:q.y,z:q.z,vx:(Math.random()-.5)*380,vy:Math.random()*220,vz:(Math.random()-.5)*380,g:1400,life:.35,max:.35,col:[.55,.85,1],drop:1,spl:1}); } PP.splice(i,1); continue; }
    if(!q.rest){ q.x+=q.vx*dt; q.y+=q.vy*dt; q.z+=q.vz*dt; q.vy-=q.g*dt;
      let fl=-638; if(MODE==='vmc'&&MACH){ const tx=MACH.table.position.x, sz=MACH.saddle.position.z; if(Math.abs(q.x-tx)<580&&Math.abs(q.z-sz)<215) fl=-400; }
      if(q.y<fl){ q.y=fl; q.rest=1; if(q.drop) q.life=0; else q.life=Math.max(q.life,3.5); } }
  }
  for(const q of PP){ if(n>=PMAX) break; pos[n*3]=q.x; pos[n*3+1]=q.y; pos[n*3+2]=q.z; const a=q.rest?.8:1; col[n*3]=q.col[0]*a; col[n*3+1]=q.col[1]*a; col[n*3+2]=q.col[2]*a; n++; }
  pGeo.setDrawRange(0,n); pGeo.attributes.position.needsUpdate=true; pGeo.attributes.color.needsUpdate=true;
}

/* ===================== CÁMARA, PUERTAS, LUCES ===================== */
const CAM={t:1,fp:new V3(),fl:new V3(),tp:new V3(),tl:new V3(),name:'maquina',lastPC:null};
const DOORS={open:true,cur:1};
function partCenter(){ if(!MACH) return new V3(); if(MODE==='vmc'){ MACH.R.updateMatrixWorld(true); return MACH.work.localToWorld(new V3(SET.x0+SET.sx/2,-SET.sz*0.3,-(SET.y0+SET.sy/2))); } return new V3(-SET.L/2,0,0); }
function camPose(name){
  const pc=partCenter();
  if(name==='maquina') return MODE==='vmc'?[new V3(3300,1600,4400),new V3(0,80,0)]:[new V3(3300,1550,4500),new V3(0,0,0)];
  if(MODE==='vmc'){ const m=Math.max(SET.sx,SET.sy,60);
    if(name==='interior') return [pc.clone().add(new V3(430,330,760)),pc.clone().add(new V3(0,90,0))];
    if(name==='pieza') return [pc.clone().add(new V3(m*1.5,m*1.25,m*2.1)),pc];
    if(name==='superior') return [pc.clone().add(new V3(0,m*3.4,m*0.25)),pc];
  } else { const m=Math.max(SET.L+80,SET.D*2.2);
    if(name==='interior') return [pc.clone().add(new V3(380,360,1150)),pc.clone().add(new V3(80,60,0))];
    if(name==='pieza') return [pc.clone().add(new V3(m*0.45,m*0.55,m*1.35)),pc.clone().add(new V3(m*0.12,m*0.1,0))];
    if(name==='frontal') return [pc.clone().add(new V3(m*0.15,0,m*1.9)),pc.clone().add(new V3(m*0.15,0,0))];
  }
  return camPose('maquina');
}
function setCam(name,instant){
  if(!MACH) return; if(name==='superior'&&MODE==='lathe') name='frontal'; if(name==='frontal'&&MODE==='vmc') name='superior';
  CAM.name=name; const [p,l]=camPose(name);
  $$('[data-cam]').forEach(b=>b.classList.toggle('on',b.dataset.cam===name));
  if(instant){ camera.position.copy(p); controls.target.copy(l); CAM.t=1; return; }
  CAM.fp.copy(camera.position); CAM.fl.copy(controls.target); CAM.tp.copy(p); CAM.tl.copy(l); CAM.t=0;
}
function setDoors(open){ DOORS.open=open; $('#btnDoors').textContent=open?'🚪 Cerrar puertas':'🚪 Abrir puertas'; }

/* ===================== ESTADO / SIMULACIÓN ===================== */
let SET=readSettings(), PR=null, MAT=null, MATDIRTY=true, LASTPART=0, REM=0, ALARMT=-1e9;
const SIM={i:0,t:0,running:false};
const VIS={phase:0,last:0,cut:false,dry:false,spinA:0,discA:0};
const JOG={on:false,pos:[0,0,0],tool:null,spindle:'OFF',coolant:false,rpm:1200,feed:1000,vel:[0,0,0],keys:{},queue:[],cutting:false};
function curPos(){
  if(!PR||!PR.segs.length) return SET.home.slice();
  if(SIM.i>=PR.segs.length) return PR.segs[PR.segs.length-1].b.slice();
  const s=PR.segs[SIM.i]; if(SIM.t<=0) return s.a.slice(); const f=s.time>0?Math.min(1,SIM.t/s.time):1;
  return [s.a[0]+(s.b[0]-s.a[0])*f,s.a[1]+(s.b[1]-s.a[1])*f,s.a[2]+(s.b[2]-s.a[2])*f];
}
function activeIdx(){ if(!PR||!PR.segs.length) return -1; if(SIM.i<PR.segs.length&&SIM.t>0) return SIM.i; return SIM.i>0?SIM.i-1:-1; }
function curState(){ const k=activeIdx(); return k>=0?PR.segs[k].state:null; }
function jogState(){ return {modal:'MANUAL · JOG',inch:false,feed:JOG.feed,funit:'mm/min',S:JOG.rpm,css:false,maxRPM:0,rpm:JOG.spindle==='OFF'?0:JOG.rpm,spindle:JOG.spindle,coolant:JOG.coolant,tool:JOG.tool}; }
function curView(){ return JOG.on?{pos:JOG.pos,state:jogState()}:{pos:curPos(),state:curState()}; }
function stampPart(s,t0,t1){
  if(s.len===0) return; const f0=s.time>0?t0/s.time:0, f1=s.time>0?t1/s.time:1;
  const L=f=>[s.a[0]+(s.b[0]-s.a[0])*f,s.a[1]+(s.b[1]-s.a[1])*f,s.a[2]+(s.b[2]-s.a[2])*f];
  const r=carveSeg(MAT,L(f0),L(f1),s.state.tool,false); if(r.sum>0){ REM+=r.sum; MATDIRTY=true; }
}
function advance(dt){
  const segs=PR.segs;
  while(SIM.i<segs.length){ const s=segs[SIM.i], rem=s.time-SIM.t;
    if(dt>=rem){ stampPart(s,SIM.t,s.time); dt-=rem; SIM.i++; SIM.t=0; } else { stampPart(s,SIM.t,SIM.t+dt); SIM.t+=dt; break; } }
  if(SIM.i>=segs.length) stop();
}
function stepLine(){
  if(JOG.on) setRun('prog'); if(!PR||SIM.i>=PR.segs.length) return; stop();
  const segs=PR.segs, L=segs[SIM.i].line;
  while(SIM.i<segs.length&&segs[SIM.i].line===L){ stampPart(segs[SIM.i],SIM.t,segs[SIM.i].time); SIM.i++; SIM.t=0; }
  ui();
}
function resetMat(){ MAT=newMat(SET); MATDIRTY=true; }
function seekTo(T){ resetMat(); SIM.i=0; SIM.t=0; advance(T); REM=0; ui(); }
function play(){
  if(JOG.on) setRun('prog');
  if(!PR||!PR.segs.length) return; if(SIM.i>=PR.segs.length) seekTo(0);
  if(DOORS.open){ setDoors(false); toast('Las puertas se cierran antes de iniciar el ciclo (seguridad)','info'); }
  SIM.running=true; $('#btnPlay').textContent='❚❚ Pausa'; $('#tPlay').classList.add('on'); $('#tPause').classList.remove('on');
}
function stop(){ SIM.running=false; $('#btnPlay').textContent='▶ Simular'; $('#tPlay').classList.remove('on'); $('#tPause').classList.add('on'); }
function elapsed(){ if(!PR||!PR.segs.length) return 0; if(SIM.i>=PR.segs.length) return PR.total; return PR.segs[SIM.i].t0+SIM.t; }
function fmtT(s){ s=Math.round(s); const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60; return (h?h+':':'')+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0'); }
let toastT=null;
function toast(msg,kind){ const t=$('#toast'); t.textContent=msg; t.className='toast show'+(kind==='info'?' info':''); clearTimeout(toastT); toastT=setTimeout(()=>t.className='toast',2800); if(kind!=='info') ALARMT=performance.now(); }

/* ===================== MODO MANUAL (JOG) ===================== */
function travelOK(p){
  if(MODE==='vmc'){ const tx=MACH.xc-p[0], sz=p[1]-MACH.yc; return Math.abs(tx)<=480 && Math.abs(sz)<=300 && p[2]<=420; }
  return p[0]>=-6 && p[0]<=SET.R+320 && p[2]<=420 && p[2]>=-(SET.L+SET.jawLen)-5;
}
function jogMove(d){
  const len=Math.hypot(d[0],d[1],d[2]); if(len<1e-9) return; const n=Math.max(1,Math.ceil(len/0.35)); let rem=0;
  for(let k=0;k<n;k++){
    const np=JOG.pos.map((q,i)=>q+d[i]/n);
    if(!travelOK(np)){ toast('Límite de carrera del eje: no se puede mover más'); JOG.vel=[0,0,0]; JOG.queue=[]; break; }
    const h=holderHit(SET,np,JOG.tool); if(h==='jaw'||h==='chuck'){ toast(h==='jaw'?'¡Choque con las mordazas de la prensa! Movimiento bloqueado':'¡Choque con el chuck! Movimiento bloqueado'); JOG.vel=[0,0,0]; JOG.queue=[]; break; }
    if(JOG.tool){ const dry=carvePoint(MAT,np,JOG.tool,true);
      if(dry.mx>0.02 && JOG.spindle==='OFF'){ toast('¡Choque! La herramienta tocó el material con el husillo apagado (M03)'); JOG.vel=[0,0,0]; JOG.queue=[]; break; }
      if(dry.mx>0){ const r=carvePoint(MAT,np,JOG.tool,false); rem+=r.sum; MATDIRTY=true; } }
    JOG.pos=np;
  }
  JOG.cutting=rem>0; if(rem>0) emitChips(rem);
}
function jogTick(dt){
  if(JOG.queue.length){ const t=JOG.queue[0], d=t.map((v,i)=>v-JOG.pos[i]), L=Math.hypot(...d), step=6000/60*dt;
    if(L<=step){ jogMove(d); JOG.queue.shift(); } else jogMove(d.map(v=>v/L*step)); return; }
  const v=JOG.vel.slice(); const k=JOG.keys;
  if(MODE==='vmc'){ if(k.ArrowLeft) v[0]=-1; if(k.ArrowRight) v[0]=1; if(k.ArrowUp) v[1]=1; if(k.ArrowDown) v[1]=-1; if(k.PageUp) v[2]=1; if(k.PageDown) v[2]=-1; }
  else { if(k.ArrowLeft) v[2]=-1; if(k.ArrowRight) v[2]=1; if(k.ArrowUp) v[0]=1; if(k.ArrowDown) v[0]=-1; v[1]=0; }
  if(!v.some(x=>x)){ JOG.cutting=false; return; }
  const s=JOG.feed/60*dt; jogMove([v[0]*s*(MODE==='lathe'?0.5:1),v[1]*s,v[2]*s]);
}
function fillJogTools(){ $('#jTool').innerHTML='<option value="">— Sin herramienta —</option>'+TOOLS[MODE].map(t=>`<option value="${t.t}"${JOG.tool&&JOG.tool.t===t.t?' selected':''}>${toolDesc(t)}</option>`).join(''); }
function setRun(m){
  const jog=m==='jog'; if(jog===JOG.on) return;
  $$('#runSeg button').forEach(b=>b.classList.toggle('on',b.dataset.run===m)); document.body.classList.toggle('jogmode',jog);
  if(jog){ stop(); const v=curView(); JOG.on=true; JOG.pos=v.pos.slice(); JOG.tool=(v.state&&v.state.tool)||TOOLS[MODE][0]||null; JOG.spindle='OFF'; JOG.coolant=false; JOG.vel=[0,0,0]; JOG.queue=[];
    fillJogTools(); updJogBtns(); toast('Modo manual: mueve los ejes con el joystick, los botones o el teclado','info'); }
  else { JOG.on=false; rebuild(true); }
  ui(); resize();
}
function updJogBtns(){ $('#jSpin').classList.toggle('act',JOG.spindle!=='OFF'); $('#jSpin').textContent=JOG.spindle!=='OFF'?'■ Husillo M05':'↻ Husillo M03';
  $('#jCool').classList.toggle('cool-act',JOG.coolant); $('#jCool').textContent=JOG.coolant?'💧 Refrigerante M09':'💧 Refrigerante M08'; }

/* ===================== INTERFAZ ===================== */
const code=$('#code'), gutter=$('#gutter'), hl=$('#hl');
let lastLine=-1, seeking=false;
function setBadge(el,cls,text){ el.className='badge'+(el.id==='bCool'?' cool':'')+(cls?' '+cls:''); el.lastChild.textContent=text; }
function ui(){
  const v=curView(), p=v.pos, st=v.state, inch=st?st.inch:false, u=inch?25.4:1, dp=inch?4:3;
  if(MODE==='vmc'){ $('#d1').textContent=(p[0]/u).toFixed(dp); $('#d2').textContent=(p[1]/u).toFixed(dp); $('#d3').textContent=(p[2]/u).toFixed(dp); }
  else { $('#d1').textContent=(2*p[0]/u).toFixed(dp); $('#d2').textContent=(p[2]/u).toFixed(dp); }
  let rpm=0; if(st&&st.spindle!=='OFF'){ rpm=st.css?Math.min((inch?12*25.4:1000)*st.S/(Math.PI*Math.max(2*Math.abs(p[0]),1)),st.maxRPM||4000):st.S; }
  VIS.rpm=rpm;
  if(MODE==='lathe') $('#d3').textContent=Math.round(rpm);
  $('#dState').innerHTML=st?`<em>${st.modal}</em><br>F${st.feed||0} ${st.funit} &nbsp;S${st.S||0}${st.css?' m/min':''}`:'<em>Inicio</em> · presiona ▶ Simular o ⏭ Línea';
  setBadge($('#bTool'),st&&st.tool?'on':'',toolDesc(st?st.tool:null));
  setBadge($('#bSpin'),rpm>0?'on':'',rpm>0?`Husillo ${st.spindle==='CW'?'M03 ↻':'M04 ↺'} · ${Math.round(rpm)} RPM`:'Husillo apagado (M05)');
  let seg=null; if(!JOG.on){ const k=activeIdx(); seg=k>=0?PR.segs[k]:null; VIS.cut=!!(seg&&seg.cut&&!seg.rapid); } else VIS.cut=JOG.cutting;
  VIS.dry=!!(st&&!st.coolant);
  if(st&&st.coolant) setBadge($('#bCool'),'on','Refrigerante ON (M08)');
  else if(VIS.cut) setBadge($('#bCool'),'alarm','¡CORTANDO SIN REFRIGERANTE! Falta M08');
  else setBadge($('#bCool'),'','Refrigerante OFF (M09)');
  const line=seg?seg.line:-1;
  if(line!==lastLine){ lastLine=line; placeHL(true); }
  if(PR){ const e=elapsed(); $('#tNow').textContent=fmtT(e); if(!seeking) $('#seek').value=PR.total?Math.round(e/PR.total*1000):0; }
}
function placeHL(scroll){
  if(lastLine<1){ hl.style.display='none'; return; }
  hl.style.display='block'; const top=8+(lastLine-1)*20;
  if(scroll){ if(top<code.scrollTop+8) code.scrollTop=top-40; else if(top+20>code.scrollTop+code.clientHeight-8) code.scrollTop=top-code.clientHeight+60; gutter.scrollTop=code.scrollTop; }
  hl.style.top=(top-code.scrollTop)+'px';
}
function renderGutter(){ const n=code.value.split('\n').length, el=PR?PR.errLines:{}; let h=''; for(let i=1;i<=n;i++){ const c=el[i]; h+=`<div${c?` class="${c}"`:''}>${i}</div>`; } gutter.innerHTML=h+'<div style="height:40px"></div>'; gutter.scrollTop=code.scrollTop; }
const escHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderMsgs(){
  const ord={error:0,warn:1,info:2}, m=PR.msgs.slice().sort((a,b)=>ord[a.level]-ord[b.level]||a.line-b.line);
  const ne=m.filter(x=>x.level==='error').length, nw=m.filter(x=>x.level==='warn').length;
  $('#counts').innerHTML=`<span class="tag ${ne?'error':'ok'}">${ne} errores</span><span class="tag ${nw?'warn':'ok'}">${nw} advertencias</span>`;
  const label={error:'ERROR',warn:'AVISO',info:'INFO'}; let h='';
  const sum=`Tiempo estimado de ciclo: <b>${fmtT(PR.total)}</b> · Corte ${PR.cutLen.toFixed(0)} mm · Rápidos ${PR.rapLen.toFixed(0)} mm`;
  if(!ne&&!nw) h+=`<div class="msg"><span class="tag ok">OK</span><span>Sin errores. ${sum}</span></div>`;
  for(const x of m) h+=`<div class="msg" data-line="${x.line}"><span class="tag ${x.level}">${label[x.level]}</span><span class="ln">${x.line?'Línea '+x.line:'Programa'}</span><span>${escHtml(x.msg)}</span></div>`;
  if(ne||nw) h+=`<div class="msg"><span class="tag info">INFO</span><span class="ln">Programa</span><span>${sum}</span></div>`;
  $('#msgs').innerHTML=h; PR.nErr=ne;
}
function gotoLine(n){ if(!n) return; const L=code.value.split('\n'); let s=0; for(let i=0;i<n-1;i++) s+=L[i].length+1; code.focus(); code.setSelectionRange(s,s+L[n-1].length); code.scrollTop=Math.max(0,(n-1)*20-code.clientHeight/2); }
function rebuild(keepView){
  stop(); SET=readSettings();
  const key=MODE+JSON.stringify([SET.sx,SET.sy,SET.sz,SET.x0,SET.y0,SET.jawTop,SET.D,SET.L,SET.F]);
  const C=MODE==='vmc'?parseVMC(code.value,SET):parseLathe(code.value,SET);
  verify(C,SET);
  let t=0,cut=0,rap=0; for(const s of C.segs){ s.t0=t; t+=s.time; if(s.rapid) rap+=s.len; else cut+=s.len; }
  PR={segs:C.segs,msgs:C.msgs,errLines:C.errLines,total:t,cutLen:cut,rapLen:rap};
  resetMat(); SIM.i=0; SIM.t=0; lastLine=-1; PP.length=0;
  if(key!==MACHKEY){ buildMachine(); MACHKEY=key; }
  setPose(curPos(),null); buildPath(); updPart();
  $('#tTot').textContent=fmtT(PR.total); renderGutter(); renderMsgs(); ui();
  if(!keepView) setCam(CAM.name);
}
function renderTools(){
  const tb=$('#toolRows'); tb.innerHTML='';
  TOOLS[MODE].forEach((tl,i)=>{
    const tr=document.createElement('tr'), T=TT[MODE];
    tr.innerHTML=`<td><input type="number" min="1" max="99" value="${tl.t}" data-k="t"></td><td><select data-k="type">${Object.entries(T).map(([k,o])=>`<option value="${k}"${k===tl.type?' selected':''}>${o.n}</option>`).join('')}</select></td><td class="dv"><div><span>${T[tl.type].u}</span><input type="number" step="0.1" min="0.05" value="${tl.d}" data-k="d"></div></td><td><button class="x" title="Quitar">✕</button></td>`;
    tr.querySelectorAll('[data-k]').forEach(el=>el.addEventListener('change',()=>{ const k=el.dataset.k; tl[k]=k==='type'?el.value:num(el.value,tl[k]); if(k==='type') renderTools(); if(MACH) MACH.toolKey=null; rebuild(true); fillJogTools(); }));
    tr.querySelector('.x').onclick=()=>{ TOOLS[MODE].splice(i,1); renderTools(); rebuild(true); fillJogTools(); };
    tb.appendChild(tr);
  });
}
function renderExamples(){ $('#exSel').innerHTML='<option value="">Ejemplos…</option>'+EXL[MODE].map(([k,n])=>`<option value="${k}">${n}</option>`).join(''); }
function setMode(m){
  if(m===MODE) return; if(JOG.on) setRun('prog'); PROGS[MODE]=code.value; MODE=m; document.body.classList.toggle('lathe',m==='lathe');
  $$('#machSeg button').forEach(b=>b.classList.toggle('on',b.dataset.mode===m));
  $('#l1').textContent=m==='vmc'?'X':'X Ø'; $('#l2').textContent=m==='vmc'?'Y':'Z'; $('#l3').textContent=m==='vmc'?'Z':'RPM';
  $('#padN').textContent=m==='vmc'?'Y+':'X+'; $('#padS').textContent=m==='vmc'?'Y−':'X−'; $('#padW').textContent=m==='vmc'?'X−':'Z−'; $('#padE').textContent=m==='vmc'?'X+':'Z+';
  $$('.axbtns [data-ax="0"]').forEach(b=>b.textContent='X'+(b.dataset.dir>0?'+':'−'));
  code.value=PROGS[m]; code.scrollTop=0; renderTools(); renderExamples(); CAM.name='maquina'; rebuild(false);
}

/* ===================== EVENTOS ===================== */
let deb=null;
code.addEventListener('input',()=>{ renderGutter(); clearTimeout(deb); deb=setTimeout(()=>{ if(JOG.on) setRun('prog'); else rebuild(true); },450); });
code.addEventListener('scroll',()=>{ gutter.scrollTop=code.scrollTop; placeHL(false); });
code.addEventListener('keydown',e=>{ if(e.key==='Tab'){ e.preventDefault(); const s=code.selectionStart; code.setRangeText('    ',s,code.selectionEnd,'end'); code.dispatchEvent(new Event('input')); } });
$('#msgs').addEventListener('click',e=>{ const m=e.target.closest('.msg'); if(m&&+m.dataset.line) gotoLine(+m.dataset.line); });
$('#exSel').addEventListener('change',e=>{ if(!e.target.value) return; code.value=EX[MODE][e.target.value]; e.target.value=''; code.scrollTop=0; if(JOG.on) setRun('prog'); rebuild(true); });
['#stX','#stY','#stZ','#stOrigin','#stVise','#stD','#stL','#stF','#rapidRate'].forEach(id=>$(id).addEventListener('change',()=>{ if(JOG.on) setRun('prog'); rebuild(false); }));
$$('#machSeg button').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
$$('#runSeg button').forEach(b=>b.onclick=()=>setRun(b.dataset.run));
$('#addTool').onclick=()=>{ const L=TOOLS[MODE]; const t=L.reduce((m,x)=>Math.max(m,x.t),0)+1; L.push(MODE==='vmc'?{t,type:'endmill',d:10}:{t,type:'turn',d:0.8}); renderTools(); rebuild(true); fillJogTools(); };
$('#btnPlay').onclick=()=>SIM.running?stop():play();
$('#tPlay').onclick=()=>{ if(!SIM.running) play(); };
$('#tPause').onclick=()=>stop();
$('#btnStep').onclick=stepLine;
$('#btnReset').onclick=()=>{ stop(); PP.length=0; seekTo(0); };
$('#btnEnd').onclick=()=>{ stop(); if(PR) seekTo(PR.total+1); };
$$('[data-cam]').forEach(b=>b.onclick=()=>setCam(b.dataset.cam));
$('#btnDoors').onclick=()=>setDoors(!DOORS.open);
$('#optEnc').addEventListener('change',e=>{ if(MACH) MACH.enc.E.visible=e.target.checked; });
['#optAll','#optRapid'].forEach(id=>$(id).addEventListener('change',updPath));
$('#seek').addEventListener('input',e=>{ seeking=true; stop(); if(PR) seekTo(PR.total*e.target.value/1000); seeking=false; });
$('#btnOpen').onclick=()=>$('#fileIn').click();
$('#fileIn').addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ code.value=r.result; rebuild(true); }; r.readAsText(f); e.target.value=''; });
$('#btnSave').onclick=()=>{ const m=code.value.match(/O(\d{1,5})/i), a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([code.value],{type:'text/plain'})); a.download=(m?'O'+m[1]:'programa')+'.nc'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000); };
// JOG controls
$$('.axbtns button').forEach(b=>{
  const ax=+b.dataset.ax, dir=+b.dataset.dir;
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); const step=+$('#jStep').value;
    if(step>0){ const d=[0,0,0]; d[ax]=dir*step*(MODE==='lathe'&&ax===0?0.5:1); jogMove(d); ui(); } else JOG.vel[ax]=dir; });
  const up=()=>{ JOG.vel[ax]=0; }; b.addEventListener('pointerup',up); b.addEventListener('pointercancel',up);
});
$('#jFeed').addEventListener('change',e=>JOG.feed=+e.target.value);
$('#jRpm').addEventListener('change',e=>{ JOG.rpm=Math.max(50,num(e.target.value,1200)); ui(); });
$('#jTool').addEventListener('change',e=>{ const t=+e.target.value; JOG.tool=TOOLS[MODE].find(x=>x.t===t)||null; ui(); });
$('#jSpin').onclick=()=>{ JOG.spindle=JOG.spindle==='OFF'?'CW':'OFF'; updJogBtns(); ui(); };
$('#jCool').onclick=()=>{ JOG.coolant=!JOG.coolant; updJogBtns(); ui(); };
$('#jHome').onclick=()=>{ const H=SET.home; JOG.vel=[0,0,0];
  JOG.queue=MODE==='vmc'?[[JOG.pos[0],JOG.pos[1],Math.max(JOG.pos[2],H[2])],H.slice()]:[[Math.max(JOG.pos[0],H[0]),0,JOG.pos[2]],H.slice()]; };
const pad=$('#pad'), knob=$('#knob'); let padId=null;
const padSet=e=>{ const r=pad.getBoundingClientRect(), R=r.width/2; let dx=(e.clientX-r.left-R)/(R-20), dy=(e.clientY-r.top-R)/(R-20); const m=Math.hypot(dx,dy); if(m>1){ dx/=m; dy/=m; }
  knob.style.transform=`translate(${dx*(R-24)}px,${dy*(R-24)}px)`; const mag=Math.hypot(dx,dy), f=mag<0.12?0:mag;
  const ux=mag?dx/mag*f:0, uy=mag?-dy/mag*f:0; if(MODE==='vmc'){ JOG.vel[0]=ux; JOG.vel[1]=uy; } else { JOG.vel[2]=ux; JOG.vel[0]=uy; } };
pad.addEventListener('pointerdown',e=>{ padId=e.pointerId; pad.setPointerCapture(padId); padSet(e); });
pad.addEventListener('pointermove',e=>{ if(e.pointerId===padId) padSet(e); });
const padUp=()=>{ padId=null; knob.style.transform=''; if(MODE==='vmc'){ JOG.vel[0]=0; JOG.vel[1]=0; } else { JOG.vel[2]=0; JOG.vel[0]=0; } };
pad.addEventListener('pointerup',padUp); pad.addEventListener('pointercancel',padUp);
const zj=$('#zJog'); zj.addEventListener('input',()=>{ JOG.vel[2]=+zj.value; });
const zjUp=()=>{ zj.value=0; JOG.vel[2]=0; }; zj.addEventListener('pointerup',zjUp); zj.addEventListener('change',zjUp); zj.addEventListener('pointercancel',zjUp);
window.addEventListener('keydown',e=>{ if(!JOG.on||e.target===code||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageUp','PageDown'].includes(e.key)){ e.preventDefault(); JOG.keys[e.key]=true; } });
window.addEventListener('keyup',e=>{ JOG.keys[e.key]=false; });
window.addEventListener('blur',()=>{ JOG.keys={}; JOG.vel=[0,0,0]; });
function resize(){ const r=viewEl.getBoundingClientRect(); if(r.width<10) return; renderer.setSize(r.width,r.height,false); camera.aspect=r.width/r.height; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(viewEl);

/* ===================== PANTALLA DEL CONTROL ===================== */
let scrT=0;
function drawScreen(){
  const T=MACH.enc.scr, c=T.cctx, W=T.cw, H=T.ch, v=curView(), p=v.pos, st=v.state;
  c.fillStyle='#04101f'; c.fillRect(0,0,W,H); c.fillStyle='#1d4ed8'; c.fillRect(0,0,W,34);
  c.font='bold 20px monospace'; c.fillStyle='#fff'; c.fillText(JOG.on?'MANUAL / JOG':(SIM.running?'CICLO EN MARCHA':'MEM · LISTO'),12,24);
  c.fillStyle='#7dffb2'; c.font='bold 34px monospace';
  const rows=MODE==='vmc'?[['X',p[0]],['Y',p[1]],['Z',p[2]]]:[['X',2*p[0]],['Z',p[2]]];
  rows.forEach(([a,val],i)=>{ c.fillStyle='#94a3b8'; c.fillText(a,16,80+i*46); c.fillStyle='#7dffb2'; c.fillText((val>=0?' ':'')+val.toFixed(3),70,80+i*46); });
  c.font='bold 18px monospace'; c.fillStyle='#93c5fd';
  c.fillText(`T${st&&st.tool?st.tool.t:0}  S${Math.round(VIS.rpm||0)}  F${st?st.feed:0}`,16,H-48);
  c.fillStyle=st&&st.coolant?'#38bdf8':'#64748b'; c.fillText(st&&st.coolant?'M08 REFRIG.':'M09',16,H-20);
  c.fillStyle=st&&st.spindle!=='OFF'?'#34d399':'#64748b'; c.fillText(st&&st.spindle!=='OFF'?'HUSILLO ON':'HUSILLO OFF',190,H-20);
  T.needsUpdate=true;
}

/* ===================== BUCLE ===================== */
const tmpV=new V3();
function loop(now){
  if(window.__simHidden||document.hidden){ VIS.last=0; requestAnimationFrame(loop); return; }
  const dt=VIS.last?Math.min(0.05,(now-VIS.last)/1000):0; VIS.last=now;
  if(MACH){
    if(SIM.running){ REM=0; advance(dt*(+$('#speed').value)); ui(); emitChips(REM); }
    if(JOG.on){ jogTick(dt); if(JOG.vel.some(x=>x)||JOG.queue.length||Object.values(JOG.keys).some(x=>x)) ui(); }
    const v=curView(), st=v.state;
    setPose(v.pos,st?st.tool:null);
    const spinning=st&&st.spindle!=='OFF'&&(SIM.running||JOG.on), dir=st&&st.spindle==='CCW'?-1:1;
    if(spinning){ const w=Math.min((VIS.rpm||600)/60*2*Math.PI,7*Math.PI); VIS.spinA+=w*dt*dir; }
    if(MODE==='vmc') MACH.spin.rotation.y=-VIS.spinA; else MACH.spinG.rotation.x=VIS.spinA;
    if(MODE==='lathe'){ const target=-MACH.idx*Math.PI/4; MACH.discG.rotation.x+=(target-MACH.discG.rotation.x)*Math.min(1,dt*6);
      MACH.toolG.traverse(o=>{ if(o.userData.spinAxis==='x'&&spinning) o.rotation.x+=0; }); }
    if(st&&st.coolant&&(SIM.running||JOG.on)) emitCoolant();
    updCoolStream(st&&st.coolant&&(st.spindle!=='OFF'||SIM.running||JOG.on),now);
    updParts(dt);
    DOORS.cur+=((DOORS.open?1:0)-DOORS.cur)*Math.min(1,dt*3.2);
    for(const d of MACH.enc.doors) d.g.position.x=d.closed+(d.open-d.closed)*DOORS.cur;
    for(const w of MACH.enc.walls){ const out=tmpV.copy(camera.position).sub(w.c).dot(w.n)>0; const tgt=out?0.12:1; w.op+=(tgt-w.op)*Math.min(1,dt*6);
      w.mat.opacity=w.op; w.mat.depthWrite=w.op>0.95; w.m.visible=w.op>0.02; }
    const alarm=(now-ALARMT<3000)||(!JOG.on&&PR&&PR.nErr>0), run=SIM.running||(JOG.on&&JOG.spindle!=='OFF');
    const L=MACH.enc.lamps; L[0].emissiveIntensity=run?2.2:0.08; L[1].emissiveIntensity=(!run&&!alarm)?2.0:0.08; L[2].emissiveIntensity=alarm?(Math.sin(now/160)>0?2.6:0.4):0.08;
    if(MATDIRTY && (!SIM.running&&!JOG.on || now-LASTPART>(MODE==='vmc'?110:70))) updPart();
    updPath();
    if(now-scrT>200){ scrT=now; drawScreen(); }
    if(MODE==='vmc'&&(CAM.name==='pieza'||CAM.name==='superior')){ const pc=partCenter(); if(CAM.lastPC){ const d=pc.clone().sub(CAM.lastPC); camera.position.add(d); controls.target.add(d); CAM.fp.add(d); CAM.tp.add(d); CAM.fl.add(d); CAM.tl.add(d); } CAM.lastPC=pc; } else CAM.lastPC=null;
    if(CAM.t<1){ CAM.t=Math.min(1,CAM.t+dt/0.9); const e=CAM.t<.5?2*CAM.t*CAM.t:1-Math.pow(-2*CAM.t+2,2)/2; camera.position.lerpVectors(CAM.fp,CAM.tp,e); controls.target.lerpVectors(CAM.fl,CAM.tl,e); }
  }
  controls.update(); renderer.render(scene,camera);
  requestAnimationFrame(loop);
}
function simLoad(o){
  if(MODE!=='vmc') setMode('vmc');
  if(JOG.on) setRun('prog');
  if(o.tools&&o.tools.length){ TOOLS.vmc.length=0; o.tools.forEach(t=>{ if(Object.hasOwn(TT.vmc,t.type)) TOOLS.vmc.push({t:+t.t||1,type:t.type,d:+t.d||1}); }); }
  if(o.stock){ $('#stX').value=o.stock.x; $('#stY').value=o.stock.y; $('#stZ').value=o.stock.z; $('#stOrigin').value=o.stock.origin==='c'?'c':'ll'; if(o.stock.vise) $('#stVise').value=o.stock.vise; }
  code.value=o.code||''; code.scrollTop=0; PROGS.vmc=code.value;
  if(MACH) MACH.toolKey=null;
  renderTools(); fillJogTools(); renderGutter(); CAM.name='maquina'; rebuild(false);
}
window.__sim={load:simLoad,setMode,rebuild,seekTo,setRun,setCam,setDoors,get PR(){return PR;},SIM,JOG,jogMove,ui,get MACH(){return MACH;}};

code.value=PROGS.vmc; renderTools(); renderExamples(); resize(); rebuild(false); setCam('maquina',true);
$('#loading').style.display='none';
requestAnimationFrame(loop);

