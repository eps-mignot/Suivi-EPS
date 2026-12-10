/* Chronomètre — Carnet EPS : sprint (temps inscrit dans la remarque de l'élève) et mode 45/15. */
(function(){
"use strict";
const $=id=>document.getElementById(id);
const st=document.createElement("style");
st.textContent=`.chr summary{font-weight:800;cursor:pointer;padding:6px 0}
.chr__modes,.chr__btns{display:flex;gap:8px;margin:10px 0}
.chr button{flex:1;min-height:52px;border-radius:var(--radius-m);border:2px solid var(--line);background:var(--surface);color:var(--ink);font-weight:800;font-size:1rem;cursor:pointer}
.chr__modes button.is-on{background:var(--ink);border-color:var(--ink);color:#fff}
#chr-go{background:var(--accent);border-color:var(--accent);color:#fff}
.chr__time{font-size:4rem;font-weight:800;text-align:center;font-variant-numeric:tabular-nums;color:var(--ink);line-height:1.2}
.chr__info{text-align:center;font-weight:700;min-height:1.4em;color:var(--text-soft)}
.chr label{display:flex;flex-direction:column;gap:4px;font-size:.8rem;font-weight:700;color:var(--text-soft);margin:6px 0}
.chr input{border:2px solid var(--line);border-radius:var(--radius-s);padding:10px;font-size:1rem;width:100%}
#chr-vma{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}
.chr__eleves{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:8px}
.chr__eleves button:disabled{opacity:.7;background:var(--present-bg);border-color:var(--present)}`;
document.head.appendChild(st);

const anchor=$("eleves-list").closest("section");
const card=document.createElement("section");card.className="card";
card.innerHTML=`<details class="chr"><summary>Chronomètre (sprint, 45/15)</summary>
<div class="chr__modes"><button type="button" data-m="sprint" class="is-on">Sprint</button><button type="button" data-m="vma">45/15</button></div>
<div class="chr__time" id="chr-time">0,0</div><div class="chr__info" id="chr-info"></div>
<div id="chr-sprint"><label>Distance en mètres (facultatif)<input type="number" id="chr-dist" placeholder="ex : 40"></label>
<p class="empty-hint">Lancez le départ, puis touchez le nom de chaque élève à son arrivée : son temps s'inscrit dans sa remarque.</p><div id="chr-eleves" class="chr__eleves"></div></div>
<div id="chr-vma" class="hidden"><label>Course (secondes)<input type="number" id="chr-eff" value="45"></label><label>Récupération (secondes)<input type="number" id="chr-rec" value="15"></label>
<label>Vitesse de départ (km/h)<input type="number" step="0.5" id="chr-v0" value="8"></label><label>Ajout par palier (km/h)<input type="number" step="0.5" id="chr-inc" value="0.5"></label></div>
<div class="chr__btns"><button type="button" id="chr-go">Départ</button><button type="button" id="chr-stop">Arrêter</button></div></details>`;
anchor.parentNode.insertBefore(card,anchor);

let mode="sprint",t0=0,iv=null,wl=null,last="",ac=null;
const fmt=ms=>(ms/1000).toFixed(1).replace(".",",");
function beep(f,d){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.3;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d);}catch(e){}}

function tick(){
  const el=Date.now()-t0;
  if(mode==="sprint"){$("chr-time").textContent=fmt(el);return;}
  const e=+$("chr-eff").value||45,r=+$("chr-rec").value||15,cyc=e+r,s=el/1000,pal=Math.floor(s/cyc)+1,pos=s%cyc,run=pos<e;
  $("chr-time").textContent=Math.ceil(run?e-pos:cyc-pos);
  const v=(+$("chr-v0").value||0)+(pal-1)*(+$("chr-inc").value||0);
  $("chr-info").textContent=`${run?"COURSE":"RÉCUP"} — palier ${pal} — ${v.toFixed(1).replace(".",",")} km/h — ${Math.round(v/3.6*e)} m en ${e} s`;
  const k=pal+(run?"c":"r");
  if(k!==last){last=k;beep(run?880:440,.35);if(navigator.vibrate)navigator.vibrate(run?[200]:[100,80,100]);}
}
function buildList(){
  const box=$("chr-eleves");box.innerHTML="";
  document.querySelectorAll("#eleves-list .eleve-row").forEach(li=>{
    if(!li.querySelector(".remarque-input"))return;
    const nom=li.querySelector(".eleve-row__name").textContent,b=document.createElement("button");
    b.type="button";b.textContent=nom;
    b.addEventListener("click",()=>{
      if(!iv||b.disabled)return;
      const t=Date.now()-t0;
      const row=[...document.querySelectorAll("#eleves-list .eleve-row")].find(x=>x.querySelector(".eleve-row__name").textContent===nom);
      const i=row&&row.querySelector(".remarque-input");if(!i)return;
      const d=$("chr-dist").value,txt=(d?`Sprint ${d} m : `:"Sprint : ")+fmt(t)+" s";
      i.value=i.value?i.value+" ; "+txt:txt;i.dispatchEvent(new Event("input"));
      b.disabled=true;b.textContent=`${nom} ${fmt(t)} s`;
    });
    box.appendChild(b);
  });
  if(!box.children.length)box.innerHTML='<p class="empty-hint">Aucun élève présent à chronométrer.</p>';
}
function stop(){clearInterval(iv);iv=null;if(wl){wl.release().catch(()=>{});wl=null;}}
async function go(){
  stop();last="";if(mode==="sprint"){buildList();beep(880,.2);}
  t0=Date.now();iv=setInterval(tick,100);tick();$("chr-go").textContent="Relancer";
  try{if(navigator.wakeLock)wl=await navigator.wakeLock.request("screen");}catch(e){}
}
$("chr-go").addEventListener("click",go);
$("chr-stop").addEventListener("click",stop);
card.querySelectorAll("[data-m]").forEach(b=>b.addEventListener("click",()=>{
  stop();mode=b.dataset.m;
  card.querySelectorAll("[data-m]").forEach(x=>x.classList.toggle("is-on",x===b));
  $("chr-sprint").classList.toggle("hidden",mode!=="sprint");$("chr-vma").classList.toggle("hidden",mode!=="vma");
  $("chr-time").textContent=mode==="sprint"?"0,0":"—";$("chr-info").textContent="";$("chr-go").textContent="Départ";
}));
})();
