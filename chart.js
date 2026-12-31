/* SVG drawing: sparkline, 24-hour bars and the history line chart. */
const P=a=>a.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join('');
let gid=0;
function spark(vals,dark){
 const v=vals.filter(x=>x!=null);if(v.length<3)return'';
 const lo=Math.min(...v),hi=Math.max(...v),r=hi-lo||1,pt=v.map((x,i)=>[i/(v.length-1)*100,34-(x-lo)/r*28]),g='g'+gid++;
 return`<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="#f05209" stop-opacity="${dark?.38:.16}"/><stop offset="1" stop-color="#f05209" stop-opacity="0"/></linearGradient></defs><path d="${P(pt)}L100 40L0 40Z" fill="url(#${g})"/><path d="${P(pt)}" fill="none" stroke="#f05209" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`}
function ticks(lo,hi,n=4){const s0=(hi-lo)/n,p=10**Math.floor(Math.log10(s0)),s=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=s0),o=[];for(let v=Math.ceil(lo/s-1e-9)*s;v<=hi+1e-9;v+=s)o.push(+v.toFixed(6));return o}
const nf=(v,dp)=>v==null?'–':v.toLocaleString('en-US',{minimumFractionDigits:dp,maximumFractionDigits:dp});

/* Bars from a zero baseline (gases) or dots with a low-high range (temperature, humidity). */
function bars(el,{pts,m,limit,fmt}){
 const W=el.clientWidth,H=170,T=22,B=24,M=METRICS[m],zero=!limit.lo;if(!W)return;
 const ok=pts.filter(p=>p.v!=null);if(!ok.length){el.innerHTML='<p class="sub">No readings in the last 24 hours.</p>';return}
 let lo=0,hi=Math.max(limit.hi*1.12,...ok.map(p=>p.max*1.05));
 if(!zero){lo=Math.min(limit.lo,...ok.map(p=>p.min))-1;hi=Math.max(limit.hi,...ok.map(p=>p.max))+1}
 const y=v=>H-B-(v-lo)/(hi-lo)*(H-B-T),bw=W/pts.length;let s='';
 if(!zero)s+=`<rect x="0" y="${y(limit.hi)}" width="${W}" height="${y(limit.lo)-y(limit.hi)}" fill="#e4ddd0" opacity=".55"/>`;
 pts.forEach((p,i)=>{if(p.v==null)return;const x=i*bw+bw/2,o=p.out,c=o?'#f05209':zero?'#d9cfbd':'#a39786';
  if(zero){const w=Math.min(24,bw-4),t=y(p.v),b=H-B,r=Math.min(w/2,b-t);s+=`<path d="M${x-w/2} ${b}V${t+r}a${r} ${r} 0 0 1 ${r} ${-r}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}V${b}Z" fill="${c}"/>`}
  else s+=`<line x1="${x}" x2="${x}" y1="${y(p.min)}" y2="${y(p.max)}" stroke="${c}" stroke-width="10" stroke-linecap="round"/>`});
 if(zero)s+=`<line x1="0" x2="${W}" y1="${y(limit.hi)}" y2="${y(limit.hi)}" stroke="#686563" stroke-width="1.5" stroke-dasharray="6 4"/>`;
 const cap=zero?`Limit ${nf(limit.hi,0)} ${M.unit}`:`Target ${nf(limit.lo,0+(m==='temp'))} to ${nf(limit.hi,0+(m==='temp'))}${M.unit}`;
 s+=`<text x="0" y="${Math.max(12,y(limit.hi)-6)}">${cap}</text>`;
 [0,Math.floor(pts.length/2),pts.length-1].forEach((i,k)=>s+=`<text x="${k===0?0:k===2?W:i*bw+bw/2}" y="${H-5}" text-anchor="${['start','middle','end'][k]}">${k===2?'now':fmt(pts[i].t)}</text>`);
 el.innerHTML=`<svg height="${H}" role="img" aria-label="${M.name}, 2-hour averages over the last 24 hours. ${cap}">${s}</svg>`;
 tipFor(el,W,i=>{const p=pts[i];return p.v==null?null:[i*bw+bw/2,`<b>${nf(p.v,M.dp)} ${M.unit}</b><br>from ${fmt(p.t)}`]},pts.length)}

/* lines:[{name,color,pts:[{t,v,min,max}]}], band(t) -> [lo,hi] or null for open ends */
function lines(el,{lines:L,band,m,x0,x1,fx,ft,wash}){
 const W=el.clientWidth,H=230,l=46,r=8,T=12,B=26,M=METRICS[m];if(!W)return;
 const all=L.flatMap(s=>s.pts).filter(p=>p.v!=null);if(all.length<2){el.innerHTML='<div class="empty"><h3>Collecting readings</h3><p>The chart starts once this flock has an hour of data.</p></div>';return}
 const ts=[];for(let i=0;i<=40;i++)ts.push(x0+(x1-x0)*i/40);
 const bd=ts.map(t=>[t,...band(t)]),gas=bd[0][1]==null;
 let hi=Math.max(...all.map(p=>wash?p.max:p.v),...bd.map(b=>b[2])),lo=gas?0:Math.min(...all.map(p=>wash?p.min:p.v),...bd.map(b=>b[1]));
 if(!gas)lo-=(hi-lo)*.08;hi+=(hi-lo)*.08;
 const x=t=>l+(t-x0)/(x1-x0)*(W-l-r),y=v=>H-B-(v-lo)/(hi-lo)*(H-B-T);let s='';
 if(!gas)s+=`<path d="${P(bd.map(b=>[x(b[0]),y(b[2])]))}L${P(bd.map(b=>[x(b[0]),y(b[1])]).reverse()).slice(1)}Z" fill="#e4ddd0" opacity=".6"/>`;
 ticks(lo,hi).forEach(v=>s+=`<line x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e1df"/><text x="${l-8}" y="${y(v)+4}" text-anchor="end">${v.toLocaleString('en-US')}</text>`);
 if(gas)s+=`<path d="${P(bd.map(b=>[x(b[0]),y(b[2])]))}" fill="none" stroke="#686563" stroke-width="1.5" stroke-dasharray="6 4"/>`;
 L.forEach(q=>{const runs=[[]];q.pts.forEach(p=>p.v==null?runs.push([]):runs.at(-1).push(p));
  runs.filter(a=>a.length>1).forEach(a=>{if(wash)s+=`<path d="${P(a.map(p=>[x(p.t),y(p.max)]))}L${P(a.map(p=>[x(p.t),y(p.min)]).reverse()).slice(1)}Z" fill="${q.color}" opacity=".12"/>`;
   s+=`<path d="${P(a.map(p=>[x(p.t),y(p.v)]))}" fill="none" stroke="${q.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`});
  const e=runs.flat().at(-1);if(e)s+=`<circle cx="${x(e.t)}" cy="${y(e.v)}" r="4.5" fill="${q.color}" stroke="#fff" stroke-width="2"/>`});
 if(gas){const b=bd[0][2];s+=`<text x="${l+4}" y="${y(b)-6}" style="paint-order:stroke;stroke:#fff;stroke-width:4px">Limit ${nf(b,0)}</text>`}
 [0,.5,1].forEach((k,i)=>s+=`<text x="${l+(W-l-r)*k}" y="${H-6}" text-anchor="${['start','middle','end'][i]}">${fx(x0+(x1-x0)*k)}</text>`);
 el.innerHTML=`<svg height="${H}" role="img" aria-label="${M.name} over time. Values are in the table below.">${s}</svg>`;
 const base=L[0].pts;
 tipFor(el,W,i=>{const p=base[i];return[x(p.t),L.map(q=>{const z=q.pts[i];return`${L.length>1?`<i style="background:${q.color==='#3f2817'?'#b98a68':q.color}"></i>`:''}<b>${nf(z&&z.v,M.dp)} ${M.unit}</b>${L.length>1?' '+q.name:''}`}).join('<br>')+`<br>${ft(p.t)}`]},base.length,l,r,p=>{const t=x0+p*(x1-x0);let bi=0;base.forEach((q,i)=>{if(Math.abs(q.t-t)<Math.abs(base[bi].t-t))bi=i});return bi})}

/* Pointer, touch and arrow-key readout. */
function tipFor(el,W,get,n,l=0,r=0,find){
 const svg=el.firstElementChild,H=+svg.getAttribute('height');svg.tabIndex=0;let i=n-1;
 const tip=document.createElement('div');tip.className='tip';tip.hidden=true;el.append(tip);
 const ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('stroke','#0f0e0d');ln.setAttribute('y1',10);ln.setAttribute('y2',H-26);ln.style.display='none';svg.append(ln);
 const show=k=>{const g=get(k);if(!g)return hide();i=k;tip.innerHTML=g[1];tip.hidden=false;const w=tip.offsetWidth;tip.style.left=Math.max(0,Math.min(W-w,g[0]>W/2?g[0]-w-10:g[0]+10))+'px';ln.setAttribute('x1',g[0]);ln.setAttribute('x2',g[0]);ln.style.display=''};
 const hide=()=>{tip.hidden=true;ln.style.display='none'};
 const at=e=>{const b=svg.getBoundingClientRect(),q=Math.max(0,Math.min(1,(e.clientX-b.left-l)/(W-l-r)));show(find?find(q):Math.min(n-1,Math.floor(q*n)))};
 svg.onpointermove=svg.onpointerdown=at;svg.onpointerleave=svg.onblur=hide;
 svg.onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(d){e.preventDefault();show(Math.max(0,Math.min(n-1,i+d)))}}}
