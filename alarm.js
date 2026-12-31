/* Phone alerts: sound, vibration, system notifications, install, and the rising-level check.
   Notifications are sent by the page itself, so the app has to be open or still running in the
   background. Alerts to a fully closed app need a server that sends Web Push. */
const Prefs={v:Object.assign({sound:true,vib:true,asked:0},store.get('isense1:prefs')),set(k,x){this.v[k]=x;store.set('isense1:prefs',this.v)}};

const Phone={
 reg:null,install:null,framed:self!==top,
 ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),
 installed:matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,
 canVibrate:'vibrate'in navigator,
 /* on, off (not asked), blocked, install (iPhone needs the Home Screen app first), none */
 get state(){
  if(this.ios&&!this.installed&&!this.framed)return'install';
  if(this.framed||!('Notification'in self)||!('serviceWorker'in navigator)||!isSecureContext)return'none';
  return{granted:'on',denied:'blocked',default:'off'}[Notification.permission]},
 async start(){
  if(this.framed||!('serviceWorker'in navigator)||!isSecureContext)return;
  try{await navigator.serviceWorker.register('sw.js');this.reg=await navigator.serviceWorker.ready}catch{}},
 async ask(){try{await Notification.requestPermission()}catch{}return this.state},
 async notify(n){
  if(this.state!=='on')return;
  const seen=!document.hidden,o={body:n.body,tag:n.tag,renotify:true,icon:'icons/icon-192.png',badge:'icons/badge-96.png',timestamp:Date.now(),requireInteraction:n.l===2,data:n.data};
  /* While the app is on screen it sounds its own alarm, so the notification stays quiet.
     A silent notification may not carry a vibration pattern. */
  if(seen||!Prefs.v.sound&&!Prefs.v.vib)o.silent=true;else if(Prefs.v.vib)o.vibrate=PATTERN[n.l];
  try{const r=this.reg||await navigator.serviceWorker.ready;await r.showNotification(n.title,o)}catch{}},
 async clear(tag){try{(await this.reg.getNotifications({tag})).forEach(n=>n.close())}catch{}}};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();Phone.install=e;dispatchEvent(new Event('phonechange'))});
addEventListener('appinstalled',()=>{Phone.install=null;Phone.installed=true;dispatchEvent(new Event('phonechange'))});

/* Levels: 0.5 rising towards the limit, 1 watch, 2 act now */
const PATTERN={.5:[180],1:[300,150,300],2:[600,200,600,200,600]};
const Sound={
 ctx:null,timer:null,nodes:[],level:0,
 unlock(){try{this.ctx=this.ctx||new(self.AudioContext||self.webkitAudioContext)();if(this.ctx.state!=='running')this.ctx.resume()}catch{}},
 tone(f,at,len,vol,type){
  const c=this.ctx,o=c.createOscillator(),g=c.createGain(),t=c.currentTime+at;o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.015);g.gain.setValueAtTime(vol,t+len-.04);g.gain.linearRampToValueAtTime(0,t+len);
  o.connect(g).connect(c.destination);o.start(t);o.stop(t+len);this.nodes.push(o)},
 once(l){
  if(Prefs.v.sound&&this.ctx&&this.ctx.state==='running'){
   this.nodes=[];
   if(l===2)for(let i=0;i<3;i++){this.tone(960,i*.44,.2,.22,'square');this.tone(720,i*.44+.22,.2,.22,'square')}
   else if(l===1)for(let i=0;i<3;i++)this.tone(880,i*.26,.16,.4,'triangle');
   else{this.tone(587,0,.18,.35,'sine');this.tone(784,.2,.28,.35,'sine')}}
  if(Prefs.v.vib&&Phone.canVibrate)try{navigator.vibrate(PATTERN[l])}catch{}},
 /* "Act now" repeats for a minute or until silenced, watch plays three times, rising once */
 play(l){this.stop();this.level=l;let n={.5:1,1:3,2:24}[l];const go=()=>{if(n--<=0)return this.stop();this.once(l)};go();this.timer=setInterval(go,2500)},
 stop(){clearInterval(this.timer);this.timer=null;this.level=0;this.nodes.forEach(o=>{try{o.stop()}catch{}});this.nodes=[];if(Phone.canVibrate)try{navigator.vibrate(0)}catch{}}};
/* Browsers only allow sound after a touch, so the first one unlocks it. */
for(const e of['pointerup','keydown'])addEventListener(e,()=>Sound.unlock(),true);

/* Smallest one-hour rise that counts as "rising", so normal drift stays quiet */
const RISE={nh3:1.5,co2:250,co:1.5,temp:.8,rh:5};
const KEEP=5*6e4; /* a level must stay lower this long before it can alarm again */

Object.assign(App.prototype,{
 /* Compare every active kit with the level last announced, and announce anything higher. */
 check(){
  if(Prefs.wait)return;
  const now=Date.now(),lv=this.st.lv=this.st.lv||{},L=this.st.limits;let dirty=false;
  for(const x of[...this.al||[]]){const f=this.fl(x.f.id);if(!f||f.closedAt){this.drop(x.key);if(!this.al.length)Sound.stop()}}
  if(this.st.sim&&now>this.st.sim.t0+3*6e4)this.stopTest(true);
  for(const f of this.st.flocks){if(f.closedAt)continue;const age=(now-startOf(f))/DAY;
   for(const k of this.kits(f.farm))for(const m of MK){
    const v=this.at(f,k,m,now);if(v==null)continue;
    let l=level(m,v,age,L);const b=bounds(m,age,L);
    if(!l){const p=this.at(f,k,m,now-HOUR);if(p!=null&&v-p>=RISE[m]&&v+(v-p)>b[2])l=.5}
    const key=[f.id,k.id,m].join('-'),q=lv[key]||{l:0};
    if(l>q.l){lv[key]={l};dirty=true;this.raise({key,l,f,k,m,v,hi:l===.5||v>b[2],lim:l===2?(v>b[2]?b[3]:b[0]):l===.5||v>b[2]?b[2]:b[1]})}
    else if(l<q.l){if(!q.low){lv[key]={...q,low:now};dirty=true}else if(now-q.low>KEEP){lv[key]={l};dirty=true;this.drop(key)}}
    else if(q.low){lv[key]={l};dirty=true}}}
  if(dirty)this.save()},
 raise(a){
  const M=METRICS[a.m],u=a.m==='temp'||a.m==='rh'?M.unit:' '+M.unit,lim=nf(a.lim,a.m==='temp'?1:0)+u;
  a.title=a.l===.5?`${M.name} is rising`:`${M.name} is ${a.hi?'above':'below'} ${lim}`;
  a.where=`${this.farm(a.f.farm).name}, ${a.f.name}, ${a.k.name}`;
  a.tip=a.l===.5?`It could pass the ${lim} limit within the hour. ${ADVICE[a.m]||ADVICE[a.m+1]}`:ADVICE[a.m]||ADVICE[a.m+(a.hi?1:0)];
  this.al=[a,...(this.al||[]).filter(x=>x.key!==a.key)].sort((x,y)=>y.l-x.l);
  this.drawAlarm();if(a.l>=Sound.level)Sound.play(a.l);
  a.note={l:a.l,title:`${a.title}${a.l===2?', act now':''}`,body:`Now ${nf(a.v,M.dp)}${u}. ${a.where}.\n${a.tip}`,tag:this.id+a.key,data:{setup:this.id}};Phone.notify(a.note)},
 drop(key){this.al=(this.al||[]).filter(x=>x.key!==key);Phone.clear(this.id+key);this.drawAlarm()},
 drawAlarm(){
  const old=this.el.querySelector('.alarm');if(old)old.remove();
  const a=(this.al||[])[0];if(!a)return;
  const v=this.at(a.f,a.k,a.m,Date.now());if(v!=null)a.v=v;
  const M=METRICS[a.m],n=this.al.length-1,d=document.createElement('div');d.className='alarm';d.setAttribute('role','alertdialog');d.setAttribute('aria-label',a.title);
  d.innerHTML=`<div class="row"><span class="ic">${ic(M.icon)}</span><h2 class="g">${a.title}</h2>${a.l===.5?`<span class="st s1">${ic('up')}Rising</span>`:this.chip(a.l)}</div>
   <p class="val">${this.num(a.f.farm,a.k.id,a.m,a.v)}<small>${M.unit}</small></p><p class="k">${esc(a.where)}</p><p class="at">${a.tip}</p>
   <div class="acts"><button class="btn" data-a="silence">${n?`Next (${n} more)`:'Silence'}</button><button class="btn p" data-a="alarmChart">See chart</button></div>`;
  this.el.append(d)},
 silence(){const a=this.al.shift();Sound.stop();Phone.clear(this.id+a.key);this.drawAlarm();if(this.al.length)Sound.play(Math.min(1,this.al[0].l))},
 alarmChart(){const a=this.al.shift();Sound.stop();Phone.clear(this.id+a.key);this.ui.range='24h';this.hist(a.m,a.f.id,a.k.id)},
 /* A test run: one gas climbs from its normal level past both limits in 45 seconds. */
 startTest(){
  const f=this.st.flocks.find(f=>!f.closedAt);if(!f)return this.toast('Start a flock first, then run the test');
  const now=Date.now(),age=(now-startOf(f))/DAY,k=this.kits(f.farm).find(k=>!k.off),m=['nh3','co2','co'].find(m=>!level(m,this.at(f,k,m,now),age,this.st.limits))||'co2';
  this.stopTest(true);this.al=[];Sound.stop();Sound.unlock();this.st.lv={...this.st.lv,[[f.id,k.id,m].join('-')]:{l:0}};
  this.st.sim={flock:f.id,kit:k.id,m,t0:now,to:this.st.limits[m][1]*1.2};this.draw();this.toast(`${METRICS[m].name} is climbing. The first alert comes in under a minute`)},
 stopTest(quiet){const s=this.st.sim;if(!s)return;delete this.st.sim;const key=[s.flock,s.kit,s.m].join('-');delete this.st.lv[key];this.save();this.drop(key);if(!(this.al||[]).length)Sound.stop();this.draw();if(!quiet)this.toast('Test stopped')},
 pref(k){Prefs.set(k,!Prefs.v[k]);if(!Prefs.v[k])Sound.stop();else{Sound.unlock();setTimeout(()=>Sound.once(.5),60)}this.draw()},
 async allow(){
  Sound.unlock();Prefs.set('asked',Date.now());
  const p=Phone.state==='off'&&Phone.ask();this.settle(); /* sound alarms start now, even if the browser prompt is left open */
  if(p){await p;this.draw();if(this.al&&this.al[0])Phone.notify(this.al[0].note)}
  const s=Phone.state;
  this.toast(s==='on'?'Alerts are on':s==='blocked'?'Notifications are blocked in your browser settings':'Sound alerts are on')},
 later(){Prefs.set('asked',Date.now());this.settle()},
 settle(){Prefs.wait=false;dispatchEvent(new Event('alertsettled'))},
 async addApp(){const p=Phone.install;if(!p)return this.sheet('install');p.prompt();await p.userChoice;Phone.install=null;this.draw()},
 phonePanel(){
  const s=Phone.state,sw=(k,l,sub)=>`<div class="log"><span style="color:var(--ink)">${l}${sub?`<br><small class="k">${sub}</small>`:''}</span><button class="sw" role="switch" aria-checked="${Prefs.v[k]}" aria-label="${l}" data-a="pref|${k}"></button></div>`;
  const n={on:['On',''],off:['Off','<button class="btn p" data-a="sheet|notify">Turn on</button>'],blocked:['Blocked. Allow them in your browser’s site settings',''],install:['Add iSense to your Home Screen first','<button class="btn q" data-a="sheet|install">Show how</button>'],none:['Not available in this view','']}[s];
  return`<div class="panel"><div class="ph"><div><h2>Phone alerts</h2><p>Sent when a level is rising or passes its limit</p></div></div><div class="card">
   <div class="log"><span style="color:var(--ink)">Notifications<br><small class="k">${n[0]}</small></span>${n[1]}</div>
   ${sw('sound','Alarm sound')}${sw('vib','Vibration',Phone.canVibrate?'':'This browser does not let web apps vibrate')}
   ${Phone.installed||Phone.framed?'':`<div class="log"><span style="color:var(--ink)">Install the app<br><small class="k">Opens full screen from your Home Screen</small></span><button class="btn q" data-a="addApp">Install</button></div>`}</div>
   <button class="btn f ${this.st.sim?'':'p'}" style="margin-top:8px" data-a="${this.st.sim?'stopTest':'startTest'}">${this.st.sim?'Stop the test':'Test with rising levels'}</button></div>`},
 sh_notify(){
  const s=Phone.state,ask=s==='off';
  return['Get alerts when levels rise',`<p class="sub">iSense sounds an alarm and vibrates when ammonia, CO₂, CO, temperature or humidity is rising towards its limit or goes past it.</p>
   <p class="sub">${s==='on'?'Notifications are allowed on this phone. Keep the app running in the background to receive them.':ask?'Your browser will ask for permission to send notifications. Keep the app running in the background to receive them.':s==='install'?'On iPhone, notifications work once iSense is on your Home Screen: tap Share, then Add to Home Screen, and open it from there. Sound works now.':s==='blocked'?'Notifications are blocked in your browser settings. Sound still works while the app is open.':'Notifications are not available in this view. Sound works while the app is open.'}</p>
   <div class="acts" style="margin-top:18px"><button class="btn q" type="button" data-a="later">Not now</button><button class="btn p" type="button" data-a="allow">${ask||s==='on'?'Turn on alerts':'Turn on sound'}</button></div>`]},
 sh_install(){return['Install iSense',`<p class="sub">${Phone.ios?'In Safari, tap Share, then Add to Home Screen. Open iSense from the new icon and turn on notifications there.':'Open your browser menu and choose Install app or Add to Home screen.'}</p><button class="btn p f" style="margin-top:18px" data-a="close">Got it</button>`]}
});
