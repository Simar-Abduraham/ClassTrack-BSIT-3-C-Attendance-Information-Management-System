/* BSIT-3-C Attendance Information Management System — v2 */
const KEY="bsit3c-attendance-v1",AK="bsit3c-auth-v1",SK="bsit3c-session";
const ST={P:"Present",L:"Late",A:"Absent",E:"Excused"};
const DEF={className:"BSIT-3-C",maxAbs:3,minRate:75,lateCounts:true,theme:"auto",demoSeeded:false};
let undoFn=null;

/* ---------- Data ---------- */
let db={students:[],records:{},settings:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&typeof s==="object")db=s}catch(e){}
function normalize(){
  db.students=Array.isArray(db.students)?db.students:[];
  db.records=db.records&&typeof db.records==="object"?db.records:{};
  db.settings={...DEF,...(db.settings||{})};
  db.students.forEach(s=>{s.no=s.no||""});
  Object.values(db.records).forEach(r=>{r.marks=r.marks||{};r.notes=r.notes||{};r.subject=r.subject||""});
}
normalize();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast("Could not save in this browser")}};

/* ---------- Helpers ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const shift=(d,n)=>{const x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const fmt=d=>new Date(d+"T00:00").toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric",year:"numeric"});
const short=d=>new Date(d+"T00:00").toLocaleDateString(undefined,{month:"numeric",day:"numeric"});
const sorted=()=>[...db.students].sort((a,b)=>a.name.localeCompare(b.name));
const ini=n=>{const p=n.split(",");if(p.length>1)return((p[1].trim()[0]||"")+(p[0].trim()[0]||"")).toUpperCase()||"?";
  const w=n.trim().split(/\s+/);return(((w[0]||"")[0]||"")+((w[1]||"")[0]||"")).toUpperCase()||"?"};
function toast(m,undo){
  const t=$("#toast");t.innerHTML=esc(m)+(undo?' <button class="tundo" data-act="undo">Undo</button>':"");
  t.classList.toggle("act",!!undo);t.classList.add("show");undoFn=undo||null;
  clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("show"),undo?5000:2000);
}
function dl(name,text,type){
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([text],{type:type||"text/csv"}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),800);
}
const q=s=>{s=String(s);if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};

/* ---------- Sample data ---------- */
const FN=["Juan","Maria","Jose","Angelica","Mark","Kristine","John","Jasmine","Carlo","Patricia","Miguel","Bea","Paolo","Andrea","Rafael","Nicole","Joshua","Camille","Gabriel","Trisha","Daniel","Hannah","Kevin","Sofia","Ryan","Isabel","Vincent","Alyssa","Christian","Danica","Lance","Mikaela","Aaron","Francesca","Ethan","Jericho","Louise","Rhea","Sam","Zyra"];
const LN=["Dela Cruz","Santos","Reyes","Garcia","Ramos","Mendoza","Bautista","Villanueva","Aquino","Castillo","Flores","Torres","Navarro","Domingo","Salazar","Fernandez","Morales","Lim","Tan","Pascual","Del Rosario","Manalo","Soriano","Aguilar","Cortez","Valdez","Ocampo","Hernandez","Gonzales","Rivera"];
const MI="ABCDEGJLMPRST";
function seedDemo(){
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const used=new Set(db.students.map(s=>s.name.toLowerCase())),names=[];
  while(names.length<30){const nm=`${pick(LN)}, ${pick(FN)} ${pick(MI)}.`;if(!used.has(nm.toLowerCase())){used.add(nm.toLowerCase());names.push(nm)}}
  names.forEach((name,i)=>db.students.push({id:uid(),name,no:"2023-"+String(1001+i).padStart(4,"0"),demo:true}));
  const demo=db.students.filter(s=>s.demo);
  const subs=["IT Elective 3","Information Management","Systems Integration","Web Systems","Capstone 1"];
  const prof=demo.map((s,i)=>({id:s.id,absP:i%9===0?.4:i%5===0?.18:.05,lateP:i%7===0?.2:.07}));
  const ds=[];let d=today();
  while(ds.length<12){d=shift(d,-1);const w=new Date(d+"T00:00:00Z").getUTCDay();if(w!==0&&w!==6)ds.push(d)}
  ds.reverse().forEach((d,k)=>{
    if(db.records[d])return;
    const r=db.records[d]={subject:subs[k%subs.length],marks:{},notes:{}};
    prof.forEach(p=>{const x=Math.random();
      r.marks[p.id]=x<p.absP?(Math.random()<.25?"E":"A"):x<p.absP+p.lateP?"L":"P";
      if(r.marks[p.id]==="E")r.notes[p.id]="Excused: school activity"});
  });
  save();
}
function removeDemo(){
  const ids=db.students.filter(s=>s.demo).map(s=>s.id);
  db.students=db.students.filter(s=>!s.demo);
  Object.values(db.records).forEach(r=>ids.forEach(i=>{delete r.marks[i];delete r.notes[i]}));
  Object.keys(db.records).forEach(d=>{if(!Object.keys(db.records[d].marks).length)delete db.records[d]});
  save();
}
if(!db.students.length&&!Object.keys(db.records).length&&!db.settings.demoSeeded){seedDemo();db.settings.demoSeeded=true;save()}

/* ---------- Stats ---------- */
const rm=d=>(db.records[d]&&db.records[d].marks)||{};
const days=()=>Object.keys(db.records).filter(d=>Object.keys(rm(d)).length).sort();
function tally(m){const t={P:0,L:0,A:0,E:0};Object.values(m||{}).forEach(v=>{if(t[v]!==undefined)t[v]++});return t}
const att=t=>t.P+(db.settings.lateCounts?t.L:0);
const base=t=>t.P+t.L+t.A;
function calc(id,ds){
  const c={P:0,L:0,A:0,E:0};let n=0;
  ds.forEach(d=>{const v=rm(d)[id];if(v&&c[v]!==undefined){c[v]++;n++}});
  const b=base(c);return{c,n,rate:b?Math.round(att(c)/b*100):null};
}
const isRisk=r=>r.c.A>=db.settings.maxAbs||(r.rate!==null&&r.rate<db.settings.minRate);

/* ---------- State ---------- */
let tab="dash",date=today(),flt="all",qs="",rq="";
let rf={from:"",to:"",subj:"",sort:"name"};
function snapDay(){const d=date,j=db.records[d]?JSON.stringify(db.records[d]):null;
  return()=>{if(j)db.records[d]=JSON.parse(j);else delete db.records[d];save();render()}}
function ensure(){if(!db.records[date])db.records[date]={subject:"",marks:{},notes:{}};return db.records[date]}
function cleanup(){Object.keys(db.records).forEach(d=>{const r=db.records[d];
  if(!Object.keys(r.marks).length&&!r.subject&&!Object.keys(r.notes).length)delete db.records[d]});save()}
function go(t){cleanup();tab=t;render();scrollTo(0,0)}

/* ---------- Render ---------- */
function applyTheme(){const t=db.settings.theme;if(t==="auto")document.documentElement.removeAttribute("data-theme");else document.documentElement.setAttribute("data-theme",t)}
function render(){
  applyTheme();
  const name=(authed&&auth&&db.settings.className)||"BSIT-3-C";
  $("#title").textContent=name+" Attendance";document.title=name+" Attendance Information Management System";
  $("#nav").hidden=!authed;$("#out").hidden=!authed;
  if(!authed){$("#app").innerHTML=loginView();return}
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===tab));
  $("#app").innerHTML=({dash:dashView,take:takeView,roster:rosterView,report:reportView,settings:settingsView}[tab])();
  if(tab==="take")paintTake();
  if(tab==="dash")animateCounts();
  if(tab==="roster")paintRoster();
}

/* ---------- Dashboard ---------- */
function animateCounts(){
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  document.querySelectorAll("[data-count]").forEach(el=>{
    const to=+el.dataset.count,suf=el.dataset.suf||"",t0=performance.now();
    const step=t=>{const p=Math.min((t-t0)/700,1),e=1-Math.pow(1-p,3);el.textContent=Math.round(to*e)+suf;if(p<1)requestAnimationFrame(step)};
    requestAnimationFrame(step);
  });
}
function dashView(){
  const ds=days(),n=db.students.length;
  const AT={P:0,L:0,A:0,E:0};let A=0,B=0;
  ds.forEach(d=>{const t=tally(rm(d));A+=att(t);B+=base(t);Object.keys(AT).forEach(k=>AT[k]+=t[k])});
  const overall=B?Math.round(A/B*100):null;
  const tm=rm(today()),tt=tally(tm),marked=Object.keys(tm).length;
  const rows=sorted().map(st=>({st,...calc(st.id,ds)}));
  const risk=rows.filter(r=>r.n&&isRisk(r)).sort((a,b)=>(a.rate??101)-(b.rate??101));
  const perfect=rows.filter(r=>r.n&&r.c.A===0&&r.c.L===0).length;
  const last=ds.slice(-12);
  const hr=new Date().getHours(),hello=hr<12?"Good morning":hr<18?"Good afternoon":"Good evening";
  const bars=last.map(d=>{const t=tally(rm(d)),b=base(t),r=b?Math.round(att(t)/b*100):0;
    const c=r>=90?"var(--p)":r>=db.settings.minRate?"var(--l)":"var(--a)";
    return `<button class="bar" data-open="${d}" title="${fmt(d)}: ${r}%. Click to open"><span class="fill"><i style="height:${Math.max(r,2)}%;background:${c}"></i></span><span class="lbl">${short(d)}</span></button>`}).join("");
  const sum=AT.P+AT.L+AT.A+AT.E;let acc=0;
  const grad=sum?Object.keys(AT).map(k=>{const a=acc/sum*100;acc+=AT[k];return `var(--${k.toLowerCase()}) ${a}% ${acc/sum*100}%`}).join(","):"";
  return `<div class="hello"><h2>${hello}${auth?", "+esc(auth.user):""}</h2><p>${fmt(today())}</p></div>
  ${db.students.some(s=>s.demo)?`<div class="card demo"><div class="grow"><b>Sample data is showing.</b> <span class="legend">These students and days are for demonstration only.</span></div><button class="btn ghost" data-act="rmdemo">Remove sample data</button></div>`:""}
  <div class="grid">
    <button class="stat" data-tab="roster"><b data-count="${n}">${n}</b><span>Students</span></button>
    <button class="stat" data-tab="report"><b data-count="${ds.length}">${ds.length}</b><span>Days recorded</span></button>
    <div class="stat"><b${overall===null?"":` data-count="${overall}" data-suf="%"`}>${overall===null?"–":overall+"%"}</b><span>Overall attendance</span></div>
    <button class="stat" data-tab="report"><b data-count="${perfect}">${perfect}</b><span>Perfect attendance</span></button>
    <button class="stat" data-tab="report"><b data-count="${risk.length}" style="color:${risk.length?"var(--a)":"inherit"}">${risk.length}</b><span>At-risk students</span></button></div>
  <div class="two">
    <div class="card"><h2>Today</h2>
      ${n?`<div class="tally" style="margin:0 0 14px">${Object.keys(ST).map(k=>`<span class="chip ${k}">${ST[k]} ${tt[k]}</span>`).join("")}<span class="chip U">Unmarked ${n-marked}</span></div>`:""}
      <div class="prog${n&&marked===n?" done":""}" style="margin:0 0 14px"><span style="width:${n?marked/n*100:0}%"></span></div>
      <button class="btn" data-act="gotoday">${marked?"Continue today's attendance":"Take today's attendance"}</button></div>
    <div class="card"><h2>Overall breakdown</h2>
      ${sum?`<div class="donutrow"><div class="donut" style="background:conic-gradient(${grad})"><b>${overall===null?"–":overall+"%"}</b></div>
        <div class="dleg">${Object.keys(AT).map(k=>`<div><span class="dot ${k}"></span>${ST[k]} <b>${AT[k]}</b> <span class="legend">${Math.round(AT[k]/sum*100)}%</span></div>`).join("")}</div></div>`
      :`<p class="empty" style="padding:8px">Nothing recorded yet.</p>`}</div></div>
  ${last.length?`<div class="card"><h2>Attendance trend (last ${last.length} days)</h2><div class="trend">${bars}</div>
    <p class="legend">Bar height = attendance rate for that day. Click a bar to open that day.</p></div>`:""}
  <div class="card"><h2>Needs attention</h2>
    ${risk.length?risk.slice(0,8).map(r=>`<div class="stud"><div class="ava">${esc(ini(r.st.name))}</div><div class="name"><button class="link" data-stud="${r.st.id}">${esc(r.st.name)}</button><small>${r.c.A} absent · ${r.rate===null?"–":r.rate+"%"}</small></div><span class="badge risk">At risk</span></div>`).join("")
    :`<p class="empty" style="padding:8px">${ds.length?"No one is at risk. Nice!":"Nothing recorded yet."}</p>`}
    <p class="legend">At risk = ${db.settings.maxAbs}+ absences or under ${db.settings.minRate}% (change in Settings).</p></div>`;
}

/* ---------- Take attendance ---------- */
function takeView(){
  if(!db.students.length)return `<div class="card empty">No students yet. Open <b>Students</b> and add your classmates first.<br><br><button class="btn" data-tab="roster">Go to Students</button></div>`;
  const r=db.records[date]||{};
  return `<div class="card">
    <div class="datenav"><button class="btn ghost" data-act="prev" aria-label="Previous day">‹</button>
      <input type="date" id="date" value="${date}" aria-label="Date"><button class="btn ghost" data-act="next" aria-label="Next day">›</button>
      <button class="btn ghost" data-act="today">Today</button></div>
    <label>Subject / topic<input id="subj" value="${esc(r.subject||"")}" placeholder="e.g. IT Elective 3"></label>
    <div class="prog"><span id="prog"></span></div><div class="plabel" id="plabel"></div>
    <div class="tally" id="tally"></div>
    <div class="row" style="margin-top:12px">
      <button class="btn" data-act="allp">All present</button>
      <button class="btn ghost" data-act="unabs">Unmarked → Absent</button>
      <button class="btn ghost" data-act="clear">Clear day</button></div>
    <p class="legend">P = Present · L = Late · A = Absent · E = Excused. Tap a letter again to unmark. Tap a status chip to filter. With a row selected, press P / L / A / E to mark and ↑ ↓ to move.</p></div>
  <div class="card"><div class="row" style="margin-bottom:6px">
    <div class="grow"><input type="search" id="qs" placeholder="Search name or student no." value="${esc(qs)}" aria-label="Search students"></div>
    <select id="flt" aria-label="Filter">${[["all","All"],["un","Unmarked"],["P","Present"],["L","Late"],["A","Absent"],["E","Excused"]].map(([v,l])=>`<option value="${v}"${flt===v?" selected":""}>${l}</option>`).join("")}</select></div>
    <div id="list"></div></div>`;
}
function paintTake(){
  if(!$("#list"))return;
  const r=db.records[date]||{},m=r.marks||{},nt=r.notes||{};
  const t=tally(m),total=db.students.length,marked=Object.keys(m).length;
  $("#tally").innerHTML=Object.keys(ST).map(k=>`<button class="chip ${k}${flt===k?" sel":""}" data-flt="${k}" title="Filter: ${ST[k]}">${ST[k]} ${t[k]}</button>`).join("")
    +`<button class="chip U${flt==="un"?" sel":""}" data-flt="un" title="Filter: unmarked">Unmarked ${total-marked}</button>`;
  $("#prog").style.width=(total?marked/total*100:0)+"%";
  $("#prog").parentElement.classList.toggle("done",total>0&&marked===total);
  $("#plabel").textContent=total&&marked===total?`✓ All ${total} students marked`:`${marked} of ${total} marked`;
  const sel=$("#flt");if(sel)sel.value=flt;
  const needle=qs.trim().toLowerCase();
  const list=sorted().filter(s=>(!needle||s.name.toLowerCase().includes(needle)||(s.no||"").toLowerCase().includes(needle))
    &&(flt==="all"||(flt==="un"?!m[s.id]:m[s.id]===flt)));
  $("#list").innerHTML=list.length?list.map(st=>`<div class="stud" data-sid="${st.id}" tabindex="0"><div class="ava">${esc(ini(st.name))}</div>
    <div class="name">${esc(st.name)}${st.no?`<small>${esc(st.no)}</small>`:""}${nt[st.id]?`<em>${esc(nt[st.id])}</em>`:""}</div>
    <button class="icon ${nt[st.id]?"has":""}" data-note="${st.id}" aria-label="Remark for ${esc(st.name)}" title="Add remark">✎</button>
    <div class="seg" data-id="${st.id}">${Object.keys(ST).map(k=>`<button data-s="${k}" class="${m[st.id]===k?"on":""}" aria-label="${ST[k]}: ${esc(st.name)}" aria-pressed="${m[st.id]===k}">${k}</button>`).join("")}</div></div>`).join("")
    :`<p class="empty">No students match.</p>`;
}

/* ---------- Students ---------- */
function rosterView(){
  return `<div class="card"><h2>Add a student</h2>
    <div class="row"><div class="grow" style="flex:2 1 200px"><input id="nn" placeholder="Last name, First name M." aria-label="Student name"></div>
    <div class="grow" style="flex:1 1 110px"><input id="no" placeholder="Student no. (optional)" aria-label="Student number"></div>
    <button class="btn" data-act="add1">Add</button></div>
    <h3>Or paste many (one name per line)</h3>
    <textarea id="bulk" rows="4" placeholder="Dela Cruz, Juan A.&#10;Santos, Maria B."></textarea>
    <div class="row" style="margin-top:8px"><button class="btn ghost" data-act="add">Add all</button></div></div>
  <div class="card"><div class="row" style="margin-bottom:6px"><h2 style="margin:0" class="grow" id="rcount"></h2>
    <div style="flex:1 1 180px"><input type="search" id="rq" placeholder="Search…" value="${esc(rq)}" aria-label="Search class list"></div></div>
    <div id="rlist"></div></div>`;
}
function paintRoster(){
  if(!$("#rlist"))return;
  $("#rcount").textContent=`Class list (${db.students.length})`;
  const n=rq.trim().toLowerCase();
  const l=sorted().filter(s=>!n||s.name.toLowerCase().includes(n)||(s.no||"").toLowerCase().includes(n));
  $("#rlist").innerHTML=l.length?l.map(s=>`<div class="stud"><div class="ava">${esc(ini(s.name))}</div>
    <div class="name">${esc(s.name)}${s.no?`<small>${esc(s.no)}</small>`:""}</div>
    <button class="icon" data-edit="${s.id}" aria-label="Edit ${esc(s.name)}">✎</button>
    <button class="x" data-del="${s.id}" aria-label="Remove ${esc(s.name)}">✕</button></div>`).join("")
    :`<p class="empty">${db.students.length?"No students match.":"No students yet. Add names above to build the roster."}</p>`;
}
function addStudents(items){
  const have=new Set(db.students.map(s=>s.name.toLowerCase()));let n=0;
  items.forEach(([name,no])=>{name=name.trim();if(name&&!have.has(name.toLowerCase())){db.students.push({id:uid(),name,no:(no||"").trim()});have.add(name.toLowerCase());n++}});
  save();return n;
}
function editDialog(id){
  const s=db.students.find(x=>x.id===id);if(!s)return;
  $("#dlg").innerHTML=`<h2>Edit student</h2><form id="ef" data-id="${id}">
    <label>Name<input id="en" value="${esc(s.name)}" required></label><br>
    <label>Student no.<input id="eno" value="${esc(s.no||"")}"></label>
    <div class="row" style="margin-top:14px;justify-content:flex-end"><button type="button" class="btn ghost" data-act="closedlg">Cancel</button><button class="btn" type="submit">Save</button></div></form>`;
  $("#dlg").showModal();
}

/* ---------- Reports ---------- */
function repDates(){return days().filter(d=>(!rf.from||d>=rf.from)&&(!rf.to||d<=rf.to)&&(!rf.subj||db.records[d].subject===rf.subj))}
function reportView(){
  const all=days();
  if(!all.length)return `<div class="card empty">No attendance saved yet. Mark a day in <b>Attendance</b> and it will show up here.</div>`;
  const subs=[...new Set(all.map(d=>db.records[d].subject).filter(Boolean))].sort();
  const ds=repDates();
  let rows=sorted().map(st=>({st,...calc(st.id,ds)}));
  if(rf.sort==="rate")rows.sort((a,b)=>(a.rate??101)-(b.rate??101));
  if(rf.sort==="abs")rows.sort((a,b)=>b.c.A-a.c.A);
  const list=Object.keys(db.records).filter(d=>Object.keys(rm(d)).length).sort().reverse();
  return `<div class="card"><h2>Attendance per student</h2>
    <div class="filters noprint">
      <label>From<input type="date" data-rf="from" value="${rf.from}"></label>
      <label>To<input type="date" data-rf="to" value="${rf.to}"></label>
      <label>Subject<select data-rf="subj"><option value="">All</option>${subs.map(s=>`<option${rf.subj===s?" selected":""}>${esc(s)}</option>`).join("")}</select></label>
      <label>Sort by<select data-rf="sort"><option value="name"${rf.sort==="name"?" selected":""}>Name</option><option value="rate"${rf.sort==="rate"?" selected":""}>Lowest rate</option><option value="abs"${rf.sort==="abs"?" selected":""}>Most absences</option></select></label></div>
    <p class="legend" style="margin:0 0 8px">${ds.length} day(s) included${rf.subj?" · "+esc(rf.subj):""}</p>
    <div class="wrap"><table><tr><th>Student</th><th>P</th><th>L</th><th>A</th><th>E</th><th>Rate</th><th>Status</th></tr>
    ${rows.map(r=>`<tr><td><button class="link" data-stud="${r.st.id}">${esc(r.st.name)}</button></td><td>${r.c.P}</td><td>${r.c.L}</td>
      <td class="${r.c.A>=db.settings.maxAbs?"flag":""}">${r.c.A}</td><td>${r.c.E}</td>
      <td class="${r.rate!==null&&r.rate<db.settings.minRate?"flag":""}">${r.rate===null?"–":r.rate+"%"}</td>
      <td>${!r.n?"–":isRisk(r)?'<span class="badge risk">At risk</span>':'<span class="badge ok">OK</span>'}</td></tr>`).join("")}</table></div>
    <p class="legend">Rate = ${db.settings.lateCounts?"present + late":"present only"}, out of days not excused. Red = ${db.settings.maxAbs}+ absences or under ${db.settings.minRate}%.</p>
    <div class="row noprint" style="margin-top:12px"><button class="btn" data-act="csv">Download CSV (full grid)</button>
      <button class="btn ghost" data-act="csvsum">Download summary</button>
      <button class="btn ghost" data-act="print">Print</button></div></div>
  <div class="card noprint"><h2>Saved days (${list.length})</h2>${list.map(d=>{const r=db.records[d],t=tally(r.marks);
    return `<div class="stud"><div class="name">${fmt(d)}${r.subject?`<small>${esc(r.subject)}</small>`:""}</div>
    <div style="font-size:.85rem;color:var(--mute);text-align:right">P${t.P} L${t.L} A${t.A} E${t.E}</div>
    <button class="icon" data-open="${d}" aria-label="Edit ${d}" title="Open this day">✎</button>
    <button class="x" data-day="${d}" aria-label="Delete ${d}">✕</button></div>`}).join("")}</div>`;
}
function studDialog(id){
  const st=db.students.find(s=>s.id===id);if(!st)return;
  const all=days(),r=calc(id,all);
  const strip=all.slice(-30).map(d=>{const v=rm(d)[id]||"U";return `<span class="sq ${v}" title="${fmt(d)}: ${ST[v]||"No record"}"></span>`}).join("");
  const hist=all.slice().reverse().filter(d=>rm(d)[id]).map(d=>{const v=rm(d)[id],note=(db.records[d].notes||{})[id];
    return `<div class="hist"><span>${fmt(d)}${db.records[d].subject?` · <span style="color:var(--mute)">${esc(db.records[d].subject)}</span>`:""}${note?`<br><em style="color:var(--l);font-size:.85rem">${esc(note)}</em>`:""}</span><span class="chip ${v}">${ST[v]}</span></div>`}).join("");
  $("#dlg").innerHTML=`<div class="row" style="flex-wrap:nowrap"><div class="grow"><h2 style="margin:0">${esc(st.name)}</h2><p class="legend" style="margin:4px 0 0">${esc(st.no||"No student number")}${r.n&&isRisk(r)?' · <span class="flag">At risk</span>':""}</p></div>
    <div class="ring" style="--v:${r.rate||0};--rc:${r.n&&isRisk(r)?"var(--a)":"var(--p)"}"><b>${r.rate===null?"–":r.rate+"%"}</b></div></div>
    <div class="tally" style="margin:12px 0 0">${Object.keys(ST).map(k=>`<span class="chip ${k}">${ST[k]} ${r.c[k]}</span>`).join("")}</div>
    ${strip?`<h3>Last ${Math.min(30,all.length)} sessions</h3><div class="strip">${strip}</div>`:""}
    <h3>History</h3>${hist||'<p class="empty">No records yet.</p>'}
    <div class="row" style="margin-top:14px;justify-content:flex-end"><button class="btn" data-act="closedlg">Close</button></div>`;
  $("#dlg").showModal();
}
function exportCSV(){
  const ds=repDates();
  const lines=[["Student","Student No.",...ds,"P","L","A","E","Rate %"].map(q).join(",")];
  sorted().forEach(s=>{const r=calc(s.id,ds);
    lines.push([q(s.name),q(s.no||""),...ds.map(d=>q(rm(d)[s.id]||"")),r.c.P,r.c.L,r.c.A,r.c.E,r.rate===null?"":r.rate].join(","))});
  dl(`attendance-${db.settings.className}-${today()}.csv`,"\ufeff"+lines.join("\n"));
}
function exportSummary(){
  const ds=repDates();
  const lines=[["Student","Student No.","Present","Late","Absent","Excused","Rate %","Status"].map(q).join(",")];
  sorted().forEach(s=>{const r=calc(s.id,ds);
    lines.push([q(s.name),q(s.no||""),r.c.P,r.c.L,r.c.A,r.c.E,r.rate===null?"":r.rate,q(!r.n?"":isRisk(r)?"At risk":"OK")].join(","))});
  dl(`attendance-summary-${db.settings.className}-${today()}.csv`,"\ufeff"+lines.join("\n"));
}

/* ---------- Settings ---------- */
function settingsView(){
  const s=db.settings;
  return `<div class="card"><h2>Class settings</h2><div class="set">
    <label>Class / section name<input data-set="className" value="${esc(s.className)}"></label>
    <label>At-risk: absences of<input type="number" min="1" max="50" data-set="maxAbs" value="${s.maxAbs}"></label>
    <label>At-risk: attendance rate below (%)<input type="number" min="1" max="100" data-set="minRate" value="${s.minRate}"></label>
    <label class="chk2"><input type="checkbox" data-set="lateCounts"${s.lateCounts?" checked":""}> Count “Late” as attended in the rate</label>
    <label>Theme<select data-set="theme" style="width:100%"><option value="auto"${s.theme==="auto"?" selected":""}>Match device</option><option value="light"${s.theme==="light"?" selected":""}>Light</option><option value="dark"${s.theme==="dark"?" selected":""}>Dark</option></select></label></div></div>
  <div class="card"><h2>Backup &amp; restore</h2>
    <p class="legend" style="margin:0 0 10px">Records live only in this browser. Download a backup regularly, especially before clearing browser data.</p>
    <div class="row"><button class="btn" data-act="backup">Download backup</button>
    <label class="btn ghost" style="cursor:pointer;display:inline-block;margin:0">Restore from file<input type="file" id="restore" accept=".json,application/json" hidden></label></div></div>
  <div class="card"><h2>Change password</h2><form id="pf" class="set">
    <label>Current password<input type="password" id="pc" autocomplete="current-password" required></label>
    <label>New password<input type="password" id="pn" autocomplete="new-password" minlength="6" required></label>
    <p class="err" id="perr" role="alert"></p><div><button class="btn" type="submit">Update password</button></div></form></div>
  <div class="card"><h2>Sample data</h2>
    <p class="legend" style="margin:0 0 10px">30 random students with 12 days of attendance, handy for trying things out. Your own students are never touched.</p>
    <div class="row"><button class="btn" data-act="ldemo">Load sample data</button><button class="btn ghost" data-act="rmdemo">Remove sample data</button></div></div>
  <div class="card"><h2>Danger zone</h2><div class="row">
    <button class="btn danger" data-act="wipe">Delete all attendance &amp; students</button></div></div>`;
}

/* ---------- Auth ---------- */
let auth=null,authed=false;
try{auth=JSON.parse(localStorage.getItem(AK))}catch(e){}
try{authed=!!auth&&sessionStorage.getItem(SK)==="1"}catch(e){}
async function hash(p,salt){
  const s=salt+":"+p;
  try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
  catch(e){let h=5381;for(const c of s)h=((h<<5)+h+c.charCodeAt(0))>>>0;return"f"+h.toString(16)}
}
function loginView(){
  const first=!auth;
  return `<div class="card login"><h2>${first?"Create teacher account":"Log in"}</h2>
  <p class="legend" style="margin-bottom:14px">${first?"Set the username and password for this class record. You will use them each time you open the system.":"Enter your account to open the class records."}</p>
  <form id="lf">
    <label>Username<input id="lu" autocomplete="username" required></label>
    <label>Password<input id="lp" type="password" autocomplete="${first?"new-password":"current-password"}" required minlength="${first?6:1}"></label>
    ${first?`<label>Confirm password<input id="lc" type="password" autocomplete="new-password" required></label>`:""}
    <label class="chk"><input type="checkbox" id="sp">Show password</label>
    <p class="err" id="err" role="alert"></p>
    <button class="btn" type="submit" style="width:100%">${first?"Create account":"Log in"}</button>
  </form>
  ${first?"":`<p style="text-align:center;margin:12px 0 0"><button class="x" style="font-size:.85rem" data-act="reset">Forgot password?</button></p>`}</div>`;
}
const fail=m=>{$("#err").textContent=m};

/* ---------- Events ---------- */
document.addEventListener("click",e=>{
  const t=e.target.closest("button");if(!t)return;
  const D=t.dataset;
  if(D.flt){flt=flt===D.flt?"all":D.flt;paintTake();return}
  if(D.tab){go(D.tab);return}
  const seg=t.closest(".seg");
  if(seg&&D.s){const r=ensure(),id=seg.dataset.id;
    if(r.marks[id]===D.s)delete r.marks[id];else r.marks[id]=D.s;save();paintTake();return}
  if(D.note){const r=ensure(),st=db.students.find(s=>s.id===D.note);
    const v=prompt("Remark for "+st.name+" (e.g. sick, left early). Leave empty to remove:",r.notes[D.note]||"");
    if(v===null)return;if(v.trim())r.notes[D.note]=v.trim();else delete r.notes[D.note];save();paintTake();return}
  if(D.edit){editDialog(D.edit);return}
  if(D.stud){studDialog(D.stud);return}
  if(D.open){cleanup();date=D.open;go("take");return}
  if(D.del){const s=db.students.find(x=>x.id===D.del);
    if(confirm("Remove "+s.name+" and all of their attendance marks?")){
      db.students=db.students.filter(x=>x.id!==D.del);
      Object.values(db.records).forEach(r=>{delete r.marks[D.del];delete r.notes[D.del]});cleanup();paintRoster();toast("Student removed")}return}
  if(D.day){if(confirm("Delete attendance for "+fmt(D.day)+"?")){delete db.records[D.day];save();render()}return}
  switch(D.act){
    case"logout":authed=false;try{sessionStorage.removeItem(SK)}catch(x){}render();break;
    case"reset":if(confirm("Resetting erases the account AND all attendance records in this browser. Continue?")){
      try{localStorage.removeItem(AK);localStorage.removeItem(KEY);sessionStorage.removeItem(SK)}catch(x){}
      auth=null;authed=false;db={students:[],records:{},settings:{demoSeeded:true}};normalize();save();render();toast("System reset")}break;
    case"closedlg":$("#dlg").close();break;
    case"gotoday":cleanup();date=today();go("take");break;
    case"prev":case"next":case"today":cleanup();date=D.act==="today"?today():shift(date,D.act==="prev"?-1:1);render();break;
    case"allp":{const u=snapDay(),r=ensure();db.students.forEach(s=>r.marks[s.id]="P");save();paintTake();toast("Everyone marked present",u);break}
    case"unabs":{const u=snapDay(),r=ensure();let n=0;db.students.forEach(s=>{if(!r.marks[s.id]){r.marks[s.id]="A";n++}});save();paintTake();toast(n+" marked absent",u);break}
    case"clear":if(db.records[date]){const u=snapDay();delete db.records[date];save();render();toast("Day cleared",u)}break;
    case"add1":{const n=addStudents([[$("#nn").value,$("#no").value]]);
      if(n){$("#nn").value="";$("#no").value="";$("#nn").focus()}paintRoster();toast(n?"Student added":"Enter a new name");break}
    case"add":{const n=addStudents($("#bulk").value.split("\n").map(s=>[s,""]));$("#bulk").value="";paintRoster();toast(n?n+" student(s) added":"No new names to add");break}
    case"undo":if(undoFn){const f=undoFn;undoFn=null;$("#toast").classList.remove("show");f();toast("Undone")}break;
    case"rmdemo":if(!db.students.some(x=>x.demo))toast("No sample data to remove");else if(confirm("Remove the sample students and their attendance?")){removeDemo();render();toast("Sample data removed")}break;
    case"ldemo":if(db.students.some(x=>x.demo))toast("Sample data is already loaded");else{seedDemo();render();toast("Sample data loaded")}break;
    case"csv":exportCSV();break;
    case"csvsum":exportSummary();break;
    case"print":print();break;
    case"backup":dl(`attendance-backup-${today()}.json`,JSON.stringify({app:"bsit3c-attendance",version:2,db}),"application/json");toast("Backup downloaded");break;
    case"wipe":if(confirm("Delete ALL students and attendance records? This cannot be undone.")&&prompt('Type DELETE to confirm')==="DELETE"){
      db.students=[];db.records={};db.settings.demoSeeded=true;save();render();toast("All data deleted")}break;
  }
});
document.addEventListener("change",async e=>{
  const el=e.target;
  if(el.id==="date"){cleanup();date=el.value||today();render();return}
  if(el.id==="flt"){flt=el.value;paintTake();return}
  if(el.id==="sp"){document.querySelectorAll("#lp,#lc").forEach(i=>i.type=el.checked?"text":"password");return}
  if(el.dataset.rf){rf[el.dataset.rf]=el.value;render();return}
  if(el.dataset.set){const k=el.dataset.set;let v=el.type==="checkbox"?el.checked:el.type==="number"?Math.max(1,+el.value||DEF[k]):el.value.trim()||DEF[k];
    db.settings[k]=v;save();if(k==="theme"||k==="className")render();toast("Saved");return}
  if(el.id==="restore"&&el.files[0]){
    try{const j=JSON.parse(await el.files[0].text());const d=j.db||j;
      if(!Array.isArray(d.students)||typeof d.records!=="object")throw 0;
      if(!confirm("Replace current data with this backup ("+d.students.length+" students)?")){el.value="";return}
      db=d;normalize();save();render();toast("Backup restored")}
    catch(x){toast("That file is not a valid backup");el.value=""}
  }
});
document.addEventListener("input",e=>{
  const el=e.target;
  if(el.id==="subj"){ensure().subject=el.value;save()}
  if(el.id==="qs"){qs=el.value;paintTake()}
  if(el.id==="rq"){rq=el.value;paintRoster()}
});
document.addEventListener("submit",async e=>{
  const f=e.target.id;
  if(f==="ef"){e.preventDefault();
    const s=db.students.find(x=>x.id===e.target.dataset.id),nm=$("#en").value.trim();
    if(!nm)return;
    if(db.students.some(x=>x.id!==s.id&&x.name.toLowerCase()===nm.toLowerCase()))return toast("That name already exists");
    s.name=nm;s.no=$("#eno").value.trim();save();$("#dlg").close();render();toast("Student updated");return}
  if(f==="pf"){e.preventDefault();const er=$("#perr");er.textContent="";
    if(await hash($("#pc").value,auth.salt)!==auth.hash)return er.textContent="Current password is wrong.";
    const salt=uid()+uid();auth={...auth,salt,hash:await hash($("#pn").value,salt)};
    try{localStorage.setItem(AK,JSON.stringify(auth))}catch(x){}
    e.target.reset();toast("Password updated");return}
  if(f!=="lf")return;
  e.preventDefault();
  const u=$("#lu").value.trim(),p=$("#lp").value;
  if(!u)return fail("Enter a username.");
  if(!auth){
    if(p.length<6)return fail("Password must be at least 6 characters.");
    if($("#lc").value!==p)return fail("Passwords do not match.");
    const salt=uid()+uid();
    auth={user:u,salt,hash:await hash(p,salt)};
    try{localStorage.setItem(AK,JSON.stringify(auth))}catch(x){toast("Could not save account in this browser")}
  }else if(u.toLowerCase()!==auth.user.toLowerCase()||await hash(p,auth.salt)!==auth.hash){
    return fail("Wrong username or password.");
  }
  authed=true;
  try{sessionStorage.setItem(SK,"1")}catch(x){}
  render();toast("Welcome, "+auth.user);
});
document.addEventListener("keydown",e=>{
  if(!authed||tab!=="take"||e.target.closest===undefined)return;
  const row=e.target.closest(".stud[data-sid]");if(!row||e.target!==row)return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  const key=e.key.toUpperCase(),nextId=row.nextElementSibling&&row.nextElementSibling.dataset.sid;
  const after=id=>{paintTake();const n=nextId&&document.querySelector('.stud[data-sid="'+nextId+'"]');
    const me=document.querySelector('.stud[data-sid="'+id+'"]');(n||me||{focus(){}}).focus()};
  if(ST[key]){e.preventDefault();const id=row.dataset.sid;ensure().marks[id]=key;save();after(id);return}
  if(e.key==="Backspace"||e.key==="Delete"){e.preventDefault();const id=row.dataset.sid;delete ensure().marks[id];save();after(id);return}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const n=e.key==="ArrowDown"?row.nextElementSibling:row.previousElementSibling;if(n&&n.dataset.sid)n.focus()}
});
$("#dlg").addEventListener("click",e=>{const d=e.currentTarget,b=d.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()});
render();
