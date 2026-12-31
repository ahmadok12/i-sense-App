/* App shell and screens. One App per setup; each keeps its own flocks in this browser. */
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const IC={live:'M3 12h4l3-7 4 14 3-7h4',hist:'M4 4v16h16M8 15l4-5 3 3 5-6',flock:'M4 13c0-5 3-8 6.500-8 2.500 0 3.500 2 3.500 4l6-1c0 6-3 10-8.500 10C7.500 18 4 16.500 4 13ZM10 18v3M13 18v3M9 9h.01M4 11l-2 1 2 1',bell:'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15ZM10 21h4',kit:'M7 7h10v10H7ZM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
 plus:'M12 5v14M5 12h14',up:'M7 17 17 7M9 7h8v8',down:'M7 7l10 10M17 9v8H9',flat:'M5 12h14',chev:'M6 9l6 6 6-6',back:'M15 5l-7 7 7 7',x:'M6 6l12 12M18 6 6 18',ok:'M5 13l4 4L19 7',warn:'M12 4 21 20H3ZM12 10v4M12 17h.01',set:'M4 8h9M17 8h3M4 16h3M11 16h9M15 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
 nh3:'M4 9h10a3 3 0 1 0-3-3M4 14h13a3 3 0 1 1-3 3M4 19h5',cloud:'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.500 4.300 4.300 0 0 0 7 18Z',flame:'M12 3c1 4 5 5.500 5 10.500a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1.500 2 2 2C12 8 10.500 6 12 3Z',temp:'M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8',drop:'M12 3c4 5 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6 6-11Z',edit:'M4 20l1-4L16 5l3 3L8 19ZM14 7l3 3',off:'M4 4l16 16M8.500 15a5 5 0 0 1 7 0M5 11.500a10 10 0 0 1 4-2.400M19 11.500a10 10 0 0 0-5-2.700M12 19h.01'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;
const BREEDS=['Ross 308','Cobb 500','Arbor Acres','Hubbard','Other'];
const KC=['#f05209','#3f2817'];
const fday=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const fhr=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const dur=ms=>{const h=ms/HOUR;return h<1?'under 1 h':h<48?Math.round(h)+' h':Math.round(h/24)+' days'};
const ADVICE={
 nh3:'Raise minimum ventilation and check for wet litter under the drinkers.',
 co2:'Raise minimum ventilation and check that heaters vent outside.',
 co:'Check heaters for poor combustion and air the farm before anyone stays inside.',
 temp1:'Increase airflow or cooling. Look for birds panting.',temp0:'Check heaters and close draughts. Look for birds huddling.',
 rh1:'Ventilate and check the drinkers for leaks.',rh0:'Mist or fog lightly, above all in the first days.'};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}},del(k){try{localStorage.removeItem(k)}catch{}}};

class App{
 constructor(id,saved){
  this.id=id;this.def=SETUPS[id];this.load();
  this.ui=Object.assign({tab:'live',farm:this.def.farms.length>1?null:this.def.farms[0].id,kit:'all',m:null,hm:'nh3',range:'24h',hf:null,flock:null,af:'open',sheet:null,all:false},saved&&saved.ui);
  this.draft=saved&&saved.draft;
  this.unit=document.createElement('section');this.unit.className='unit';this.unit.setAttribute('aria-label',this.def.pick);
  this.unit.innerHTML=`<h2>${this.def.label}, <span>${this.def.sub}</span></h2><div class="phone"></div>`;
  this.el=this.unit.lastElementChild;
  this.el.onclick=e=>{const b=e.target.closest('[data-a]');if(b){const[a,...r]=b.dataset.a.split('|');this[a](...r)}else if(e.target.classList.contains('veil'))this.close()};
  this.el.onchange=e=>{const c=e.target.dataset.c;if(c)this[c](e.target.value)};
  this.el.onsubmit=e=>{e.preventDefault();this[e.target.dataset.s](Object.fromEntries(new FormData(e.target)),e.target)};
  this.el.onkeydown=e=>{if(!this.ui.sheet)return;if(e.key==='Escape')this.close();
   if(e.key==='Tab'){const f=[...this.el.querySelectorAll('.sheet button,.sheet input,.sheet select')].filter(x=>!x.disabled),a=document.activeElement;if(e.shiftKey&&a===f[0]){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&a===f.at(-1)){e.preventDefault();f[0].focus()}}}}
 load(){
  const s=store.get('isense1:'+this.id);
  this.st=s&&s.flocks?s:{flocks:this.def.flocks(),acks:{},limits:structuredClone(LIMITS),kits:{},eventAt:Date.now()};
  if(Date.now()-this.st.eventAt>20*HOUR)this.st.eventAt=Date.now(); /* keep the demo event current on a later visit */
  this.st.events=this.def.events;this.cache={};this.save()}
 save(){const{events,...s}=this.st;store.set('isense1:'+this.id,s);this.cache={}}
 /* ---------- data access ---------- */
 farm(id){return this.def.farms.find(f=>f.id===id)}
 fl(id){return this.st.flocks.find(f=>f.id===id)}
 active(farm){return this.st.flocks.find(f=>f.farm===farm&&!f.closedAt)}
 kits(farm){return this.farm(farm).kits.map(k=>({...k,...this.st.kits[k.id]}))}
 get multi(){return this.def.farms.length>1}
 get pair(){return this.def.farms[0].kits.length>1}
 at(f,k,m,t){return t<startOf(f)?null:sample(k,m,t,f,this.st)}
 /* status now for a farm: value per metric (average of kits) and the worst kit's level */
 now(farm,kit='all'){
  const f=this.active(farm);if(!f)return null;const t=Date.now(),age=(t-startOf(f))/DAY,ks=this.kits(farm).filter(k=>kit==='all'||k.id===kit),o={};
  for(const m of MK){const vs=ks.map(k=>({k,v:this.at(f,k,m,t)})),g=vs.filter(x=>x.v!=null),lv=g.map(x=>level(m,x.v,age,this.st.limits));
   const lvl=Math.max(0,...lv),w=g[lv.indexOf(lvl)];
   o[m]={v:g.length?g.reduce((a,x)=>a+x.v,0)/g.length:null,vs,lvl,worst:w,hi:w&&lvl?w.v>bounds(m,age,this.st.limits)[2]:false}}
  const off=ks.filter(k=>k.off);
  return{f,age,o,off,lvl:Math.max(...MK.map(m=>o[m].lvl)),worst:[...MK].sort((a,b)=>o[b].lvl-o[a].lvl)[0]}}
 /* hourly samples of a flock (plus the current moment), cached for the hour */
 hourly(f,k,m,from){
  const end=endOf(f),s=Math.max(startOf(f),from||0),key=[f.id,k.id,m,s,Math.floor(end/HOUR)].join();
  if(this.cache[key])return this.cache[key];
  const a=[];for(let t=Math.ceil(s/HOUR)*HOUR;t<=end;t+=HOUR)a.push({t,v:this.at(f,k,m,t)});
  if(!f.closedAt)a.push({t:end,v:this.at(f,k,m,end)});
  return this.cache[key]=a}
 alerts(f,all){
  const out=[],from=all?0:Math.floor((Date.now()-7*DAY)/HOUR)*HOUR,s0=startOf(f);
  for(const k of this.kits(f.farm)){
   if(k.off&&!f.closedAt)out.push({id:f.id+k.id+'off',f,k,off:true,t0:this.st.eventAt-k.off*HOUR,open:true,lvl:2});
   for(const m of MK){let r=null;const a=this.hourly(f,k,m,from);
    a.forEach((p,i)=>{const age=(p.t-s0)/DAY,l=level(m,p.v,age,this.st.limits);
     if(l){const b=bounds(m,age,this.st.limits),hi=p.v>b[2],d=hi?p.v-b[2]:b[1]-p.v;
      if(!r||r.hi!==hi)r&&out.push(r),r={f,k,m,hi,t0:p.t,t1:p.t,pk:p.v,d,lvl:l,n:0};
      r.t1=p.t;r.n++;r.lvl=Math.max(r.lvl,l);if(d>r.d)r.d=d,r.pk=p.v}
     if(r&&(!l||i===a.length-1)){r.open=!!l&&!f.closedAt;if(r.n>1||r.open)out.push(r);r=null}})}}
  out.forEach(r=>r.id=r.id||[f.id,r.k.id,r.m,Math.floor(r.t0/HOUR)].join('-'));
  return out.sort((a,b)=>b.open-a.open||b.lvl-a.lvl||b.t0-a.t0)}
 allAlerts(){return this.st.flocks.filter(f=>!f.closedAt).flatMap(f=>this.alerts(f)).sort((a,b)=>b.open-a.open||(a.open?b.lvl-a.lvl:0)||b.t0-a.t0)}
 unseen(){return this.allAlerts().filter(a=>a.open&&!this.st.acks[a.id]).length}
 /* ---------- actions ---------- */
 go(tab,arg){
  const u=this.ui;u.sheet=null;
  if(tab==='live'&&this.multi&&arg===undefined)u.farm=null;
  if(tab==='flocks')u.flock=arg||null;
  u.tab=tab;u.all=false;this.draw(true)}
 open(farm){this.ui.tab='live';this.ui.farm=farm;this.ui.kit='all';this.ui.m=null;this.draw(true)}
 setKit(k){this.ui.kit=k;this.draw()}
 setM(m){this.ui.m=m;this.draw()}
 setHM(m){this.ui.hm=m;this.draw()}
 setRange(r){this.ui.range=r;this.ui.all=false;this.draw()}
 setHF(f){this.ui.hf=f;this.ui.kit='all';this.ui.all=false;this.draw()}
 setAF(v){this.ui.af=v;this.draw()}
 more(){this.ui.all=!this.ui.all;this.draw()}
 ack(id){this.st.acks[id]=Date.now();this.save();this.draw();this.toast('Marked as seen',()=>{delete this.st.acks[id];this.save();this.draw()})}
 sheet(name,arg){this.back=document.activeElement&&document.activeElement.dataset.a;this.draft=null;this.ui.sheet=[name,arg];this.draw()}
 close(){this.ui.sheet=null;this.draft=null;this.draw();const b=this.back&&this.el.querySelector(`[data-a="${CSS.escape(this.back)}"]`);b&&b.focus()}
 toast(msg,undo){clearTimeout(this.tt);this.undo=undo;this.msg=msg;this.drawToast();this.tt=setTimeout(()=>{this.msg=null;this.drawToast()},6000)}
 doUndo(){const u=this.undo;this.msg=null;this.drawToast();u&&u()}
 snap(msg,fn){const b=JSON.stringify(this.st.flocks),u={...this.ui,sheet:null};fn();this.save();this.ui.sheet=null;this.draw(true);this.toast(msg,()=>{this.st.flocks=JSON.parse(b);this.ui=u;this.save();this.draw(true)})}
 fail(form,msg,name){form.querySelector('.err').textContent=msg;const f=form.elements[name];f&&f.focus()}
 saveFlock(d,form){
  const id=d.id,cur=id&&this.fl(id),farm=cur?cur.farm:d.farm,birds=+d.birds,plan=+d.plan,name=d.name.trim(),today=ymd(Date.now());
  if(!name)return this.fail(form,'Give the flock a name.','name');
  if(this.st.flocks.some(f=>f.farm===farm&&f.id!==id&&f.name.toLowerCase()===name.toLowerCase()))return this.fail(form,`${this.farm(farm).name} already has a flock called ${name}.`,'name');
  if(!d.placed||d.placed>today)return this.fail(form,'The placement date can be today or earlier.','placed');
  if(mid(d.placed)<Date.now()-70*DAY&&!(cur&&cur.closedAt))return this.fail(form,'That is over 70 days ago. Check the placement date.','placed');
  if(!(birds>0&&Number.isInteger(birds)))return this.fail(form,'Enter how many birds were placed.','birds');
  if(cur&&birds<=dead(cur))return this.fail(form,`This flock already has ${dead(cur)} deaths logged. Birds placed must be higher.`,'birds');
  if(!(plan>=20&&plan<=70))return this.fail(form,'Planned days must be between 20 and 70.','plan');
  const startAt=d.placed===today?(cur&&cur.startAt)||Date.now():undefined,s=startAt||mid(d.placed),e=cur&&cur.closedAt?cur.closedAt:Infinity;
  if(s>=e)return this.fail(form,'Placement must be before the closing date.','placed');
  const clash=this.st.flocks.find(f=>f.farm===farm&&f.id!==id&&startOf(f)<e&&(f.closedAt||Infinity)>s);
  if(clash)return this.fail(form,clash.closedAt?`${clash.name} was still in this farm until ${fday(clash.closedAt)}. Pick a later date.`:`${clash.name} is in this farm from ${fday(startOf(clash))}.`,'placed');
  if(cur&&cur.logs.some(l=>l.d<d.placed))return this.fail(form,'Some log entries are older than that date. Remove them first.','placed');
  const v={name,breed:d.breed,placed:d.placed,birds,plan,startAt};
  this.snap(cur?'Flock updated':`${name} started`,()=>{if(cur)Object.assign(cur,v);else{const n={id:'n'+Date.now().toString(36),farm,logs:[],...v};this.st.flocks.unshift(n);this.ui.tab='flocks';this.ui.flock=n.id}})}
 saveLog(d,form){
  const f=this.fl(d.id),n=+(d.n||0),g=+(d.g||0);
  if(!n&&!g)return this.fail(form,'Enter deaths, a weight, or both.','n');
  if(n<0||!Number.isInteger(n)||n>f.birds-dead(f))return this.fail(form,`Deaths must be a whole number up to ${nf(f.birds-dead(f),0)}.`,'n');
  if(g&&(g<20||g>7000))return this.fail(form,'Average weight should be between 20 and 7,000 g.','g');
  if(!d.d||d.d<f.placed||d.d>ymd(endOf(f)))return this.fail(form,`Pick a date from ${fday(mid(f.placed))} to ${fday(endOf(f))}.`,'d');
  this.snap('Entry saved',()=>{const l={id:'l'+Date.now().toString(36),d:d.d};if(n)l.n=n;if(g)l.g=g;f.logs.push(l)})}
 delLog(fid,lid){this.snap('Entry removed',()=>{const f=this.fl(fid);f.logs=f.logs.filter(l=>l.id!==lid)})}
 saveClose(d,form){
  const f=this.fl(d.id),left=f.birds-dead(f),sold=+d.sold;
  if(d.sold===''||sold<0||!Number.isInteger(sold)||sold>left)return this.fail(form,`Birds sold must be a whole number up to ${nf(left,0)}.`,'sold');
  this.snap(`${f.name} closed`,()=>{f.closedAt=Date.now();f.sold=sold;if(+d.g>0)f.logs.push({id:'l'+Date.now().toString(36),d:ymd(Date.now()),g:+d.g})})}
 reopen(id){this.snap('Flock reopened',()=>{const f=this.fl(id);delete f.closedAt;delete f.sold})}
 del(id){this.snap('Flock deleted',()=>{this.st.flocks=this.st.flocks.filter(f=>f.id!==id);this.ui.flock=null;if(this.ui.hf===id)this.ui.hf=null})}
 saveKit(d,form){if(!d.name.trim())return this.fail(form,'Give the kit a name.','name');this.st.kits[d.id]={name:d.name.trim(),place:d.place.trim()};this.save();this.close();this.toast('Kit updated')}
 saveLimits(d,form){
  const L={};for(const m of MK){const a=+d[m+0],b=+d[m+1];if(!(a>0&&b>a))return this.fail(form,`${METRICS[m].name}: the second number must be higher than the first.`,m+0);L[m]=[a,b]}
  this.st.limits=L;this.save();this.close();this.toast('Limits saved')}
 resetLimits(){this.st.limits=structuredClone(LIMITS);this.save();this.close();this.toast('Default limits restored')}
 reset(){store.del('isense1:'+this.id);this.load();Object.assign(this.ui,{sheet:null,flock:null,hf:null,kit:'all',tab:'live',farm:this.multi?null:this.def.farms[0].id});this.draw(true);this.toast('Demo data reset')}
 async copy(){
  const f=this.histFlock(),{rows}=this.table(f),t=rows.map(r=>r.map(c=>String(c.x??c).replace(/,/g,'')).join(',')).join('\n');
  try{await navigator.clipboard.writeText(`${this.farm(f.farm).name} ${f.name} ${METRICS[this.ui.hm].name} (${METRICS[this.ui.hm].unit})\n${t}`);this.toast('Table copied as CSV')}catch{this.toast('Copying was blocked by the browser')}}
 /* ---------- drawing ---------- */
 draw(top){
  const old=this.el.querySelector('.scr'),y=top||!old?0:old.scrollTop,chips=this.el.querySelector('.chips'),cx=chips&&chips.scrollLeft,u=this.ui,
   ae=document.activeElement,k=this.el.contains(ae)&&ae.dataset.a;
  const veil=this.el.querySelector('.veil'),keep=veil&&u.sheet&&u.sheet===this.shown?veil:null;this.shown=u.sheet;
  const n=this.unseen(),nav=[['live','Live'],['hist','History'],['flocks','Flocks'],['alerts','Alerts'],['kits','Kits']],I={live:'live',hist:'hist',flocks:'flock',alerts:'bell',kits:'kit'};
  this.el.innerHTML=`<div class="bar"><div class="logo"><span class="m"><svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true"><circle cx="4" cy="13" r="4" fill="#f05209"/><circle cx="10" cy="4" r="3.500" fill="#0f0e0d"/><rect x="14" width="7" height="17" rx="1.500" fill="#0f0e0d"/></svg></span><span>i<b>Sense</b></span></div>
   <button class="rb" data-a="sheet|limits" aria-label="Alert limits">${ic('set')}</button><button class="rb" data-a="go|alerts" aria-label="Alerts, ${n} new">${ic('bell')}${n?`<i>${n}</i>`:''}</button></div>
   <div class="scr" tabindex="-1">${this[u.tab+'Screen']()}</div>
   <nav class="nav" aria-label="Main">${nav.map(([id,l])=>`<button data-a="go|${id}" ${u.tab===id?'aria-current="page"':''}><span>${ic(I[id])}</span>${l}${id==='alerts'&&n?'<i></i>':''}</button>`).join('')}</nav><div class="tw" role="status"></div>`;
  const s=this.el.querySelector('.scr');s.scrollTop=y;const c2=this.el.querySelector('.chips');if(c2){if(cx!=null)c2.scrollLeft=cx;else{const p=c2.querySelector('[aria-pressed=true]');if(p)c2.scrollLeft=p.offsetLeft-60}}
  this.charts();this.drawToast();
  if(keep)this.el.append(keep);else if(u.sheet)this.drawSheet();
  if(k&&!u.sheet){const b=this.el.querySelector(`[data-a="${CSS.escape(k)}"]`);b&&b.focus({preventScroll:true})}
  this.sig=this.signature()}
 drawToast(){const w=this.el.querySelector('.tw');if(w)w.innerHTML=this.msg?`<div class="toast"><span>${esc(this.msg)}</span>${this.undo?'<button data-a="doUndo">Undo</button>':''}</div>`:''}
 drawSheet(){
  const[n,arg]=this.ui.sheet,[title,body]=this['sh_'+n](arg),v=document.createElement('div');v.className='veil';
  v.innerHTML=`<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="hd"><h2>${esc(title)}</h2><button class="rb" type="button" data-a="close" aria-label="Close">${ic('x')}</button></div>${body}</div>`;
  this.el.append(v);if(this.draft)for(const[k,x]of Object.entries(this.draft)){const e=v.querySelector(`[name="${k}"]`);if(e)e.value=x}
  const f=v.querySelector('.hd button');f&&f.focus({preventScroll:true})}
 signature(){return this.def.farms.map(f=>{const n=this.now(f.id);return n?MK.map(m=>n.o[m].lvl).join(''):'-'}).join()+Math.floor(Date.now()/3e5)}
 tick(){
  if(this.signature()!==this.sig&&!this.ui.sheet&&!this.el.querySelector('select:focus,.tip:not([hidden])'))return this.draw();
  const c={};this.el.querySelectorAll('[data-l]').forEach(e=>{const[fa,k,m]=e.dataset.l.split('|'),n=c[fa+k]||(c[fa+k]=this.now(fa,k));if(n)e.textContent=nf(n.o[m].v,METRICS[m].dp)})}
 num(fa,k,m,v){return`<span data-l="${fa}|${k}|${m}">${nf(v,METRICS[m].dp)}</span>`}
 chip(l,txt){return`<span class="st ${['s0','s1','s2','sx'][l]}">${ic(['ok','warn','warn','off'][l])}${txt||['In range','Watch','Act now','Offline'][l]}</span>`}
 /* ----- Live ----- */
 liveScreen(){return this.ui.farm?this.liveFarm(this.ui.farm):this.overview()}
 overview(){
  const fs=this.def.farms.map(f=>({f,n:this.now(f.id)})),bad=x=>x.n?x.n.lvl*2+(x.n.off.length?1:0):-1,need=fs.filter(x=>bad(x)>0),act=fs.filter(x=>x.n);
  const birds=act.reduce((a,x)=>a+x.n.f.birds-dead(x.n.f),0),kn=this.def.farms.flatMap(f=>f.kits);
  return`<h1 class="ttl">${need.length?`${need.length} of ${fs.length} farms ${need.length>1?'need':'needs'} attention`:'All farms are in range'}</h1><p class="sub"><span class="live">Live from ${kn.filter(k=>!k.off).length} of ${kn.length} kits</span></p>
  <div class="panel"><div class="card two"><div><p class="k">Birds on farm</p><p class="v">${nf(birds,0)}</p></div><div><p class="k">Active flocks</p><p class="v">${act.length} <small>in ${fs.length} farms</small></p></div></div></div>
  <div class="panel"><div class="ph"><div><h2>Farms</h2><p>${this.pair?'Averages of the two kits in each farm':'Tap a farm for its live readings'}</p></div></div>
  ${fs.sort((a,b)=>bad(b)-bad(a)).map(({f,n})=>{
   if(!n)return`<div class="farm"><div class="row"><div class="g"><h3>${esc(f.name)}</h3><p class="k">Empty, no active flock</p></div><button class="btn p" data-a="sheet|flock|${f.id}">${ic('plus')}Flock</button></div></div>`;
   const w=n.o[n.worst],d=n.lvl===2;
   return`<button class="farm ${d?'dark':''}" data-a="open|${f.id}"><div class="row"><div class="g"><h3>${esc(f.name)}</h3><p class="k">${esc(n.f.name)}, day ${ageOn(n.f,Date.now())}</p></div>${n.lvl?this.chip(n.lvl):n.off.length?this.chip(3,'Kit offline'):this.chip(0)}</div>
    <div class="five">${MK.map(m=>`<div class="${n.o[m].lvl?'o':''}"><span>${m==='nh3'?'NH₃':METRICS[m].short||METRICS[m].name}</span><b>${this.num(f.id,'all',m,n.o[m].v)}${m==='temp'?'°':m==='rh'?'%':''}</b></div>`).join('')}</div>
    ${n.lvl?`<p class="k" style="margin-top:10px">${this.say(n,n.worst)}</p>`:n.off.length?`<p class="k" style="margin-top:10px">${esc(n.off[0].name)} stopped sending ${dur(Date.now()-this.st.eventAt+n.off[0].off*HOUR)} ago</p>`:''}</button>`}).join('')}</div>
  <p class="note">Demo data. Readings are simulated.</p>`}
 say(n,m){const o=n.o[m],M=METRICS[m];if(!o.lvl)return'';const b=bounds(m,n.age,this.st.limits),lim=o.hi?b[2]:b[1];
  return`${M.name} is ${o.hi?'above':'below'} ${nf(lim,m==='temp'?1:0)}${m==='temp'||m==='rh'?'':' '}${M.unit}${this.pair&&this.ui.kit==='all'?' at '+esc(o.worst.k.name):''}`}
 liveFarm(id){
  const fa=this.farm(id),u=this.ui;if(u.kit!=='all'&&!fa.kits.some(k=>k.id===u.kit))u.kit='all';
  const n=this.now(id,u.kit),ks=this.kits(id),head=(sub)=>`<div class="where">${this.multi?`<button class="rb" data-a="go|live" aria-label="All farms">${ic('back')}</button>`:''}<div class="g"><strong>${esc(fa.name)}</strong>${sub}</div></div>`;
  if(!n)return head('No active flock')+`<div class="panel"><div class="card empty"><span class="ic">${ic('flock')}</span><h3>Start a flock to see readings</h3><p>Every reading is saved to a flock. The ${ks.length>1?'kits are':'kit is'} on and will record as soon as one is active.</p><button class="btn p" data-a="sheet|flock|${id}">${ic('plus')}Start flock</button></div></div>${this.lastFlock(id)}`;
  const f=n.f,t=Date.now(),day=ageOn(f,t),bad=MK.filter(m=>n.o[m].lvl).length,allOff=n.o.nh3.v==null;
  const part=n.off.length&&!allOff,only=part&&esc(ks.find(k=>!k.off).name),h=allOff||(part&&!bad)?`${esc(n.off[0].name)} is offline`:bad>1?`${bad} readings are out of range`:bad?this.say(n,n.worst):'All five readings are in range';
  const order=[n.worst,...MK.filter(m=>m!==n.worst)],bm=u.m||n.worst;
  return head(`${esc(f.name)}, day ${day}`)+`<h1 class="ttl">${h}</h1><p class="sub">${bad?ADVICE[n.worst]||ADVICE[n.worst+(n.o[n.worst].hi?1:0)]:allOff?'Check its power and signal. The last readings are in History.':part?`Check its power and signal. ${only} is in range, but it covers only its own end of the farm.`:'Nothing to do right now.'}</p>
  ${this.pair?`<div class="seg" role="group" aria-label="Kit">${[['all','Both kits'],...ks.map(k=>[k.id,k.name])].map(([k,l])=>`<button data-a="setKit|${k}" aria-pressed="${u.kit===k}">${esc(l)}</button>`).join('')}</div>`:''}
  <div class="panel"><div class="ph"><div><h2>Live readings</h2><p><span class="live">${this.pair&&u.kit==='all'?(part?only+' only, updating':'Average of both kits, updating'):esc((ks.find(k=>k.id===u.kit)||ks[0]).name)+', '+esc((ks.find(k=>k.id===u.kit)||ks[0]).place.toLowerCase())+', updating'}</span></p></div><button class="rb" data-a="hist||${f.id}" aria-label="Open history">${ic('up')}</button></div>
  <div class="tiles">${order.map((m,i)=>this.tile(n,m,i===0)).join('')}</div></div>
  <div class="panel"><div class="ph"><div><h2>Last 24 hours</h2><p>2-hour ${bm==='temp'||bm==='rh'?'low to high':'averages'}</p></div><label class="sel" style="width:158px"><select data-c="setM" aria-label="Reading">${MK.map(m=>`<option value="${m}" ${m===bm?'selected':''}>${METRICS[m].name}</option>`).join('')}</select>${ic('chev')}</label></div>
  <div class="card"><div class="chart" data-ch="bars" data-m="${bm}"></div></div></div>
  ${this.flockCard(f)}<p class="note">Demo data. Readings are simulated.</p>`}
 tile(n,m,w){
  const M=METRICS[m],o=n.o[m],f=n.f,t=Date.now(),ks=o.vs.map(x=>x.k),fa=f.farm,kit=this.ui.kit;
  const av=T=>{const v=ks.map(k=>this.at(f,k,m,T)).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b)/v.length:null};
  const s=[];for(let i=24;i>=0;i--)s.push(av(t-i*HOUR/2));
  const p=av(t-HOUR),d=o.v!=null&&p!=null?o.v-p:null,st=M.dp?.1:m==='co2'?20:1,dir=d==null||Math.abs(d)<st?'flat':d>0?'up':'down',b=bounds(m,n.age,this.st.limits);
  const tgt=m==='temp'?`Target ${nf(target(n.age),1)} °C`:m==='rh'?`Target ${b[1]} to ${b[2]}%`:`Limit ${nf(b[2],0)} ppm`,dk=o.lvl>0;
  return`<button class="tile ${w?'w':''} ${dk?'dark':''}" data-a="hist|${m}|${f.id}"><span class="n"><span class="ic">${ic(M.icon)}</span><span class="g" style="flex:1">${M.name}</span>${w||dk?(o.v==null?this.chip(3):w?this.chip(o.lvl):''):''}</span>
   <span class="val">${this.num(fa,kit,m,o.v)}<small>${M.unit}</small></span>
   <span class="dl">${dir==='flat'?'':ic(dir)}${d==null?(o.v==null?'No reading':'First hour'):dir==='flat'?'Steady, 1 h':`${d>0?'+':'−'}${nf(Math.abs(d),M.dp)} in 1 h`}${w?` · ${tgt}`:''}</span>
   ${!w?`<span class="dl">${tgt}</span>`:''}
   ${o.vs.length>1?`<span class="split">${o.vs.map(x=>`<span>${esc(x.k.name)} <b>${x.v==null?'offline':this.num(fa,x.k.id,m,x.v)}</b></span>`).join('')}</span>`:''}
   <span class="spark">${spark(s,dk)}</span></button>`}
 flockCard(f){
  const t=Date.now(),day=ageOn(f,t),w=lastW(f),de=dead(f);
  return`<div class="panel"><div class="ph"><div><h2>${esc(f.name)}</h2><p>${esc(f.breed)}, placed ${fday(mid(f.placed))}</p></div><button class="rb" data-a="go|flocks|${f.id}" aria-label="Open ${esc(f.name)}">${ic('up')}</button></div>
  <div class="card"><div class="row"><span class="g">Day ${day} of ${f.plan}</span><span class="k">${f.plan>day?f.plan-day+' days left':'Ready to close'}</span></div><div class="prog"><i style="width:${Math.min(100,day/f.plan*100)}%"></i></div>
  <div class="three" style="margin-top:12px"><div><p class="k">Birds now</p><p class="v">${nf(f.birds-de,0)}</p></div><div><p class="k">Mortality</p><p class="v">${nf(de/f.birds*100,1)}%</p></div><div><p class="k">Last weight</p><p class="v">${w?nf(w.g,0)+' <small>g</small>':'–'}</p></div></div></div>
  <div class="acts"><button class="btn" data-a="go|flocks|${f.id}">Flock details</button><button class="btn p" data-a="sheet|log|${f.id}">${ic('plus')}Log today</button></div></div>`}
 lastFlock(farm){const f=this.st.flocks.filter(f=>f.farm===farm&&f.closedAt).sort((a,b)=>b.closedAt-a.closedAt)[0];return f?`<div class="panel"><div class="ph"><div><h2>Last flock</h2></div></div>${this.flockRow(f)}</div>`:''}
 /* ----- History ----- */
 histFlock(){const u=this.ui;let f=this.fl(u.hf);if(!f){f=(u.farm&&this.active(u.farm))||this.st.flocks.find(f=>!f.closedAt)||this.st.flocks[0];u.hf=f&&f.id}return f}
 histKits(f){const ks=this.kits(f.farm);if(this.ui.kit!=='all'&&!ks.some(k=>k.id===this.ui.kit))this.ui.kit='all';return ks.map((k,i)=>({...k,c:KC[i]})).filter(k=>this.ui.kit==='all'||k.id===this.ui.kit)}
 series(f,k,m){
  const e=endOf(f),r=this.ui.range,s=startOf(f),from=r==='24h'?Math.max(s,e-DAY):r==='7d'?Math.max(s,e-7*DAY):s,a=[];
  if(r==='24h'){for(let t=Math.max(from,e-48*HOUR/2);t<=e;t+=HOUR/2){const v=this.at(f,k,m,t);a.push({t,v,min:v,max:v})}return{from,to:e,a}}
  const step=r==='7d'?3*HOUR:DAY,h=this.hourly(f,k,m,r==='7d'?from:0),g={};
  h.forEach(p=>{if(p.t<from)return;const q=r==='7d'?Math.floor(p.t/step):ymd(p.t);(g[q]=g[q]||[]).push(p)});
  for(const q in g){const v=g[q].map(p=>p.v).filter(x=>x!=null),t=r==='7d'?+q*step+step/2:mid(q)+DAY/2;a.push({t:Math.max(from,Math.min(t,e)),v:v.length?v.reduce((x,y)=>x+y)/v.length:null,min:Math.min(...v),max:Math.max(...v)})}
  return{from,to:e,a}}
 stats(f,k,m,from){let out=0,n=0,lo=1e9,hi=-1e9,sum=0;this.hourly(f,k,m,0).forEach(p=>{if(p.t<from||p.v==null)return;n++;sum+=p.v;lo=Math.min(lo,p.v);hi=Math.max(hi,p.v);if(level(m,p.v,(p.t-startOf(f))/DAY,this.st.limits))out++});return{n,out,lo,hi,avg:sum/n}}
 /* rows for the table under the chart: by 2 hours for a day, else by day */
 table(f){
  const u=this.ui,m=u.hm,M=METRICS[m],ks=this.histKits(f),e=endOf(f),s=startOf(f),hrs=u.range==='24h',from=hrs?e-DAY:u.range==='7d'?e-7*DAY:s,g=new Map();
  ks.forEach((k,i)=>this.hourly(f,k,m,0).forEach(p=>{if(p.t<from)return;const q=hrs?Math.floor((p.t-new Date(p.t).getTimezoneOffset()*6e4)/(2*HOUR)):ymd(p.t);if(!g.has(q))g.set(q,{t:p.t,v:ks.map(()=>[])});if(p.v!=null)g.get(q).v[i].push(p.v)}));
  const avg=a=>a.length?a.reduce((x,y)=>x+y)/a.length:null,rows=[['When',...(ks.length>1?ks.map(k=>k.name):['Average','Low']),'High']];
  [...g.values()].reverse().forEach(r=>{const all=r.v.flat(),age=(r.t-s)/DAY,hi=all.length?Math.max(...all):null,lo=all.length?Math.min(...all):null,c=v=>({x:nf(v,M.dp),o:level(m,v,age,this.st.limits)});
   rows.push([hrs?fhr(r.t):`Day ${ageOn(f,r.t)}, ${fday(r.t)}`,...(ks.length>1?r.v.map(a=>c(avg(a))):[c(avg(all)),c(lo)]),c(hi)])});
  return{rows}}
 histScreen(){
  const f=this.histFlock(),u=this.ui;if(!f)return`<h1 class="ttl">History</h1><div class="panel"><div class="card empty"><h3>No flocks yet</h3><p>Readings are saved to a flock. Start one to build history.</p><button class="btn p" data-a="sheet|flock">${ic('plus')}Start flock</button></div></div>`;
  const m=u.hm,M=METRICS[m],ks=this.histKits(f),e=endOf(f),from=u.range==='24h'?e-DAY:u.range==='7d'?e-7*DAY:0,st=ks.map(k=>this.stats(f,k,m,from)),N=st.reduce((a,x)=>a+x.n,0),
   avg=st.reduce((a,x)=>a+(x.n?x.avg*x.n:0),0)/N,hi=Math.max(...st.map(x=>x.hi)),lo=Math.min(...st.map(x=>x.lo)),out=st.reduce((a,x)=>a+x.out,0),{rows}=this.table(f),show=u.all?rows.length:9;
  const opt=(l,a)=>a.length?`<optgroup label="${l}">${a.map(x=>`<option value="${x.id}" ${x===f?'selected':''}>${this.multi?esc(this.farm(x.farm).name)+', ':''}${esc(x.name)}${x.closedAt?` (${fday(startOf(x))} to ${fday(x.closedAt)})`:`, day ${ageOn(x,Date.now())}`}</option>`).join('')}</optgroup>`:'';
  return`<h1 class="ttl">History</h1>
  <div class="panel" style="padding:8px"><label class="sel"><select data-c="setHF" aria-label="Flock">${opt('Active flocks',this.st.flocks.filter(x=>!x.closedAt))}${opt('Past flocks',this.st.flocks.filter(x=>x.closedAt))}</select>${ic('chev')}</label></div>
  <div class="chips" role="group" aria-label="Reading">${MK.map(k=>`<button data-a="setHM|${k}" aria-pressed="${k===m}"><span class="ic">${ic(METRICS[k].icon)}</span>${METRICS[k].name}</button>`).join('')}</div>
  <div class="seg" role="group" aria-label="Time range">${[['24h',f.closedAt?'Last 24 h':'24 hours'],['7d',f.closedAt?'Last 7 days':'7 days'],['all','Whole flock']].map(([k,l])=>`<button data-a="setRange|${k}" aria-pressed="${u.range===k}">${l}</button>`).join('')}</div>
  <div class="panel">${this.pair?`<div class="seg" role="group" aria-label="Kit">${[['all','Both kits'],...this.kits(f.farm).map(k=>[k.id,k.name])].map(([k,l])=>`<button data-a="setKit|${k}" aria-pressed="${u.kit===k}">${esc(l)}</button>`).join('')}</div>`:''}
  <div class="card">${N?`<div class="three"><div><p class="k">Average</p><p class="v">${nf(avg,M.dp)} <small>${M.unit}</small></p></div><div><p class="k">Low to high</p><p class="v" style="font-size:18px;line-height:26px">${nf(lo,M.dp)}–${nf(hi,M.dp)}</p></div><div><p class="k">Out of range</p><p class="v">${nf(out/N*100,0)}% <small>of time</small></p></div></div>`:''}
  <div class="chart" data-ch="line"></div>
  <div class="leg">${ks.length>1?ks.map(k=>`<span><i style="background:${k.c}"></i>${esc(k.name)}, ${esc(k.place.toLowerCase())}</span>`).join(''):''}${m==='temp'||m==='rh'?`<span><i class="bd"></i>${m==='temp'?'Target for bird age':'Target range'}</span>`:'<span><i class="da"></i>Limit</span>'}${u.range!=='24h'?`<span>Line is the ${u.range==='7d'?'3-hour':'daily'} average, shading is low to high</span>`:''}</div></div>
  ${rows.length>1?`<div class="card"><table><thead><tr>${rows[0].map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1,show).map(r=>`<tr>${r.map(c=>typeof c==='string'?`<td>${c}</td>`:`<td class="${c.o?'o':''}">${c.x}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <div class="row"><span class="g">${rows.length>9?`<button class="lnk" data-a="more">${u.all?'Show fewer':`Show all ${rows.length-1}`}</button>`:''}</span><button class="lnk" data-a="copy">Copy as CSV</button></div></div>`:''}</div>`}
 hist(m,flock,kit){const u=this.ui;u.tab='hist';if(m)u.hm=m;if(flock)u.hf=flock;if(kit)u.kit=kit;u.all=false;this.draw(true)}
 charts(){
  this.el.querySelectorAll('[data-ch]').forEach(e=>{
   if(e.dataset.ch==='bars'){
    const f=this.active(this.ui.farm),m=e.dataset.m,ks=this.kits(f.farm).filter(k=>this.ui.kit==='all'||k.id===this.ui.kit),t=Date.now(),L=this.st.limits,pts=[];
    for(let i=11;i>=0;i--){const v=[],a=t-(i+1)*2*HOUR;let o=false;for(let j=0;j<4;j++)ks.forEach(k=>{const T=a+(j+.99)*HOUR/2,x=this.at(f,k,m,T);if(x!=null)v.push(x)});const av=v.length?v.reduce((x,y)=>x+y)/v.length:null,ag=(a+HOUR-startOf(f))/DAY,mx=Math.max(...v),mn=Math.min(...v);
     o=m==='temp'||m==='rh'?level(m,mx,ag,L)||level(m,mn,ag,L):level(m,av,ag,L);pts.push({t:a,v:av,min:mn,max:mx,out:!!o})}
    const b=bounds(m,(t-startOf(f))/DAY,L);bars(e,{pts,m,limit:{lo:m==='temp'||m==='rh'?b[1]:0,hi:b[2]},fmt:fhr})}
   else{const f=this.histFlock(),m=this.ui.hm,r=this.ui.range,ks=this.histKits(f),q=ks.map(k=>({k,...this.series(f,k,m)})),s=startOf(f),g=m!=='temp'&&m!=='rh';
    lines(e,{lines:q.map(x=>({name:x.k.name,color:x.k.c,pts:x.a})),m,x0:q[0].from,x1:q[0].to,wash:r!=='24h',band:t=>{const b=bounds(m,(t-s)/DAY,this.st.limits);return[g?null:b[1],b[2]]},
     fx:r==='24h'?fhr:r==='7d'?fday:t=>'Day '+ageOn(f,t),ft:t=>r==='all'?`Day ${ageOn(f,t)}, ${fday(t)}`:`${fday(t)}, ${fhr(t)}`})}})}
 /* ----- Flocks ----- */
 flockRow(f){
  const de=dead(f),c=f.closedAt,w=lastW(f);
  return`<button class="farm" data-a="go|flocks|${f.id}"><div class="row"><div class="g"><h3>${esc(f.name)}</h3><p class="k">${this.multi?esc(this.farm(f.farm).name)+', ':''}${esc(f.breed)}</p></div>${c?`<span class="k">${fday(startOf(f))} to ${fday(c)}</span>`:this.now(f.farm).lvl?this.chip(this.now(f.farm).lvl):this.chip(0,'Active')}</div>
  ${c?'':`<div class="prog"><i style="width:${Math.min(100,ageOn(f,Date.now())/f.plan*100)}%"></i></div>`}<div class="three" style="margin-top:10px"><div><p class="k">${c?'Days':'Day'}</p><p class="v">${ageOn(f,endOf(f))}${c?'':` <small>of ${f.plan}</small>`}</p></div><div><p class="k">${c?'Birds sold':'Birds now'}</p><p class="v">${nf(c?f.sold:f.birds-de,0)}</p></div><div><p class="k">${c&&w?'Final weight':'Mortality'}</p><p class="v">${c&&w?nf(w.g,0)+' <small>g</small>':nf(de/f.birds*100,1)+'%'}</p></div></div></button>`}
 flocksScreen(){
  if(this.ui.flock&&this.fl(this.ui.flock))return this.flockPage(this.fl(this.ui.flock));
  const a=this.st.flocks.filter(f=>!f.closedAt),p=this.st.flocks.filter(f=>f.closedAt).sort((x,y)=>y.closedAt-x.closedAt),free=this.def.farms.filter(f=>!this.active(f.id));
  return`<h1 class="ttl">Flocks</h1><p class="sub">Every reading is saved to the flock in that farm.</p>
  <button class="btn p f" style="margin-top:14px" data-a="sheet|flock">${ic('plus')}Start flock</button>
  <div class="panel"><div class="ph"><div><h2>Active</h2><p>${a.length} of ${this.def.farms.length} ${this.multi?'farms have':'farm has'} a flock</p></div></div>${a.map(f=>this.flockRow(f)).join('')}${free.map(f=>`<div class="farm row"><div class="g"><h3>${esc(f.name)}</h3><p class="k">Empty, kits not recording</p></div><button class="btn q" data-a="sheet|flock|${f.id}">${ic('plus')}Flock</button></div>`).join('')}</div>
  <div class="panel"><div class="ph"><div><h2>Past flocks</h2><p>Their readings stay in History</p></div></div>${p.map(f=>this.flockRow(f)).join('')||'<div class="card"><p class="k">Closed flocks appear here.</p></div>'}</div>`}
 flockPage(f){
  const c=f.closedAt,de=dead(f),e=endOf(f),w=lastW(f),ks=this.kits(f.farm),day=ageOn(f,e),al=this.alerts(f,true).filter(a=>!a.off).length,
   env=MK.map(m=>{const s=ks.map(k=>this.stats(f,k,m,0)),n=s.reduce((a,x)=>a+x.n,0),o=s.reduce((a,x)=>a+x.out,0);return[m,n?100-o/n*100:null]}),
   wk=[];for(let i=0;i<=Math.floor(day/7);i++)wk.push(0);f.logs.forEach(l=>{if(l.n){const i=Math.min(wk.length-1,Math.max(0,Math.floor(ageOn(f,mid(l.d))/7)));wk[i]+=l.n}});
  const mx=Math.max(1,...wk),logs=[...f.logs].sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:0),show=this.ui.all?logs.length:5,free=!this.active(f.farm);
  return`<div class="where"><button class="rb" data-a="go|flocks" aria-label="All flocks">${ic('back')}</button><div class="g" style="flex:1"><strong>${esc(this.farm(f.farm).name)}</strong>${esc(f.breed)}, placed ${fday(mid(f.placed))}</div><button class="rb" data-a="sheet|edit|${f.id}" aria-label="Edit flock">${ic('edit')}</button></div>
  <h1 class="ttl">${esc(f.name)}, ${c?`closed on day ${day}`:`day ${day} of ${f.plan}`}</h1>
  <div class="panel"><div class="card">${c?'':`<div class="prog" style="margin:2px 0 14px"><i style="width:${Math.min(100,day/f.plan*100)}%"></i></div>`}<div class="two" style="row-gap:14px"><div><p class="k">Birds placed</p><p class="v">${nf(f.birds,0)}</p></div><div><p class="k">${c?'Birds sold':'Birds now'}</p><p class="v">${nf(c?f.sold:f.birds-de,0)}</p></div><div style="border:0;padding:0"><p class="k">Mortality</p><p class="v">${nf(de/f.birds*100,1)}% <small>${nf(de,0)} birds</small></p></div><div><p class="k">Last weight</p><p class="v">${w?nf(w.g,0)+` <small>g, day ${ageOn(f,mid(w.d))}</small>`:'–'}</p></div></div></div>
  <div class="acts">${c?`<button class="btn" data-a="hist||${f.id}">See readings</button>${free?`<button class="btn" data-a="reopen|${f.id}">Reopen</button>`:`<button class="btn" data-a="sheet|log|${f.id}">${ic('plus')}Add entry</button>`}`:`<button class="btn" data-a="hist||${f.id}">See readings</button><button class="btn p" data-a="sheet|log|${f.id}">${ic('plus')}Log today</button>`}</div></div>
  <div class="panel"><div class="ph"><div><h2>Time in range</h2><p>${al?`${al} alert${al>1?'s':''} over the whole flock`:'No alerts in this flock'}</p></div></div><div class="card">${env.map(([m,p])=>`<div class="hb"><span>${METRICS[m].name}</span><div><i style="width:${p||0}%"></i></div><b>${p==null?'–':nf(Math.floor(p),0)+'%'}</b></div>`).join('')}</div></div>
  <div class="panel"><div class="ph"><div><h2>Deaths by week</h2></div></div><div class="card">${wk.map((n,i)=>`<div class="hb"><span>Week ${i+1}</span><div style="background:none"><i style="width:${n/mx*100}%"></i></div><b>${n}</b></div>`).join('')}</div></div>
  <div class="panel"><div class="ph"><div><h2>Daily log</h2></div></div><div class="card">${logs.slice(0,show).map(l=>`<div class="log"><span>Day ${ageOn(f,mid(l.d))}, ${fday(mid(l.d))}</span><b>${[l.n&&l.n+(l.n>1?' deaths':' death'),l.g&&nf(l.g,0)+' g'].filter(Boolean).join(', ')}</b><button data-a="delLog|${f.id}|${l.id}" aria-label="Remove entry for ${fday(mid(l.d))}">${ic('x')}</button></div>`).join('')||'<p class="k">Nothing logged yet.</p>'}${logs.length>5?`<button class="lnk" data-a="more">${this.ui.all?'Show fewer':`Show all ${logs.length}`}</button>`:''}</div></div>
  ${c?'':`<button class="btn q f" style="margin-top:16px" data-a="sheet|end|${f.id}">Close flock</button>`}`}
 /* ----- Sheets ----- */
 sel(name,label,opts,cur){return`<label class="fld"><span>${label}</span><span class="sel"><select name="${name}">${opts.map(([v,l,d])=>`<option value="${esc(v)}" ${v===cur?'selected':''} ${d?'disabled':''}>${esc(l)}</option>`).join('')}</select>${ic('chev')}</span></label>`}
 inp(name,label,type,val,x=''){return`<label class="fld"><span>${label}</span><input name="${name}" type="${type}" value="${esc(val)}" ${x}></label>`}
 sh_flock(farm){
  const free=this.def.farms.filter(f=>!this.active(f.id));
  if(!free.length){const a=this.active(this.def.farms[0].id);return['Start flock',`<p class="sub">${this.multi?'Every farm has an active flock.':`${esc(a.name)} is still active in ${esc(this.def.farms[0].name)}.`} A farm holds one flock at a time, so readings always belong to the right birds. Close ${this.multi?'one':'it'} first.</p><button class="btn p f" style="margin-top:16px" data-a="${this.multi?'go|flocks':'sheet|end|'+a.id}">${this.multi?'Choose a flock to close':'Close '+esc(a.name)}</button>`]}
  farm=farm||free[0].id;const no=Math.max(0,...this.st.flocks.filter(f=>f.farm===farm).map(f=>+(f.name.match(/\d+/)||[0])[0]))+1;
  return['Start flock',this.form('',farm,{name:'Flock '+no,breed:'Ross 308',placed:ymd(Date.now()),birds:'',plan:35})]}
 sh_edit(id){const f=this.fl(id);return['Edit flock',this.form(id,f.farm,f)+`<button class="btn d f" type="button" style="margin-top:6px" data-a="del|${id}">Delete flock and its log</button>`]}
 form(id,farm,f){return`<form data-s="saveFlock" novalidate><input type="hidden" name="id" value="${id}">
  ${id?'':this.multi?this.sel('farm','Farm',this.def.farms.map(x=>{const a=this.active(x.id);return[x.id,x.name+(a?` (${a.name} active)`:''),a]}),farm):`<input type="hidden" name="farm" value="${farm}">`}
  ${this.inp('name','Flock name','text',f.name,'maxlength="30"')}${this.sel('breed','Breed',BREEDS.map(b=>[b,b]),f.breed)}
  <div class="acts" style="margin:0">${this.inp('placed','Placement date','date',f.placed,`max="${ymd(Date.now())}"`)}${this.inp('plan','Planned days','number',f.plan,'inputmode="numeric"')}</div>
  ${this.inp('birds','Birds placed','number',f.birds,'inputmode="numeric" placeholder="e.g. 12000"')}
  <p class="err" role="alert"></p><button class="btn p f" style="margin-top:16px">${id?'Save changes':'Start flock'}</button></form>`}
 sh_log(id){const f=this.fl(id);return[`Log for ${f.name}`,`<form data-s="saveLog" novalidate><input type="hidden" name="id" value="${id}">${this.inp('d','Date','date',ymd(endOf(f)),`min="${f.placed}" max="${ymd(endOf(f))}"`)}<div class="acts" style="margin:0">${this.inp('n','Deaths','number','','inputmode="numeric" placeholder="0"')}${this.inp('g','Average weight (g)','number','','inputmode="numeric" placeholder="Optional"')}</div><p class="err" role="alert"></p><button class="btn p f" style="margin-top:16px">Save entry</button></form>`]}
 sh_end(id){const f=this.fl(id);return[`Close ${f.name}`,`<p class="sub">Recording to this flock stops now. Its readings and log stay in History.</p><form data-s="saveClose" novalidate><input type="hidden" name="id" value="${id}"><div class="acts" style="margin:0">${this.inp('sold','Birds sold','number',f.birds-dead(f),'inputmode="numeric"')}${this.inp('g','Final weight (g)','number','','inputmode="numeric" placeholder="Optional"')}</div><p class="err" role="alert"></p><button class="btn p f" style="margin-top:16px">Close flock</button></form>`]}
 sh_kit(id){const k=this.def.farms.flatMap(f=>this.kits(f.id)).find(k=>k.id===id);return[`Edit ${k.id}`,`<form data-s="saveKit"><input type="hidden" name="id" value="${id}">${this.inp('name','Kit name','text',k.name,'maxlength="20"')}${this.inp('place','Position in the farm','text',k.place,'maxlength="24"')}<p class="err" role="alert"></p><button class="btn p f" style="margin-top:16px">Save kit</button></form>`]}
 sh_limits(){const L=this.st.limits,r=(m,a,b)=>`<div class="acts" style="margin:0">${this.inp(m+0,a,'number',L[m][0],'step="any" inputmode="decimal"')}${this.inp(m+1,b,'number',L[m][1],'step="any" inputmode="decimal"')}</div>`;
  return['Alert limits',`<form data-s="saveLimits" novalidate>${r('nh3','Ammonia watch (ppm)','Act (ppm)')}${r('co2','CO₂ watch (ppm)','Act (ppm)')}${r('co','CO watch (ppm)','Act (ppm)')}${r('temp','Temp watch (± °C)','Act (± °C)')}${r('rh','Humidity from (%)','Humidity to (%)')}
  <p class="hint">Temperature is measured against a target that falls with bird age, from 30.8 °C at placement to 20.7 °C at day 27. Humidity needs at least 60% in the first three days, and turns to “act” 10 points outside its range.</p><p class="err" role="alert"></p><div class="acts"><button class="btn q" type="button" data-a="resetLimits">Defaults</button><button class="btn p">Save limits</button></div></form>`]}
}
/* Alerts and Kits screens */
App.prototype.alertsScreen=function(){
 const a=this.allAlerts(),u=this.ui,op=a.filter(x=>x.open),list=u.af==='open'?op:a.filter(x=>!x.open);
 return`<h1 class="ttl">${op.length?`${op.length} open alert${op.length>1?'s':''}`:'No open alerts'}</h1><p class="sub">From active flocks, over the last 7 days.</p>
 <div class="seg" role="group" aria-label="Show">${[['open',`Open (${op.length})`],['past',`Ended (${a.length-op.length})`]].map(([k,l])=>`<button data-a="setAF|${k}" aria-pressed="${u.af===k}">${l}</button>`).join('')}</div>
 <div class="panel" style="padding-top:4px">${list.map(x=>{const M=METRICS[x.m],n=this.farm(x.f.farm),seen=this.st.acks[x.id];
  return`<div class="farm"><div class="row"><span class="ic">${ic(x.off?'off':M.icon)}</span><h3 class="g">${x.off?`${esc(x.k.name)} is offline`:`${M.name} ${x.open?'is ':'was '}${x.hi?'high':'low'}`}</h3>${this.chip(x.off?3:x.lvl)}</div>
  <p class="k" style="margin-top:8px">${this.multi?esc(n.name)+', ':''}${esc(x.f.name)}${x.off?'':', '+esc(x.k.name)}. ${x.open?`Started ${fday(x.t0)} ${fhr(x.t0)}, ${dur(Date.now()-x.t0)} ago`:`${fday(x.t0)} ${fhr(x.t0)}, lasted ${dur(x.t1-x.t0+HOUR)}`}.</p>
  ${x.off?'':`<p class="k">${x.hi?'Highest':'Lowest'} <b style="color:var(--ink);font-weight:600">${nf(x.pk,M.dp)} ${M.unit}</b></p>`}
  ${x.open?`<p style="margin-top:8px;font-size:15px">${x.off?'Check its power and signal. This part of the farm is not being measured.':ADVICE[x.m]||ADVICE[x.m+(x.hi?1:0)]}</p><div class="acts"><button class="btn q" data-a="${x.off?'go|kits':`hist|${x.m}|${x.f.id}|${x.k.id}`}">${x.off?'Open kits':'See chart'}</button>${seen?`<span class="btn" style="color:var(--mute)">${ic('ok')}Seen</span>`:`<button class="btn p" data-a="ack|${x.id}">Mark as seen</button>`}</div>`:''}</div>`}).join('')||`<div class="card empty" style="margin-top:8px"><span class="ic">${ic('ok')}</span><h3>${u.af==='open'?'Everything is in range':'No alerts have ended this week'}</h3></div>`}</div>`};
App.prototype.kitsScreen=function(){
 const all=this.def.farms.flatMap(f=>this.kits(f.id)),on=all.filter(k=>!k.off).length;
 return`<h1 class="ttl">${on===all.length?(on>1?`All ${on} kits are online`:'Your kit is online'):`${on} of ${all.length} kits are online`}</h1><p class="sub">Each kit measures ammonia, CO₂, CO, temperature and humidity.</p>
 ${this.def.farms.map(f=>{const a=this.active(f.id);return`<div class="panel"><div class="ph"><div><h2>${esc(f.name)}</h2><p>${a?'Recording to '+esc(a.name):'Not recording, no active flock'}</p></div></div>${this.kits(f.id).map(k=>`<div class="card"><div class="row"><span class="ic">${ic('kit')}</span><div class="g"><h3 style="font-size:17px">${esc(k.name)}</h3><p class="k">${k.id}, ${esc(k.place.toLowerCase())}</p></div>${k.off?this.chip(3):this.chip(0,'Online')}<button class="rb" style="background:var(--bg)" data-a="sheet|kit|${k.id}" aria-label="Edit ${esc(k.name)}">${ic('edit')}</button></div>
  <div class="three" style="margin-top:12px"><div><p class="k">Battery</p><p class="v" style="font-size:18px">${k.bat}%${k.bat<20?' <small class="s2">Low</small>':''}</p></div><div><p class="k">Signal</p><p class="v" style="font-size:18px">${k.sig}</p></div><div><p class="k">Last reading</p><p class="v" style="font-size:18px">${k.off?dur(Date.now()-this.st.eventAt+k.off*HOUR)+' ago':'Just now'}</p></div></div></div>`).join('')}</div>`}).join('')}
 <button class="btn q f" style="margin-top:16px" data-a="reset">Reset demo data</button>`};

/* ---------- page: one phone per setup ---------- */
{
 const hot=window.claude&&window.claude.hot,wide=matchMedia('(min-width:1290px)'),ids=Object.keys(SETUPS),pick=document.getElementById('pick'),stage=document.getElementById('stage');
 const start=(d={})=>{
  const apps={},mk=id=>apps[id]||(apps[id]=new App(id,d&&d.apps&&d.apps[id]));
  const byHash=()=>location.hash.slice(1);let cur=ids.includes(byHash())?byHash():(d&&d.cur)||(wide.matches?'all':'one'),vis=[];
  const show=()=>{
   if(cur==='all'&&!wide.matches)cur='one';
   const o=ids.map(i=>[i,SETUPS[i].pick]);if(wide.matches)o.unshift(['all','All three']);
   pick.innerHTML=o.map(([i,l])=>`<button data-p="${i}" aria-pressed="${i===cur}">${innerWidth<560?l.replace(' each',''):l}</button>`).join('');
   vis=(cur==='all'?ids:[cur]).map(mk);stage.replaceChildren(...vis.map(a=>a.unit));vis.forEach(a=>a.draw())};
  pick.onclick=e=>{const b=e.target.closest('[data-p]');if(b){cur=b.dataset.p;show();pick.querySelector(`[data-p=${cur}]`).focus()}};
  wide.onchange=()=>{if(wide.matches)cur='all';show()};
  addEventListener('hashchange',()=>{if(ids.includes(byHash())){cur=byHash();show()}});
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;vis.forEach(a=>a.charts())}});
  show();setInterval(()=>{if(!document.hidden)vis.forEach(a=>a.tick())},3000);
  if(hot&&hot.snapshot)hot.snapshot(()=>({cur,apps:Object.fromEntries(Object.entries(apps).map(([i,a])=>{const f=a.el.querySelector('.sheet form');return[i,{ui:a.ui,draft:f?Object.fromEntries(new FormData(f)):null}]}))}));
  window.isense=apps};
 hot&&hot.ready?hot.ready(start):start(hot&&hot.data||{});
}
