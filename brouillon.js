/* Brouillon automatique — Carnet EPS.
   Garde la séance en cours (présences, 👎, oublis, remarques, textes, critères)
   et la dernière classe/APSA choisies, même si l'appli est quittée. */
(function(){
"use strict";
const LB="eps_brouillon",LL="eps_derniere_selection",MAXAGE=36*3600*1000;
const $=id=>document.getElementById(id);
const jget=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const jset=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const rows=()=>[...document.querySelectorAll("#eleves-list .eleve-row")];
const nomOf=li=>li.querySelector(".eleve-row__name").textContent;
let timer=null;

function snap(){
  const classe=$("sel-classe").value,apsa=$("sel-apsa").value;
  if(!classe||!apsa||$("seance-body").classList.contains("hidden"))return null;
  const eleves={};
  rows().forEach(li=>{
    const o={p:["present","absent","dispense"].find(k=>li.querySelector(".pill-group .pill--"+k+".is-active"))||"present"};
    const g=li.querySelectorAll(".eval-group");
    const val=x=>{const b=x&&x.querySelector(".eval-btn.is-active");return b?b.dataset.val:"";};
    o.t=val(g[0]);o.a=val(g[1]);
    o.o=!!li.querySelector(".oubli-btn.is-active");
    const r=li.querySelector(".remarque-input");o.r=r?r.value:"";
    const c=li.querySelector(".eleve-row__social input");o.s=!!(c&&c.checked);
    eleves[nomOf(li)]=o;
  });
  return {classe,apsa,date:$("inp-date").value,eleves,contenu:$("zone-libre").value,notes:$("notes-suite").value,
    eng:$("sel-engagement").value,comp:$("sel-comportement").value,obj:$("sel-objectif").value,ts:Date.now()};
}
function isEmpty(d){
  return !d.contenu.trim()&&!d.notes.trim()&&d.eng==="moyen"&&d.comp==="moyen"&&d.obj==="partiel"&&
    Object.values(d.eleves).every(o=>o.p==="present"&&!o.t&&!o.a&&!o.o&&!o.r&&!o.s);
}
function saveNow(){
  clearTimeout(timer);
  const d=snap();if(!d)return;
  const all=jget(LB,{}),k=d.classe+"|"+d.apsa;
  if(isEmpty(d))delete all[k];else all[k]=d;
  jset(LB,all);
}
function schedule(){clearTimeout(timer);timer=setTimeout(saveNow,400);}

function restore(d){
  if(d.date){$("inp-date").value=d.date;$("inp-date").dispatchEvent(new Event("change"));}
  const find=nom=>rows().find(li=>nomOf(li)===nom);
  Object.entries(d.eleves).forEach(([nom,o])=>{
    if(o.p!=="present"){const li=find(nom);const b=li&&li.querySelector(".pill-group .pill--"+o.p);if(b)b.click();}
  });
  Object.entries(d.eleves).forEach(([nom,o])=>{
    const li=find(nom);if(!li)return;
    const g=li.querySelectorAll(".eval-group");
    [[0,o.t],[1,o.a]].forEach(([i,v])=>{const b=v&&g[i]&&g[i].querySelector(".eval-btn--"+v);if(b)b.click();});
    if(o.o){const b=li.querySelector(".oubli-btn");if(b)b.click();}
    if(o.r){const i=li.querySelector(".remarque-input");if(i){i.value=o.r;i.dispatchEvent(new Event("input"));}}
    if(o.s){const c=li.querySelector(".eleve-row__social input");if(c){c.checked=true;c.dispatchEvent(new Event("change"));}}
  });
  $("zone-libre").value=d.contenu||"";$("notes-suite").value=d.notes||"";
  $("sel-engagement").value=d.eng||"moyen";$("sel-comportement").value=d.comp||"moyen";$("sel-objectif").value=d.obj||"partiel";
  const f=$("save-flash");f.textContent="↻ Séance non enregistrée retrouvée";setTimeout(()=>{f.textContent="";},5000);
}

function onSel(){
  const classe=$("sel-classe").value,apsa=$("sel-apsa").value;
  jset(LL,{classe,apsa});
  if(!classe||!apsa)return;
  const d=jget(LB,{})[classe+"|"+apsa];
  if(d&&Date.now()-d.ts<MAXAGE)restore(d);
}

function init(){
  const all=jget(LB,{});
  Object.keys(all).forEach(k=>{if(Date.now()-all[k].ts>=MAXAGE)delete all[k];});
  jset(LB,all);
  ["click","input","change"].forEach(ev=>document.addEventListener(ev,e=>{
    if(!e.target.closest)return;
    if(e.target.closest("#btn-save")){clearTimeout(timer);setTimeout(saveNow,100);return;}
    if(e.target.closest("#seance-body"))schedule();
  }));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)saveNow();});
  window.addEventListener("pagehide",saveNow);
  $("sel-classe").addEventListener("change",onSel);
  $("sel-apsa").addEventListener("change",onSel);
  const last=jget(LL,null);
  if(last&&last.classe&&last.apsa){
    const hasC=[...$("sel-classe").options].some(o=>o.value===last.classe);
    const hasA=[...$("sel-apsa").options].some(o=>o.value===last.apsa);
    if(hasC&&hasA){$("sel-classe").value=last.classe;$("sel-apsa").value=last.apsa;$("sel-classe").dispatchEvent(new Event("change"));}
  }
}
init();
})();
