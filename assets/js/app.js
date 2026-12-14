(()=>{"use strict";
const $=id=>document.getElementById(id),STORE="pulse.practice.v1",MAX=5000,MODES=["alternate","cps","sequence"];
const MN={alternate:"alternate",cps:"cps",sequence:"sequence"};
// name, bg, main, sub, sub-alt, text, error (palettes follow the Monkeytype theme names)
const THEMES=[
["serika dark","#323437","#e2b714","#646669","#2c2e31","#d1d0c5","#ca4754"],
["serika","#e1e1e3","#e2b714","#aaaeb3","#d1d3d8","#323437","#da3333"],
["dracula","#282a36","#bd93f9","#6272a4","#232530","#f8f8f2","#ff5555"],
["nord","#242933","#d8dee9","#617b94","#1e222a","#d8dee9","#bf616a"],
["gruvbox dark","#282828","#d79921","#665c54","#32302f","#ebdbb2","#cc241d"],
["8008","#333a45","#f44c7f","#939eae","#2e353f","#e9ecf0","#da3333"],
["carbon","#313131","#f66e0d","#616161","#2b2b2b","#f5e6c8","#e72d2d"],
["terminal","#191a1b","#79a617","#48494b","#141516","#e7eae0","#a61717"],
["matrix","#000000","#15ff00","#006f00","#0a0f0a","#d1ffcd","#da3333"],
["rose pine","#191724","#ebbcba","#6e6a86","#1f1d2e","#e0def4","#eb6f92"],
["catppuccin","#1e1e2e","#cba6f7","#6c7086","#181825","#cdd6f4","#f38ba8"],
["monokai","#272822","#a6e22e","#75715e","#1e1f1c","#f8f8f2","#f92672"]];
const DEF={a:"f",b:"j",mode:"alternate",duration:10,seq:"f j f j",theme:"serika dark",sound:false,customPresets:[]};
const PRESETS=[
["f / j","alternate","f","j",10],["d / k","alternate","d","k",10],["a / ;","alternate","a",";",15],["← / →","alternate","ArrowLeft","ArrowRight",15],
["space / f","alternate"," ","f",10],["s / l","alternate","s","l",15],["f / d","alternate","f","d",15],["j / k","alternate","j","k",15],
["space / ↓","alternate"," ","ArrowDown",10],["f / j 60s","alternate","f","j",60],["mouse cps","cps","mouse:left","",5],["space cps","cps"," ","",5],
["f j f j","sequence","f","j",15,"f j f j"],["← → ← →","sequence","ArrowLeft","ArrowRight",15,"left right left right"],["space f","sequence"," ","f",10,"space f space f"]
].map(p=>({name:p[0],mode:p[1],a:p[2],b:p[3],duration:p[4],seq:p[5]||"",builtin:1}));
const KN={" ":"space",ArrowLeft:"←",ArrowRight:"→",ArrowUp:"↑",ArrowDown:"↓",Enter:"enter",Tab:"tab",Backspace:"bksp",Escape:"esc"};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=(v,d=0)=>Number.isFinite(+v)?+v:d, fmt=(n,d=1)=>num(n).toFixed(d);
const norm=k=>k.length===1?k.toLowerCase():k;
const pretty=k=>!k?"—":k.startsWith("mouse:")?"mouse "+k.slice(6):KN[k]||k;
function cleanSession(s){if(!s||typeof s!=="object"||!s.id)return null;const rate=+s.rate,d=new Date(s.date);if(!Number.isFinite(rate)||isNaN(d))return null;return{id:String(s.id).slice(0,40),mode:MODES.includes(s.mode)?s.mode:"alternate",rate,hits:num(s.hits),errors:num(s.errors),accuracy:num(s.accuracy,1),duration:num(s.duration),date:d.toISOString(),keys:Array.isArray(s.keys)&&s.keys.length?s.keys.slice(0,2).map(k=>String(k).slice(0,20)):["f","j"],per:Array.isArray(s.per)?s.per.slice(0,600).map(x=>num(x)):[],cons:s.cons==null?null:num(s.cons)}}
function cleanPresets(a){return(Array.isArray(a)?a:[]).filter(p=>p&&typeof p.name==="string"&&typeof p.a==="string").slice(-30).map(p=>({name:p.name.slice(0,28),mode:MODES.includes(p.mode)?p.mode:"alternate",a:p.a.slice(0,20),b:String(p.b||"").slice(0,20),duration:Math.min(600,Math.max(1,Math.round(+p.duration||10))),seq:String(p.seq||"").slice(0,40)}))}
function cleanSettings(s){s=s&&typeof s==="object"?s:{};const o={...DEF};for(const k of["a","b","seq"])if(typeof s[k]==="string"&&s[k])o[k]=s[k].slice(0,40);if(MODES.includes(s.mode))o.mode=s.mode;const d=+s.duration;if(d>=1&&d<=600)o.duration=Math.round(d);if(THEMES.some(t=>t[0]===s.theme))o.theme=s.theme;o.sound=!!s.sound;o.customPresets=cleanPresets(s.customPresets);return o}
function load(){let r;try{r=JSON.parse(localStorage.getItem(STORE))}catch{}r=r&&typeof r==="object"?r:{};return{sessions:(Array.isArray(r.sessions)?r.sessions:[]).map(cleanSession).filter(Boolean).slice(-MAX),settings:cleanSettings(r.settings)}}
let data=load(),page="test",st="idle",hits=0,errors=0,idx=0,per=[],started=0,endAt=0,dur=10,raf=0,last=0,cap=null,tabArm=false,actx=null,seqT=[];
function save(){try{localStorage.setItem(STORE,JSON.stringify(data))}catch{toast("storage full — export your data and clear old sessions")}}
let tt=0;function toast(s){const t=$("toast");t.textContent=s;t.classList.add("show");clearTimeout(tt);tt=setTimeout(()=>t.classList.remove("show"),2200)}
const S=()=>data.settings;
function click(ok){if(!S().sound)return;try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=ok?700:180;o.type=ok?"triangle":"square";g.gain.setValueAtTime(.04,actx.currentTime);g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+.05);o.connect(g);g.connect(actx.destination);o.start();o.stop(actx.currentTime+.05)}catch{}}
// themes
function applyTheme(n){const t=THEMES.find(x=>x[0]===n)||THEMES[0],r=document.documentElement.style;["bg","main","sub","alt","text","err"].forEach((k,i)=>r.setProperty("--"+k,t[i+1]));redrawCharts()}
function setTheme(n){S().theme=n;save();applyTheme(n);toast("theme: "+n)}
// helpers
function parseSeq(){return(S().seq||"").trim().split(/\s+/).filter(Boolean).map(t=>{const l=t.toLowerCase();return l==="space"?" ":["left","right","up","down"].includes(l)?"Arrow"+l[0].toUpperCase()+l.slice(1):norm(t)})}
const keysUsed=()=>S().mode==="sequence"?[...new Set(parseSeq())]:S().mode==="cps"?[S().a]:[S().a,S().b];
const isBound=k=>keysUsed().includes(k);
const mouseBound=()=>keysUsed().some(k=>k.startsWith("mouse:"));
function expectedKey(){const m=S().mode;return m==="cps"?S().a:m==="sequence"?seqT[idx%Math.max(1,seqT.length)]:(idx%2?S().b:S().a)}
// test UI
function renderKeys(){const m=S().mode,k=$("keys"),nxt=st==="run"||st==="idle"?expectedKey():null;
 if(m==="sequence")k.innerHTML=seqT.map((t,i)=>`<span class="cap${i===idx%seqT.length?" next":""}">${esc(pretty(t))}</span>`).join("");
 else{const ks=m==="cps"?[["a",S().a]]:[["a",S().a],["b",S().b]];k.innerHTML=ks.map(([w,v])=>`<button class="cap${v===nxt?" next":""}" data-bind="${w}" title="change key">${esc(pretty(v))}</button>`).join("")}
 k.querySelectorAll("[data-bind]").forEach(b=>b.onclick=()=>{if(st!=="run")openBind(b.dataset.bind)});
 $("hint").textContent=st==="run"?"":m==="alternate"?"press "+pretty(S().a)+" and "+pretty(S().b)+" in turn — the first press starts the timer":m==="cps"?"press "+pretty(S().a)+" as fast as you can — the first press starts the timer":"follow the pattern — the first correct key starts the timer"}
function syncCfg(){document.querySelectorAll("[data-mode]").forEach(b=>b.classList.toggle("on",b.dataset.mode===S().mode));const std=[5,10,15,30,60].includes(S().duration);document.querySelectorAll("[data-dur]").forEach(b=>b.classList.toggle("on",std?b.dataset.dur===String(S().duration):b.dataset.dur==="custom"));$("cdur").classList.toggle("hide",std);$("cdur").value=S().duration;$("seq").classList.toggle("hide",S().mode!=="sequence");$("seq").value=S().seq;if(st==="idle")$("timer").textContent=S().duration}
function restart(){cancelAnimationFrame(raf);st="idle";hits=errors=idx=0;seqT=parseSeq();if(!seqT.length)seqT=[S().a];$("result").classList.add("hide");$("arena").classList.remove("hide");$("live").classList.remove("run");$("lrate").textContent="";$("lacc").textContent="";syncCfg();renderKeys();$("arena").focus({preventScroll:true})}
function begin(){st="run";hits=errors=idx=0;per=[];dur=S().duration;started=performance.now();endAt=started+dur*1000;$("live").classList.add("run");$("hint").textContent="";tick()}
function tick(){if(st!=="run")return;const now=performance.now(),rem=Math.max(0,endAt-now);$("timer").textContent=Math.ceil(rem/1000);$("lrate").textContent=fmt(hits/Math.max(.25,(now-started)/1000))+"/s";$("lacc").textContent=Math.round(hits/Math.max(1,hits+errors)*100)+"%";if(rem<=0)return finish();raf=requestAnimationFrame(tick)}
function flash(k,cls){const el=document.querySelector(`#keys .cap.next`);if(el){el.classList.add(cls);setTimeout(()=>el.classList.remove(cls),90)}}
function handleInput(k){if(st==="idle"){if(!isBound(k))return;seqT=parseSeq();begin()}if(st!=="run")return;const now=performance.now();if(now>=endAt)return;if(now-last<10)return;last=now;
 if(k===expectedKey()){flash(k,"hit");click(1);hits++;idx++;const s=Math.min(Math.floor((now-started)/1000),dur-1);per[s]=(per[s]||0)+1}else{flash(k,"bad");click(0);errors++}
 renderKeys()}
function consistency(a){if(a.length<2)return null;const m=a.reduce((x,y)=>x+y,0)/a.length;if(!m)return 0;const sd=Math.sqrt(a.reduce((x,v)=>x+(v-m)**2,0)/a.length);return Math.max(0,Math.min(100,Math.round(100*(1-sd/m))))}
const label=s=>s.mode==="sequence"?"seq "+s.keys.map(pretty).join(" "):s.mode==="cps"?pretty(s.keys[0]):s.keys.map(pretty).join(" + ");
function finish(){if(st!=="run")return;cancelAnimationFrame(raf);st="done";const p=Array.from({length:dur},(_,i)=>per[i]||0),rate=hits/dur,acc=hits/Math.max(1,hits+errors),
 s={id:Date.now()+"-"+Math.random().toString(36).slice(2,7),mode:S().mode,rate,hits,errors,accuracy:acc,duration:dur,date:new Date().toISOString(),keys:S().mode==="sequence"?[S().seq]:[S().a,S().mode==="cps"?"":S().b],per:p,cons:consistency(p)};
 const prev=data.sessions.filter(x=>x.mode===s.mode&&label(x)===label(s)).reduce((a,x)=>Math.max(a,x.rate),0),pb=hits>0&&rate>prev&&prev>0;
 data.sessions.push(s);data.sessions=data.sessions.slice(-MAX);save();
 $("live").classList.remove("run");$("timer").textContent=dur;$("arena").classList.add("hide");$("result").classList.remove("hide");
 $("r-rate").textContent=fmt(rate,2);$("r-acc").textContent=Math.round(acc*100)+"%";
 $("r-facts").innerHTML=[["mode",s.mode],["input",label(s)],["hits",hits],["mistakes",errors],["consistency",s.cons==null?"—":s.cons+"%"],["time",dur+"s"]].map(([a,b])=>`<div class="fact"><small>${a}</small><b>${esc(b)}</b></div>`).join("");
 $("r-pb").textContent=pb?"new personal best for this input":prev===0?"first run for this input":"";
 line($("r-chart"),p,"hits per second");}
// key binding
function openBind(w){cap=w;$("bt").textContent="set "+(w==="a"?"first":"second")+" key";$("cbox").textContent="press any key";$("bind").classList.remove("hide")}
function closeBind(){cap=null;$("bind").classList.add("hide");$("arena").focus({preventScroll:true})}
function setBind(w,k){k=norm(k);const o=w==="a"?S().b:S().a;if(S().mode!=="cps"&&k===o){toast("pick two different inputs");return}S()[w]=k;save();restart()}
// presets
function applyPreset(p){S().mode=p.mode;S().a=p.a;if(p.b)S().b=p.b;S().duration=p.duration;if(p.seq)S().seq=p.seq;save();go("test");restart();toast("preset: "+p.name)}
function savePreset(n){n=n.trim().slice(0,28);if(!n)return;const s=S(),a=s.customPresets,p={name:n,mode:s.mode,a:s.a,b:s.mode==="cps"?"":s.b,duration:s.duration,seq:s.seq},i=a.findIndex(x=>x.name.toLowerCase()===n.toLowerCase());i>=0?a[i]=p:a.push(p);s.customPresets=a.slice(-30);save();toast("saved preset: "+n)}
// charts
function line(cv,vals,ylab){const h=+cv.dataset.h||160,w=cv.clientWidth||600,d=window.devicePixelRatio||1;cv.width=w*d;cv.height=h*d;cv.style.height=h+"px";const c=cv.getContext("2d");c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);if(!vals.length)return;
 const cs=getComputedStyle(document.documentElement),main=cs.getPropertyValue("--main").trim(),sub=cs.getPropertyValue("--sub").trim(),alt=cs.getPropertyValue("--alt").trim(),P={l:36,r:10,t:10,b:8},cw=w-P.l-P.r,ch=h-P.t-P.b,mx=Math.max(1,...vals)*1.15;
 c.font="11px 'Roboto Mono',monospace";c.textAlign="right";c.textBaseline="middle";c.lineWidth=1;
 for(let i=0;i<=3;i++){const y=P.t+ch*i/3;c.strokeStyle=alt;c.beginPath();c.moveTo(P.l,y);c.lineTo(w-P.r,y);c.stroke();c.fillStyle=sub;c.fillText(fmt(mx*(1-i/3),mx<10?1:0),P.l-6,y)}
 const pts=vals.map((v,i)=>({x:P.l+(vals.length===1?cw/2:cw*i/(vals.length-1)),y:P.t+ch-v/mx*ch}));
 c.strokeStyle=main;c.lineWidth=2.5;c.lineJoin="round";c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
 if(vals.length<=60){c.fillStyle=main;pts.forEach(p=>{c.beginPath();c.arc(p.x,p.y,3,0,7);c.fill()})}}
function redrawCharts(){if(page==="stats")renderStats();else if(st==="done"&&page==="test"){const s=data.sessions[data.sessions.length-1];if(s)line($("r-chart"),s.per,"")}}
// stats
const lk=d=>d.getFullYear()+"-"+d.getMonth()+"-"+d.getDate();
function streak(){const set=new Set(data.sessions.map(s=>lk(new Date(s.date))));const d=new Date();d.setHours(0,0,0,0);if(!set.has(lk(d)))d.setDate(d.getDate()-1);let n=0;while(set.has(lk(d))){n++;d.setDate(d.getDate()-1)}return n}
function heat(){const now=new Date();now.setHours(0,0,0,0);const mon=new Date(now);mon.setDate(mon.getDate()-(mon.getDay()+6)%7);const start=new Date(mon);start.setDate(start.getDate()-77),cnt={};data.sessions.forEach(s=>{const k=lk(new Date(s.date));cnt[k]=(cnt[k]||0)+1});let cells="",ml="",pm=-1;
 for(let i=0;i<84;i++){const d=new Date(start);d.setDate(start.getDate()+i);const n=cnt[lk(d)]||0,l=n?n===1?1:n<=3?2:n<=5?3:4:0;cells+=`<i data-l="${l}"${d>now?' class="fut"':""} title="${d.toLocaleDateString()}: ${n} session${n===1?"":"s"}"></i>`;if(i%7===0){const m=d.getMonth();ml+=`<span>${m!==pm?d.toLocaleString("en-US",{month:"short"}):""}</span>`;pm=m}}
 $("hm-g").innerHTML=cells;$("hm-m").innerHTML=ml}
function renderStats(){const a=data.sessions,n=a.length,hs=a.reduce((x,s)=>x+s.hits,0),er=a.reduce((x,s)=>x+s.errors,0),best=a.reduce((x,s)=>Math.max(x,s.rate),0),avg=n?a.reduce((x,s)=>x+s.rate,0)/n:0,tm=a.reduce((x,s)=>x+s.duration,0);
 $("facts").innerHTML=[["sessions",n],["best",n?fmt(best,2)+"/s":"—"],["average",n?fmt(avg,2)+"/s":"—"],["valid hits",hs.toLocaleString()],["accuracy",n?Math.round(hs/Math.max(1,hs+er)*100)+"%":"—"],["practice time",tm<60?Math.round(tm)+"s":Math.floor(tm/60)+"m "+Math.round(tm%60)+"s"],["day streak",streak()]].map(([x,y])=>`<div class="fact"><small>${x}</small><b>${y}</b></div>`).join("");
 const r=$("range").value,cut=r==="all"?0:Date.now()-r*864e5,arr=a.filter(s=>new Date(s.date).getTime()>=cut);
 $("s-chart").classList.toggle("hide",!arr.length);$("s-empty").classList.toggle("hide",!!arr.length);line($("s-chart"),arr.map(s=>s.rate));
 const rates=arr.slice(-30).map(s=>s.rate),sc=consistency(rates);$("cons").textContent=sc==null?"":sc+" / 100";$("c-chart").classList.toggle("hide",sc==null);$("c-empty").classList.toggle("hide",sc!=null);if(sc!=null)line($("c-chart"),rates);
 heat();
 const g={};a.forEach(s=>{const l=label(s),o=g[l]||(g[l]={l,n:0,b:0,t:0});o.n++;o.b=Math.max(o.b,s.rate);o.t+=s.rate});const ks=Object.values(g).sort((x,y)=>y.b-x.b);
 $("keyrec").innerHTML=ks.length?'<div class="row k head"><span>input</span><span>runs</span><span>average</span><span>best</span></div>'+ks.map(o=>`<div class="row k"><span>${esc(o.l)}</span><span>${o.n}</span><span>${fmt(o.t/o.n,2)}/s</span><b>${fmt(o.b,2)}/s</b></div>`).join(""):'<div class="empty">no sessions yet</div>';
 $("moderec").innerHTML='<div class="row m head"><span>mode</span><span>sessions</span><span>average</span></div>'+MODES.map(m=>{const b=a.filter(s=>s.mode===m);return`<div class="row m"><span>${m}</span><span>${b.length}</span><span>${b.length?fmt(b.reduce((x,s)=>x+s.rate,0)/b.length,2)+"/s":"—"}</span></div>`}).join("")}
function renderHistory(){const a=[...data.sessions].reverse();$("hist").innerHTML=a.length?'<div class="row head"><span>input</span><span>mode</span><span>rate</span><span>accuracy</span><span>date</span></div>'+a.map(s=>`<div class="row"><span>${esc(label(s))}</span><span>${s.mode}</span><b>${fmt(s.rate,2)}/s</b><span>${Math.round(s.accuracy*100)}%</span><span>${esc(new Date(s.date).toLocaleString())}</span></div>`).join(""):'<div class="empty">no sessions yet — finish a test and it shows up here</div>'}
function go(p){if(st==="run")restart();page=p;document.querySelectorAll(".page").forEach(e=>e.classList.toggle("on",e.id==="page-"+p));document.querySelectorAll("nav [data-page]").forEach(b=>b.classList.toggle("on",b.dataset.page===p));if(p==="stats")renderStats();if(p==="history")renderHistory();if(p==="test"&&st==="done")redrawCharts()}
// data
function doExport(){const u=URL.createObjectURL(new Blob([JSON.stringify({app:"Pulse Practice Lab",version:1,exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="pulse-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();setTimeout(()=>URL.revokeObjectURL(u),500);toast("exported")}
async function doImport(f){try{const j=JSON.parse(await f.text()),inc=j.data||j;if(!Array.isArray(inc.sessions))throw 0;const m=new Map(data.sessions.map(s=>[s.id,s]));let c=0;inc.sessions.map(cleanSession).filter(Boolean).forEach(s=>{m.set(s.id,s);c++});data.sessions=[...m.values()].sort((a,b)=>new Date(a.date)-new Date(b.date)).slice(-MAX);if(inc.settings){const ip=cleanPresets(inc.settings.customPresets),have=new Set(S().customPresets.map(p=>p.name.toLowerCase()));S().customPresets=[...S().customPresets,...ip.filter(p=>!have.has(p.name.toLowerCase()))].slice(-30)}save();renderHistory();if(page==="stats")renderStats();toast("imported "+c+" sessions")}catch{toast("that file isn't a pulse backup")}}
function doClear(){if(confirm("Delete all sessions and settings from this browser? Export a backup first if you want to keep them.")){data={sessions:[],settings:{...DEF,customPresets:[]}};save();applyTheme(S().theme);restart();renderHistory();if(page==="stats")renderStats();toast("data cleared")}}
// command palette
let pal={open:0,items:[],sel:0,prompt:0,committed:0};
function cmds(){const c=[],add=(g,n,run,hover)=>c.push({g,n,run,hover});
 THEMES.forEach(t=>add("theme",t[0],()=>setTheme(t[0]),()=>applyTheme(t[0])));
 MODES.forEach(m=>add("mode",m,()=>{S().mode=m;save();go("test");restart()}));
 [5,10,15,30,60].forEach(d=>add("time",d+" seconds",()=>{S().duration=d;save();go("test");restart()}));
 PRESETS.concat(S().customPresets).forEach(p=>add("preset",p.name,()=>applyPreset(p)));
 add("sound",S().sound?"turn sound off":"turn sound on",()=>{S().sound=!S().sound;save();toast("sound "+(S().sound?"on":"off"))});
 add("preset","save current setup…",()=>setTimeout(()=>openPal("",true),0));
 add("go","test",()=>go("test"));add("go","stats",()=>go("stats"));add("go","history",()=>go("history"));
 add("data","export",doExport);add("data","import",()=>$("import").click());add("data","clear all",doClear);return c}
function openPal(q="",prompt=false){pal={open:1,items:[],sel:0,prompt,committed:0};$("pal").classList.remove("hide");const i=$("pin");i.value=q;i.placeholder=prompt?"name this preset, then enter":"type a command…";filterPal()}
function closePal(){if(!pal.open)return;$("pal").classList.add("hide");pal.open=0;if(!pal.committed)applyTheme(S().theme);$("arena").focus({preventScroll:true})}
function filterPal(){if(pal.prompt){$("pl").innerHTML="";return}const q=$("pin").value.toLowerCase().trim();pal.items=cmds().filter(x=>(x.g+" "+x.n).toLowerCase().includes(q));pal.sel=Math.min(pal.sel,Math.max(0,pal.items.length-1));drawPal()}
function drawPal(){$("pl").innerHTML=pal.items.map((x,i)=>`<li data-i="${i}" class="${i===pal.sel?"sel":""}"><small>${esc(x.g)}</small>${esc(x.n)}</li>`).join("");const el=$("pl").querySelector(".sel");if(el)el.scrollIntoView({block:"nearest"});const it=pal.items[pal.sel];if(it&&it.hover)it.hover();else if(!pal.committed)applyTheme(S().theme)}
function runPal(i){const it=pal.items[i];if(!it)return;pal.committed=1;closePal();it.run()}
$("pin").addEventListener("input",()=>{pal.sel=0;filterPal()});
$("pin").addEventListener("keydown",e=>{if(e.key==="Escape"){e.preventDefault();closePal()}else if(pal.prompt&&e.key==="Enter"){e.preventDefault();const v=$("pin").value;pal.committed=1;closePal();savePreset(v)}else if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();const n=pal.items.length;if(n){pal.sel=(pal.sel+(e.key==="ArrowDown"?1:n-1))%n;drawPal()}}else if(e.key==="Enter"){e.preventDefault();runPal(pal.sel)}});
$("pl").addEventListener("click",e=>{const li=e.target.closest("li");if(li)runPal(+li.dataset.i)});
$("pl").addEventListener("mousemove",e=>{const li=e.target.closest("li");if(li&&+li.dataset.i!==pal.sel){pal.sel=+li.dataset.i;drawPal()}});
$("pal").addEventListener("mousedown",e=>{if(e.target===$("pal"))closePal()});
// global input
document.addEventListener("keydown",e=>{
 if(cap){e.preventDefault();if(e.key==="Escape")return closeBind();if(["Shift","Control","Alt","Meta","Dead"].includes(e.key))return;const w=cap;closeBind();setBind(w,e.key);return}
 if(pal.open)return;
 if(e.key==="Escape"){e.preventDefault();st==="run"?restart():openPal();return}
 if(["INPUT","SELECT","TEXTAREA"].includes(e.target.tagName))return;
 if(page==="test"&&e.key==="Tab"&&!e.shiftKey){e.preventDefault();tabArm=true;return}
 if(e.key==="Enter"&&tabArm){e.preventDefault();tabArm=false;if(page==="test")restart();return}
 tabArm=false;if(e.ctrlKey||e.metaKey||e.altKey||page!=="test")return;
 if(st==="done"){if(e.key==="Enter"){e.preventDefault();restart()}return}
 const k=norm(e.key);if(st==="run"||isBound(k)){e.preventDefault();if(!e.repeat)handleInput(k)}});
$("arena").addEventListener("mousedown",e=>{if(e.target.closest("button")||!mouseBound())return;const k="mouse:"+(["left","middle","right"][e.button]||"left");if(st==="run"||isBound(k)){e.preventDefault();handleInput(k)}});
$("arena").addEventListener("contextmenu",e=>{if(mouseBound())e.preventDefault()});
document.querySelectorAll("[data-mouse]").forEach(b=>b.onclick=()=>{if(cap){const w=cap;closeBind();setBind(w,"mouse:"+b.dataset.mouse)}});
$("bind").addEventListener("mousedown",e=>{if(e.target===$("bind"))closeBind()});
// wiring
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{S().mode=b.dataset.mode;save();restart()});
document.querySelectorAll("[data-dur]").forEach(b=>b.onclick=()=>{if(b.dataset.dur==="custom"){S().duration=S().duration===15?20:S().duration;if([5,10,15,30,60].includes(S().duration))S().duration=20;save();restart();$("cdur").focus()}else{S().duration=+b.dataset.dur;save();restart()}});
$("cdur").onchange=()=>{const v=Math.round(+$("cdur").value);if(v>=1&&v<=600){S().duration=v;save();restart()}else{toast("choose 1–600 seconds");$("cdur").value=S().duration}};
$("seq").onchange=()=>{const v=$("seq").value.trim();if(!v){$("seq").value=S().seq;return}S().seq=v;save();restart()};
document.querySelectorAll("nav [data-page]").forEach(b=>b.onclick=()=>go(b.dataset.page));
$("logo").onclick=e=>{e.preventDefault();go("test");restart()};
$("themes-btn").onclick=()=>openPal("theme ");$("cmd-btn").onclick=()=>openPal();
$("range").onchange=renderStats;$("export").onclick=doExport;$("clear").onclick=doClear;
$("import").onchange=e=>{if(e.target.files[0])doImport(e.target.files[0]);e.target.value=""};
let rt=0;window.addEventListener("resize",()=>{clearTimeout(rt);rt=setTimeout(redrawCharts,120)});
applyTheme(S().theme);restart();
})();
