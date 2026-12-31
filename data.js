/* Demo data: three setups, plus a deterministic sensor simulator.
   sample(kit, metric, time, flock) stands in for a real reading. Replace it to connect real kits. */
const HOUR=36e5,DAY=864e5;
const mid=s=>{const[y,m,d]=s.split('-').map(Number);return+new Date(y,m-1,d)};
const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const daysAgo=(n,from=Date.now())=>{const d=new Date(from);d.setHours(12);d.setDate(d.getDate()-n);return ymd(d)};

const METRICS={
 nh3:{name:'Ammonia',unit:'ppm',dp:1,icon:'nh3'},
 co2:{name:'CO₂',unit:'ppm',dp:0,icon:'cloud'},
 co:{name:'CO',unit:'ppm',dp:1,icon:'flame'},
 temp:{name:'Temperature',short:'Temp',unit:'°C',dp:1,icon:'temp'},
 rh:{name:'Humidity',unit:'%',dp:0,icon:'drop'}};
const MK=Object.keys(METRICS);

/* Default limits. Gas "watch" levels, the humidity floor and the temperature curve (60% RH column)
   follow the Ross Broiler Pocket Guide 2020. CO2 3,500, CO 50 and ammonia 20 are the levels where it
   describes harm. The temperature tolerance and the outer humidity limits are prototype defaults. */
const LIMITS={nh3:[10,20],co2:[3000,3500],co:[10,50],temp:[1.5,3],rh:[50,70]};
const CURVE=[[0,30.8],[3,28.9],[6,27.7],[9,26.7],[12,25.7],[15,24.8],[18,23.6],[21,22.7],[24,21.7],[27,20.7]];
function target(age){
 if(age<=0)return 30.8;
 for(let i=1;i<CURVE.length;i++)if(age<=CURVE[i][0]){const[a,x]=CURVE[i-1],[b,y]=CURVE[i];return x+(y-x)*(age-a)/(b-a)}
 return 20.7}
/* [low act, low watch, high watch, high act] */
function bounds(m,age,L){
 const l=L[m];
 if(m==='temp'){const t=target(age);return[t-l[1],t-l[0],t+l[0],t+l[1]]}
 if(m==='rh'){const lo=age<3?Math.max(l[0],60):l[0];return[lo-10,lo,l[1],l[1]+10]}
 return[-1e9,-1e9,l[0],l[1]]}
function level(m,v,age,L){if(v==null)return 0;const b=bounds(m,age,L);return v<b[0]||v>b[3]?2:v<b[1]||v>b[2]?1:0}

/* How close a reading is to trouble: 0 to 1 is good, 1 to 2 is watch, above 2 is act.
   Negative means too low (temperature and humidity only). */
function risk(m,v,age,L){
 const b=bounds(m,age,L),two=b[0]>-1e8,mid=two?(b[1]+b[2])/2:0,d=v-mid,s=d<0?-1:1,w=s<0?mid-b[1]:b[2]-mid,a=s<0?mid-b[0]:b[3]-mid,x=Math.abs(d);
 return s*(x<=w?x/(w||1):x<=a?1+(x-w)/((a-w)||1):2+(x-a)/((a-w)||1))}
/* Kits send a reading every 10 seconds. */
const EVERY=1e4;

const hash=(s,n)=>{let h=2166136261^n;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>13;h=Math.imul(h,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(s,t,p)=>{const x=t/p,i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return(hash(s,i)*(1-u)+hash(s,i+1)*u)*2-1};

function sample(kit,m,t,flock,st){
 if(kit.off&&t>st.eventAt-kit.off*HOUR)return null;
 const s=kit.id+m+flock.id,age=(t-startOf(flock))/DAY,d=new Date(t),h=d.getHours()+d.getMinutes()/60;
 const night=Math.cos((h-3)/12*Math.PI),n=.62*noise(s,t,6*HOUR)+.28*noise(s+'b',t,1.4*HOUR)+.1*noise(s+'c',t,9e3),b=kit.bias||0;
 let v={nh3:2.4+.15*age+1.1*night+1.4*n+.5*b,co2:1650+15*age+320*night+300*n+110*b,co:2.6+3.6*Math.exp(-Math.max(age,0)/6)+.6*night+1.2*n,
  temp:target(age)-.4*night+.8*n+.3*b,rh:(age<3.5?65:59.5)+(age<3.5?.6:2.4)*night+4*n+.6*b}[m];
 const e=st.events.find(e=>e.kit===kit.id&&e.m===m&&e.flock===flock.id),es=e&&st.eventAt-e.h*HOUR;
 if(e&&t>es){const q=Math.min(1,(t-es)/((e.over||.7*e.h)*HOUR));v+=(e.to-v)*(1-(1-q)**2)*.85+q*.05*(e.to-(m==='temp'?target(age):0))*noise(s+'e',t,.8*HOUR)}
 else if(t<st.eventAt-14*HOUR){ /* occasional past excursions */
  const B=52*HOUR,k=Math.floor(t/B);
  if(hash(s+'x',k)<.17){const c=(k+.3+.4*hash(s+'y',k))*B,w=(2.5+3*hash(s+'z',k))*HOUR,q=Math.abs(t-c)/w;
   if(q<1)v+={nh3:8.5,co2:1300,co:7.5,temp:hash(s,k)>.4?2.9:-2.9,rh:12}[m]*Math.cos(q*Math.PI/2)**2}}
 const z=st.sim;if(z&&z.kit===kit.id&&z.m===m&&z.flock===flock.id&&t>z.t0)v+=(z.to-v)*Math.min(1,(t-z.t0)/45e3); /* alarm test */
 return Math.max(0,v)}

const startOf=f=>f.startAt||mid(f.placed);
const endOf=f=>f.closedAt||Date.now();
const ageOn=(f,t)=>Math.floor(Math.round((mid(ymd(t))-mid(f.placed))/36e5)/24);
const dead=f=>f.logs.reduce((a,l)=>a+(l.n||0),0);
const lastW=f=>f.logs.filter(l=>l.g).sort((a,b)=>a.d<b.d?1:-1)[0];

const GROW=[44,213,533,1012,1622,2316,3036];
function mkFlock(id,farm,name,age,birds,o={}){
 const closedAgo=o.closed,total=age,ago=age+(closedAgo||0),logs=[];
 for(let i=0;i<=total;i++){
  const rate=(i<7?.0012:.00055)*(.4+1.2*hash(id+'d',i)),n=Math.round(birds*rate);
  if(n&&i>0)logs.push({id:id+'d'+i,d:daysAgo(ago-i),n});
  if(i&&i%7===0)logs.push({id:id+'w'+i,d:daysAgo(ago-i),g:Math.round((GROW[i/7]||3036)*(.96+.06*hash(id,i)))})}
 const f={id,farm,name,breed:o.breed||'Ross 308',placed:daysAgo(ago),birds,plan:o.plan||35,logs};
 if(closedAgo!=null){f.closedAt=mid(daysAgo(closedAgo))+9*HOUR;f.sold=birds-dead(f)}
 return f}

const SETUPS={
 one:{pick:'1 farm, 1 kit',label:'One farm',sub:'one kit',
  farms:[{id:'gv',name:'Green Valley Farm',kits:[{id:'KT-101',name:'Kit 1',place:'Centre',bat:86,sig:'Strong'}]}],
  flocks:()=>[mkFlock('f7','gv','Flock 7',24,12000),mkFlock('f6','gv','Flock 6',36,11800,{closed:38}),mkFlock('f5','gv','Flock 5',35,12000,{closed:88,breed:'Cobb 500'})],
  events:[{kit:'KT-101',m:'nh3',flock:'f7',h:5,to:14.5},{kit:'KT-101',m:'co2',flock:'f7',h:1.5,over:4,to:3400}]},
 many:{pick:'4 farms, 1 kit each',label:'Several farms',sub:'one kit each',
  farms:[{id:'gv',name:'Green Valley Farm',kits:[{id:'KT-201',name:'Kit 1',place:'Centre',bat:91,sig:'Strong'}]},
   {id:'ht',name:'Hilltop Farm',kits:[{id:'KT-202',name:'Kit 2',place:'Centre',bat:64,sig:'Good'}]},
   {id:'rs',name:'Riverside Farm',kits:[{id:'KT-203',name:'Kit 3',place:'Centre',bat:78,sig:'Strong'}]},
   {id:'sr',name:'Sunrise Farm',kits:[{id:'KT-204',name:'Kit 4',place:'Centre',bat:17,sig:'Good'}]}],
  flocks:()=>[mkFlock('g4','gv','Flock 4',19,10500),mkFlock('h2','ht','Flock 2',9,15000,{breed:'Cobb 500'}),mkFlock('r6','rs','Flock 6',32,18000),
   mkFlock('g3','gv','Flock 3',35,10500,{closed:33}),mkFlock('r5','rs','Flock 5',35,17500,{closed:47}),mkFlock('s3','sr','Flock 3',34,9000,{closed:6,breed:'Arbor Acres'})],
  events:[{kit:'KT-203',m:'co2',flock:'r6',h:4,to:3980}]},
 pair:{pick:'3 farms, 2 kits each',label:'Several farms',sub:'two kits each',
  farms:[{id:'gv',name:'Green Valley Farm',kits:[{id:'KT-301',name:'Kit A',place:'Inlet end',bat:88,sig:'Strong'},{id:'KT-302',name:'Kit B',place:'Fan end',bat:82,sig:'Strong',bias:1}]},
   {id:'ht',name:'Hilltop Farm',kits:[{id:'KT-303',name:'Kit A',place:'Inlet end',bat:71,sig:'Good'},{id:'KT-304',name:'Kit B',place:'Fan end',bat:69,sig:'Good',bias:1}]},
   {id:'rs',name:'Riverside Farm',kits:[{id:'KT-305',name:'Kit A',place:'Inlet end',bat:93,sig:'Strong'},{id:'KT-306',name:'Kit B',place:'Fan end',bat:8,sig:'None',bias:1,off:2.2}]}],
  flocks:()=>[mkFlock('p5','gv','Flock 5',27,16000),mkFlock('h8','ht','Flock 8',16,14000,{breed:'Cobb 500'}),mkFlock('v3','rs','Flock 3',5,20000),
   mkFlock('p4','gv','Flock 4',35,16000,{closed:41}),mkFlock('h7','ht','Flock 7',36,13500,{closed:29})],
  events:[{kit:'KT-302',m:'nh3',flock:'p5',h:6,to:23.5},{kit:'KT-302',m:'temp',flock:'p5',h:3,to:22.9}]}};
