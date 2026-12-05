"use strict";
const SITE = window.SITE;
const $ = id => document.getElementById(id);
const el = (tag, props={}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const todo = text => el("span",{className:"todo",textContent:text});

/* тексты об авторе и контакты */
$("bio").append(SITE.bio || todo("ЗАМЕНИТЬ: рассказ о Максиме (content.js, bio)"));
$("contact").append(SITE.contact || todo("ЗАМЕНИТЬ: контакты (content.js, contact)"));

/* ===== Ближайший концерт ===== */
(function(){
  const n = SITE.next;
  const day = s => { const [y,mo,d] = s.split("-").map(Number); return new Date(y,mo-1,d); };
  const today = new Date(); today.setHours(0,0,0,0);
  const left = n ? Math.round((day(n.date)-today)/864e5) : -1;
  if (!(left >= 0)) { $("navnext").hidden = $("footnext").hidden = true; return; }
  const d = day(n.date);
  $("afisha").hidden = false;
  $("nday").textContent = d.getDate();
  $("nmonth").textContent = d.toLocaleDateString("ru-RU",{day:"numeric",month:"long"}).replace(/^\d+\s*/,"")+" "+d.getFullYear();
  $("nplace").textContent = n.place;
  $("naddress").textContent = n.address + (n.phone ? " · "+n.phone : "");
  $("ntime").append(n.time ? "Начало в "+n.time : todo("ЗАМЕНИТЬ: время начала (content.js, next.time)"));
  const word = (k) => k%10===1 && k%100!==11 ? "день" : [2,3,4].includes(k%10) && ![12,13,14].includes(k%100) ? "дня" : "дней";
  $("nleft").textContent = left === 0 ? "Сегодня" : left === 1 ? "Уже завтра" : "Через "+left+" "+word(left);
  $("nlink").append(n.link ? el("a",{className:"btn",href:n.link,target:"_blank",rel:"noopener",textContent:(n.linkText||"Подробнее")+" ↗"}) : todo("ЗАМЕНИТЬ: ссылка (content.js, next.link)"));
})();

/* ===== Просмотр фото на весь экран ===== */
const view = {i:0, s:1, x:0, y:0, back:null};
const vimg = $("vimg"), vstage = $("vstage");
const pointers = new Map();
let gesture = null, lastTap = 0;
function apply(smooth){
  vimg.classList.toggle("smooth", !!smooth && !calm);
  vimg.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.s})`;
  vstage.classList.toggle("zoomed", view.s > 1);
}
function limit(){
  const W = vstage.clientWidth, H = vstage.clientHeight;
  const k = Math.min(W/(vimg.naturalWidth||W), H/(vimg.naturalHeight||H));
  const mx = Math.max(0,((vimg.naturalWidth||W)*k*view.s - W)/2), my = Math.max(0,((vimg.naturalHeight||H)*k*view.s - H)/2);
  view.x = Math.max(-mx,Math.min(mx,view.x)); view.y = Math.max(-my,Math.min(my,view.y));
}
/* увеличение вокруг точки (координаты от центра кадра) */
function zoomTo(s, px, py){
  s = Math.max(1,Math.min(6,s));
  view.x = px - (px-view.x)*s/view.s; view.y = py - (py-view.y)*s/view.s; view.s = s;
  limit();
}
const point = e => { const r = vstage.getBoundingClientRect(); return {x:e.clientX-r.left-r.width/2, y:e.clientY-r.top-r.height/2}; };
function showPhoto(i){
  view.i = (i + SITE.photos.length) % SITE.photos.length; view.s = 1; view.x = view.y = 0;
  const p = SITE.photos[view.i];
  vimg.src = p.src; vimg.alt = p.caption;
  $("vcap").textContent = p.caption; $("vcount").textContent = (view.i+1)+" / "+SITE.photos.length;
  apply(false);
}
function openViewer(i, from){
  view.back = from; pointers.clear(); gesture = null;
  $("viewer").hidden = false; document.body.classList.add("noscroll");
  showPhoto(i); $("vclose").focus();
}
function closeViewer(){
  $("viewer").hidden = true; document.body.classList.remove("noscroll");
  if (view.back) view.back.focus({preventScroll:true});
}
$("vclose").onclick = closeViewer;
$("vprev").onclick = () => showPhoto(view.i-1);
$("vnext").onclick = () => showPhoto(view.i+1);
function startGesture(){
  const p = [...pointers.values()];
  if (p.length >= 2) gesture = {pinch:true, d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)||1, s:view.s, mx:(p[0].x+p[1].x)/2, my:(p[0].y+p[1].y)/2};
  else if (p.length === 1) gesture = {x0:p[0].x, y0:p[0].y, x:view.x, y:view.y, moved:gesture ? true : false, after:!!gesture};
}
vstage.addEventListener("pointerdown", e => {
  e.preventDefault(); vstage.setPointerCapture(e.pointerId);
  if (!pointers.size) gesture = null;
  pointers.set(e.pointerId, point(e)); startGesture();
});
vstage.addEventListener("pointermove", e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, point(e));
  const p = [...pointers.values()];
  if (gesture.pinch && p.length >= 2){
    const d = Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y), mx = (p[0].x+p[1].x)/2, my = (p[0].y+p[1].y)/2;
    view.x += mx-gesture.mx; view.y += my-gesture.my; gesture.mx = mx; gesture.my = my;
    zoomTo(gesture.s*d/gesture.d, mx, my);
  } else if (!gesture.pinch){
    const dx = p[0].x-gesture.x0, dy = p[0].y-gesture.y0;
    if (Math.hypot(dx,dy) > 8) gesture.moved = true;
    if (view.s > 1){ view.x = gesture.x+dx; view.y = gesture.y+dy; limit(); }
    else if (!gesture.after) view.x = dx;
  }
  apply(false);
});
function endPointer(e){
  if (!pointers.has(e.pointerId)) return;
  const p = pointers.get(e.pointerId); pointers.delete(e.pointerId);
  if (pointers.size) return startGesture();
  const g = gesture;
  if (e.type === "pointerup" && !g.pinch && !g.after){
    const dx = p.x-g.x0, dy = p.y-g.y0;
    if (view.s === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return showPhoto(view.i + (dx<0 ? 1 : -1));
    if (!g.moved){
      const now = performance.now();
      if (now - lastTap < 320){ if (view.s > 1) { view.s = 1; view.x = view.y = 0; } else zoomTo(2.5,p.x,p.y); lastTap = 0; }
      else lastTap = now;
    }
  }
  if (view.s <= 1.02){ view.s = 1; view.x = view.y = 0; }
  apply(true);
}
vstage.addEventListener("pointerup", endPointer);
vstage.addEventListener("pointercancel", endPointer);
vstage.addEventListener("wheel", e => { e.preventDefault(); const p = point(e); zoomTo(view.s*Math.exp(-e.deltaY*.0015),p.x,p.y); apply(false); }, {passive:false});
document.addEventListener("keydown", e => {
  if ($("viewer").hidden) return;
  if (e.key === "Escape") closeViewer();
  else if (e.key === "ArrowLeft") showPhoto(view.i-1);
  else if (e.key === "ArrowRight") showPhoto(view.i+1);
  else if (e.key === "+" || e.key === "=") { zoomTo(view.s*1.4,0,0); apply(true); }
  else if (e.key === "-") { zoomTo(view.s/1.4,0,0); apply(true); }
  else if (e.key === "Tab"){
    const f = [$("vclose"),$("vprev"),$("vnext")], k = f.indexOf(document.activeElement);
    e.preventDefault(); f[(k + (e.shiftKey ? 2 : 1)) % 3].focus();
  }
});
addEventListener("resize", () => { if (!$("viewer").hidden) { limit(); apply(false); } });

/* подвал: год и ссылки */
$("year").textContent = Math.max(2026,new Date().getFullYear()) > 2026 ? "2026–"+new Date().getFullYear() : "2026";
const links = (SITE.social || []).filter(l => l.url);
links.forEach(l => $("social").append(el("li",{},el("a",{href:l.url,target:"_blank",rel:"noopener",textContent:l.name+" ↗"}))));
if (!links.length) $("social").append(el("li",{},todo("ЗАМЕНИТЬ: ссылки на соцсети (content.js, social)")));

/* стихи */
function showPoem(i){
  const p = SITE.poems[i];
  $("ptitle").textContent = p.title;
  const lines = p.text.split("\n").map((line,k) => { const s = el("span",{textContent:line}); s.style.animationDelay = Math.min(k*.11,2)+"s"; return s; });
  if (p.draft) lines.push(todo("ЗАМЕНИТЬ: текст стихотворения (content.js, poems)"));
  $("ptext").replaceChildren(...lines);
  [...$("plist").children].forEach((b,k) => b.setAttribute("aria-pressed", k===i));
}
if (!SITE.poems.length) { $("poems").hidden = true; $("navpoems").hidden = $("footpoems").hidden = true; }
else { SITE.poems.forEach((p,i) => $("plist").append(el("button",{textContent:p.title,type:"button",onclick:()=>showPoem(i)}))); showPoem(0); }

/* фото */
SITE.photos.forEach((p,i) => {
  const frame = el("div",{className:"frame",tabIndex:0,role:"button",ariaLabel:"Открыть фото: "+p.caption});
  frame.onclick = () => openViewer(i,frame);
  frame.onkeydown = e => { if (e.key==="Enter" || e.key===" ") { e.preventDefault(); openViewer(i,frame); } };
  frame.style.setProperty("--r",p.ratio || "4/3");
  frame.append(el("img",{src:p.src,alt:p.caption,loading:"lazy",decoding:"async"}));
  frame.onpointermove = e => { const r = frame.getBoundingClientRect(); frame.style.setProperty("--x",(e.clientX-r.left)/r.width*100+"%"); frame.style.setProperty("--y",(e.clientY-r.top)/r.height*100+"%"); };
  $("gallery").append(el("figure",{},frame,el("figcaption",{textContent:p.caption})));
});

/* ===== Концерт ===== */
const videoId = new URL(SITE.video).searchParams.get("v");
const posterHome = $("poster");
function stopVideo(){
  if ($("poster") !== posterHome) $("poster").replaceWith(posterHome);
  $("now").textContent = "Концерт целиком";
  document.querySelectorAll(".program a").forEach(a => a.removeAttribute("aria-current"));
}
function watch(e, sec, end, name, link){
  /* внутри страницы ролик играет только на хостинге, иначе открывается на YouTube */
  if (window.PREVIEW || !location.protocol.startsWith("http")) return;
  e.preventDefault();
  stopSynth(); audio.pause();
  const q = "?autoplay=1&playsinline=1&rel=0&start="+sec+(end ? "&end="+end : "");
  const f = el("iframe",{src:"https://www.youtube-nocookie.com/embed/"+videoId+q, allow:"autoplay; encrypted-media; fullscreen", allowFullscreen:true, title:name, referrerPolicy:"strict-origin-when-cross-origin"});
  $("poster").replaceWith(el("div",{className:"poster", id:"poster"}, f));
  $("now").textContent = name;
  document.querySelectorAll(".program a").forEach(a => a.setAttribute("aria-current", a===link));
  if (matchMedia("(max-width:720px)").matches) $("poster").scrollIntoView({block:"nearest"});
}
posterHome.href = SITE.video;
posterHome.onclick = e => watch(e,0,0,"Концерт целиком");
const seconds = t => t.split(":").reduce((a,x) => a*60 + +x, 0);
SITE.program.forEach(([t,name],i) => {
  if (!t) return $("program").append(el("li",{className:"break",textContent:name}));
  const sec = seconds(t), next = SITE.program.slice(i+1).find(p => p[0]);
  const a = el("a",{href:SITE.video+"&t="+sec+"s", target:"_blank", rel:"noopener"}, el("span",{textContent:name}), el("time",{textContent:t}));
  a.onclick = e => watch(e, sec, next ? seconds(next[0]) : 0, name, a);
  $("program").append(el("li",{},a));
});

/* ===== Плеер песен ===== */
let mood = null;
const audio = new Audio(); audio.preload = "metadata";
const clock = s => isFinite(s) ? Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0") : "–:––";
const ICON = {play:"M8 5v14l11-7z", pause:"M6 5h4v14H6zM14 5h4v14h-4z"};
const missing = new Set();
let track = 0;
function status(){
  const s = $("status"); s.replaceChildren();
  if (missing.has(track)) s.append(todo("Запись скоро появится: "+SITE.songs[track].file));
  else s.textContent = SITE.songs[track].note || "";
}
function select(i, start){
  track = (i + SITE.songs.length) % SITE.songs.length;
  audio.src = SITE.songs[track].file;
  $("song").textContent = SITE.songs[track].title;
  [...document.querySelectorAll(".tracks button")].forEach((b,k) => b.setAttribute("aria-current", k===track));
  status(); progress();
  const m = SITE.moods.find(x => x.song === SITE.songs[track].file);
  if (start && m) choose(m,false);
  if (start) audio.play().catch(()=>{});
  live();
}
SITE.songs.forEach((s,i) => {
  const time = el("time",{textContent:""});
  $("tracks").append(el("li",{},el("button",{type:"button",onclick:()=>select(i,true)}, el("small",{textContent:String(i+1).padStart(2,"0")}), el("span",{textContent:s.title}), time)));
  const probe = new Audio(); probe.preload = "metadata";
  probe.onloadedmetadata = () => time.textContent = clock(probe.duration);
  probe.onerror = () => { missing.add(i); time.textContent = "скоро"; if (i===track) { status(); live(); } };
  probe.src = s.file;
});
const toggle = () => audio.paused ? audio.play().catch(()=>{}) : audio.pause();
$("play").onclick = () => { const m = SITE.moods.find(x => x.song === SITE.songs[track].file); if (audio.paused && m) choose(m,false); toggle(); };

/* строка «Сейчас звучит» под настроениями */
let asked = false;   /* посетитель выбрал настроение, а файла ещё нет */
function live(){
  if (!mood) return;
  const song = SITE.songs[track], mine = mood.song === song.file;
  const going = !audio.paused || audio.currentTime > 0;
  const lack = mine && asked && missing.has(track);
  $("live").hidden = !(lack || going);
  $("livebtn").hidden = lack;
  $("livetext").textContent = lack ? "Запись «"+song.title+"» скоро появится" : (audio.paused ? "На паузе: " : "Сейчас звучит: ")+song.title;
  $("livebtn").textContent = audio.paused ? "Продолжить" : "Пауза";
}
$("livebtn").onclick = toggle;

/* ===== Струны слушают песню ===== */
/* анализ звука работает на хостинге; с диска и на iPhone/iPad струны качаются плавно, звук не трогаем */
const iOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const BANDS = [[55,130],[130,230],[230,400],[400,750],[750,1600],[1600,5000]];
let music = null, an = null, spectrum, samples;
const peaks = BANDS.map(() => .2), level = [0,0,0,0,0,0];
function listen(){
  if (iOS || !location.protocol.startsWith("http")) return;
  try {
    if (!music){
      const Ctx = window.AudioContext || window.webkitAudioContext;
      music = new Ctx();
      music.resume().then(() => {
        if (music.state !== "running" || an) return;
        an = music.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = .6;
        music.createMediaElementSource(audio).connect(an); an.connect(music.destination);
        spectrum = new Uint8Array(an.frequencyBinCount); samples = new Uint8Array(an.fftSize);
      });
    } else music.resume();
  } catch(e){ an = null; }
}
/* громкость шести полос, 0..1; бас отдаётся толстым струнам */
function hear(now){
  let target;
  if (audio.paused) target = BANDS.map(() => 0);
  else if (an){
    an.getByteFrequencyData(spectrum); an.getByteTimeDomainData(samples);
    let sum = 0; for (const v of samples) sum += (v-128)*(v-128);
    const loud = Math.min(1, Math.sqrt(sum/samples.length)/128/.14);
    const hz = music.sampleRate/an.fftSize;
    target = BANDS.map(([lo,hi],i) => {
      let t = 0, n = 0; for (let k=Math.floor(lo/hz); k<=hi/hz; k++){ t += spectrum[k]; n++; }
      const v = t/n/255; peaks[i] = Math.max(v, peaks[i]*.995, .2);
      return Math.pow(v/peaks[i],3)*loud;
    });
  } else target = BANDS.map((b,i) => .22 + .12*Math.sin(now/(520+i*70)+i*1.7));
  target.forEach((t,i) => level[i] += (t-level[i])*(t>level[i] ? .55 : .12));
}
$("prev").onclick = () => select(track-1, !audio.paused);
$("next").onclick = () => select(track+1, !audio.paused);
function playing(on){
  $("player").classList.toggle("on",on);
  $("playicon").setAttribute("d", on ? ICON.pause : ICON.play);
  $("play").setAttribute("aria-label", on ? "Пауза" : "Слушать");
  if (on) { stopSynth(); stopVideo(); listen(); }
  live(); kick();
  wave();
}
audio.onplay = () => playing(true); audio.onpause = () => playing(false);
audio.onended = () => track < SITE.songs.length-1 ? select(track+1,true) : playing(false);
audio.ontimeupdate = audio.onloadedmetadata = () => progress();
$("range").oninput = e => { if (audio.duration) audio.currentTime = e.target.value/1000*audio.duration; };

/* полоса прокрутки песни в виде струны */
const wc = $("wave"), wx = wc.getContext("2d");
let waveRaf = 0, waveLast = 0, waveSeen = true;
const light = () => getComputedStyle(document.documentElement).getPropertyValue("--light").trim() || "#f0b46a";
const DPR = Math.min(devicePixelRatio||1,1.5);
function drawWave(now){
  const w = wc.clientWidth, h = wc.clientHeight, y = h/2;
  if (wc.width !== Math.round(w*DPR)) { wc.width = Math.round(w*DPR); wc.height = Math.round(h*DPR); }
  wx.setTransform(DPR,0,0,DPR,0,0); wx.clearRect(0,0,w,h);
  const part = audio.duration ? audio.currentTime/audio.duration : 0, x = 6 + part*(w-12);
  const amp = audio.paused || calm ? 0 : 9;
  wx.lineWidth = 2; wx.strokeStyle = light(); wx.beginPath();
  for (let i=0;i<=x;i+=3) wx.lineTo(i, y + Math.sin(i/11 - now/90)*amp*Math.sin(Math.PI*i/Math.max(x,1)));
  wx.stroke();
  wx.strokeStyle = "rgba(243,235,228,.28)"; wx.beginPath(); wx.moveTo(x,y); wx.lineTo(w,y); wx.stroke();
  wx.fillStyle = light(); wx.beginPath(); wx.arc(x,y,6,0,7); wx.fill();
}
function waveLoop(now){
  waveRaf = 0;
  if (now - waveLast > 32) { drawWave(now); waveLast = now; }
  if (!audio.paused && waveSeen && !document.hidden && !calm) waveRaf = requestAnimationFrame(waveLoop);
}
function wave(){ drawWave(performance.now()); if (!waveRaf && !audio.paused) waveRaf = requestAnimationFrame(waveLoop); }
function progress(){
  $("cur").textContent = clock(audio.currentTime || 0); $("dur").textContent = clock(audio.duration);
  $("range").value = audio.duration ? audio.currentTime/audio.duration*1000 : 0;
  if (!waveRaf) drawWave(performance.now());
}
new IntersectionObserver(([e]) => { waveSeen = e.isIntersecting; if (waveSeen) wave(); }).observe(wc);
document.addEventListener("visibilitychange", () => { if (!document.hidden) wave(); });

/* ===== Звук: щипковая струна (алгоритм Карплуса–Стронга) ===== */
let ac = null, soundOn = false, master;
const cache = {};
function tone(freq, when=0, vol=.5){
  if (!soundOn) return;
  let buf = cache[freq];
  if (!buf){
    const sr = ac.sampleRate, len = sr*2.6|0, n = Math.round(sr/freq);
    buf = ac.createBuffer(1,len,sr);
    const d = buf.getChannelData(0);
    let prev = 0;
    for (let i=0;i<n;i++){ prev = (prev + Math.random()*2-1)/2; d[i] = prev*1.6; }
    for (let i=n;i<len;i++) d[i] = (d[i-n] + d[i-n+1])*0.498;
    for (let i=0;i<2000;i++) d[len-1-i] *= i/2000;
    cache[freq] = buf;
  }
  const s = ac.createBufferSource(), g = ac.createGain();
  s.buffer = buf; g.gain.value = vol; s.connect(g).connect(master);
  s.start(ac.currentTime + when);
}

/* ===== Струны на сцене ===== */
const cv = $("strings"), cx = cv.getContext("2d");
const OPEN = [82.41,110,146.83,196,246.94,329.63];
const strings = OPEN.map(f => ({f, t:-1e9, amp:0, at:.5}));
let W=0, H=0, raf=0;
const yOf = i => H*(0.2 + i*0.12);

function size(){
  const r = cv.getBoundingClientRect(), d = DPR;
  W = r.width; H = r.height; cv.width = W*d; cv.height = H*d; cx.setTransform(d,0,0,d,0,0); kick();
}
function draw(now){
  cx.clearRect(0,0,W,H);
  const c = light(), ox = W*(W<720?.32:.25), oy = H*.5, R = H*.31;
  /* резонаторное отверстие с розеткой */
  cx.strokeStyle = c; cx.fillStyle = "#08050a";
  cx.beginPath(); cx.arc(ox,oy,R,0,7); cx.fill();
  [[1,.9,1],[1.07,.35,1],[1.24,.6,1],[1.29,.25,1]].forEach(([k,a,w]) => { cx.globalAlpha=a; cx.lineWidth=w; cx.beginPath(); cx.arc(ox,oy,R*k,0,7); cx.stroke(); });
  cx.globalAlpha = .55;
  for (let i=0;i<72;i++){ const a = i/72*Math.PI*2; cx.beginPath(); cx.ellipse(ox+Math.cos(a)*R*1.155, oy+Math.sin(a)*R*1.155, R*.07, R*.018, a+.8, 0, 7); cx.stroke(); }
  let moving = !audio.paused && !calm;
  hear(now);
  strings.forEach((s,i) => {
    const age = (now - s.t)/1000;
    const a = calm ? 0 : s.amp*Math.exp(-age*1.7);
    const v = calm ? 0 : level[i];
    if (a > .25 || v > .01) moving = true;
    const y = yOf(i), px = s.at*W, wob = a*Math.cos(age*(38+i*7));
    if (v > .01){
      /* стоячая волна от музыки */
      const A = v*H*.055, waves = 1 + i%3, phase = Math.cos(now/1000*(31+i*5));
      const curve = k => { cx.beginPath(); for (let x=0;x<=W+8;x+=8) cx.lineTo(x, y + k*A*Math.sin(Math.PI*waves*Math.min(x,W)/W)); cx.stroke(); };
      cx.strokeStyle = c;
      cx.globalAlpha = .1 + v*.22; cx.lineWidth = 5 + v*7; curve(phase*.5);
      cx.globalAlpha = .35 + v*.5; cx.lineWidth = 1; curve(1); curve(-1);
      cx.globalAlpha = 1; cx.lineWidth = 2.6 - i*.34; curve(phase);
      if (a <= .25) return;
    }
    const path = k => { cx.beginPath(); cx.moveTo(0,y); cx.quadraticCurveTo(px, y+wob*2*k, W, y); cx.stroke(); };
    if (a > .25){ cx.strokeStyle = c; cx.lineWidth = 1; cx.globalAlpha = .25; path(1); path(-1); path(.5); path(-.5); }
    const g = cx.createLinearGradient(0,0,W,0);
    g.addColorStop(0,"rgba(243,235,228,.12)"); g.addColorStop(Math.min(.98,Math.max(.02,s.at)), a>.25 ? c : "rgba(243,235,228,.75)"); g.addColorStop(1,"rgba(243,235,228,.2)");
    cx.strokeStyle = g; cx.globalAlpha = 1; cx.lineWidth = 2.6 - i*.34; path(1);
  });
  return moving;
}
let until = 0;
function kick(){ until = performance.now()+1400; if (!raf) raf = requestAnimationFrame(loop); }
let drawn = 0, seen = true;
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); }).observe(cv);
document.addEventListener("visibilitychange", () => { if (!document.hidden) kick(); });
function loop(now){
  let m = true;
  if (now - drawn > 32) { m = draw(now); drawn = now; }
  raf = (m || now < until) && !document.hidden && seen ? requestAnimationFrame(loop) : 0;
}
function pluck(i, at=.5, power=1, freq, when=0){
  tone(freq || strings[i].f, when, .45*power);
  setTimeout(() => { Object.assign(strings[i], {t:performance.now(), amp:H*.06*power, at}); kick(); }, when*1000);
}
let last = null;
const pos = e => { const r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width, y:e.clientY-r.top}; };
cv.addEventListener("pointermove", e => {
  const p = pos(e);
  if (last) strings.forEach((s,i) => { const y = yOf(i); if ((last.y-y)*(p.y-y) < 0) pluck(i,p.x); });
  last = p;
});
cv.addEventListener("pointerdown", e => {
  const p = pos(e); let best = 0;
  strings.forEach((s,i) => { if (Math.abs(yOf(i)-p.y) < Math.abs(yOf(best)-p.y)) best = i; });
  pluck(best,p.x); last = p;
});
cv.addEventListener("pointerleave", () => last = null);

/* ===== Настроения: короткая фраза в характере жанра ===== */
const PHRASES = {
  ballad: [[0,1,110],[.3,2,164.81],[.6,3,220],[.9,4,261.63],[1.2,5,329.63],[1.5,4,261.63],[1.9,0,87.31],[2.2,2,174.61],[2.5,3,220],[2.8,4,261.63]],
  tango:  [0,.45,.6,.9,1.2,1.65,1.8,2.1].flatMap((t,k) => (k<4 ? [146.83,220,293.66,349.23] : [110,220,277.18,329.63]).map((f,j) => [t+j*.012, j+1, f])),
  waltz:  [[0,0,82.41],[.42,3,196],[.43,4,246.94],[.84,3,196],[.85,4,246.94],[1.26,1,110],[1.68,3,220],[1.69,4,261.63],[2.1,3,220],[2.11,4,261.63],[2.52,5,329.63]],
  think:  [[0,2,146.83],[.8,4,220],[1.7,5,329.63],[2.9,3,196],[3.5,5,293.66]],
  romance:[[0,0,110],[.35,3,220],[.55,4,261.63],[.75,5,329.63],[.95,4,261.63],[1.15,3,220],[1.5,1,146.83],[1.85,3,220],[2.05,4,293.66],[2.25,5,349.23]],
  sea:    [[0,0,98],[.25,2,146.83],[.5,3,196],[.75,4,246.94],[1,5,392],[1.5,4,246.94],[1.75,3,196],[2,0,130.81],[2.25,3,196],[2.5,4,261.63],[2.75,5,329.63]]
};
const play = m => (PHRASES[m.melody] || PHRASES.ballad).forEach(([t,i,f]) => pluck(i, .3+Math.random()*.4, .8, f, t));
function choose(m, sound){
  mood = m;
  document.documentElement.style.setProperty("--light", m.color);
  [...$("picks").children].forEach((b,k) => b.setAttribute("aria-pressed", SITE.moods[k]===m));
  $("moodtext").textContent = m.text;
  if (sound) { play(m); until = performance.now()+4500; }
  kick(); setTimeout(wave, 1200); live();
}
async function pickMood(m){
  const i = SITE.songs.findIndex(s => s.file === m.song);
  const same = mood === m && i === track;
  asked = true; choose(m,false);
  if (i >= 0 && !missing.has(i)){
    if (same) toggle(); else select(i,true);
    return;
  }
  audio.pause(); if (i >= 0) select(i,false);
  choose(m,true);
}
const n = SITE.moods.length;
$("picks").style.setProperty("--cols", n <= 7 ? n : Math.ceil(n/2));
SITE.moods.forEach(m => { const b = el("button",{type:"button",className:"mood",textContent:m.name,onclick:()=>pickMood(m)}); b.style.setProperty("--c",m.color); $("picks").append(b); });

function soundLabel(){
  $("sound").setAttribute("aria-pressed", soundOn);
  $("sound").querySelector("span").textContent = soundOn ? "Выключить звук струн" : "Включить звук струн";
}
function stopSynth(){ if (soundOn) { soundOn = false; ac.suspend(); soundLabel(); } }
$("sound").onclick = async () => {
  if (soundOn) return stopSynth();
  soundOn = true;
  try {
    if (!ac){ ac = new (window.AudioContext||window.webkitAudioContext)(); master = ac.createDynamicsCompressor(); master.connect(ac.destination); }
    await ac.resume(); audio.pause(); play(mood);
  } catch(e){ soundOn = false; }
  soundLabel();
};

function fit(){
  const h = document.querySelector("h1"); h.style.fontSize = "";
  const over = () => [...h.children].some(s => { const r = document.createRange(); r.selectNodeContents(s); return r.getClientRects().length > 1; });
  for (let px = parseFloat(getComputedStyle(h).fontSize); px > 30 && over(); px -= 2) h.style.fontSize = (px-2)+"px";
}
addEventListener("resize", () => { size(); fit(); });
document.fonts.ready.then(fit);
size();
if (!calm) setTimeout(() => strings.forEach((s,i) => pluck(i, .38, 1, null, i*.09)), 500);
choose(SITE.moods[0],false);
select(0,false);
