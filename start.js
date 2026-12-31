/* ---------- page: one phone per setup ---------- */
{
 const hot=window.claude&&window.claude.hot,wide=matchMedia('(min-width:1290px)'),ids=Object.keys(SETUPS),pick=document.getElementById('pick'),stage=document.getElementById('stage');
 const start=(d={})=>{
  const apps={},mk=id=>apps[id]||(apps[id]=new App(id,d&&d.apps&&d.apps[id]));
  const byHash=()=>location.hash.slice(1);let cur=ids.includes(byHash())?byHash():(d&&d.cur)||(wide.matches?'all':store.get('isense1:setup')||'one'),vis=[];
  let show=()=>{
   if(cur==='all'&&!wide.matches)cur='one';
   const o=ids.map(i=>[i,SETUPS[i].pick]);if(wide.matches)o.unshift(['all','All three']);
   pick.innerHTML=o.map(([i,l])=>`<button data-p="${i}" aria-pressed="${i===cur}">${innerWidth<560?l.replace(' each',''):l}</button>`).join('');
   if(cur!=='all')store.set('isense1:setup',cur);
   Sound.stop();vis=(cur==='all'?ids:[cur]).map(mk);stage.replaceChildren(...vis.map(a=>a.unit));vis.forEach(a=>a.draw())};
  pick.onclick=e=>{const b=e.target.closest('[data-p]');if(b){cur=b.dataset.p;show();pick.querySelector(`[data-p=${cur}]`).focus()}};
  wide.onchange=()=>{if(wide.matches)cur='all';show()};
  addEventListener('hashchange',()=>{if(ids.includes(byHash())){cur=byHash();show()}});
  let w=innerWidth;addEventListener('resize',()=>{if(innerWidth!==w){w=innerWidth;vis.forEach(a=>a.charts())}});
  /* Ask about alerts on first open, and again after a day if notifications are still off. */
  const ask=()=>{if(Prefs.wait)vis.forEach(a=>{if(!a.ui.sheet)a.sheet('notify')})};
  Prefs.wait=!Prefs.v.asked||(Phone.state==='off'&&Date.now()-Prefs.v.asked>DAY);
  show();ask();const show0=show;show=()=>{show0();ask()};
  addEventListener('alertsettled',()=>{Object.values(apps).forEach(a=>{if(a.ui.sheet&&a.ui.sheet[0]==='notify')a.ui.sheet=null});vis.forEach(a=>{a.draw();a.check()})});
  addEventListener('phonechange',()=>vis.forEach(a=>{if(a.ui.tab==='alerts'&&!a.ui.sheet)a.draw()}));
  const alertsTab=id=>{cur=ids.includes(id)?id:cur;show();vis.forEach(a=>a.go('alerts'))};
  if(navigator.serviceWorker)navigator.serviceWorker.onmessage=e=>{if(e.data&&e.data.open==='alerts')alertsTab(e.data.setup)};
  if(new URLSearchParams(location.search).has('alerts'))vis.forEach(a=>{if(!a.ui.sheet)a.go('alerts')});
  Phone.start();vis.forEach(a=>a.check());
  /* The level check also runs while the app is in the background. */
  setInterval(()=>vis.forEach(a=>a.check()),3000);
  setInterval(()=>{if(!document.hidden)vis.forEach(a=>a.ago())},1000);
  if(hot&&hot.snapshot)hot.snapshot(()=>({cur,apps:Object.fromEntries(Object.entries(apps).map(([i,a])=>{const f=a.el.querySelector('.sheet form');return[i,{ui:a.ui,draft:f?Object.fromEntries(new FormData(f)):null}]}))}));
  window.isense=apps};
 hot&&hot.ready?hot.ready(start):start(hot&&hot.data||{});
}
