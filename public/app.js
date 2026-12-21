'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
let az = false;
const word = (en, local) => az ? local : en;

// Navigation and touch-friendly product annotations
const nav = $('#links');
function menu(open) {
  nav.classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',String(open));
}
$('#menu').onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!e.target.closest('#menu')) menu(false);

});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {

    if (nav.classList.contains('open')) $('#menu').focus();
    menu(false);
  }
});
const links = all('nav a');
function activeSection() {
  const active = links.filter(link => $(link.hash).getBoundingClientRect().top <= 135).pop() || links[0];
  links.forEach(link => {
    if(link === active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',activeSection,{ passive:true });
window.addEventListener('resize',activeSection);

// Two language views share the same simulation state.
const translations = all('[data-az]').map(el => [el, el.textContent]);
$('#language').onclick = () => {
  az = !az;
  document.documentElement.lang = word('en','az');
  document.title = word('CardioGuard — Wearable heart monitoring concept','CardioGuard — Ürək monitorinqi üçün geyilə bilən cihaz konsepti');
  translations.forEach(([el,en]) => el.textContent = word(en, el.dataset.az));
  $('#language span').textContent = word('AZ','EN');
  $('#language').setAttribute('aria-label',word('Azərbaycan dilinə keç','Switch to English'));
  $('#viewer img').alt = word('Concept render of a navy chest strap with a small ECG sensor','EKQ sensoru olan tünd göy sinə kəmərinin konsept təsviri');
  for (const [sel, en, local] of [
    ['#model','3D model. Use arrow keys to rotate, plus or minus to zoom, and Home to reset.','3D model. Oxlarla çevirin, + və − ilə ölçünü dəyişin, Home ilə ilkin görünüşə qayıdın.'],
    ['#in','Zoom in','Yaxınlaşdır'],['#out','Zoom out','Uzaqlaşdır'],['#reset','Reset view','İlkin görünüş'],
    ['#expand','Open 3D viewer','3D modeli aç'],['#dismiss','Close viewer','Modeli bağla'],
    ['#menu','Menu','Menyu'], ['.band','Strap','Kəmər'], ['.pod','Sensor','Sensor'],
    ['.segments','Scenario','Ssenari'], ['#close','Close','Bağla'], ['#trace','Synthetic ECG','Süni EKQ']
  ]) $(sel).setAttribute('aria-label',word(en,local));
  $('#reply').setCustomValidity('');
  update();
  activeSection();
};

// No patient data, sensor readings or remote inference are involved.
const scenarios = [
  [
    ['Low','Aşağı'], ['Reference rhythm','İlkin ritm'],
    ['The example shows evenly spaced beats at rest. Use this trace as a reference for the other two scenarios.',
     'Bu nümunədə istirahət zamanı döyüntülər bərabər intervallarla təkrarlanır. Digər iki ssenarini bu qrafiklə müqayisə edin.']
  ], [
    ['High','Yüksək'], ['Faster beats during movement','Hərəkət zamanı daha sürətli döyüntülər'],
    ['The simulated heart rate rises with activity. This scenario illustrates why a faster pulse alone might not trigger an alert.',
     'Hərəkət artdıqca simulyasiyada nəbz də artır. Bu nümunə göstərir ki, təkcə sürətli nəbz xəbərdarlıq üçün kifayət etməyə bilər.']
  ], [
    ['Low','Aşağı'], ['Sample alert · Signal needs review','Nümunə bildiriş · Siqnalı yoxlamaq lazımdır'],
    ['The curve after each spike has changed despite little movement. The cause is unknown. This example flags the trace for review without making a diagnosis.',
     'Hərəkət az olsa da, hər zirvədən sonrakı əyri dəyişib. Səbəb məlum deyil. Bu nümunədə siqnal diaqnoz qoyulmadan yoxlama üçün işarələnir.']
  ]
];
const tabs = all('.segments button');
let mode = 0;
let paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let speed = 1;
let end = Signal.seconds;
const canvas = $('#trace');
const ctx = canvas.getContext('2d');
const ribbon=$('#ribbon');
function drawRibbon(){
  const r=ribbon.getContext('2d'),w=ribbon.clientWidth,h=ribbon.clientHeight;
  if(!w||!h) return;
  const scale=Math.min(devicePixelRatio,2);
  if(ribbon.width!==Math.round(w*scale)||ribbon.height!==Math.round(h*scale)){
    ribbon.width=Math.round(w*scale);ribbon.height=Math.round(h*scale);
  }
  r.setTransform(scale,0,0,scale,0,0);
  r.clearRect(0,0,w,h);
  const color=mode===2?'#ffc574':'#55f1f2';
  r.strokeStyle=color;r.lineWidth=1.65;r.lineJoin='round';
  r.shadowBlur=7;r.shadowColor=color;
  r.beginPath();
  const duration=w/177;
  for(let i=0;i<=w*2;i++){
    const t=end+(i/(2*w)-1)*duration;
    r.lineTo(i/2,h*(.652-Signal.sample(t,mode)*.54));
  }
  r.stroke();
}
function paint(force = false) {
  const visible=el=>{const r=el.getBoundingClientRect(); return r.top<innerHeight&&r.bottom>0;};
  if(visible(ribbon)) drawRibbon();
  if(!force && !visible(canvas)) return;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(window.devicePixelRatio || 1,2);
  const px = Math.round(w*scale), py = Math.round(h*scale);
  if(canvas.width !== px || canvas.height !== py) {
    canvas.width = px;
    canvas.height = py;
  }
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.strokeStyle = mode === 2 ? '#ffc574' : '#70e3fa';
  ctx.lineWidth = w < 400 ? 1.55 : 2.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  const count = Signal.seconds * Signal.hz;
  for(let i=0;i<count;i++) {
    const y = Signal.sample(end - Signal.seconds + i/Signal.hz, mode);
    ctx.lineTo(i*w/(count-1), h*(.687 - y*.58));
  }
  ctx.stroke();
}
function update() {
  const [movement, title, copy] = scenarios[mode];
  $('#rate').textContent = $('#teaserRate').textContent = Signal.rates[mode];
  $('#movement').textContent = word(...movement);
  $('#result').textContent = word(...title);
  $('#explain').textContent = word(...copy);
  $('.monitor').classList.toggle('changed',mode===2);
  tabs.forEach((b,i) => b.setAttribute('aria-pressed',String(i===mode)));
  $('#duration').textContent = word('6 seconds','6 saniyə');
  $('#pause span').textContent = paused ? word('Resume','Davam et') : word('Pause','Dayandır');
  $('#pause').classList.toggle('paused',paused);
  $('#speed').textContent = speed+'×';
  $('#speed').setAttribute('aria-label',word('Change playback speed, currently ','Sürəti dəyiş, cari sürət ')+speed+'×');
  paint();
}
tabs.forEach((b,i) => b.onclick = () => {
  mode = i;
  end = Signal.seconds;
  update();
});
$('#pause').onclick = () => { paused = !paused; update(); };
$('#speed').onclick = () => { speed = speed === 1 ? .5 : speed === .5 ? 2 : 1; update(); };
let last;
function frame(now) {
  if(last === undefined) last = now;
  if(now-last >= 32) {
    if(!paused && !$('dialog[open]')) {
      end += speed * Math.min(100, now-last)/1000;
      paint();
    }
    last = now;
  }
  requestAnimationFrame(frame);
}
new ResizeObserver(paint).observe(canvas);
new ResizeObserver(drawRibbon).observe(ribbon);
window.addEventListener('scroll',()=>{if(paused)paint()},{passive:true});
requestAnimationFrame(frame);
update();
activeSection();

// Downloads stay on the visitor's device.
function save(name, content, type) {
  const url = URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url),15000);
}
$('#csv').onclick = () => save('cardioguard-synthetic-'+['rest','exercise','change'][mode]+'.csv',Signal.csv(end,mode),'text/csv');
const dialog = $('dialog');
$('#open').onclick = () => {
  $('#saved').hidden = true;
  dialog.showModal();
};
$('#close').onclick = () => dialog.close();
$('#survey').oninput = () => {
  $('#reply').setCustomValidity('');
  $('#saved').hidden = true;
};
$('#survey').onsubmit = e => {
  e.preventDefault();
  const response = $('#reply').value.trim();
  if (!response) {
    $('#reply').setCustomValidity(word('Please add your response.','Cavabınızı yazın.'));
    $('#reply').reportValidity();
    return;
  }
  const note = ['CardioGuard — '+word('Signal change','Siqnal dəyişikliyi'),
    word('Clarity','Aydınlıq')+' — '+$('#clarity').selectedOptions[0].textContent,
    word('Next step','Növbəti addım')+' — '+response].join('\n');
  save('cardioguard-feedback.txt', note, 'text/plain');
  $('#saved').hidden = false;
};
