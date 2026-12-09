/* Préparation de séance — Carnet EPS (bibliothèque + créateur). */
(function(){
"use strict";
const ROLES=[["echauffement","Échauffement"],["reference","Situation de référence"],["atelier","Atelier"],["remediation","Remédiation"],["evolution","Évolution"],["retour","Retour au calme"]];
const LS="eps_plans",LP="eps_sit_perso";
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const jset=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const all=()=>(window.SITUATIONS||[]).concat(jget(LP,[]));
const sid=s=>s.a+"|"+s.r+"|"+s.t;
const pool=r=>all().filter(s=>s.r===r&&(s.a===ap||s.a==="*"));
const find=id=>all().find(s=>sid(s)===id);
const label=r=>ROLES.find(x=>x[0]===r)[1];
const ri=r=>ROLES.findIndex(x=>x[0]===r);
const fmt=t=>String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
let key="",ap="",plan=[],tm=null;
const cur=n=>find(plan[n].id);
const persist=()=>{const a=jget(LS,{});a[key]=plan.map(({id,r})=>({id,r}));jset(LS,a);};
function stop(){if(tm){clearInterval(tm.id);tm=null;}}
function start(n){stop();tm={n,left:cur(n).d*60,id:setInterval(()=>{tm.left--;if(tm.left<=0){if(navigator.vibrate)navigator.vibrate([400,150,400]);stop();}paint();},1000)};paint();}
function paint(){document.querySelectorAll("#prepa-blocs .bloc").forEach((el,n)=>{const on=tm&&tm.n===n;el.querySelector(".clock").textContent=fmt(on?tm.left:cur(n).d*60);el.querySelector("[data-a=chrono]").classList.toggle("is-run",!!on);});}
function addBlock(id,r){const o=ri(r);let at=plan.findIndex(b=>ri(b.r)>o);if(at<0)at=plan.length;plan.splice(at,0,{id,r,tip:""});}

function render(){
  const box=$("prepa-blocs");let total=0;
  box.innerHTML=plan.length?plan.map((b,n)=>{const s=cur(n);total+=s.d;
    const opts=pool(b.r).map(x=>`<option value="${esc(sid(x))}"${sid(x)===b.id?" selected":""}>${esc(x.t)}</option>`).join("");
    return `<div class="bloc" data-n="${n}"><div class="bloc__head"><b>${label(b.r)}</b><span>${s.d} min</span></div>
    <select data-a="pick" aria-label="Changer de situation">${opts}</select>
    <p>${esc(s.b)}</p><p><b>Réussite :</b> ${esc(s.c)}</p><p class="bloc__m">Matériel : ${esc(s.m)}</p>
    ${b.tip?`<p class="bloc__tip">${esc(b.tip)}</p>`:""}
    <div class="bloc__btns"><button type="button" data-a="coince">Ça coince</button><button type="button" data-a="facile">Trop facile</button><button type="button" data-a="chrono">▶ <span class="clock"></span></button><button type="button" data-a="del">Retirer le bloc</button></div></div>`;}).join(""):'<p class="empty-hint">Plan vide : ajoutez un bloc ci-dessous.</p>';
  $("prepa-total").textContent=plan.length?`(${total} min)`:"";
  const mine=jget(LP,[]).filter(s=>s.a===ap||s.a==="*");
  $("n-list").innerHTML=mine.length?"<b>Mes situations</b>"+mine.map(s=>`<div class="mine"><span>${esc(s.t)} (${label(s.r)})</span><button type="button" data-del="${esc(sid(s))}">✕</button></div>`).join(""):"";
  fillLib();paint();
}

function fillLib(){
  const mine=new Set(jget(LP,[]).map(sid));
  const h=ROLES.map(([r,l])=>{const p=pool(r);return p.length?`<h4>${l}</h4>`+p.map(s=>`<details class="lib__it"><summary>${esc(s.t)} (${s.d} min${mine.has(sid(s))?", la mienne":""}${s.a==="*"?", toutes APSA":""})</summary><p>${esc(s.b)}</p><p><b>Réussite :</b> ${esc(s.c)}</p></details>`).join(""):"";}).join("");
  const t=allSeances().map(x=>`<li>${esc(x.nom)} (${x.blocs.length} blocs)</li>`).join("");
  $("lib").innerHTML=(h||"<p>Aucune situation pour cette APSA.</p>")+(t?"<h4>Séances types</h4><ul>"+t+"</ul>":"");
}
const allSeances=()=>(window.SEANCES||[]).concat(jget("eps_seances_types",[])).filter(x=>x.a===ap);
function fillTpl(){const l=allSeances();$("prepa-tpl").innerHTML=l.map((x,i)=>`<option value="${i}">${esc(x.nom)}</option>`).join("");$("prepa-tplbar").classList.toggle("hidden",!l.length);}
function exportLib(){
  const data={app:"carnet-eps-biblio",version:1,exportedAt:new Date().toISOString(),situations:jget(LP,[]),seances:jget("eps_seances_types",[]),plans:jget(LS,{})};
  const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=u;a.download="carnet-eps-bibliotheque-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(u);
}
function importLib(file){
  const r=new FileReader();
  r.onload=()=>{try{
    const d=JSON.parse(String(r.result));if(!d||d.app!=="carnet-eps-biblio")throw 0;
    const sit=jget(LP,[]),ids=new Set(sit.map(sid));let ns=0,nt=0,np=0;
    (d.situations||[]).forEach(x=>{if(x&&x.t&&x.r&&x.a&&!ids.has(sid(x))&&!(window.SITUATIONS||[]).some(y=>sid(y)===sid(x))){sit.push(x);ids.add(sid(x));ns++;}});
    jset(LP,sit);
    const tp=jget("eps_seances_types",[]);
    (d.seances||[]).forEach(x=>{if(x&&x.nom&&!tp.some(y=>y.a===x.a&&y.nom===x.nom)){tp.push(x);nt++;}});
    jset("eps_seances_types",tp);
    const pl=jget(LS,{});
    Object.entries(d.plans||{}).forEach(([k,v])=>{if(!pl[k]){pl[k]=v;np++;}});
    jset(LS,pl);
    alert(`Import terminé :\n• ${ns} situation(s) ajoutée(s)\n• ${nt} séance(s) type ajoutée(s)\n• ${np} plan(s) ajouté(s)`);
    load();
  }catch(e){alert("Ce fichier n'est pas une sauvegarde de bibliothèque Carnet EPS valide.");}};
  r.readAsText(file,"UTF-8");
}
function load(){
  const c=$("sel-classe").value;ap=$("sel-apsa").value;
  if(!c||!ap)return;
  stop();key=c+"|"+ap;
  const saved=jget(LS,{})[key];
  plan=(saved&&saved.every(b=>b.id)?saved:ROLES.map(r=>{const l=pool(r[0]);return l[0]?{id:sid(l[0]),r:r[0]}:null;}).filter(Boolean)).filter(b=>find(b.id)).map(b=>({...b,tip:""}));
  render();fillTpl();
}

function init(){
  const anchor=$("eleves-list").closest("section"),opt=ROLES.map(r=>`<option value="${r[0]}">${r[1]}</option>`).join("");
  const card=document.createElement("section");card.className="card";
  card.innerHTML=`<h2 class="card__title">Plan de séance <span class="card__count" id="prepa-total"></span></h2>
  <div class="prepa__bar"><button type="button" id="prepa-reset">Nouveau plan</button><button type="button" id="prepa-copy">Copier dans le contenu réel</button><button type="button" id="prepa-savetpl">Enregistrer comme séance type</button></div><div class="prepa__bar" id="prepa-tplbar"><select id="prepa-tpl"></select><button type="button" id="prepa-load">Charger cette séance</button></div>
  <div id="prepa-blocs"></div>
  <div class="prepa__bar"><select id="prepa-role">${opt}</select><button type="button" id="prepa-add">+ Ajouter un bloc</button></div>
  <details class="prepa__new"><summary>Voir ma bibliothèque</summary><div id="lib"></div></details>
  <details class="prepa__new"><summary>Créer ma situation</summary>
  <select id="n-role">${opt}</select><input id="n-t" placeholder="Titre"><input id="n-d" type="number" min="1" placeholder="Durée (min)">
  <textarea id="n-b" rows="3" placeholder="But et consigne"></textarea><input id="n-c" placeholder="Critère de réussite"><input id="n-m" placeholder="Matériel">
  <input id="n-s" placeholder="Pour simplifier"><input id="n-p" placeholder="Pour complexifier">
  <label class="prepa__chk"><input type="checkbox" id="n-all"> Valable pour toutes les APSA</label>
  <button type="button" id="n-save">Enregistrer et ajouter au plan</button><div id="n-list"></div></details>
  <details class="prepa__new"><summary>Sauvegarder ma bibliothèque</summary><button type="button" id="lib-export">Exporter ma bibliothèque</button><button type="button" id="lib-import-btn">Importer une bibliothèque</button><input type="file" id="lib-import" class="hidden" accept=".json,application/json"></details>`;
  anchor.parentNode.insertBefore(card,anchor);
  const box=$("prepa-blocs");
  box.addEventListener("click",e=>{
    const btn=e.target.closest("button[data-a]");if(!btn)return;
    const n=+btn.closest(".bloc").dataset.n,b=plan[n],s=cur(n),a=btn.dataset.a;
    if(a==="chrono"){if(tm&&tm.n===n){stop();paint();}else start(n);return;}
    if(a==="coince")b.tip="Pour simplifier : "+(s.s||"à adapter");
    if(a==="facile")b.tip="Pour complexifier : "+(s.p||"à adapter");
    if(a==="del"){stop();plan.splice(n,1);}
    persist();render();
  });
  box.addEventListener("change",e=>{
    if(!e.target.matches("select[data-a=pick]"))return;
    const n=+e.target.closest(".bloc").dataset.n;stop();plan[n].id=e.target.value;plan[n].tip="";persist();render();
  });
  $("prepa-add").addEventListener("click",()=>{
    if(!key)return;const r=$("prepa-role").value,l=pool(r);
    if(!l.length){alert("Aucune situation pour ce rôle et cette APSA : créez-en une juste en dessous.");return;}
    stop();addBlock(sid(l[0]),r);persist();render();
  });
  $("n-save").addEventListener("click",()=>{
    if(!key)return;const v=i=>$(i).value.trim();
    if(!v("n-t")){alert("Donnez un titre à la situation.");return;}
    const s={r:v("n-role"),a:$("n-all").checked?"*":ap,t:v("n-t"),d:+v("n-d")||10,m:v("n-m")||"—",b:v("n-b")||"—",c:v("n-c")||"—",s:v("n-s"),p:v("n-p")};
    const mine=jget(LP,[]);if(all().some(x=>sid(x)===sid(s))){alert("Une situation du même nom existe déjà.");return;}
    mine.push(s);jset(LP,mine);stop();addBlock(sid(s),s.r);persist();render();
    ["n-t","n-d","n-b","n-c","n-m","n-s","n-p"].forEach(i=>$(i).value="");
  });
  $("n-list").addEventListener("click",e=>{
    const id=e.target.dataset.del;if(!id||!confirm("Supprimer cette situation ?"))return;
    jset(LP,jget(LP,[]).filter(s=>sid(s)!==id));stop();plan=plan.filter(b=>find(b.id));persist();render();
  });
  $("prepa-reset").addEventListener("click",()=>{if(!key)return;const a=jget(LS,{});delete a[key];jset(LS,a);load();});
  $("prepa-copy").addEventListener("click",()=>{
    const z=$("zone-libre");
    const txt=plan.map((b,n)=>{const s=cur(n);return `${label(b.r)} (${s.d} min) : ${s.t} — ${s.b}`;}).join("\n");
    z.value=(z.value?z.value+"\n":"")+txt;
  });
  $("prepa-load").addEventListener("click",()=>{
    const x=allSeances()[+$("prepa-tpl").value];if(!x)return;
    stop();plan=x.blocs.map(find).filter(Boolean).map(y=>({id:sid(y),r:y.r,tip:""}));persist();render();
  });
  $("prepa-savetpl").addEventListener("click",()=>{
    if(!key||!plan.length)return;const nom=prompt("Nom de cette séance type :");if(!nom||!nom.trim())return;
    const m=jget("eps_seances_types",[]);m.push({a:ap,nom:nom.trim(),blocs:plan.map(b=>b.id)});jset("eps_seances_types",m);fillTpl();
  });
  $("lib-export").addEventListener("click",exportLib);
  $("lib-import-btn").addEventListener("click",()=>$("lib-import").click());
  $("lib-import").addEventListener("change",e=>{const f=e.target.files[0];if(f)importLib(f);e.target.value="";});
  $("sel-classe").addEventListener("change",load);
  $("sel-apsa").addEventListener("change",load);
}
init();
})();
