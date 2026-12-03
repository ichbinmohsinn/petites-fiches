/* Browser application for studying the vocabulary in /vocabulary.json. */
(function(){
"use strict";

const CFG = window.APP_CONFIG || {};
const APP = CFG.appName || 'Petites Fiches';

let CATS=[], CAT={}, CARDS=[], BYID={}, BYCAT={}, BYLEVEL={};
const LEVELS=['A1','A2','B1','B2'];
const EXAM_LENGTH=12, EXAM_PASS=10;
const DAY = 86400000, INTERVALS=[0,1,3,7,14,30], SESSION_SIZE = 12;

// Local study progress
const KEY='petites-fiches-v1';
function freshProgress(){
  return {
    cards:{},
    xp:0,
    streak:0,
    lastDay:null,
    today:{date:null,n:0},
    goal:20,
    dir:'fr',
    week:{key:null,xp:0},
    games:{played:0,won:0,lastCode:null},
    since:Date.now(),
    owner:null,
  };
}

function loadProgress(){
  const defaults=freshProgress();
  try {
    const saved=JSON.parse(localStorage.getItem(KEY));
    if(!saved?.cards) return defaults;
    return {
      ...defaults,
      ...saved,
      today:saved.today || defaults.today,
      week:saved.week || defaults.week,
      games:{...defaults.games,...saved.games},
    };
  } catch {
    return defaults;
  }
}
const S=loadProgress();

function save(){
  try {
    localStorage.setItem(KEY,JSON.stringify(S));
  } catch {
    // Study can continue in memory if the browser blocks storage.
  }
}

// DOM and study helpers
const $=(sel,el=document)=>el.querySelector(sel);
const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const gClass=g=>g?('g-'+g.replace(/[\s/]/g,'')):'';
const G_LABEL={m:'masc.',f:'fém.','m/f':'m / f',pl:'plural','m pl':'masc. pl.','f pl':'fém. pl.'};
function gTag(g){ return g? `<span class="tag ${gClass(g)}">${G_LABEL[g]||g}</span>` : ''; }
function box(id){ return (S.cards[id]||{}).b||0; }
function hasLearned(id){
  const card=S.cards[id];
  return !!card && (card.learned ?? (card.b>=1));
}
function levelStats(level){
  const cards=BYLEVEL[level];
  return { learned:cards.filter(c=>hasLearned(c.id)).length, total:cards.length };
}
function unlocked(level){
  const index=LEVELS.indexOf(level);
  return index>=0 && index<=(S.unlockedLevel||0);
}
function examPassed(level){ return S.examPasses?.[level]===true; }
function levelLink(level){ return level==='A1' ? '#/' : '#/level/'+level.toLowerCase(); }
function examLink(level){ return '#/exam/'+level.toLowerCase(); }
function isDue(id,now=Date.now()){ const s=S.cards[id]; return s && s.d<=now; }
function catStats(cid){ const list=BYCAT[cid]; let learned=0,mastered=0,due=0; const now=Date.now();
  list.forEach(c=>{const b=box(c.id); if(hasLearned(c.id))learned++; if(b>=4)mastered++; if(isDue(c.id,now))due++;});
  return {total:list.length,learned,mastered,due}; }
function allDue(level){
  const now=Date.now();
  const pool=level ? BYLEVEL[level] : CARDS.filter(c=>unlocked(c.level));
  return pool.filter(c=>isDue(c.id,now));
}
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function dayStr(ts){ const d=new Date(ts); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
const todayStr=()=>dayStr(Date.now());
function todayCount(){ return S.today.date===todayStr()? S.today.n : 0; }
function currentStreak(){ const t=todayStr(), y=dayStr(Date.now()-DAY); return (S.lastDay===t||S.lastDay===y)? S.streak : 0; }
function weekKey(){ const d=new Date(); const day=(d.getDay()+6)%7; d.setHours(0,0,0,0); d.setDate(d.getDate()-day); return dayStr(d.getTime()); }

// French audio
let frVoice=null;
function pickVoice(){ if(!('speechSynthesis' in window)) return; const v=speechSynthesis.getVoices();
  frVoice=v.find(x=>/^fr[-_]FR/i.test(x.lang)&&/google|amélie|thomas|audrey|natural/i.test(x.name))||v.find(x=>/^fr[-_]FR/i.test(x.lang))||v.find(x=>/^fr/i.test(x.lang))||null; }
if('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged=pickVoice; }
function speakable(t){ return t.replace(/[()]/g,'').replace(/\s*=\s*/g,', ').replace(/\s\/\s/g,', ').replace(/…/g,'').replace(/—/g,',').replace(/\s+/g,' ').trim(); }
function speak(text){
  if(!('speechSynthesis' in window)){ toast('Audio is not supported in this browser'); return; }
  speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(speakable(text)); u.lang='fr-FR'; u.rate=.88; if(frVoice)u.voice=frVoice; speechSynthesis.speak(u);
}
let toastT; function toast(msg){ let t=$('.toast'); if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t);} t.textContent=msg; clearTimeout(toastT); toastT=setTimeout(()=>t.remove(),2600); }

// Study scheduling
function addXp(n){ S.xp+=n; const wk=weekKey(); if(S.week.key!==wk) S.week={key:wk,xp:0}; S.week.xp+=n; }
function touchDay(){ const t=todayStr(); if(S.today.date!==t){ const y=dayStr(Date.now()-DAY); S.streak=(S.lastDay===y)? S.streak+1 : 1; S.lastDay=t; S.today={date:t,n:0}; } }
function grade(id, good){
  const now=Date.now(); const s=S.cards[id]||{b:0,d:now,n:0};
  s.learned=hasLearned(id)||good;
  s.n=(s.n||0)+1;
  if(good){ s.b=Math.min(s.b+1,5); s.d=now+INTERVALS[s.b]*DAY; addXp(10); }
  else { s.b=Math.max(1,s.b-1); s.d=now+10*60*1000; addXp(2); }
  S.cards[id]=s; touchDay(); S.today.n++;
  save();
}
function buildSession(pool){
  const now=Date.now();
  const due=pool.filter(c=>isDue(c.id,now)).sort((a,b)=>S.cards[a.id].d-S.cards[b.id].d);
  const fr=pool.filter(c=>!S.cards[c.id]);
  let pick=due.slice(0,SESSION_SIZE);
  if(pick.length<SESSION_SIZE) pick=pick.concat(fr.slice(0,SESSION_SIZE-pick.length));
  if(!pick.length) pick=pool.slice().sort((a,b)=>box(a.id)-box(b.id)||S.cards[a.id].d-S.cards[b.id].d).slice(0,SESSION_SIZE);
  return shuffle(pick).map(c=>c.id);
}
function wordOfDay(cards){
  const skip=new Set(['countries','nationalities','numbers','culture','quantities']);
  const choices=cards.filter(c=>!skip.has(c.cat)&&(c.t==='noun'||c.t==='verb'||(!c.t && c.fr.length<26)));
  const pool=choices.length ? choices : cards;
  let h=2166136261; for(const ch of todayStr()){ h^=ch.charCodeAt(0); h=Math.imul(h,16777619); }
  return pool[Math.abs(h)%pool.length];
}

// Routing and navigation
function route(){ const h=location.hash.replace(/^#\/?/,'').split('/'); return {name:h[0]||'home',arg:h[1],arg2:h[2]}; }
window.addEventListener('hashchange',render);
let session=null, keyHandler=null;
document.addEventListener('keydown',e=>{ if(keyHandler && !$('#name-dialog')?.open) keyHandler(e); });

function topbar(level){
  return `<header class="top">
    <a class="brand" href="#/" aria-label="${esc(APP)} home"><span class="brand-mark" aria-hidden="true"></span>${level ? `<span class="brand-level">${level}</span>` : ''}</a>
    <div class="spacer"></div>
    <span class="pill" title="Days in a row">🔥 ${currentStreak()}</span>
    <span class="pill" title="Points earned">⭐ ${S.xp}</span>
    <button class="icon-btn" id="themeBtn" aria-label="Switch light or dark mode">◐</button>
  </header>`;
}
function footer(){
  return `<footer class="sitefoot">
    <div class="footer-credit">
      <span>Created with <span class="footer-heart" role="img" aria-label="love">♥</span> by Mohsin</span>
      <nav class="footer-socials" aria-label="Mohsin’s links">
        ${CFG.linkedinUrl ? `<a href="${esc(CFG.linkedinUrl)}" aria-label="Mohsin on LinkedIn" class="footer-social linkedin"></a>` : ''}
        <a href="https://github.com/ichbinmohsinn" aria-label="Mohsin on GitHub" class="footer-social github"></a>
        <a href="mailto:mohsinrazakazmi14@gmail.com" aria-label="Email Mohsin via Gmail" class="footer-social gmail"></a>
      </nav>
    </div>
    <div class="footer-links">
      <a href="/privacy.html">Privacy</a>
      <button class="linkbtn" id="shareBtn">Share this app</button>
    </div>
  </footer>`;
}
function bindTop(){
  const b=$('#themeBtn'); if(b) b.onclick=()=>{ const r=document.documentElement; const dark = r.dataset.theme? r.dataset.theme==='dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme= dark?'light':'dark'; try{localStorage.setItem(KEY+'-theme',r.dataset.theme);}catch(e){} };
  const sh=$('#shareBtn'); if(sh) sh.onclick=shareApp;
}
async function shareApp(){
  const data={title:APP, text:'Learn French vocabulary with me on '+APP+' 🇫🇷', url:location.origin+'/'};
  try{ if(navigator.share){ await navigator.share(data); return; } await navigator.clipboard.writeText(data.url); toast('App link copied'); }catch(e){}
}
function render(){
  keyHandler=null; stopConfetti=true;
  if(!CARDS.length) return;
  const r=route(); window.scrollTo(0,0);
  if(r.name==='level'||r.name==='exam'){
    const level=r.arg?.toUpperCase();
    if(LEVELS.includes(level)){
      if(r.name==='exam'){
        if(unlocked(level)) return renderExamIntro(level);
        history.replaceState(null,'',levelLink(level));
      }
      return renderHome(level);
    }
  }
  if((r.name==='deck'||r.name==='study') && Object.hasOwn(CAT,r.arg)){
    const deck=CAT[r.arg];
    if(!unlocked(deck.level)){
      history.replaceState(null,'',levelLink(deck.level));
      return renderHome(deck.level);
    }
    return r.name==='deck' ? renderDeck(deck.id) : startStudy(deck.id,r.arg2||'cards',deck.level);
  }
  if(r.name==='study' && r.arg==='all'){
    const level=r.arg2?.toUpperCase();
    if(!LEVELS.includes(level)) return startStudy('all','cards');
    if(unlocked(level)) return startStudy('all','cards',level);
    history.replaceState(null,'',levelLink(level));
    return renderHome(level);
  }
  if(r.name!=='home') history.replaceState(null,'','#/');
  renderHome('A1');
}

function levelNav(current){
  return `<nav class="levels" aria-label="Vocabulary levels">${LEVELS.map(level=>{
    const {learned,total}=levelStats(level);
    const status=!unlocked(level) ? 'Locked' : examPassed(level) ? 'Exam passed' : `${learned} / ${total}`;
    return `<a href="${levelLink(level)}"${level===current?' aria-current="page"':''}>
      <b>${level}</b><span>${status}</span>
    </a>`;
  }).join('')}</nav>`;
}

function greeting(){
  const name=S.learnerName;
  if(todayCount()>=S.goal) return name ? `Bravo, ${name} !` : 'Objectif atteint !';
  const hour=new Date().getHours();
  const salutation=hour>=18||hour<4 ? 'Bonsoir' : 'Bonjour';
  return name ? `${salutation}, ${name} !` : `${salutation} !`;
}

function askForName(){
  const dialog=$('#name-dialog');
  if(S.namePromptSeen || typeof dialog?.showModal!=='function') return;
  const input=$('#learner-name');
  input.addEventListener('input',()=>input.setCustomValidity(''));
  $('#name-form').addEventListener('submit',event=>{
    event.preventDefault();
    const name=input.value.trim();
    if(!name){
      input.setCustomValidity('Enter a name or choose Skip.');
      input.reportValidity();
      return;
    }
    S.learnerName=name;
    const heading=$('#greeting');
    if(heading) heading.textContent=greeting();
    dialog.close();
  });
  $('#skip-name').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    S.namePromptSeen=true;
    save();
  },{once:true});
  dialog.showModal();
}

// Home
function renderHome(level){
  const index=LEVELS.indexOf(level);
  if(!unlocked(level)){
    const previous=LEVELS[index-1], firstOpen=LEVELS[S.unlockedLevel||0];
    $('#app').innerHTML=topbar()+levelNav(level)+`
      <section class="panel level-locked">
        <h1>${level} is locked</h1>
        <p>Pass the ${previous} vocabulary exam to unlock ${level}.</p>
        <a class="cta" href="${levelLink(firstOpen)}">Study ${firstOpen}</a>
      </section>`+footer();
    bindTop();
    return;
  }
  const cards=BYLEVEL[level], decks=CATS.filter(c=>c.level===level);
  const {learned,total}=levelStats(level);
  const next=LEVELS[index+1];
  const due=allDue(level).length, n=todayCount(), pct=Math.min(100,Math.round(n/S.goal*100));
  const nx=decks.find(k=>BYCAT[k.id].some(x=>!hasLearned(x.id)))||decks[0];
  const w=wordOfDay(cards);
  let html = topbar(level) + levelNav(level) + `
  <section class="hello">
    <div><h1 id="greeting">${esc(greeting())}</h1><p>${level} · ${learned} of ${total} cards learned.</p>
      ${next && unlocked(next) ? `<p><a href="${levelLink(next)}">Continue to ${next}</a></p>` : ''}
    </div>
    <div class="today">
      <div class="row"><span class="big">${n} / ${S.goal}</span><small>cards today</small></div>
      <div class="goal" role="progressbar" aria-label="Daily goal" aria-valuemin="0" aria-valuemax="${S.goal}" aria-valuenow="${n}"><i style="width:${pct}%"></i></div>
      <a class="cta" href="#/study/${nx.id}/cards">${learned===total?'Practise': 'Study'} ${esc(nx.name)}</a>
      ${due? `<a class="cta alt level-review" href="#/study/all/${level.toLowerCase()}">Review ${due} waiting card${due>1?'s':''}</a>` : ''}
    </div>
  </section>
  <section class="panel exam-entry" aria-labelledby="exam-entry-title">
    <div>
      <h2 id="exam-entry-title">${level} vocabulary exam</h2>
      <p>${next ? `Score at least ${EXAM_PASS} out of ${EXAM_LENGTH} to unlock ${next}.` :
        `Score at least ${EXAM_PASS} out of ${EXAM_LENGTH} to complete B2.`}</p>
    </div>
    <a class="cta alt" href="${examLink(level)}">${examPassed(level) ? 'Retake exam' : 'Take exam'}</a>
  </section>
  <section class="wotd" aria-label="Word of the day">
    <span class="lbl">mot du jour</span>
    <p class="w ${gClass(w.g)}">${esc(w.fr)}${gTag(w.g)}</p>
    <p class="m">${esc(w.en)}${w.pron?` · <span style="font-family:var(--f-hand);font-size:20px">“${esc(w.pron)}”</span>`:''}</p>
    ${w.note?`<p class="n">${esc(w.note)}</p>`:''}
    <div class="acts"><button class="chip-btn" data-say="${esc(w.fr)}">🔊 Hear it</button><a class="chip-btn" href="#/deck/${w.cat}">${CAT[w.cat].emoji} ${esc(CAT[w.cat].name)} deck</a></div>
  </section>
  <label class="search"><span aria-hidden="true">🔎</span><input id="q" type="search" placeholder="Search a word in French or English" aria-label="Search words"></label>
  <div class="results" id="results" hidden></div>`;
  [...new Set(decks.map(c=>c.group))].forEach(g=>{
    html+=`<section class="group"><h2>${esc(g)}</h2><div class="grid">`;
    decks.filter(c=>c.group===g).forEach(c=>{
      const st=catStats(c.id), m=st.mastered/st.total*100, l=(st.learned-st.mastered)/st.total*100;
      html+=`<a class="fiche" href="#/deck/${c.id}">
        ${st.due?`<span class="due" title="Cards waiting for review">${st.due}</span>`:''}
        <span class="em" aria-hidden="true">${c.emoji}</span><span class="nm">${esc(c.name)}</span>
        <span class="ct">${st.learned? `${st.learned} of ${st.total} learned` : `${st.total} cards`}</span>
        <span class="bar" aria-hidden="true"><i class="m" style="width:${m}%"></i><i class="l" style="width:${l}%"></i></span></a>`;
    });
    html+=`</div></section>`;
  });
  html+=footer();
  $('#app').innerHTML=html; bindTop(); bindSay($('#app'));
  const q=$('#q'), res=$('#results');
  q.oninput=()=>{ const v=q.value.trim(); if(v.length<2){res.hidden=true;return;}
    const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
    const nv=norm(v); const hits=cards.filter(c=>norm(c.fr).includes(nv)||norm(c.en).includes(nv)).slice(0,12);
    res.hidden=false; res.innerHTML = hits.length? `<div class="list">${hits.map(c=>itemRow(c,true)).join('')}</div>` : `<div class="empty"><p>No word matches “${esc(v)}”. Try the English meaning or a shorter spelling.</p></div>`;
    bindSay(res); };
}
function itemRow(c,showCat){
  const b=box(c.id);
  return `<div class="item"><button class="say" data-say="${esc(c.fr)}" aria-label="Hear ${esc(c.fr)}">🔊</button>
    <div><div class="fr ${gClass(c.g)}">${esc(c.fr)}${gTag(c.g)}</div><div class="en">${esc(c.en)}${showCat?` · ${esc(CAT[c.cat].name)}`:''}</div></div>
    <span class="dot s${b}" title="${b>=4?'Mastered':b>=1?'Learning':'New'}"></span></div>`;
}
function bindSay(root){ root.querySelectorAll('[data-say]').forEach(b=>b.onclick=e=>{e.stopPropagation();e.preventDefault();speak(b.dataset.say);}); }

// Deck view
function renderDeck(cid){
  const c=CAT[cid], st=catStats(cid), list=BYCAT[cid];
  const hasG=list.some(x=>x.g);
  $('#app').innerHTML = topbar(c.level) + `
    <a class="back" href="${levelLink(c.level)}">← ${c.level} decks</a>
    <div class="deckhead"><span class="em" aria-hidden="true">${c.emoji}</span><div><h1>${esc(c.name)}</h1>
      <p>${st.total} cards · ${st.learned} learned · ${st.mastered} mastered${st.due?` · ${st.due} waiting for review`:''}</p></div></div>
    <div class="modes">
      <a class="mode" href="#/study/${cid}/cards"><span class="ic" aria-hidden="true">🃏</span><span><b>Flashcards</b><span>Flip, listen, and rate yourself</span></span></a>
      <a class="mode" href="#/study/${cid}/quiz"><span class="ic" aria-hidden="true">🎯</span><span><b>Quiz</b><span>Choose the correct translation</span></span></a>
    </div>
    ${hasG?`<p class="legend"><span><i style="background:var(--masc)"></i>masculine</span><span><i style="background:var(--fem)"></i>feminine</span><span><i style="background:var(--plur)"></i>plural</span></p>`:''}
    <div class="list">${list.map(x=>itemRow(x)).join('')}</div>`;
  bindTop(); bindSay($('#app'));
}

// Study sessions
function startStudy(cid, mode, level){
  const pool = cid==='all' ? allDue(level) : BYCAT[cid];
  if(!pool.length){ location.hash=levelLink(level||'A1'); return; }
  const ids = cid==='all' ? shuffle(pool.map(c=>c.id)).slice(0,20) : buildSession(pool);
  session={cid,mode,level,ids,i:0,right:0,wrong:0,requeued:new Set(),xp0:S.xp,newLearned:0};
  renderCard();
}
function studyShell(inner){
  const s=session, pct=Math.round(s.i/s.ids.length*100);
  const title = s.cid==='all' ? 'Review' : CAT[s.cid].name;
  return topbar(s.level)+`<div class="study">
    <a class="back" href="${s.cid==='all'?levelLink(s.level||'A1'):'#/deck/'+s.cid}">← ${esc(title)}</a>
    <div class="studybar">
      <div class="progress" role="progressbar" aria-label="Session progress" aria-valuemin="0" aria-valuemax="${s.ids.length}" aria-valuenow="${s.i}"><i style="width:${pct}%"></i></div>
      <div class="toggle" role="group" aria-label="Card direction">
        <button data-dir="fr" aria-pressed="${S.dir==='fr'}">FR → EN</button><button data-dir="en" aria-pressed="${S.dir==='en'}">EN → FR</button>
      </div>
    </div>${inner}</div>`;
}
function bindDir(){ document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>{S.dir=b.dataset.dir;save();renderCard();}); }
function requeue(s,c){ if(!s.requeued.has(c.id)){ s.requeued.add(c.id); s.ids.splice(Math.min(s.i+4,s.ids.length),0,c.id); } }

function renderCard(){
  const s=session; if(s.i>=s.ids.length) return renderDone();
  const c=BYID[s.ids[s.i]];
  if(s.mode==='quiz') return renderQuiz(c);
  const frSide = `<div class="word ${gClass(c.g)} ${c.fr.length>28?'long':''}">${esc(c.fr)}</div>${c.pron?`<div class="pron">“${esc(c.pron)}”</div>`:''}`;
  const enSide = `<div class="word ${c.en.length>28?'long':''}">${esc(c.en)}</div>`;
  const front = S.dir==='fr'? frSide : enSide;
  const back = S.dir==='fr'? `<div class="sub ${gClass(c.g)}">${esc(c.fr)}</div>`+enSide : frSide+`<div class="sub">${esc(c.en)}</div>`;
  const meta = `<span>${esc(CAT[c.cat].emoji)} ${esc(CAT[c.cat].name)}</span><span>${gTag(c.g)}</span>`;
  $('#app').innerHTML = studyShell(`
    <div class="stage"><button class="card" id="card" aria-label="Flashcard. Press to flip.">
      <div class="face front"><div class="meta">${meta}</div><div class="main">${front}<div class="hint">Tap to see the answer</div></div></div>
      <div class="face backside"><div class="meta">${meta}</div><div class="main">${back}${c.note?`<div class="note">${esc(c.note)}</div>`:''}</div></div>
    </button></div>
    <div class="answer" id="ans">
      <button class="say" id="sayBtn" style="grid-column:1/-1;width:auto;height:auto;padding:12px;background:var(--card);box-shadow:var(--shadow);border-radius:14px;font-size:16px;font-weight:600">🔊 Hear it</button>
    </div>
    <p class="kbd">Space flips · 1 still learning · 2 got it · S hear it</p>`);
  bindTop(); bindDir();
  const card=$('#card');
  $('#sayBtn').onclick=()=>speak(c.fr);
  card.onclick=()=>flip();
  if(S.dir==='fr') setTimeout(()=>speak(c.fr),250);
  function flip(){
    if(card.classList.contains('flipped')) { card.classList.remove('flipped'); return; }
    card.classList.add('flipped'); if(S.dir==='en') speak(c.fr);
    if(!$('#again')){
      $('#ans').insertAdjacentHTML('afterbegin',`<button class="again" id="again">Still learning</button><button class="gotit" id="got">Got it</button>`);
      $('#again').onclick=()=>answer(false); $('#got').onclick=()=>answer(true);
    }
  }
  function answer(good){
    if(good && !hasLearned(c.id)) s.newLearned++;
    grade(c.id,good); good? s.right++ : s.wrong++;
    if(!good) requeue(s,c);
    s.i++; renderCard();
  }
  keyHandler = e=>{
    if(e.target.tagName==='INPUT') return;
    if(e.code==='Space'){e.preventDefault();flip();}
    else if(e.key==='s'||e.key==='S') speak(c.fr);
    else if(card.classList.contains('flipped')&&(e.key==='1'||e.key==='2')) answer(e.key==='2');
  };
}
function makeOptions(c, toFr){
  const key = x=> toFr? x.fr : x.en;
  const sameCat=(BYCAT[c.cat]||[]).filter(x=>x.id!==c.id && key(x)!==key(c));
  const pool = sameCat.length>=3 ? sameCat : sameCat.concat(BYLEVEL[c.level].filter(x=>x.cat!==c.cat && x.t===c.t && key(x)!==key(c)));
  const seen=new Set([key(c)]); const distract=[];
  for(const x of shuffle(pool)){ if(!seen.has(key(x))){seen.add(key(x));distract.push(x);} if(distract.length===3)break; }
  return shuffle([c,...distract]);
}
function renderQuiz(c){
  const s=session, toFr = S.dir==='en';
  const key = x=> toFr? x.fr : x.en;
  const options=makeOptions(c,toFr);
  const prompt = toFr ? `<div class="word">${esc(c.en)}</div>` : `<div class="word ${gClass(c.g)}">${esc(c.fr)}</div>${c.pron?`<div style="font-family:var(--f-hand);font-size:24px;color:var(--ink-soft)">“${esc(c.pron)}”</div>`:''}`;
  $('#app').innerHTML = studyShell(`
    <div class="qcard"><div style="display:flex;justify-content:space-between;font-size:14px;color:var(--ink-soft);margin-bottom:12px"><span>${toFr?'Which is the French?':'What does it mean?'}</span><span>${toFr?'':gTag(c.g)}</span></div>
      ${prompt}<div style="margin-top:12px"><button class="say" id="sayBtn" aria-label="Hear it">🔊</button></div></div>
    <div class="opts">${options.map((o,i)=>`<button class="opt" data-id="${o.id}"><span class="k">${i+1}</span><span class="${toFr?gClass(o.g):''}" ${toFr?'style="font-family:var(--f-word);font-weight:400"':''}>${esc(key(o))}</span></button>`).join('')}</div>
    <div id="after"></div>
    <p class="kbd">Press 1 to 4 to answer, Enter to continue, or S to hear the word</p>`);
  bindTop(); bindDir();
  $('#sayBtn').onclick=()=>speak(c.fr);
  if(!toFr) setTimeout(()=>speak(c.fr),250);
  let answered=false;
  const btns=[...document.querySelectorAll('.opt')];
  function choose(btn){
    if(answered) return; answered=true;
    const good = btn.dataset.id===c.id;
    btns.forEach(b=>{ b.disabled=true; if(b.dataset.id===c.id) b.classList.add('right'); });
    if(!good) btn.classList.add('wrong');
    if(good && !hasLearned(c.id)) s.newLearned++;
    grade(c.id,good); good? s.right++ : s.wrong++;
    if(toFr||!good) speak(c.fr);
    if(!good) requeue(s,c);
    $('#after').innerHTML = `${c.note?`<p style="font-family:var(--f-hand);font-size:24px;color:var(--margin);margin:14px 4px 0;line-height:1.1">${esc(c.note)}</p>`:''}<button class="cta next" id="nextBtn">${s.i+1>=s.ids.length?'See results':'Next'}</button>`;
    $('#nextBtn').onclick=next; $('#nextBtn').focus();
  }
  function next(){ s.i++; renderCard(); }
  btns.forEach(b=>b.onclick=()=>choose(b));
  keyHandler=e=>{
    if(e.target.tagName==='INPUT') return;
    if(!answered && /^[1-4]$/.test(e.key) && btns[+e.key-1]) choose(btns[+e.key-1]);
    else if(answered && e.key==='Enter'){ e.preventDefault(); next(); }
    else if(e.key==='s'||e.key==='S') speak(c.fr);
  };
}
function renderDone(){
  keyHandler=null;
  const s=session, total=s.right+s.wrong, acc= total? Math.round(s.right/total*100):0, gained=S.xp-s.xp0;
  const title = acc>=90?'Excellent !':acc>=70?'Très bien !':acc>=50?'Pas mal !':'Courage !';
  const scrawl = acc>=90?'bravo !':acc>=70?'keep it up':acc>=50?'getting there':'practice makes perfect';
  $('#app').innerHTML = topbar(s.level)+`<section class="done">
    <h1>${title}</h1><span class="scrawl">${scrawl}</span>
    <div class="stats"><div class="stat"><b>${acc}%</b><span>correct</span></div><div class="stat"><b>+${gained}</b><span>points</span></div><div class="stat"><b>${s.newLearned}</b><span>new cards learned</span></div></div>
    <div class="btns">
      ${s.cid==='all'?'':`<a class="cta" href="#/study/${s.cid}/${s.mode}" id="again2">Study 12 more</a>`}
      ${s.cid==='all'?'':`<a class="cta alt" href="#/study/${s.cid}/${s.mode==='quiz'?'cards':'quiz'}">Switch to ${s.mode==='quiz'?'flashcards':'quiz'}</a>`}
      <a class="back" style="justify-content:center;margin-top:6px" href="${levelLink(s.level||'A1')}">Back to decks</a>
    </div></section>`;
  bindTop();
  const ag=$('#again2'); if(ag) ag.onclick=e=>{ e.preventDefault(); startStudy(s.cid,s.mode,s.level); };
  if(acc>=70) confetti();
}

// Level exams
function examKey(text){
  return text.normalize('NFC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.!?]+$/,'').trim();
}

function makeExam(level){
  const cards=BYLEVEL[level], counts={fr:new Map(),en:new Map()};
  for(const card of cards){
    for(const lang of ['fr','en']){
      const key=examKey(card[lang]);
      counts[lang].set(key,(counts[lang].get(key)||0)+1);
    }
  }
  const eligible=cards.filter(card=>['fr','en'].every(lang=>counts[lang].get(examKey(card[lang]))===1));
  const decks=new Map();
  for(const card of shuffle(eligible)){
    if(!decks.has(card.cat)) decks.set(card.cat,[]);
    decks.get(card.cat).push(card);
  }
  const prompts=[];
  while(prompts.length<EXAM_LENGTH && decks.size){
    for(const [id,deck] of decks){
      prompts.push(deck.pop());
      if(!deck.length) decks.delete(id);
      if(prompts.length===EXAM_LENGTH) break;
    }
  }
  if(prompts.length<EXAM_LENGTH) return [];
  return prompts.map((card,index)=>{
    const from=index%2===0 ? 'fr' : 'en', to=from==='fr' ? 'en' : 'fr';
    const related=shuffle(BYCAT[card.cat].filter(candidate=>candidate.t===card.t));
    const distractors=[...related,...shuffle(BYCAT[card.cat]),...shuffle(cards)];
    const distinct=new Map([[examKey(card[to]),card[to]]]);
    for(const candidate of distractors){
      const label=candidate[to], key=examKey(label);
      if(!distinct.has(key)) distinct.set(key,label);
      if(distinct.size===4) break;
    }
    const options=shuffle([...distinct.values()]);
    return { prompt:card[from], from, to, options, correct:card[to] };
  });
}

function examShell(level,body){
  $('#app').innerHTML=topbar(level)+`<section class="study exam">
    <a class="back" href="${levelLink(level)}">← ${level} decks</a>
    ${body}
  </section>`;
  bindTop();
  $('#exam-heading').focus();
}

function renderExamIntro(level){
  const next=LEVELS[LEVELS.indexOf(level)+1];
  examShell(level,`<div class="panel">
    <h1 id="exam-heading" tabindex="-1">${level} vocabulary exam</h1>
    <p>Answer ${EXAM_LENGTH} questions from the ${level} decks, in both French and English. You’ll see your score and corrections at the end.</p>
    <p>${next ? `Get at least ${EXAM_PASS} right to unlock ${next}.` :
      `Get at least ${EXAM_PASS} right to complete B2.`} You can try again.</p>
    <button type="button" class="cta" id="exam-start">Start exam</button>
  </div>`);
  $('#exam-start').onclick=()=>{
    const questions=makeExam(level);
    if(questions.length!==EXAM_LENGTH){ toast('This exam is unavailable.'); return; }
    renderExamQuestion({level,questions,answers:[]});
  };
}

function renderExamQuestion(attempt){
  const {level,questions,answers}=attempt;
  const index=answers.length, question=questions[index];
  const {prompt,from,to,options}=question;
  examShell(level,`
    <h1 id="exam-heading" tabindex="-1">${level} exam</h1>
    <form id="exam-form">
      <fieldset>
        <legend>Question ${index+1} of ${questions.length} · Translate into ${to==='fr'?'French':'English'}</legend>
        <p class="exam-prompt" lang="${from}">${esc(prompt)}</p>
        <div class="opts">${options.map((option,i)=>`<label class="opt exam-option">
          <input type="radio" name="answer" value="${i}" required>
          <span lang="${to}">${esc(option)}</span>
        </label>`).join('')}</div>
      </fieldset>
      <button class="cta next">${index+1===questions.length?'Submit exam':'Next question'}</button>
    </form>`);
  $('#exam-form').onsubmit=event=>{
    event.preventDefault();
    const selected=new FormData(event.currentTarget).get('answer');
    if(selected===null) return;
    answers.push(options[Number(selected)]);
    if(answers.length===questions.length) renderExamResult(attempt);
    else renderExamQuestion(attempt);
  };
}

function renderExamResult({level,questions,answers}){
  const missed=questions.filter((question,index)=>answers[index]!==question.correct);
  const score=questions.length-missed.length, passed=score>=EXAM_PASS;
  const nextIndex=LEVELS.indexOf(level)+1, next=LEVELS[nextIndex];
  if(passed){
    S.examPasses={...S.examPasses,[level]:true};
    if(next) S.unlockedLevel=Math.max(S.unlockedLevel||0,nextIndex);
    save();
  }
  examShell(level,`<div class="panel">
    <h1 id="exam-heading" tabindex="-1">${level} exam ${passed?'passed':'results'}</h1>
    <p><strong>${score} of ${questions.length} correct.</strong>
      ${passed ? (next ? `${next} is unlocked.` : 'You completed the B2 vocabulary exam.') :
        `You need ${EXAM_PASS} correct answers to pass.`}</p>
    ${missed.length ? `<details class="exam-corrections">
      <summary>Review ${missed.length} missed ${missed.length===1?'answer':'answers'}</summary>
      <ul>${missed.map(question=>`<li><span lang="${question.from}">${esc(question.prompt)}</span>
        <strong lang="${question.to}">${esc(question.correct)}</strong></li>`).join('')}</ul>
    </details>` : ''}
    ${passed && next ? `<a class="cta" href="${levelLink(next)}">Start ${next}</a>` : ''}
    <button type="button" class="cta alt level-review" id="exam-retry">Retake exam</button>
  </div>`);
  $('#exam-retry').onclick=()=>renderExamIntro(level);
  if(passed) confetti();
}

// Session animation
let stopConfetti=false;
function confetti(){
  stopConfetti=false;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=$('#confetti'), ctx=cv.getContext('2d'); const W=cv.width=innerWidth, H=cv.height=innerHeight;
  const cs=getComputedStyle(document.documentElement); const cols=['--masc','--fem','--hl','--good','--plur'].map(v=>cs.getPropertyValue(v).trim());
  const P=Array.from({length:120},()=>({x:W/2+(Math.random()-.5)*120,y:H*.35,vx:(Math.random()-.5)*12,vy:-Math.random()*12-4,r:Math.random()*6+4,c:cols[Math.floor(Math.random()*cols.length)],a:Math.random()*6,va:(Math.random()-.5)*.3}));
  let t=0; (function tick(){ ctx.clearRect(0,0,W,H); P.forEach(p=>{p.vy+=.35;p.x+=p.vx;p.y+=p.vy;p.a+=p.va;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.fillStyle=p.c;ctx.fillRect(-p.r/2,-p.r/4,p.r,p.r/2);ctx.restore();});
    if(++t<150 && !stopConfetti) requestAnimationFrame(tick); else ctx.clearRect(0,0,W,H); })();
}

// Application startup
async function boot(){
  try{
    const res=await fetch('/vocabulary.json',{cache:'no-cache'});
    const RAW=await res.json();
    CATS = RAW.cats.map(([id,name,emoji,group,level])=>({id,name,emoji,group,level}));
    CAT = Object.fromEntries(CATS.map(c=>[c.id,c]));
    CARDS = RAW.cards.map(([id,fr,en,g,t,pron,note,ci])=>({id,fr,en,g,t,pron,note,cat:CATS[ci].id,level:CATS[ci].level}));
    BYID = Object.fromEntries(CARDS.map(c=>[c.id,c]));
    BYCAT = {}; CARDS.forEach(c=>(BYCAT[c.cat]=BYCAT[c.cat]||[]).push(c));
    BYLEVEL = Object.fromEntries(LEVELS.map(level=>[level,CARDS.filter(c=>c.level===level)]));
  }catch(e){ $('#app').innerHTML='<div class="empty"><p>The word list could not load. Check your connection and reload the page.</p></div>'; return; }
  render();
  askForName();
}
boot();
})();
