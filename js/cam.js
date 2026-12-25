/* ============ GEOMETRÍA 2D: entidades, cadenas y offsets ============ */
const EPS=1e-7, TAU=Math.PI*2;
const V={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1]], mul:(a,k)=>[a[0]*k,a[1]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1], cross:(a,b)=>a[0]*b[1]-a[1]*b[0], len:a=>Math.hypot(a[0],a[1]),
  dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), norm:a=>{const l=Math.hypot(a[0],a[1])||1;return [a[0]/l,a[1]/l];},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
};
const L=(p,q)=>({t:'L',p:[...p],q:[...q]});
const A=(c,r,p,q,ccw)=>({t:'A',c:[...c],r,p:[...p],q:[...q],ccw});
function ang(c,p){ return Math.atan2(p[1]-c[1],p[0]-c[0]); }
function sweep(e){ const a0=ang(e.c,e.p), a1=ang(e.c,e.q); let s=e.ccw?a1-a0:a0-a1; while(s<=1e-9) s+=TAU; while(s>TAU+1e-9) s-=TAU; return s; }
function entLen(e){ return e.t==='L'?V.dist(e.p,e.q):e.r*sweep(e); }
function tanAt(e,pt){ if(e.t==='L') return V.norm(V.sub(e.q,e.p)); const r=V.sub(pt,e.c); return e.ccw?V.norm([-r[1],r[0]]):V.norm([r[1],-r[0]]); }
function revEnt(e){ return e.t==='L'?L(e.q,e.p):A(e.c,e.r,e.q,e.p,!e.ccw); }
function revChain(ch){ return {ents:ch.ents.slice().reverse().map(revEnt),closed:ch.closed}; }
function arcPts(e,tol){
  const s=sweep(e), n=Math.max(2,Math.ceil(s/(2*Math.acos(Math.max(-1,1-tol/Math.max(e.r,tol)))))), a0=ang(e.c,e.p), out=[];
  for(let i=0;i<=n;i++){ const a=a0+(e.ccw?1:-1)*s*i/n; out.push([e.c[0]+e.r*Math.cos(a),e.c[1]+e.r*Math.sin(a)]); }
  return out;
}
function chainPts(ch,tol=0.05){
  const out=[];
  for(const e of ch.ents){ const pts=e.t==='L'?[e.p,e.q]:arcPts(e,tol); if(out.length) pts.shift(); out.push(...pts.map(p=>[...p])); }
  return out;
}
function polyArea(pts){ let a=0; for(let i=0,n=pts.length;i<n;i++){ const p=pts[i],q=pts[(i+1)%n]; a+=p[0]*q[1]-q[0]*p[1]; } return a/2; }
function chainArea(ch){ return polyArea(chainPts(ch,0.02)); }
function orientCCW(ch){ return chainArea(ch)<0?revChain(ch):ch; }
function chainBox(ch){ const p=chainPts(ch,0.1); let b=[1e9,1e9,-1e9,-1e9]; for(const q of p){ b[0]=Math.min(b[0],q[0]); b[1]=Math.min(b[1],q[1]); b[2]=Math.max(b[2],q[0]); b[3]=Math.max(b[3],q[1]); } return b; }
function splitEnt(e){
  if(e.t==='L'){ const m=V.lerp(e.p,e.q,.5); return [L(e.p,m),L(m,e.q)]; }
  const a=ang(e.c,e.p)+(e.ccw?1:-1)*sweep(e)/2, m=[e.c[0]+e.r*Math.cos(a),e.c[1]+e.r*Math.sin(a)];
  return [A(e.c,e.r,e.p,m,e.ccw),A(e.c,e.r,m,e.q,e.ccw)];
}
/* rota una cadena cerrada para empezar a la mitad de la entidad k */
function startAtMid(ch,k){
  const [a,b]=splitEnt(ch.ents[k]);
  return {ents:[b,...ch.ents.slice(k+1),...ch.ents.slice(0,k),a],closed:true};
}
function longestLine(ch){ let k=-1,best=-1; ch.ents.forEach((e,i)=>{ if(e.t==='L'){ const l=entLen(e); if(l>best+1e-6){best=l;k=i;} } }); return k; }

/* ---------- intersecciones (líneas infinitas / círculos completos) ---------- */
function interLL(a,b){
  const d1=V.sub(a.q,a.p), d2=V.sub(b.q,b.p), den=V.cross(d1,d2);
  if(Math.abs(den)<1e-12) return [];
  const t=V.cross(V.sub(b.p,a.p),d2)/den; return [V.add(a.p,V.mul(d1,t))];
}
function interLC(l,c,r){
  const d=V.norm(V.sub(l.q,l.p)), f=V.sub(l.p,c), b=V.dot(f,d), cc=V.dot(f,f)-r*r, disc=b*b-cc;
  if(disc<-1e-9) return []; const s=Math.sqrt(Math.max(0,disc));
  return [V.add(l.p,V.mul(d,-b-s)),V.add(l.p,V.mul(d,-b+s))];
}
function interCC(c1,r1,c2,r2){
  const d=V.dist(c1,c2); if(d<1e-12||d>r1+r2+1e-9||d<Math.abs(r1-r2)-1e-9) return [];
  const a=(r1*r1-r2*r2+d*d)/(2*d), h=Math.sqrt(Math.max(0,r1*r1-a*a)), u=V.norm(V.sub(c2,c1)), m=V.add(c1,V.mul(u,a));
  return [[m[0]-u[1]*h,m[1]+u[0]*h],[m[0]+u[1]*h,m[1]-u[0]*h]];
}
function interEnts(a,b){
  if(a.t==='L'&&b.t==='L') return interLL(a,b);
  if(a.t==='L') return interLC(a,b.c,b.r);
  if(b.t==='L') return interLC(b,a.c,a.r);
  return interCC(a.c,a.r,b.c,b.r);
}

/* ---------- offset de una cadena cerrada orientada CCW ----------
   d>0 hacia afuera, d<0 hacia adentro. Devuelve {ents,closed,bad} */
function offsetChain(ch,d){
  if(Math.abs(d)<1e-9) return {ents:ch.ents.map(e=>({...e,p:[...e.p],q:[...e.q],c:e.c?[...e.c]:undefined})),closed:ch.closed,bad:false};
  let bad=false;
  const src=ch.ents, off=[];
  for(const e of src){
    if(e.t==='L'){ const t=V.norm(V.sub(e.q,e.p)), n=[t[1],-t[0]]; off.push({...L(V.add(e.p,V.mul(n,d)),V.add(e.q,V.mul(n,d))),src:e}); }
    else{
      const r=e.ccw?e.r+d:e.r-d;
      if(r<=1e-6){ off.push(null); continue; }
      const k=r/e.r; off.push({...A(e.c,r,V.add(e.c,V.mul(V.sub(e.p,e.c),k)),V.add(e.c,V.mul(V.sub(e.q,e.c),k)),e.ccw),src:e});
    }
  }
  // quitar arcos que desaparecieron
  const idx=[]; off.forEach((o,i)=>{ if(o) idx.push(i); });
  if(idx.length<1) return {ents:[],closed:true,bad:true};
  const out=[];
  const n=idx.length;
  const ents=idx.map(i=>off[i]);
  // vértice original al inicio de cada entidad
  const vtx=idx.map(i=>src[i].p);
  const joins=[]; // por cada entidad i: unión con la anterior
  for(let j=0;j<n;j++){
    const prev=ents[(j-1+n)%n], cur=ents[j], v=vtx[j];
    if(V.dist(prev.q,cur.p)<1e-6){ joins.push(null); continue; }
    const t1=tanAt(prev,prev.q), t2=tanAt(cur,cur.p), cr=V.cross(t1,t2);
    // vértice de origen correcto: si se eliminaron arcos entre medio, usar el punto medio
    const gap=cr*d>1e-12;
    if(gap && Math.abs(V.dist(prev.q,v)-Math.abs(d))<1e-4 && Math.abs(V.dist(cur.p,v)-Math.abs(d))<1e-4){
      joins.push({type:'arc',arc:A(v,Math.abs(d),prev.q,cur.p,d>0)});
    }else{
      const X=interEnts(prev,cur);
      if(!X.length){ joins.push({type:'line'}); continue; }
      let best=X[0]; const ref=V.lerp(prev.q,cur.p,.5);
      for(const x of X) if(V.dist(x,ref)<V.dist(best,ref)) best=x;
      prev.q=[...best]; cur.p=[...best]; joins.push(null);
    }
  }
  for(let j=0;j<n;j++){
    const jn=joins[j]; const prev=ents[(j-1+n)%n], cur=ents[j];
    if(jn&&jn.type==='arc') out.push(jn.arc);
    else if(jn&&jn.type==='line') out.push(L(prev.q,cur.p));
    out.push(cur);
  }
  // validar: líneas invertidas o arcos invertidos
  for(const e of out){
    if(e.t==='L'&&e.src){ const o=V.sub(e.src.q,e.src.p), nn=V.sub(e.q,e.p); if(V.dot(o,nn)<-1e-6) bad=true; }
    if(e.t==='A'&&e.src){ const s0=sweep(e.src), s1=sweep(e); if(s1>s0+1e-3&&s1>Math.PI*1.9&&s0<Math.PI*1.9) bad=true; }
  }
  const clean=out.filter(e=>entLen(e)>1e-6).map(e=>{ const c={...e}; delete c.src; return c; });
  const res={ents:clean,closed:true,bad};
  if(!clean.length) res.bad=true;
  else if(chainArea(res)<=1e-6) res.bad=true;
  return res;
}

/* ---------- construir cadenas a partir de formas ---------- */
function rectChain(x,y,w,h,r){
  r=Math.max(0,Math.min(r||0,w/2-1e-4,h/2-1e-4));
  if(r<1e-6) return {ents:[L([x,y],[x+w,y]),L([x+w,y],[x+w,y+h]),L([x+w,y+h],[x,y+h]),L([x,y+h],[x,y])],closed:true};
  const e=[];
  e.push(L([x+r,y],[x+w-r,y])); e.push(A([x+w-r,y+r],r,[x+w-r,y],[x+w,y+r],true));
  e.push(L([x+w,y+r],[x+w,y+h-r])); e.push(A([x+w-r,y+h-r],r,[x+w,y+h-r],[x+w-r,y+h],true));
  e.push(L([x+w-r,y+h],[x+r,y+h])); e.push(A([x+r,y+h-r],r,[x+r,y+h],[x,y+h-r],true));
  e.push(L([x,y+h-r],[x,y+r])); e.push(A([x+r,y+r],r,[x,y+r],[x+r,y],true));
  return {ents:e.filter(z=>entLen(z)>1e-6),closed:true};
}
function circleChain(cx,cy,r){ return {ents:[A([cx,cy],r,[cx+r,cy],[cx-r,cy],true),A([cx,cy],r,[cx-r,cy],[cx+r,cy],true)],closed:true}; }
function slotChain(x1,y1,x2,y2,w){
  const r=w/2, d=V.norm([x2-x1,y2-y1]), n=[-d[1],d[0]];
  if(V.dist([x1,y1],[x2,y2])<1e-6) return circleChain(x1,y1,r);
  const p1=[x1-n[0]*r,y1-n[1]*r], p2=[x2-n[0]*r,y2-n[1]*r], p3=[x2+n[0]*r,y2+n[1]*r], p4=[x1+n[0]*r,y1+n[1]*r];
  return {ents:[L(p1,p2),A([x2,y2],r,p2,p3,true),L(p3,p4),A([x1,y1],r,p4,p1,true)],closed:true};
}
function polyChain(pts,closed){
  const P=pts.map(p=>[+p[0],+p[1],+(p[2]||0)]);
  const n=P.length; if(n<2) return null;
  if(!closed){ const e=[]; for(let i=0;i<n-1;i++) if(V.dist(P[i],P[i+1])>1e-6) e.push(L(P[i],P[i+1])); return {ents:e,closed:false}; }
  const tin=[],tout=[],arcs=[];
  for(let i=0;i<n;i++){
    const Pp=P[(i-1+n)%n], Vv=P[i], Nn=P[(i+1)%n], r=Vv[2];
    const u1=V.norm(V.sub(Pp,Vv)), u2=V.norm(V.sub(Nn,Vv)), c=Math.max(-1,Math.min(1,V.dot(u1,u2))), th=Math.acos(c);
    if(r<=1e-6||th<1e-3||th>Math.PI-1e-3){ tin.push([Vv[0],Vv[1]]); tout.push([Vv[0],Vv[1]]); arcs.push(null); continue; }
    let t=r/Math.tan(th/2); const lim=Math.min(V.dist(Pp,Vv),V.dist(Nn,Vv))*0.5; let rr=r; if(t>lim){ t=lim; rr=t*Math.tan(th/2); }
    const T1=V.add(Vv,V.mul(u1,t)), T2=V.add(Vv,V.mul(u2,t)), bis=V.norm(V.add(u1,u2)), C=V.add(Vv,V.mul(bis,rr/Math.sin(th/2)));
    const turn=V.cross(V.sub(Vv,Pp),V.sub(Nn,Vv));
    tin.push(T1); tout.push(T2); arcs.push(A(C,rr,T1,T2,turn>0));
  }
  const e=[];
  for(let i=0;i<n;i++){
    if(arcs[i]) e.push(arcs[i]);
    const j=(i+1)%n; if(V.dist(tout[i],tin[j])>1e-6) e.push(L(tout[i],tin[j]));
  }
  return {ents:e,closed:true};
}
function bulgeEnt(p,q,b){
  if(Math.abs(b)<1e-9) return L(p,q);
  const th=4*Math.atan(Math.abs(b)), c=V.dist(p,q), r=c/(2*Math.sin(th/2)), m=V.lerp(p,q,.5), u=V.norm(V.sub(q,p)), nl=[-u[1],u[0]];
  const h=Math.sqrt(Math.max(0,r*r-c*c/4)), sgn=(b>0?1:-1)*(th<Math.PI?1:-1);
  return A(V.add(m,V.mul(nl,h*sgn)),r,p,q,b>0);
}
function moveChain(ch,dx,dy){ return {closed:ch.closed,ents:ch.ents.map(e=>{ const z={...e,p:[e.p[0]+dx,e.p[1]+dy],q:[e.q[0]+dx,e.q[1]+dy]}; if(e.c) z.c=[e.c[0]+dx,e.c[1]+dy]; return z; })}; }

/* ---------- lector DXF (LINE, ARC, CIRCLE, LWPOLYLINE, POLYLINE) ---------- */
function parseDXF(txt){
  const lines=txt.split(/\r?\n/); const pairs=[];
  for(let i=0;i+1<lines.length;i+=2) pairs.push([parseInt(lines[i].trim(),10),lines[i+1].trim()]);
  let i=0; while(i<pairs.length&&!(pairs[i][0]===2&&pairs[i][1]==='ENTITIES')) i++;
  const ents=[], circles=[];
  const read=()=>{ const o={type:pairs[i][1],g:[]}; i++; while(i<pairs.length&&pairs[i][0]!==0){ o.g.push(pairs[i]); i++; } return o; };
  const val=(o,c,def=0)=>{ const f=o.g.find(p=>p[0]===c); return f?parseFloat(f[1]):def; };
  while(i<pairs.length){
    if(pairs[i][0]!==0){ i++; continue; }
    const t=pairs[i][1]; if(t==='ENDSEC') break;
    if(t==='LINE'){ const o=read(); ents.push(L([val(o,10),val(o,20)],[val(o,11),val(o,21)])); }
    else if(t==='CIRCLE'){ const o=read(); circles.push([val(o,10),val(o,20),val(o,40)]); }
    else if(t==='ARC'){ const o=read(); const c=[val(o,10),val(o,20)], r=val(o,40), a0=val(o,50)*Math.PI/180, a1=val(o,51)*Math.PI/180;
      ents.push(A(c,r,[c[0]+r*Math.cos(a0),c[1]+r*Math.sin(a0)],[c[0]+r*Math.cos(a1),c[1]+r*Math.sin(a1)],true)); }
    else if(t==='LWPOLYLINE'){ const o=read(); const flag=val(o,70); const vs=[]; let cur=null;
      for(const [c,v] of o.g){ if(c===10){ cur=[parseFloat(v),0,0]; vs.push(cur);} else if(c===20&&cur) cur[1]=parseFloat(v); else if(c===42&&cur) cur[2]=parseFloat(v); }
      const n=vs.length; for(let k=0;k<(flag&1?n:n-1);k++){ const a=vs[k],b=vs[(k+1)%n]; ents.push(bulgeEnt([a[0],a[1]],[b[0],b[1]],a[2])); } }
    else if(t==='POLYLINE'){ const o=read(); const flag=val(o,70); const vs=[];
      while(i<pairs.length&&pairs[i][1]==='VERTEX'){ const vv=read(); vs.push([val(vv,10),val(vv,20),val(vv,42)]); }
      if(i<pairs.length&&pairs[i][1]==='SEQEND') read();
      const n=vs.length; for(let k=0;k<(flag&1?n:n-1);k++){ const a=vs[k],b=vs[(k+1)%n]; ents.push(bulgeEnt([a[0],a[1]],[b[0],b[1]],a[2])); } }
    else read();
  }
  // encadenar
  const used=new Array(ents.length).fill(false), chains=[], tol=0.01;
  for(let s=0;s<ents.length;s++){
    if(used[s]) continue; used[s]=true; let ch=[ents[s]];
    let grow=true;
    while(grow){ grow=false; const end=ch[ch.length-1].q, st=ch[0].p;
      if(V.dist(end,st)<tol&&ch.length>1) break;
      for(let k=0;k<ents.length;k++){ if(used[k]) continue; const e=ents[k];
        if(V.dist(e.p,end)<tol){ ch.push(e); used[k]=true; grow=true; break; }
        if(V.dist(e.q,end)<tol){ ch.push(revEnt(e)); used[k]=true; grow=true; break; }
        if(V.dist(e.q,st)<tol){ ch.unshift(e); used[k]=true; grow=true; break; }
        if(V.dist(e.p,st)<tol){ ch.unshift(revEnt(e)); used[k]=true; grow=true; break; } } }
    const closed=ch.length>1&&V.dist(ch[ch.length-1].q,ch[0].p)<tol;
    if(closed){ ch[ch.length-1].q=[...ch[0].p]; }
    // un arco que cierra solo (círculo de un ARC de 360)
    chains.push({ents:ch,closed});
  }
  return {chains,circles};
}

/* ============ MOTOR CAM: herramientas, operaciones, trayectorias y post FANUC ============ */
const TOOLTYPES={
  endmill:{n:'Cortador plano',u:'Ø',z:3},
  facemill:{n:'Planeador',u:'Ø',z:5},
  drill:{n:'Broca',u:'Ø',z:2},
  centerdrill:{n:'Broca de centros',u:'Ø',z:2},
  tap:{n:'Machuelo métrico',u:'M',z:1},
  chamfer:{n:'Avellanador 90°',u:'Ø',z:2},
  ballmill:{n:'Cortador punta bola',u:'Ø',z:2}
};
const TAP_P={3:.5,4:.7,5:.8,6:1,8:1.25,10:1.5,12:1.75,14:2,16:2,20:2.5,24:3};
const MATS={
  al:{n:'Aluminio 6061',vc:{endmill:250,facemill:450,drill:70,centerdrill:45,tap:12,chamfer:150,ballmill:220},fz:{endmill:.05,facemill:.1,drill:.15,centerdrill:.05,tap:0,chamfer:.04,ballmill:.04}},
  st:{n:'Acero 1018',vc:{endmill:110,facemill:180,drill:25,centerdrill:20,tap:6,chamfer:60,ballmill:90},fz:{endmill:.035,facemill:.08,drill:.1,centerdrill:.04,tap:0,chamfer:.03,ballmill:.03}},
  nyl:{n:'Nylamid',vc:{endmill:300,facemill:500,drill:80,centerdrill:50,tap:15,chamfer:180,ballmill:260},fz:{endmill:.08,facemill:.12,drill:.18,centerdrill:.06,tap:0,chamfer:.06,ballmill:.06}}
};
const MAXRPM=8000;
function suggest(tool,mat){
  const M=MATS[mat]||MATS.al, D=tool.type==='tap'?tool.d:tool.d;
  let rpm=Math.round(Math.min(MAXRPM,M.vc[tool.type]*1000/(Math.PI*Math.max(D,.5)))/10)*10;
  let f;
  if(tool.type==='tap'){ f=rpm*(TAP_P[tool.d]||tool.d*0.15); }
  else if(tool.type==='drill'||tool.type==='centerdrill'){ const fr=M.fz[tool.type]*(tool.type==='drill'?Math.min(1.5,Math.max(.4,D/10)):1); f=rpm*fr; }
  else { const z=TOOLTYPES[tool.type].z, fz=M.fz[tool.type]*Math.min(1.6,Math.max(.4,D/10)); f=rpm*z*fz; }
  f=Math.max(20,Math.round(f/5)*5);
  return {rpm,f,fp:Math.max(20,Math.round(f*(tool.type==='endmill'||tool.type==='ballmill'?0.35:1)/5)*5)};
}
function toolLabel(t){ const T=TOOLTYPES[t.type]; return `T${t.t} · ${T?T.n:''} ${T&&T.u==='M'?'M'+t.d:'Ø'+t.d}`; }
function toolComment(t){ const T=TOOLTYPES[t.type]; const n=T?T.n.toUpperCase():'HERRAMIENTA'; const d=String(+(+t.d).toFixed(3)); return T&&T.u==='M'?`${n} M${d}`:`${n} ${d} MM`; }

/* ---------------- formas → cadenas / puntos ---------------- */
function shapeChain(s){
  let ch=null;
  if(s.type==='rect') ch=rectChain(+s.x,+s.y,+s.w,+s.h,+s.r);
  else if(s.type==='circle') ch=circleChain(+s.cx,+s.cy,+s.d/2);
  else if(s.type==='slot') ch=slotChain(+s.x1,+s.y1,+s.x2,+s.y2,+s.w);
  else if(s.type==='poly') ch=polyChain(s.pts,s.closed!==false);
  else if(s.type==='chain') ch=moveChain(s.chain,+s.dx||0,+s.dy||0);
  if(!ch||!ch.ents.length) return null;
  return ch.closed?orientCCW(ch):ch;
}
function shapePoints(s){
  if(s.type==='circle') return [[+s.cx,+s.cy]];
  if(s.type!=='holes') return [];
  if(s.mode==='bolt'){ const out=[]; const n=Math.max(1,Math.round(+s.n)); for(let i=0;i<n;i++){ const a=(+s.a0+360*i/n)*Math.PI/180; out.push([+s.cx+ +s.R*Math.cos(a),+s.cy+ +s.R*Math.sin(a)]); } return out; }
  if(s.mode==='grid'){ const out=[]; for(let j=0;j<Math.max(1,+s.ny);j++) for(let i=0;i<Math.max(1,+s.nx);i++) out.push([+s.x+i*+s.dx,+s.y+j*+s.dy]); return out; }
  return (s.list||'').split(/[;\n]+/).map(t=>t.trim()).filter(Boolean).map(t=>t.split(/[,\s]+/).map(Number)).filter(p=>p.length>=2&&isFinite(p[0])&&isFinite(p[1])).map(p=>[p[0],p[1]]);
}
function stockBox(st){ return st.origin==='c'?[-st.x/2,-st.y/2,st.x/2,st.y/2]:[0,0,+st.x,+st.y]; }

/* ---------------- constructor de trayectorias ---------------- */
function PathBuilder(){ this.m=[]; this.pos=null; }
PathBuilder.prototype={
  rapid(x,y,z){ const to=[x??this.pos[0],y??this.pos[1],z??this.pos[2]]; this.m.push({k:'R',from:this.pos?[...this.pos]:null,to}); this.pos=to; },
  feed(x,y,z,f){ const to=[x??this.pos[0],y??this.pos[1],z??this.pos[2]]; if(this.pos&&Math.hypot(to[0]-this.pos[0],to[1]-this.pos[1],to[2]-this.pos[2])<1e-6) return; this.m.push({k:'F',from:[...this.pos],to,f}); this.pos=to; },
  arc(e,z,f){ this.m.push({k:'A',from:[...this.pos],to:[e.q[0],e.q[1],z],c:[...e.c],ccw:e.ccw,f,r:e.r}); this.pos=[e.q[0],e.q[1],z]; },
  ent(e,z,f){ if(e.t==='L') this.feed(e.q[0],e.q[1],z,f); else this.arc(e,z,f); },
  chain(ch,z,f){ for(const e of ch.ents) this.ent(e,z,f); },
  cycle(o){ this.m.push({k:'C',...o}); this.pos=[o.pts[o.pts.length-1][0],o.pts[o.pts.length-1][1],o.ret]; }
};
function levels(zEnd,step){ zEnd=Math.min(0,+zEnd); step=Math.max(0.05,Math.abs(+step)||1); const n=Math.max(1,Math.ceil(-zEnd/step-1e-9)); const out=[]; for(let i=1;i<=n;i++) out.push(+(zEnd*i/n).toFixed(4)); return out; }

/* ---------------- operaciones ---------------- */
const SAFE=2, CLEAR=25;
function opFace(op,ctx){
  const T=ctx.tool, R=T.d/2, b=stockBox(ctx.stock), pb=new PathBuilder(), so=Math.max(.1,Math.min(.9,(+op.so||70)/100))*T.d;
  const x0=b[0]-R-3, x1=b[2]+R+3, ys=[]; let y=b[1]+R*0.3;
  for(let g=0;g<400;g++){ ys.push(y); if(y+R>=b[3]+R*0.3-1e-6) break; y+=so; if(y+R>b[3]+R*0.3) y=b[3]-R*0.7; }
  pb.pos=null; pb.rapid(x0,ys[0],CLEAR);
  const Z=levels(op.zEnd,op.step);
  Z.forEach((z,li)=>{
    pb.rapid(x0,ys[0],SAFE); pb.feed(null,null,z,T.fp);
    ys.forEach((yy,i)=>{ const xa=i%2?x1:x0, xb=i%2?x0:x1; if(i) pb.feed(xa,yy,z,T.f); pb.feed(xb,yy,z,T.f); });
    pb.rapid(null,null,SAFE);
  });
  return pb;
}
function leadVec(ch,start,side,dirCCW){
  const e=ch.ents[0], t=tanAt(e,start), right=[t[1],-t[0]], left=[-t[1],t[0]];
  // afuera de la geometría original: para cadena CCW la derecha es afuera
  const out=dirCCW?right:left;
  return side==='in'?[-out[0],-out[1]]:out;
}
function contourPass(pb,ch,z,T,side,leadLen,first){
  const S=ch.ents[0].p, ccw=chainArea(ch)>0;
  const lv=leadLen>0?leadVec(ch,S,side,ccw):[0,0], P=[S[0]+lv[0]*leadLen,S[1]+lv[1]*leadLen];
  if(first){ pb.rapid(P[0],P[1],null); pb.rapid(null,null,SAFE); }
  pb.feed(P[0],P[1],z,T.fp);
  if(leadLen>0) pb.feed(S[0],S[1],z,T.f);
  pb.chain(ch,z,T.f);
  if(leadLen>0) pb.feed(P[0],P[1],z,T.f);
}
function prepContour(base,d,side,dir){
  let ch=Math.abs(d)>1e-9?offsetChain(base,d):base;
  if(!ch||ch.bad||!ch.ents.length) return null;
  const k=longestLine(ch); ch=startAtMid(ch,k>=0?k:0);
  // climb con M03: exterior en sentido horario, interior en antihorario
  const wantCW=(side==='out')===(dir!=='conv');
  if(wantCW) ch=revChain(ch);
  return ch;
}
function opContour(op,ctx){
  const T=ctx.tool, R=T.d/2, pb=new PathBuilder(), warn=ctx.warn;
  const base=ctx.chain; if(!base){ warn('Selecciona una geometría para el contorno'); return pb; }
  const Z=levels(op.zEnd,op.step), a=Math.max(0,+op.allow||0);
  if(!base.closed||op.side==='on'){
    const ch=base; pb.rapid(ch.ents[0].p[0],ch.ents[0].p[1],CLEAR);
    Z.forEach(z=>{ pb.rapid(ch.ents[0].p[0],ch.ents[0].p[1],SAFE); pb.feed(null,null,z,T.fp); pb.chain(ch,z,T.f); pb.rapid(null,null,SAFE); });
    return pb;
  }
  const sgn=op.side==='in'?-1:1;
  const rough=prepContour(base,sgn*(R+a),op.side,op.dir), fin=a>0?prepContour(base,sgn*R,op.side,op.dir):null;
  if(!rough||(a>0&&!fin)){ warn(`La herramienta Ø${T.d} es muy grande para esta geometría`); return pb; }
  const lead=op.lead===false?0:(op.side==='in'?Math.min(R*0.5+1,R):R+2);
  const S=rough.ents[0].p; pb.rapid(S[0],S[1],CLEAR);
  Z.forEach((z,i)=>contourPass(pb,rough,z,T,op.side,lead,i===0));
  if(fin){ contourPass(pb,fin,Z[Z.length-1],{...T,fp:T.f},op.side,lead,false); }
  pb.rapid(null,null,SAFE);
  return pb;
}
/* -------- cajera -------- */
function centerSpine(s,inset){
  if(s.type==='circle') return [[+s.cx,+s.cy],[+s.cx,+s.cy]];
  if(s.type==='slot') return [[+s.x1,+s.y1],[+s.x2,+s.y2]];
  if(s.type==='rect'){ const x=+s.x,y=+s.y,w=+s.w,h=+s.h;
    if(w>=h) return [[x+h/2,y+h/2],[x+w-h/2,y+h/2]]; return [[x+w/2,y+w/2],[x+w/2,y+h-w/2]]; }
  return null;
}
function maxInset(s){ if(s.type==='circle') return +s.d/2; if(s.type==='slot') return +s.w/2; if(s.type==='rect') return Math.min(+s.w,+s.h)/2; return 0; }
function opPocket(op,ctx){
  const T=ctx.tool, R=T.d/2, pb=new PathBuilder(), warn=ctx.warn, s=ctx.shape, base=ctx.chain;
  if(!base||!base.closed){ warn('La cajera necesita una geometría cerrada'); return pb; }
  const so=Math.max(.1,Math.min(.9,(+op.so||45)/100))*T.d, a=Math.max(0,+op.allow||0), Z=levels(op.zEnd,op.step);
  const spine=centerSpine(s);
  let plan=null;
  if(spine){
    const m=maxInset(s)-(R+a);
    if(m<-1e-6){ warn(`La herramienta Ø${T.d} no cabe en la cajera`); return pb; }
    const n=Math.max(1,Math.ceil(m/so-1e-9)); const rings=[];
    for(let i=n-1;i>=0;i--){ const ins=(R+a)+m*i/n; if(maxInset(s)-ins<1e-4) continue; const ch=offsetChain(base,-ins); if(!ch.bad&&ch.ents.length){ let c=ch; const k=s.type==='circle'?0:(longestLine(c)>=0?longestLine(c):0); c=s.type==='circle'?c:startAtMid(c,k); rings.push(c); } }
    plan={spine,rings};
  }
  const fin=a>0?(()=>{ const c=offsetChain(base,-R); if(c.bad) return null; const k=longestLine(c); return startAtMid(c,k>=0?k:0); })():null;
  if(spine){
    const sp=plan.spine; pb.rapid(sp[0][0],sp[0][1],CLEAR);
    Z.forEach(z=>{
      pb.rapid(sp[0][0],sp[0][1],SAFE); pb.feed(null,null,z,T.fp);
      if(V.dist(sp[0],sp[1])>1e-6) pb.feed(sp[1][0],sp[1][1],z,T.f);
      for(const ch of plan.rings){ const S=ch.ents[0].p; pb.feed(S[0],S[1],z,T.f); pb.chain(ch,z,T.f); }
      pb.rapid(null,null,SAFE);
    });
  } else {
    // zigzag general + anillo de limpieza
    const bnd=offsetChain(base,-(R+a));
    if(bnd.bad||!bnd.ents.length){ warn(`La herramienta Ø${T.d} no cabe en la cajera`); return pb; }
    const poly=chainPts(bnd,0.05), box=chainBox(bnd), rows=[];
    for(let y=box[1]+so*0.5;y<box[3];y+=so){
      const xs=[]; for(let i=0;i<poly.length;i++){ const p=poly[i],q=poly[(i+1)%poly.length]; if((p[1]<=y&&q[1]>y)||(q[1]<=y&&p[1]>y)) xs.push(p[0]+(y-p[1])*(q[0]-p[0])/(q[1]-p[1])); }
      xs.sort((u,v)=>u-v); const iv=[]; for(let i=0;i+1<xs.length;i+=2) if(xs[i+1]-xs[i]>1e-3) iv.push([xs[i],xs[i+1],y]); rows.push(iv);
    }
    const ring=(()=>{ const k=longestLine(bnd); return startAtMid(bnd,k>=0?k:0); })();
    const segs=[]; // grupos enlazados
    const used=rows.map(r=>r.map(()=>false));
    for(let r=0;r<rows.length;r++) for(let k=0;k<rows[r].length;k++){
      if(used[r][k]) continue; const grp=[]; let rr=r,kk=k,dir=1,lastX=null;
      while(rr<rows.length&&kk>=0){ used[rr][kk]=true; const iv=rows[rr][kk]; grp.push(dir>0?[[iv[0],iv[2]],[iv[1],iv[2]]]:[[iv[1],iv[2]],[iv[0],iv[2]]]); lastX=dir>0?iv[1]:iv[0];
        rr++; kk=-1; if(rr<rows.length) rows[rr].forEach((v,j)=>{ if(kk<0&&!used[rr][j]&&lastX>=v[0]-1e-6&&lastX<=v[1]+1e-6) kk=j; }); dir=-dir; }
      segs.push(grp);
    }
    if(!segs.length){ warn('La cajera es muy pequeña para la herramienta'); return pb; }
    pb.rapid(segs[0][0][0][0],segs[0][0][0][1],CLEAR);
    Z.forEach(z=>{
      segs.forEach(g=>{ pb.rapid(g[0][0][0],g[0][0][1],SAFE); pb.feed(null,null,z,T.fp);
        g.forEach((sg,i)=>{ if(i) pb.feed(sg[0][0],sg[0][1],z,T.f); pb.feed(sg[1][0],sg[1][1],z,T.f); }); pb.rapid(null,null,SAFE); });
      const S=ring.ents[0].p; pb.rapid(S[0],S[1],SAFE); pb.feed(null,null,z,T.fp); pb.chain(ring,z,T.f); pb.rapid(null,null,SAFE);
    });
  }
  if(fin){ const z=Z[Z.length-1], S=fin.ents[0].p, ccw=chainArea(fin)>0, lv=leadVec(fin,S,'in',ccw), ll=Math.min(R*0.5+1,R), P=[S[0]+lv[0]*ll,S[1]+lv[1]*ll];
    pb.rapid(P[0],P[1],SAFE); pb.feed(null,null,z,T.fp); pb.feed(S[0],S[1],z,T.f); pb.chain(fin,z,T.f); pb.feed(P[0],P[1],z,T.f); pb.rapid(null,null,SAFE); }
  return pb;
}
/* -------- barrenado -------- */
function orderNN(pts){ if(pts.length<3) return pts; const rest=pts.slice(), out=[rest.shift()]; while(rest.length){ const p=out[out.length-1]; let bi=0; rest.forEach((q,i)=>{ if(V.dist(p,q)<V.dist(p,rest[bi])) bi=i; }); out.push(rest.splice(bi,1)[0]); } return out; }
function opDrill(op,ctx){
  const T=ctx.tool, pb=new PathBuilder();
  let pts=[]; for(const s of ctx.shapes) pts.push(...shapePoints(s));
  if(!pts.length){ ctx.warn('Selecciona barrenos o círculos para barrenar'); return pb; }
  pts=orderNN(pts);
  let cyc=op.cycle||'G81'; if(T.type==='tap') cyc='G84';
  const rpl=T.type==='tap'?5:Math.max(.5,+op.r||2);
  const f=T.type==='tap'?Math.round(T.rpm*(TAP_P[T.d]||1.5)):T.f;
  pb.rapid(pts[0][0],pts[0][1],CLEAR);
  pb.cycle({code:cyc,pts,z:Math.min(0,+op.zEnd),r:rpl,q:cyc==='G83'||cyc==='G73'?Math.max(.2,+op.q||3):null,f,ret:CLEAR});
  return pb;
}
const OPDEF={
  face:{n:'Planeado',fn:opFace},
  contour:{n:'Contorno',fn:opContour},
  pocket:{n:'Cajera',fn:opPocket},
  drill:{n:'Barrenado',fn:opDrill}
};

/* ---------------- post FANUC ---------------- */
function fmtN(v){ let x=Math.round(v*1000)/1000; if(Object.is(x,-0)||Math.abs(x)<5e-4) x=0; let s=x.toFixed(3).replace(/0+$/,''); return s; }
function opTitle(op,shape){
  const n={face:'PLANEADO',contour:'CONTORNO',pocket:'CAJERA',drill:'BARRENADO'}[op.type];
  let extra=''; if(op.type==='contour') extra=op.side==='in'?' INTERIOR':op.side==='on'?' SOBRE LA LINEA':' EXTERIOR';
  if(op.type==='drill'){ extra=' '+(op.cycle||'G81'); }
  const nm=shape?shape.name.toUpperCase():''; const t=n+extra; return (t+(nm&&!t.includes(nm)&&!nm.includes(t)?' - '+nm:'')).replace(/[()]/g,'');
}
function post(job,results){
  const out=[], st=job.stock;
  const org=st.origin==='c'?'CERO AL CENTRO':'CERO EN ESQUINA INF IZQ';
  out.push('%'); out.push(`O${String(job.progNo||1000).padStart(4,'0')} (${(job.name||'PIEZA').toUpperCase().replace(/[()]/g,'')})`);
  out.push(`(MATERIAL ${fmtN(st.x)} X ${fmtN(st.y)} X ${fmtN(st.z)} - ${(MATS[job.mat]||MATS.al).n.toUpperCase()})`);
  out.push(`(${org}, Z0 CARA SUPERIOR)`);
  out.push('G21 G17 G40 G49 G80 G90');
  let curTool=null;
  for(const r of results){
    if(!r.pb.m.length) continue;
    const T=r.tool, op=r.op;
    out.push(`(${opTitle(op,r.shape)})`);
    const first=r.pb.m[0].to;
    if(!curTool||curTool.t!==T.t){ out.push(`T${T.t} M06 (${toolComment(T)})`); }
    out.push(`G54 G00 X${fmtN(first[0])} Y${fmtN(first[1])}`);
    out.push(`S${Math.round(T.rpm)} M03`);
    if(!curTool||curTool.t!==T.t) out.push(`G43 H${String(T.t).padStart(2,'0')} Z${fmtN(CLEAR)} M08`); else out.push(`Z${fmtN(CLEAR)} M08`);
    curTool=T;
    let mode='G00', pos=[first[0],first[1],CLEAR], F=null;
    for(let i=1;i<r.pb.m.length;i++){
      const m=r.pb.m[i];
      if(m.k==='C'){
        const p0=m.pts[0]; let s=`G98 ${m.code} X${fmtN(p0[0])} Y${fmtN(p0[1])} Z${fmtN(m.z)} R${fmtN(m.r)}`;
        if(m.q) s+=` Q${fmtN(m.q)}`; s+=` F${fmtN(m.f)}`; out.push(s);
        for(let k=1;k<m.pts.length;k++){ const p=m.pts[k], q=m.pts[k-1]; let t=''; if(Math.abs(p[0]-q[0])>5e-4) t+=`X${fmtN(p[0])}`; if(Math.abs(p[1]-q[1])>5e-4) t+=(t?' ':'')+`Y${fmtN(p[1])}`; out.push(t||`X${fmtN(p[0])}`); }
        out.push('G80'); mode='G80'; pos=[m.pts[m.pts.length-1][0],m.pts[m.pts.length-1][1],m.ret]; F=null; continue;
      }
      const to=m.to; let words=[];
      const g=m.k==='R'?'G00':m.k==='F'?'G01':(m.ccw?'G03':'G02');
      if(g!==mode||m.k==='A') words.push(g);
      if(Math.abs(to[0]-pos[0])>5e-4||m.k==='A') words.push('X'+fmtN(to[0]));
      if(Math.abs(to[1]-pos[1])>5e-4||m.k==='A') words.push('Y'+fmtN(to[1]));
      if(Math.abs(to[2]-pos[2])>5e-4) words.push('Z'+fmtN(to[2]));
      if(m.k==='A'){ words.push('I'+fmtN(m.c[0]-pos[0])); words.push('J'+fmtN(m.c[1]-pos[1])); }
      if(m.k!=='R'&&m.f!==F){ words.push('F'+fmtN(m.f)); F=m.f; }
      if(m.k!=='A'&&!words.some(w=>/^[XYZ]/.test(w))) continue;
      out.push(words.join(' ')); mode=g; pos=[...to];
    }
    if(Math.abs(pos[2]-CLEAR)>5e-4) out.push(`G00 Z${fmtN(CLEAR)} M09`); else out.push('M09');
    out.push('M05');
  }
  out.push('G28 G91 Z0.'); out.push('G90'); out.push('M30'); out.push('%');
  return out.join('\n');
}
function estTime(results){
  let t=0; for(const r of results) for(const m of r.pb.m){
    if(m.k==='C'){ t+=m.pts.length*(Math.abs(m.z-m.r)/m.f*60*2+1.5); continue; }
    if(!m.from) continue; let l;
    if(m.k==='A'){ const e={p:m.from,q:m.to,c:m.c,ccw:m.ccw,r:m.r}; l=m.r*sweep(e); } else l=Math.hypot(m.to[0]-m.from[0],m.to[1]-m.from[1],m.to[2]-m.from[2]);
    t+=m.k==='R'?l/10000*60:l/m.f*60;
  } return t+results.length*8;
}

/* ============ INTERFAZ DEL CAM ============ */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const COLORS=['#38bdf8','#f59e0b','#a78bfa','#34d399','#f472b6','#facc15','#fb7185','#2dd4bf'];
let JOB=null, RES=[], WARN=[], CODE='', SEL={shape:null,op:null}, TAB='mat', uid=1;
const nid=()=>'i'+(uid++)+Math.random().toString(36).slice(2,6);
function esc(s){ return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function toast(t){ const el=$('#toast'); el.textContent=t; el.classList.add('on'); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove('on'),2200); }

/* ---------------- ejemplos ---------------- */
function tl(t,type,d,mat){ const o={t,type,d}; Object.assign(o,suggest(o,mat)); return o; }
const EXAMPLES={
  placa:()=>{ const m='al'; return {name:'Placa con cajera',progNo:1001,mat:m,stock:{x:100,y:80,z:20,origin:'ll',vise:12},
    tools:[tl(3,'facemill',50,m),tl(1,'endmill',10,m),tl(5,'centerdrill',3,m),tl(2,'drill',8.5,m),tl(6,'tap',10,m)],
    shapes:[{id:'s1',name:'Contorno exterior',type:'rect',x:0,y:0,w:100,h:80,r:8},{id:'s2',name:'Cajera central',type:'rect',x:30,y:25,w:40,h:30,r:6},{id:'s3',name:'Barrenos M10',type:'holes',mode:'grid',x:12,y:12,nx:2,ny:2,dx:76,dy:56,dia:8.5,list:'',cx:50,cy:40,R:30,n:4,a0:45}],
    ops:[{id:'o1',type:'face',on:true,tool:3,zEnd:-0.5,step:0.5,so:70},
         {id:'o2',type:'contour',on:true,tool:1,shape:'s1',side:'out',zEnd:-10,step:2.5,allow:0.2,dir:'climb',lead:true},
         {id:'o3',type:'pocket',on:true,tool:1,shape:'s2',zEnd:-6,step:2,so:45,allow:0.2},
         {id:'o4',type:'drill',on:true,tool:5,shapes:['s3'],cycle:'G81',zEnd:-3,r:2,q:3},
         {id:'o5',type:'drill',on:true,tool:2,shapes:['s3'],cycle:'G83',zEnd:-19,r:2,q:5},
         {id:'o6',type:'drill',on:true,tool:6,shapes:['s3'],cycle:'G84',zEnd:-16,r:5,q:3}]}; },
  brida:()=>{ const m='al'; return {name:'Brida circular',progNo:1002,mat:m,stock:{x:110,y:110,z:15,origin:'c',vise:10},
    tools:[tl(1,'endmill',12,m),tl(5,'centerdrill',3,m),tl(2,'drill',6.6,m)],
    shapes:[{id:'s1',name:'Diámetro exterior',type:'circle',cx:0,cy:0,d:100},{id:'s2',name:'Alojamiento central',type:'circle',cx:0,cy:0,d:40},{id:'s3',name:'Círculo de pernos',type:'holes',mode:'bolt',cx:0,cy:0,R:37,n:6,a0:0,dia:6.6,list:'',x:0,y:0,nx:2,ny:2,dx:10,dy:10}],
    ops:[{id:'o1',type:'contour',on:true,tool:1,shape:'s1',side:'out',zEnd:-8,step:2,allow:0.2,dir:'climb',lead:true},
         {id:'o2',type:'pocket',on:true,tool:1,shape:'s2',zEnd:-6,step:1.5,so:45,allow:0.2},
         {id:'o3',type:'drill',on:true,tool:5,shapes:['s3'],cycle:'G81',zEnd:-2.5,r:2,q:3},
         {id:'o4',type:'drill',on:true,tool:2,shapes:['s3'],cycle:'G83',zEnd:-14,r:2,q:4}]}; },
  perfil:()=>{ const m='al'; return {name:'Perfil en L con ranura',progNo:1003,mat:m,stock:{x:120,y:90,z:20,origin:'ll',vise:12},
    tools:[tl(1,'endmill',10,m),tl(4,'endmill',6,m)],
    shapes:[{id:'s1',name:'Perfil en L',type:'poly',closed:true,pts:[[10,10,0],[110,10,6],[110,40,6],[50,40,8],[50,80,6],[10,80,0]]},
            {id:'s2',name:'Ranura',type:'slot',x1:25,y1:30,x2:25,y2:62,w:8},
            {id:'s3',name:'Cajera libre',type:'poly',closed:true,pts:[[62,18,3],[100,18,3],[100,32,3],[62,32,3]]}],
    ops:[{id:'o1',type:'contour',on:true,tool:1,shape:'s1',side:'out',zEnd:-8,step:2,allow:0.2,dir:'climb',lead:true},
         {id:'o2',type:'pocket',on:true,tool:4,shape:'s2',zEnd:-4,step:1,so:45,allow:0},
         {id:'o3',type:'pocket',on:true,tool:4,shape:'s3',zEnd:-3,step:1.5,so:45,allow:0.15}]}; },
  nuevo:()=>{ const m='al'; return {name:'Pieza nueva',progNo:1000,mat:m,stock:{x:100,y:80,z:20,origin:'ll',vise:12},
    tools:[tl(1,'endmill',10,m),tl(2,'drill',8.5,m),tl(3,'facemill',50,m),tl(5,'centerdrill',3,m)],shapes:[],ops:[]}; }
};

/* ---------------- cálculo ---------------- */
let regenT=null;
function regen(now){ clearTimeout(regenT); if(now){ doRegen(); return; } regenT=setTimeout(doRegen,120); }
function doRegen(){
  RES=[]; WARN=[];
  const toolOf=t=>JOB.tools.find(x=>+x.t===+t);
  JOB.ops.forEach((op,i)=>{
    if(!op.on) return;
    const T=toolOf(op.tool); const warn=m=>WARN.push(`Op ${i+1} (${OPDEF[op.type].n}): ${m}`);
    if(!T){ warn('elige una herramienta'); return; }
    const shape=JOB.shapes.find(s=>s.id===op.shape);
    const ctx={tool:{...T,rpm:+T.rpm,f:+T.f,fp:+T.fp||+T.f,d:+T.d},stock:JOB.stock,shape,chain:shape?shapeChain(shape):null,shapes:(op.shapes||[]).map(id=>JOB.shapes.find(s=>s.id===id)).filter(Boolean),warn};
    if((op.type==='contour'||op.type==='pocket')&&!shape){ warn('elige la geometría'); return; }
    if(op.type==='face'&&T.type!=='facemill'&&T.type!=='endmill') warn('usa un planeador o cortador plano');
    if((op.type==='contour'||op.type==='pocket')&&!['endmill','ballmill'].includes(T.type)) warn('usa un cortador plano');
    if(op.type==='drill'&&!['drill','centerdrill','tap','chamfer'].includes(T.type)) warn('usa una broca, broca de centros o machuelo');
    if(+op.zEnd<-JOB.stock.z) warn('la profundidad es mayor que el espesor del material');
    let pb; try{ pb=OPDEF[op.type].fn(op,ctx); }catch(e){ console.error(e); warn('no se pudo calcular la trayectoria'); return; }
    RES.push({op,idx:i,tool:ctx.tool,shape,pb,color:COLORS[i%COLORS.length]});
  });
  CODE=RES.length?post(JOB,RES):'(AGREGA OPERACIONES PARA GENERAR EL PROGRAMA)';
  renderCode(); draw(); renderWarns(); save();
}
function renderWarns(){ $('#warns').innerHTML=WARN.map(w=>`<div>⚠ ${esc(w)}</div>`).join(''); }
function fmtT(s){ s=Math.round(s); const m=Math.floor(s/60); return m?`${m} min ${String(s%60).padStart(2,'0')} s`:`${s} s`; }
function renderCode(){
  const lines=CODE.split('\n');
  $('#gcode').innerHTML=lines.map(l=>{
    let c='';
    if(/^\(/.test(l)) c='cm'; else if(/M06/.test(l)) c='tc'; else if(/G8[1-9]|G7[3-6]/.test(l)) c='cy'; else if(/G0?[23]\b/.test(l)) c='g23'; else if(/G0?0\b/.test(l)) c='g0'; else if(/G0?1\b/.test(l)) c='g1';
    return `<span class="l ${c}">${esc(l)||' '}</span>`;
  }).join('');
  $('#stLines').textContent=lines.length;
  $('#stTime').textContent=RES.length?fmtT(estTime(RES)):'—';
  $('#stTools').textContent=new Set(RES.map(r=>r.tool.t)).size;
  $('#btnSim').disabled=!RES.length; $('#btnDl').disabled=!RES.length;
}

/* ---------------- campos ---------------- */
function fld(label,obj,key,o={}){
  const id=nid(); const v=obj[key]??'';
  const wrap=document.createElement('div'); wrap.className='f'+(o.full?' full':'');
  let inner;
  if(o.opts){ inner=`<select class="sel" id="${id}">${o.opts.map(([k,n])=>`<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(n)}</option>`).join('')}</select>`; }
  else if(o.area){ inner=`<textarea class="inp" id="${id}" rows="${o.rows||3}" placeholder="${esc(o.ph||'')}">${esc(v)}</textarea>`; }
  else { inner=`<input class="inp" id="${id}" type="${o.text?'text':'number'}" ${o.step?`step="${o.step}"`:'step="any"'} ${o.min!=null?`min="${o.min}"`:''} value="${esc(v)}">`; if(o.u) inner=`<div class="u">${inner}<i>${o.u}</i></div>`; }
  wrap.innerHTML=`<label for="${id}">${esc(label)}</label>${inner}`;
  const el=wrap.querySelector('#'+id);
  el.addEventListener(o.opts?'change':'input',()=>{ let val=el.value; if(!o.opts&&!o.text&&!o.area){ if(val===''||!isFinite(+val)) return; val=+val; } else if(o.num) val=+val; obj[key]=val; if(o.on) o.on(val); regen(); });
  if(o.opts&&o.rerender) el.addEventListener('change',()=>renderPane());
  return wrap;
}
function fieldsBox(...els){ const d=document.createElement('div'); d.className='fields'; els.forEach(e=>e&&d.appendChild(e)); return d; }

/* ---------------- paneles ---------------- */
function renderPane(){
  $$('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===TAB));
  const P=$('#pane'); P.innerHTML='';
  ({mat:paneMat,geo:paneGeo,tools:paneTools,ops:paneOps})[TAB](P);
}
function paneMat(P){
  P.insertAdjacentHTML('beforeend',`<h3>Material y cero pieza</h3><p class="hint">Define el bloque en bruto y dónde está el cero de trabajo (G54). Z0 es la cara superior.</p>`);
  const st=JOB.stock;
  P.appendChild(fieldsBox(
    fld('Nombre del programa',JOB,'name',{text:true,full:true}),
    fld('Número de programa (O)',JOB,'progNo',{step:1,min:1}),
    fld('Material',JOB,'mat',{opts:Object.entries(MATS).map(([k,m])=>[k,m.n])}),
    fld('Largo X',st,'x',{u:'mm',min:1}), fld('Ancho Y',st,'y',{u:'mm',min:1}),
    fld('Espesor Z',st,'z',{u:'mm',min:1}), fld('Sale de la prensa',st,'vise',{u:'mm',min:1}),
    fld('Cero pieza',st,'origin',{full:true,opts:[['ll','Esquina inferior izquierda'],['c','Centro de la pieza']],rerender:true,on:()=>fit()})
  ));
  P.insertAdjacentHTML('beforeend',`<p class="mini">"Sale de la prensa" es cuánto material queda arriba de las mordazas. No contornees más profundo que eso.</p>`);
  const b=document.createElement('div'); b.style.marginTop='14px'; b.innerHTML=`<button class="btn sm">Recalcular RPM y avances para este material</button>`;
  b.firstChild.onclick=()=>{ JOB.tools.forEach(t=>Object.assign(t,suggest(t,JOB.mat))); regen(); toast('RPM y avances actualizados'); };
  P.appendChild(b);
}
const SHAPE_N={rect:'Rectángulo',circle:'Círculo',slot:'Ranura',poly:'Polígono',holes:'Barrenos',chain:'DXF'};
function newShape(type){
  const b=stockBox(JOB.stock), cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2, n=JOB.shapes.filter(s=>s.type===type).length+1;
  const base={id:nid(),name:`${SHAPE_N[type]} ${n}`,type};
  if(type==='rect') Object.assign(base,{x:+(cx-20).toFixed(1),y:+(cy-15).toFixed(1),w:40,h:30,r:5});
  if(type==='circle') Object.assign(base,{cx,cy,d:30});
  if(type==='slot') Object.assign(base,{x1:cx-20,y1:cy,x2:cx+20,y2:cy,w:10});
  if(type==='poly') Object.assign(base,{closed:true,pts:[[cx-25,cy-20,0],[cx+25,cy-20,4],[cx+25,cy+20,4],[cx-25,cy+20,0]]});
  if(type==='holes') Object.assign(base,{mode:'list',list:`${cx-20},${cy}; ${cx+20},${cy}`,dia:6,cx,cy,R:25,n:4,a0:0,x:b[0]+10,y:b[1]+10,nx:2,ny:2,dx:20,dy:20});
  JOB.shapes.push(base); SEL.shape=base.id; renderPane(); regen();
}
function paneGeo(P){
  P.insertAdjacentHTML('beforeend',`<h3>Geometría</h3><p class="hint">Dibuja la pieza con medidas exactas (en mm, respecto al cero pieza) o importa un DXF.</p>`);
  const bar=document.createElement('div'); bar.className='addbar';
  ['rect','circle','slot','poly','holes'].forEach(t=>{ const b=document.createElement('button'); b.className='btn sm'; b.textContent='+ '+SHAPE_N[t]; b.onclick=()=>newShape(t); bar.appendChild(b); });
  const d=document.createElement('button'); d.className='btn sm pri'; d.textContent='Importar DXF'; d.onclick=()=>$('#dxfIn').click(); bar.appendChild(d);
  P.appendChild(bar);
  if(!JOB.shapes.length) P.insertAdjacentHTML('beforeend','<div class="empty">Aún no hay geometría. Agrega un rectángulo, círculo o importa un DXF.</div>');
  JOB.shapes.forEach(s=>{
    const it=document.createElement('div'); it.className='item'+(SEL.shape===s.id?' sel':''); it.dataset.id=s.id;
    it.innerHTML=`<div class="ih"><span class="badge">${SHAPE_N[s.type]}</span><input class="nm" value="${esc(s.name)}"><button class="x" title="Eliminar">✕</button></div>`;
    it.querySelector('.nm').oninput=e=>{ s.name=e.target.value; regen(); };
    it.querySelector('.x').onclick=e=>{ e.stopPropagation(); JOB.shapes=JOB.shapes.filter(z=>z!==s); JOB.ops.forEach(o=>{ if(o.shape===s.id) o.shape=''; if(o.shapes) o.shapes=o.shapes.filter(z=>z!==s.id); }); renderPane(); regen(); };
    it.addEventListener('click',()=>{ if(SEL.shape!==s.id){ SEL.shape=s.id; $$('#pane .item').forEach(x=>x.classList.toggle('sel',x.dataset.id===s.id)); draw(); } });
    let F;
    if(s.type==='rect') F=fieldsBox(fld('X esquina',s,'x',{u:'mm'}),fld('Y esquina',s,'y',{u:'mm'}),fld('Largo',s,'w',{u:'mm',min:0.1}),fld('Ancho',s,'h',{u:'mm',min:0.1}),fld('Radio de esquinas',s,'r',{u:'mm',min:0,full:true}));
    else if(s.type==='circle') F=fieldsBox(fld('Centro X',s,'cx',{u:'mm'}),fld('Centro Y',s,'cy',{u:'mm'}),fld('Diámetro',s,'d',{u:'mm',min:0.1,full:true}));
    else if(s.type==='slot') F=fieldsBox(fld('Centro 1 X',s,'x1',{u:'mm'}),fld('Centro 1 Y',s,'y1',{u:'mm'}),fld('Centro 2 X',s,'x2',{u:'mm'}),fld('Centro 2 Y',s,'y2',{u:'mm'}),fld('Ancho',s,'w',{u:'mm',min:0.1,full:true}));
    else if(s.type==='holes'){
      F=fieldsBox(fld('Patrón',s,'mode',{full:true,opts:[['list','Lista de coordenadas'],['bolt','Círculo de pernos'],['grid','Matriz']],rerender:true}),fld('Diámetro (dibujo)',s,'dia',{u:'mm',min:0.1,full:true}));
      if(s.mode==='bolt') ['cx|Centro X','cy|Centro Y','R|Radio','n|Cantidad','a0|Ángulo inicial'].forEach(z=>{ const [k,n]=z.split('|'); F.appendChild(fld(n,s,k,{u:k==='a0'?'°':k==='n'?'':'mm'})); });
      else if(s.mode==='grid') ['x|X primer barreno','y|Y primer barreno','nx|Cantidad en X','ny|Cantidad en Y','dx|Paso X','dy|Paso Y'].forEach(z=>{ const [k,n]=z.split('|'); F.appendChild(fld(n,s,k,{u:k.startsWith('n')?'':'mm'})); });
      else F.appendChild(fld('Coordenadas X,Y (separa con ;)',s,'list',{area:true,full:true,ph:'20,20; 80,20; 80,60'}));
    }
    else if(s.type==='poly'){
      F=document.createElement('div');
      const tb=document.createElement('table'); tb.className='tt verts'; tb.innerHTML='<tr><th>#</th><th>X</th><th>Y</th><th>Radio</th><th></th></tr>';
      s.pts.forEach((p,i)=>{ const tr=document.createElement('tr'); tr.innerHTML=`<td>${i+1}</td><td><input type="number" step="any" value="${p[0]}"></td><td><input type="number" step="any" value="${p[1]}"></td><td><input type="number" step="any" min="0" value="${p[2]||0}"></td><td><button class="x" title="Quitar vértice">✕</button></td>`;
        tr.querySelectorAll('input').forEach((inp,k)=>inp.addEventListener('input',()=>{ if(inp.value!==''&&isFinite(+inp.value)){ p[k]=+inp.value; regen(); } }));
        tr.querySelector('.x').onclick=()=>{ if(s.pts.length>2){ s.pts.splice(i,1); renderPane(); regen(); } };
        tb.appendChild(tr); });
      F.appendChild(tb);
      const row=document.createElement('div'); row.style.cssText='display:flex;gap:10px;align-items:center;margin-top:8px';
      row.innerHTML=`<button class="btn sm">+ Vértice</button><label class="chk"><input type="checkbox" ${s.closed!==false?'checked':''}> Cerrado</label>`;
      row.querySelector('button').onclick=()=>{ const l=s.pts[s.pts.length-1]; s.pts.push([l[0]+10,l[1],0]); renderPane(); regen(); };
      row.querySelector('input').onchange=e=>{ s.closed=e.target.checked; regen(); };
      F.appendChild(row);
      F.insertAdjacentHTML('beforeend','<p class="mini">"Radio" redondea la esquina de ese vértice (0 = esquina viva).</p>');
    }
    else if(s.type==='chain'){ F=fieldsBox(fld('Mover en X',s,'dx',{u:'mm'}),fld('Mover en Y',s,'dy',{u:'mm'})); F.insertAdjacentHTML('beforeend',`<p class="mini full">${s.chain.ents.length} entidades · ${s.chain.closed?'cerrada':'abierta'}</p>`); }
    it.appendChild(F); P.appendChild(it);
  });
}
function paneTools(P){
  P.insertAdjacentHTML('beforeend',`<h3>Herramientas</h3><p class="hint">RPM y avances sugeridos para ${esc(MATS[JOB.mat].n)}. Puedes ajustarlos a mano.</p>`);
  const bar=document.createElement('div'); bar.className='addbar';
  bar.innerHTML='<button class="btn sm">+ Herramienta</button><button class="btn sm">Recalcular todo</button>';
  bar.children[0].onclick=()=>{ const t=Math.max(0,...JOB.tools.map(x=>+x.t))+1; JOB.tools.push(tl(t,'endmill',6,JOB.mat)); renderPane(); regen(); };
  bar.children[1].onclick=()=>{ JOB.tools.forEach(t=>Object.assign(t,suggest(t,JOB.mat))); renderPane(); regen(); };
  P.appendChild(bar);
  const box=document.createElement('div'); box.className='tools';
  JOB.tools.slice().sort((a,b)=>a.t-b.t).forEach(t=>{
    const it=document.createElement('div'); it.className='item';
    const used=JOB.ops.some(o=>+o.tool===+t.t);
    it.innerHTML=`<div class="ih"><span class="badge">T${t.t}</span><b style="flex:1;font-size:13px">${esc(TOOLTYPES[t.type].n)}</b>${used?'<span class="mini" style="margin:0">en uso</span>':''}<button class="x" title="Eliminar">✕</button></div>`;
    it.querySelector('.x').onclick=()=>{ JOB.tools=JOB.tools.filter(z=>z!==t); renderPane(); regen(); };
    const re=()=>{ Object.assign(t,suggest(t,JOB.mat)); renderPane(); };
    it.appendChild(fieldsBox(
      fld('Número T',t,'t',{step:1,min:1,on:()=>{}}),
      fld('Tipo',t,'type',{opts:Object.entries(TOOLTYPES).map(([k,v])=>[k,v.n]),on:re}),
      fld(TOOLTYPES[t.type].u==='M'?'Medida (M)':'Diámetro',t,'d',{u:TOOLTYPES[t.type].u==='M'?'M':'mm',min:0.1}),
      fld('RPM',t,'rpm',{step:10,min:1}),
      fld(t.type==='tap'?'Avance (auto)':'Avance',t,'f',{u:'mm/m',min:1}),
      fld('Entrada en Z',t,'fp',{u:'mm/m',min:1})
    ));
    box.appendChild(it);
  });
  P.appendChild(box);
  P.insertAdjacentHTML('beforeend','<p class="mini">En machuelo el avance se calcula solo: RPM × paso de la cuerda.</p>');
}
const OP_HINT={face:'Deja plana la cara superior del bloque.',contour:'Corta por fuera o por dentro de una geometría.',pocket:'Vacía el material dentro de una geometría cerrada.',drill:'Barrena puntos con ciclos G81, G83, G73 o machuelea con G84.'};
function newOp(type){
  const t1=JOB.tools.find(t=>t.type==='endmill')||JOB.tools[0];
  const op={id:nid(),type,on:true,tool:t1?t1.t:1,zEnd:-5,step:2};
  if(type==='face'){ const f=JOB.tools.find(t=>t.type==='facemill')||t1; Object.assign(op,{tool:f?f.t:1,zEnd:-0.5,step:0.5,so:70}); }
  if(type==='contour'){ const sh=JOB.shapes.find(s=>s.type!=='holes'); Object.assign(op,{shape:sh?sh.id:'',side:'out',allow:0.2,dir:'climb',lead:true}); }
  if(type==='pocket'){ const sh=JOB.shapes.find(s=>s.type!=='holes'); Object.assign(op,{shape:sh?sh.id:'',so:45,allow:0.2}); }
  if(type==='drill'){ const d=JOB.tools.find(t=>t.type==='drill')||t1, sh=JOB.shapes.filter(s=>s.type==='holes'); Object.assign(op,{tool:d?d.t:1,shapes:sh.map(s=>s.id),cycle:'G81',zEnd:-10,r:2,q:3}); }
  JOB.ops.push(op); SEL.op=op.id; renderPane(); regen();
}
function paneOps(P){
  P.insertAdjacentHTML('beforeend',`<h3>Operaciones</h3><p class="hint">Se ejecutan en este orden. Cada una genera su parte del programa.</p>`);
  const bar=document.createElement('div'); bar.className='addbar';
  Object.entries(OPDEF).forEach(([k,o])=>{ const b=document.createElement('button'); b.className='btn sm'; b.textContent='+ '+o.n; b.title=OP_HINT[k]; b.onclick=()=>newOp(k); bar.appendChild(b); });
  P.appendChild(bar);
  if(!JOB.ops.length) P.insertAdjacentHTML('beforeend','<div class="empty">Agrega una operación: planeado, contorno, cajera o barrenado.</div>');
  const toolOpts=JOB.tools.slice().sort((a,b)=>a.t-b.t).map(t=>[t.t,toolLabel(t)]);
  const geoOpts=[['','— Elige geometría —'],...JOB.shapes.filter(s=>s.type!=='holes').map(s=>[s.id,s.name])];
  JOB.ops.forEach((op,i)=>{
    const it=document.createElement('div'); it.className='item'+(op.on?'':' off')+(SEL.op===op.id?' sel':'');
    it.innerHTML=`<div class="ih"><span class="dot" style="background:${COLORS[i%COLORS.length]}"></span><label class="chk" title="Activar / desactivar"><input type="checkbox" ${op.on?'checked':''}></label><b style="flex:1;font-size:13px">${i+1}. ${OPDEF[op.type].n}</b><button class="x" data-a="up" title="Subir">↑</button><button class="x" data-a="dn" title="Bajar">↓</button><button class="x" data-a="del" title="Eliminar">✕</button></div>`;
    it.querySelector('input[type=checkbox]').onchange=e=>{ op.on=e.target.checked; it.classList.toggle('off',!op.on); regen(); };
    it.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ const a=b.dataset.a, L=JOB.ops;
      if(a==='del') L.splice(i,1); if(a==='up'&&i>0) [L[i-1],L[i]]=[L[i],L[i-1]]; if(a==='dn'&&i<L.length-1) [L[i+1],L[i]]=[L[i],L[i+1]];
      renderPane(); regen(); });
    it.addEventListener('mouseenter',()=>{ SEL.op=op.id; draw(); }); it.addEventListener('mouseleave',()=>{ SEL.op=null; draw(); });
    const F=fieldsBox(fld('Herramienta',op,'tool',{full:true,num:true,opts:toolOpts}));
    if(op.type==='contour'||op.type==='pocket') F.appendChild(fld('Geometría',op,'shape',{full:true,opts:geoOpts}));
    if(op.type==='contour'){ F.appendChild(fld('Lado',op,'side',{opts:[['out','Por fuera'],['in','Por dentro'],['on','Sobre la línea']]})); F.appendChild(fld('Sentido',op,'dir',{opts:[['climb','Concordante (climb)'],['conv','Convencional']]})); }
    if(op.type==='drill'){
      F.appendChild(fld('Ciclo',op,'cycle',{full:true,opts:[['G81','G81 · Barrenado simple'],['G83','G83 · Picoteo profundo'],['G73','G73 · Picoteo rápido'],['G84','G84 · Machuelado']],rerender:true}));
      const box=document.createElement('div'); box.className='f full'; box.innerHTML='<label>Barrenos y círculos a barrenar</label>';
      const ls=document.createElement('div'); ls.style.cssText='display:flex;flex-direction:column;gap:4px';
      const cand=JOB.shapes.filter(s=>s.type==='holes'||s.type==='circle');
      if(!cand.length) ls.innerHTML='<span class="mini" style="margin:0">Agrega "Barrenos" en Geometría.</span>';
      cand.forEach(s=>{ const l=document.createElement('label'); l.className='chk'; l.innerHTML=`<input type="checkbox" ${(op.shapes||[]).includes(s.id)?'checked':''}> ${esc(s.name)} <span class="mini" style="margin:0">(${shapePoints(s).length})</span>`;
        l.querySelector('input').onchange=e=>{ op.shapes=op.shapes||[]; if(e.target.checked) op.shapes.push(s.id); else op.shapes=op.shapes.filter(z=>z!==s.id); regen(); }; ls.appendChild(l); });
      box.appendChild(ls); F.appendChild(box);
    }
    F.appendChild(fld('Profundidad final Z',op,'zEnd',{u:'mm'}));
    if(op.type!=='drill') F.appendChild(fld('Profundidad por pasada',op,'step',{u:'mm',min:0.05}));
    if(op.type==='drill'){ F.appendChild(fld('Plano R',op,'r',{u:'mm'})); if(op.cycle==='G83'||op.cycle==='G73') F.appendChild(fld('Picoteo Q',op,'q',{u:'mm',min:0.1})); }
    if(op.type==='face'||op.type==='pocket') F.appendChild(fld('Paso lateral',op,'so',{u:'% Ø',min:5}));
    if(op.type==='contour'||op.type==='pocket') F.appendChild(fld('Sobrematerial para acabado',op,'allow',{u:'mm',min:0}));
    if(op.type==='contour'){ const l=document.createElement('label'); l.className='chk full'; l.innerHTML=`<input type="checkbox" ${op.lead!==false?'checked':''}> Entrada y salida perpendicular`; l.querySelector('input').onchange=e=>{ op.lead=e.target.checked; regen(); }; F.appendChild(l); }
    it.appendChild(F); P.appendChild(it);
  });
}

/* ---------------- vista 2D ---------------- */
const VIEW={cx:50,cy:40,s:4}; let CV,CX;
function fit(){
  const b=stockBox(JOB.stock); let bb=[b[0],b[1],b[2],b[3]];
  for(const s of JOB.shapes){ const ch=shapeChain(s); if(ch){ const q=chainBox(ch); bb=[Math.min(bb[0],q[0]),Math.min(bb[1],q[1]),Math.max(bb[2],q[2]),Math.max(bb[3],q[3])]; } }
  const r=CV.getBoundingClientRect(), w=bb[2]-bb[0], h=bb[3]-bb[1];
  VIEW.cx=(bb[0]+bb[2])/2; VIEW.cy=(bb[1]+bb[3])/2; VIEW.s=Math.min(r.width/(w*1.35+30),r.height/(h*1.35+30)); draw();
}
const W2S=(x,y)=>{ const r=CV._r; return [r.width/2+(x-VIEW.cx)*VIEW.s, r.height/2-(y-VIEW.cy)*VIEW.s]; };
const S2W=(sx,sy)=>{ const r=CV._r; return [VIEW.cx+(sx-r.width/2)/VIEW.s, VIEW.cy-(sy-r.height/2)/VIEW.s]; };
function pathEnts(ctx,ch){
  ch.ents.forEach((e,i)=>{ const p=W2S(...e.p); if(i===0) ctx.moveTo(...p);
    if(e.t==='L') ctx.lineTo(...W2S(...e.q));
    else { const c=W2S(...e.c), a0=-ang(e.c,e.p), a1=-ang(e.c,e.q); ctx.arc(c[0],c[1],e.r*VIEW.s,a0,a1,e.ccw); } });
  if(ch.closed) ctx.closePath();
}
function draw(){
  if(!CV||!JOB) return;
  const r=CV.getBoundingClientRect(); CV._r=r; const dpr=window.devicePixelRatio||1;
  if(CV.width!==Math.round(r.width*dpr)||CV.height!==Math.round(r.height*dpr)){ CV.width=Math.round(r.width*dpr); CV.height=Math.round(r.height*dpr); }
  const c=CX; c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,r.width,r.height);
  // cuadrícula
  const tl=S2W(0,0), br=S2W(r.width,r.height); let step=[1,2,5,10,20,50,100,200].find(v=>v*VIEW.s>=12)||500;
  for(const [st,col] of [[step,'#0f1b36'],[step*5,'#16264a']]){
    c.strokeStyle=col; c.lineWidth=1; c.beginPath();
    for(let x=Math.floor(tl[0]/st)*st;x<=br[0];x+=st){ const p=W2S(x,0)[0]; c.moveTo(Math.round(p)+.5,0); c.lineTo(Math.round(p)+.5,r.height); }
    for(let y=Math.floor(br[1]/st)*st;y<=tl[1];y+=st){ const p=W2S(0,y)[1]; c.moveTo(0,Math.round(p)+.5); c.lineTo(r.width,Math.round(p)+.5); }
    c.stroke();
  }
  // material
  const b=stockBox(JOB.stock), p0=W2S(b[0],b[3]), p1=W2S(b[2],b[1]);
  c.fillStyle='rgba(148,163,184,.10)'; c.strokeStyle='#64748b'; c.lineWidth=1.2; c.setLineDash([6,4]);
  c.fillRect(p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1]); c.strokeRect(p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1]); c.setLineDash([]);
  // ejes y cero
  const o=W2S(0,0); c.lineWidth=2;
  c.strokeStyle='#ef4444'; c.beginPath(); c.moveTo(o[0],o[1]); c.lineTo(o[0]+42,o[1]); c.stroke(); c.fillStyle='#ef4444'; c.font='bold 11px system-ui'; c.fillText('X',o[0]+46,o[1]+4);
  c.strokeStyle='#22c55e'; c.beginPath(); c.moveTo(o[0],o[1]); c.lineTo(o[0],o[1]-42); c.stroke(); c.fillStyle='#22c55e'; c.fillText('Y',o[0]-4,o[1]-47);
  c.fillStyle='#0a1430'; c.strokeStyle='#e2e8f0'; c.lineWidth=1.5; c.beginPath(); c.arc(o[0],o[1],7,0,TAU); c.fill(); c.stroke();
  c.fillStyle='#e2e8f0'; c.beginPath(); c.moveTo(o[0],o[1]); c.arc(o[0],o[1],7,0,-Math.PI/2,true); c.closePath(); c.fill(); c.beginPath(); c.moveTo(o[0],o[1]); c.arc(o[0],o[1],7,Math.PI/2,Math.PI); c.closePath(); c.fill();
  // geometría
  for(const s of JOB.shapes){
    const sel=SEL.shape===s.id; c.strokeStyle=sel?'#22d3ee':'#e2e8f0'; c.lineWidth=sel?2.4:1.4;
    if(s.type==='holes'){ const d=+s.dia||6; for(const p of shapePoints(s)){ const q=W2S(...p); c.beginPath(); c.arc(q[0],q[1],Math.max(3,d/2*VIEW.s),0,TAU); c.stroke(); c.beginPath(); c.moveTo(q[0]-5,q[1]); c.lineTo(q[0]+5,q[1]); c.moveTo(q[0],q[1]-5); c.lineTo(q[0],q[1]+5); c.stroke(); } continue; }
    const ch=shapeChain(s); if(!ch) continue; c.beginPath(); pathEnts(c,ch); c.stroke();
  }
  // trayectorias
  if($('#showPath').checked) for(const R of RES){
    const hi=SEL.op===R.op.id, dim=SEL.op&&!hi;
    c.globalAlpha=dim?0.22:1;
    for(const m of R.pb.m){
      if(m.k==='C'){ c.strokeStyle=R.color; c.lineWidth=2; for(const p of m.pts){ const q=W2S(...p); c.beginPath(); c.arc(q[0],q[1],Math.max(3,R.tool.d/2*VIEW.s),0,TAU); c.stroke(); c.beginPath(); c.arc(q[0],q[1],2.2,0,TAU); c.fillStyle=R.color; c.fill(); }
        if($('#showRapid').checked){ c.strokeStyle='rgba(248,113,113,.7)'; c.setLineDash([4,4]); c.lineWidth=1; c.beginPath(); m.pts.forEach((p,i)=>{ const q=W2S(...p); i?c.lineTo(...q):c.moveTo(...q); }); c.stroke(); c.setLineDash([]); }
        continue; }
      if(!m.from) continue;
      const a=W2S(m.from[0],m.from[1]), bq=W2S(m.to[0],m.to[1]);
      if(m.k==='R'){ if(!$('#showRapid').checked) continue; if(Math.hypot(bq[0]-a[0],bq[1]-a[1])<.5) continue; c.strokeStyle='rgba(248,113,113,.7)'; c.setLineDash([4,4]); c.lineWidth=1; c.beginPath(); c.moveTo(...a); c.lineTo(...bq); c.stroke(); c.setLineDash([]); continue; }
      c.strokeStyle=R.color; c.lineWidth=hi?2.6:1.6; c.beginPath(); c.moveTo(...a);
      if(m.k==='F') c.lineTo(...bq); else { const cc=W2S(m.c[0],m.c[1]); c.arc(cc[0],cc[1],m.r*VIEW.s,-ang(m.c,m.from),-ang(m.c,m.to),m.ccw); }
      c.stroke();
    }
    c.globalAlpha=1;
  }
  // leyenda
  $('#legend').innerHTML=RES.map(R=>`<span><i class="dot" style="background:${R.color}"></i>${R.idx+1}. ${OPDEF[R.op.type].n}</span>`).join('')+($('#showRapid').checked?'<span><i style="width:16px;border-top:1px dashed #f87171;display:inline-block"></i>Rápidos G00</span>':'');
}
function hitShape(w){
  let best=null,bd=8/VIEW.s;
  for(const s of JOB.shapes){
    if(s.type==='holes'){ for(const p of shapePoints(s)){ const d=V.dist(p,w); if(d<Math.max(bd,(+s.dia||6)/2)){ bd=d; best=s; } } continue; }
    const ch=shapeChain(s); if(!ch) continue; const pts=chainPts(ch,0.2);
    for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1], ab=V.sub(b,a), t=Math.max(0,Math.min(1,V.dot(V.sub(w,a),ab)/(V.dot(ab,ab)||1))), d=V.dist(w,V.add(a,V.mul(ab,t))); if(d<bd){ bd=d; best=s; } }
  }
  return best;
}
function initCanvas(){
  CV=$('#cv'); CX=CV.getContext('2d');
  let drag=null, moved=false; const pts=new Map(); let pinch=null;
  CV.addEventListener('pointerdown',e=>{ CV.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:VIEW.s}; drag=null; }
    else { drag={x:e.offsetX,y:e.offsetY,cx:VIEW.cx,cy:VIEW.cy}; moved=false; CV.classList.add('drag'); } });
  CV.addEventListener('pointermove',e=>{
    const w=S2W(e.offsetX,e.offsetY); $('#mx').textContent=fmtN(w[0]); $('#my').textContent=fmtN(w[1]);
    if(pts.has(e.pointerId)) pts.set(e.pointerId,[e.offsetX,e.offsetY]);
    if(pinch&&pts.size===2){ const [a,b]=[...pts.values()]; VIEW.s=Math.max(.2,Math.min(80,pinch.s*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d)); draw(); return; }
    if(!drag) return; const dx=e.offsetX-drag.x, dy=e.offsetY-drag.y; if(Math.abs(dx)+Math.abs(dy)>3) moved=true;
    VIEW.cx=drag.cx-dx/VIEW.s; VIEW.cy=drag.cy+dy/VIEW.s; draw(); });
  const up=e=>{ pts.delete(e.pointerId); if(pts.size<2) pinch=null; CV.classList.remove('drag');
    if(drag&&!moved){ const s=hitShape(S2W(e.offsetX,e.offsetY)); SEL.shape=s?s.id:null; if(s&&TAB!=='geo'){ TAB='geo'; } renderPane(); draw(); if(s){ const el=document.querySelector(`#pane .item[data-id="${s.id}"]`); el&&el.scrollIntoView({block:'nearest',behavior:'smooth'}); } }
    drag=null; };
  CV.addEventListener('pointerup',up); CV.addEventListener('pointercancel',up);
  CV.addEventListener('wheel',e=>{ e.preventDefault(); const w=S2W(e.offsetX,e.offsetY), k=Math.exp(-e.deltaY*0.0015); VIEW.s=Math.max(.2,Math.min(80,VIEW.s*k)); const w2=S2W(e.offsetX,e.offsetY); VIEW.cx+=w[0]-w2[0]; VIEW.cy+=w[1]-w2[1]; draw(); },{passive:false});
  new ResizeObserver(()=>draw()).observe(CV);
}

/* ---------------- simulador 3D ---------------- */
let SIMF=null;
function openSim(){
  if(!RES.length) return;
  $('#simModal').classList.add('on'); document.body.style.overflow='hidden';
  const payload={code:CODE,tools:JOB.tools.map(t=>({t:+t.t,type:t.type,d:+t.d})),stock:{x:+JOB.stock.x,y:+JOB.stock.y,z:+JOB.stock.z,origin:JOB.stock.origin,vise:+JOB.stock.vise}};
  const go=()=>{ try{ SIMF.contentWindow.__sim.load(payload); fitSim(); }catch(e){ setTimeout(go,300); } };
  if(!SIMF){
    SIMF=document.createElement('iframe'); SIMF.title='Simulador CNC 3D';
    SIMF.addEventListener('load',()=>{ const wait=()=>{ if(SIMF.contentWindow.__sim) go(); else setTimeout(wait,150); }; wait();
      try{ new ResizeObserver(fitSim).observe(SIMF.contentDocument.body); }catch(e){} });
    SIMF.src='simulador.html?cam'; $('#simBody').appendChild(SIMF);
  } else go();
  try{ SIMF.contentWindow.__simHidden=false; }catch(e){}
}
function fitSim(){ try{ const h=Math.ceil(SIMF.contentDocument.body.getBoundingClientRect().height+2); if(Math.abs(h-SIMF.offsetHeight)>3) SIMF.style.height=h+'px'; }catch(e){} }
function closeSim(){ $('#simModal').classList.remove('on'); document.body.style.overflow=''; try{ SIMF.contentWindow.__simHidden=true; }catch(e){} }

/* ---------------- archivos ---------------- */
function dl(name,text,type='text/plain'){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); }
function fileBase(){ return (JOB.name||'pieza').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 _-]/g,'').trim().replace(/\s+/g,'_')||'pieza'; }
function save(){ try{ localStorage.setItem('ct_cam_job',JSON.stringify(JOB)); }catch(e){} }
/* Un proyecto abierto o guardado no es de confianza: se copian solo los campos
   conocidos, con números y opciones válidas, antes de mostrarlo en la página. */
function cleanJob(j){
  const num=(v,d=0)=>{ v=Number(v); return Number.isFinite(v)?v:d; };
  const txt=(v,max=200)=>String(v??'').slice(0,max);
  const pick=(v,list,d)=>list.includes(v)?v:d;
  const id=v=>/^[\w-]{1,40}$/.test(v)?String(v):nid();
  const list=(v,max=2000)=>Array.isArray(v)?v.slice(0,max).filter(x=>x&&typeof x==='object'):[];
  const nums=(o,keys)=>{ const r={}; keys.forEach(k=>{ if(o[k]!=null) r[k]=num(o[k]); }); return r; };
  const st=j.stock||{};
  const deep=v=>Array.isArray(v)?v.map(deep):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>/^\w{1,20}$/.test(k)&&k!=='__proto__').map(([k,x])=>[k,deep(x)])):typeof v==='number'||typeof v==='boolean'?v:typeof v==='string'&&/^[\w-]{0,20}$/.test(v)?v:null;
  return {
    name:txt(j.name,80), progNo:Math.min(9999,Math.max(1,Math.round(num(j.progNo,1)))), mat:pick(j.mat,Object.keys(MATS),'al'),
    stock:{x:num(st.x,100),y:num(st.y,100),z:num(st.z,20),origin:pick(st.origin,['ll','c'],'ll'),vise:num(st.vise,10)},
    tools:list(j.tools,99).filter(t=>Object.hasOwn(TOOLTYPES,t.type)).map(t=>({t:num(t.t,1),type:t.type,...nums(t,['d','rpm','f','fp'])})),
    shapes:list(j.shapes).filter(s=>Object.hasOwn(SHAPE_N,s.type)&&(s.type!=='poly'||Array.isArray(s.pts))&&(s.type!=='chain'||Array.isArray(s.chain?.ents))).map(s=>{
      const o={id:id(s.id),name:txt(s.name),type:s.type,...nums(s,['x','y','w','h','r','cx','cy','d','x1','y1','x2','y2','dia','R','n','a0','nx','ny','dx','dy'])};
      if(s.type==='poly'){ o.closed=s.closed!==false; o.pts=s.pts.filter(Array.isArray).map(p=>[num(p[0]),num(p[1]),num(p[2])]); }
      if(s.type==='holes'){ o.mode=pick(s.mode,['list','bolt','grid'],'list'); o.list=txt(s.list,20000); }
      if(s.type==='chain') o.chain=deep(s.chain);
      return o; }),
    ops:list(j.ops,500).filter(o=>Object.hasOwn(OPDEF,o.type)).map(o=>{
      const r={id:id(o.id),type:o.type,on:o.on!==false,...nums(o,['tool','zEnd','step','so','allow','r','q'])};
      if(o.shape!=null) r.shape=/^[\w-]{1,40}$/.test(o.shape)?String(o.shape):'';
      if(o.side!=null) r.side=pick(o.side,['out','in','on'],'out');
      if(o.dir!=null) r.dir=pick(o.dir,['climb','conv'],'climb');
      if(o.cycle!=null) r.cycle=pick(o.cycle,['G81','G83','G73','G84'],'G81');
      if(o.lead!=null) r.lead=!!o.lead;
      if(Array.isArray(o.shapes)) r.shapes=o.shapes.filter(x=>/^[\w-]{1,40}$/.test(x)).map(String);
      return r; })
  };
}
function loadJob(j){ JOB=cleanJob(j); SEL={shape:null,op:null}; renderPane(); requestAnimationFrame(()=>{ fit(); regen(true); }); }
function importDXF(txt,name){
  let r; try{ r=parseDXF(txt); }catch(e){ toast('No se pudo leer el DXF'); return; }
  let n=0;
  r.chains.forEach(ch=>{ if(!ch.ents.length) return; JOB.shapes.push({id:nid(),name:`${name} ${++n}`,type:'chain',chain:ch.closed?orientCCW(ch):ch,dx:0,dy:0}); });
  r.circles.forEach(cc=>{ JOB.shapes.push({id:nid(),name:`Círculo Ø${+(cc[2]*2).toFixed(3)}`,type:'circle',cx:+cc[0].toFixed(4),cy:+cc[1].toFixed(4),d:+(cc[2]*2).toFixed(4)}); n++; });
  if(!n){ toast('El DXF no tiene líneas, arcos ni círculos'); return; }
  TAB='geo'; renderPane(); fit(); regen(); toast(`Se importaron ${n} elementos`);
}

/* ---------------- arranque ---------------- */
function init(){
  initCanvas();
  $$('.tabs button').forEach(b=>b.onclick=()=>{ TAB=b.dataset.tab; renderPane(); });
  $('#exSel').onchange=e=>{ const k=e.target.value; if(!k) return; if(JOB.ops.length&&!confirmReplace()) { e.target.value=''; return; } loadJob(EXAMPLES[k]()); TAB=k==='nuevo'?'geo':'ops'; renderPane(); e.target.value=''; toast(k==='nuevo'?'Proyecto nuevo':'Ejemplo cargado'); };
  $('#btnFit').onclick=fit; $('#showPath').onchange=draw; $('#showRapid').onchange=draw;
  $('#btnSim').onclick=openSim; $('#simClose').onclick=closeSim; document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeSim(); });
  $('#btnDl').onclick=()=>{ dl(`O${String(JOB.progNo).padStart(4,'0')}_${fileBase()}.nc`,CODE.replace(/\n/g,'\r\n')); toast('Programa descargado'); };
  $('#btnCopy').onclick=()=>{ (navigator.clipboard?navigator.clipboard.writeText(CODE):Promise.reject()).then(()=>toast('Programa copiado'),()=>{ const t=document.createElement('textarea'); t.value=CODE; document.body.appendChild(t); t.select(); try{document.execCommand('copy'); toast('Programa copiado');}catch(e){} t.remove(); }); };
  $('#btnSave').onclick=()=>{ dl(`${fileBase()}.cam.json`,JSON.stringify(JOB,null,1),'application/json'); toast('Proyecto guardado'); };
  $('#btnOpen').onclick=()=>$('#jobIn').click();
  $('#jobIn').onchange=e=>{ const f=e.target.files[0]; if(!f) return; f.text().then(t=>{ try{ const j=JSON.parse(t); if(!j.stock||!j.tools) throw 0; loadJob(j); toast('Proyecto abierto'); }catch(err){ toast('Ese archivo no es un proyecto del CAM'); } }); e.target.value=''; };
  $('#dxfIn').onchange=e=>{ const f=e.target.files[0]; if(!f) return; f.text().then(t=>importDXF(t,f.name.replace(/\.dxf$/i,''))); e.target.value=''; };
  let j=null; try{ j=JSON.parse(localStorage.getItem('ct_cam_job')||'null'); }catch(e){}
  loadJob(j&&j.stock&&j.tools?j:EXAMPLES.placa()); TAB=j?'mat':'ops'; renderPane();
}
function confirmReplace(){ try{ return window.confirm('¿Reemplazar el proyecto actual? Guarda antes si lo quieres conservar.'); }catch(e){ return true; } }
window.addEventListener('DOMContentLoaded',init);
window.__cam={get JOB(){return JOB;},get CODE(){return CODE;},get RES(){return RES;},get WARN(){return WARN;},loadJob,EXAMPLES,openSim,regen};

