/* ===== أصوات تفاعلية مشتركة — عالم جدول الضرب — إعداد: أ. مآثر الغنبوصية ===== */
(function(){
  const LS='kanz_sound_prefs';
  let prefs={music:true,voice:true};
  try{prefs=Object.assign(prefs,JSON.parse(localStorage.getItem(LS))||{})}catch(e){}
  const savePrefs=()=>{try{localStorage.setItem(LS,JSON.stringify(prefs))}catch(e){}};

  /* ---------- محرّك الصوت ---------- */
  let ctx=null,master=null,unlocked=false;
  function getCtx(){
    if(!ctx){try{ctx=new(window.AudioContext||window.webkitAudioContext)();master=ctx.createGain();master.gain.value=.9;master.connect(ctx.destination)}catch(e){return null}}
    if(ctx.state==='suspended')ctx.resume();
    return ctx}
  function tone(f,d,type='sine',when=0,vol=.08,slideTo=null){const c=getCtx();if(!c)return;
    const t=c.currentTime+when,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);
    if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+d);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.02)}
  const SFX={
    tap:()=>tone(520,.08,'sine',0,.05,820),
    coin:()=>{tone(988,.08,'square',0,.04);tone(1319,.22,'square',.07,.04)},
    oops:()=>tone(330,.25,'triangle',0,.06,180),
    streak:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,.15,'triangle',i*.07,.06)),
    sparkle:()=>[1568,2093,2637].forEach((f,i)=>tone(f,.12,'sine',i*.05,.03))
  };

  /* ---------- فتح الصوت في الآيفون حتى مع الوضع الصامت ---------- */
  function unlock(){if(unlocked)return;unlocked=true;getCtx();
    try{const a=new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA');
      a.setAttribute('playsinline','');a.loop=true;a.volume=.01;const p=a.play();if(p&&p.catch)p.catch(()=>{})}catch(e){}
    if(prefs.music)startMusic()}
  ['pointerdown','touchstart','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{once:false,passive:true}));

  /* ---------- موسيقى خلفية هادئة ---------- */
  const MEL=[0,4,7,9,7,4,2,4, 0,4,7,12,9,7,4,2, 5,9,12,9,7,4,2,0, 2,4,7,4,2,0,-3,0];
  const BASS=[0,0,5,5,7,7,0,0];
  let musicTimer=null,step=0,nextT=0;
  const hz=s=>261.63*Math.pow(2,s/12);
  function schedule(){const c=getCtx();if(!c)return;const beat=.32;
    while(nextT<c.currentTime+.6){
      const t=nextT-c.currentTime;
      if(step%2===0)tone(hz(MEL[(step/2)%MEL.length]),beat*1.6,'triangle',Math.max(0,t),.022);
      if(step%8===0)tone(hz(BASS[(step/8)%BASS.length]-12),beat*3.6,'sine',Math.max(0,t),.03);
      if(step%4===2)tone(2200,.03,'square',Math.max(0,t),.004);
      nextT+=beat/2;step++}}
  function startMusic(){const c=getCtx();if(!c||musicTimer)return;nextT=c.currentTime+.1;musicTimer=setInterval(schedule,150)}
  function stopMusic(){clearInterval(musicTimer);musicTimer=null}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMusic();else if(prefs.music&&unlocked)startMusic()});

  /* ---------- صوت التعزيز ---------- */
  let arVoice=null;
  function loadV(){try{arVoice=speechSynthesis.getVoices().find(v=>/^ar/i.test(v.lang))||null}catch(e){}}
  if('speechSynthesis' in window){loadV();speechSynthesis.addEventListener&&speechSynthesis.addEventListener('voiceschanged',loadV)}
  function speak(t){if(!prefs.voice||!('speechSynthesis' in window))return;
    if(document.getElementById('mic'))return; // القسم الشفوي يتكلّم بنفسه
    try{if(speechSynthesis.speaking)return;const u=new SpeechSynthesisUtterance(t);u.lang=arVoice?arVoice.lang:'ar-SA';if(arVoice)u.voice=arVoice;u.rate=1;u.volume=.9;speechSynthesis.speak(u)}catch(e){}}
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const END_WIN=['أحسنت! لقد أنهيت المرحلة بنجاح','رائع! أنت بطل حقيقي','ممتاز! استمر في التقدّم','مذهل! أنت نجم جدول الضرب'];
  const END_TRY=['لا بأس، حاول مرة أخرى، أنت تستطيع','كدت تنجح! جرّب مرة أخرى'];

  /* ---------- اكتشاف الإجابات الصحيحة والخاطئة (أصوات فقط دون كلام) ---------- */
  let lastInput=0,streak=0,batch=null;
  ['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{lastInput=Date.now()},true));
  const ANS='.opt,.ob,.cell,.vcard,.ocard,.bcell,.mc,.mcard,.screen,.ast';
  function flush(){const b=batch;batch=null;if(!b)return;
    if(b.bad){streak=0;SFX.oops();return}
    if(b.ok&&Date.now()-lastInput<900){streak++;SFX.coin();
      if(streak===3||streak===5||streak===10||(streak>10&&streak%5===0))SFX.streak()}}
  const obs=new MutationObserver(list=>{for(const m of list){const el=m.target;if(!el.matches||!el.matches(ANS))continue;
      const old=m.oldValue||'',cl=el.className||'';
      const added=k=>new RegExp('\\b'+k+'\\b').test(cl)&&!new RegExp('\\b'+k+'\\b').test(old);
      const isOk=added('ok')||added('done')||added('on')||added('boom');
      const isBad=added('bad')||added('wrong');
      if(isOk||isBad){batch=batch||{ok:false,bad:false};if(isOk)batch.ok=true;if(isBad)batch.bad=true;queueMicrotask(flush)}}});
  function startObs(){obs.observe(document.body,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true})}

  /* ---------- صوت النقر ---------- */
  document.addEventListener('click',e=>{const b=e.target.closest('button,a');if(!b||b.matches(ANS)||b.id==='sndM'||b.id==='sndV')return;SFX.tap()},true);

  /* ---------- تعزيز صوتي عند نهاية المرحلة فقط ---------- */
  const winObs=new MutationObserver(()=>{const s=document.querySelector('.stars,.end .big');if(!s||s.dataset.snd)return;s.dataset.snd=1;streak=0;
    const win=s.matches('.stars')?!!s.querySelector('.on'):/🏆/.test(s.textContent);
    if(win){SFX.sparkle();setTimeout(SFX.streak,250)}
    if(document.getElementById('ol'))return; // نتيجة القسم الشفوي يتكلّم فيها الببغاء بنفسه
    setTimeout(()=>speak(pick(win?END_WIN:END_TRY)),900)});

  /* ---------- أزرار التحكم ---------- */
  function ui(){const st=document.createElement('style');
    st.textContent='.sndbar{position:fixed;bottom:14px;left:14px;z-index:60;display:flex;gap:6px}.sndbar button{width:44px;height:44px;border-radius:50%;border:none;font-size:20px;cursor:pointer;background:rgba(255,255,255,.92);box-shadow:0 4px 0 rgba(0,0,0,.18)}.sndbar button.off{opacity:.45;filter:grayscale(1)}@media print{.sndbar{display:none}}';
    document.head.appendChild(st);
    const bar=document.createElement('div');bar.className='sndbar';
    bar.innerHTML='<button id="sndM" title="الموسيقى">🎵</button><button id="sndV" title="التعزيز الصوتي في نهاية المرحلة">🗣️</button>';
    document.body.appendChild(bar);
    const M=bar.querySelector('#sndM'),V=bar.querySelector('#sndV');
    const sync=()=>{M.classList.toggle('off',!prefs.music);V.classList.toggle('off',!prefs.voice)};sync();
    M.onclick=()=>{prefs.music=!prefs.music;savePrefs();sync();unlock();prefs.music?startMusic():stopMusic()};
    V.onclick=()=>{prefs.voice=!prefs.voice;savePrefs();sync();if(prefs.voice){unlock();speak('التعزيز الصوتي يعمل')}}}

  function init(){ui();startObs();winObs.observe(document.body,{subtree:true,childList:true})}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();