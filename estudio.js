/* ================= Ritmo · exámenes =================
   Plan de estudio para la época de exámenes. Lo reparte y lo reorganiza el código, sin IA:
   - Cada asignatura tiene su examen (y su recuperación), sus temas y lo difícil que es.
   - Cada tema pide 1, 2 o 3 bloques según la dificultad. Al terminar cada grupo de 3 temas se repasa el
     grupo anterior (repaso espaciado). Al final, ejercicios tipo examen. El día antes, simulacro y repaso general.
   - Cada día dice qué toca. Lo marcas hecho o no hecho: lo que no haces vuelve a la bolsa y los días
     siguientes se recalculan solos, empezando por la asignatura que va más justa.
   - Se guarda en este dispositivo (ritmo-estudio). Nada se sube a ningún sitio. */
const Estudio=(()=>{
const KEY='ritmo-estudio',CODE='RITMO-EXAMENES:';
const COLS=['#FF3B30','#007AFF','#AF52DE','#34C759','#FF9500','#5856D6','#00B5A8','#FF2D55'];
const DIF=[[1,'Fácil'],[2,'Media'],[3,'Difícil']];
const KL={tema:'Estudiar',repaso:'Repaso',ejercicios:'Ejercicios',simulacro:'Simulacro'};
const blank=()=>({v:1,block:90,freeFrom:'',cap:{clase:1,finde:3,libre:5},days:{},subjects:[],done:{},dts:{},miss:{},frozen:{}});
const load=()=>{const s=LS.get(KEY,null);return s&&s.v?{...blank(),...s}:null};
let S=load(),ui={mode:'main',sid:null},pend=null;
const save=()=>{S.t=Date.now();LS.set(KEY,S);if(typeof Store!=='undefined'&&Store.saveEstudio)Store.saveEstudio(S)};
// guardar sin contar como cambio tuyo (fijar el plan del día al abrir): así un dispositivo atrasado no pisa al otro
const saveQuiet=()=>{LS.set(KEY,S);if(typeof Store!=='undefined'&&Store.saveEstudio)Store.saveEstudio(S)};
/* juntar lo de dos dispositivos: ajustes del más reciente; las marcas de hecho, una a una, gana la última que tocaste */
function merge(a,b){
  if(!a||!a.v)return b;if(!b||!b.v)return a;
  const A={...blank(),...a},B={...blank(),...b},base=(B.t||0)>(A.t||0)?B:A,t=today();
  const ts=(X,id)=>(X.dts&&X.dts[id])||(X.done&&X.done[id]?1:0),done={},dts={};
  for(const id of new Set([...Object.keys(A.done),...Object.keys(B.done),...Object.keys(A.dts),...Object.keys(B.dts)])){
    const ta=ts(A,id),tb=ts(B,id),W=ta===tb?(A.done[id]?A:B):ta>tb?A:B;
    if(W.done[id])done[id]=W.done[id];if(Math.max(ta,tb)>1)dts[id]=Math.max(ta,tb)}
  const frozen={};
  for(const k of new Set([...Object.keys(A.frozen),...Object.keys(B.frozen)])){
    const fa=A.frozen[k],fb=B.frozen[k];
    if(k<t){frozen[k]=[...new Set([...(fa||[]),...(fb||[])])];continue}
    // hoy: el plan fijado, sin lo que ya hiciste otro día (si falta algo, se vuelve a calcular)
    const f=(base.frozen[k]||fa||fb||[]),keep=f.filter(id=>!done[id]||done[id]===k);
    if(keep.length===f.length)frozen[k]=f;
  }
  const miss={};
  for(const k of new Set([...Object.keys(A.miss),...Object.keys(B.miss)]))miss[k]=[...new Set([...(A.miss[k]||[]),...(B.miss[k]||[])])].filter(id=>!done[id]);
  const other=base===A?B:A;
  return{...base,days:{...(other.days||{}),...(base.days||{})},win:{...(other.win||{}),...(base.win||{})},done,dts,frozen,miss,t:Math.max(A.t||0,B.t||0)};
}
const today=()=>ymd(sod(now));
const addK=(k,n)=>ymd(addDays(parseDate(k),n));
const fd=(k,long)=>{const d=parseDate(k);return long?`${DN[dow(d)].toLowerCase()} ${d.getDate()} de ${MES[d.getMonth()]}`:`${DS[dow(d)]} ${d.getDate()} ${MES[d.getMonth()].slice(0,3)}`};
const dayName=k=>{const t=today();return k===t?'Hoy':k===addK(t,1)?'Mañana':fd(k,true).replace(/^./,c=>c.toUpperCase())};
const daysBetween=(a,b)=>Math.round((parseDate(b)-parseDate(a))/864e5);
const bl=n=>`${n} ${n===1?'bloque':'bloques'}`;
const subj=id=>S.subjects.find(s=>s.id===id);
const short=s=>s.short||s.name;

/* ---------- qué pide cada asignatura ---------- */
const phase=s=>s.result==='recup'?'r':'a';
const examOf=s=>phase(s)==='r'?{date:s.recup||'',turno:s.recupTurno||'m'}:{date:s.exam||'',turno:s.turno||'m'};
const isActive=(s,t)=>!s.noExam&&s.result!=='ok'&&s.result!=='fin'&&!!examOf(s).date&&examOf(s).date>=t;
const askResult=(s,t)=>!s.noExam&&!(s.waitUntil&&s.waitUntil>t)&&(s.result===''||s.result==null||s.result==='recup')&&!!examOf(s).date&&examOf(s).date<t;
function work(s){
  const ph=phase(s),T=s.temas&&s.temas.length?s.temas:['Temario'],out=[];
  const base=ph==='r'?1:Math.max(1,Math.min(3,s.dif||2));
  const add=(k,label,kind)=>out.push({id:`${s.id}:${ph}:${k}`,sid:s.id,label,kind});
  const N=T.map(t=>{const m=String(t).match(/^(.*?)\s*\[(\d+(?:[.,]\d)?)\]\s*$/);return m?[m[1],Math.max(1,Math.min(9,Math.ceil(parseFloat(m[2].replace(',','.')))))]:[t,0]});
  const GS=S&&S.grp>3?S.grp:3,G=[];for(let i=0;i<T.length;i+=GS)G.push([i,Math.min(i+GS-1,T.length-1)]);
  const gl=([a,b])=>a===b?N[a][0]:`temas ${a+1} a ${b+1}`;
  G.forEach((g,gi)=>{
    for(let i=g[0];i<=g[1];i++){const per=ph==='r'?1:(N[i][1]||base);for(let j=0;j<per;j++)add(`t${i}.${j}`,(ph==='r'?'Repasar: ':'')+N[i][0]+(per>1?` (${j+1}/${per})`:''),'tema');}
    if(ph==='a'&&gi>0)add(`g${gi-1}`,'Repaso: '+gl(G[gi-1]),'repaso');
  });
  if(ph==='a')add(`g${G.length-1}`,'Repaso: '+gl(G[G.length-1]),'repaso');
  const ej=ph==='r'?2:(s.dif>=3?3:2);
  for(let j=0;j<ej;j++)add(`e${j}`,`Ejercicios tipo examen (${j+1}/${ej})`,'ejercicios');
  return out;
}
function fixed(s){
  const ph=phase(s),{date,turno}=examOf(s);if(!date)return[];
  const d1=addK(date,-1),busy=k=>S.subjects.some(o=>o!==s&&!o.noExam&&(examOf(o).date===k||S.vispera&&examOf(o).date===addK(k,1)));
  // el simulacro, en un día sin otro examen (ni su víspera, si la víspera es solo para esa asignatura)
  let ds=d1;for(let i=0;i<3&&busy(ds);i++)ds=addK(ds,-1);if(busy(ds))ds=d1;
  const out=[
    {id:`${s.id}:${ph}:sim`,sid:s.id,label:'Simulacro: un examen de otros años, con reloj',kind:'simulacro',date:ds},
    {id:`${s.id}:${ph}:gen`,sid:s.id,label:'Repaso general y dudas',kind:'repaso',date:d1}];
  if(turno==='t')out.push({id:`${s.id}:${ph}:hoy`,sid:s.id,label:'Repaso rápido antes del examen',kind:'repaso',date});
  return out;
}

/* ---------- cuántos bloques caben cada día ---------- */
function baseCap(k){
  if(S.days[k]!=null)return S.days[k];
  if(S.freeFrom&&k<S.freeFrom)return dow(parseDate(k))>=5?S.cap.finde:S.cap.clase;
  return S.cap.libre;
}
function dayCap(k,subs){
  let c=baseCap(k);const ex=subs.filter(s=>examOf(s).date===k);
  if(ex.length){const m=ex.some(s=>examOf(s).turno!=='t'),t=ex.some(s=>examOf(s).turno==='t');c=Math.min(c,m&&!t?2:1)}
  return c;
}

/* ---------- el reparto ----------
   Cada día se llena lo justo para ir a ritmo constante hasta cada examen. Cada hueco se lo lleva la asignatura
   que más ritmo necesita (lo que le queda entre lo que cabe hasta 4 días antes de su examen). Si alguna va sin
   margen (contando también las que tienen examen antes), va primero. Como mucho la mitad del día para la misma
   asignatura, salvo que vaya justa. */
function plan(opt={}){
  const t=today(),subs=S.subjects.filter(s=>isActive(s,t)),items=new Map(),fx={},dl={},dlb={};
  for(const s of S.subjects){work(s).forEach(i=>items.set(i.id,i));fixed(s).forEach(i=>items.set(i.id,i))}
  for(const s of subs){
    fixed(s).forEach(i=>{if(i.date>=t&&!S.done[i.id])(fx[i.date]=fx[i.date]||[]).push(i.id)});
    dl[s.id]=addK(examOf(s).date,-1);dlb[s.id]=addK(examOf(s).date,-4);
    for(let d=3;d>=1;d--){const k=addK(examOf(s).date,-d);for(let j=0;j<5;j++)items.set(`${s.id}:${phase(s)}:x${k}.${j}`,{id:`${s.id}:${phase(s)}:x${k}.${j}`,sid:s.id,label:'Repaso libre: lo que peor lleves',kind:'repaso',date:k})}
  }
  const missT=new Set(S.miss[t]||[]);
  const frozen=!opt.refresh&&S.frozen[t]?S.frozen[t].filter(id=>items.has(id)):null;
  const taken=new Set(frozen?frozen.filter(id=>!missT.has(id)):[]);
  const pool={},rem={};
  for(const s of subs){pool[s.id]=work(s).filter(i=>!S.done[i.id]&&!taken.has(i.id)).map(i=>i.id);rem[s.id]=pool[s.id].length}
  const last=subs.reduce((m,s)=>examOf(s).date>m?examOf(s).date:m,t),days=[];
  for(let k=t;k<=last;k=addK(k,1))days.push(k);
  const out={},cap={};
  for(const k of days){
    if(k===t&&frozen){out[k]=frozen;cap[k]=0;continue}
    const base=k===t?[...new Set([...Object.keys(S.done).filter(id=>S.done[id]===t&&items.has(id)),...(fx[k]||[])])]:[...(fx[k]||[])];
    out[k]=base;cap[k]=Math.max(0,dayCap(k,subs)-base.length);
  }
  // con la víspera reservada, ese día solo cuenta para la asignatura que tiene examen al día siguiente
  const eveOf={};if(S.vispera)for(const k of days){const e=subs.filter(o=>examOf(o).date===addK(k,1)).map(o=>o.id);if(e.length)eveOf[k]=e}
  const capSum=(a,b,s)=>{let n=0;for(const k of days)if(k>=a&&k<=b&&!(s&&eveOf[k]&&!eveOf[k].includes(s.id)))n+=cap[k];return n};
  // ritmo constante: cada día se llena solo lo que hace falta para llegar a todos los exámenes con 3 días de
  // margen (+15 %), así el estudio se reparte hasta cada examen en vez de amontonarse al principio
  const end=(s,k)=>dlb[s.id]<k?dl[s.id]:dlb[s.id];
  const util=k=>{let u=0;for(const s of subs){if(k>dl[s.id])continue;
    const need=subs.filter(o=>k<=dl[o.id]&&dl[o.id]<=dl[s.id]).reduce((a,o)=>a+rem[o.id],0),room=capSum(k,end(s,k),s);
    if(need>0)u=Math.max(u,room?need/room:9)}return u};
  for(const k of days){
    if(k===t&&frozen)continue;
    const eve=S.vispera?subs.filter(s=>examOf(s).date===addK(k,1)):[];
    let n=cap[k];const cnt={},maxPer=Math.max(1,Math.ceil(cap[k]/2)),list=[],lim=Math.ceil(cap[k]*Math.min(1,util(k)*1.15));
    const takeable=s=>pool[s.id].some(id=>!(k===t&&missT.has(id)));
    while(n>0){
      const C=subs.filter(s=>rem[s.id]>0&&k<=dl[s.id]&&takeable(s)&&(!eve.length||eve.includes(s)));if(!C.length)break;
      const next=addK(k,1);let pick=null,pl=Infinity;
      for(const s of C){const need=C.filter(o=>dl[o.id]<=dl[s.id]).reduce((a,o)=>a+rem[o.id],0),lax=n+capSum(next,dl[s.id],s)-need;if(lax<pl){pl=lax;pick=s}}
      if(pl<=n){ // va sin margen: dentro de ese grupo se puede mezclar, siempre que las que tienen el examen antes
        // sigan llegando a tiempo. Si no se puede, primero la que tiene el examen antes.
        const g=C.filter(o=>dl[o.id]<=dl[pick.id]).sort((a,b)=>dl[a.id].localeCompare(dl[b.id])||rem[b.id]-rem[a.id]);
        const ok=x=>C.every(e=>!(dl[e.id]<dl[x.id])||C.filter(o=>dl[o.id]<=dl[e.id]).reduce((a,o)=>a+rem[o.id],0)<=n-1+capSum(next,dl[e.id],e));
        let best=-1,bp=null;
        for(const s of g){if((cnt[s.id]||0)>=maxPer||!ok(s))continue;const r=rem[s.id]/Math.max(1,n+capSum(next,dl[s.id],s));if(r>best){best=r;bp=s}}
        pick=bp||g[0];
      }else{ // hay margen: manda el ritmo que necesita cada una
        if(list.length>=lim)break;
        let best=-1;pick=null;
        for(const s of C){if((cnt[s.id]||0)>=maxPer)continue;
          const room=n+capSum(next,end(s,k),s),r=rem[s.id]/Math.max(1,room)-(cnt[s.id]||0)*.01;
          if(r>best){best=r;pick=s}}
        if(!pick)pick=C.sort((a,b)=>(cnt[a.id]||0)-(cnt[b.id]||0))[0];
      }
      const i=pool[pick.id].findIndex(id=>!(k===t&&missT.has(id)));
      list.push(pool[pick.id].splice(i,1)[0]);rem[pick.id]--;cnt[pick.id]=(cnt[pick.id]||0)+1;n--;
    }
    // orden del día: por asignatura, como salen
    const ord=[...new Set(list.map(id=>items.get(id).sid))];
    out[k]=[...out[k],...ord.flatMap(sid=>list.filter(id=>items.get(id).sid===sid))];
    // los 3 días antes de un examen, si sobra hueco: repaso libre de esa asignatura
    const near=eve.length?eve:subs.filter(s=>k<examOf(s).date&&k>=addK(examOf(s).date,-3)),want=eve.length?dayCap(k,subs):Math.ceil(dayCap(k,subs)*.6);
    for(let j=0;near.length&&out[k].length<want&&j<5;j++){const s=near[j%near.length],id=`${s.id}:${phase(s)}:x${k}.${j}`;if(!out[k].includes(id))out[k].push(id)}
  }
  if(!frozen&&out[t])out[t]=[...out[t],...[...missT].filter(id=>items.has(id)&&!out[t].includes(id))];
  // cómo va cada una
  const st={};
  for(const s of S.subjects){
    const w=[...work(s),...fixed(s)],done=w.filter(i=>S.done[i.id]).length;
    if(!isActive(s,t)){st[s.id]={total:w.length,done};continue}
    const need=subs.filter(o=>dl[o.id]<=dl[s.id]).reduce((a,o)=>a+work(o).filter(i=>!S.done[i.id]).length,0);
    const room=capSum(t,dl[s.id])+(frozen?frozen.filter(id=>!S.done[id]&&!missT.has(id)&&!items.get(id).date).length:0);
    const lax=room-need,left=rem[s.id];
    st[s.id]={total:w.length,done,lax,room,left,level:left>0||lax<0?'tarde':lax<Math.max(3,room*.15)?'justo':'bien'};
  }
  return{days:out,items,st,subs};
}

/* plan de hoy fijado: lo que ves por la mañana no cambia a lo largo del día */
function ensureToday(){
  if(!S)return null;const t=today();
  if(!S.frozen[t]){const p=plan();S.frozen[t]=p.days[t]||[];saveQuiet();return p}
  return plan();
}
function refreshToday(){const t=today();delete S.frozen[t];const p=plan({refresh:true});S.frozen[t]=p.days[t]||[];save()}

/* ---------- importar (código o enlace) ---------- */
const enc=o=>btoa(unescape(encodeURIComponent(JSON.stringify(o))));
function decode(str){
  let s=String(str||'').trim();const i=s.indexOf(CODE);if(i>=0)s=s.slice(i+CODE.length);
  const h=s.indexOf('#examenes=');if(h>=0)s=s.slice(h+10);
  // fuera espacios, saltos y caracteres invisibles que cuelan algunos teclados al pegar
  s=s.replace(/[^A-Za-z0-9+/=_-]/g,'').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';
  try{const o=JSON.parse(decodeURIComponent(escape(atob(s))));if(!o||!Array.isArray(o.subjects))return null;return o}catch(e){return null}
}
function adopt(o){
  const old=S||blank();
  S={...blank(),...o,done:old.done,miss:old.miss,frozen:{}};
  S.subjects=S.subjects.map((s,i)=>({id:s.id||'s'+(i+1),name:s.name||'Asignatura',short:s.short||'',color:s.color||COLS[i%COLS.length],exam:s.exam||'',turno:s.turno||'m',recup:s.recup||'',recupTurno:s.recupTurno||'m',dif:s.dif||2,temas:Array.isArray(s.temas)?s.temas:[],noExam:!!s.noExam,result:s.result||''}));
  save();
}
function fromHash(){
  const h=location.hash||'';if(!h.startsWith('#examenes='))return;
  const o=decode(h.slice(10));history.replaceState(null,'',location.pathname+location.search);
  if(!o)return;if(!S||!S.subjects.length){adopt(o);view.tab='estudio'}else{pend=o;view.tab='estudio'}
}

/* ---------- pantallas ---------- */
const segE=(act,opts,v)=>`<div class="seg" role="group">${opts.map(([val,l])=>`<button type="button" data-es="${act}" data-v="${esc(String(val))}" aria-pressed="${String(val)===String(v)}">${l}</button>`).join('')}</div>`;
const stpE=(key,v,mn,mx,f)=>`<div class="stp"><button type="button" data-es="stp" data-k="${key}" data-d="-1" data-min="${mn}" data-max="${mx}" aria-label="Menos">−</button><output>${f?f(v):v}</output><button type="button" data-es="stp" data-k="${key}" data-d="1" data-min="${mn}" data-max="${mx}" aria-label="Más">+</button></div>`;
const TICK='<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const itemOf=(p,id)=>p.items.get(id)||(/:x\d{4}-\d\d-\d\d\./.test(id)?{id,sid:id.split(':')[0],label:'Repaso libre: lo que peor lleves',kind:'repaso'}:null);
function itemRow(p,id,mode,day){
  const it=itemOf(p,id);if(!it)return'';const s=subj(it.sid)||{},t=day||today();
  const done=!!S.done[id],miss=(S.miss[t]||[]).includes(id)&&!done;
  return`<div class="nrow es-it${done?' done':''}${miss?' miss':''}" style="--k:${esc(s.color||'#007AFF')}">
    <button class="tick" data-es="tick" data-id="${esc(id)}"${day?` data-k="${esc(day)}"`:''} role="checkbox" aria-checked="${done}" aria-label="Hecho">${TICK}</button>
    <span class="tx"><small class="es-k">${esc(short(s))} · ${KL[it.kind]||''}</small>${esc(it.label)}${miss?'<small class="bell">No hecho: pasa a otro día</small>':''}</span>
    ${mode==='today'&&!done?`<button class="del es-no" data-es="miss" data-id="${esc(id)}" aria-pressed="${miss}">${miss?"Deshacer":"No lo hice"}</button>`:''}</div>`;
}
function statusLine(s,x){
  const ex=examOf(s),dd=daysBetween(today(),ex.date);
  if(!x||x.level==null)return'';
  const txt=x.level==='bien'?`Vas bien: te sobran ${bl(x.lax)} de margen`:x.level==='justo'?`Vas justo: ${x.lax>0?`solo ${bl(x.lax)} de margen`:'sin margen'}`
    :`Vas tarde: ${x.left>0?`no caben ${bl(x.left)}`:`faltan ${bl(-x.lax)}`}. Sube horas o quita algún tema`;
  return`<span class="es-st" data-l="${x.level}">${txt}</span><small>${dd===0?'Examen hoy':dd===1?'Examen mañana':`Examen en ${dd} días`} · ${fd(ex.date)} por la ${ex.turno==='t'?'tarde':'mañana'}${phase(s)==='r'?' (recuperación)':''}</small>`;
}
function hero(p){
  const t=today(),nx=p.subs.map(s=>({s,d:examOf(s).date})).sort((a,b)=>a.d.localeCompare(b.d));
  let sum=S.subjects.length?'No te queda ningún examen en el plan.':'Añade tus asignaturas y sus exámenes: Ritmo te reparte el estudio de cada día.';
  if(nx.length){const d0=nx[0].d,same=nx.filter(x=>x.d===d0).map(x=>short(x.s)),n=daysBetween(t,d0);
    sum=`${n===0?'Hoy':n===1?'Mañana':`En ${n} días`}: ${same.join(' y ')} (${fd(d0)}). Te quedan ${nx.length} ${nx.length===1?'examen':'exámenes'}.`}
  return`<header class="hero" style="padding-top:8px"><h1 class="h2">Exámenes</h1><p class="sum">${esc(sum)}</p></header>`;
}
function viewMain(){
  const p=ensureToday(),t=today(),T=p.days[t]||[],nd=T.filter(id=>S.done[id]).length;
  const asks=S.subjects.filter(s=>askResult(s,t));
  const mins=S.block||90;
  const askCards=asks.map(s=>`<section class="card es-ask" style="--k:${esc(s.color)}"><b>¿Qué tal ${esc(short(s))}?</b><span>${phase(s)==='r'?'Era la recuperación.':'El examen fue el '+fd(examOf(s).date)+'.'}</span>
    <div class="es-btns"><button class="cta" data-es="res" data-id="${esc(s.id)}" data-v="ok">Aprobada</button>${phase(s)==='a'&&s.recup?`<button class="cta ghost" data-es="res" data-id="${esc(s.id)}" data-v="recup">A la recuperación (${fd(s.recup)})</button>`:`<button class="cta ghost" data-es="res" data-id="${esc(s.id)}" data-v="fin">Suspensa</button>`}<button class="cta ghost" data-es="res" data-id="${esc(s.id)}" data-v="wait">Aún no lo sé</button></div></section>`).join('');
  const pendCard=pend?`<section class="card es-ask"><b>Tienes un plan nuevo en el enlace</b><span>Cambia tus asignaturas y fechas por las del enlace. Lo que ya has marcado como hecho se queda.</span><div class="es-btns"><button class="cta" data-es="adopt">Usar el plan nuevo</button><button class="cta ghost" data-es="nopend">Dejar el mío</button></div></section>`:'';
  const yest=addK(t,-1),Y=(S.frozen[yest]||[]).filter(id=>p.items.has(id)),yLeft=Y.filter(id=>!S.done[id]).length;
  const capT=baseCap(t);
  const todayCard=`<section class="card"><div class="es-h"><h3>${dayName(t)}</h3><span>${T.length?`${nd} de ${T.length} hechos`:''}</span></div>
    ${T.length?`<div class="bar" style="--c:var(--accent)"><i style="width:${Math.round(nd/T.length*100)}%"></i></div>`:''}
    ${yLeft?`<p class="es-note">Ayer te quedaron ${bl(yLeft)}: ya están repartidos en los próximos días.</p>`:''}
    <div class="dnotes">${T.length?T.map(id=>itemRow(p,id,'today')).join(''):`<p class="es-note">${p.subs.length?'Hoy no toca estudiar. Descansa.':'Nada que estudiar.'}</p>`}</div>
    ${T.length&&nd===T.length?`<p class="es-note"><b>¡Hecho por hoy!</b> Si te apetece, adelanta uno más.</p>`:''}
    <div class="row es-cap"><span class="lab">Hoy puedo estudiar<small>Bloques de ${hm(mins)}. Si lo cambias, se rehace el día.</small></span>${stpE('today',capT,0,10,v=>bl(v))}</div>
    <div class="es-btns">${p.subs.length?`<button class="addrow" data-es="more">+ Adelantar uno más</button>`:''}</div></section>`;
  const stats=(()=>{let pl=0,dn=0;for(let i=1;i<=7;i++){const k=addK(t,-i);(S.frozen[k]||[]).forEach(id=>{pl++;if(S.done[id])dn++})}
    return pl?`<p class="es-note">Últimos 7 días: has hecho ${dn} de los ${pl} bloques que tocaban.</p>`:''})();
  const how=`<section class="card"><div class="es-h"><h3>Cómo vas</h3>${pastDays().length?'<button class="es-link" data-es="all">Lo que ya has hecho</button>':''}</div>${stats}<div class="es-subs">${S.subjects.filter(s=>!s.noExam).map(s=>{const x=p.st[s.id]||{total:0,done:0};
    const fin=s.result==='ok'?'Aprobada 🎉':s.result==='fin'?'Suspensa':askResult(s,t)?'Examen hecho':'';
    return`<button class="es-sub" data-es="edit" data-id="${esc(s.id)}" style="--k:${esc(s.color)}"><span class="es-nm">${esc(s.name)}</span>${fin?`<small>${fin}</small>`:statusLine(s,x)}<span class="bar" style="--c:${esc(s.color)}"><i style="width:${x.total?Math.round(x.done/x.total*100):0}%"></i></span><small>${x.done} de ${x.total} bloques hechos</small></button>`}).join('')}</div></section>`;
  const next=[];for(let i=1;i<=6;i++){const k=addK(t,i),L=p.days[k];if(L===undefined)break;next.push(k)}
  const nextCard=next.length?`<section class="card"><div class="es-h"><h3>Próximos días</h3><button class="es-link" data-es="all">Ver todo</button></div><div class="nlist">${next.map(k=>dayBlock(p,k)).join('')}</div></section>`:'';
  const cal=calCard();
  const tools=`<section class="grp"><h4>Ajustes del plan</h4><div class="list">
    <button class="row link" data-es="subjects"><span class="lab">Asignaturas, fechas y temas</span><span class="val">${S.subjects.length}</span></button>
    <button class="row link" data-es="settings"><span class="lab">Horas de estudio</span><span class="val">${hm(mins)} por bloque</span></button>
    <button class="row link" data-es="export"><span class="lab">Copiar cómo voy<small>Para pegárselo a Claude o a tu IA y que te comente</small></span></button></div></section>`;
  return`${hero(p)}${pendCard}${askCards}<div class="es">${todayCard}${how}${nextCard}${cal}${tools}</div>`;
}
function dayBlock(p,k){
  const L=p.days[k]||[],c=baseCap(k),ex=S.subjects.filter(s=>!s.noExam&&examOf(s).date===k);
  return`<div class="nday"><h4 class="es-dh"><span>${dayName(k)}</span><label class="es-sel">${ex.length?'':'<span>puedo</span>'}<select data-esday="${k}" aria-label="Bloques ese día">${[...Array(11)].map((_,i)=>`<option value="${i}"${i===c?' selected':''}>${bl(i)}</option>`).join('')}</select></label></h4>
    ${ex.map(s=>`<div class="nrow" style="--k:var(--c-examen)"><span class="kk">Examen</span><span class="tx">${esc(s.name)} · ${examOf(s).turno==='t'?'tarde':'mañana'}</span></div>`).join('')}
    <div class="dnotes">${L.length?L.map(id=>itemRow(p,id,'next')).join(''):ex.length?'':'<p class="es-note">Descanso</p>'}</div></div>`;
}
function calCard(){
  const rows=[];S.subjects.forEach(s=>{if(s.exam)rows.push([s.exam,s.turno,s,'']);if(s.recup)rows.push([s.recup,s.recupTurno,s,'Recuperación'])});
  rows.sort((a,b)=>a[0].localeCompare(b[0])||(a[1]==='t')-(b[1]==='t'));
  if(!rows.length)return'';const t=today();
  return`<section class="card"><div class="es-h"><h3>Calendario de exámenes</h3></div><div class="es-cal">${rows.map(([d,tu,s,r])=>`<div class="es-cr${d<t?' past':''}${s.noExam?' off':''}" style="--k:${esc(s.color)}"><span class="es-d">${fd(d)}<small>${tu==='t'?'tarde':'mañana'}</small></span><span class="es-n">${esc(s.name)}${r||s.noExam?`<small>${[r,s.noExam?'sin examen (evaluación continua)':''].filter(Boolean).join(' · ')}</small>`:''}</span></div>`).join('')}</div></section>`;
}
/* días anteriores: lo que tocaba y lo que hiciste (puedes marcar lo que se te olvidó) */
function pastDays(){const t=today(),ks=new Set(Object.keys(S.frozen).filter(k=>k<t));Object.values(S.done).forEach(k=>{if(typeof k==='string'&&k<t)ks.add(k)});return[...ks].sort()}
function pastIds(k){return[...new Set([...(S.frozen[k]||[]),...Object.keys(S.done).filter(id=>S.done[id]===k)])]}
function pastBlock(p,k){
  const L=pastIds(k).filter(id=>itemOf(p,id)),nd=L.filter(id=>S.done[id]).length;if(!L.length)return'';
  return`<div class="nday"><h4 class="es-dh"><span>${k===addK(today(),-1)?'Ayer':fd(k,true).replace(/^./,c=>c.toUpperCase())}</span><span class="es-pd">${nd} de ${L.length} hechos</span></h4>
    <div class="dnotes">${L.map(id=>itemRow(p,id,'past',k)).join('')}</div></div>`;
}
function viewAll(){
  const p=ensureToday(),t=today(),ks=Object.keys(p.days).filter(k=>k>t).sort(),ps=pastDays();
  const tot=ps.reduce((a,k)=>a+pastIds(k).filter(id=>S.done[id]).length,0);
  return`<header class="hero" style="padding-top:8px"><button class="es-back" data-es="main">‹ Exámenes</button><h1 class="h2">Todo el plan</h1><p class="sum">Lo que ya has hecho y lo que queda hasta el último examen. Cambia los bloques de cualquier día y el resto se reorganiza.</p></header>
    ${ps.length?`<section class="card"><div class="es-h"><h3>Días anteriores</h3><span>${bl(tot)} hechos</span></div><p class="es-note">Si se te olvidó marcar algo, márcalo aquí.</p><div class="nlist">${[...ps].reverse().map(k=>pastBlock(p,k)).join('')}</div></section>`:''}
    <section class="card"><div class="es-h"><h3>Desde hoy</h3></div><div class="nlist">${dayBlock(p,t)}${ks.map(k=>dayBlock(p,k)).join('')}</div></section>`;
}
function viewSubjects(){
  return`<header class="hero" style="padding-top:8px"><button class="es-back" data-es="main">‹ Exámenes</button><h1 class="h2">Asignaturas</h1><p class="sum">Toca una para cambiar sus fechas, su dificultad o sus temas.</p></header>
    <section class="grp"><div class="list">${S.subjects.map(s=>`<button class="row link" data-es="edit" data-id="${esc(s.id)}"><span class="es-dot" style="--k:${esc(s.color)}"></span><span class="lab">${esc(s.name)}<small>${s.noExam?'Sin examen':`${s.exam?fd(s.exam):'Sin fecha'} · ${(s.temas||[]).length} temas · ${(DIF.find(d=>d[0]===s.dif)||DIF[1])[1]}`}</small></span></button>`).join('')}
    <button class="addrow" data-es="add">+ Añadir asignatura</button></div></section>
    <section class="grp"><h4>Copiar o cargar el plan</h4><div class="list"><button class="row link" data-es="copycode"><span class="lab">Copiar código del plan<small>Para pasarlo a otro dispositivo</small></span></button>
    <div class="row"><input type="text" id="esCode" placeholder="Pega aquí un código del plan" autocomplete="off" aria-label="Código del plan"></div><button class="addrow" data-es="paste">Cargar este código</button></div></section>`;
}
function viewEdit(){
  const s=subj(ui.sid);if(!s){ui.mode='subjects';return viewSubjects()}
  const di=`<input type="date" class="es-date" id="esExam" value="${esc(s.exam)}">`,dr=`<input type="date" class="es-date" id="esRecup" value="${esc(s.recup)}">`;
  return`<header class="hero" style="padding-top:8px"><button class="es-back" data-es="subjects">‹ Asignaturas</button><h1 class="h2">${esc(s.name||'Asignatura')}</h1></header>
    <section class="grp"><div class="list">
      <div class="row"><input type="text" id="esName" value="${esc(s.name)}" placeholder="Nombre" aria-label="Nombre"></div>
      <div class="row"><input type="text" id="esShort" value="${esc(s.short)}" placeholder="Nombre corto (opcional)" aria-label="Nombre corto"></div>
      <div class="row"><span class="lab">No tengo examen<small>La apruebo por evaluación continua: no entra en el plan</small></span><label class="sw"><input type="checkbox" id="esNo"${s.noExam?' checked':''}><span></span></label></div></div></section>
    <section class="grp"><h4>Examen</h4><div class="list">
      <div class="row"><span class="lab">Día</span>${di}</div>
      <div class="row"><span class="lab">Turno</span>${segE('turno',[['m','Mañana'],['t','Tarde']],s.turno)}</div>
      <div class="row"><span class="lab">Recuperación</span>${dr}</div>
      <div class="row"><span class="lab">Turno</span>${segE('rturno',[['m','Mañana'],['t','Tarde']],s.recupTurno)}</div>
      ${s.result?`<div class="row"><span class="lab">Resultado<small>${s.result==='ok'?'Aprobada':s.result==='recup'?'Va a la recuperación':s.result==='fin'?'Suspensa':''}</small></span><button class="es-link" data-es="res" data-id="${esc(s.id)}" data-v="">Quitar</button></div>`:''}</div></section>
    <section class="grp"><h4>Dificultad</h4><div class="list"><div class="row">${segE('dif',DIF,s.dif)}</div></div><p class="foot">Fácil: 1 bloque por tema · Media: 2 · Difícil: 3. Más ejercicios tipo examen si es difícil. Un tema con [n] al final usa n bloques.</p></section>
    <section class="grp"><h4>Temas, en el orden en que los vas a estudiar</h4><div class="list"><textarea id="esTemas" rows="8" class="es-ta" placeholder="Un tema por línea. Añade [n] al final para fijar sus bloques, p. ej. Integrales [4]">${esc((s.temas||[]).join('\n'))}</textarea></div><p class="foot">Lo ya hecho se guarda por posición: si cambias un nombre no pasa nada; si cambias el orden, mueve también lo hecho.</p></section>
    <button class="cta" data-es="savesub">Guardar</button>
    <button class="cta ghost es-del" data-es="delsub">Quitar asignatura</button>`;
}
function viewSettings(){
  return`<header class="hero" style="padding-top:8px"><button class="es-back" data-es="main">‹ Exámenes</button><h1 class="h2">Horas de estudio</h1><p class="sum">Cuánto estudias cada día. Para un día concreto, cámbialo en «Todo el plan».</p></header>
    <section class="grp"><div class="list">
      <div class="row"><span class="lab">Cada bloque dura</span>${segE('block',[[50,'50 min'],[60,'1 h'],[70,'1 h 10'],[90,'1 h 30']],S.block)}</div></div><p class="foot">Entre bloque y bloque, descansa 10-15 minutos.</p></section>
    <section class="grp"><h4>Con clases</h4><div class="list">
      <div class="row"><span class="lab">Hasta el</span><input type="date" class="es-date" id="esFree" value="${esc(S.freeFrom?addK(S.freeFrom,-1):'')}"></div>
      <div class="row"><span class="lab">Entre semana</span>${stpE('clase',S.cap.clase,0,6,bl)}</div>
      <div class="row"><span class="lab">Sábado y domingo</span>${stpE('finde',S.cap.finde,0,8,bl)}</div></div></section>
    <section class="grp"><h4>Sin clases</h4><div class="list"><div class="row"><span class="lab">Cada día</span>${stpE('libre',S.cap.libre,0,10,bl)}</div></div>
      <p class="foot">${hm(S.cap.libre*S.block)} de estudio al día.</p></section>
    <section class="grp"><h4>Tu horario de estudio</h4><div class="list">
      <div class="row"><span class="lab">Ponerlo en Hoy y Semana</span><label class="sw"><input type="checkbox" id="esHor"${S.horario&&S.horario.on!==false?' checked':''}><span></span></label></div>
      ${S.horario&&S.horario.on!==false?[['m','Mañana'],['t','Tarde'],['n','Noche, si hace falta']].map(([k,l])=>{const h={...HOR0,...S.horario}[k];return`<div class="row"><span class="lab">${l}</span><input type="time" class="es-date" data-hor="${k}0" value="${esc(h[0])}"> – <input type="time" class="es-date" data-hor="${k}1" value="${esc(h[1])}"></div>`}).join(''):''}
      </div><p class="foot">Los días sin clase, cada bloque sale a su hora con la asignatura y el tema, con ${(S.horario&&S.horario.rest)||15} min de descanso entre bloques. La noche solo se usa si ese día no cabe todo en mañana y tarde.</p></section>
    <section class="grp"><h4>Repasos</h4><div class="list"><div class="row"><span class="lab">Repasar cada</span>${segE('grp',[[3,'3 temas'],[6,'6 temas']],S.grp>3?6:3)}</div></div>
      <p class="foot">Cada 6 temas libera tiempo cuando hay mucho temario; cada repaso abarca más.</p></section>
    <section class="grp"><h4>Víspera de un examen</h4><div class="list"><div class="row"><span class="lab">Solo esa asignatura</span><label class="sw"><input type="checkbox" id="esEve"${S.vispera?' checked':''}><span></span></label></div></div>
      <p class="foot">El día antes de cada examen no te pone bloques de otras asignaturas.</p></section>
    <button class="cta" data-es="main">Hecho</button>`;
}
function viewEmpty(){
  return`<header class="hero" style="padding-top:8px"><h1 class="h2">Exámenes</h1><p class="sum">Pon tus exámenes y tus temas, y Ritmo te dice qué estudiar cada día. Lo marcas hecho o no, y el resto se reorganiza solo.</p></header>
    ${pend?`<section class="card es-ask"><b>Tienes un plan en el enlace</b><div class="es-btns"><button class="cta" data-es="adopt">Usarlo</button></div></section>`:''}
    <section class="grp"><div class="list"><button class="addrow" data-es="start">+ Empezar mi plan</button></div></section>
    <section class="grp"><h4>¿Te han pasado un código?</h4><div class="list"><div class="row"><input type="text" id="esCode" placeholder="Pega aquí el código del plan" autocomplete="off" aria-label="Código del plan"></div><button class="addrow" data-es="paste">Cargar este código</button></div></section>`;
}
function viewTab(){
  if(!S||!S.subjects.length&&ui.mode==='main')return viewEmpty();
  return ui.mode==='all'?viewAll():ui.mode==='subjects'?viewSubjects():ui.mode==='edit'?viewEdit():ui.mode==='settings'?viewSettings():viewMain();
}
/* tarjeta pequeña para la pestaña Hoy */
function card(){
  if(!S||!S.subjects.length)return'';const t=today(),p=ensureToday(),T=p.days[t]||[];
  if(!p.subs.length&&!S.subjects.some(s=>askResult(s,t)))return'';
  const nd=T.filter(id=>S.done[id]).length,pend_=T.filter(id=>!S.done[id]&&!(S.miss[t]||[]).includes(id));
  return`<section class="card es-mini"><div class="es-h"><h3>Estudio de hoy</h3><button class="es-link" data-es="go">${T.length?`${nd} de ${T.length} · `:''}Ver plan</button></div>
    ${pend_.length?`<div class="dnotes">${pend_.slice(0,3).map(id=>itemRow(p,id,'mini')).join('')}</div>${pend_.length>3?`<p class="es-note">y ${pend_.length-3} más</p>`:''}`:`<p class="es-note">${T.length?'¡Hecho por hoy!':'Hoy no toca estudiar.'}</p>`}</section>`;
}

/* ---------- horario con horas: lo usa la app para poner cada bloque a su hora en Hoy y Semana ---------- */
const HOR0={on:true,m:['09:00','13:00'],t:['16:00','20:00'],n:['21:30','01:00'],rest:15};
let pcache=null;
function cachedPlan(){const k=(S&&S.t)+'|'+today();if(pcache&&pcache.k===k)return pcache.p;const p=ensureToday();pcache={k:(S&&S.t)+'|'+today(),p};return p}
function dayInfo(k){
  if(!S||!S.horario||S.horario.on===false||!S.subjects.length)return null;
  const t=today();if(S.freeFrom&&k<S.freeFrom)return null;
  const p=cachedPlan(),ex=k<t?S.subjects.filter(s=>!s.noExam&&examOf(s).date===k):p.subs.filter(s=>examOf(s).date===k),ids=k<t?pastIds(k).filter(id=>itemOf(p,id)):(p.days[k]||[]);
  if(k<t&&!ids.length&&!ex.length)return null;
  if(!ids.length&&!ex.length){const last=p.subs.reduce((m,s)=>examOf(s).date>m?examOf(s).date:m,'');return k<=last?{off:true}:null}
  const items=ids.map(id=>{const it=itemOf(p,id),s=subj(it.sid)||{};return{id,sid:it.sid,label:it.label,kind:KL[it.kind]||'',short:short(s),done:!!S.done[id]}});
  return{items,exams:ex.map(s=>({name:short(s),sid:s.id,turno:examOf(s).turno})),win:(S.win||{})[k]||'mt',h:{...HOR0,...S.horario},block:S.block||90};
}

/* ---------- resumen para pegar en Claude o en la IA local ---------- */
function summary(){
  const p=ensureToday(),t=today(),L=[`Mi plan de exámenes (Ritmo), ${fd(t,true)}. Bloques de ${hm(S.block)}.`];
  for(const s of S.subjects){const x=p.st[s.id]||{};
    if(s.noExam){L.push(`- ${s.name}: sin examen.`);continue}
    const ex=examOf(s);let st=s.result==='ok'?'aprobada':s.result==='fin'?'suspensa':x.level==='bien'?`va bien (${x.lax} bloques de margen)`:x.level==='justo'?`va justa (${x.lax} de margen)`:x.level==='tarde'?'va tarde':'examen hecho';
    L.push(`- ${s.name}: examen ${ex.date?fd(ex.date):'sin fecha'}${phase(s)==='r'?' (recuperación)':''}, dificultad ${(DIF.find(d=>d[0]===s.dif)||DIF[1])[1].toLowerCase()}, ${(s.temas||[]).length} temas. Hechos ${x.done} de ${x.total} bloques; ${st}.`)}
  const T=p.days[t]||[];L.push(`Hoy: ${T.map(id=>{const i=p.items.get(id);return`${short(subj(i.sid))}: ${i.label}${S.done[id]?' (hecho)':''}`}).join('; ')||'nada'}.`);
  let pl=0,dn=0;for(let i=1;i<=7;i++)(S.frozen[addK(t,-i)]||[]).forEach(id=>{pl++;if(S.done[id])dn++});
  if(pl)L.push(`Últimos 7 días: ${dn} de ${pl} bloques hechos.`);
  return L.join('\n');
}

/* ---------- acciones ---------- */
function refresh(){render()}
function click(t){
  const a=t.dataset&&t.dataset.es;if(!a)return false;const tk=today();
  if(a==='go'){view.tab='estudio';ui.mode='main';render(true);return true}
  if(a==='start'){S=S||blank();if(!S.subjects.length)S.subjects.push(newSubj());save();ui={mode:'edit',sid:S.subjects[0].id};render(true);return true}
  if(['main','all','subjects','settings'].includes(a)){ui.mode=a;render(true);return true}
  if(a==='tick'){const id=t.dataset.id,dk=t.dataset.k||tk;S.dts=S.dts||{};S.dts[id]=Date.now();
    if(S.done[id])delete S.done[id];else{S.done[id]=dk;const m=S.miss[dk];if(m)S.miss[dk]=m.filter(x=>x!==id);
      if(!(S.frozen[dk]||[]).includes(id))S.frozen[dk]=[...(S.frozen[dk]||[]),id]}
    save();refresh();return true}
  if(a==='miss'){const id=t.dataset.id,m=new Set(S.miss[tk]||[]);m.has(id)?m.delete(id):m.add(id);S.miss[tk]=[...m];save();refresh();toast(m.has(id)?'Vale: pasa a otro día':'Vuelve a hoy');return true}
  if(a==='more'){const p=plan(),ks=Object.keys(p.days).filter(k=>k>tk).sort();let id=null;for(const k of ks){id=(p.days[k]||[]).find(x=>!S.done[x]&&!p.items.get(x).date);if(id)break}
    if(!id){toast('No queda nada por adelantar');return true}S.frozen[tk]=[...(S.frozen[tk]||[]),id];save();refresh();return true}
  if(a==='stp'){const k=t.dataset.k,v0=k==='today'?baseCap(tk):S.cap[k],v=Math.min(+t.dataset.max,Math.max(+t.dataset.min,v0+(+t.dataset.d)));
    if(k==='today'){S.days[tk]=v;refreshToday()}else{S.cap[k]=v;refreshToday()}save();refresh();return true}
  if(a==='block'){S.block=+t.dataset.v;save();refresh();return true}
  if(a==='grp'){S.grp=+t.dataset.v;refreshToday();save();refresh();return true}
  if(a==='turno'||a==='rturno'||a==='dif'){const s=subj(ui.sid);if(!s)return true;keepDraft(s);if(a==='turno')s.turno=t.dataset.v;else if(a==='rturno')s.recupTurno=t.dataset.v;else s.dif=+t.dataset.v;save();refresh();return true}
  if(a==='edit'){ui={mode:'edit',sid:t.dataset.id};render(true);return true}
  if(a==='add'){const s=newSubj();S.subjects.push(s);save();ui={mode:'edit',sid:s.id};render(true);return true}
  if(a==='savesub'){const s=subj(ui.sid);if(s){keepDraft(s);refreshToday();save();toast('Guardado: plan reorganizado')}ui.mode='subjects';render(true);return true}
  if(a==='delsub'){if(!t.dataset.armed){t.dataset.armed='1';t.textContent='Toca otra vez para quitarla';setTimeout(()=>{if(t.isConnected){delete t.dataset.armed;t.textContent='Quitar asignatura'}},3500);return true}
    S.subjects=S.subjects.filter(s=>s.id!==ui.sid);refreshToday();save();ui.mode='subjects';render(true);return true}
  if(a==='res'){const s=subj(t.dataset.id);if(!s)return true;const v=t.dataset.v;
    if(v==='wait'){s.waitUntil=addK(tk,1);}else s.result=v;refreshToday();save();
    toast(v==='ok'?'¡Enhorabuena!':v==='recup'?'Plan de recuperación hecho':v==='fin'?'Ánimo':'Vale');refresh();return true}
  if(a==='adopt'){if(pend){adopt(pend);pend=null;refreshToday();toast('Plan cargado')}ui.mode='main';render(true);return true}
  if(a==='nopend'){pend=null;refresh();return true}
  if(a==='paste'){const o=decode(($('#esCode')||{}).value);if(!o){toast('Ese código no es válido');return true}adopt(o);refreshToday();ui.mode='main';toast('Plan cargado');render(true);return true}
  if(a==='copycode'){copy(CODE+enc({...S,done:undefined,miss:undefined,frozen:undefined}),'Código copiado');return true}
  if(a==='export'){copy(summary(),'Copiado: pégaselo a Claude o a tu IA');return true}
  return true;
}
function keepDraft(s){
  const v=id=>($('#'+id)||{}).value;if(!$('#esName'))return;
  s.name=(v('esName')||'').trim()||s.name;s.short=(v('esShort')||'').trim();s.exam=v('esExam')||'';s.recup=v('esRecup')||'';
  s.noExam=!!($('#esNo')||{}).checked;s.temas=(v('esTemas')||'').split('\n').map(x=>x.trim()).filter(Boolean);
}
function newSubj(){const n=(S?S.subjects.length:0);return{id:'s'+Date.now().toString(36),name:'Nueva asignatura',short:'',color:COLS[n%COLS.length],exam:'',turno:'m',recup:'',recupTurno:'m',dif:2,temas:['Tema 1','Tema 2','Tema 3'],noExam:false,result:''}}
async function copy(txt,ok){try{await navigator.clipboard.writeText(txt);toast(ok)}catch(e){window.prompt('Copia este texto',txt)}}
document.addEventListener('change',e=>{
  const el=e.target;if(el.dataset&&el.dataset.esday){S.days[el.dataset.esday]=+el.value;if(el.dataset.esday===today())refreshToday();save();refresh();return}
  if(ui.mode==='edit'&&/^es(Exam|Recup|No)$/.test(el.id)){const s=subj(ui.sid);if(s){keepDraft(s);save()}return}
  if(el.id==='esHor'){S.horario=el.checked?{...HOR0,...(S.horario||{}),on:true}:{...(S.horario||HOR0),on:false};save();refresh();if(typeof rebuild==='function')rebuild();return}
  if(el.dataset&&el.dataset.hor){const k=el.dataset.hor[0],i=+el.dataset.hor[1];S.horario={...HOR0,...(S.horario||{})};S.horario[k]=[...S.horario[k]];S.horario[k][i]=el.value;save();return}
  if(el.id==='esEve'){S.vispera=el.checked;refreshToday();save();return}
  if(el.id==='esFree'){S.freeFrom=el.value?addK(el.value,1):'';refreshToday();save();return}
});
document.addEventListener('input',e=>{if(view.tab==='estudio'&&ui.mode==='edit'&&/^es(Name|Short|Temas)$/.test(e.target.id)){const s=subj(ui.sid);if(s){keepDraft(s);save()}}});
fromHash();
window.addEventListener('hashchange',()=>{if((location.hash||'').startsWith('#examenes=')){fromHash();if(typeof cfg!=='undefined'&&cfg)render(true)}});
return{setState(o){if(!o||!Array.isArray(o.subjects))return false;S={...blank(),...o};LS.set(KEY,S);pcache=null;return true},merge,view:viewTab,card,click,dayInfo,get active(){return!!(S&&S.subjects.length)},_plan:plan,_state:()=>S};
})();
