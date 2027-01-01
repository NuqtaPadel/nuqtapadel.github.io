{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const TITLES={play:'اللعب',board:'الترتيب',hist:'السجل',org:'المنظّم',me:'أنا',ppl:'اللاعبين'};
const inClaude=!!(window.claude&&window.claude.use);
let db=null,mode='wait',sample=null;
let roster=[],sessions=[],allSessions=[],groups=[],gid=null,tab='play';
const LG='padel-group';
const G0=[['g1','السعد',null],['g2','الجبيل',['محمد','يوسف','جواد','أحمد','عبدالله','لؤي','علي','قصير']]];
const SEED=["عبدالله","أسامة","عبدو","حسين","أحمد","منتظر","منير","مهدي","سيد حسين","حسن","فرات"];
const mkRoster=(arr,pre)=>arr.map((n,i)=>({id:pre+String(i+1).padStart(2,'0'),name:n}));
function defaultGroups(r1){return G0.map(([id,name,arr])=>({id,name,roster:arr?mkRoster(arr,id==='g1'?'p':id+'p'):(r1||mkRoster(SEED,'p'))}))}
const grp=()=>groups.find(g=>g.id===gid)||groups[0];
function applyGroup(){if(!groups.length){roster=[];sessions=[];gid=null;return}if(!groups.find(g=>g.id===gid)){let c=null;try{c=localStorage.getItem(lgKey())}catch(e){}gid=groups.find(g=>g.id===c)?c:(groups.find(g=>!isTourG(g))||groups[0]).id}
  roster=grp().roster;sessions=allSessions.filter(x=>(x.gid||'g1')===gid).sort((a,b)=>b.created-a.created)}
/* نوع اللعب من الجماعة: جماعة البطولة (g.tour) تفتح بطولة، والباقي حبي. قبل ما تنحفظ العلامة تنعرف من الاسم */
const lgKey=()=>DEMO?LG+'-demo':LG,setLG=id=>{try{localStorage.setItem(lgKey(),id)}catch(e){}};
const tourScore=g=>{const n=String(g.name||'').replace(/[\u064B-\u0652\u0640]/g,'');return (/بطول/.test(n)?4:0)+(/نقط|nuqta/i.test(n)?2:0)};
function tourG(){const m=groups.find(g=>g.tour);if(m)return m;let best=null,bs=0;groups.forEach(g=>{const v=tourScore(g);if(v>bs){best=g;bs=v}});return best}
const isTourG=g=>!!g&&g===tourG();
const pinTour=()=>{const t=tourG();if(t)t.tour=1}; // قبل تغيير الأسماء، عشان الربط ما يعتمد على الاسم
function lastFr(){const F=groups.filter(g=>!isTourG(g)),ok=x=>F.some(g=>g.id===(x.gid||'g1')),s=allSessions.filter(x=>!isT(x)&&ok(x)).sort((a,b)=>b.created-a.created)[0];return s?(s.gid||'g1'):F[0]?F[0].id:null}
let backTo=null; // جماعة نرجع لها مع «اللعب»: {id}. المنظّم واللاعبين والسجل تعرض كل شي مهما كانت الجماعة المختارة
const stash={}; // المسودات والحاضرين لكل جماعة وقت التنقل
const drOf=s=>{const g=s.gid||'g1';return g===gid?drafts:(stash[g]=stash[g]||{d:{},p:new Set()}).d};
const farTour=()=>{const t=tourG();return t&&!isTourG(grp())&&!((grp().reg||{}).list||[]).length?t:null};
function inTour(fn){const t=farTour();if(!t)return fn();const o=gid;gid=t.id;applyGroup();try{return fn()}finally{gid=o;applyGroup()}}
function inGroup(id,fn){if(id===gid)return fn();const o=gid;gid=id;applyGroup();try{return fn()}finally{gid=o;applyGroup()}}
/* نفتح جماعة ثانية مؤقتًا (لاعب أو بطولة من السجل)، ومع «اللعب» نرجع للي كان فيها */
function toGroup(id){if(id===gid||!groups.some(g=>g.id===id))return;const o=backTo?backTo.id:gid,h=histOpen;switchGroup(id,true);histOpen=h;setLG(o);backTo=id===o?null:{id:o}}
function toTour(){const t=farTour();if(t)toGroup(t.id)}
function switchGroup(id,quiet){if(gid)stash[gid]={d:drafts,p:present};const k=stash[id]||{d:{},p:new Set()};gid=id;setLG(id);backTo=null;present=k.p;drafts=k.d;openR=new Set();histOpen=null;histMonth=null;addOpen=false;cfg.rounds=null;cfg.courts=null;applyGroup();if(!quiet)render()}
let present=new Set();
let cfg={courts:null,points:12,booking:60,rounds:null,mode:'rot',count:'pts',games:4,fmt:'am',bal:false,kind:'friendly',tname:'',tstart:'21:00',absent:null,prizes:['','','']};
let histF='all',subSel=null,pmSel=null,restSel=null;
let fmtOpen=false,tb=null;
let shFmt='post',shBrand=false;
let drafts={},openR=new Set(),addOpen=false,histOpen=null,histMonth=null,pendingRender=false,undoSnap=null;

/* ---------- storage ---------- */
const QS=new URLSearchParams(location.search),VIEWC=(QS.get('w')||'').replace(/\D/g,'');
(()=>{const j=(QS.get('join')||'').replace(/\D/g,'');try{if(j.length===6){const o=JSON.parse(localStorage.getItem('padel-join')||'null');if(!o||o.code!==j){localStorage.setItem('padel-join',JSON.stringify({code:j,pend:{}}));localStorage.removeItem('padel-join-v1')}}}catch(e){}if(QS.has('join'))history.replaceState(null,'',location.pathname)})();
const JOIN=VIEWC?null:(()=>{try{const o=JSON.parse(localStorage.getItem('padel-join')||'null');return o&&o.code?o:null}catch(e){return null}})(),GUEST=!!(VIEWC||JOIN);
if(GUEST)document.documentElement.classList.add('guest');if(VIEWC)document.documentElement.classList.add('viewer');
const DEMO=!GUEST&&(()=>{try{return localStorage.getItem('padel-demo')==='1'}catch(e){return false}})(),PARTNER=GUEST||DEMO?null:(()=>{try{const o=JSON.parse(localStorage.getItem('padel-partner')||'null');return o&&/^[A-Za-z0-9]{24}$/.test(o.k)?o:null}catch(e){return null}})(),LS=VIEWC?'padel-view-v1':JOIN?'padel-join-v1':DEMO?'padel-demo-v3':PARTNER?'padel-partner-v1':'padel-social-v1',LB='padel-lastbackup';
if(PARTNER)document.documentElement.classList.add('partner');
if(VIEWC)try{if(localStorage.getItem('padel-view-code')!==VIEWC){localStorage.removeItem(LS);localStorage.setItem('padel-view-code',VIEWC)}}catch(e){} // رابط جديد: ما نعرض بطولة الرابط القديم
function demoData(){const N=['علي','باقر','حسن','حسين','صادق','العباس','جعفر','موسى','رضا','جواد','هادي','مهدي','قاسم','كاظم','عون','محمد'],roster=N.map((n,i)=>({id:'d'+i,name:n,phone:i<3?'0500000000':''}));
  const mk=(k,n,days,done)=>{const ids=roster.slice(0,n).map(p=>p.id),names={};ids.forEach(id=>names[id]=roster.find(p=>p.id===id).name);const c=Math.floor(n/4),t=Date.now()-days*864e5;
    const sch=genSchedule(ids,c,7,120).rounds.map(r=>({m:r.m,rest:r.rest})),scores={};if(done)sch.forEach((r,ri)=>r.m.forEach((m,mi)=>{const a=4+Math.floor(Math.random()*9);scores[ri+'_'+mi]=[a,16-a]}));
    return{id:'demo'+k,gid:'gt',created:t,startedAt:t,fmt:'am',mode:'rot',count:'pts',games:4,bal:false,players:ids,active:ids.slice(),names,courts:c,booked:c,points:16,booking:90,total:7,scores,done,finishedAt:done?t+54e5:undefined,schedule:sch,kind:'tour',venue:'رك بادل، الملاعب الخارجية',name:'نقطة · تجربة '+k,roundLen:8.7,subs:{},reg:done?ids.map(id=>({id,paid:1,at:t,free:null})):undefined}};
  const sessions=[mk(1,8,21,true),mk(2,12,14,true),mk(3,8,7,true)];
  return{v:3,groups:[{id:'g1',name:'شلة الخميس (تجربة)',roster:roster.map(p=>({id:p.id,name:p.name}))},{id:'gt',name:'بطولة نقطة (تجربة)',tour:1,roster,brand:{name:'نقطة',tag:'سوشل بادل',handle:'@NuqtaPadel',wa:'0500000001',pay:'0500000002',line:''},reg:{list:roster.slice(0,10).map((p,i)=>({id:p.id,paid:i<6?1:0,at:Date.now()-i*6e5,free:null}))}}],sessions}}
function setDemo(on){try{if(on){localStorage.setItem('padel-demo','1');if(!localStorage.getItem('padel-demo-v3'))localStorage.setItem('padel-demo-v3',JSON.stringify(demoData()))}else localStorage.removeItem('padel-demo')}catch(e){}location.reload()}
function migrate(d){if(Array.isArray(d.groups))return{groups:d.groups,sessions:d.sessions||[]};if(Array.isArray(d.roster))return{groups:defaultGroups(d.roster),sessions:(d.sessions||[]).map(x=>({...x,gid:x.gid||'g1'}))};return{groups:[],sessions:[]}}
function lsLoad(){let raw=null;try{raw=localStorage.getItem(LS);if(DEMO&&!raw)localStorage.setItem(LS,raw=JSON.stringify(demoData()));const m=migrate(raw?JSON.parse(raw):{});groups=m.groups;allSessions=m.sessions;if(!raw||!JSON.parse(raw).groups)lsSave()}catch(e){/* بيانات ما انقرت: نحفظ نسختها قبل ما يكتب فوقها أول حفظ */try{if(raw&&!localStorage.getItem(LS+'-bad'))localStorage.setItem(LS+'-bad',raw)}catch(x){}groups=defaultGroups();allSessions=[]}applyGroup()}
function lsSave(){try{localStorage.setItem(LS,JSON.stringify({v:3,groups,sessions:allSessions}))}catch(e){}if(typeof acSoon==='function')acSoon();if(typeof ptSoon==='function')ptSoon()}
async function saveGroups(){if(db)await db.doc('app/groups').set({groups});else lsSave()}
async function saveRoster(){grp().roster=roster;await saveGroups();render();pfRefresh()}
async function saveSession(s){if(!s.gid)s.gid=gid;const i=allSessions.findIndex(x=>x.id===s.id);ptCarry(s,allSessions[i]);if(i<0)allSessions.unshift(s);else allSessions[i]=s;applyGroup();if(db)await db.doc('sessions/'+s.id).set(s);else lsSave();render()}
async function delSession(id){allSessions=allSessions.filter(s=>s.id!==id);applyGroup();if(db)await db.doc('sessions/'+id).delete();else lsSave();render()}
function note(t){const n=$('#note');n.textContent=t;n.hidden=!t}
function toast(t,undo){if(window.UX){if(window.APPUX)APPUX.toasted(t,!!undo);if(undo)UX.undo(t,()=>{const b=document.createElement('button');b.id='undo';b.hidden=true;document.body.append(b);b.click();b.remove()});else UX.toast(t);return}const e=$('#toast');e.innerHTML=esc(t)+(undo?'<button id="undo">تراجع</button>':'');e.classList.toggle('act',!!undo);e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>{e.classList.remove('on','act');if(undo)undoSnap=null},undo?5000:1800)}
function safeRender(){if(HOLD){pendingRender=true;return}const a=document.activeElement;if(a&&a.tagName==='INPUT'&&$('main').contains(a)){pendingRender=true;return}render()}
document.addEventListener('focusout',()=>setTimeout(()=>{if(pendingRender&&!(document.activeElement&&document.activeElement.tagName==='INPUT')){pendingRender=false;render()}},50));

/* ---------- helpers ---------- */
const active=()=>sessions.find(s=>!s.done);
const nm=(s,id)=>(s&&s.names&&s.names[id])||(roster.find(p=>p.id===id)||{}).name||'؟';
const team=(s,t)=>t.map(id=>esc(nm(s,id))).join(' + ');
const teamR=(s,t,ri,n)=>t.map(id=>{const sb=subOf(s,ri,id),v=sb?subGot(sb,n):null;return sb?esc(sb.n)+' (بدل '+esc(nm(s,id))+(v!=null?'، له '+v:'')+')':esc(nm(s,id))}).join(' + ');
const total=s=>s.total||s.schedule.length;
const act=s=>s.active||s.players;
const gcd=(a,b)=>b?gcd(b,a%b):a;
function defaultRounds(n,c){if(n%4===0&&c===n/4)return n-1;const r0=n/gcd(n,4*c);let r=r0;while(r<5)r+=r0;return r}
const fmtOf=x=>({mode:x.mode||'rot',count:x.count||'pts',points:x.points||12,games:x.games||4,fmt:x.fmt==='mex'?'mex':'am',bal:!!x.bal});
const isT=s=>s&&s.kind==='tour';
const subOf=(s,ri,id)=>s.subs&&s.subs[ri]&&s.subs[ri][id];
/* قانون التأخير: صاحب المكان ياخذ نص نقاط بديله، والكسر لتحت، وبحد أعلى 7. h ينكتب مع البديل الجديد، والبطولات القديمة بدونه تبقى نقاطها كاملة */
const subPts=(sb,n)=>sb.h?Math.min(7,Math.floor(n/2)):n;
const subGot=(sb,n)=>sb.h&&!sb.w&&n!=null&&n!==''?subPts(sb,+n):null;
const tRoundMin=p=>p*.45+1.5;
const clock=(s,ri)=>{if(!s.tstart)return '';const [h,m]=s.tstart.split(':').map(Number);const t=h*60+m+4+Math.round(ri*(s.roundLen||14));const H=Math.floor(t/60)%24;return ((H%12)||12)+':'+String(t%60).padStart(2,'0')};
const target=f=>f.count==='pts'?f.points:f.count==='games'?f.games:6;
const unitW=(f,n)=>f.count==='pts'?'نقطة':(n===1?'شوط':'أشواط');
function fmtLabel(x){const f=fmtOf(x);if(isT(x))return 'بطولة · '+f.points+' نقطة';return (f.mode==='fixed'?'فرق ثابتة':f.fmt==='mex'?'مكسيكانو':'أمريكانو')+(f.mode!=='fixed'&&f.fmt==='am'&&f.bal?' · موازنة':'')+' · '+(f.count==='pts'?f.points+' نقطة':f.count==='games'?'أول من يوصل '+f.games+' أشواط':'مجموعة 6')}
function matchMin(x){const f=fmtOf(x);return f.count==='pts'?f.points*.45+1:f.count==='games'?f.games*1.6*3.5+1:40}
const estMin=(x,R)=>Math.round(5+R*matchMin(x));
function plays(n,c,R){const t=R*4*c;return{lo:Math.floor(t/n),hi:Math.ceil(t/n),eq:t%n===0}}
const fmtDate=(t,o)=>new Date(t).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory',o||{weekday:'long',day:'numeric',month:'long'});
const monthKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const monthName=k=>new Date(+k.slice(0,4),+k.slice(5)-1,15).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory',{month:'long',year:'numeric'});
const money=v=>(Math.round(v*100)/100).toString();
function standings(s){
  const mk=id=>({id,pts:0,mp:0,w:0,d:0,l:0,diff:0,sh:0,smp:0,ab:0,out:0});
  const st={};s.players.forEach(id=>st[id]=mk(id));
  s.schedule.forEach((r,ri)=>r.m.forEach((m,mi)=>{const sc=s.scores[ri+'_'+mi];if(!sc)return;
    [[0,1],[1,0]].forEach(([a,b])=>m[a].forEach(id=>{const o=st[id]||(st[id]=mk(id));const sb=subOf(s,ri,id);
      if(sb){o.mp++;o.ab++;if(sb.w){o.out=1;return}if(s.absent!=null){o.pts+=s.absent;return}o.pts+=subPts(sb,sc[a]);o.diff+=sc[a]-sc[b];sc[a]>sc[b]?o.w++:sc[a]<sc[b]?o.l++:o.d++;return}
      o.pts+=sc[a];o.sh+=(sc[a]+sc[b])?sc[a]/(sc[a]+sc[b]):.5;o.smp++;o.mp++;o.diff+=sc[a]-sc[b];sc[a]>sc[b]?o.w++:sc[a]<sc[b]?o.l++:o.d++}))}));
  const arr=Object.values(st);const eq=new Set(arr.filter(o=>o.mp||act(s).includes(o.id)).map(o=>o.mp)).size<=1;
  arr.forEach(o=>o.avg=o.mp?o.pts/o.mp:0);
  if(isT(s))return{arr,eq,ties:tourSort(s,arr,eq)};
  arr.sort((a,b)=>eq?(b.pts-a.pts||b.diff-a.diff||b.w-a.w):(b.avg-a.avg||b.diff/(b.mp||1)-a.diff/(a.mp||1)));
  return{arr,eq};
}
/* ترتيب البطولة: النقاط ثم الانتصارات ثم المواجهات بين المتعادلين ثم النقطة الحاسمة.
   s.decs = {مفتاح المتعادلين: [الفايزين بالترتيب]}. يرجع التعادلات الكاملة على المراكز اللي لها جوايز:
   {at مكان أول واحد، ids، k، picks اللي انحسموا، open لازم حسم} */
const prizeN=s=>s.players.length>=12?3:2,PLC=['الأول','الثاني','الثالث'];
const decOf=(s,k)=>(s.decs&&s.decs[k])||(s.dec&&s.dec.k===k?[s.dec.id]:[]);
const tieKey=ids=>ids.slice().sort().join('|');
function tourSort(s,arr,eq){
  const val=o=>eq?o.pts:o.avg,same=(a,b)=>a.out===b.out&&val(a)===val(b)&&a.w===b.w;
  const split=g=>{if(g.length<2)return[g];const v=new Map(g.map(x=>[x,g.reduce((t,y)=>x===y?t:t+h2h(s,x.id,y.id),0)]));
    const vs=[...new Set(v.values())].sort((a,b)=>b-a);return vs.length<2?[g]:vs.flatMap(n=>split(g.filter(x=>v.get(x)===n)))};
  arr.sort((a,b)=>a.out-b.out||val(b)-val(a)||b.w-a.w);
  const sets=[];for(let i=0;i<arr.length;){let j=i+1;while(j<arr.length&&same(arr[i],arr[j]))j++;sets.push(...split(arr.slice(i,j)));i=j}
  const ties=[];let at=0;sets.forEach(g=>{if(g.length>1&&at<prizeN(s)&&g[0].mp&&!g[0].out){const k=tieKey(g.map(o=>o.id)),picks=decOf(s,k).filter(id=>g.some(o=>o.id===id)),ix=o=>{const i=picks.indexOf(o.id);return i<0?99:i};
      g.sort((a,b)=>ix(a)-ix(b));ties.push({at,k,picks,ids:g.map(o=>o.id),open:picks.length<Math.min(g.length-1,prizeN(s)-at)})}at+=g.length});
  arr.splice(0,arr.length,...sets.flat());return ties}
const openTie=s=>isT(s)&&s.mode!=='fixed'?(standings(s).ties||[]).find(t=>t.open)||null:null;
const tieLeft=t=>t.ids.filter(id=>!t.picks.includes(id)),tiePl=t=>PLC[t.at+t.picks.length];
const decAdd=(s,t,id)=>{s.decs=Object.assign({},s.decs,{[t.k]:t.picks.concat(id)});if(s.dec&&s.dec.k===t.k)delete s.dec};
const names=(s,ids)=>ids.map(id=>nm(s,id)).join(' و');
const decChips=(s,t,k)=>`<div class="chips ngrid ptiles">${tieLeft(t).map(id=>`<button class="chip" data-${k}="${esc(id)}" data-sid="${esc(s.id)}">${esc(nm(s,id))}</button>`).join('')}</div>`;
/* ليش الأول أول والثاني ثاني؟ سطر لكل مركز له جايزة تعادل بالنقاط مع اللي بعده، بعد ما تخلص الجولات */
function whyFirst(s){if(!isT(s)||s.mode==='fixed'||!(s.done||curRound(s)<0))return '';const {arr,eq,ties}=standings(s),host=!JOIN&&!VIEWC,H=[];
  const row=(t,x)=>H.push(`<div class="rw"><span class="gr">${t}</span></div>${x||''}`),val=o=>eq?o.pts:o.avg;
  for(let i=0;i<prizeN(s);i++){const a=arr[i],b=arr[i+1];if(!a||!b||!a.mp||!b.mp||a.out||b.out||val(a)!==val(b))continue;
    const A=`<b>${esc(nm(s,a.id))}</b> ${PLC[i]}`,B=esc(nm(s,b.id)),t=ties.find(t=>t.ids.includes(a.id)&&t.ids.includes(b.id));
    if(t){const j=i-t.at;
      if(j<t.picks.length)row(`${A} بالنقطة الحاسمة<div class="sm">بعد تعادل كامل مع ${esc(names(s,t.ids.slice(j+1)))}.</div>`,host&&j===0?`<div class="rw"><button class="lnk" data-undec="${esc(t.k)}" data-sid="${esc(s.id)}">تغيير الفايز</button></div>`:'');
      else if(t.open&&j===t.picks.length)row(`<b>تعادل كامل على المركز ${PLC[i]}</b><div class="sm">${esc(names(s,tieLeft(t)))} متساوين في النقاط والانتصارات والمواجهة المباشرة. ${host?'يلعبون نقطة حاسمة، واضغط اسم الفايز.':'الحسم بنقطة حاسمة في الملعب.'}</div>`,host?`<div style="padding:0 12px 12px">${decChips(s,t,'dec')}</div>`:'');
      continue}
    if(a.w!==b.w){row(`${A} بعدد الانتصارات<div class="sm">تعادل مع ${B} بالنقاط، وفاز ${a.w} مقابل ${b.w}.</div>`);continue}
    const n=arr.filter(o=>!o.out&&val(o)===val(a)&&o.w===a.w).length;
    row(`${A} ${n>2?'بالمواجهات بين المتعادلين':'بالمواجهة المباشرة'}<div class="sm">تعادل مع ${B} بالنقاط والانتصارات${n>2?'، ونتايجه ضد المتعادلين معه أفضل':'، وتغلب عليه لما تقابلوا'}.</div>`)}
  return H.length?`<div class="grp" id="why1" style="margin-top:10px">${H.join('')}</div>`:''}
/* مركز اللاعب بعد كل جولة، لبطاقة نهاية البطولة. قبل أول مباراة له = null. المتعادلين لهم نفس المركز، وآخر نقطة = مركزه النهائي */
function rankPath(s,id){const n=s.schedule.length;let c=0;while(c<n&&roundDone(s,c))c++;
  const out=[];for(let k=1;k<=c;k++){const x=Object.assign({},s,{schedule:s.schedule.slice(0,k)}),{arr,eq}=standings(x),L=arr.filter(o=>o.mp),i=L.findIndex(o=>o.id===id);
    if(i<0){out.push(null);continue}
    const v=o=>eq?o.pts:o.avg,o=L[i];out.push(k===c?i+1:1+L.filter(y=>!y.out&&(v(y)>v(o)||v(y)===v(o)&&y.w>o.w)).length)}
  return{path:out,n:standings(s).arr.filter(o=>o.mp).length}}
function tieSheet(s,t){openSheet(`<h4>تعادل كامل على المركز ${tiePl(t)}</h4><p>${esc(names(s,tieLeft(t)))} متساوين في النقاط والانتصارات والمواجهة المباشرة. يلعبون نقطة حاسمة، واضغط اسم الفايز.</p>
  ${decChips(s,t,'decf')}
  <div style="margin-top:14px"><button class="btn sec" id="finish3">إنهاء بدون حسم</button><button class="btn sec" data-close="1">رجوع</button></div>`)}
function h2h(s,a,b){let v=0;s.schedule.forEach((r,ri)=>r.m.forEach((m,mi)=>{const sc=s.scores[ri+'_'+mi];if(!sc||subOf(s,ri,a)||subOf(s,ri,b))return;for(const x of [0,1])if(m[x].includes(a)&&m[1-x].includes(b))v+=sc[x]-sc[1-x]}));return v}
const tkey=t=>t.slice().sort().join('|');
function teamStandings(s){const st={};(s.teams||[]).forEach(t=>st[tkey(t)]={id:tkey(t),team:t,pts:0,mp:0,w:0,d:0,l:0,diff:0});
  s.schedule.forEach((r,ri)=>r.m.forEach((m,mi)=>{const sc=s.scores[ri+'_'+mi];if(!sc)return;[[0,1],[1,0]].forEach(([a,b])=>{const k=tkey(m[a]);const o=st[k]||(st[k]={id:k,team:m[a],pts:0,mp:0,w:0,d:0,l:0,diff:0});o.pts+=sc[a];o.mp++;o.diff+=sc[a]-sc[b];sc[a]>sc[b]?o.w++:sc[a]<sc[b]?o.l++:o.d++})}));
  const arr=Object.values(st);const eq=new Set(arr.map(o=>o.mp)).size<=1;arr.forEach(o=>o.avg=o.mp?o.pts/o.mp:0);
  arr.sort((a,b)=>eq?(b.w-a.w||b.diff-a.diff||b.pts-a.pts):(b.w/(b.mp||1)-a.w/(a.mp||1)||b.diff/(b.mp||1)-a.diff/(a.mp||1)));return{arr,eq,teams:true}}
const rankFor=s=>s.mode==='fixed'?teamStandings(s):standings(s);
const ename=(s,o)=>o.team?o.team.map(id=>nm(s,id)).join(' + '):nm(s,o.id);
const roundDone=(s,ri)=>s.schedule[ri].m.every((m,mi)=>s.scores[ri+'_'+mi]);
const doneCount=s=>s.schedule.filter((r,ri)=>roundDone(s,ri)).length;
const curRound=s=>{const n=s.schedule.length,st=s.focus!=null&&s.focus<n?s.focus:0;for(let k=0;k<n;k++){const i=(st+k)%n;if(!roundDone(s,i))return i}return -1};
const lastScored=s=>Math.max(-1,...Object.keys(s.scores).map(k=>+k.split('_')[0]));
function tourRounds(n,c,booking,P){const maxR=Math.max(1,Math.floor((booking-4)/tRoundMin(P)));if(n%4===0&&c===n/4)return Math.min(n-1,maxR);const r0=n/gcd(n,4*c);return maxR>=r0?Math.floor(maxR/r0)*r0:maxR}
const roundMin=s=>isT(s)?Math.max(3,Math.round(s.points*.5)):Math.max(3,(s.booking-5)/total(s));
function ratings(){const done=sessions.filter(s=>s.done),t={};done.forEach(s=>standings(s).arr.forEach(o=>{if(!o.smp)return;const x=t[o.id]=t[o.id]||{share:0,mp:0};x.share+=o.sh;x.mp+=o.smp}));const r={};Object.keys(t).forEach(k=>r[k]=t[k].share/t[k].mp);return{r,n:done.length}}
function genFixed(teams,c,R){
  const T=teams.length,idx=[...Array(T).keys()],L=T%2?idx.concat([-1]):idx.slice(),pairs=[];
  for(let r=0;r<L.length-1;r++){for(let i=0;i<L.length/2;i++){const a=L[i],b=L[L.length-1-i];if(a>=0&&b>=0)pairs.push([a,b])}L.splice(1,0,L.pop())}
  const out=[],wait=Array(T).fill(0);let q=[];
  const maxR=R||999;
  while(out.length<maxR){if(!q.length){if(R==null&&out.length)break;q=pairs.slice()}
    const used=new Set(),ms=[];q.sort((x,y)=>(wait[y[0]]+wait[y[1]])-(wait[x[0]]+wait[x[1]]));
    for(let i=0;i<q.length&&ms.length<c;){const [a,b]=q[i];if(!used.has(a)&&!used.has(b)){used.add(a);used.add(b);ms.push([a,b]);q.splice(i,1)}else i++}
    idx.forEach(t=>used.has(t)?wait[t]=0:wait[t]++);
    out.push({m:ms.map(([a,b])=>[teams[a].slice(),teams[b].slice()]),rest:idx.filter(t=>!used.has(t)).flatMap(t=>teams[t])});
    if(R==null&&!q.length)break}
  return out}
function restCounts(s){const rc={};s.schedule.forEach(r=>r.rest.forEach(i=>rc[i]=(rc[i]||0)+1));return rc}
function mexNext(s){const ids=act(s);const {arr}=standings(s);const rank=arr.map(o=>o.id).filter(id=>ids.includes(id));ids.forEach(id=>{if(!rank.includes(id))rank.push(id)});
  const last=s.schedule.length?s.schedule[s.schedule.length-1].rest:[];return mexRound(rank,s.courts,restCounts(s),last)}

function tips(s){
  const t=[],R=total(s),dc=doneCount(s);
  if(s.startedAt&&dc>0&&dc<R){
    const el=(Date.now()-s.startedAt)/60000,exp=5+dc*((s.booking-5)/R),left=s.booking-el,need=(R-dc)*matchMin(s);
    if(el>exp+4)t.push(`متأخرين حوالي ${Math.round(el-exp)} دقيقة. ${need>left?`الباقي يحتاج ~${Math.round(need)} دقيقة ومتبقي ~${Math.max(0,Math.round(left))}${fmtOf(s).count==='pts'?`: نزّلوا المباراة إلى ${Math.max(4,s.points-4)} نقاط.`:'. فكروا تقللون الجولات.'}`:'لسه تلحقون، بس سرّعوا التبديل.'}`);
    else t.push('ماشين على الوقت.');
  }
  const scs=Object.values(s.scores),blow=scs.filter(x=>(x[0]+x[1])&&Math.abs(x[0]-x[1])/(x[0]+x[1])>=.5).length;
  if(scs.length>=6&&blow/scs.length>=.4)t.push('نتايج كثيرة فارقها كبير: المستويات متفاوتة بين اللاعبين.');
  const {arr,eq}=standings(s);
  if(s.mode!=='fixed'&&fmtOf(s).count==='pts'&&dc>=2&&arr[1]&&arr[0].mp&&arr[0].avg-arr[1].avg>s.points*.15)t.push(`${nm(s,arr[0].id)} متقدم بفارق واضح في المعدل.`);
  if(!eq&&s.mode!=='fixed')t.push('عدد المباريات مو متساوي بين اللاعبين، فالترتيب بالمعدل.');
  return t;
}

/* ---------- timer, sound, wake lock ---------- */
/* وقت الجولات: «ابدأ» مرة وحدة، وبعدها كل حفظ جولة يقفل وقتها ويبدأ اللي بعدها.
   s.clk={a:بداية الجولة الشغالة, p:مجموع الإيقاف, z:وقت الإيقاف أو 0} · وعلى الجولة نفسها r.t={a,e,d} (بداية، نهاية، مدة اللعب بالملي ثانية) */
const clkEl=(c,at)=>Math.max(0,(c.z&&c.z<at?c.z:at)-c.a-(c.p||0));
/* نهاية الجولة = لحظة إدخال نتيجة آخر ملعب، مو لحظة الضغط على «احفظ». محفوظة بالجوال عشان ما تضيع مع إعادة الفتح */
const EK='padel-round-end';let endM=null;try{endM=JSON.parse(localStorage.getItem(EK)||'null')}catch(e){}
function endMark(s){if(GUEST||!s||!s.clk)return;const ri=curRound(s),full=ri>=0&&s.schedule[ri].m.every((m,mi)=>{const v=drafts[ri+'_'+mi]||s.scores[ri+'_'+mi];return v&&v[0]!=null&&v[1]!=null}),k=s.id+'_'+ri;
  if(full&&endM&&endM.k===k)return;if(!full&&!endM)return;endM=full?{k,t:Date.now()}:null;try{endM?localStorage.setItem(EK,JSON.stringify(endM)):localStorage.removeItem(EK)}catch(e){}}
function clkSave(s,ri,now,mark){const r=s.schedule[ri],c=s.clk;let e=now;
  if(c){if(mark&&mark>=c.a&&mark<=now)e=mark;r.t={a:c.a,e,d:clkEl(c,e)}}
  s.clk={a:c&&c.z?now:e,p:0,z:0}}
/* الملخص: الوسيط، فالجولة اللي طوّلت بسبب استراحة أو تأخر تسجيل ما تخربه.
   جولة أقل من دقيقتين = نتيجتين انسجلت ورا بعض، فلا هي ولا اللي قبلها تنحسب */
function clkStat(s){const L=s.schedule.map((r,ri)=>({ri,t:r.t})).filter(x=>x.t&&Number.isFinite(+x.t.d)&&Number.isFinite(+x.t.e)&&roundDone(s,x.ri)).map(x=>({ri:x.ri,a:+x.t.a,e:+x.t.e,d:+x.t.d})).sort((x,y)=>x.e-y.e);
  L.forEach((x,i)=>{if(x.d<12e4){x.bad=1;if(i)L[i-1].bad=1}});const g=L.filter(x=>!x.bad).map(x=>x.d).sort((a,b)=>a-b),n=g.length;if(!L.length)return null;
  return{L,n,med:n?(g[(n-1)>>1]+g[n>>1])/2:null,min:g[0],max:g[n-1],span:Math.max(...L.map(x=>x.e))-Math.min(...L.map(x=>x.a))}}
const roundsIn=(min,med)=>Math.max(0,Math.floor(min*6e4/med));
function clkHTML(s){const c=GUEST?null:clkStat(s);if(!c)return '';const row=(a,b)=>`<div class="rw"><span class="gr">${a}</span><b>${b}</b></div>`,F=d=>tFmt(d/1000);
  return `<div class="sh"><span>مدة الجولات</span></div><div class="grp" id="clkbox">${c.n?row('الجولة المعتادة',F(c.med)+' د')+(c.n>1?row('أسرع · أطول',F(c.min)+' · '+F(c.max)):''):''}${row('من أول جولة لآخرها',Math.round(c.span/6e4)+' د')}
  ${c.n>2?[[60,'حجز ساعة'],[90,'حجز ساعة ونص'],[120,'حجز ساعتين']].map(([m,l])=>row(l,(n=>n+(n>2&&n<11?' جولات':' جولة'))(roundsIn(m,c.med)))).join(''):''}
  <div class="rw"><span class="gr sm">${c.L.slice().sort((a,b)=>a.ri-b.ri).map(x=>`ج${x.ri+1} ${F(x.d)}${x.bad?' (ما تنحسب)':''}`).join(' · ')}</span></div></div>
  <p class="foot">المدة من تسجيل نتيجة لتسجيل اللي بعدها، فيها التبديل بين الجولات.${c.n>2?' حساب الحجز بدون وقت الإحماء.':''}</p>`}
function tFmt(sec){const a=Math.abs(Math.round(sec)),m=Math.floor(a/60),x=a%60;return (sec<0?'+':'')+m+':'+String(x).padStart(2,'0')}
let actx=null;
function beep(n,f){try{if(!actx)return;for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime+i*.35;o.frequency.value=f||880;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.25);o.start(t);o.stop(t+.3)}}catch(e){}}
const wakeSnd=()=>{try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}};
let bp={};
function tPaint(){const el=$('#tmr');if(!el)return;const s=active();if(!s)return;const c=s.clk,tot=roundMin(s)*60,left=tot-(c?clkEl(c,Date.now())/1000:0);
  if(c&&!c.z){if(bp.a!==c.a)bp={a:c.a,b1:left<=60,b0:left<=0};if(left<=60&&!bp.b1){bp.b1=1;beep(1,660)}if(left<=0&&!bp.b0){bp.b0=1;beep(3,880)}}
  el.querySelector('.tv').textContent=tFmt(left);el.className='tmr'+(left<0?' late':left<60?' soon':'');
  const b=el.querySelector('button');b.textContent=c?(c.z?'كمّل':'إيقاف'):'ابدأ';if(GUEST)b.hidden=true}
setInterval(()=>{const s=active();if(s&&s.clk&&!s.clk.z)tPaint()},500);
let wlock=null;
function wake(){const want=!!active()&&document.visibilityState==='visible';
  if(want&&!wlock&&navigator.wakeLock){navigator.wakeLock.request('screen').then(l=>{wlock=l;l.addEventListener('release',()=>{wlock=null})}).catch(()=>{})}
  if(!want&&wlock){wlock.release().catch(()=>{});wlock=null}}
document.addEventListener('visibilitychange',wake);

/* ---------- render ---------- */
/* النتايج المختارة قبل «احفظ الجولة»: تنحفظ في الجوال أول بأول، ومع كل وحدة لاعبين المباراة والنتيجة المحفوظة وقتها عشان ما ترجع لمباراة تغيّرت */
const LDR=()=>LS+'-drafts';let drLast=null;
const openS=()=>{const seen=new Set();return allSessions.slice().sort((a,b)=>b.created-a.created).filter(s=>{const g=s.gid||'g1';if(s.done||seen.has(g))return false;seen.add(g);return true})};
const drSig=(s,k)=>{const [r,m]=k.split('_').map(Number),x=s.schedule[r]&&s.schedule[r].m[m];return x?JSON.stringify([x,s.points,s.scores[k]||0]):null};
function drSave(){if(GUEST||mode!=='local')return;const o={};openS().forEach(s=>{const D=drOf(s),e={};Object.keys(D).forEach(k=>{const g=drSig(s,k);if(g&&D[k])e[k]={v:D[k],g}});if(Object.keys(e).length)o[s.id]=e});
  const j=JSON.stringify(o);if(j===drLast)return;drLast=j;if(typeof ptSoon==='function')ptSoon();try{j==='{}'?localStorage.removeItem(LDR()):localStorage.setItem(LDR(),j)}catch(e){}}
function drLoad(){if(GUEST)return;let o={};try{o=JSON.parse(localStorage.getItem(LDR())||'{}')}catch(e){}
  openS().forEach(s=>{const D=drOf(s);Object.entries(o[s.id]||{}).forEach(([k,e])=>{if(e&&Array.isArray(e.v)&&e.g===drSig(s,k))D[k]=e.v})})}
function render(){endMark(active());render0();ptPaint();drSave();if(window.APPUX)APPUX.after(tab)}
/* التبويب اللي يضوي تحت: الترتيب جزء من «اللعب»، وصور البطولة جزء من «السجل». رابط اللاعبين يبقى بتبويب الترتيب لحاله */
const photoPage=p=>p==='all'||AFTER.includes(p),navTab=()=>tab==='board'&&!GUEST?'play':tab==='org'&&photoPage(orgPage)?'hist':tab;
const viewSeg=i=>GUEST?'':`<div class="seg two wide kseg vseg">${[['play','الملاعب'],['board','الترتيب']].map(([t,l],j)=>`<button data-t="${t}" aria-pressed="${i===j}">${l}</button>`).join('')}</div>`;
function render0(){
  if(mode!=='wait'&&groups.length&&!GUEST&&tab==='board'&&!active()){tab='hist';histOpen=null}
  const nv=navTab();document.documentElement.dataset.tab=nv;document.querySelectorAll('.tabs button').forEach(b=>{b.setAttribute('aria-selected',b.dataset.t===nv);b.classList.toggle('on',b.dataset.t===nv)});
  ['play','board','ppl','hist','org','me'].forEach(id=>{const v=$('#v-'+id);v.hidden=id!==tab;if(id!==tab)v.innerHTML=''});
  $('#ttl').textContent=TITLES[nv];$('#bar').textContent=TITLES[nv]+(groups.length&&(GUEST||nv==='play')?' · '+grp().name:'');const gb=$('#gname');if(gb)gb.textContent=groups.length?grp().name:'الجماعات';{const bn=groups.length&&((!GUEST&&nv!=='play'&&tourG()||grp()).brand||{}).name;$('#bname').innerHTML=bn?'<b>'+esc(bn)+'</b>':'بادل <b>سوشل</b>'}
  if(mode==='wait'){$('#v-'+tab).innerHTML=`<p class="mute ldc">${LDB}جاري التحميل…</p>`;return}
  if(!groups.length){$('#v-'+tab).innerHTML=GUEST?syGuestWait():PARTNER?ptWait():onboard();return}
  if((GUEST&&(tab==='hist'||tab==='org'||tab==='ppl'))||(tab==='me'&&!VIEWC)){tab='play';return render0()}
  if(!GUEST)kindSync();
  ({play:rPlay,board:rBoard,ppl:rPpl,hist:rHist,org:rOrg,me:rMe})[tab]();
  wake();
}
const pillBtns=(k,dn,up)=>`<div class="pill"><button data-st="${k}" data-d="-1" aria-label="أقل" ${dn?'disabled':''}>−</button><button data-st="${k}" data-d="1" aria-label="أكثر" ${up?'disabled':''}>+</button></div>`;

function onboard(){return `<div class="sh"><span>أهلاً فيك</span></div>
  <div class="grp"><div style="padding:16px"><b style="font-size:20px">ابدأ بإنشاء جماعتك</b><p class="mute" style="margin:6px 0 0">الجماعة هي الشلة اللي تلعب معها. كل جماعة لها لاعبين وجلسات وترتيب خاص فيها، وتقدر تضيف أكثر من جماعة.</p></div>
  <form id="gfirst"><div class="rw"><input id="gfirstn" placeholder="اسم الجماعة، مثلاً: شلة الخميس" maxlength="24" enterkeyhint="done" style="flex:1;border:0;background:var(--fill);border-radius:9px;padding:0 12px;font-size:17px;min-height:44px;outline:none"></div>
  <div style="padding:6px 16px 16px"><button class="btn pri">أنشئ الجماعة</button></div></form></div>
  ${db?'':`<div class="sh"><span>عندك نسخة احتياطية؟</span></div><div class="grp"><label class="rw" style="cursor:pointer"><span class="lnk" style="display:flex;align-items:center">استرجاع نسخة</span><input type="file" id="restore" accept="application/json,.json" style="position:absolute;opacity:0;width:1px;height:1px"></label></div>`}`}
function kindSync(){const T=isTourG(grp());if(T===(cfg.kind==='tour'))return;cfg.rounds=null;cfg.courts=null;
  if(T){cfg.kind='tour';cfg._pp=cfg.points;cfg._pb=cfg.booking;cfg.points=16;cfg.booking=120}else{cfg.kind='friendly';if(cfg._pp)cfg.points=cfg._pp;if(cfg._pb)cfg.booking=cfg._pb;cfg.tname=''}}
/* يقرأ طريقة لعب الجماعة المحفوظة قبل أي عرض أو حفظ، وإلا فتح الإعدادات وسط جلسة يرجّعها أمريكانو */
function fmtLoad(){if(groups.length&&cfg._fg!==gid){cfg._fg=gid;const f=grp().fmt;if(f)Object.assign(cfg,fmtOf(f))}}
function fmtKeep(){if(cfg.kind!=='tour'&&groups.length){grp().fmt=fmtOf(cfg);saveGroups()}}
const tilesHTML=()=>`<div class="chips ngrid">${roster.map(p=>`<button class="chip" data-p="${esc(p.id)}" aria-pressed="${present.has(p.id)}">${esc(p.name)}</button>`).join('')}${addOpen?`<form class="addf" id="addf2"><input id="newn2" placeholder="اسم اللاعب" maxlength="30" aria-label="اسم اللاعب" enterkeyhint="done"><button>أضف</button></form>`:'<button class="chip nadd" id="addtile">+ إضافة</button>'}</div>`;
function rTour(){
  const n=present.size,maxC=Math.max(1,Math.floor(n/4)),c=cfg.courts?Math.min(cfg.courts,maxC):maxC,P=cfg.points,rm=tRoundMin(P);
  const N=Math.max(n,4),R=cfg.rounds||tourRounds(N,c,cfg.booking,P);
  const pl=plays(N,c,R),est=Math.round(4+R*rm),ok=n>=4,rest=Math.max(0,n-4*c),r0=N/gcd(N,4*c);
  const all=n===roster.length&&n>0;
  $('#v-play').innerHTML=`<div class="sh"><span>اللاعبين (${n})</span>${roster.length?`<button id="selall">${all?'إلغاء الكل':'تحديد الكل'}</button>`:''}</div>
  ${tilesHTML()}
  <div class="sh"><span>البطولة</span></div>
  <div class="grp">
    <label class="rw"><span class="gr">الاسم</span><input class="tin" id="tname" value="${esc(cfg.tname)}" placeholder="${esc(autoName())}" maxlength="30" enterkeyhint="done"></label>
    <div class="rw"><span class="gr">التاريخ<div class="sm">من «موعد البطولة»</div></span><b>${fmtDate(dayT(evDay()))}</b></div>
    <div class="rw"><span class="gr">نقاط المباراة</span><div class="stp"><b>${P}</b>${pillBtns('points',P<=4,P>=40)}</div></div>
    <div class="rw"><span class="gr">الملاعب</span><div class="stp"><b>${c}</b>${pillBtns('courts',c<=1,c>=maxC)}</div></div>
    <div class="rw"><span class="gr">الجولات</span><div class="stp"><b>${R}</b>${pillBtns('rounds',R<=1,R>=30)}</div></div>
    <div class="rw"><span class="gr">مدة الحجز</span><div class="seg">${[60,90,120].map(v=>`<button data-bk="${v}" aria-pressed="${v===cfg.booking}">${v} د</button>`).join('')}</div></div>
  </div>
  ${ok?`<div class="sh"><span>الخلاصة</span></div>
  <div class="stats">
    <div class="stat"><b>${pl.eq?pl.lo:pl.lo+'–'+pl.hi}</b><span>مباريات لكل لاعب</span></div>
    <div class="stat"><b>${rest}</b><span>يرتاحون كل جولة</span></div>
    <div class="stat"><b class="${est>cfg.booking?'warn':''}">~${est} د</b><span>~${Math.round(rm)} د لكل جولة</span></div>
  </div>
  ${est>cfg.booking?'<p class="foot warn">الجولات أكثر من وقت الحجز. نقّص الجولات أو النقاط.</p>':''}
  ${pl.eq&&rest?`<p class="foot">كل لاعب يلعب ${pl.lo} مباريات ويرتاح ${R-pl.lo===1?'جولة وحدة':R-pl.lo===2?'جولتين':(R-pl.lo)+' جولات'}، والراحة تتوزع بالتساوي.</p>`:''}
  ${!pl.eq?`<p class="foot">بهذا العدد من الجولات ما يتساوى عدد المباريات، والترتيب يصير بالمعدل.${r0<=30?` للتساوي خلّ الجولات من مضاعفات ${r0}.`:''}</p>`:''}
  <p class="foot">الجدول يتقفل بعد التوليد. إذا غاب أحد، تدبرون بديل يلعب مكانه، واللاعب الأصلي ياخذ نص نقاط البديل وبحد أعلى 7.</p>`
  :`<p class="foot">${n?'اختر 4 لاعبين على الأقل.':'اضغط على أسماء اللاعبين المسجلين.'}</p>`}
  <div style="margin-top:22px"><button class="btn pri" id="go" ${ok?'':'disabled'}>ولّد جدول البطولة</button></div>`;
  cfg._c=c;cfg._R=R;
}
function rSetup(){
  [...present].forEach(id=>{if(!roster.find(p=>p.id===id))present.delete(id)});
  if(cfg.kind==='tour')return rTour();
  fmtLoad();
  const fixed=cfg.mode==='fixed',n=present.size,maxC=Math.max(1,Math.floor(n/4)),c=cfg.courts?Math.min(cfg.courts,maxC):maxC,T=Math.floor(n/2);
  const R=cfg.rounds||(cfg.fmt==='mex'&&!fixed?Math.max(1,Math.floor((cfg.booking-5)/matchMin(cfg))):cfg.count!=='pts'?Math.max(1,Math.floor((cfg.booking-5)/matchMin(cfg))):fixed?(T>=2?genFixed([...Array(T)].map((_,i)=>[i]),c,null).length:1):defaultRounds(Math.max(n,4),c));
  const pl=fixed?(()=>{const t=R*c*2;return{lo:Math.floor(t/Math.max(T,1)),hi:Math.ceil(t/Math.max(T,1)),eq:t%Math.max(T,1)===0}})():plays(Math.max(n,4),c,R);
  const est=estMin(cfg,R),ok=n>=4&&(!fixed||n%2===0);
  const all=n===roster.length&&n>0;
  $('#v-play').innerHTML=`<div class="sh"><span>الحاضرون اليوم (${n})</span>${roster.length?`<button id="selall">${all?'إلغاء الكل':'تحديد الكل'}</button>`:''}</div>
  ${tilesHTML()}
  <div class="sh"><span>الإعدادات</span></div>
  <div class="grp">
    ${cfg.count==='pts'?`<div class="rw"><span class="gr">نقاط المباراة<div class="sm">${cfg.mode==='fixed'?'فرق ثابتة':cfg.fmt==='mex'?'مكسيكانو':'أمريكانو'}${cfg.mode!=='fixed'&&cfg.fmt==='am'&&cfg.bal?' · موازنة':''}</div></span><div class="stp"><b>${cfg.points}</b>${pillBtns('points',cfg.points<=4,cfg.points>=40)}</div></div>`:cfg.count==='games'?`<div class="rw"><span class="gr">أول من يوصل<div class="sm">أشواط</div></span><div class="stp"><b>${cfg.games}</b>${pillBtns('games',cfg.games<=2,cfg.games>=9)}</div></div>`:`<div class="rw"><span class="gr">مجموعة 6<div class="sm">تغيّرها من الإعدادات</div></span></div>`}
    <div class="rw"><span class="gr">الملاعب</span><div class="stp"><b>${c}</b>${pillBtns('courts',c<=1,c>=maxC)}</div></div>
    <div class="rw"><span class="gr">الجولات</span><div class="stp"><b>${R}</b>${pillBtns('rounds',R<=1,R>=30)}</div></div>
    <div class="rw"><span class="gr">مدة الحجز</span><div class="seg">${[60,90,120].map(v=>`<button data-bk="${v}" aria-pressed="${v===cfg.booking}">${v} د</button>`).join('')}</div></div>
  </div>
  ${ok?`<div class="sh"><span>الخلاصة</span></div>
  <div class="stats">
    <div class="stat"><b>${pl.eq?pl.lo:pl.lo+'–'+pl.hi}</b><span>مباريات لكل ${fixed?'فريق':'لاعب'}</span></div>
    <div class="stat"><b>${Math.max(0,n-4*c)}</b><span>يرتاحون كل جولة</span></div>
    <div class="stat"><b class="${est>cfg.booking?'warn':''}">~${est} د</b><span>الوقت المتوقع</span></div>
  </div>
  ${est>cfg.booking?`<div class="grp" style="margin-top:10px"><div class="rw"><span class="gr warn" style="font-size:15px">الوقت ما يكفي للحجز${cfg.count==='set'?'<div class="sm">المجموعة الكاملة تاخذ تقريباً 30 إلى 45 دقيقة</div>':''}</span><button class="lnk" id="fit">${cfg.count==='pts'?'اضبطها تلقائياً':'قلّل الجولات'}</button></div>${cfg.count==='set'?'<div class="rw"><span class="gr" style="font-size:15px">أو العبوا أشواط أقصر</span><button class="lnk" id="tofour">أول من يوصل 4</button></div>':''}</div>`:''}
  ${!pl.eq?`<p class="foot">بهذا العدد من الجولات ما يتساوى عدد المباريات${fixed?'':'، والترتيب يكون بالمعدل'}.</p>`:''}`
  :`<p class="foot">${!n?'اضغط على أسماء الحاضرين.':n<4?'اختر 4 لاعبين على الأقل.':'الفرق الثابتة تحتاج عدد لاعبين زوجي.'}</p>`}
  <div style="margin-top:22px"><button class="btn pri" id="go" ${ok?'':'disabled'}>${fixed?'كوّن الفرق':'ابدأ'}</button></div>`;
  cfg._c=c;cfg._R=R;
}

function scoreBtns(s,ri,mi,ti){const k=ri+'_'+mi,sc=drafts[k]||s.scores[k],v=sc&&sc[ti]!=null&&sc[ti]!==''?sc[ti]:null,o=sc?sc[1-ti]:null;
  const cls=v==null?'':(o!=null&&v>o?'win':'v');return `<button class="sc ${cls}" data-pick="${k}" data-i="${ti}" aria-label="نقاط الفريق">${v==null?'—':esc(v)}</button>`}
const LDB='<i class="ldb" aria-hidden="true"></i>'; // كورة الانتظار
const wnS=(s,ri,mi,ti)=>{const x=drafts[ri+'_'+mi]||s.scores[ri+'_'+mi];return x&&x[0]!=null&&x[1]!=null&&x[0]!==''&&x[1]!==''&&+x[ti]>+x[1-ti]?' wn':''};
const rkey=o=>esc(o.team?tkey(o.team):o.id);
const side=(s,t,ri,n)=>t.map(id=>{const sb=subOf(s,ri,id),v=sb?subGot(sb,n):null;return sb?`<span class="sbn">${esc(sb.n)}<i class="stx">بدل ${esc(nm(s,id))}${v!=null?' · له '+v:''}</i></span>`:`<span>${esc(nm(s,id))}</span>`}).join('');
function matchHTML(s,ri){const r=s.schedule[ri],pt=(mi,ti)=>{const x=drafts[ri+'_'+mi]||s.scores[ri+'_'+mi];return x?x[ti]:null};return r.m.map((m,mi)=>`<div class="mt"><div class="ct">ملعب ${mi+1}</div>
  <div class="duel"><div class="side${wnS(s,ri,mi,0)}"><div class="nmz">${side(s,m[0],ri,pt(mi,0))}</div>${scoreBtns(s,ri,mi,0)}</div><div class="vsx">ضد</div><div class="side${wnS(s,ri,mi,1)}"><div class="nmz">${side(s,m[1],ri,pt(mi,1))}</div>${scoreBtns(s,ri,mi,1)}</div></div>${inStrip(s,ri,mi)}</div>`).join('')+(r.rest.length?`<div class="rest">راحة: ${r.rest.map(id=>esc(nm(s,id))).join('، ')}</div>`:'')}
/* ترتيب مختصر تحت تقدم الجولة: الآيباد والماك بس (app.css يخفيه بالجوال) */
function sideRank(s){const {arr,eq}=rankFor(s),any=arr.some(o=>o.mp);
  return `<div class="sh srank"><span>الترتيب</span>${any?`<span>${arr[0].team?'فوز':eq?unitW(fmtOf(s),2):'معدل'}</span>`:''}</div><div class="grp srank rkl">${any?arr.map((o,i)=>`<div class="rw" data-k="${rkey(o)}"><span class="rk ${i<2&&o.mp?'k'+(i+1):''}">${i+1}</span><span class="gr">${enb(s,o)}</span><b class="big" data-n>${o.team?o.w:eq?o.pts:o.avg.toFixed(1)}</b></div>`).join(''):'<div class="pend">يطلع بعد ما تحفظ أول جولة.</div>'}</div>`}
function rPlay(){
  const s=active();if(!s){if(GUEST){$('#v-play').innerHTML=syBar()+'<div class="grp"><div class="pend">خلصت البطولة. شوف «الترتيب».</div></div>';return}return rSetup()}
  const R=total(s),dc=doneCount(s),cur=curRound(s),tp=tips(s);
  const T=isT(s);
  let h=viewSeg(0)+`<div class="sh"><span>${T?esc(s.name||'بطولة')+' · '+s.points+' نقطة':fmtDate(sDay(s))+' · '+esc(fmtLabel(s))}</span><span class="shb">${T?'<button id="subbtn">بديل لاعب</button>':s.mode==='fixed'?'':`<button id="editp">الحاضرين (${act(s).length})</button>`}</span></div>
  ${syBar()}<div class="grp"><div style="padding:12px 16px"><div style="display:flex;justify-content:space-between"><b>${dc>=R?'خلصت الجولات':'الجولة '+((cur>=0?cur:dc)+1)+' من '+R}</b><span class="mute">${dc}/${R}</span></div><div class="prog segs">${Array.from({length:R},(_,i)=>`<i${i<s.schedule.length&&roundDone(s,i)?' class="on"':''}></i>`).join('')}</div></div>
  ${tp.map(x=>`<div class="rw"><span class="gr" style="font-size:15px">${esc(x)}</span></div>`).join('')}</div>${sideRank(s)}`;
  if(cur>=0){
    h+=`<div class="sh"><span>الجولة الحالية</span></div><div class="grp rnd" id="r${cur}">
    <div class="rhead"><h3>الجولة ${cur+1}</h3><div class="tmr" id="tmr" data-r="${cur}"><span class="tv"></span><button id="tgo">ابدأ</button></div></div>${s.clk||GUEST?'':'<p class="foot tonce">اضغط «ابدأ» مرة وحدة مع أول جولة. بعدها كل ما تحفظ جولة، ينحسب وقتها ويبدأ وقت اللي بعدها.</p>'}
    ${matchHTML(s,cur)}<div class="ract">${GUEST?`<p class="mute sm sygn">${VIEWC?'النتايج تتحدث تلقائياً':'سجّل نتيجة ملعبك وتوصل للمنظّم تلقائياً. حفظ الجولة من جواله.'}</p>`:`<button class="btn pri" data-save="${cur}">احفظ الجولة ${cur+1}</button>`}</div></div>`;
  }
  const rows=(list,label)=>list.length?`<div class="sh"><span>${label}</span></div><div class="grp">${list.map(ri=>{const done=roundDone(s,ri),open=openR.has(ri);
    return `<div class="rnd" id="r${ri}"><button class="rw" style="width:100%;text-align:start" data-tog="${ri}"><span class="gr"><b>الجولة ${ri+1}</b> ${done?`<span class="mini">· ${s.schedule[ri].m.map((m,mi)=>esc(s.scores[ri+'_'+mi].join('–'))).join(' · ')}</span>`:''}</span>${done?'<span class="ok">✓</span>':''}<span class="chev">${open?'⌃':'⌄'}</span></button>
    ${open?matchHTML(s,ri)+(done?`<div class="ract"><button class="btn sec" data-save="${ri}">حفظ التعديل</button></div>`:`<div class="ract"><button class="btn sec" data-save="${ri}">احفظ الجولة ${ri+1}</button>${s.fmt==='mex'?'':`<button class="btn sec" data-focus="${ri}">خلّها الجولة الحالية</button>`}</div>`):''}</div>`}).join('')}</div>`:'';
  const doneL=[],nextL=[];s.schedule.forEach((r,ri)=>{if(ri===cur)return;roundDone(s,ri)?doneL.push(ri):nextL.push(ri)});
  h+=rows(nextL,'الجولات الجاية');
  if(s.fmt==='mex'&&s.schedule.length<R)h+=`${nextL.length?'':'<div class="sh"><span>الجولات الجاية</span></div>'}<div class="grp"><div class="pend">${R-s.schedule.length} جولات باقية، كل جولة تتركب حسب الترتيب بعد ما تحفظ اللي قبلها.</div></div>`;
  h+=rows(doneL,'جولات انلعبت (اضغط للتعديل)');
  if(!GUEST){const w=T?'البطولة':'الجلسة',on=x=>x&&x.sid===s.id;h+=`<div class="sact"><div>${SYB()?`<button class="btn sec${on(SY)?' syon':''}" id="sybtn">${on(SY)?'مربوط':'ربط جوال'}</button><button class="btn sec${on(VW)?' syon':''}" id="vwbtn">رابط العرض</button>`:''}<button class="btn sec" id="smenu">خيارات</button></div>
  <div><button class="btn dng" id="cancel"${T?` data-hold="إلغاء ${w}"`:''}>إلغاء ${w}</button><button class="btn ${dc>=R?'pri':'sec'}" id="finish">إنهاء ${w}</button></div></div>`}
  $('#v-play').innerHTML=h;tPaint();
}

const nb=(s,id)=>`<button class="nmb" data-prof="${esc(id)}">${esc(nm(s,id))}</button>`;
const enb=(s,o)=>o.team?o.team.map(id=>nb(s,id)).join(' + '):nb(s,o.id);
const evalue=(s,o,eq)=>o.team?`${o.w} فوز · ${o.pts} ${unitW(fmtOf(s),o.pts)}`:eq?`${o.pts} ${unitW(fmtOf(s),o.pts)}`:o.avg.toFixed(1)+' معدل';
function podium(s,arr,eq){const t=arr.slice(0,3);if(!t[0]||!t[0].mp)return '';
  const pz=r=>isT(s)&&s.prizes&&s.prizes[r-1]?`<div class="prz">${esc(s.prizes[r-1])}</div>`:'';
  const col=(o,r)=>o?`<div class="r${r}"><div class="n" style="white-space:normal;line-height:1.25">${enb(s,o)}</div><div class="p">${evalue(s,o,eq)}</div>${pz(r)}<div class="blk">${r}</div></div>`:'<div></div>';
  return `<div class="grp"><div class="pod">${col(t[1],2)}${col(t[0],1)}${col(t[2],3)}</div></div>`}
function tableRows(s,arr,eq){const f=fmtOf(s);return `<div class="grp rkl">${arr.map((o,i)=>`<div class="rw" data-k="${rkey(o)}"><span class="rk ${i<2&&o.mp?'k'+(i+1):''}">${i+1}</span><span class="gr">${enb(s,o)}${o.out?'<span class="tag out">انسحب</span>':o.ab?`<span class="tag">بديل ${o.ab>1?o.ab+' جولات':'جولة'}</span>`:''}<div class="sm">${o.mp} مباريات · ${o.w}-${o.d}-${o.l} · ${o.diff>0?'+':''}${o.diff}${o.team?` · ${o.pts} ${unitW(f,o.pts)}`:''}</div></span><span style="text-align:end"><div class="big" data-n>${o.team?o.w:eq?o.pts:o.avg.toFixed(1)}</div><div class="sm">${o.team?'فوز':eq?unitW(f,o.pts):'معدل'}</div></span></div>`).join('')}</div>
  <p class="foot">ف-ت-خ: فوز-تعادل-خسارة · الرقم بعدها فارق ${f.count==='pts'?'النقاط':'الأشواط'}${arr[0]&&arr[0].team?' · الترتيب بالفوز ثم الفارق':''} ${isT(s)?' · التعادل يُكسر بالانتصارات ثم المواجهة المباشرة، وعلى المراكز اللي لها جوايز بنقطة حاسمة':''} · اضغط الاسم لملف اللاعب</p>`}
function rBoard(){
  const s=active()||sessions[0];
  if(!s){$('#v-board').innerHTML='<p class="mute" style="margin:24px 4px">ما فيه جلسات بعد.</p>';return}
  const {arr,eq}=rankFor(s);
  $('#v-board').innerHTML=(s.done?'':viewSeg(1))+`<div class="sh"><span>${isT(s)?esc(s.name||'بطولة'):s.done?'آخر جلسة':'الجلسة الحالية'} · ${fmtDate(sDay(s))} · ${doneCount(s)}/${total(s)} جولات</span></div>
  ${podium(s,arr,eq)}${whyFirst(s)}<div style="height:10px"></div>${tableRows(s,arr,eq)}${clkHTML(s)}
  <div style="margin-top:16px">${s.done?`<button class="btn pri" data-tposts="${esc(s.id)}">${isT(s)?'صور البطولة':'صور الجلسة'}</button>`:''}<button class="btn sec" id="share">مشاركة الترتيب</button></div>
  ${sample?'<div class="sh"><span>تحليل Claude</span></div><div class="grp"><div class="rw"><button class="lnk" id="askai">اطلب اقتراحات للجلسة</button></div><div class="ai" id="ai" hidden></div></div>':''}`;
}

function league(filter){
  const done=sessions.filter(s=>s.done&&!isT(s)&&filter(s));if(!done.length)return null;
  const t={};done.forEach(s=>{const {arr}=standings(s);arr.forEach((o,i)=>{if(!o.smp)return;const x=t[o.id]=t[o.id]||{id:o.id,name:nm(s,o.id),share:0,mp:0,w:0,first:0};x.share+=o.sh;x.mp+=o.smp;x.w+=o.w;if(i===0)x.first++})});
  return{arr:Object.values(t).sort((a,b)=>b.share/b.mp-a.share/a.mp),n:done.length};
}
function leagueHTML(){
  const done=sessions.filter(s=>s.done&&!isT(s));if(!done.length)return '';
  const months=[...new Set(done.map(s=>monthKey(s.created)))].sort().reverse().slice(0,3),curM=monthKey(Date.now());
  if(histMonth==null)histMonth=months.includes(curM)?curM:'all';
  if(histMonth!=='all'&&!months.includes(histMonth))histMonth='all';
  const L=league(s=>histMonth==='all'||monthKey(s.created)===histMonth);
  const champ=histMonth!=='all'&&L.arr[0]?`<div class="rw"><span class="gr">${histMonth===curM?'المتصدر حتى الآن':'بطل الشهر'}</span><b>${esc(L.arr[0].name)}</b></div>`:'';
  return `<div class="sh"><span>الدوري</span></div>
  <div class="seg wide" style="grid-template-columns:repeat(${months.length+1},minmax(0,1fr));width:100%">${months.map(k=>`<button data-month="${k}" aria-pressed="${histMonth===k}">${esc(monthName(k).split(' ')[0])}</button>`).join('')}<button data-month="all" aria-pressed="${histMonth==='all'}">الكل</button></div>
  <div class="grp" style="margin-top:8px">${champ}${L.arr.map((x,i)=>`<div class="rw"><span class="rk ${i<2?'k'+(i+1):''}">${i+1}</span><span class="gr"><button class="nmb" data-prof="${esc(x.id)}">${esc(x.name)}</button><div class="sm">${x.mp} مباريات · ${x.w} فوز${x.first?` · الأول ${x.first===1?'مرة':x.first===2?'مرتين':x.first+' مرات'}`:''}</div></span><span class="big">${Math.round(x.share/x.mp*100)}%</span></div>`).join('')}</div>
  <p class="foot">${histMonth==='all'?'كل الجلسات':esc(monthName(histMonth))} · ${L.n} جلسات. النسبة = متوسط حصة اللاعب من نقاط المباراة.</p>`;
}
function tourStatsHTML(list){if(!list.length)return '';const asc=list.slice().sort((a,b)=>a.created-b.created),cnt={},nmO={};
  asc.forEach(s=>s.players.forEach(id=>{cnt[id]=(cnt[id]||0)+1;nmO[id]=nm(s,id)}));
  let rs=0,ps=0;const seen=new Set(),rows=[];
  asc.forEach((s,i)=>{const nw=s.players.filter(id=>!seen.has(id)).length;let ret=0,prev=0;if(i){const pv=new Set(asc[i-1].players);ret=s.players.filter(id=>pv.has(id)).length;prev=pv.size;rs+=ret;ps+=prev}s.players.forEach(id=>seen.add(id));rows.push({s,ret,prev,nw})});
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,5);
  return `<div class="sh"><span>الحضور والعودة</span></div>
  <div class="kv"><div><b>${asc.length}</b><span>بطولات</span></div><div><b>${seen.size}</b><span>لاعب مختلف</span></div><div><b>${ps?Math.round(rs/ps*100)+'%':'—'}</b><span>رجعوا للي بعدها</span></div></div>
  ${asc.length>1?`<div class="grp" style="margin-top:8px">${rows.slice(1).reverse().slice(0,6).map(x=>`<div class="rw"><span class="gr">${esc(x.s.name||'بطولة')}<div class="sm">${esc(fmtDate(sDay(x.s),{day:'numeric',month:'long'}))} · ${x.s.players.length} لاعبين</div></span><span class="sm" style="text-align:end">رجع ${x.ret} من ${x.prev}${x.nw?`<br>${x.nw} ${x.nw===1?'جديد':'جدد'}`:''}</span></div>`).join('')}</div>`:''}
  <div class="sh"><span>الأكثر حضوراً</span></div><div class="grp">${top.map((id,i)=>`<div class="rw"><span class="rk ${i<2?'k'+(i+1):''}">${i+1}</span><span class="gr"><button class="nmb" data-prof="${esc(id)}">${esc(nmO[id])}</button></span><b>${cnt[id]} ${cnt[id]===1?'بطولة':cnt[id]===2?'بطولتين':'بطولات'}</b></div>`).join('')}</div>`}
function tourTable(){const T=sessions.filter(s=>s.done&&isT(s)).sort((a,b)=>a.created-b.created);
  const ymd=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const L=[['البطولة','التاريخ','عدد اللاعبين','المركز','اللاعب','المباريات','النقاط','فوز','تعادل','خسارة','الفارق','ملاحظة']];
  T.forEach(s=>{const {arr}=standings(s);arr.forEach((o,i)=>L.push([s.name||'بطولة',ymd(sDay(s)),s.players.length,i+1,nm(s,o.id),o.mp,o.pts,o.w,o.d,o.l,o.diff,o.out?'انسحب':o.ab?'بديل '+o.ab:'']))});
  return{L,name:`padel-tournaments-${ymd(Date.now())}.csv`}}
function exportTours(){const {L,name}=tourTable();const q=v=>{v=String(v??'');return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const txt=L.map(r=>r.map(q).join(',')).join('\r\n'),blob=new Blob(['\ufeff'+txt],{type:'text/csv;charset=utf-8'});
  try{const file=new File([blob],name,{type:'text/csv'});
    if(navigator.canShare&&navigator.canShare({files:[file]})&&/iP(hone|ad|od)/.test(navigator.userAgent)){navigator.share({files:[file]}).catch(()=>{});return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast('انحفظ الملف')}
  catch(e){copyAny(L.map(r=>r.join('\t')).join('\n'),'انسخ الجدول')}}
const histS=()=>allSessions.filter(s=>s.done&&groups.some(g=>g.id===(s.gid||'g1'))).sort((a,b)=>b.created-a.created);
const cntT=n=>n===1?'بطولة وحدة':n===2?'بطولتين':n<11?n+' بطولات':n+' بطولة';
function histCard(s,top){const {arr,eq}=rankFor(s),T=isT(s),w=T&&arr.find(o=>o.mp&&!o.out),g=groups.find(x=>x.id===(s.gid||'g1'));
  const body=T?`<div class="d"><b>${esc(s.name||'بطولة')}</b><span class="chev">‹</span></div><div class="sm">${fmtDate(sDay(s),{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>
    ${w?`<div class="wnr">🏆 ${esc(ename(s,w))} <span class="sm">${evalue(s,w,eq)}</span></div>`:''}
    <div class="hmeta"><span>${s.players.length} لاعبين</span><span>${doneCount(s)} جولات</span><span>${s.points} نقطة</span></div>`
  :`<div class="d"><b>${fmtDate(sDay(s))}${histF==='all'?' · '+esc(g.name):''}</b><span class="chev">‹</span></div>
    <div class="top3">${arr.slice(0,3).filter(o=>o.mp).map((o,i)=>`<span><i class="rk ${i<2?'k'+(i+1):''}" style="font-style:normal">${i+1}</i>${esc(ename(s,o))}</span>`).join('')}</div>
    <div class="hmeta"><span>${s.players.length} لاعبين</span><span>${doneCount(s)} جولات</span><span>${esc(fmtLabel(s))}</span></div>`;
  return top?`<div class="hc htop"><button data-hopen="${esc(s.id)}">${body}</button><div class="two"><button class="btn pri" data-tposts="${esc(s.id)}">الصور والبوستات</button><button class="btn sec" data-hopen="${esc(s.id)}">الترتيب</button></div></div>`:`<button class="hc" data-hopen="${esc(s.id)}">${body}</button>`}
/* السجل: كل البطولات والجلسات من كل الجماعات، مهما كانت الجماعة المختارة في «اللعب» */
function rHist(){
  const done=histS(),tours=done.filter(isT);
  if(histOpen==='stats'){if(tours.length){$('#v-hist').innerHTML=`<button class="back" data-hback="1">‹ السجل</button>`+tourStatsHTML(tours)+`<div class="sh"><span>تصدير</span></div><div class="two"><button class="btn sec" id="tcsv">ملف CSV</button><button class="btn sec" id="tcopy">نسخ الجدول</button></div><p class="foot">كل البطولات بترتيب كل لاعب، يفتح في Excel أو Google Sheets.</p>`;return}histOpen=null}
  if(histOpen){const s=done.find(x=>x.id===histOpen);if(s){const {arr,eq}=rankFor(s);
    $('#v-hist').innerHTML=`<button class="back" data-hback="1">‹ السجل</button>
    <div class="sh"><span>${isT(s)?esc(s.name||'بطولة')+' · ':''}${fmtDate(sDay(s),{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${s.players.length} لاعبين · ${esc(fmtLabel(s))}</span></div>
    ${podium(s,arr,eq)}${whyFirst(s)}<div class="two hact"><button class="btn pri" data-tposts="${esc(s.id)}">${isT(s)?'صور البطولة':'صور الجلسة'}</button><button class="btn sec" data-sharei="${esc(s.id)}">مشاركة الترتيب</button></div>${tableRows(s,arr,eq)}${clkHTML(s)}
    <div class="sh"><span>نتائج الجولات</span></div><div class="grp">${s.schedule.map((r,ri)=>r.m.map((m,mi)=>{const sc=s.scores[ri+'_'+mi];return sc?`<div class="rw"><span class="sm" style="width:2.2em">ج${ri+1}</span><span class="gr" style="font-size:15px">${teamR(s,m[0],ri,sc[0])} <b>${sc[0]}–${sc[1]}</b> ${teamR(s,m[1],ri,sc[1])}</span></div>`:''}).join('')).join('')}</div>
    <div style="margin-top:20px"><button class="btn dng" data-rm="${esc(s.id)}">حذف الجلسة</button></div>`;return}histOpen=null}
  if(!done.length){$('#v-hist').innerHTML='<p class="mute" style="margin:24px 4px">ما فيه جلسات منتهية بعد. لما تنهي بطولة أو جلسة تظهر هنا مع صورها.</p>';return}
  const fr=groups.filter(g=>done.some(s=>!isT(s)&&(s.gid||'g1')===g.id)),F=[['all','الكل']].concat(tours.length?[['tour','البطولات']]:[],fr.map(g=>[g.id,g.name]));
  if(!F.some(x=>x[0]===histF))histF='all';
  const list=histF==='all'?done:histF==='tour'?tours:done.filter(s=>!isT(s)&&(s.gid||'g1')===histF),last=histF==='all'||histF==='tour'?tours[0]:null,rest=list.filter(s=>s!==last);
  $('#v-hist').innerHTML=(F.length>2?`<div class="fl noswipe" role="group" aria-label="تصفية السجل">${F.map(([k,l])=>`<button data-hk="${esc(k)}" aria-pressed="${histF===k}">${esc(l)}</button>`).join('')}</div>`:'')+
    (last?`<div class="sh"><span>آخر بطولة</span></div>${histCard(last,true)}`:'')+
    (last||histF==='all'?'':inGroup(histF,leagueHTML))+
    (rest.length?`<div class="sh"><span>${last?'قبلها':'الجلسات'}</span></div>${rest.map(s=>histCard(s)).join('')}`:'')+
    (last?`<div class="grp" style="margin-top:14px"><button class="rw orow" data-hopen="stats"><span class="gr">إحصائيات البطولات<div class="sm">الحضور والعودة، والأكثر حضورًا، وملف CSV</div></span><span class="chev">‹</span></button></div>`:'')}
/* ---------- اللاعبين: الطلبات الجديدة، ثم كل لاعب في الجماعة بمستواه ونتايجه ---------- */
let pplF='all',pplQ='',lvMore=false;
const lvOf=p=>p.lv&&LVQ.ok(p.lv.a)?LVQ.level(p.lv.a):'';
function pplStats(){const M={},T=isTourG(grp());sessions.forEach(s=>{if(!s.done||isT(s)!==T)return;const f=rankFor(s).arr;f.forEach((o,i)=>{if(!o.mp)return;(o.team||[o.id]).forEach(id=>{const x=M[id]=M[id]||{n:0,best:99};x.n++;x.best=Math.min(x.best,i+1)})})});return M}
const pplHome=()=>tourG()||grp();
function pplRows(){const T=isTourG(grp()),S=pplStats(),L=T?regOf().list:[],cap=regCap(),V=T?vouchers().filter(v=>v.ok):[],q=lvKey(pplQ);
  const lv=[...new Set(roster.map(lvOf).filter(Boolean))].sort((a,b)=>LVO.indexOf(a)-LVO.indexOf(b)),F=[['all','الكل '+roster.length]].concat(L.length?[['reg','مسجل للجاية '+L.length]]:[],V.length?[['free','مقعد مجاني '+V.length]]:[],lv.map(x=>['l'+x,x]));
  if(!F.some(x=>x[0]===pplF))pplF='all';
  const A=roster.filter(p=>(!q||lvKey(p.name).includes(q))&&(pplF==='all'||(pplF==='reg'?L.some(e=>e.id===p.id):pplF==='free'?V.some(v=>v.pid===p.id):'l'+lvOf(p)===pplF))).sort((a,b)=>((S[b.id]||{n:0}).n-(S[a.id]||{n:0}).n)||a.name.localeCompare(b.name,'ar'));
  const row=p=>{const x=S[p.id],l=lvOf(p),i=L.findIndex(e=>e.id===p.id),v=V.find(z=>z.pid===p.id);
    const sub=pplF==='free'&&v?`${v.rank===2?'الثاني':'الثالث'} في ${v.from.name||'بطولة'} · باقي ${cntT(v.left)}`:[x?`${T?cntT(x.n):x.n===1?'جلسة وحدة':x.n===2?'جلستين':x.n+' جلسات'} · أفضل مركز ${x.best}`:T?'ما لعب بطولة بعد':'ما لعب بعد',v?'له مقعد مجاني':''].filter(Boolean).join(' · ');
    return `<div class="rw pl"><button class="gr" data-prof="${esc(p.id)}"><span class="lvl${l?'':' no'}"><bdi>${l||'؟'}</bdi></span><span class="gr"><b>${esc(p.name)}</b><span class="sm">${esc(sub)}</span></span></button>${T?i<0?`<button class="paid on" data-rgadd="${esc(p.id)}" aria-label="سجّل ${esc(p.name)} في البطولة الجاية">سجّله</button>`:`<button class="paid plok" data-rgdel="${esc(p.id)}" aria-label="شيل ${esc(p.name)} من البطولة الجاية">${i<cap?'مسجل':'انتظار'} ✕</button>`:''}<button class="wab${p.phone?'':' nop'}" data-rgwa="${esc(p.id)}" aria-label="واتساب ${esc(p.name)}">${p.phone?'واتساب':'+ رقم'}</button></div>`};
  return (F.length>1?`<div class="fl noswipe" role="group" aria-label="تصفية اللاعبين">${F.map(([k,l])=>`<button data-plf="${k}" aria-pressed="${pplF===k}"><bdi>${l}</bdi></button>`).join('')}</div>`:'')+
    `<div class="grp">${A.map(row).join('')||`<div class="pend">${roster.length?'ما فيه لاعب بهذا الاسم أو التصفية.':'ما فيه لاعبين بعد. أضف أول لاعب من فوق.'}</div>`}</div>`}
const LVO=['D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+'];
function rPpl(){ctTick();const T=isTourG(grp()),H=pplHome(),home=grp()===H,G=PARTNER?[]:groups,n=lqList().length;
  $('#v-ppl').innerHTML=(G.length>1?`<div class="fl noswipe" role="group" aria-label="الجماعة">${G.slice().sort((a,b)=>isTourG(b)-isTourG(a)).map(g=>`<button data-plg="${esc(g.id)}" aria-pressed="${g.id===gid}">${esc(g.name)}</button>`).join('')}</div>`:'')+
  (home&&n?`<div class="sh"><span>طلبات جديدة (${n})</span></div>${lqHTML()}`:'')+(home?lqWarn():'')+
  `<div class="sh"><span>اللاعبين (${roster.length})</span><button id="ppladd">+ لاعب جديد</button></div>${addOpen?'<form class="addf pladd" id="addf"><input id="newn" placeholder="اسم اللاعب" maxlength="30" aria-label="اسم اللاعب" enterkeyhint="done"><button>أضف</button></form>':''}
  ${roster.length>7?`<input class="srch" id="pplq" type="search" placeholder="بحث بالاسم" aria-label="بحث بالاسم" value="${esc(pplQ)}" enterkeyhint="search" autocomplete="off">`:''}<div id="ppll">${pplRows()}</div>
  ${home?`<details class="ppmore" id="lvmore" ${lvMore?'open':''}><summary>رابط أسئلة المستوى${CTS&&CTS.all[0]?` · فتحوه ${CTS.all[0].toLocaleString('en-US')}`:''}</summary>${ctHTML()}<div class="grp">${lvBox()?'':`<button class="rw orow" id="lvon"><span class="gr">شغّل استقبال الطلبات<div class="sm">اللاعب يضغط «أرسل»، ويطلع لك طلبه هنا بدون نسخ ولصق</div></span><span class="chev">‹</span></button>`}<button class="rw orow" id="lvlink"><span class="gr">انسخ رابط الأسئلة</span></button><button class="rw orow" id="lvpaste"><span class="gr">الصق رسالة لاعب<div class="sm">يطلع مستواه وتنحفظ إجاباته في ملفه</div></span><span class="chev">‹</span></button>${PUSH.row()}${lvBox()?`<button class="rw orow" id="lvstop"><span class="gr">وقّف الاستقبال أو غيّر الرابط</span><span class="chev">‹</span></button>`:''}</div></details>`:''}`}
document.addEventListener('toggle',e=>{if(e.target.id==='lvmore')lvMore=e.target.open},true);
document.addEventListener('input',e=>{if(e.target.id!=='pplq')return;pplQ=e.target.value;$('#ppll').innerHTML=pplRows()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.plg){toGroup(d.plg);pplF='all';pplQ='';addOpen=false;render();return}
  if(d.plf){pplF=d.plf;$('#ppll').innerHTML=pplRows();return}
  if(b.id==='ppladd'){addOpen=true;render();const i=$('#newn');i&&i.focus();return}
  if(d.pfed!=null){const x=$('#pfedit');x.hidden=!x.hidden;if(!x.hidden)x.querySelector('input').focus()}});
/* أزرار ملف اللاعب، وتعديل اسمه وحذفه */
function pfActs(id){const p=roster.find(x=>x.id===id);if(GUEST||!p)return '';const T=isTourG(grp()),on=T&&regOf().list.some(x=>x.id===id),v=T&&freeFor(id);
  return `<div class="qa" data-pf="${esc(id)}">${T?`${on?`<button class="btn dng" data-rgdel="${esc(id)}">شيله من الجاية</button>`:`<button class="btn pri" data-rgadd="${esc(id)}">سجّله للجاية</button>`}`:''}<button class="btn sec" data-rgwa="${esc(id)}">${p.phone?'واتساب':'+ رقم'}</button><button class="btn sec" data-pfed="1">تعديل</button></div>
  <div class="grp" id="pfedit" hidden><div class="rw" data-row="${esc(id)}"><form class="gr pfn" data-renf="${esc(id)}"><input value="${esc(p.name)}" maxlength="30" aria-label="اسم اللاعب"><button class="lnk">حفظ</button></form><button class="lnk" style="color:var(--red)" data-del="${esc(id)}">حذف</button></div></div>
  ${v?`<p class="foot" style="text-align:center">له مقعد مجاني، باقي ${cntT(v.left)}</p>`:''}`}
const pfRefresh=()=>{const x=$('#sheetbg').classList.contains('on')&&$('#sheet [data-pf]');if(x)roster.some(p=>p.id===x.dataset.pf)?profile(x.dataset.pf):closeSheet()};

/* ---------- player profile ---------- */
function profile(id){
  const all=sessions.filter(s=>s.players.includes(id));
  let mp=0,w=0,d=0,l=0,share=0,firsts=0;const mates={},foes={},trend=[];let name=(roster.find(p=>p.id===id)||{}).name;
  all.slice().reverse().forEach(s=>{if(!name)name=nm(s,id);let sp=0,sm=0;
    s.schedule.forEach((r,ri)=>r.m.forEach((m,mi)=>{const sc=s.scores[ri+'_'+mi];if(!sc)return;const ti=m[0].includes(id)?0:m[1].includes(id)?1:-1;if(ti<0||subOf(s,ri,id))return;
      const my=sc[ti],ot=sc[1-ti],res=my>ot?'w':my<ot?'l':'d';mp++;res==='w'?w++:res==='l'?l++:d++;const shr=(my+ot)?my/(my+ot):.5;share+=shr;sp+=shr;sm++;
      const mate=m[ti].find(x=>x!==id);if(!subOf(s,ri,mate)){const M=mates[mate]=mates[mate]||{n:0,w:0,name:nm(s,mate)};M.n++;if(res==='w')M.w++}
      m[1-ti].forEach(f=>{if(subOf(s,ri,f))return;const F=foes[f]=foes[f]||{n:0,l:0,name:nm(s,f)};F.n++;if(res==='l')F.l++})}));
    if(sm)trend.push({d:s.created,v:sp/sm});if(s.done){const a=rankFor(s).arr;if(a[0]&&a[0].mp&&(a[0].team?a[0].team.includes(id):a[0].id===id))firsts++}});
  const best=Object.values(mates).filter(x=>x.n>=2).sort((a,b)=>b.w/b.n-a.w/a.n||b.n-a.n)[0];
  const nem=Object.values(foes).filter(x=>x.n>=2&&x.l>0).sort((a,b)=>b.l/b.n-a.l/a.n||b.l-a.l)[0];
  const TT=all.filter(s=>s.done&&isT(s));let tblk='';if(TT.length){const rk=TT.map(s=>{const a=standings(s).arr,i=a.findIndex(o=>o.id===id);return{r:i+1,p:i>=0?a[i].pts:0,s}});
    tblk=`<div class="sh"><span>البطولات</span></div><div class="kv"><div><b>${TT.length}</b><span>حضر</span></div><div><b>${Math.min(...rk.map(x=>x.r))}</b><span>أفضل مركز</span></div><div><b>${Math.round(rk.reduce((x,y)=>x+y.p,0)/rk.length)}</b><span>متوسط النقاط</span></div></div><div class="grp" style="margin-top:8px">${rk.slice(0,3).map(x=>`<div class="rw"><span class="gr">${esc(fmtDate(sDay(x.s),{day:'numeric',month:'long'}))}</span><b>${x.r?`المركز ${x.r} · ${x.p} نقطة`:'انسحب'}</b></div>`).join('')}</div>`}
  const tr=trend.slice(-8),max=Math.max(.6,...tr.map(x=>x.v)),mn=Math.min(.3,...tr.map(x=>x.v))-.05;
  openSheet(`<h4 style="font-size:22px">${esc(name||'لاعب')}</h4><p>${all.length} جلسات${firsts?` · الأول ${firsts===1?'مرة':firsts===2?'مرتين':firsts+' مرات'}`:''}</p>
  ${pfActs(id)}${lvProf(id)}
  ${mp?`<div class="sh"><span>نتايجه</span></div><div class="kv"><div><b>${mp}</b><span>مباريات</span></div><div><b>${Math.round(w/mp*100)}%</b><span>نسبة الفوز</span></div><div><b>${Math.round(share/mp*100)}%</b><span>حصته من النقاط</span></div></div>
  <div class="sh"><span>تفاصيل</span></div><div class="grp">
   <div class="rw"><span class="gr">فوز · تعادل · خسارة</span><b>${w} · ${d} · ${l}</b></div>
   <div class="rw"><span class="gr">أفضل زميل</span><b>${best?`${esc(best.name)} <span class="sm">(${best.w} من ${best.n})</span>`:'<span class="sm">بيانات قليلة</span>'}</b></div>
   <div class="rw"><span class="gr">أكثر خصم يغلبه</span><b>${nem?`${esc(nem.name)} <span class="sm">(${nem.l} من ${nem.n})</span>`:'<span class="sm">ما فيه</span>'}</b></div></div>
  ${tr.length>1?`<div class="sh"><span>المستوى في آخر ${tr.length} جلسات (حصته من النقاط)</span></div><div class="grp"><div class="bars">${tr.map(x=>`<div><span>${Math.round(x.v*100)}</span><i style="height:${Math.max(6,(x.v-mn)/(max-mn)*56)}px"></i>${esc(fmtDate(x.d,{day:'numeric',month:'numeric'}))}</div>`).join('')}</div></div>`:''}`
  :'<p class="mute" style="text-align:center;margin:20px 0">ما لعب أي مباراة مسجلة بعد.</p>'}
  ${tblk}
  <div style="margin-top:16px"><button class="btn sec" data-close="1">تم</button></div>`);
}

/* ---------- share image ---------- */
async function makeImage(s,fmt){
  try{await Promise.all([document.fonts.load('700 40px "Thmanyah Sans"'),document.fonts.load('400 30px "Thmanyah Sans"')])}catch(e){}
  const story=fmt==='story',W=1080,{arr,eq}=rankFor(s),list=arr.filter(o=>o.mp),top=list.slice(0,3),rows=list.slice(3);
  const br=(groups.find(g=>g.id===(s.gid||gid))||grp()||{}).brand||{},bname=(br.name||'').trim(),line=bname?brandLine(br):'';
  const BG=bname?'#10263B':'#123f8c',AC=bname?'#CDEB4B':'#d9f23a',DK=BG;
  const y0=story?150:80,headH=y0+(story?250:215),c1h=story?250:200,c23h=story?220:170,topH=top.length?(c1h+(top.length>1?c23h+24:0)+40):0,footH=line?130:100;
  const rowsTop=headH+topH+(rows.length?60:0);let H=story?1920:1350;
  let rh=rows.length?Math.min(story?86:72,Math.floor((H-rowsTop-footH-10)/rows.length)):0;const minRh=story?40:46;
  if(rows.length&&rh<minRh){rh=minRh;H=Math.max(H,rowsTop+rows.length*rh+footH+10)}
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');const F=(w,z)=>`${w} ${z}px "Thmanyah Sans", system-ui, sans-serif`;
  const fit=(t,maxW,z,mn,w)=>{g.font=F(w||700,z);while(z>mn&&g.measureText(t).width>maxW){z-=2;g.font=F(w||700,z)}return z};
  const rr=(x,y,w,hh,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,hh,r);else g.rect(x,y,w,hh)};
  g.fillStyle=BG;g.fillRect(0,0,W,H);
  g.direction='rtl';g.textAlign='right';
  const dc=doneCount(s),R=total(s),fin=s.done||dc>=R;
  g.fillStyle=AC;g.beginPath();g.arc(W-94,y0,15,0,7);g.fill();
  g.font=F(700,38);g.fillStyle='#fff';g.fillText(bname||'بادل سوشل',W-124,y0+13);
  if(!fin&&dc){const tx=`بعد الجولة ${dc} من ${R}`;g.font=F(700,30);const tw=g.measureText(tx).width+44;g.fillStyle=AC;rr(80,y0-30,tw,58,29);g.fill();g.fillStyle=DK;g.textAlign='center';g.fillText(tx,80+tw/2,y0+10);g.textAlign='right'}
  {const tt=isT(s)?(s.name||'بطولة'):'الترتيب';fit(tt,W-160,story?84:74,40);g.fillStyle='#fff';g.fillText(tt,W-80,y0+(story?130:115))}
  g.font=F(400,32);g.fillStyle='rgba(255,255,255,.75)';g.fillText(`${fmtDate(sDay(s),{weekday:'long',day:'numeric',month:'long',year:'numeric'})} · ${list.length} ${s.mode==='fixed'?'فرق':'لاعبين'}`,W-80,y0+(story?190:170));
  const mainV=o=>o.team?o.w+' فوز':eq?`${o.pts} ${unitW(fmtOf(s),o.pts)}`:o.avg.toFixed(1)+' معدل';
  const dS=o=>(o.diff>0?'+':'')+o.diff,iso=t=>'\u2066'+t+'\u2069';
  const subL=o=>o.out?'انسحب':`${o.w} فوز · الفارق ${iso(dS(o))}`;
  let y=headH;
  if(top[0]){const o=top[0];g.fillStyle=AC;rr(80,y,W-160,c1h,28);g.fill();
    g.fillStyle=DK;g.beginPath();g.arc(W-80-c1h/2,y+c1h/2,story?62:54,0,7);g.fill();g.fillStyle=AC;g.textAlign='center';g.font=F(700,story?70:60);g.fillText('1',W-80-c1h/2,y+c1h/2+(story?24:21));
    g.textAlign='right';g.fillStyle=DK;const nx=W-80-c1h+10;fit(ename(s,o),nx-330,story?64:56,30);g.fillText(ename(s,o),nx,y+c1h/2-(story?8:4));
    g.font=F(400,story?32:28);g.fillText(subL(o),nx,y+c1h/2+(story?50:44));
    g.textAlign='left';g.font=F(700,story?64:54);g.fillText(eq||o.team?String(o.team?o.w:o.pts):o.avg.toFixed(1),120,y+c1h/2+(story?10:8));g.font=F(400,26);g.fillText(o.team?'فوز':eq?unitW(fmtOf(s),o.pts):'معدل',120,y+c1h/2+(story?50:44));g.textAlign='right';
    y+=c1h+24}
  const cw=(W-160-24)/2;
  [top[1],top[2]].forEach((o,i)=>{if(!o)return;const x=i===0?W-80-cw:80;g.fillStyle=i===0?'rgba(255,255,255,.16)':'rgba(255,255,255,.10)';rr(x,y,cw,c23h,24);g.fill();
    const r0=x+cw-28-(story?40:34);g.fillStyle='#fff';g.beginPath();g.arc(r0,y+(story?62:54),story?40:34,0,7);g.fill();g.fillStyle=DK;g.textAlign='center';g.font=F(700,story?44:38);g.fillText(String(i+2),r0,y+(story?78:68));
    g.textAlign='left';g.fillStyle='#fff';g.font=F(700,story?44:38);const vv=eq||o.team?String(o.team?o.w:o.pts):o.avg.toFixed(1);g.fillText(vv,x+28,y+(story?78:68));const vw=g.measureText(vv).width;
    g.textAlign='right';const nr=r0-(story?40:34)-16;fit(ename(s,o),nr-x-28-vw-20,story?42:36,22);g.fillStyle='#fff';g.fillText(ename(s,o),nr,y+(story?76:66));
    g.font=F(400,story?28:24);g.fillStyle='rgba(255,255,255,.75)';g.fillText(`${mainV(o)} · ${subL(o)}`,x+cw-28,y+c23h-(story?28:22))});
  if(top[1])y+=c23h+24;
  if(rows.length){y+=40;const cx=[140,270,400];g.font=F(400,24);g.fillStyle='rgba(255,255,255,.55)';g.textAlign='center';
    [eq||rows[0].team?(rows[0].team?'فوز':'النقاط'):'المعدل','فوز','الفارق'].forEach((t,i)=>{if(rows[0].team&&i===1)t='نقاط';g.fillText(t,cx[2-i],y)});g.textAlign='right';g.fillText('اللاعب',W-150,y);y+=20;
    const fz=Math.min(story?36:34,rh*.52);
    rows.forEach((o,i)=>{if(i%2===0){g.fillStyle='rgba(255,255,255,.06)';rr(70,y,W-140,rh-6,12);g.fill()}const ty=y+(rh-6)/2+fz*.36;
      g.fillStyle='rgba(255,255,255,.6)';g.font=F(700,fz);g.textAlign='center';g.fillText(String(i+4),W-110,ty);
      g.textAlign='right';g.fillStyle='#fff';const nmx=ename(s,o)+(o.out?' (انسحب)':'');fit(nmx,W-160-470,fz,18);g.fillText(nmx,W-150,ty);
      g.direction='ltr';g.textAlign='center';g.font=F(700,fz);g.fillText(o.team?String(o.w):eq?String(o.pts):o.avg.toFixed(1),cx[2],ty);g.font=F(400,fz);g.fillStyle='rgba(255,255,255,.85)';g.fillText(o.team?String(o.pts):String(o.w),cx[1],ty);g.fillText(dS(o),cx[0],ty);g.direction='rtl';g.textAlign='right';y+=rh});}
  g.textAlign='center';
  if(line){g.fillStyle='rgba(255,255,255,.18)';g.fillRect(80,H-footH+10,W-160,2);g.fillStyle=AC;g.beginPath();g.arc(W/2,H-footH+10,10,0,7);g.fill();const ln=line.replace(/([@A-Za-z][\w.@]*)/g,m=>iso(m));fit(ln,W-160,32,20,700);g.fillStyle='#fff';g.fillText(ln,W/2,H-62)}
  g.font=F(400,22);g.fillStyle='rgba(255,255,255,.5)';g.fillText(`${fmtLabel(s)}${eq||arr[0]&&arr[0].team?'':' · الترتيب بالمعدل'}`,W/2,H-(line?20:44));
  return await new Promise(r=>c.toBlob(r,'image/png'));
}
let imgURL=null;
async function shareSheet(s){
  openSheet(`<h4>مشاركة الترتيب</h4><p class="ldc">${LDB}جاري تجهيز الصورة…</p><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`);
  let blob=null;try{blob=await makeImage(s,shFmt)}catch(e){}
  if(imgURL)URL.revokeObjectURL(imgURL);imgURL=blob?URL.createObjectURL(blob):null;
  const file=blob?new File([blob],shFmt==='story'?'padel-standings-story.png':'padel-standings.png',{type:'image/png'}):null;
  const canFile=file&&navigator.canShare&&navigator.canShare({files:[file]});
  if(!$('#sheetbg').classList.contains('on'))return;
  $('#sheet').innerHTML=`<div class="grab"></div><h4>مشاركة الترتيب</h4>
  <div class="seg two wide" style="margin:6px 0 8px">${[['post','بوست'],['story','ستوري']].map(([k,l])=>`<button data-shf="${k}" aria-pressed="${shFmt===k}">${l}</button>`).join('')}</div>
  <p>${file?'شارك الصورة أو احفظها، أو انسخ النص.':'ما قدرت أجهز الصورة. انسخ النص.'}</p>

  ${imgURL?`<img class="shimg${shFmt==='story'?' story':''}" src="${imgURL}" alt="صورة الترتيب">`:''}
  <div style="margin-top:12px">${canFile?shareSave('shimg','shsave'):file?'<button class="btn pri" id="shsave">حفظ الصورة</button>'+saveHint():''}</div><div style="margin-top:10px"><button class="btn sec" id="shtxt">نسخ النص للواتساب</button><button class="btn sec" data-close="1">إغلاق</button></div>`;
  shareSheet.file=file;shareSheet.s=s;
}
function shareText(s){const {arr,eq}=rankFor(s);
  if(isT(s)){const L=arr.filter(o=>o.mp),md=['🥇','🥈','🥉'];return `🏆 ${s.name||'بطولة'} · ${fmtDate(sDay(s))}\n${doneCount(s)} من ${total(s)} جولات · ${s.points} نقطة للمباراة\n\n`+L.map((o,i)=>`${md[i]||(i+1)+'.'} ${nm(s,o.id)} — ${o.out?'انسحب':evalue(s,o,eq)}${i<3&&s.prizes&&s.prizes[i]?' · '+s.prizes[i]:''}`).join('\n')+'\n\nشكراً للجميع 🎾'}
  return `بادل سوشل · ${fmtDate(sDay(s))}\n${doneCount(s)} من ${total(s)} جولات · ${fmtLabel(s)}\n\n`+arr.filter(o=>o.mp).map((o,i)=>`${i+1}. ${ename(s,o)} — ${evalue(s,o,eq)} (${o.w} فوز${o.d?'، '+o.d+' تعادل':''}، ${o.l} خسارة)`).join('\n')}
async function copyText(s,b){const t=shareText(s);try{await navigator.clipboard.writeText(t);copied(b);setTimeout(()=>{if(b.isConnected&&$('#sheetbg').classList.contains('on'))closeSheet()},1100)}catch(e){openSheet(`<h4>انسخ النص</h4><p>اضغط مطولاً على النص ثم «نسخ».</p><textarea readonly>${esc(t)}</textarea>`);setTimeout(()=>{const a=$('#sheet textarea');a&&a.select()},300)}}

/* ---------- organizer: posts & settings ---------- */
const LPP=PARTNER?'padel-partner-posts':'padel-posts';let ppT='announce',ppF='post',ppURL=null,ppBlob=null,ppTm=null,orgPage=null,ppSid=null,ppPid=null,ppMi=0;
const ymdOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function ppSats(){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+(6-d.getDay()+7)%7);const out=[];for(let i=0;i<4;i++){out.push(ymdOf(d));d.setDate(d.getDate()+7)}return out}
function ppNextSat(){return ppSats()[0]}
const PP_START=['4:00','5:00','6:00','7:00','8:00','9:00'],PP_DUR=[[90,'ساعة ونص'],[120,'ساعتين']];
function ppTime(st,dur){const [h,m]=st.split(':').map(Number),e=h*60+m+dur,eh=Math.floor(e/60),em=e%60;return `${h}:${String(m).padStart(2,'0')} – ${eh>12?eh-12:eh}:${String(em).padStart(2,'0')} مساءً`}
function ppLoad(){let p={};try{p=JSON.parse(localStorage.getItem(LPP)||'{}')}catch(e){}
  const P=Object.assign({title:'بطولة نقطة',date:ppNextSat(),tstart:'6:00',tdur:90,time:'6:00 – 7:30 مساءً',venue:'رك بادل، الملاعب الخارجية',level:'C',fee:'50 ريال',prize:'100 ريال',prize2:'مشاركة مجانية في بطولة جاية',players:'8',fmt:'أمريكانو',left:'3',
    brand:'نقطة',tag:'سوشل بادل',handle:'@NuqtaPadel',wa:'',pay:''},p);
  if(!P.date||P.date<ymdOf(new Date()))P.date=ppNextSat();return P}
let PP=null;const ppSave=()=>{try{localStorage.setItem(LPP,JSON.stringify(PP))}catch(e){}if(typeof acSoon==='function')acSoon();if(typeof ptSoon==='function')ptSoon()};
/* one identity for every image: stored on the group (synced), falls back to the old posts settings */
function ident(){const b=(groups.length&&grp().brand)||{},P=PP||(PP=ppLoad()),pick=(k,pk)=>b[k]!=null?b[k]:P[pk];
  return{name:(b.name||P.brand||'نقطة').trim(),tag:(pick('tag','tag')||'').trim(),handle:(pick('handle','handle')||'').trim(),wa:(pick('wa','wa')||'').trim(),pay:(pick('pay','pay')||'').trim()}}
function brandLine(b){if(b.line)return b.line.trim();const I=ident(),h=b.handle!=null?b.handle:I.handle,w=b.wa!=null?b.wa:I.wa;return [h,w?'واتساب '+w:''].filter(x=>x&&x.trim()).join(' · ')}
/* يوم البطولة من «إعلان بطولة»، مو يوم توليد الجدول. s.day ينحفظ مع البطولة، و created يبقى للترتيب بس */
const dayT=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d,12).getTime()};
const evDay=()=>{const P=PP||(PP=ppLoad());return P.date&&P.date>=ymdOf(new Date())?P.date:ppNextSat()};
const sDay=s=>s.day?dayT(s.day):s.created;
const autoName=()=>`${ident().name} · ${fmtDate(dayT(evDay()),{day:'numeric',month:'long'})}`;
const ppDate=v=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(v||'');if(!m)return null;const d=new Date(+m[1],m[2]-1,+m[3]);
  return{day:String(d.getDate()),month:d.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory',{month:'long'}),wd:d.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory',{weekday:'long'})}};
const lastTour=()=>sessions.filter(s=>s.done&&isT(s)).sort((a,b)=>(b.finishedAt||b.created)-(a.finishedAt||a.created))[0];
let ppKind=null;
const lastDone=k=>sessions.filter(s=>s.done&&(k==='tour')===isT(s)).sort((a,b)=>(b.finishedAt||b.created)-(a.finishedAt||a.created))[0];
const pKind=()=>{if(ppKind)return ppKind;const a=lastDone('tour'),b=lastDone('friendly');if(!a)return 'friendly';if(!b)return 'tour';return (b.finishedAt||b.created)>(a.finishedAt||a.created)?'friendly':'tour'};
const postTour=()=>(ppSid&&sessions.find(s=>s.id===ppSid&&s.done&&(pKind()==='tour')===isT(s)))||lastDone(pKind());
const sName=s=>isT(s)?(s.name||'البطولة'):'لعب حبي · '+fmtDate(sDay(s),{day:'numeric',month:'long'});
const pn=(s,ri,id)=>{const sb=subOf(s,ri,id);return sb?sb.n:nm(s,id)};
function closeMatches(s){const L=[];s.schedule.forEach((r,ri)=>r.m.forEach((m,mi)=>{const sc=s.scores[ri+'_'+mi];if(sc)L.push({ri,mi,m,sc,d:Math.abs(sc[0]-sc[1])})}));return L.sort((a,b)=>a.d-b.d||b.ri-a.ri||a.mi-b.mi)}

/* canvas drawing for every post type */
const fsH=r=>50+r.m.length*58+(r.rest.length?46:0)+28;
/* split the full schedule into pages no taller than ~1620px, so WhatsApp keeps the text readable */
function fsPages(s){const n=s.schedule.length,room=1620-96-104-170-84-40,mx=Math.max(...s.schedule.map(fsH)),per0=Math.max(1,Math.floor(room/mx)),pages=Math.ceil(n/per0),out=[];
  for(let p=0,i=0;p<pages;p++){const k=Math.floor(n/pages)+(p<n%pages?1:0);out.push(Array.from({length:k},(_,j)=>i+j));i+=k}return out}
async function fsBlobs(s){const pg=fsPages(s),out=[];for(let i=0;i<pg.length;i++)out.push(await drawPost('fsched','post',{s,rounds:pg[i],page:i+1,pages:pg.length}));return out}
/* تصاميم «صور البطولة». g = المجموعة، r = الدور (صورة الفائز أو الجماعية تتعبى في كل تصاميم دورها)، need = ما يطلع بدون صورة، np = تصميم كله أرقام وما ياخذ صورة */
const DZ={winner:{l:'الفائز',g:'p',r:'win'},champ:{l:'اللقب',g:'p',r:'win'},path:{l:'مشوار الفائز',g:'p',r:'win'},duo:{l:'أفضل ثنائي',g:'p'},jump:{l:'أكبر قفزة',g:'p'},quote:{l:'كلمة البطل',g:'p',r:'win'},
  photo:{l:'الجماعية',g:'t',r:'grp',need:1},nums:{l:'الأرقام',g:'t',r:'grp'},race:{l:'صراع الصدارة',g:'t',np:1},match:{l:'أقرب مباراة',g:'t'},ba:{l:'قبل وبعد',g:'t',need:2},
  shot:{l:'أحلى لقطة',g:'s',need:1},light:{l:'لقطة خفيفة',g:'s',need:1},card:{l:'بطاقة اللاعب',g:'c'}};
const AFTER=Object.keys(DZ),DZG=[['p','اللاعبين'],['t','البطولة'],['s','اللقطات'],['c','بطاقات اللاعبين']];
const glassT=t=>t==='winner'||t==='card';
/* مكتبة صور كل بطولة: محفوظة في IndexedDB على هذا الجهاز بس (وضع التجربة له مكتبة لحاله)، ومعها مكان كل صورة ونصوص التصاميم.
   MD.use[key]=رقم الصورة، MD.adj[key][المقاس]={k,u,v}: k=1 تعبّي الإطار، وأقل منها تطلع الصورة كاملة. u,v = نقطة الصورة اللي في نص الإطار */
const mdNew=sid=>({sid,ready:false,lib:[],use:{},adj:{},tx:{},who:{},pick:{},sz:{}});let MD=mdNew(null);
const mdOpen=()=>mdOpen.p||(mdOpen.p=new Promise((ok,no)=>{const r=indexedDB.open(DEMO?'padel-media-demo':'padel-media',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('ph',{keyPath:'id'}).createIndex('sid','sid');r.result.createObjectStore('set',{keyPath:'sid'})};
  r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();mdOpen.p=null};d.onclose=()=>{mdOpen.p=null};ok(d)};r.onerror=()=>no(r.error)}).catch(e=>{mdOpen.p=null;throw e}));
/* الآيفون يقفل الاتصال أحياناً لما يرجع التطبيق من الخلفية: نفتحه من جديد مرة وحدة */
async function mdTx(st,mode,fn,again){const d=await mdOpen();let t;try{t=d.transaction(st,mode)}catch(e){mdOpen.p=null;if(again)throw e;return mdTx(st,mode,fn,true)}
  return new Promise((ok,no)=>{const q=fn(t.objectStore(st));t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('idb'))})}
const mdPh=r=>({id:r.id,w:r.w,h:r.h,cv:null,bg:null,ld:null,blob:new Blob([r.buf],{type:'image/jpeg'}),th:URL.createObjectURL(new Blob([r.tb],{type:'image/jpeg'}))});
const phFree=x=>{if(x.cv){x.cv.width=x.cv.height=0;x.cv=null}};
function mdLoad(s){if(MD.sid===s.id)return MD.wait;MD.lib.forEach(x=>{phFree(x);URL.revokeObjectURL(x.th)});ppOv=null;const M=MD=mdNew(s.id);
  return M.wait=(async()=>{try{const[set,L]=await Promise.all([mdTx('set','readonly',o=>o.get(s.id)),mdTx('ph','readonly',o=>o.index('sid').getAll(s.id))]);
    if(set)['use','adj','tx','who','pick','sz'].forEach(k=>{M[k]=set[k]||{}});M.lib=(L||[]).sort((a,b)=>a.at-b.at).map(mdPh)}catch(e){console.error(e)}M.ready=true})()}
const mdSave=()=>{const{sid,use,adj,tx,who,pick,sz}=MD;if(sid)mdTx('set','readwrite',o=>o.put(JSON.parse(JSON.stringify({sid,use,adj,tx,who,pick,sz})))).catch(e=>console.error(e))};
const jpg=(c,q)=>new Promise(r=>c.toBlob(r,'image/jpeg',q));
/* صورة صورة، ونقفل كل وحدة قبل اللي بعدها، عشان ذاكرة الآيفون */
async function mdAdd(files){const M=MD,ids=[];let bad=0,lost=0;M.busy=[0,files.length];phStrip();
  for(const f of files){M.busy[0]++;phStrip();const u=URL.createObjectURL(f);try{const im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});
      const m=phMake(im),k=Math.min(1,260/Math.min(m.w,m.h)),t=document.createElement('canvas');t.width=Math.round(m.w*k);t.height=Math.round(m.h*k);t.getContext('2d').drawImage(m.cv,0,0,t.width,t.height);
      const[a,b]=await Promise.all([jpg(m.cv,.92),jpg(t,.8)]);phFree(m);t.width=t.height=0;
      const r={id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),sid:M.sid,at:Date.now()+ids.length/1e3,w:m.w,h:m.h,buf:await a.arrayBuffer(),tb:await b.arrayBuffer()};
      const p=mdPh(r);p.bg=m.bg;M.lib.push(p);ids.push(r.id);try{await mdTx('ph','readwrite',o=>o.put(r))}catch(e){console.error(e);lost++}}catch(e){bad++}URL.revokeObjectURL(u)}
  M.busy=null;if(ids.length&&!mdAdd.asked&&navigator.storage&&navigator.storage.persist){mdAdd.asked=1;navigator.storage.persist().catch(()=>{})}
  if(bad)toast(bad===1?'ما قدرت أفتح صورة':`ما قدرت أفتح ${bad} صور`);else if(lost)toast('الذاكرة ممتلية، الصور تروح لو سكّرت التطبيق');
  return M===MD?ids:[]}
const mdKey=(t,pid,i)=>t==='card'?'card:'+pid:t==='ba'?'ba:'+(i||0):t;
const winId=s=>{const w=rankFor(s).arr.filter(x=>x.mp&&!x.out)[0];return w&&w.id};
const mdRole=(s,k)=>k==='card:'+winId(s)?'win':(DZ[k]||{}).r;
/* أول مرة تنحط صورة الفائز أو الجماعية، تتعبى في باقي تصاميم نفس الدور اللي ما انلمست */
function mdSet(s,k,id){const r=id&&mdRole(s,k);MD.use[k]=id||0;delete MD.adj[k];
  if(r)Object.keys(DZ).filter(t=>t!=='card').concat('card:'+winId(s)).forEach(q=>{if(q!==k&&MD.use[q]===undefined&&mdRole(s,q)===r)MD.use[q]=id});mdSave()}
function mdDel(id){const x=MD.lib.find(p=>p.id===id);if(!x)return;MD.lib=MD.lib.filter(p=>p!==x);phFree(x);URL.revokeObjectURL(x.th);
  Object.keys(MD.use).forEach(k=>{if(MD.use[k]===id){delete MD.use[k];delete MD.adj[k]}});mdSave();mdTx('ph','readwrite',o=>o.delete(id)).catch(e=>console.error(e))}
/* الصورة في مكانها بتصميم معيّن: نفس الصورة تنفع لأكثر من تصميم، وكل تصميم له تحريكه */
const phOf=(t,s,pid,i)=>{if(!s||MD.sid!==s.id)return null;const k=mdKey(t,pid,i),p=MD.use[k]&&MD.lib.find(x=>x.id===MD.use[k]);
  return p?{p,w:p.w,h:p.h,get cv(){return p.cv},get bg(){return p.bg},get adj(){return MD.adj[k]||(MD.adj[k]={})}}:null};
const picsOf=(t,s,pid)=>t==='ba'?[phOf(t,s,pid,0),phOf(t,s,pid,1)]:[phOf(t,s,pid)];
const dzOpt=(t,s,pid)=>{const[a,b]=picsOf(t,s,pid);return{s,pid,photo:a,photo2:b,tx:MD.tx[t]||{},who:MD.who[t],pick:MD.pick[t],sz:MD.sz[t]}};
/* حجم المحتوى فوق الصورة: نسبة اللوح من ارتفاع التصميم. الدرجة 0 شريط قصير، والأصل 1 */
const GSZ=[0,.37,.44,.51,.58],GSZ0=1,gszOf=v=>v==null?GSZ0:Math.max(0,Math.min(GSZ.length-1,v)),gszT=t=>t==='path'||t==='jump';
const dzMiss=(t,s,pid)=>{const n=(DZ[t]||{}).need||0;return picsOf(t,s,pid).filter(Boolean).length<n?(n>1?'اختر الصورتين أول':'اختر الصورة أول'):t==='quote'&&!((MD.tx.quote||{}).q||'').trim()?'اكتب جملة الفائز أول':''};
/* الصور ما تبقى كلها مفتوحة: نفتح اللي تنرسم بس، والباقي JPEG */
const phB=x=>x.p||x;
async function phUse(...L){const B=L.filter(Boolean).map(phB);for(let n=0;n<4&&B.some(x=>!x.cv);n++)for(const ph of B)if(!ph.cv){
    ph.ld=ph.ld||new Promise((ok,no)=>{const u=URL.createObjectURL(ph.blob),im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=ph.w;c.height=ph.h;c.getContext('2d').drawImage(im,0,0,ph.w,ph.h);URL.revokeObjectURL(u);ph.cv=c;if(!ph.bg)ph.bg=phBg(c);ok()};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('photo'))};im.src=u}).finally(()=>{ph.ld=null});await ph.ld}
  MD.lib.forEach(x=>{if(!B.includes(x)&&!(ppOv&&orgPage===ppOv.t&&ppOv.pics.some(p=>p&&p.p===x)))phFree(x)})}
const phH=f=>f==='story'?1920:f==='square'?1080:1350;
const phBox=(t,f,i)=>{const h=phH(f);return t==='ba'?{x:0,y:i?h/2:0,w:1080,h:h/2}:{x:0,y:0,w:1080,h:t==='nums'?(f==='story'?1110:f==='square'?600:830):h}};
/* لوح الزجاج في صورة الفائز: يغبّش اللي وراه، ويغمق لحاله إذا الصورة فاتحة عشان الاسم ينقرأ دايماً.
   التغبيش بالحساب على نسخة صغيرة (Safari ما يدعم filter في الكانفس)، ونفسه في المعاينة والصورة النهائية */
/* v = ارتفاع المحتوى. اللوح يطلع لفوق على قد محتواه، ومكانه محفوظ مع الرسمة (c.gb) عشان المعاينة تطابق النهائية */
const glQ=f=>f==='story'?1.1:1,glBox=(f,v)=>{const h=Math.round(v*glQ(f));return{x:40,y:(f==='story'?1700:f==='square'?1044:1314)-h,w:1000,h,r:44}};
function glPaint(g,b){const q=g.canvas.width/1080,w=121,h=Math.round(b.h/8),c=document.createElement('canvas'),m=document.createElement('canvas');
  m.width=w*4;m.height=h*4;const k=m.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(g.canvas,b.x*q,b.y*q,b.w*q,b.h*q,0,0,m.width,m.height);
  c.width=w;c.height=h;const z=c.getContext('2d',{willReadFrequently:true});z.imageSmoothingQuality='high';z.drawImage(m,0,0,w,h);
  const I=z.getImageData(0,0,w,h),d=I.data,R=3,line=(o,st,n)=>{const v=new Float32Array(n),at=i=>v[i<0?0:i>=n?n-1:i];for(let ch=0;ch<3;ch++){for(let i=0;i<n;i++)v[i]=d[o+i*st+ch];let t=0;for(let i=-R;i<=R;i++)t+=at(i);for(let i=0;i<n;i++){d[o+i*st+ch]=t/(2*R+1);t+=at(i+R+1)-at(i-R)}}};
  for(let j=0;j<3;j++){for(let y=0;y<h;y++)line(y*w*4,4,w);for(let x=0;x<w;x++)line(x*4,w*4,h)}
  let L=0;for(let i=0;i<d.length;i+=4){const l=.3*d[i]+.59*d[i+1]+.11*d[i+2];for(let ch=0;ch<3;ch++)d[i+ch]=l+(d[i+ch]-l)*1.35;L=Math.max(L,l)}
  z.putImageData(I,0,0);const a=.46+.32*Math.min(1,Math.max(0,(L-90)/165)),rr=(x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)};
  g.save();rr(b.x,b.y,b.w,b.h,b.r);g.clip();g.imageSmoothingQuality='high';g.drawImage(c,b.x,b.y,b.w,b.h);
  g.fillStyle=`rgba(255,255,255,${.09*(1-L/255)})`;g.fillRect(b.x,b.y,b.w,b.h);g.fillStyle=`rgba(16,38,59,${a})`;g.fillRect(b.x,b.y,b.w,b.h);g.restore();
  const e=g.createLinearGradient(b.x,b.y,b.x+b.w*.5,b.y+b.h);e.addColorStop(0,'rgba(255,255,255,.7)');e.addColorStop(.5,'rgba(255,255,255,.14)');e.addColorStop(1,'rgba(255,255,255,.34)');g.strokeStyle=e;g.lineWidth=2.5;rr(b.x+1.25,b.y+1.25,b.w-2.5,b.h-2.5,b.r-1);g.stroke()}
function phFit(ph,b,a){const iw=ph.w,ih=ph.h,cov=Math.max(b.w/iw,b.h/ih),min=Math.min(b.w/iw,b.h/ih)/cov,k=Math.min(5,Math.max(min,a.k)),dw=iw*cov*k,dh=ih*cov*k,
  lim=(x,w,d)=>d>=w?Math.min(0,Math.max(w-d,x)):Math.max(0,Math.min(w-d,x));return{k,min,dw,dh,x:lim(b.w/2-a.u*dw,b.w,dw),y:lim(b.h/2-a.v*dh,b.h,dh)}}
/* المكان الأول: تعبّي الإطار. والجماعية إذا بينقص الإطار ناس من الأطراف تطلع كاملة فوق اللوح */
const phFull=(ph,t,f,b)=>{const F=phFit(ph,b,{k:0,u:.5,v:.5}),h=glassT(t)||(DZ[t].g!=='c'&&!['nums','ba','champ'].includes(t))?(f==='story'?1440:b.h-250):t==='champ'?b.h*.6:b.h;return{k:0,u:.5,v:(b.h/2-Math.max(0,(h-F.dh)/2))/F.dh}};
const phCov=(ph,t,b)=>{const dh=ph.h*Math.max(b.w/ph.w,b.h/ph.h),y=(b.h-dh)*(['photo','nums','ba'].includes(t)?.4:.3);return{k:1,u:.5,v:(b.h/2-y)/dh}};
function phAdj(ph,t,f,i){if(!ph.adj[f]){const b=phBox(t,f,i);ph.adj[f]=t==='photo'&&b.w/b.h<ph.w/ph.h*.72?phFull(ph,t,f,b):phCov(ph,t,b)}return ph.adj[f]}
function phPaint(g,ph,b,a){const f=phFit(ph,b,a);g.save();g.translate(b.x||0,b.y||0);g.beginPath();g.rect(0,0,b.w,b.h);g.clip();g.imageSmoothingQuality='high';
  if(f.dw<b.w-1||f.dh<b.h-1){const c=ph.bg,k=Math.max(b.w/c.width,b.h/c.height)*1.1;g.drawImage(c,(b.w-c.width*k)/2,(b.h-c.height*k)/2,c.width*k,c.height*k);g.fillStyle='rgba(16,38,59,.45)';g.fillRect(0,0,b.w,b.h)}
  g.drawImage(ph.cv,f.x,f.y,f.dw,f.dh);g.restore()}
const phCp=(src,sw,sh,m)=>{const k=Math.min(1,m/Math.max(sw,sh)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(sw*k));c.height=Math.max(1,Math.round(sh*k));const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,0,0,c.width,c.height);return c};
/* خلفية مغبّشة: نصغّرها مرة، ثم نكبّرها على درجات (Safari ما يدعم filter في الكانفس) */
function phBg(cv){let b=cv;[600,150,40,14].forEach(m=>b=phCp(b,b.width,b.height,m));
  [60,240].forEach(m=>{const k=m/Math.max(b.width,b.height),c=document.createElement('canvas');c.width=Math.round(b.width*k)||1;c.height=Math.round(b.height*k)||1;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(b,0,0,c.width,c.height);b=c});return b}
function phMake(im){const cv=phCp(im,im.naturalWidth,im.naturalHeight,2400);return{cv,w:cv.width,h:cv.height,bg:phBg(cv),adj:{}}}
/* أرقام التصاميم من نتايج البطولة نفسها */
const ORD=['الأولى','الثانية','الثالثة','الرابعة','الخامسة','السادسة','السابعة','الثامنة','التاسعة','العاشرة'],ordN=n=>'البطولة '+(ORD[n-1]||'رقم '+n);
const tourNo=s=>tourList().findIndex(x=>x.id===s.id)+1;
const evName=s=>isT(s)?(tourNo(s)?ordN(tourNo(s)):sName(s)):'لعب حبي';
const dayL=t=>fmtDate(t,{weekday:'long',day:'numeric',month:'long'}).replace('،','');
/* البطولة الجاية: من «إعلان بطولة»، ولآخر بطولة بس */
function nextTour(s){const n=tourNo(s);if(!n||n!==tourList().length)return '';let d=dayT(evDay());while(d<=sDay(s))d+=7*864e5;return ordN(n+1)+' · '+dayL(d)}
const mKey=x=>x.ri+'_'+x.mi;
/* أعلى فوز لكل ثنائي، والتعادل يفكه مجموع مراكزهم */
function bestDuos(s){const rk={};rankFor(s).arr.forEach((o,i)=>(o.team||[o.id]).forEach(id=>{rk[id]=i}));const M={};
  closeMatches(s).filter(x=>x.d>0).forEach(x=>{const ti=x.sc[0]>x.sc[1]?0:1,t=x.m[ti],k=t.map(id=>pn(s,x.ri,id)).sort().join('+'),v=Object.assign({ti,t,r:t.reduce((a,id)=>a+(rk[id]||0),0)},x);if(!M[k]||v.d>M[k].d)M[k]=v});
  return Object.values(M).sort((a,b)=>b.d-a.d||Math.max(...b.sc)-Math.max(...a.sc)||a.r-b.r)}
/* الجولات اللي فيها نتايج، ومركز كل واحد بعد كل جولة (المتعادلين لهم نفس المركز، وآخر نقطة = الترتيب النهائي). في الفرق الثابتة الواحد = فريق */
const playedR=s=>s.schedule.map((r,ri)=>ri).filter(ri=>s.schedule[ri].m.some((m,mi)=>s.scores[ri+'_'+mi]));
function rankRuns(s){const R=playedR(s),fx=s.mode==='fixed',fin=rankFor(s).arr.filter(o=>o.mp&&!o.out),P={};fin.forEach(o=>P[o.id]=[]);
  R.forEach((ri,k)=>{const last=k===R.length-1,{arr,eq}=last?rankFor(s):rankFor(Object.assign({},s,{schedule:s.schedule.slice(0,ri+1)})),L=arr.filter(o=>o.mp&&!o.out),v=o=>eq?o.pts:o.avg,
      same=(a,b)=>fx?a.w===b.w&&a.diff===b.diff&&a.pts===b.pts:v(a)===v(b)&&(isT(s)?a.w===b.w:a.diff===b.diff&&a.w===b.w);
    fin.forEach(o=>{const i=L.findIndex(x=>x.id===o.id);P[o.id].push(i<0?null:last?i+1:1+L.findIndex(x=>same(x,L[i])))})});
  return{R,fin,P}}
/* أكبر قفزة: من أبعد مركز وصله إلى مركزه النهائي. عند التساوي نقدّم غير الفائز، ثم الأعلى ترتيباً */
function bigJumps(s){const{R,fin,P}=rankRuns(s);return fin.map((o,i)=>{const p=P[o.id],from=Math.max(...p.filter(Boolean)),k=p.lastIndexOf(from);return{id:o.id,o,from,to:i+1,ri:R[k],d:from-i-1}}).filter(x=>x.d>0).sort((a,b)=>b.d-a.d||(a.to===1)-(b.to===1)||a.to-b.to)}
/* مشوار الفائز: كل جولة بشريكه ونتيجتها ومجموعه لين وقتها، بنفس حساب الترتيب */
function winRuns(s){const w=rankFor(s).arr.filter(o=>o.mp&&!o.out)[0];if(!w)return null;const ids=w.team||[w.id];let sum=0;
  return{w,rows:playedR(s).map(ri=>{const r=s.schedule[ri],mi=r.m.findIndex(m=>m.some(t=>ids.every(id=>t.includes(id)))),sc=mi>=0&&s.scores[ri+'_'+mi];if(!sc)return{ri,rest:1,sum};
    const m=r.m[mi],ti=ids.every(id=>m[0].includes(id))?0:1,sb=w.team?null:subOf(s,ri,w.id),a=+sc[ti],got=!sb?a:sb.w?0:s.absent!=null?s.absent:subPts(sb,a);sum+=got;
    return{ri,a,b:+sc[1-ti],got,sum,sb,mate:m[ti].filter(id=>!ids.includes(id)).map(id=>pn(s,ri,id)),op:m[1-ti].map(id=>pn(s,ri,id))}})}}
const ORDM=['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر','الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر','التاسع عشر','العشرين'],ordM=n=>ORDM[n-1]||'المركز '+n;
const W_PL=['مركز واحد','مركزين','مراكز','مركز'];
/* تصميم ما له معنى بنتايج هالبطولة ما ينعرض */
const dzHas=(s,k)=>k==='duo'?bestDuos(s).length>0:k==='jump'?bigJumps(s).length>0:k==='race'?playedR(s).length>2&&rankFor(s).arr.filter(o=>o.mp&&!o.out).length>2:k!=='path'||playedR(s).length>1;
/* «بكرة نلعب»: ويوم البطولة نفسه تصير «اليوم نلعب» */
const daysTo=v=>Math.round((dayT(v)-dayT(ymdOf(new Date())))/864e5);
/* ستوري المقاعد: كم باقي ينحسب من التسجيل، وتعديلك باليد يبقى لين يتغير التسجيل أو العدد أو التاريخ */
function seatsSync(){const P=PP||(PP=ppLoad()),cap=regCap(),n=((grp().reg&&grp().reg.list)||[]).length,k=[P.date,cap,n].join('|');if(P.leftK!==k){P.leftK=k;P.left=String(Math.max(0,cap-n));ppSave()}}
const seatsN=P=>Math.max(0,Math.min(regCap(),parseInt(P.left)||0));
const seatsTxt=n=>n===1?'مقعد واحد':n===2?'مقعدين':n<=10?n+' مقاعد':n+' مقعد';
/* على الملعب بالمتر من نص الشبكة: [x,y,دايرة؟]. صفر = أربع كور، وبدون عدد = كورتين ودايرتين، وبعدد = كورتين بس والدواير صف فوق العنوان */
const seatsSpots=n=>[[-2.5,-3],[2.5,3],[2.5,-3],[-2.5,3]].slice(0,n?2:4).map(([x,y],i)=>[x,y,n==null&&i>1]);
/* «من 16» بعد الباقي. ما تنكتب إذا ما أحد سجّل، لأن الباقي هو العدد كله */
const seatsOf=(n,cap)=>n<cap?' من '+cap:'';
/* صف واحد من اليمين لكل مقاعد البطولة: كورة للمحجوز ثم دايرة للباقي، ويصغر إذا زاد العدد عن 12. فوق 20 يكفي الرقم */
const seatsRow=(n,w)=>{const p=Math.min(78,w/n);return n>20?[]:Array.from({length:n},(_,i)=>[p*(i+1/3),p/3])};
/* حبيبات خفيفة للأرضية والكورة، ثابتة بكل رسمة. بدون filter لأن كانفس سفاري ما يدعمه */
function seatsGrain(rgb,amt,cell){const M=seatsGrain.m=seatsGrain.m||{},id=rgb+'';if(M[id])return M[id];const k=256,c=document.createElement('canvas');c.width=c.height=k;const g=c.getContext('2d'),d=g.createImageData(k,k);let q=9;for(let i=0;i<k*k;i++){q=q*48271%2147483647;const v=q/2147483647;d.data.set([...rgb,v*v*amt*255],i*4)}g.putImageData(d,0,0);const o=document.createElement('canvas');o.width=o.height=k*cell;const h=o.getContext('2d');h.imageSmoothingQuality='high';h.drawImage(c,0,0,k*cell,k*cell);return M[id]=o}
function seatsRing(g,x,y,r,lw){const u=2*Math.PI*r/10;g.fillStyle='rgba(205,235,75,.14)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='#CDEB4B';g.lineWidth=lw;g.lineCap='round';g.setLineDash([u*.555,u*.445]);g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.stroke();g.setLineDash([])}
function seatsBall(g,x,y,b,rot){const X=x+b*.55,Y=y+b*.7,h=g.createRadialGradient(X,Y,b*.55,X,Y,b*1.3);h.addColorStop(0,'rgba(4,16,28,.5)');h.addColorStop(1,'rgba(4,16,28,0)');g.fillStyle=h;g.beginPath();g.arc(X,Y,b*1.3,0,7);g.fill();
  g.save();g.translate(x,y);const q=g.createRadialGradient(-b*.28,-b*.4,0,-b*.28,-b*.4,b*1.6);q.addColorStop(0,'#EEFF8E');q.addColorStop(.45,'#CDEB4B');q.addColorStop(1,'#7F9A1E');g.beginPath();g.arc(0,0,b,0,7);g.fillStyle=q;g.fill();g.fillStyle=g.createPattern(seatsGrain([64,82,5],.3,1.5),'repeat');g.fill();
  g.rotate(rot*Math.PI/180);g.globalAlpha=.92;g.strokeStyle='#FBFFE6';g.lineWidth=b*.085;g.lineCap='butt';g.beginPath();[-1,1].forEach(k=>{g.moveTo(k*b*.72,-b*.69);g.bezierCurveTo(k*b*.1,-b*.45,k*b*.1,b*.45,k*b*.72,b*.69)});g.stroke();g.restore()}
/* أرضية الملعب بدون خطوط، ورا تصاميم الأرقام. fade = وين يبدا مكان الكتابة */
function turf(g,W,H,top,fade){const ink=a=>`rgba(16,38,59,${a})`;g.fillStyle='#1D6E9F';g.fillRect(0,0,W,H);g.fillStyle=g.createPattern(seatsGrain([0,13,31],.2,1.5),'repeat');g.fillRect(0,0,W,H);
  const v=g.createRadialGradient(W/2,fade*.55,H*.25,W/2,fade*.55,H*.8);v.addColorStop(0,ink(0));v.addColorStop(1,ink(.7));g.fillStyle=v;g.fillRect(0,0,W,H);
  const d=g.createLinearGradient(0,0,0,H);[[0,1],[top*.5,.88],[top+70,0],[fade-120,0],[fade,.97],[H,1]].forEach(([y,a])=>d.addColorStop(Math.min(1,y/H),ink(a)));g.fillStyle=d;g.fillRect(0,0,W,H)}
function seatsArt(g,W,H,n,one){const m=88,INK='#10263B',SAND='#F6F1E7',LIME='#CDEB4B',at=f=>{g.save();g.translate(545,770);g.rotate(-14*Math.PI/180);f();g.restore()},L=one?[one]:seatsSpots(n);
  const line=d=>{g.beginPath();d.forEach(([a,b,c,e])=>{g.moveTo(a*m,b*m);g.lineTo(c*m,e*m)});g.stroke()};
  at(()=>{g.fillStyle='#0F3553';g.fillRect(-10*m,-15*m,20*m,30*m);g.fillStyle='#1D6E9F';g.fillRect(-5*m,-10*m,10*m,20*m);g.fillStyle=g.createPattern(seatsGrain([0,13,31],.2,1.5),'repeat');g.fillRect(-10*m,-15*m,20*m,30*m);
    g.strokeStyle=SAND;g.lineWidth=9;line([[-5,-6.95,5,-6.95],[-5,6.95,5,6.95],[0,-7.2,0,7.2]]);g.globalAlpha=.7;g.strokeStyle='#BFE3F5';g.lineWidth=12;g.strokeRect(-5*m,-10*m,10*m,20*m);g.globalAlpha=1;
    const q=g.createLinearGradient(0,-10,0,64);[[0,0],[.3,.45],[.65,.4],[1,0]].forEach(([o,a])=>q.addColorStop(o,`rgba(4,16,28,${a})`));g.fillStyle=q;g.fillRect(-5.2*m,-10,10.4*m,74);
    g.fillStyle=SAND;g.fillRect(-5.2*m,-9,10.4*m,18);g.fillStyle='#0B1A29';[-5.2,5.2].forEach(x=>{g.beginPath();g.arc(x*m,0,16,0,7);g.fill()})});
  const ink=a=>`rgba(16,38,59,${a})`,v=g.createRadialGradient(0,0,0,0,0,.7);v.addColorStop(0,ink(0));v.addColorStop(1,ink(.75));g.save();g.scale(W,H);g.translate(.45,.4);g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
  const d=g.createLinearGradient(0,0,0,H);[[0,1],[.17,.9],[.27,0],[.56,0],[.665,.97],[1,1]].forEach(([o,a])=>d.addColorStop(o,ink(a)));g.fillStyle=d;g.fillRect(0,0,W,H);
  const rot=[-25,95,40,10];
  at(()=>L.forEach(([x,y,ring],i)=>{x*=m;y*=m;
    if(ring){seatsRing(g,x,y,100,9);return}
    const b=one?165:69;seatsBall(g,x,y,b,rot[i])}))}
async function drawPost(type,fmt,o={}){
  try{await Promise.all([document.fonts.load('700 40px "Thmanyah Sans"'),document.fonts.load('400 30px "Thmanyah Sans"')])}catch(e){}
  const P=PP||(PP=ppLoad()),I=ident(),s=o.s,story=fmt==='story',sq=fmt==='square',W=1080,INK='#10263B',SAND='#F6F1E7',LIME='#CDEB4B',sa=a=>`rgba(246,241,231,${a})`;
  const X=92,R=W-X,CW=W-2*X,top=story?200:sq?60:96,padB=story?200:84;
  let H=phH(fmt);
  /* layouts that can grow taller than the format */
  const PS_HEAD=274,PS_MIN=74,FS={title:50,row:58,rest:46,gap:28};
  if(type==='psched'){const n=s.schedule.length,need=top+104+PS_HEAD+n*PS_MIN+80+padB+40;if(need>H)H=need}
  if(type==='plog'){const need=top+104+PS_HEAD+plRounds(s,o.pid).length*PS_MIN+170+padB+60;H=Math.max(need,story?1920:1350)}
  const fsR=type==='fsched'?(o.rounds||s.schedule.map((r,i)=>i)):null;
  if(type==='fsched'){let need=top+104+170;fsR.forEach(ri=>need+=fsH(s.schedule[ri]));need+=padB+40;H=Math.max(1350,need)}
  const bot=H-padB;
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const F=(w,z)=>`${w} ${z}px "Thmanyah Sans", system-ui, sans-serif`;
  const rr=(x,y,w,h,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)};
  const fit=(t,maxW,z,mn,w)=>{g.font=F(w||700,z);while(z>mn&&g.measureText(t).width>maxW){z-=2;g.font=F(w||700,z)}return z};
  const T=(t,x,y,{z=32,w=400,col=SAND,al='right',dir='rtl',max=0,min=18}={})=>{t=String(t);g.direction=dir;g.textAlign=al;g.fillStyle=col;if(max){fit(t,max,z,min,w);if(g.measureText(t).width>max){let u=t;while(u.length>1&&g.measureText(u+'…').width>max)u=u.slice(0,-1);t=u+'…'}}else g.font=F(w,z);g.fillText(t,x,y);return g.measureText(t).width};
  const dot=(x,y,r,col)=>{g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  /* o.photo={cv,adj} · o.over: بس اللي فوق الصورة، والصورة تنرسم تحته وهي تتحرك بالإصبع */
  const NW=['champ','duo','quote','photo','match','ba','shot','light'].includes(type)||(type==='jump'||type==='path')&&!!o.photo,photo=DZ[type]&&(o.photo||o.photo2),glass=photo&&glassT(type),gh=photo||NW;
  if(photo&&!o.over)await phUse(o.photo,o.photo2);
  /* النصوص اللي تتعدل بالضغط: ET يرسم النص (أو تعديله) ويسجل مكانه في c.tx. HT نفسه وفيه كلمات بلون الكورة */
  const tx=o.tx||{};c.tx=[];const wOf=(t,z,w)=>{g.font=F(w,z);return g.measureText(t).width};
  const rec=(k,d,v,x,y,z,w,al,n=1)=>{const bw=Math.max(w,150);c.tx.push({k,d,v,x:al==='center'?x-bw/2:al==='left'?x:x-bw,y:y-z,w:bw,h:z*1.35*n})};
  const ET=(k,d,x,y,p={})=>{const v=tx[k]!=null?tx[k]:d,z=v&&p.max?fit(v,p.max,p.z||32,p.min||18,p.w||400):p.z||32,w=v?T(v,x,y,p):0;rec(k,d,v,x,y,z,Math.min(w,p.max||w),p.al);return w};
  const HT=(k,d,hl,x,y,{z,max,min=30,al='right'})=>{const v=tx[k]!=null?tx[k]:d;if(!v){rec(k,d,v,x,y,z,0,al);return}
    const D=d.split(' '),V=v.split(' '),h=hl.split(' '),a=D.findIndex((_,i)=>h.every((q,j)=>D[i+j]===q)),b=D.length-a-h.length;let p=0,q=0;while(p<D.length&&D[p]===V[p])p++;while(q<D.length&&D[D.length-1-q]===V[V.length-1-q])q++;
    const on=a>=0&&p>=a&&q>=b&&V.length-b>a?[a,V.length-b]:[0,0];z=fit(v,max,z,min,700);const w=Math.min(max,g.measureText(v).width);rec(k,d,v,x,y,z,w,al);
    if(g.measureText(v).width>max){T(v,x,y,{z,w:700,max,min,al});return}
    let r=al==='center'?x+w/2:x;[[0,on[0],SAND],[on[0],on[1],LIME],[on[1],V.length,SAND]].forEach(([i,j,col])=>{const t=V.slice(i,j).join(' ');if(!t)return;T(t,r,y,{z,w:700,col});r-=g.measureText(t+' ').width})};
  const wrap=(t,maxW,z,mn,n,w)=>{for(;;z-=2){g.font=F(w,z);const ls=[''];t.split(' ').forEach(q=>{const l=ls[ls.length-1],u=l?l+' '+q:q;if(l&&g.measureText(u).width>maxW)ls.push(q);else ls[ls.length-1]=u});if(z<=mn||ls.length<=n&&ls.every(l=>g.measureText(l).width<=maxW))return{z,ls:ls.slice(0,n)}}};
  /* بدون صورة: ملعب من فوق، والكورة في نصه */
  function court(){const y0=top+130,y1=H*(type==='champ'?.52:.7),h=y1-y0,w=Math.min(CW,h*1.9),x=(W-w)/2,cy=(y0+y1)/2,r=h*.13;g.strokeStyle=sa(.2);g.lineWidth=6;rr(x,y0,w,h,10);g.stroke();g.beginPath();g.moveTo(W/2,y0);g.lineTo(W/2,y1);[x+w*.17,x+w*.83].forEach(q=>{g.moveTo(q,y0);g.lineTo(q,y1)});g.moveTo(x+w*.17,cy);g.lineTo(x+w*.83,cy);g.stroke();dot(W/2,cy,r*1.5,INK);dot(W/2,cy,r,LIME)}
  /* اسم ما ينقص أبداً: يصغر، وإذا ظل طويل ينزل سطر ثاني. yc = نص المكان */
  const NT=(k,d,x,yc,mw,{z,mh,al='right',one=30})=>{const v=tx[k]!=null?tx[k]:d;let L={z,ls:[v]};if(v){L=wrap(v,mw,z,one,1,700);if(wOf(L.ls[0],L.z,700)>mw||L.ls.join(' ')!==v)L=wrap(v,mw,Math.floor(mh/2.5),12,2,700)}
    const h=L.z*1.28,n=L.ls.length;L.ls.forEach((t,i)=>T(t,x,yc+(i-(n-1)/2)*h+L.z*.34,{z:L.z,w:700,al}));rec(k,d,v,x,yc-(n-1)/2*h+L.z*.34,L.z,Math.max(...L.ls.map(t=>wOf(t,L.z,700))),al,n)};
  g.fillStyle=INK;if(!photo||!o.over)g.fillRect(0,0,W,H);
  if(photo&&!o.over)[o.photo,o.photo2].forEach((p,i)=>{if(p)phPaint(g,p,phBox(type,fmt,i),phAdj(p,type,fmt,i))});
  if(NW&&!photo)court();
  if(photo){const gr=g.createLinearGradient(0,0,0,top+200);gr.addColorStop(0,'rgba(16,38,59,.8)');gr.addColorStop(.5,'rgba(16,38,59,.5)');gr.addColorStop(1,'rgba(16,38,59,0)');g.fillStyle=gr;g.fillRect(0,0,W,top+200)}
  if(!gh){g.strokeStyle=sa(.09);g.lineWidth=3;rr(40,40,W-80,H-80,40);g.stroke()}
  // header: logo + name + tag
  function hdr(){const y=top,m=54,mx=R-m;g.strokeStyle=SAND;g.lineWidth=5;rr(mx+2.5,y+2.5,m-5,m-5,12);g.stroke();g.fillStyle=SAND;g.fillRect(mx+m/2-2.5,y,5,m);
    dot(mx+m/2,y+m/2,15,INK);dot(mx+m/2,y+m/2,10,LIME);
    const nw=T(I.name||'نقطة',mx-16,y+42,{z:42,w:700,max:CW*.55,min:28});if(gh){const L=[[I.tag,'rtl'],[I.handle,'ltr']].filter(x=>x[0]);L.forEach(([t,dir],i)=>T(t,X,y+(L.length>1?20+i*38:38),{z:28,col:sa(.9),al:'left',dir,max:Math.max(80,CW-m-16-nw-30),min:16}))}else if(I.tag)T(I.tag,X,y+38,{z:type==='card'&&story?32:24,col:sa(.6),al:'left',max:Math.max(80,CW-m-16-nw-30),min:16})}
  hdr();
  if(I.handle&&!gh)T(I.handle,X,bot,{z:type==='card'&&story?32:24,col:sa(.55),al:'left',dir:'ltr'});
  const done=()=>o.over||o.raw?c:new Promise(r0=>{const r=b=>{if(o.thumb)o.thumb(c);r0(b)};photo?c.toBlob(r,'image/jpeg',.92):/sched|plog/.test(type)?c.toBlob(r,'image/jpeg',.95):c.toBlob(r,'image/png')});
  const brandTop=y=>{const xr=W-68;g.strokeStyle=SAND;g.lineWidth=5.4;rr(xr-55.3,y-26.3,52.6,52.6,13);g.stroke();g.fillStyle=SAND;g.fillRect(xr-31.7,y-29,5.4,58);dot(xr-29,y,16,INK);dot(xr-29,y,10.7,LIME);
    T(I.name||'نقطة',xr-74,y+15,{z:44,w:700,max:460,min:28});if(I.handle)T(I.handle,68,y+10,{z:27,al:'left',dir:'ltr',max:330,min:16})};
  /* ---- ستوري المقاعد: «باقي مقاعد» بعدد أو بدون، و«اكتمل العدد» إذا صفر. الكتابة بين 270 و1540 عشان أزرار إنستقرام ما تغطيها ---- */
  if(type==='seats'){const n=seatsN(P),full=!n,xr=W-68,w0=W-136,d=ppDate(P.date),day=d?`${d.wd} ${d.day} ${d.month}`:'',at=P.tstart?P.tstart+' مساءً':'',ven=(P.venue||'').trim(),J=a=>a.filter(Boolean).join(' · ');
    seatsArt(g,W,H,full?0:P.leftOn?n:null);const cap=regCap(),of=!full&&P.leftOn?seatsOf(n,cap):'';if(!full&&P.leftOn)seatsRow(cap,w0).forEach(([dx,q],i)=>i<cap-n?seatsBall(g,xr-dx,1117,q*1.1,-25+i*47):seatsRing(g,xr-dx,1117,q,q*.23));
    brandTop(309);
    const a=full?'اكتمل':'باقي',b=full?'العدد':P.leftOn?seatsTxt(n):'مقاعد',z=fit(a+' '+b+of,w0,158,90,700);T(a,xr,1319,{z,w:700});const x1=xr-g.measureText(a+' ').width;T(b,x1,1319,{z,w:700,col:LIME});if(of)T(of.trim(),x1-g.measureText(b+' ').width,1319,{z,w:700});
    T(full?'بطولة '+day:J([day,at,ven.split('،')[0]]),xr,1464,{z:42,w:700,max:w0,min:26});const l2=full?J([at,ven]):'التسجيل برسالة خاصة على حسابنا';if(l2)T(l2,xr,1530,{z:36,col:sa(.88),max:w0,min:24});
    return await done()}
  /* ---- ستوري قبل البطولة بيوم: الوقت والمكان من «إعلان بطولة» ---- */
  if(type==='tmrw'){const xr=W-68,w0=W-136,d=ppDate(P.date),[vn,...vr]=(P.venue||'').split('،').map(x=>x.trim()).filter(Boolean),a=daysTo(P.date)===0?'اليوم':'بكرة',b='نلعب';
    seatsArt(g,W,H,0,[1.35,-2.1]);brandTop(309);
    const z=fit(a+' '+b,w0,190,90,700);T(a,xr,1190,{z,w:700});T(b,xr-g.measureText(a+' ').width,1190,{z,w:700,col:LIME});if(d)T(`${d.wd} ${d.day} ${d.month}`,xr,1284,{z:46,w:700,max:w0});
    const L=[['الوقت',P.tstart||'','مساءً',1],['المكان',vn||'',vr.join('، ')]].filter(x=>x[1]),bw=(w0-20*(L.length-1))/L.length,h=196;
    L.forEach(([k,v,u,hl],i)=>{const x=xr-bw-i*(bw+20),y=1336,c2=hl?'rgba(16,38,59,.8)':sa(.8);g.fillStyle=hl?LIME:'#1D3A54';rr(x,y,bw,h,30);g.fill();T(k,x+bw-32,y+52,{z:32,col:c2});
      if(hl){const vw=T(v,x+bw-32,y+148,{z:92,w:700,col:INK,max:bw-190});T(u,x+bw-32-vw-16,y+146,{z:42,w:700,col:INK,max:bw-64-vw-16})}else{T(v,x+bw-32,y+(u?112:132),{z:52,w:700,max:bw-64,min:24});if(u)T(u,x+bw-32,y+164,{z:34,col:c2,max:bw-64,min:20})}});
    return await done()}
  /* وسام الحضور: ملعب صغير ورقم البطولة في نصه */
  const medal=(x,y,w,h,col,n)=>{const H=h*210/178,lw=Math.round(H*.045),cr=H*.2,cx=x+w/2,cy=y+h/2;g.strokeStyle=col;g.lineWidth=lw;rr(x+lw/2,y+lw/2,w-lw,h-lw,H*.09);g.stroke();g.fillStyle=col;g.fillRect(x+lw/2,cy-lw/2,w-lw,lw);
    dot(cx,cy,cr+lw*1.6,INK);dot(cx,cy,cr,col);T(String(n),cx,cy+cr*.4,{z:Math.round(cr*1.1),w:700,col:INK,al:'center'})};
  /* لوح الزجاج على قد المحتوى (v)، ويرجّع مقاساته */
  const glOpen=v=>{const b=c.gb=glBox(fmt,v),q=glQ(fmt);if(!o.over)glPaint(g,b);return{b,q,xl:b.x+36,xr:b.x+b.w-36,w0:b.w-72,Y:v=>b.y+v*q}};
  /* خط المركز بعد كل جولة: r = [نقطة الطرف، نقطة الوسط]، z = [رقم المركز، رقم الجولة] */
  const plot=(RP,{xr,xl,yt,yb,yn,r,z,lift,side,nc})=>{const P=RP.path,px=i=>xr-(xr-xl)*i/(P.length-1),py=v=>yt+(yb-yt)*(v-1)/Math.max(1,RP.n-1);
    g.strokeStyle=LIME;g.lineWidth=6;g.lineJoin=g.lineCap='round';g.beginPath();let on=false;P.forEach((v,i)=>{if(!v)return;on?g.lineTo(px(i),py(v)):g.moveTo(px(i),py(v));on=true});g.stroke();
    const f=P.findIndex(v=>v),e1=P.length-1;P.forEach((v,i)=>{T(String(i+1),px(i),yn,{z:z[1],col:nc,al:'center'});if(!v)return;const e=i===f||i===e1;dot(px(i),py(v),e?r[0]:r[1],LIME);if(e)T(String(v),px(i)+(side?(i===e1?-side:side):0),py(v)+(side?z[0]*.36:-lift),{z:z[0],w:700,al:'center'})})};
  const axis=(RP,{yt,yb,l0,l1})=>{g.strokeStyle=sa(.14);g.lineWidth=2;[yt,RP.n>1?yb:yt].forEach(y=>{g.beginPath();g.moveTo(l0,y);g.lineTo(l1,y);g.stroke()})};
  const kickAt=(t,y)=>T(t,R,y+32,{z:32,w:700,col:LIME,max:CW});

  /* ---- schedule for one player ---- */
  if(type==='psched'){const id=o.pid,RL=plRounds(s,id),n=RL.length,left=mexLeft(s);let y=top+104;
    let plays=0;const rows=RL.map(ri=>{const r=s.schedule[ri],mi=r.m.findIndex(m=>m.some(t=>t.includes(id)));if(mi<0)return{ri,rest:true};plays++;const m=r.m[mi],ti=m[0].includes(id)?0:1;return{ri,mi,mate:pn(s,ri,m[ti].find(x=>x!==id)),op:m[1-ti].map(x=>pn(s,ri,x))}});
    kickAt(sName(s),y);y+=68;
    T(nm(s,id),R,y+92,{z:96,w:700,max:CW,min:44});y+=120;
    T(`${cntW(n,W_RD)} · ${cntW(plays,W_MT)}${n-plays?` · ${n-plays===1?'راحة وحدة':n-plays===2?'راحتين':(n-plays)+' راحات'}`:''}`,R,y+36,{z:32,col:sa(.7),max:CW});y+=86;
    const avail=bot-y-90,rh=Math.max(PS_MIN,Math.min(story?124:108,Math.floor(avail/n))),h=rh-10,f1=Math.min(40,Math.round(h*.37)),f2=Math.round(f1*.86),cr=Math.min(34,h*.36);
    rows.forEach(x=>{if(x.rest){g.strokeStyle=sa(.22);g.lineWidth=2;g.setLineDash([10,8]);rr(X+1,y+1,CW-2,h-2,18);g.stroke();g.setLineDash([])}else{g.fillStyle=sa(.08);rr(X,y,CW,h,18);g.fill()}
      const cx=R-22-cr;dot(cx,y+h/2,cr,x.rest?sa(.25):SAND);T(String(x.ri+1),cx,y+h/2+cr*.42,{z:Math.round(cr*1.15),w:700,col:INK,al:'center'});
      const xr=cx-cr-22;
      if(x.rest){T('راحة',xr,y+h/2+f1*.36,{z:f1,w:700,col:sa(.55)});}
      else{const cw=T('ملعب '+(x.mi+1),X+24,y+h/2+f2*.36,{z:f2,w:700,col:LIME,al:'left'}),mw=xr-(X+24+cw+24);
        T('معك '+x.mate,xr,y+h*.44,{z:f1,w:700,max:mw,min:16});T('ضد '+x.op.join(' و'),xr,y+h*.44+f1*1.12,{z:f2,col:sa(.75),max:mw,min:14})}
      y+=rh});
    T(left?`باقي ${cntW(left,W_RD)}، تتركب حسب الترتيب أول بأول`:'بالتوفيق، نشوفك في الملعب',W/2,Math.min(bot-40,y+50),{z:30,col:sa(.65),al:'center'});
    return await done()}

  /* ---- سجل مباريات لاعب: كل جولة بنتيجتها، نتيجته أول ثم الخصم، ونفس حساب الترتيب للمجموع ---- */
  if(type==='plog'){const id=o.pid,rows=plRounds(s,id).map(ri=>{let x={ri,rest:true};s.schedule[ri].m.forEach((m,mi)=>m.forEach((t,ti)=>{if(!t.includes(id))return;const sc=s.scores[ri+'_'+mi],sb=subOf(s,ri,id);
      x=sb&&(sb.w||s.absent!=null)?{ri,by:sb}:{ri,sb,mate:t.filter(z=>z!==id).map(z=>pn(s,ri,z)),op:m[1-ti].map(z=>pn(s,ri,z)),sc:sc?[+sc[ti],+sc[1-ti]]:null}}));return x}).filter(x=>x.rest||x.by||x.sc),n=rows.length||1;
    const L=rankFor(s).arr.filter(x=>x.mp),i=L.findIndex(x=>x.team?x.team.includes(id):x.id===id),ob=L[i]||{pts:0,avg:0,w:0,mp:0},eq=rankFor(s).eq;let y=top+104;
    kickAt('سجل مباريات '+sName(s),y);y+=68;T(nm(s,id),R,y+92,{z:96,w:700,max:CW,min:36});y+=150;
    const th=150,avail=bot-60-th-20-y,rh=Math.max(PS_MIN,Math.min(story?128:104,Math.floor(avail/n))),h=rh-10,f1=Math.min(40,Math.round(h*.38)),f2=Math.round(f1*.84),cr=Math.min(32,h*.34),sw=200;
    rows.forEach(x=>{const off=x.rest||x.by,mid=y+h/2;if(off){g.strokeStyle=sa(.22);g.lineWidth=2;g.setLineDash([10,8]);rr(X+1,y+1,CW-2,h-2,18);g.stroke();g.setLineDash([])}else{g.fillStyle=sa(.08);rr(X,y,CW,h,18);g.fill()}
      const cx=R-20-cr,xr=cx-cr-20;dot(cx,mid,cr,off?sa(.25):SAND);T(String(x.ri+1),cx,mid+cr*.42,{z:Math.round(cr*1.15),w:700,col:INK,al:'center'});
      if(off){T(x.rest?'راحة':(x.by.w?'كمّل مكانك ':'لعب بدالك ')+x.by.n,xr,mid+f1*.36,{z:f1,w:700,col:sa(.6),max:CW-160});y+=rh;return}
      const[a,b]=x.sc,win=a>b,ink=win?INK:SAND,mw=xr-(X+sw+28);g.fillStyle=win?LIME:sa(.1);rr(X+8,y+8,sw,h-16,14);g.fill();
      const sx=X+8+sw/2,zs=Math.round(h*.46);T(String(a),sx+16,y+h*.53,{z:zs,w:700,col:ink,al:'left',dir:'ltr'});T('–',sx,y+h*.51,{z:Math.round(zs*.8),col:ink,al:'center'});T(String(b),sx-16,y+h*.53,{z:zs,w:700,col:win?'rgba(16,38,59,.7)':sa(.7),al:'right',dir:'ltr'});
      T(win?'فوز':a<b?'خسارة':'تعادل',sx,y+h*.82,{z:Math.round(h*.25),w:700,col:win?'rgba(16,38,59,.8)':sa(.8),al:'center'});
      T((x.mate.length?'معك '+x.mate.join(' و'):'لعبت')+(x.sb?' · بديلك '+x.sb.n+(subGot(x.sb,a)!=null?' · لك '+subGot(x.sb,a):''):''),xr,y+h*.44,{z:f1,w:700,max:mw,min:16});T('ضد '+x.op.join(' و'),xr,y+h*.44+f1*1.12,{z:f2,col:sa(.75),max:mw,min:14});y+=rh});
    y=Math.min(y+10,bot-60-th);const tw=(CW-32)/3;
    [['المركز',ob.out?'—':String(i+1),ob.out?'انسحب':'من '+L.length,i<3&&i>=0&&!ob.out],[fmtOf(s).count==='pts'?'النقاط':'الأشواط',eq?String(ob.pts):ob.avg.toFixed(1),eq?'':'معدل'],['الفوز',String(ob.w),'من '+ob.mp]].forEach(([k,v,u,hl],j)=>{const x=R-j*(tw+16),c2=hl?'rgba(16,38,59,.75)':sa(.7);
      g.fillStyle=hl?LIME:sa(.08);rr(x-tw,y,tw,th,24);g.fill();T(k,x-26,y+44,{z:28,col:c2});const vw=T(v,x-26,y+th-26,{z:78,w:700,col:hl?INK:SAND,max:tw-140,min:36});if(u)T(u,x-26-vw-14,y+th-28,{z:28,col:c2,max:tw-52-vw-14})});
    return await done()}

  /* ---- full schedule for the group ---- */
  if(type==='fsched'){let y=top+104;const n=pmIds(s).length,left=mexLeft(s),f=fmtOf(s),span=fsR.length>1?`الجولات ${fsR[0]+1}–${fsR[fsR.length-1]+1}`:`الجولة ${fsR[0]+1}`;
    T(sName(s),R,y+60,{z:64,w:700,max:CW,min:36});y+=84;
    T(o.pages>1?`جدول المباريات · الجولات ${fsR[0]+1}–${fsR[fsR.length-1]+1} من ${total(s)} · صفحة ${o.page} من ${o.pages}`:left?`${span} من ${total(s)} · الباقي يتركب حسب الترتيب`:`جدول المباريات · ${n} لاعبين · ${cntW(s.schedule.length,W_RD)} · ${f.count==='pts'?s.points+' نقطة':f.count==='games'?'أول من يوصل '+f.games+' أشواط':'مجموعة 6'}`,R,y+34,{z:30,col:sa(.7),max:CW});y+=86;
    const tagW=74,colW=Math.floor((CW-tagW-70)/2),xA=R-tagW,xB=xA-colW-70;
    fsR.forEach(ri=>{const r=s.schedule[ri];T('الجولة '+(ri+1),R,y+34,{z:34,w:700,col:LIME});y+=FS.title;
      r.m.forEach((m,mi)=>{const h=FS.row-8;g.fillStyle=sa(mi%2?.05:.09);rr(X,y,CW,h,14);g.fill();const ty=y+h/2+11;
        T('م'+(mi+1),R-18,ty,{z:26,w:700,col:sa(.55)});
        T(m[0].map(id=>pn(s,ri,id)).join(' + '),xA,ty,{z:30,w:700,max:colW,min:16});
        T('ضد',xA-colW-35,ty,{z:24,col:sa(.5),al:'center'});
        T(m[1].map(id=>pn(s,ri,id)).join(' + '),xB,ty,{z:30,w:700,max:colW-10,min:16});y+=FS.row});
      if(r.rest.length){T('راحة: '+r.rest.map(id=>nm(s,id)).join('، '),R-18,y+30,{z:26,col:sa(.6),max:CW-18,min:16});y+=FS.rest}
      y+=FS.gap});
    return await done()}

  /* ---- تصاميم البوستات ---- */
  const hint=(t,y)=>T(t,W/2,y,{z:46,w:700,col:sa(.6),al:'center',max:CW}),ev=NW?evName(s):'';
  if(type==='photo'){if(!photo)hint('اختر صورة الشباب',H*.42);const n=s.players.length,one=isT(s)&&tourNo(s)===1,{xr,w0,Y}=glOpen(194);
    const nW=n>10?'لاعب':'لاعبين';one?HT('t',`أول ${n} في تاريخ ${I.name||'نقطة'}`,String(n),xr,Y(92),{z:Math.round(70*glQ(fmt)),max:w0}):HT('t',`${n} ${nW} في الملعب`,String(n),xr,Y(92),{z:Math.round(70*glQ(fmt)),max:w0});
    ET('s',`${ev} · ${dayL(sDay(s))}`,xr,Y(158),{z:Math.round(38*glQ(fmt)),max:w0});return await done()}
  if(type==='shot'){if(!photo)hint('اختر لقطة',H*.42);const who=o.who&&s.players.includes(o.who)?nm(s,o.who):'',{xr,w0,Y}=glOpen(194);
    HT('t',isT(s)?'لقطة البطولة':'لقطة اليوم','لقطة',xr,Y(94),{z:Math.round(74*glQ(fmt)),max:w0});ET('s'+(who?o.who:''),(who?who+' · ':'')+ev,xr,Y(158),{z:Math.round(38*glQ(fmt)),max:w0});return await done()}
  if(type==='light'){if(!photo)hint('اختر لقطة',H*.42);const d='كل شي في سبيل النقطة',v=tx.t!=null?tx.t:d,z0=Math.round(74*glQ(fmt)),two=v&&wOf(v,z0*.72,700)>928,{xr,w0,Y}=glOpen(two?216:144);
    if(!two)HT('t',d,'النقطة',xr,Y(98),{z:z0,max:w0});else{const L=wrap(v,w0,Math.round(62*glQ(fmt)),34,2,700);L.ls.forEach((t,i)=>T(t,xr,Y(86)+i*L.z*1.35,{z:L.z,w:700,max:w0}));rec('t',d,v,xr,Y(86),L.z,w0,'right',2)}return await done()}
  if(type==='match'){const L=closeMatches(s),x=L.find(z=>mKey(z)===o.pick)||L[0],{xl,xr,w0,q,Y}=glOpen(236);if(!x){T('ما فيه نتايج',W/2,Y(130),{z:44,al:'center'});return await done()}
    const ti=x.sc[1]>x.sc[0]?1:0,A=x.m[ti],Bm=x.m[1-ti],a=x.sc[ti],b=x.sc[1-ti],F0=fmtOf(s).count==='pts';
    const kw=ET('t',isT(s)?'مباراة البطولة':'مباراة اليوم',xr,Y(52),{z:Math.round(34*q),w:700,col:LIME,max:w0*.5});ET('d',x.d?`فرق ${cntW(x.d,F0?W_PT:W_GM)}${x.d<5?' بس':''}`:'انتهت تعادل',xl,Y(52),{z:Math.round(34*q),w:700,al:'left',max:w0-kw-30});
    const zs=Math.round(140*q),nw=w0/2-(b>9||a>9?230:190);T(String(a),W/2+44,Y(194),{z:zs,w:700,col:x.d?LIME:SAND,al:'left',dir:'ltr'});T(String(b),W/2-44,Y(194),{z:zs,w:700,al:'right',dir:'ltr'});g.fillStyle=sa(.5);rr(W/2-22,Y(142),44,10,5);g.fill();
    [[A,xr-nw/2,'a'],[Bm,xl+nw/2,'b']].forEach(([t,cx,k])=>t.forEach((id,i)=>NT(k+i+mKey(x),(i?'و':'')+pn(s,x.ri,id),cx,Y(118+i*62),nw,{z:Math.round(42*q),al:'center',one:28,mh:58*q})));return await done()}
  if(type==='duo'){const L=bestDuos(s),x=L.find(z=>mKey(z)===o.pick)||L[0],{xl,xr,w0,q,Y}=glOpen(196);if(!x){T('ما فيه فوز مسجل',W/2,Y(110),{z:44,al:'center'});return await done()}
    const a=x.sc[x.ti],b=x.sc[1-x.ti],zs=Math.round(124*q);let lx=xl;lx+=T(String(b),lx,Y(140),{z:zs,w:700,al:'left',dir:'ltr'})+22;g.fillStyle=sa(.5);rr(lx,Y(94),36,10,5);g.fill();lx+=58;lx+=T(String(a),lx,Y(140),{z:zs,w:700,col:LIME,al:'left',dir:'ltr'});
    const mw=xr-lx-36;ET('t','أفضل ثنائي',xr,Y(50),{z:Math.round(34*q),w:700,col:LIME,max:mw});NT('n'+mKey(x),x.t.map(id=>pn(s,x.ri,id)).join(' و'),xr,Y(101),mw,{z:Math.round(72*q),one:44,mh:78*q});ET('s','أعلى نتيجة جابوها سوا',xr,Y(172),{z:Math.round(32*q),max:mw,min:20});return await done()}
  if(type==='champ'||type==='quote'){const w=rankFor(s).arr.filter(x=>x.mp&&!x.out)[0],wn=w?ename(s,w):'—';
    if(type==='champ'){const y=story?1150:H-(sq?250:300),z=sq?104:124;let gr=g.createLinearGradient(0,y-230,0,y-30);gr.addColorStop(0,'rgba(16,38,59,0)');gr.addColorStop(1,'rgba(16,38,59,.95)');g.fillStyle=gr;g.fillRect(0,y-230,W,H-y+230);
      ET('k',isT(s)?'بطل '+ev:'بطل الجلسة',W/2,y,{z:42,w:700,col:LIME,al:'center',max:CW});HT('t','اللقب مع '+wn,wn,W/2,y+(sq?116:140),{z,max:CW,al:'center'});ET('s',nextTour(s)||dayL(sDay(s)),W/2,y+(sq?186:222),{z:42,al:'center',max:CW});return await done()}
    const v=tx.q||'',Q=wrap(v?`«${v}»`:o.raw||o.over?'اضغط هنا واكتب جملة الفائز':'',880,Math.round(40*glQ(fmt)),26,3,400),n=Q.ls.length,{xr,w0,q,Y}=glOpen(204+n*50);
    ET('k',`سألنا بطل ${isT(s)?I.name||'نقطة':'الجلسة'}`,xr,Y(52),{z:Math.round(34*q),w:700,col:LIME,max:w0});ET('t','وش سر الفوز؟',xr,Y(124),{z:Math.round(70*q),w:700,max:w0,min:30});
    g.fillStyle=LIME;rr(xr-8,Y(152),8,Y(178+n*50)-Y(152),4);g.fill();Q.ls.forEach((t,i)=>T(t,xr-30,Y(184+i*50),{z:Q.z,col:v?SAND:sa(.7),max:w0-30}));rec('q','',v,xr-30,Y(184),Q.z,w0-30,'right',n);
    ET('n',wn,xr-30,Y(186+n*50),{z:Math.round(32*q),w:700,max:w0-30});return await done()}
  if(type==='ba'){[['a','قبل',INK,SAND,'اختر صورة الإحماء'],['b','بعد',LIME,INK,'اختر صورة نهاية اللعب']].forEach(([k,d,bg,ink,h],i)=>{const b=phBox('ba',fmt,i);
      if(!(i?o.photo2:o.photo)){g.fillStyle=i?'#17344F':INK;g.fillRect(0,b.y,W,b.h);hint(h,b.y+b.h*.55)}
      const v=tx[k]!=null?tx[k]:d,z=v?fit(v,600,sq?66:80,30,700):80,w=(v?g.measureText(v).width:60)+80,bh=z*1.5,y=b.y+b.h-(i&&story?220:36)-bh;if(v){g.fillStyle=bg;rr(W-44-w,y,w,bh,26);g.fill()}T(v,W-84,y+bh*.68,{z,w:700,col:ink});rec(k,d,v,W-84,y+bh*.68,z,w-80,'right')});
    g.fillStyle=SAND;g.fillRect(0,H/2-7,W,14);dot(W/2,H/2,56,INK);dot(W/2,H/2,42,LIME);
    if(!o.photo){/* الشعار انرسم تحت لون النص الفاضي */hdr()}return await done()}
  if(type==='nums'&&photo){const b=phBox('nums',fmt),gr=g.createLinearGradient(0,b.h-190,0,b.h);gr.addColorStop(0,'rgba(16,38,59,0)');gr.addColorStop(1,INK);g.fillStyle=gr;g.fillRect(0,b.h-190,W,190.5);g.fillStyle=INK;g.fillRect(0,b.h,W,H-b.h);
    const M=closeMatches(s).length,n=s.players.length,r=doneCount(s),nn=isT(s)?evName(s):'لعب اليوم',ty=b.h+(sq?48:72),y=ty+(sq?36:50),h=story?340:sq?H-60-y:H-74-y,bw=(CW+48-40)/3;HT('t',nn+' بالأرقام','بالأرقام',R+24,ty,{z:sq?66:78,max:CW+48});
    const wd=(k,a)=>k>=3&&k<=10?a[2]:a[3];[[n,n>10?'لاعب':'لاعبين'],[r,wd(r,W_RD)],[M,wd(M,W_MT)]].forEach(([v,l],i)=>{const x=R+24-bw-i*(bw+20);g.fillStyle=sa(.08);rr(x,y,bw,h,36);g.fill();T(String(v),x+bw/2,y+h*.62,{z:Math.round(h*.58),w:700,col:LIME,al:'center',max:bw-40});T(l,x+bw/2,y+h*.87,{z:sq?38:44,al:'center'})});return await done()}

  /* ---- تصاميم الأرقام على أرضية الملعب: عنوان صغير فوق، الرسمة، ثم الاسم والسطور تحت ---- */
  const NB=(title,sub,k='')=>{const Z=story?{b:309,t:424,y0:570,y1:1236,h:1412,z:112,s:48}:sq?{b:68,t:160,y0:262,y1:742,h:896,z:86,s:38}:{b:89,t:236,y0:360,y1:876,h:1096,z:104,s:46};Z.xr=W-68;Z.w=W-136;turf(g,W,H,Z.b,Z.h-66);brandTop(Z.b);
    ET('k'+k,title,Z.xr,Z.t,{z:sq?52:60,w:700,col:LIME,max:620});ET('d',(isT(s)?'بطولة ':'لعب ')+fmtDate(sDay(s),{day:'numeric',month:'long'})+(sub?' · '+sub:''),Z.xr,Z.t+(sq?44:52),{z:sq?30:34,max:620});
    Z.end=(t,hl,L,k='')=>{HT('t'+k,t,hl,Z.xr,Z.h,{z:Z.z,max:Z.w});L.filter(Boolean).forEach((x,i)=>ET('s'+i+k,x,Z.xr,Z.h+Z.s*((sq?1.8:1.62)+i*1.42),{z:Z.s,max:Z.w,min:24}))};return Z};
  /* نفس العناصر ومعها صورة اللاعب في لوح تحت. الكبير: الكتابة فوق والرسمة تحتها بالعرض. القصير: الكتابة يمين والرسمة يسار. draw ياخذ مكان الرسمة */
  const GP=({k,sub,n,hl,L,key=''},draw)=>{const lv=gszOf(o.sz),dt=(isT(s)?'بطولة ':'لعب ')+fmtDate(sDay(s),{day:'numeric',month:'long'})+(sub?' · '+sub:'');L=L.filter(Boolean);
    if(lv){const h=H*(GSZ[lv]+(sq?.06:0)),u=Math.min(1.45,1+(h/486-1)*.55),{xl,xr,w0,b}=glOpen(h/glQ(fmt)),Y=v=>b.y+v*u,z=v=>Math.round(v*u);
      const kw=ET('k'+key,k,xr,Y(52),{z:z(36),w:700,col:LIME,max:w0*.5});ET('d',dt,xl,Y(51),{z:z(25),col:sa(.9),al:'left',max:w0-kw-24,min:18});
      const hw=T(hl,xl,Y(131),{z:z(60),w:700,col:LIME,al:'left',max:w0*.48,min:34});NT('n'+key,n,xr,Y(110),w0-hw-30,{z:z(62),mh:z(84),one:40});
      L.forEach((t,i)=>ET('s'+i+key,t,xr,Y(180+i*38),{z:z(28),max:w0,min:20}));/* الرسمة تطلع لجنب السطور: العالي منها يسار والسطور يمين */
      draw({x0:xl,x1:xr,y0:Y(158),y1:b.y+b.h-z(58),yn:b.y+b.h-z(22),u,big:1});return}
    const q0=story?1.25:1,{xl,xr,w0,b}=glOpen((sq?262:276)*(story?1.25/glQ(fmt):1)),Y=v=>b.y+v*q0*(sq?.95:1),cw=story?500:530,mw=w0-cw-26,z=v=>Math.round(v*q0);
    ET('k'+key,k,xr,Y(44),{z:z(30),w:700,col:LIME,max:mw});ET('d',dt,xr,Y(76),{z:z(22),col:sa(.9),max:mw,min:16});
    NT('n'+key,n,xr,Y(118),mw,{z:z(52),mh:z(66),one:34});T(hl,xr,Y(188),{z:z(42),w:700,col:LIME,max:mw});L.forEach((t,i)=>ET('s'+i+key,t,xr,Y((L.length>1?220:226)+i*30),{z:z(23),max:mw,min:15}));
    draw({x0:xl,x1:xl+cw,y0:Y(20),y1:Y(222),yn:Y(254)})};
  const bar=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
  /* مشوار الفائز: عمود لكل جولة من اليمين، ارتفاعه مجموعه، واللي كسبه في الجولة بلون الكورة */
  if(type==='path'){const V=winRuns(s),pts=fmtOf(s).count==='pts',per=`${pts?'نقاطه':'أشواطه'} في كل جولة`;if(!V){NB('مشوار الفائز',per);return await done()}
    const {w,rows}=V,n=rows.length,
      bars=({cx,sx,y1,k,br,nz,lz,yn})=>{const bw=sx*(photo?.82:.74),x0=cx+(n-1)/2*sx;nz=Math.min(nz,sx*.42);lz=Math.min(lz,bw*(photo?.52:.46));
        rows.forEach((x,i)=>{const cx=x0-i*sx,h0=(x.sum-(x.got||0))*k,h1=(x.got||0)*k,y=y1-h0-h1;let tipY=y;bar(cx-bw/2,y1-h0,bw,h0,sa(.3));bar(cx-bw/2,y,bw,h1,LIME);
          const lab=x.rest?'راحة':'+'+x.got,inn=!x.rest&&h1>=lz*1.25;if(!inn)tipY=y-lz*1.3;if(i===n-1)seatsBall(g,cx,tipY-br-4,br,-25);T(lab,cx,inn?y+h1/2+lz*.36:y-lz*.4,{z:x.rest?Math.min(lz,bw*.42):lz,w:700,col:inn?INK:x.rest?SAND:LIME,al:'center',dir:x.rest?'rtl':'ltr'});
          T(String(x.ri+1),cx,yn||y1+nz*1.4,{z:nz,w:700,col:sa(.85),al:'center'})})};
    const D=cntW(w.d,['تعادل واحد','تعادلين','تعادلات','تعادل']),WN=cntW(w.w,['فوز واحد','فوزين','انتصارات','فوز']),LS=cntW(w.l,['خسارة وحدة','خسارتين','خسارات','خسارة']),mates=new Set(s.schedule.flatMap((r,ri)=>r.m.flatMap(m=>m)).filter(t=>t.includes(w.id)).flat()),
      all=!w.team&&!Object.keys(s.subs||{}).some(k=>Object.keys(s.subs[k]||{}).length)&&rows.length===s.schedule.length&&s.players.every(id=>mates.has(id)),tot=`${w.pts} ${unitW(fmtOf(s),w.pts)}`,
      L=[w.l?[w.w&&WN,w.d&&D,LS].filter(Boolean).join(' و'):`${cntW(w.mp,W_MT)} بدون ولا خسارة`+(w.w&&w.d?`: ${WN} و${D}`:''),!rankFor(s).eq?`معدله ${w.avg.toFixed(1)} في المباراة`:all?'وكل لاعب في البطولة كان شريكه مرة على الأقل':''];
    if(photo){GP({k:'مشوار الفائز',sub:per,n:ename(s,w),hl:tot,L},Q=>{const u=Q.u||1,sx=Math.min(Q.big?118:72,(Q.x1-Q.x0)/n),br=Q.big?28*u:story?24:19,lz=Math.min(Q.big?34*u:26,sx*.43);bars({cx:Q.x0+sx*n/2,sx,y1:Q.y1,k:(Q.y1-Q.y0-2*br-4-lz*1.3)/Math.max(1,w.pts),br,nz:Q.big?30*u:26,lz,yn:Q.yn})});return await done()}
    const Z=NB('مشوار الفائز',per);bars({cx:W/2,sx:Math.min(story?116:104,(CW+30)/n),y1:Z.y1,k:(Z.y1-Z.y0-(story?0:sq?-20:-70)-(sq?44:0))/Math.max(1,w.pts),br:sq?46:60,nz:36,lz:34});
    Z.end(`${ename(s,w)} ${tot}`,tot,L);
    return await done()}
  /* صراع الصدارة: مركز الثلاثة الأوائل بعد كل جولة، من اليمين لليسار مثل باقي الرسومات */
  if(type==='race'){const Z=NB('صراع الصدارة','المركز بعد كل جولة'),{R:RR,fin,P:RP}=rankRuns(s),top3=fin.slice(0,3),N=RR.length;if(top3.length<3||N<2)return await done();
    const COL=[LIME,SAND,'#FF9E73'],wp=RP[top3[0].id],wn=ename(s,top3[0]);let k=N-1;while(k>0&&wp[k-1]===1)k--;
    const mxR=Math.max(3,...top3.flatMap(o=>RP[o.id].filter(Boolean))),xr=Z.xr-66,xl=68+262,yt=Z.y0+(sq?14:20),yb=Z.y1-20,sp=(yb-yt)/(mxR-1),px=i=>xr-(xr-xl)*i/(N-1),py=v=>yt+sp*(v-1),nz=Math.min(36,sp*.7),bh=Math.min(sp*.84,80);
    g.fillStyle='rgba(205,235,75,.16)';rr(56,yt-bh/2,W-112,bh,18);g.fill();
    for(let v=1;v<=mxR;v++){if(v>1){g.strokeStyle=sa(.18);g.lineWidth=2;g.beginPath();g.moveTo(xl,py(v));g.lineTo(xr,py(v));g.stroke()}T(String(v),Z.xr-14,py(v)+nz*.36,{z:Math.round(nz),w:700,col:sa(v<4?1:.8),al:'center'})}
    const rz=Math.min(36,(xr-xl)/N*.62);RR.forEach((ri,i)=>T(String(ri+1),px(i),yb+(sq?52:62),{z:rz,w:700,col:sa(.85),al:'center'}));
    /* المتعادلين في نفس الجولة يطلعون جنب بعض بدل ما يغطي واحد على الثاني */
    const at=(j,i)=>{const v=RP[top3[j].id][i],G=[0,1,2].filter(q=>RP[top3[q].id][i]===v);return v&&[px(i),py(v)+(G.indexOf(j)-(G.length-1)/2)*Math.min(20,sp*.42)]},lw=sq?8:10,dr=Math.min(15,sp*.28);
    [2,1,0].forEach(j=>{const Q=RP[top3[j].id].map((v,i)=>at(j,i));g.lineJoin=g.lineCap='round';[['#175A84',lw+8],[COL[j],lw]].forEach(([c0,w])=>{g.strokeStyle=c0;g.lineWidth=w;g.beginPath();let on=false;Q.forEach(q=>{if(!q)return;on?g.lineTo(...q):g.moveTo(...q);on=true});g.stroke()});
      Q.forEach((q,i)=>{if(!q||!j&&i===N-1)return;dot(...q,dr+4,'#175A84');dot(...q,dr,COL[j])})});
    const br=Math.min(sq?34:42,sp*.62);seatsBall(g,px(N-1),py(1),br,-25);
    top3.forEach((o,j)=>{const x=xl-(j?dr:br)-18,mh=Math.min(sp*.92,100);NT('n'+j,ename(s,o),x,py(j+1),x-68,{z:Math.round(Math.min(story?42:38,mh*.7)),mh,one:28})});
    const from=RR[k]+1,hl=k===0?'متصدر من البداية':k===N-1?'تصدّر بآخر جولة':`تصدّر من الجولة ${from}`;
    Z.end(`${wn} ${hl}`,hl,[k===0?'مسك الصدارة من أول جولة وما تركها':k===N-1?'خطف الصدارة في آخر لحظة':'مسك الصدارة وما تركها لين النهاية']);
    return await done()}
  /* أكبر قفزة: كل عمود مركز، والكورة تنط من أبعد مركز وصله إلى مركزه الأخير */
  if(type==='jump'){const L=bigJumps(s),x=L.find(z=>z.id===o.pick)||L[0],key=x?x.id:'',kt=!x||x.d===L[0].d?'أكبر قفزة':'قفزة قوية';if(!x){NB(kt,'');return await done()}
    const up=`صعد ${cntW(x.d,W_PL)}`,sub=`من ${ordM(x.from)} بعد الجولة ${x.ri+1} إلى ${ordM(x.to)}`;
    const n=x.d+1,steps=({cx,sx,yb,h0,h1,br,nz:nz0})=>{const bw=sx*.76,x0=cx+(n-1)/2*sx,hi=i=>h0+(h1-h0)*i/(n-1),bx=i=>x0-sx*i;
      for(let i=0;i<n;i++){const e=i===n-1,nz=Math.min(nz0,bw*.62,h0*.6);bar(bx(i)-bw/2,yb-hi(i),bw,hi(i),e?LIME:sa(i?.3:.5));T(String(x.from-i),bx(i),yb-hi(i)+nz*1.12,{z:Math.round(nz),w:700,col:e||!i?INK:SAND,al:'center'})}
      const b0=Math.min(br,sx*.6),p0=[bx(0),yb-hi(0)-b0-(photo?4:10)],p1=[bx(n-1),yb-hi(n-1)-b0-4],cp=[p0[0]-(p0[0]-p1[0])*.35,p1[1]-b0*.6],pt=t=>[0,1].map(k=>(1-t)**2*p0[k]+2*t*(1-t)*cp[k]+t*t*p1[k]),nd=Math.max(7,Math.round(Math.hypot(p0[0]-p1[0],p0[1]-p1[1])/(photo?26:44))),ds=photo?.6:1;
      for(let i=1;i<nd;i++){const[a,b]=pt(i/nd);if(Math.hypot(a-p1[0],b-p1[1])<b0*1.4||Math.hypot(a-p0[0],b-p0[1])<b0*1.3)continue;dot(a,b,(4+5*i/nd)*ds,`rgba(205,235,75,${.4+.55*i/nd})`)}
      seatsRing(g,...p0,b0*.94,b0*.12);seatsBall(g,...p1,b0,-25)};
    if(photo){GP({k:kt,n:ename(s,x.o),hl:up,L:[`من ${ordM(x.from)} بعد الجولة ${x.ri+1}`,`إلى ${ordM(x.to)} في النهاية`],key},Q=>{const u=Q.u||1,sx=Math.min(Q.big?190:112,(Q.x1-Q.x0)/n),br=Q.big?34*u:story?30:24,h=Q.yn-Q.y0-(Q.big?20*u:0);steps({cx:Q.x0+sx*n/2,sx,yb:Q.yn,h0:h*.3,h1:h-2*br-6,br,nz:Q.big?60*u:42})});return await done()}
    const Z=NB(kt,'',key),yb=Z.y1+(sq?40:50),br=sq?46:60;steps({cx:W/2,sx:Math.min(210,(CW+30)/n),yb,h0:(yb-Z.y0)*.26,h1:yb-Z.y0-(story?0:sq?-10:-60)-br*.4,br,nz:76});
    Z.end(`${ename(s,x.o)} ${up}`,up,[sub],key);
    return await done()}

  /* ---- block layouts ---- */
  const B=[],box=(x,y,w,h,k,v)=>{g.fillStyle=sa(.07);rr(x,y,w,h,22);g.fill();T(k,x+w-28,y+40,{z:24,col:sa(.6)});T(v,x+w-28,y+h-26,{z:34,w:700,max:w-56,min:20})};
  const big=(x,y,w,h,k,v,sub,hl)=>{g.fillStyle=hl?LIME:sa(.07);rr(x,y,w,h,24);g.fill();const ink=hl?INK:SAND;T(k,x+w-28,y+44,{z:26,col:hl?'rgba(16,38,59,.7)':sa(.6),max:w-56});
    const vz=Math.round(Math.min(h*.46,96)),vw=T(v,x+w-28,y+h-30,{z:vz,w:700,col:hl?INK:ink,max:w-56,min:30});if(sub)T(sub,x+w-28-vw-14,y+h-32,{z:28,col:hl?'rgba(16,38,59,.7)':sa(.6),max:Math.max(40,w-56-vw-14),min:16})};
  const dt=ppDate(P.date),reg=()=>{if(I.wa)B.push([150,y=>{T('للتسجيل واتساب فقط',W/2,y+36,{z:30,col:sa(.7),al:'center'});T(I.wa,W/2,y+138,{z:96,w:700,col:LIME,al:'center',dir:'ltr',max:CW})}])};
  const dateBlk=()=>{if(!dt)return;B.push([story?240:220,y=>{const dw=T(dt.day,R,y+(story?220:200),{z:story?240:220,w:700,col:LIME});T(dt.month,R-dw-30,y+(story?120:110),{z:72,w:700});T(dt.wd,R-dw-30,y+(story?185:172),{z:44,col:sa(.7)})}])};
  const kick=(t,k)=>B.push([40,y=>k?ET(k,t,R,y+32,{z:32,w:700,col:LIME,max:CW}):kickAt(t,y)]);
  const eqOf=x=>rankFor(x).eq,valOf=(x,ob)=>eqOf(x)?String(ob.pts):ob.avg.toFixed(1),unitOf=(x,ob)=>eqOf(x)?unitW(fmtOf(x),ob.pts):'معدل';
  if(type==='announce'){
    kick(P.title||'البطولة القادمة');dateBlk();
    const fx=[['الوقت',P.time],['المكان',P.venue],['المستوى',P.level],['الرسوم',P.fee]].filter(x=>x[1]);
    const bw=(CW-16)/2,bh=story?130:116,rows=Math.ceil(fx.length/2);
    if(fx.length)B.push([rows*bh+(rows-1)*16,y=>fx.forEach(([k,v],i)=>box(i%2?X:X+bw+16,y+Math.floor(i/2)*(bh+16),bw,bh,k,v))]);
    if(P.prize)B.push([story?150:130,y=>{const two=!!P.prize2,w1=two?(CW-16)/2:CW,h=story?150:130;g.fillStyle=LIME;rr(R-w1,y,w1,h,22);g.fill();
      T('جائزة المركز الأول',R-28,y+44,{z:26,col:'rgba(16,38,59,.7)'});T(P.prize,R-28,y+h-30,{z:48,w:700,col:INK,max:w1-56});
      if(two){g.strokeStyle=sa(.3);g.lineWidth=3;rr(X+1.5,y+1.5,w1-3,h-3,22);g.stroke();T('المركز الثاني',X+w1-28,y+44,{z:26,col:sa(.6)});T(P.prize2,X+w1-28,y+h-34,{z:32,w:700,max:w1-56,min:18})}}]);
    if(P.players||P.fmt)B.push([40,y=>T([P.players?P.players+' لاعبين فقط':'',P.fmt].filter(Boolean).join(' · '),W/2,y+34,{z:32,w:700,col:sa(.8),al:'center',max:CW})]);
    reg();
  }else if(type==='winner'){
    const a=rankFor(s).arr.filter(x=>x.mp&&!x.out),w=a[0]||{pts:0,avg:0},wdate=fmtDate(sDay(s),{weekday:'long',day:'numeric',month:'long'});
    const kt=isT(s)?'بطل '+(s.name||'البطولة'):'بطل الجلسة · '+fmtDate(sDay(s),{day:'numeric',month:'long'}),rest=[[2,a[1]],[3,a[2]]].filter(x=>x[1]).map(([k,v])=>[k,ename(s,v)]);
    if(glass){/* شريط قصير تحت: اللاعب هو الصورة */
      const{xl,xr,w0,q,Y}=glOpen(rest.length?256:200),r=44*q,cx=xl+r+12*q,cy=Y(84),mw=w0-2*r-44*q;
      ET('k',kt,xr,Y(48),{z:Math.round(30*q),w:700,col:LIME,max:mw});ET('n',a[0]?ename(s,a[0]):'—',xr,Y(114),{z:Math.round(72*q),w:700,max:mw,min:30});
      dot(cx,cy,r+12*q,'rgba(205,235,75,.2)');dot(cx,cy,r,LIME);T('1',cx,cy+r*.36,{z:Math.round(r*1.05),w:700,col:INK,al:'center'});
      const ow=T(`${valOf(s,w)} ${unitOf(s,w)} · ${wdate}`,xr,Y(178),{z:Math.round(28*q),max:w0*.52});
      ET('f','مبروك للبطل، وشكراً لكل اللاعبين',xl,Y(178),{z:Math.round(25*q),col:sa(.85),al:'left',max:w0-ow-24});
      if(rest.length){const bw=(w0-24)/2;rest.forEach(([k,v],i)=>{const x=xr-i*(bw+24),cy=Y(220);dot(x-20,cy,20,SAND);T(String(k),x-20,cy+9,{z:25,w:700,col:INK,al:'center'});T(v,x-54,cy+11,{z:Math.round(30*q),w:700,max:bw-54,min:18})})}
      return await done()}
    kick(kt,'k');
    B.push([story?300:230,y=>{const r=story?140:105,cx=W/2,cy=y+r+10;dot(cx,cy,r+26,'rgba(205,235,75,.15)');dot(cx,cy,r,LIME);T('1',cx,cy+r*.36,{z:r*1.05,w:700,col:INK,al:'center'})}]);
    B.push([story?150:130,y=>ET('n',a[0]?ename(s,a[0]):'—',R,y+(story?120:105),{z:story?120:104,w:700,max:CW,min:40})]);
    B.push([50,y=>T(`${valOf(s,w)} ${unitOf(s,w)} · ${wdate}`,R,y+40,{z:36,col:sa(.8),max:CW})]);
    if(rest.length)B.push([110,y=>{const bw=rest.length>1?(CW-16)/2:CW;rest.forEach(([k,v],i)=>{const x=R-bw-i*(bw+16);g.fillStyle=sa(i?.07:.12);rr(x,y,bw,110,22);g.fill();
      dot(x+bw-58,y+55,30,SAND);T(String(k),x+bw-58,y+67,{z:34,w:700,col:INK,al:'center'});T(v,x+bw-104,y+68,{z:36,w:700,max:bw-140,min:18})})}]);
    B.push([44,y=>ET('f','مبروك للبطل، وشكراً لكل اللاعبين',W/2,y+34,{z:30,col:sa(.65),al:'center'})]);
  }else if(type==='card'){
    const {arr}=rankFor(s),L=arr.filter(x=>x.mp),i=L.findIndex(x=>x.team?x.team.includes(o.pid):x.id===o.pid),ob=L[i]||{pts:0,avg:0,w:0,mp:0},rk=i+1;
    const tc=s.done&&isT(s)?(VIEWC?(s._tc||{})[o.pid]||0:tourCount(s,o.pid)):0,MS=[[25,'#D4A84B'],[10,LIME],[5,SAND]].find(x=>x[0]===tc),BN=I.name||'نقطة';
    const RP=isT(s)&&s.done&&!ob.out&&ob.id?rankPath(s,ob.id):null,chart=RP&&RP.path.filter(v=>v).length>=3;
    if(glass){/* كل عناصر البطاقة في شريط قصير تحت، عشان يبان اللاعب: الاسم وجنبه الأرقام، خط المركز، السطر الأخير. والوسام فوق على الطرف */
      const foot=chart?256:166,{q,xl,xr,w0,Y}=glOpen(foot+24),tw=146*q,th=104*q,nw=w0-3*tw-16-28,full=nm(s,o.pid),ws=full.split(' ');
      ET('k',sName(s),xr,Y(50),{z:Math.round(28*q),w:700,col:LIME,max:nw});
      let ls=[full],z=fit(full,nw,Math.round(76*q),24);if(z<46*q&&ws.length>1){for(let k=1;k<ws.length;k++){const l=[ws.slice(0,k).join(' '),ws.slice(k).join(' ')],v=Math.min(...l.map(t=>fit(t,nw,Math.round(38*q),24)));if(ls.length<2||v>z){z=v;ls=l}}}
      ls.forEach((t,k)=>T(t,xr,Y(ls.length>1?88+k*38:112),{z,w:700,max:nw,min:20}));
      [['المركز',ob.out?'—':String(rk),ob.out?'انسحب':'من '+L.length,rk<=3&&!ob.out],[(eqOf(s)?'':'معدل ')+(fmtOf(s).count==='pts'?'النقاط':'الأشواط'),valOf(s,ob),''],['الفوز',String(ob.w),'من '+ob.mp]].forEach(([k,v,u,hl],i)=>{const x=xl+(3-i)*tw+(2-i)*8,y=Y(22),ink2=hl?'rgba(16,38,59,.85)':sa(.88);
        g.fillStyle=hl?LIME:sa(.12);rr(x-tw,y,tw,th,18);g.fill();T(k,x-14,y+32*q,{z:Math.round(23*q),w:hl?700:400,col:ink2,max:tw-28,min:16});
        const vw=T(v,x-14,y+86*q,{z:Math.round(56*q),w:700,col:hl?INK:SAND,max:tw-28,min:30});if(u)T(u,x-14-vw-8,y+85*q,{z:Math.round(23*q),col:ink2,max:tw-28-vw-8,min:14})});
      if(chart){T('مركزك بعد',xr,Y(168),{z:Math.round(24*q),col:sa(.88)});T('كل جولة',xr,Y(198),{z:Math.round(24*q),col:sa(.88)});
        const A={xr:xr-190*q,xl:xl+52,yt:Y(152),yb:Y(188),yn:Y(218),l0:xl+52,l1:xr-190*q,r:[10,7],z:[Math.round(34*q),Math.round(21*q)],side:32,nc:sa(.8)};axis(RP,A);plot(RP,A)}
      const ty=Y(foot),fz=Math.round(25*q),half=(w0-28)/2,ft=MS?`وسام الحضور · ${tc} ${tc>10?'بطولة':'بطولات'} مع ${BN}`:tc===1?`أهلاً في ${BN} · أول بطولة`:tc>1?`البطولة ${tc} مع ${BN}`:'',th1='شكراً على مشاركتك، نشوفك في الجاية';
      if(ft){T(ft,xr,ty,{z:fz,w:700,col:MS?MS[1]:tc===1?LIME:SAND,max:half,min:18});ET('f',th1,xl,ty,{z:fz,col:sa(.85),al:'left',max:half,min:18})}
      else ET('f',th1,W/2,ty,{z:fz,col:sa(.85),al:'center',max:w0});
      if(MS){const mw=74*q,mh=100*q,my=top+(I.tag&&I.handle?90:70);g.fillStyle='rgba(16,38,59,.72)';rr(X-8,my-8,mw+16,mh+16,18);g.fill();medal(X,my,mw,mh,MS[1],tc)}
      return await done()}
    if(story)B.push([50,y=>ET('k',sName(s),R,y+40,{z:42,w:700,col:LIME,max:CW,min:28})]);else kick(sName(s),'k');
    if(story){/* الاسم كبير وكامل دايماً: سطر، وإذا طويل سطرين */
      const full=nm(s,o.pid),ws=full.split(' ');let ls=[full],z=fit(full,CW,190,40);
      if(z<130&&ws.length>1){let best=null;for(let j=1;j<ws.length;j++){const l=[ws.slice(0,j).join(' '),ws.slice(j).join(' ')],q=Math.min(...l.map(t=>fit(t,CW,150,40)));if(!best||q>best.q)best={q,l}}if(best.q>z){z=best.q;ls=best.l}}
      B.push([z*1.12*ls.length+z*.12,y=>ls.forEach((t,j)=>T(t,R,y+z*(.95+1.12*j),{z,w:700,max:CW}))])}
    else B.push([116,y=>T(nm(s,o.pid),R,y+96,{z:96,w:700,max:CW,min:40})]);
    if(MS){const mh=sq?150:210;B.push([mh,y=>{const col=MS[1],h=mh,w=h*.74,x0=R-w;g.fillStyle='rgba(255,255,255,.05)';rr(X,y,CW,h,28);g.fill();
      medal(x0-22,y+16,w,h-32,col,tc);
      const tx=x0-60;T('وسام الحضور',tx,y+h/2-(story?34:28),{z:story?30:26,col:col});T(`${tc} ${tc>10?'بطولة':'بطولات'} مع ${BN}`,tx,y+h/2+(story?36:30),{z:story?56:48,w:700,max:tx-X-28,min:24})}])}
    else if(tc===1)B.push([56,y=>{const t='أهلاً في '+BN+' · أول بطولة',tw=(g.font=F(700,30),g.measureText(t).width)+56;g.strokeStyle=LIME;g.lineWidth=3;rr(R-tw,y,tw,56,28);g.stroke();T(t,R-28,y+38,{z:30,w:700,col:LIME})}]);
    else if(tc>1)B.push([44,y=>T(`البطولة ${tc} مع ${BN}`,R,y+34,{z:story?42:34,w:700,col:sa(.75)})]);
    const bh=176,bw=(CW-32)/3;
    if(story){const left=top+54,used=B.reduce((t,b)=>t+b[0],0),h=chart?Math.max(290,Math.min(390,bot-40-left-used-(MS?0:44)-6*34-330)):460;
      B.push([h,y=>{const hl=rk<=3&&!ob.out,w1=Math.round(CW*.56),w2=CW-w1-16,x1=R-w1,h2=(h-16)/2,cy=y+h/2,sub=hl?'rgba(16,38,59,.75)':sa(.75);
        g.fillStyle=hl?LIME:sa(.1);rr(x1,y,w1,h,32);g.fill();T('المركز',R-40,y+66,{z:46,w:700,col:sub});
        if(ob.out)T('انسحب',R-40,y+h-60,{z:110,w:700,max:w1-80});
        else{const z=Math.min(300,h*.74),nw=T(String(rk),R-40,y+h-44,{z,w:700,col:hl?INK:SAND,max:w1-230,min:120});T('من '+L.length,R-40-nw-26,y+h-48,{z:58,w:700,col:sub,max:w1-80-nw-26})}
        [['النقاط',valOf(s,ob),eqOf(s)?'':'معدل'],['الفوز',String(ob.w),'من '+ob.mp]].forEach(([k,v,u],j)=>{const yy=y+j*(h2+16);g.fillStyle=sa(.07);rr(X,yy,w2,h2,28);g.fill();T(k,X+w2-30,yy+50,{z:36,col:sa(.75)});
          const vw=T(v,X+w2-30,yy+h2-26,{z:Math.min(120,(h2-84)/.74),w:700,max:w2-60-(u?110:0),min:50});if(u)T(u,X+w2-30-vw-18,yy+h2-28,{z:38,col:sa(.75),max:w2-60-vw-18})})}])}
    else B.push([bh,y=>{big(R-bw,y,bw,bh,'المركز',ob.out?'—':String(rk),ob.out?'انسحب':'من '+L.length,rk<=3&&!ob.out);
      big(R-2*bw-16,y,bw,bh,'النقاط',valOf(s,ob),eqOf(s)?'':'معدل');big(X,y,bw,bh,'الفوز',String(ob.w),'من '+ob.mp)}]);
    if(chart){const h=story?Math.max(270,Math.min(420,bot-40-top-54-B.reduce((t,b)=>t+b[0],0)-(MS?0:44)-6*34)):sq?196:280;B.push([h,y=>{g.fillStyle=sa(.07);rr(X,y,CW,h,24);g.fill();T('مركزك بعد كل جولة',R-28,y+(story?54:46),{z:story?36:26,col:sa(story?.75:.6)});
      const A={xr:R-64,xl:X+64,yt:y+(story?138:112),yb:y+h-(story?86:74),yn:y+h-24,l0:X+28,l1:R-28,r:story?[17,10]:[13,8],z:story?[46,32]:[32,22],lift:story?28:24,nc:sa(story?.65:.5)};axis(RP,A);
      if(o.chart){const cv=document.createElement('canvas');cv.width=CW;cv.height=h;cv.getContext('2d').drawImage(c,X,y,CW,h,0,0,CW,h);o.chart({cover:cv,x:X,y,w:CW,h,W,H,from:30/CW,to:1-30/CW})}
      plot(RP,A)}])}
    if(!story||!MS)B.push([44,y=>ET('f','شكراً على مشاركتك، نشوفك في الجاية',W/2,y+34,{z:story?38:30,col:sa(story?.75:.65),al:'center',max:CW})]);
  }else if(type==='nums'){
    const {arr}=standings(s),L=arr.filter(x=>x.mp),w=L.filter(x=>!x.out)[0],M=closeMatches(s),ptsAll=M.reduce((a,x)=>a+x.sc[0]+x.sc[1],0);
    kick(sName(s),'k');
    B.push([50,y=>T(fmtDate(sDay(s),{weekday:'long',day:'numeric',month:'long',year:'numeric'}),R,y+38,{z:36,col:sa(.8),max:CW})]);
    const bh=story?210:170,bw=(CW-16)/2;
    B.push([bh*2+16,y=>{[['لاعبين',s.players.length],['مباريات',M.length],['جولات',doneCount(s)],['نقطة انلعبت',ptsAll]].forEach(([k,v],i)=>big(i%2?X:X+bw+16,y+Math.floor(i/2)*(bh+16),bw,bh,k,String(v)))}]);
    if(w)B.push([story?160:140,y=>{const h=story?160:140;g.fillStyle=LIME;rr(X,y,CW,h,24);g.fill();T('البطل',R-28,y+44,{z:26,col:'rgba(16,38,59,.7)'});
      const vw=T(`${valOf(s,w)} ${unitOf(s,w)}`,X+28,y+h-36,{z:44,w:700,col:INK,al:'left'});T(ename(s,w),R-28,y+h-34,{z:56,w:700,col:INK,max:CW-56-vw-30,min:24})}]);
  }
  const y0=top+54,y1=bot-40,sum=B.reduce((a,b)=>a+b[0],0),gap=Math.max(16,Math.min(story?110:80,(y1-y0-sum)/(B.length+1)));
  let y=y0+Math.max(gap,(y1-y0-sum-gap*(B.length-1))/2);
  B.forEach(([h,d])=>{d(y);y+=h+gap});
  return await done();
}
const imgFiles=(b,name)=>{const bs=(Array.isArray(b)?b:[b]).filter(Boolean);
  return bs.map((x,i)=>{let n=bs.length>1?name.replace(/(\.\w+)$/,`-${i+1}$1`):name;if(x.type==='image/jpeg')n=n.replace(/\.png$/,'.jpg');return new File([x],n,{type:x.type||'image/png'})})};
function dlFiles(files){files.forEach((f,i)=>setTimeout(()=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)},i*400));toast(files.length>1?`انحفظت ${files.length} صور`:'انحفظت الصورة')}
/* الملفات لحالها بدون title أو text: سفاري يحول العنوان إلى نص مع الصورة، فيختفي «حفظ الصورة» من قائمة الآيفون */
async function shareBlob(b,name){const files=imgFiles(b,name);if(!files.length)return;
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files});return}catch(e){if(e&&e.name==='AbortError')return}}
  dlFiles(files)}
/* الآيباد يعرّف نفسه كماك، فنفرقه باللمس */
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
/* الحفظ: ملف ينزل مباشرة. الآيفون ما يسمح لتطبيق ويب يحط صورة في «الصور» إلا من قائمته، فنفتحها */
async function saveBlob(b,name){const files=imgFiles(b,name);if(!files.length)return;
  if(IOS&&navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files})}catch(e){if(e&&e.name!=='AbortError')toast('ما فتحت القائمة، اضغط حفظ مرة ثانية')}return}
  dlFiles(files)}
const saveHint=()=>IOS?'<p class="foot svh">من القائمة اختر «حفظ الصورة» أو <bdi>Save Image</bdi></p>':'';
const shareSave=(sh,sv,l='مشاركة',n=1)=>`<div class="two"><button class="btn pri" id="${sh}">${l}</button><button class="btn sec" id="${sv}">${n>1?'حفظ الصور':'حفظ الصورة'}</button></div>${saveHint()}`;
async function imgSheet(title,mk,name,back){openSheet(`<h4>${esc(title)}</h4><p class="ldc">${LDB}جاري تجهيز الصورة…</p><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`);
  let b=null;try{b=await mk()}catch(e){console.error(e)}if(!$('#sheetbg').classList.contains('on'))return;
  if(!b){$('#sheet').innerHTML=`<div class="grab"></div><h4>${esc(title)}</h4><p>ما قدرت أجهز الصورة.</p><button class="btn sec" data-close="1">إغلاق</button>`;return}
  (imgSheet.urls||[]).forEach(u=>URL.revokeObjectURL(u));const bs=Array.isArray(b)?b:[b];imgSheet.urls=bs.map(x=>URL.createObjectURL(x));imgSheet.blob=b;imgSheet.fname=name;imgSheet.back=back;
  $('#sheet').innerHTML=`<div class="grab"></div><h4>${esc(title)}</h4><p>${bs.length>1?`${bs.length} صور، تنرسل مع بعض.`:'شاركها في الواتساب أو احفظها.'}</p><div class="ppv sm2${bs.length>1?' multi':''}">${imgSheet.urls.map(u=>`<img class="shimg" src="${u}" alt="${esc(title)}">`).join('')}</div>
  <div style="margin-top:12px">${shareSave('imgshare','imgsave','مشاركة',bs.length)}</div><div style="margin-top:10px">${back?'<button class="btn sec" id="imgback">رجوع</button>':''}<button class="btn sec" data-close="1">إغلاق</button></div>`}

/* ---------- the المنظّم tab ---------- */
const PPN={announce:'إعلان بطولة',seats:'باقي مقاعد',tmrw:'بكرة نلعب'};AFTER.forEach(k=>{PPN[k]=DZ[k].l});
const vShort=v=>({'رك بادل، الملاعب الخارجية':'رك خارجي','رك بادل، الملاعب الداخلية':'رك داخلي','ألترا بادل':'ألترا','G بادل':'G'})[v]||v;
const reqTxt=n=>n===1?'طلب جديد':n===2?'طلبين جديدة':n+' طلبات جديدة';
/* المنظّم: البطولة الجاية بس. اللي خلصت وصورها في «السجل»، واللاعبين وطلباتهم في «اللاعبين» */
let orgFrom=null; // الصفحة اللي نرجع لها من صفحة فرعية
const backL=()=>orgFrom==='posts'?'البوستات':orgFrom==='reg'?'التسجيل':'المنظّم';
function rOrg(){if(orgPage==='reg')return regPage();if(orgPage==='tpl')return tplPage();if(orgPage==='posts')return postsPage();if(orgPage==='date')return datePage();if(orgPage==='all')return galPage();if(orgPage)return ppPage();
  const row=(k,l,sub)=>`<button class="rw orow" data-org="${k}"><span class="gr">${l}<div class="sm">${sub}</div></span><span class="chev">‹</span></button>`;
  $('#v-org').innerHTML=inTour(()=>{const RL=(grp().reg&&grp().reg.list)||[],P=PP||(PP=ppLoad()),d=ppDate(P.date),cap=regCap(),inn=RL.slice(0,cap);
  return `<div class="sh"><span>البطولة الجاية${d?' · '+esc(d.wd+' '+d.day+' '+d.month):''}</span></div><div class="grp">${row('reg','التسجيل والدفع',RL.length?`${inn.length} من ${cap} مسجلين · ${inn.filter(e=>e.paid||e.free).length} دفعوا${RL.length>cap?` · ${RL.length-cap} انتظار`:''}`:'قائمة المسجلين والدفع والانتظار')}${row('date','موعد البطولة',[P.time,P.venue&&vShort(P.venue),cap+' لاعبين',P.fee].filter(Boolean).map(x=>`<bdi>${esc(x)}</bdi>`).join(' · '))}${row('posts','البوستات','إعلان · باقي مقاعد · بكرة نلعب')}${row('tpl','الرسائل والجداول','الدعوة، لستة المسجلين، الدفع، جدول كل لاعب')}</div>`})}
/* موعد البطولة: نفس بيانات «إعلان بطولة»، بدون الصورة */
function datePage(){ppBlob=null;$('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ ${backL()}</button><div class="sh"><span>موعد البطولة</span></div><div id="ppctl"></div><p class="foot">تتعبى منه البوستات والرسائل والتسجيل وجدول البطولة.</p>`;ppCtl()}
const POSTS=[['announce','post'],['seats','story'],['tmrw','story']],postC=new Map();let postQ=0;
function postsPage(){$('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ المنظّم</button><div class="sh"><span>البوستات</span></div><div class="pthumbs">${POSTS.map(([k])=>`<button data-org="${k}"><span class="ptimg" data-pth="${k}">${LDB}</span><b>${PPN[k]}</b></button>`).join('')}</div><p class="foot">اضغط على البوست لتعديله ومشاركته. صور البطولة اللي خلصت في «السجل».</p>`;postsDraw()}
async function postsDraw(){const q=++postQ;seatsSync();for(const [k,f] of POSTS){let b=null;try{b=await drawPost(k,f,{})}catch(e){console.error(e)}if(q!==postQ||orgPage!=='posts')return;const el=$(`[data-pth=${k}]`);if(!el||!b)continue;const old=postC.get(k),u=URL.createObjectURL(b);postC.set(k,u);el.innerHTML=`<img src="${u}" alt="">`;if(old)URL.revokeObjectURL(old)}}
function ppPage(){const t=orgPage,s=postTour();ppT=t;if(AFTER.includes(t)){if(!s){orgPage=null;return rOrg()}if(mdWait(s))return}
  $('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ ${AFTER.includes(t)?isT(s)?'صور البطولة':'صور الجلسة':backL()}</button>
  <div class="sh"><span>${PPN[t]}${AFTER.includes(t)?' · '+esc(sName(s)):''}</span></div>
  <div class="ppv" id="ppst">${LDB}</div><div id="phct"></div>
  <div style="margin-top:12px">${shareSave('ppshare','ppsave')}</div>
  <div id="ppctl"></div>`;
  ppBlob=null;ppCtl();ppDraw()}
const PPADD={venue:['المكان','مثلاً: بادل الشاطئ'],players:['عدد اللاعبين','رقم، مثلاً 24'],level:['المستوى','مثلاً: B+'],fee:['الرسوم','رقم، مثلاً 60'],prize:['جائزة الأول','رقم أو نص، مثلاً 250'],prize2:['جائزة الثاني','مثلاً: كرات بادل'],fmt:['النظام','مثلاً: فرق ثابتة'],tstart:['البداية','مثل 7:30']};
let ppAddK=null;
function ppAddSheet(k){ppAddK=k;const P=PP||(PP=ppLoad()),cx=(P.cx&&P.cx[k])||[],[lab,ph]=PPADD[k];const num=k==='players'||k==='fee'||k==='prize';
  openSheet(`<h4>إضافة ${esc(lab)}</h4><form id="ppaddf"><div class="grp"><div class="rw"><input id="ppaddv" placeholder="${esc(ph)}" maxlength="40" ${num||k==='tstart'?'inputmode="decimal"':''} enterkeyhint="done" style="flex:1;border:0;background:none;font-size:17px;min-height:34px;outline:none"><button class="lnk">أضف</button></div></div></form>
  <p class="foot">يتحفظ ويطلع دايماً مع الخيارات.</p>
  ${cx.length?`<div class="sh"><span>اللي أضفتها</span></div><div class="grp">${cx.map(v=>`<div class="rw"><span class="gr">${esc(v)}</span><button class="lnk" style="color:var(--red)" data-ppdel="${esc(v)}">حذف</button></div>`).join('')}</div>`:''}
  <div style="margin-top:12px"><button class="btn sec" data-close="1">إغلاق</button></div>`);setTimeout(()=>{const i=$('#ppaddv');i&&i.focus()},250)}
function ppAddVal(k,v){v=v.trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));if(!v)return null;
  if(k==='players'){const n=parseInt(v);return n>=4&&n<=60?String(n):null}
  if(k==='tstart'){const m=/^(\d{1,2})[:.]?(\d{2})?$/.exec(v);if(!m||+m[1]<1||+m[1]>12)return null;return m[1]+':'+(m[2]||'00')}
  if((k==='fee'||k==='prize')&&/^\d+$/.test(v))return v+' ريال';
  return v}
function ppCtl(){const el=$('#ppctl');if(!el)return;const t=orgPage,P=PP||(PP=ppLoad()),s=postTour();
  const chips=(lab,k,opts)=>{const cx=(P.cx&&P.cx[k])||[],all=opts.concat(cx.filter(v=>!opts.some(o=>String(o[0])===v)).map(v=>[v,v]));if(PPADD[k]&&P[k]!=null&&P[k]!==''&&!all.some(o=>String(o[0])===String(P[k])))all.push([String(P[k]),String(P[k])]);
    return `<div class="ppg"><div class="ppl">${lab}</div><div class="pchips">${all.map(([v,l])=>`<button dir="auto" data-ppc="${k}" data-v="${esc(v)}" aria-pressed="${String(P[k])===String(v)}">${esc(l)}</button>`).join('')}${PPADD[k]?`<button class="ppadd" data-ppadd="${k}" aria-label="إضافة ${esc(lab)}">+ إضافة</button>`:''}</div></div>`};
  const sat=ppSats().map(v=>{const d=ppDate(v);return[v,`${d.day} ${d.month}`]}),pl=[8,10,12,14,16,18,20].map(n=>[String(n),String(n)]);
  const when=`<div class="ppg"><div class="ppl">اليوم</div><label class="ppdate"><input type="date" data-ppk="date" min="${ymdOf(new Date())}" value="${esc(P.date||'')}"><span>${(d=>d?esc(d.wd+' '+d.day+' '+d.month):'اختر اليوم')(ppDate(P.date))}</span></label></div>`+chips('البداية','tstart',PP_START.map(x=>[x,x]))+(t==='seats'||t==='tmrw'?'':chips('المدة','tdur',PP_DUR))+chips('المكان','venue',[['رك بادل، الملاعب الخارجية','رك خارجي'],['رك بادل، الملاعب الداخلية','رك داخلي'],['ألترا بادل','ألترا'],['G بادل','G']]);
  const fl=(k,l)=>`<label class="rw" style="flex-wrap:wrap"><span class="gr">${l}</span><input class="tin" data-ppk="${k}" style="width:62%" value="${esc(P[k]||'')}" enterkeyhint="done"></label>`;
  const fmtSeg=`<div class="seg two wide" style="margin:14px 0 4px">${[['story','ستوري'],['post','بوست']].concat(AFTER.includes(t)?[['square','مربع']]:[]).map(([k,l])=>`<button data-ppf="${k}" class="${ppF===k?'on':''}" aria-pressed="${ppF===k}">${l}</button>`).join('')}</div>`;
  if(t==='card'){const L=cardIds(s);if(!L.includes(ppPid))ppPid=L[0]}
  let h=t==='seats'||t==='tmrw'||t==='date'?'':fmtSeg;
  if(t==='announce'||t==='date')h+=`<div class="grp ppbox">${when}${chips('عدد اللاعبين','players',pl)}${chips('المستوى','level',[['C','C'],['C+','C+'],['B','B'],['مفتوح','مفتوح']])}${chips('الرسوم','fee',[['50 ريال','50'],['75 ريال','75'],['100 ريال','100']])}${chips('جائزة الأول','prize',[['100 ريال','100'],['150 ريال','150'],['200 ريال','200'],['300 ريال','300']])}${chips('الثاني','prize2',[['مشاركة مجانية في بطولة جاية','مشاركة مجانية'],['','بدون']])}${chips('النظام','fmt',[['أمريكانو','أمريكانو'],['مكسيكانو','مكسيكانو']])}</div>`+(t==='date'?'':`
    <details class="ppmore"><summary>تعديل النصوص (اختياري)</summary><div class="grp">${fl('title','العنوان')}${fl('venue','المكان')}${fl('time','الوقت')}${fl('prize','جائزة الأول')}</div></details>`);
  else if(t==='seats'){const n=seatsN(P),L=((grp().reg&&grp().reg.list)||[]).length;h+=`<div class="grp ppbox" style="margin-top:14px">${chips('عدد البطولة الأصلي','players',pl)}</div><div class="grp" style="margin-top:14px"><div class="rw"><span class="gr">إظهار العدد<div class="sm">${n?P.leftOn?`مكتوب على الصورة: باقي ${seatsTxt(n)}${seatsOf(n,regCap())}`:'الصورة تقول «باقي مقاعد» بس':'الباقي صفر، فالصورة تقول «اكتمل العدد»'}</div></span><button class="sw" role="switch" id="ppleft" aria-checked="${!!P.leftOn}" aria-label="إظهار العدد" ${n?'':'disabled'}></button></div>
    <div class="rw"><span class="gr">المقاعد الباقية<div class="sm">${L?`${Math.min(L,regCap())} من ${regCap()} مسجلين`:'صفر يعني «اكتمل العدد»'}</div></span><div class="stp"><b>${n}</b><div class="pill"><button data-ppn="-1" aria-label="أقل" ${n<=0?'disabled':''}>−</button><button data-ppn="1" aria-label="أكثر" ${n>=regCap()?'disabled':''}>+</button></div></div></div></div><div class="grp ppbox" style="margin-top:14px">${when}</div>`}
  else if(t==='tmrw'){const n=daysTo(P.date),y=new Date(dayT(P.date)-864e5);h+=`<p class="foot" style="text-align:center">${n===0?'البطولة اليوم، فالصورة تقول «اليوم نلعب».':n===1?'البطولة بكرة، وقتها الحين.':`وقتها يوم ${esc(fmtDate(y.getTime(),{weekday:'long',day:'numeric',month:'long'}).replace('،',''))}، قبل البطولة بيوم.`}</p><div class="grp ppbox" style="margin-top:14px">${when}</div>`}
  else{const pc=(lab,a,k,none)=>`<div class="ppl" style="margin:14px 4px 8px">${lab}</div><div class="pchips">${none?`<button data-dzo="" data-k="${k}" aria-pressed="${!MD[k][t]}">${none}</button>`:''}${a.map(([v,l],i)=>`<button data-dzo="${esc(v)}" data-k="${k}" aria-pressed="${MD[k][t]?MD[k][t]===v:!none&&!i}">${l}</button>`).join('')}</div>`;
    const team=(x,i)=>esc(x.m[i].map(id=>pn(s,x.ri,id)).join(' و')),sc=x=>`<bdi dir="ltr">${esc(Math.max(...x.sc))} – ${esc(Math.min(...x.sc))}</bdi>`;
    if(t==='card')h+=`<div class="ppl" style="margin:14px 4px 8px">اختر اللاعب</div><div class="pchips">${cardIds(s).map(id=>`<button data-ppp="${esc(id)}" aria-pressed="${ppPid===id}">${esc(nm(s,id))}</button>`).join('')}</div><div style="margin-top:12px"><button class="btn sec" id="pplog">البطاقة مع سجل المباريات</button></div>`;
    else if(t==='match')h+=pc('المباراة',closeMatches(s).slice(0,5).map(x=>[mKey(x),`${sc(x)} · ${team(x,0)} ضد ${team(x,1)}`]),'pick');
    else if(t==='duo')h+=pc('الثنائي',bestDuos(s).slice(0,5).map(x=>[mKey(x),`${team(x,x.ti)} · ${sc(x)}`]),'pick');
    else if(t==='jump')h+=pc('اللاعب',bigJumps(s).slice(0,5).map(x=>[x.id,`${esc(ename(s,x.o))} · من ${x.from} إلى ${x.to}`]),'pick');
    else if(t==='shot')h+=pc('مين في اللقطة؟',cardIds(s).map(id=>[id,esc(nm(s,id))]),'who','بدون اسم');
    if(dzEdited(t))h+='<div style="margin-top:12px"><button class="btn sec" id="dzreset">رجّع الأصل</button></div>'}
  el.innerHTML=h;phStrip()}
const dzKeys=t=>t==='ba'?['ba:0','ba:1']:[mdKey(t,ppPid)];
const dzEdited=t=>Object.keys(MD.tx[t]||{}).length||MD.who[t]||MD.pick[t]||MD.sz[t]!=null||dzKeys(t).some(k=>MD.adj[k]&&Object.values(MD.adj[k]).some(a=>a.m));
const mdBusy=()=>MD.busy?`<span class="phn">${LDB}${MD.busy[0]} من ${MD.busy[1]}</span>`:'';
const phAddT=()=>`<label class="pht padd">${mdBusy()||'<b>+</b>صور'}<input type="file" id="ppphoto" accept="image/*" multiple ${MD.busy?'disabled':''}></label>`;
let ppSlot=0;
/* تحت المعاينة: التكبير، وصور البطولة تختار منها بضغطة */
function phStrip(){if(orgPage==='all'){const e=$('#glib');if(e)e.innerHTML=glibHTML();return}
  const pc=$('#phct'),t=orgPage,s=postTour();if(!pc||!AFTER.includes(t)||!s)return;if(t!=='ba')ppSlot=0;const pic=phOf(t,s,ppPid,ppSlot),old=pc.querySelector('.phs'),x=old?old.scrollLeft:0;
  pc.innerHTML=`<p class="foot" style="text-align:center">اضغط على الكتابة وعدّلها${pic?'، وحرّك الصورة بإصبعك وكبّرها بإصبعين':''}.</p>`+(pic?`<div class="phz"><button data-phz="-1" aria-label="تصغير الصورة">−</button><button data-phz="1" aria-label="تكبير الصورة">+</button><button data-phz="0">${phAdj(pic,t,ppF,ppSlot).k<.99?'عبّي الإطار':'الصورة كاملة'}</button></div>`:'')+
    (pic&&gszT(t)?(z=>`<div class="grp" style="margin-top:12px"><div class="rw"><span class="gr">حجم المحتوى</span><div class="stp"><b>${z+1}</b><div class="pill"><button data-gsz="-1" aria-label="تصغير المحتوى" ${z?'':'disabled'}>−</button><button data-gsz="1" aria-label="تكبير المحتوى" ${z<GSZ.length-1?'':'disabled'}>+</button></div></div></div></div>`)(gszOf(MD.sz[t])):'')+
    (t==='ba'?`<div class="seg two wide" style="margin-top:12px">${['صورة قبل','صورة بعد'].map((l,i)=>`<button data-phslot="${i}" class="${ppSlot===i?'on':''}" aria-pressed="${ppSlot===i}">${l}</button>`).join('')}</div>`:'')+
    (DZ[t].np?'':`<div class="phs noswipe">${phAddT()}${pic&&!DZ[t].need?'<button class="pht pnone" id="ppnophoto">بدون صورة</button>':''}${MD.lib.map((p,i)=>`<button class="pht" data-phu="${p.id}" aria-label="صورة ${i+1}" aria-pressed="${!!pic&&pic.p===p}"><img src="${p.th}" alt=""></button>`).join('')}</div>`);
  const n=pc.querySelector('.phs');if(n)n.scrollLeft=x}
function mdWait(s){if(MD.sid===s.id&&MD.ready)return false;const pg=orgPage;$('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ السجل</button><div class="ppv">${LDB}</div>`;
  mdLoad(s).then(()=>{if(orgPage===pg&&tab==='org'&&MD.sid===s.id)render()});return true}
let ppSeq=0,ppReady=null,ppOv=null,phTm=null;
const ppDraw=()=>{clearTimeout(phTm);clearTimeout(ppTm);phTm=ppTm=null;return ppReady=ppDraw0()};
async function ppDraw0(){const t=orgPage;if(!t||t==='all'||t==='date')return;const s=postTour(),q=++ppSeq,f=ppF,A=AFTER.includes(t),old=()=>orgPage!==t||q!==ppSeq;let b=null;
  try{if(A){const O=dzOpt(t,s,ppPid),pics=picsOf(t,s,ppPid),ov=await drawPost(t,f,Object.assign({},O,{over:pics.some(Boolean)?1:0,raw:1}));if(old())return;ppOv={c:ov,t,f,pics,cur:pics[ppSlot]?ppSlot:Math.max(0,pics.findIndex(Boolean)),get pic(){return this.pics[this.cur]}};phStage();ppBlob=null;
      if(!dzMiss(t,s,ppPid))b=await drawPost(t,f,O)}
    else b=await drawPost(t,f,{s,pid:ppPid,mi:ppMi})}catch(e){console.error(e)}
  if(old())return;ppBlob=b;if(ppURL)URL.revokeObjectURL(ppURL);ppURL=b&&!A?URL.createObjectURL(b):null;
  if(!A){const st=$('#ppst');if(!st)return;let im=$('#ppimg');if(!im){st.innerHTML=`<img class="shimg" id="ppimg" alt="${PPN[t]}">`;im=$('#ppimg')}if(ppURL)im.src=ppURL}}
/* المعاينة: كانفس حي بنفس حساب الصورة النهائية، والصورة تتحرك تحت الكتابة. الإطار المنقّط يوضح الكتابة اللي تتعدل، وما يطلع في الصورة */
function phStage(){const st=$('#ppst'),O=ppOv;if(!st||!O)return;let c=$('#ppcv');
  if(!c){st.innerHTML='<div class="phw noswipe"><canvas id="ppcv" role="img" aria-label="معاينة الصورة"></canvas><div class="phit"></div></div>';c=$('#ppcv')}
  const h=O.c.height*2/3;if(c.width!==720||c.height!==h){c.width=720;c.height=h}
  const hit=st.querySelector('.phit'),pc=(v,m)=>(v/m*100).toFixed(2)+'%';hit.classList.toggle('live',!!O.pic);
  hit.innerHTML=O.c.tx.map(x=>`<button class="txb" data-txk="${esc(x.k)}" aria-label="عدّل الكتابة: ${esc(x.v||'فاضي')}" style="left:${pc(x.x-10,1080)};top:${pc(x.y,O.c.height)};width:${pc(x.w+20,1080)};height:${pc(x.h,O.c.height)}"></button>`).join('');phLive()}
/* تعديل الكتابة فوق الصورة نفسها */
function txOpen(k){const O=ppOv,x=O&&O.c.tx.find(z=>z.k===k),w=$('.phw');if(!x||!w)return;const o=w.querySelector('.txe');if(o)o.blur();
  const i=document.createElement('input');i.className='txe';i.value=x.v;i.maxLength=90;i.enterKeyHint='done';i.dataset.txi=k;i.dataset.def=x.d;i.setAttribute('aria-label','الكتابة');if(!x.d)i.placeholder='اكتبها بكلامه';
  i.style.top=`calc(${((x.y+x.h/2)/O.c.height*100).toFixed(2)}% - 24px)`;w.append(i);i.focus();i.select()}
document.addEventListener('input',e=>{const i=e.target;if(!i.classList||!i.classList.contains('txe'))return;const t=orgPage,T=MD.tx[t]=MD.tx[t]||{},v=i.value.trim();if(v===i.dataset.def)delete T[i.dataset.txi];else T[i.dataset.txi]=v;if(!Object.keys(T).length)delete MD.tx[t];ppRedraw()});
document.addEventListener('focusout',e=>{const i=e.target;if(!i.classList||!i.classList.contains('txe'))return;i.remove();mdSave();ppCtl()});
document.addEventListener('keydown',e=>{if(e.target.classList&&e.target.classList.contains('txe')&&(e.key==='Enter'||e.key==='Escape')&&!e.isComposing)e.target.blur()});
document.addEventListener('click',e=>{const h=e.target.closest&&e.target.closest('.phit'),O=ppOv;if(!h||!O)return;if(phGo){phGo=false;return}
  const b=e.target.closest('[data-txk]');if(b){txOpen(b.dataset.txk);return}
  const r=h.getBoundingClientRect(),q=1080/r.width,x=(e.clientX-r.left)*q,y=(e.clientY-r.top)*q,m=14,z=O.c.tx.find(z=>x>z.x-m&&x<z.x+z.w+m&&y>z.y-m&&y<z.y+z.h+m);
  if(z){txOpen(z.k);return}if(O.t==='ba'){ppSlot=y>O.c.height/2?1:0;if(O.pics[ppSlot])O.cur=ppSlot;phStrip()}});
let phGo=false;
let phRaf=0;function phLive(){if(phRaf)return;phRaf=requestAnimationFrame(()=>{phRaf=0;const c=$('#ppcv'),O=ppOv;if(!c||!O)return;const P=O.pics.filter(Boolean);if(P.some(p=>!p.cv)){phUse(...P).then(phLive,()=>{});return}
  const g=c.getContext('2d');g.setTransform(2/3,0,0,2/3,0,0);g.fillStyle='#10263B';g.fillRect(0,0,1080,O.c.height);O.pics.forEach((p,i)=>{if(p)phPaint(g,p,phBox(O.t,O.f,i),phAdj(p,O.t,O.f,i))});if(P.length&&O.c.gb)glPaint(g,O.c.gb);g.drawImage(O.c,0,0)})}
/* m0 → m1: نقطة الإصبع قبل وبعد، r: نسبة التكبير */
function phMove(m0,m1,r){const O=ppOv;if(!O||!O.pic)return;const b=phBox(O.t,O.f,O.cur),a=phAdj(O.pic,O.t,O.f,O.cur),f=phFit(O.pic,b,a),k=Math.min(5,Math.max(f.min,f.k*r)),q=k/f.k,dw=f.dw*q,dh=f.dh*q;
  const n={k,u:(b.w/2-(m1.x-(m0.x-f.x)*q))/dw,v:(b.h/2-(m1.y-b.y-(m0.y-b.y-f.y)*q))/dh},e=phFit(O.pic,b,n);O.pic.adj[O.f]={k,u:(b.w/2-e.x)/dw,v:(b.h/2-e.y)/dh,m:1};phLive()}
/* بعد ما يرفع إصبعه نجهز الصورة النهائية بسرعة، عشان «مشاركة» تلقاها جاهزة */
function phDone(){const O=ppOv;if(!O||!O.pic)return;const a=phAdj(O.pic,O.t,O.f,O.cur);if(Math.abs(a.k-1)<.04)a.k=1;mdSave();phLive();if(!$('.txe'))ppCtl();clearTimeout(phTm);phTm=setTimeout(ppDraw,180)}
(()=>{const P=new Map();let hit=null,p0=null;
  const at=e=>{const r=hit.getBoundingClientRect(),q=1080/r.width;return{x:(e.clientX-r.left)*q,y:(e.clientY-r.top)*q}};
  const st=()=>{const L=[...P.values()].slice(0,2),n=L.length;return{n,m:{x:L.reduce((t,p)=>t+p.x,0)/n,y:L.reduce((t,p)=>t+p.y,0)/n},d:n>1?Math.max(20,Math.hypot(L[0].x-L[1].x,L[0].y-L[1].y)):0}};
  document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.phit');if(!h||e.button>0)return;phGo=false;if(!h.classList.contains('live'))return;if(h!==hit){P.clear();hit=h}try{h.setPointerCapture(e.pointerId)}catch(x){}const m=at(e);P.set(e.pointerId,m);if(P.size>1)phGo=true;else{p0=m;const O=ppOv,i=O&&O.t==='ba'&&m.y>O.c.height/2?1:0;if(O&&O.pics[i])O.cur=ppSlot=i}});
  document.addEventListener('pointermove',e=>{if(!P.has(e.pointerId)||!hit.isConnected)return;const a=st(),m=at(e);if(!phGo){if(Math.hypot(m.x-p0.x,m.y-p0.y)<16)return;phGo=true;clearTimeout(phTm)}P.set(e.pointerId,m);const b=st();phMove(a.m,b.m,a.n>1?b.d/a.d:1)});
  const up=e=>{if(P.delete(e.pointerId)&&!P.size&&phGo)phDone()};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  document.addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('.phit.live'))e.preventDefault()},{passive:false});
  document.addEventListener('wheel',e=>{const h=e.ctrlKey&&e.target.closest&&e.target.closest('.phit.live');if(!h)return;e.preventDefault();hit=h;const m=at(e);phMove(m,m,Math.exp(-e.deltaY/100));phDone()},{passive:false})})();

/* ---------- كل صور البطولة في صفحة وحدة ---------- */
const cardIds=s=>rankFor(s).arr.filter(x=>x.mp).flatMap(x=>x.team||[x.id]);
let galF='story',galSid=null,galOn=new Set(),galC=new Map(),galQ=0,galY=0;
const galItems=s=>AFTER.filter(k=>k!=='card').map(k=>({id:k,k,l:DZ[k].l,g:DZ[k].g})).filter(x=>dzHas(s,x.k)).concat(cardIds(s).map(p=>({id:'card:'+p,k:'card',pid:p,l:nm(s,p),g:'c'})));
const galKey=(s,x)=>JSON.stringify([s.id,galF,x.id,(x.k==='ba'?['ba:0','ba:1']:[x.id]).map(k=>[MD.use[k],MD.adj[k]&&MD.adj[k][galF]]),MD.tx[x.k],MD.who[x.k],MD.pick[x.k],MD.sz[x.k],s.scores,s.subs,s.dec,s.name,s.day,s.players.map(p=>nm(s,p)),ident(),x.pid&&tourCount(s,x.pid),x.k==='champ'&&nextTour(s)]);
const galSel=s=>galItems(s).filter(x=>galOn.has(x.id)&&!dzMiss(x.k,s,x.pid));
const galRdy=(s,x)=>{const c=galC.get(x.id);return c&&c.blob&&c.key===galKey(s,x)?c:null};
const glibHTML=()=>`<div class="phs noswipe">${phAddT()}${MD.lib.map((p,i)=>`<button class="pht" data-phs="${p.id}" aria-label="صورة ${i+1}"><img src="${p.th}" alt="">${Object.values(MD.use).includes(p.id)?'<i>✓</i>':''}</button>`).join('')}</div><p class="foot">${MD.lib.length?'اضغط على الصورة وحدد وين تنحط. الصور محفوظة على هذا الجهاز بس.':'ارفع الجماعية واللقطات مع بعض، وتبقى محفوظة على هذا الجهاز.'}</p>`;
function galPage(){const s=postTour();if(!s){orgPage=null;return rOrg()}if(mdWait(s))return;if(galSid!==s.id){galSid=s.id;galOn.clear();galC.clear()}
  const L=galItems(s),tile=x=>{const miss=dzMiss(x.k,s,x.pid),has=picsOf(x.k,s,x.pid).some(Boolean),open=`data-org="${x.k}" ${x.pid?`data-pid="${esc(x.pid)}"`:''}`;
    if(miss)return `<div class="gt"><button class="gti gadd ${galF}" ${open}><b>+</b>${x.k==='quote'?'اكتب جملته':x.k==='ba'?'اختر صورتين':'اختر صورة'}</button><span class="gtn">${x.l}</span></div>`;
    return `<div class="gt"><button class="gti ${galF}" data-gsel="${esc(x.id)}" aria-pressed="${galOn.has(x.id)}" aria-label="${esc(x.l)}"><span class="gth" data-gth="${esc(x.id)}"></span><i class="gck">✓</i></button><span class="gtn">${esc(x.l)}</span><button class="gto" ${open}>${has||DZ[x.k].np?'تعديل':'أضف صورة'}</button></div>`};
  $('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ السجل</button>
  <div class="sh"><span>${isT(s)?'صور البطولة':'صور الجلسة'} · ${esc(sName(s))}</span></div>
  <div id="glib">${glibHTML()}</div>
  <div class="seg two wide" style="margin-top:12px">${[['story','ستوري'],['post','بوست'],['square','مربع']].map(([k,l])=>`<button data-galf="${k}" aria-pressed="${galF===k}">${l}</button>`).join('')}</div>
  ${DZG.map(([g,l])=>{const G=L.filter(x=>x.g===g);return `<div class="sh"><span>${g==='t'&&!isT(s)?'الجلسة':l}</span><button data-galg="${g}"></button></div><div class="gal">${G.map(tile).join('')}</div>`}).join('')}
  <div class="galbar"><div class="two"><button class="btn pri" id="galshare"></button><button class="btn sec" id="galsave"></button></div>${saveHint()}</div>`;
  L.forEach(x=>{const c=galRdy(s,x);if(c)galPut(x.id,c.cv)});galBar();galDraw()}
function galPut(id,cv){const e=[...document.querySelectorAll('[data-gth]')].find(z=>z.dataset.gth===id);if(e)e.replaceChildren(cv)}
const galGrp=(s,g)=>galItems(s).filter(x=>x.g===g&&!dzMiss(x.k,s,x.pid));
function galBar(){const b=$('#galshare'),s=postTour();if(!b||!s)return;const S=galSel(s),r=S.filter(x=>galRdy(s,x)).length,n=S.length;
  b.disabled=!n||r<n;b.textContent=!n?'حدد الصور اللي تشاركها':r<n?`جاري التجهيز ${r} من ${n}`:n===1?'شارك الصورة':n===2?'شارك صورتين':`شارك ${n} ${n<=10?'صور':'صورة'}`;
  const v=$('#galsave'),h=$('.galbar .svh');v.hidden=!n;v.disabled=b.disabled;v.textContent=n>1?'حفظ الصور':'حفظ الصورة';if(h)h.hidden=!n;
  document.querySelectorAll('[data-galg]').forEach(z=>{const G=galGrp(s,z.dataset.galg);z.hidden=!G.length;z.textContent=G.length&&G.every(x=>galOn.has(x.id))?'شيل التحديد':'حدد الكل'})}
async function galDraw(){const q=++galQ,s=postTour();if(!s)return;
  for(const x of galItems(s)){if(dzMiss(x.k,s,x.pid)||galRdy(s,x))continue;let cv=null,blob=null;
    try{blob=await drawPost(x.k,galF,Object.assign(dzOpt(x.k,s,x.pid),{thumb:c=>{cv=document.createElement('canvas');cv.width=330;cv.height=Math.round(c.height*330/c.width);const g=cv.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,cv.width,cv.height);c.width=c.height=0}}))}catch(e){console.error(e)}
    if(q!==galQ||orgPage!=='all')return;if(blob){galC.set(x.id,{key:galKey(s,x),blob,cv});galPut(x.id,cv)}galBar();await new Promise(r=>setTimeout(r))}}
/* صورة من المكتبة ← وين تنحط */
function phSheet(id){const s=postTour(),p=MD.lib.find(x=>x.id===id);if(!s||!p)return;const ch=(k,l)=>`<button data-pha="${esc(k)}" data-id="${id}" aria-pressed="${MD.use[k]===id}">${esc(l)}</button>`;
  const D=galItems(s).filter(x=>x.k!=='card'&&!DZ[x.k].np).flatMap(x=>x.k==='ba'?[ch('ba:0','قبل'),ch('ba:1','بعد')]:ch(x.k,x.l)).join('');
  openSheet(`<h4>وين تنحط الصورة؟</h4><div class="ppv"><img class="shimg" style="max-height:26vh" src="${p.th}" alt="الصورة"></div>
  <div class="ppl" style="margin:14px 4px 8px">التصاميم</div><div class="pchips">${D}</div><div class="ppl" style="margin:10px 4px 8px">بطاقة لاعب</div><div class="pchips">${cardIds(s).map(q=>ch('card:'+q,nm(s,q))).join('')}</div>
  <div style="margin-top:14px"><button class="btn pri" data-close="1">تم</button><button class="btn dng" data-phd="${id}">حذف الصورة</button></div>`)}
const ppRedraw=()=>{clearTimeout(ppTm);ppTm=setTimeout(ppDraw,120)};
function identSheet(){const I=ident();
  openSheet(`<h4>الهوية</h4><p>تظهر في صورة الترتيب وكل المنشورات.</p>
  <form class="grp" id="identf"><label class="rw"><span class="gr">الاسم</span><input class="tin" name="name" value="${esc(I.name)}" maxlength="24"></label>
  <label class="rw"><span class="gr">السطر الجانبي</span><input class="tin" name="tag" value="${esc(I.tag)}" maxlength="24"></label>
  <label class="rw"><span class="gr">الحساب</span><input class="tin" name="handle" dir="ltr" value="${esc(I.handle)}" maxlength="30"></label>
  <label class="rw"><span class="gr">رقم الواتساب</span><input class="tin" name="wa" dir="ltr" inputmode="tel" value="${esc(I.wa)}" maxlength="20"></label>
  <label class="rw"><span class="gr">رقم الدفع<div class="sm">STC Pay / برق، يظهر في رسالة الدفع</div></span><input class="tin" name="pay" dir="ltr" inputmode="tel" value="${esc(I.pay)}" maxlength="20"></label>
  <div class="rw"><button class="btn pri" style="margin:4px 0">حفظ</button></div></form>
  <div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
function menuSheet(){const s=active();if(!s)return;const T=isT(s),dc=doneCount(s),f=fmtOf(s);
  openSheet(`<h4>${T?esc(s.name||'البطولة'):'خيارات الجلسة'}</h4><p>${dc} من ${total(s)} جولات</p><div class="grp">
  <button class="rw orow" id="sset"><span class="gr">إعدادات الجلسة<div class="sm">${f.count==='pts'?s.points+' نقطة · ':''}${total(s)} جولات</div></span><span class="chev">‹</span></button>
  ${T?'':'<button class="rw orow" id="fsall"><span class="gr">الجدول كامل<div class="sm">صورة بكل الجولات، ترسلها للقروب</div></span><span class="chev">‹</span></button>'}
  <button class="rw orow" id="pmsg"><span class="gr">${T?'رسائل وجداول اللاعبين':'جدول لاعب واحد'}<div class="sm">${T?'نص أو صورة لكل لاعب، وصورة كاملة للقروب':'نص أو صورة بمبارياته هو بس'}</div></span><span class="chev">‹</span></button></div>
  <div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='smenu'){menuSheet();return}
  if(b.id==='sybtn'){sySheet();return}
  if(b.id==='systart'){syStart();return}
  if(b.id==='systop'){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟ الجوال الثاني بيوقف';return}syStop();closeSheet();render();toast('وقف الربط');return}
  if(b.id==='sywa'){const t=`هلا، هذا رابط تسجيل النتايج من جوالك:\n${syLink('join')}\n(أو اكتب الكود ${SY.code} من الإعدادات ← الانضمام بكود)`;window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}
  if(b.id==='sycopy'){copyAny(syLink(d.k),'تم نسخ الرابط',b);return}
  if(b.id==='vwbtn'){vwSheet();return}
  if(b.id==='vwstart'){const s=active();if(!s)return;VW={code:String(Math.floor(1e5+Math.random()*9e5)),sid:s.id,cur:null,made:0};vwSave();vwNet.ok=null;vwSheet();await vwTick();if(VW&&VW.made)vwSheet();return}
  if(b.id==='vwcopy'){copyAny(vwLink(VW.code),'تم نسخ الرابط',b);return}
  if(b.id==='vwshare'){const s=active(),t=`تابع ${s&&isT(s)?'البطولة':'اللعب'} مباشر: اختر اسمك ويطلع لك ملعبك ومبارياتك ومركزك 👇\n${vwLink(VW.code)}`;if(navigator.share){try{await navigator.share({text:t})}catch(e){}}else window.open('https://wa.me/?text='+encodeURIComponent(t),'_blank');return}
  if(b.id==='vwstop'){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟ الرابط بيوقف يتحدث';return}VW=null;vwSave();closeSheet();toast('وقف رابط العرض');return}
  if(b.id==='syview'){const t=`تابع الترتيب والجولة الجاية مباشرة:\n${syLink('w')}`;if(navigator.share){try{await navigator.share({text:t})}catch(e){}}else copyAny(t,'تم النسخ',b);return}
  if(b.id==='syjoin'){const c=($('#sycode').value||'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/\D/g,'');if(c.length!==6){codeBad($('#sycode'),'الكود 6 أرقام');return}
    btnBusy(b,'يتأكد…');const has=await codeLive(c);if(!b.isConnected||!$('#sheetbg').classList.contains('on'))return;if(!has){btnIdle(b,'انضم');codeBad($('#sycode'),'الكود غلط، ما له بطولة شغّالة');return}
    try{localStorage.setItem('padel-join',JSON.stringify({code:c,pend:{}}));localStorage.removeItem('padel-join-v1')}catch(e){}location.reload();return}
  if(b.id==='syexit'){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟';return}syLeave();return}
  if(b.id==='demoexit'){setDemo(false);return}
  if(b.id==='demoreset'){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟';return}try{localStorage.setItem('padel-demo-v3',JSON.stringify(demoData()))}catch(err){}location.reload();return}
  if(d.org){const k=d.org;if(tab==='org'&&!photoPage(k)&&k!=='sched')orgFrom=orgPage==='posts'||orgPage==='reg'?orgPage:null;
    if(['reg','date','posts','announce','seats','tmrw','sched','tpl'].includes(k))toTour();if(k==='sched'){const s=active();if(s&&isT(s)){pmSel=null;msgSheet()}return}
    if(k==='seats')seatsSync();
    if(['reg','tpl','date','posts','all'].includes(k)){orgPage=k;addOpen=false;render();window.scrollTo(0,0);return}
    if(orgPage==='all')galY=scrollY;if(d.pid)ppPid=d.pid;orgPage=k;ppF=AFTER.includes(k)?galF:k==='seats'||k==='tmrw'?'story':'post';render();window.scrollTo(0,0);return}
  if(d.tposts){ppSid=d.tposts;{const x=allSessions.find(z=>z.id===d.tposts);if(x)toGroup(x.gid||'g1');if(x)ppKind=isT(x)?'tour':'friendly'}ppPid=null;ppMi=0;orgPage='all';tab='org';render();window.scrollTo(0,0);return}
  if(d.orgback){if(AFTER.includes(orgPage)){orgPage='all';render();window.scrollTo(0,galY);return}if(orgPage==='all'){tab='hist';orgPage=null}else{orgPage=orgFrom;orgFrom=null}render();window.scrollTo(0,0);return}
  if(d.galf){galF=d.galf;render();return}
  if(d.gsel){galOn.has(d.gsel)?galOn.delete(d.gsel):galOn.add(d.gsel);b.setAttribute('aria-pressed',galOn.has(d.gsel));galBar();return}
  if(d.galg){const s=postTour(),G=galGrp(s,d.galg),all=G.every(x=>galOn.has(x.id));G.forEach(x=>all?galOn.delete(x.id):galOn.add(x.id));document.querySelectorAll('[data-gsel]').forEach(z=>z.setAttribute('aria-pressed',galOn.has(z.dataset.gsel)));galBar();return}
  if(d.phs){phSheet(d.phs);return}
  if(d.pha){const s=postTour(),on=MD.use[d.pha]===d.id;mdSet(s,d.pha,on?0:d.id);render();document.querySelectorAll('[data-pha]').forEach(z=>z.setAttribute('aria-pressed',MD.use[z.dataset.pha]===d.id));return}
  if(d.phd){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟ تنشال من كل التصاميم';return}mdDel(d.phd);closeSheet();render();toast('انحذفت الصورة');return}
  if(d.phu){mdSet(postTour(),mdKey(orgPage,ppPid,ppSlot),d.phu);ppCtl();ppDraw();return}
  if(d.phslot){ppSlot=+d.phslot;if(ppOv&&ppOv.pics[ppSlot])ppOv.cur=ppSlot;phStrip();return}
  if(d.dzo!=null){const M=MD[d.k];if(d.dzo&&!(d.k==='pick'&&b===b.parentNode.firstElementChild))M[orgPage]=d.dzo;else delete M[orgPage];mdSave();ppCtl();ppDraw();return}
  if(b.id==='dzreset'){const t=orgPage;['tx','who','pick','sz'].forEach(k=>delete MD[k][t]);dzKeys(t).forEach(k=>delete MD.adj[k]);mdSave();ppCtl();ppDraw();toast('رجع الأصل');return}
  if(b.id==='galshare'||b.id==='galsave'){const s=postTour(),L=galSel(s).map(x=>galRdy(s,x));if(L.length&&L.every(Boolean))(b.id==='galsave'?saveBlob:shareBlob)(L.map(c=>c.blob),'nuqta.png');return}
  if(d.gsz){const t=orgPage,z=gszOf(gszOf(MD.sz[t])+ +d.gsz);if(z===GSZ0)delete MD.sz[t];else MD.sz[t]=z;mdSave();ppCtl();ppDraw();return}
  if(d.phz){const O=ppOv;if(!O||!O.pic)return;const B=phBox(O.t,O.f,O.cur),m={x:B.w/2,y:B.y+B.h/2},z=+d.phz;if(z)phMove(m,m,z>0?1.2:1/1.2);else{const a=phAdj(O.pic,O.t,O.f,O.cur);O.pic.adj[O.f]=a.k<.99?phCov(O.pic,O.t,B):phFull(O.pic,O.t,O.f,B);phMove(m,m,1)}phDone();return}
  if(d.ppadd){ppAddSheet(d.ppadd);return}
  if(d.ppdel!=null){const P=PP||(PP=ppLoad()),k=ppAddK;if(P.cx&&P.cx[k])P.cx[k]=P.cx[k].filter(v=>v!==d.ppdel);ppSave();ppAddSheet(k);ppCtl();return}
  if(d.ppc){PP=PP||ppLoad();const k=d.ppc;PP[k]=k==='tdur'?+d.v:d.v;if(k==='tstart'||k==='tdur')PP.time=ppTime(PP.tstart||'6:00',+PP.tdur||90);if(k==='players'&&orgPage==='seats')seatsSync();ppSave();ppCtl();ppRedraw();return}
  if(d.ppn){PP=PP||ppLoad();PP.left=String(Math.max(0,Math.min(regCap(),seatsN(PP)+ +d.ppn)));ppSave();ppCtl();ppRedraw();return}
  if(b.id==='ppleft'){PP=PP||ppLoad();PP.leftOn=!PP.leftOn;ppSave();ppCtl();ppRedraw();return}
  if(d.ppf){ppF=d.ppf;if(AFTER.includes(orgPage))galF=ppF;ppCtl();ppDraw();return}
  if(d.ppp){ppPid=d.ppp;ppCtl();ppDraw();return}
  if(b.id==='ppshare'||b.id==='ppsave'){{const m=AFTER.includes(ppT)&&dzMiss(ppT,postTour(),ppPid);if(m){toast(m);return}}if(phTm||ppTm)ppDraw();await ppReady;(b.id==='ppsave'?saveBlob:shareBlob)(ppBlob,`nuqta-${ppT}-${ppF}.png`);return}
  if(b.id==='ppnophoto'){mdSet(postTour(),mdKey(orgPage,ppPid,ppSlot),0);ppCtl();ppDraw();return}
  if(b.id==='pplog'){const s=postTour(),pid=ppPid,f=ppF;if(s)imgSheet('بطاقة وسجل '+nm(s,pid),async()=>[await drawPost('card',f,dzOpt('card',s,pid)),await drawPost('plog',f,{s,pid})],'nuqta-card.png');return}
  if(b.id==='imgsave'){saveBlob(imgSheet.blob,imgSheet.fname);return}
  if(b.id==='imgshare'){shareBlob(imgSheet.blob,imgSheet.fname);return}
  if(b.id==='imgback'){if(imgSheet.back==='menu')menuSheet();else msgSheet();return}
  if(b.id==='fsall'){const s=active();if(s)imgSheet('الجدول كامل',()=>fsBlobs(s),'nuqta-schedule.png','menu');return}
  if(b.id==='pmimg'){const s=active()||sessions.find(isT),id=pmSel;imgSheet('جدول '+nm(s,id),()=>drawPost('psched','story',{s,pid:id}),`nuqta-schedule-${id}.png`,true);return}
  if(b.id==='pmfull'){const s=active()||sessions.find(isT);imgSheet(isT(s)?'جدول البطولة كامل':'الجدول كامل',()=>fsBlobs(s),'nuqta-schedule.png',true);return}});
document.addEventListener('input',e=>{const k=e.target.dataset&&e.target.dataset.ppk;if(!k)return;PP=PP||ppLoad();PP[k]=e.target.value;ppSave();if(k==='date')ppCtl();ppRedraw()});
document.addEventListener('change',e=>{if(e.target.dataset&&e.target.dataset.ppk==='date'){PP=PP||ppLoad();PP.date=e.target.value;ppSave();ppCtl();ppRedraw()}});
document.addEventListener('change',async e=>{if(e.target.id!=='ppphoto')return;const F=[...e.target.files],t=orgPage,pid=ppPid,sl=ppSlot,s=postTour();if(!F.length||!s||MD.busy||!MD.ready)return;const ids=await mdAdd(F);
  if(!ids.length||orgPage!==t){phStrip();return}
  if(t==='all'){render();if(ids.length===1)phSheet(ids[0]);return}
  mdSet(s,mdKey(t,pid,sl),ids[0]);if(t==='ba'&&ids[1]&&!phOf('ba',s,pid,1-sl))mdSet(s,'ba:'+(1-sl),ids[1]);if(ppPid===pid){ppCtl();ppDraw()}});
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='ppaddf')return;e.preventDefault();const k=ppAddK,v=ppAddVal(k,$('#ppaddv').value);if(!v){toast(k==='tstart'?'اكتب الوقت مثل 7:30':k==='players'?'اكتب رقم من 4 إلى 60':'اكتب قيمة');return}
  const P=PP||(PP=ppLoad());P.cx=P.cx||{};const L=P.cx[k]=P.cx[k]||[];if(!L.includes(v))L.push(v);P[k]=v;if(k==='tstart')P.time=ppTime(v,+P.tdur||90);if(k==='players'&&orgPage==='seats')seatsSync();ppSave();closeSheet();ppCtl();ppRedraw();toast('انضاف «'+v+'»')});
document.addEventListener('submit',async e=>{const f=e.target;if(f.id!=='identf')return;e.preventDefault();const g=grp(),v=k=>f[k].value.trim();
  g.brand=Object.assign({},g.brand||{},{name:v('name'),tag:v('tag'),handle:v('handle'),wa:v('wa'),pay:v('pay'),line:''});f.querySelectorAll('input').forEach(i=>i.blur());await saveGroups();closeSheet();render();toast('انحفظت الهوية')});

/* ---------- registration, messages, free seats, money, attendance ---------- */
const regOf=()=>{const g=grp();if(!g.reg)g.reg={list:[]};return g.reg};
async function regSave(){await saveGroups();render();pfRefresh()}
const regCap=()=>parseInt((PP||(PP=ppLoad())).players)||12;
const tourList=()=>sessions.filter(s=>isT(s)&&s.done).sort((a,b)=>a.created-b.created);
const tourCount=(s,id)=>tourList().filter(x=>x.created<=s.created&&x.players.includes(id)).length;
/* free seats are derived from results: 2nd place (and 3rd when 12+ players), usable in the next 4 tournaments */
function vouchers(){const T=tourList(),cur=(grp().reg&&grp().reg.list)||[],out=[];
  T.forEach((s,i)=>{const a=standings(s).arr.filter(o=>o.mp&&!o.out),later=T.slice(i+1);[2].concat(s.players.length>=12?[3]:[]).forEach(r=>{const o=a[r-1];if(!o)return;
    const used=later.some(x=>(x.reg||[]).some(e=>e.id===o.id&&e.free===s.id))||cur.some(e=>e.id===o.id&&e.free===s.id);
    out.push({pid:o.id,name:nm(s,o.id),from:s,rank:r,used,left:4-later.length,ok:!used&&later.length<4})})});return out}
const freeFor=id=>vouchers().find(v=>v.pid===id&&v.ok);
function waNum(ph){let n=String(ph||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');if(n.startsWith('00'))n=n.slice(2);if(n.startsWith('05'))n='966'+n.slice(1);else if(n.length===9&&n.startsWith('5'))n='966'+n;return n}
const waLink=(ph,t)=>`https://wa.me/${waNum(ph)}${t?'?text='+encodeURIComponent(t):''}`;
/* message templates */
const TPL0={invite:'🎾 {العنوان}\n📅 {اليوم}\n⏰ {الوقت}\n📍 {المكان}\n\n👥 {العدد} لاعبين فقط · مستوى {المستوى}\n💰 الرسوم {الرسوم}\n🏆 جائزة الأول {الجائزة}\n\nللتسجيل واتساب: {رقم_التسجيل}\nالأولوية لأول من يسجل ويدفع.',
  list:'*{العنوان}* 🎾\n📅 {اليوم}، {الوقت}\n📍 {المكان}\n\n*المسجلين:*\n{المسجلين}\n\n{الاحتياط}\n\nللتسجيل أرسل لي خاص.',
  pay:'هلا {الاسم} 👋\nمقعدك محجوز في {العنوان}، {اليوم} ({الوقت}) في {المكان}.\n\nالرسوم {الرسوم}، حوّلها على STC Pay أو برق على الرقم {رقم_الدفع} خلال 24 ساعة، وأرسل صورة التحويل هنا.\nإذا ما وصل التحويل خلال 24 ساعة، يروح المقعد للي في الانتظار.\n\nحياك الله 🎾',
  rules:'قوانين {العنوان} 🎾\n\n*التسجيل*\n• الأولوية لمن يسجّل أول، والمكان يتأكد بعد الدفع. الرسوم {الرسوم}.\n• المستوى المطلوب {المستوى}.\n• ما تقدر تحضر؟ بلّغنا قبل {آخر_موعد}، وإذا فيه أحد بالاحتياط ننقل له مكانك ونرجّع لك المبلغ. وإذا ما فيه أحد، نعتذر عن إرجاع المبلغ.\n• إذا تأجلت البطولة أو ما صار لك مكان، يرجع لك المبلغ كامل.\n\n*اللعب*\n• التسجيل فردي، وشريكك يتغير كل جولة.\n• كل مباراة 16 نقطة، وكل لاعب ياخذ نقاط فريقه. مثال: 10–6، كل فائز ياخذ 10 وكل خصم ياخذ 6.\n• إذا اختلفتوا على نقطة، تنعاد.\n\n*التأخير*\n• إذا بدت الجولة وما وصلت، يلعب بديل مكانك.\n• تاخذ نص نقاط البديل، والكسر ينزل لتحت، والحد الأعلى 7. شريكك والخصوم ياخذون نقاطهم كاملة. مثال: 14–2 لفريقك، تاخذ 7 وشريكك 14 وكل خصم 2.\n\n*الترتيب*\n• الفائز صاحب أعلى نقاط. عند التعادل: عدد الانتصارات، ثم المواجهات بين المتعادلين، ثم نقطة حاسمة.\n\nنشوفك في الملعب 👋',
  assess:'هلا {الاسم} 👋\nحياك في {العنوان}. قبل ما نأكد مقعدك، جاوب على 11 سؤال سريعة عن مستواك (حوالي دقيقتين):\n{رابط_التقييم}\n\nلما يطلع لك مستواك، اضغط «نتشرف نلعب معك» واكتب اسمك. ولو طلعت لك رسالة تنسخها، أرسلها لنا هنا.',
  level:'هلا {الاسم} 👋\nحياك في {العنوان}. البطولة لمستوى {المستوى}، يعني تقريباً تلعب 25 مرة أو أكثر بالسنة.\nإذا هذا مستواك رد علي بـ«تمام» وأحجز لك، وإذا مو متأكد قول لي ونشوف.'};
const LVURL='https://nuqtapadel.github.io/level';
const TPLN={invite:'الدعوة',list:'لستة المسجلين',pay:'طلب الدفع',rules:'القوانين',assess:'أسئلة المستوى',level:'تأكيد المستوى'};
const tpls=()=>Object.assign({},TPL0,grp().tpl||{});
function fillTpl(t,id){const P=PP||(PP=ppLoad()),I=ident(),d=ppDate(P.date);let dl='';
  if(P.date){const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(P.date);if(m){const x=new Date(+m[1],m[2]-1,+m[3]-3);dl=x.toLocaleDateString('ar-SA-u-nu-latn-ca-gregory',{weekday:'long'})+' 4 العصر'}}
  /* اللستة: أول ناس على عدد البطولة مسجلين، واللي بعدهم احتياط (قسم الاحتياط يختفي لو فاضي) */
  const RL=(grp().reg&&grp().reg.list)||[],cap=regCap(),num=a=>a.map((e,i)=>`${i+1}. ${(roster.find(p=>p.id===e.id)||{}).name||'؟'}`).join('\n'),sb=num(RL.slice(cap));
  const v={'المسجلين':num(RL.slice(0,cap))||'ما فيه مسجلين للحين','الاحتياط':sb&&'*الاحتياط:*\n'+sb,'الاسم':id?(roster.find(p=>p.id===id)||{}).name||'':'','العنوان':P.title||'البطولة','اليوم':d?`${d.wd} ${d.day} ${d.month}`:'','الوقت':P.time||'','المكان':P.venue||'','الرسوم':P.fee||'','الجائزة':P.prize||'','المستوى':P.level||'','العدد':P.players||'','النظام':P.fmt||'أمريكانو','رابط_التقييم':lvUrl(),'رقم_الدفع':I.pay||'[رقم الدفع]','رقم_التسجيل':I.wa||'[رقم الواتساب]','آخر_موعد':dl||'قبل البطولة بثلاث أيام'};
  if(!sb)t=t.replace(/\n*\{الاحتياط\}/g,'');
  return t.replace(/\{([^}]+)\}/g,(m,k)=>v[k]!=null?v[k]:m).replace(/هلا  /g,'هلا ').replace(/قبل قبل /g,'قبل ').replace(/ +\n/g,'\n')}
/* court prices per court by booking minutes */
function courtPrice(venue,mins){const v=venue||'',t=/داخ/.test(v)&&/رك/.test(v)?[170,220,280]:/رك/.test(v)?[70,100,120]:/ألترا|الترا/.test(v)?[125,150,200]:/G|جي/.test(v)?[60,90,120]:[70,100,120];return mins<=60?t[0]:mins<=90?t[1]:t[2]}
function moneyOf(s){const P=PP||(PP=ppLoad()),m=s.money||{},reg=s.reg||null,free=reg?reg.filter(e=>e.free&&s.players.includes(e.id)).length:0;
  const paid=m.paid!=null?m.paid:reg?reg.filter(e=>e.paid&&!e.free&&s.players.includes(e.id)).length:s.players.length;
  const fee=m.fee!=null?m.fee:(parseNum(P.fee)||50),courts=m.courts!=null?m.courts:(s.booked||s.courts)*courtPrice(s.venue||P.venue,s.booking||90),prize=m.prize!=null?m.prize:(parseNum(P.prize)||100);
  const inc=paid*fee,out=courts+prize;return{paid,free,fee,courts,prize,inc,out,net:inc-out}}
function regPage(){const NQ=lqList().length, R=regOf(),cap=regCap(),P=PP||(PP=ppLoad()),d=ppDate(P.date),L=R.list,inn=L.slice(0,cap),wait=L.slice(cap),paid=inn.filter(e=>e.paid||e.free).length;
  const rowE=(e,i)=>{const p=roster.find(x=>x.id===e.id)||{name:'؟'},v=!e.free&&!e.paid&&freeFor(e.id);
    return `<div class="rw rg"><span class="rk">${i+1}</span><span class="gr"><b>${esc(p.name)}</b>${e.free?'<span class="tag fr">مقعد مجاني</span>':''}${p.lv&&LVQ.ok(p.lv.a)?`<button class="vb lvb" data-lvsee="${esc(e.id)}">المستوى <bdi>${LVQ.level(p.lv.a)}</bdi></button>`:''}${v?`<button class="vb" data-rgfree="${esc(e.id)}">عنده مقعد مجاني، استخدمه</button>`:''}</span>
    <button class="paid${e.paid||e.free?' on':''}" data-rgpay="${esc(e.id)}" ${e.free?'disabled':''}>${e.free?'مجاني':e.paid?'دفع ✓':'ما دفع'}</button>
    <button class="wab" data-rgwa="${esc(e.id)}" aria-label="واتساب ${esc(p.name)}">واتساب</button><button class="rgx" data-rgdel="${esc(e.id)}" aria-label="شيل ${esc(p.name)}">✕</button></div>`};
  const avail=roster.filter(p=>!L.some(e=>e.id===p.id));
  $('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ المنظّم</button>
  <div class="sh"><span>التسجيل${d?' · '+esc(d.wd+' '+d.day+' '+d.month):''}</span><button data-org="date">${cap} مقعد · تغيير</button></div>
  <div class="stats"><div class="stat"><b>${inn.length}/${cap}</b><span>مسجلين</span></div><div class="stat"><b>${paid}</b><span>دفعوا</span></div><div class="stat"><b>${wait.length}</b><span>انتظار</span></div></div>
  <div class="sh"><span>المقاعد</span></div><div class="balls" role="img" aria-label="دفعوا ${paid} من ${cap}">${Array.from({length:cap},(_,i)=>`<i${i<paid?' class="on"':''}></i>`).join('')}</div><div class="grp">${inn.map(rowE).join('')||'<div class="pend">اضغط على أسماء اللي يسجلون تحت، بترتيب تسجيلهم.</div>'}</div>
  ${wait.length?`<div class="sh"><span>قائمة الانتظار</span></div><div class="grp">${wait.map((e,i)=>rowE(e,cap+i)).join('')}</div><p class="foot">إذا أحد من المقاعد انشال، أول واحد في الانتظار يطلع مكانه تلقائياً.</p>`:''}
  ${NQ?`<div class="grp" style="margin-top:14px"><button class="rw orow" data-t="ppl"><span class="gr">${reqTxt(NQ)}<div class="sm">تلقاها فوق في «اللاعبين»</div></span><span class="chev">‹</span></button></div>`:''}
  <div class="sh"><span>سجّل لاعب</span></div><div class="chips ngrid">${avail.map(p=>`<button class="chip" data-rgadd="${esc(p.id)}">${esc(p.name)}</button>`).join('')}${addOpen?`<form class="addf" id="rgaddf"><input id="rgnew" placeholder="اسم اللاعب" maxlength="30" aria-label="اسم اللاعب" enterkeyhint="done"><button>أضف</button></form>`:'<button class="chip nadd" id="rgaddtile">+ لاعب جديد</button>'}</div>
  <div style="margin-top:22px"><button class="btn pri" id="rggo" ${inn.length>=4?'':'disabled'}>ولّد جدول البطولة بالمسجلين (${inn.length})</button>
  ${inn.length-paid>0&&inn.length>=4?`<p class="foot" style="text-align:center">${inn.length-paid} ما دفعوا للحين.</p>`:''}
  <button class="btn sec" data-org="tpl">الرسائل والجداول</button>${L.length?'<button class="btn dng" id="rgclear">تصفير القائمة</button>':''}</div>
  <p class="foot">عدد المقاعد والتاريخ من «موعد البطولة». القائمة تنتقل للبطولة لما تنهيها، وتبدأ قائمة جديدة.</p>`}
function tplPage(){const T=tpls(),at=active(),sch=at&&isT(at);
  $('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ ${backL()}</button><div class="sh"><span>جداول اللاعبين</span></div><div class="grp"><button class="rw orow" data-org="sched" ${sch?'':'disabled'}><span class="gr">جدول كل لاعب<div class="sm">${sch?'نص أو صورة لكل لاعب، وصورة كاملة للقروب':'يشتغل بعد ما تولّد جدول البطولة'}</div></span><span class="chev">‹</span></button></div><div class="sh"><span>الرسائل الجاهزة</span></div>
  <p class="foot" style="margin-bottom:6px">التاريخ والوقت والمكان والرسوم تتعبى من «موعد البطولة». ولإرسالها لشخص باسمه، اضغط «واتساب» جنبه في التسجيل.</p>
  ${Object.keys(TPLN).map(k=>`<div class="sh"><span>${TPLN[k]}</span>${grp().tpl&&grp().tpl[k]?'<span>معدّلة</span>':''}</div><div class="grp"><div class="pmtxt tplx">${esc(fillTpl(T[k],null))}</div>
  <div class="two" style="padding:0 12px 12px"><button class="btn pri" data-tcp="${k}">نسخ</button><button class="btn sec" data-ted="${k}">تعديل</button></div></div>`).join('')}`}
function tplSheet(k){const T=tpls();openSheet(`<h4>تعديل ${TPLN[k]}</h4><p>الكلمات بين { } تتعبى تلقائياً، مثل ${k==='list'?'{المسجلين} و{الاحتياط} و{اليوم}':'{الاسم} و{اليوم} و{الرسوم}'}.</p>
  <form id="tplf" data-k="${k}"><textarea name="t" style="height:300px">${esc(T[k])}</textarea><div style="margin-top:10px"><button class="btn pri">حفظ</button></div></form>
  ${grp().tpl&&grp().tpl[k]?`<button class="btn sec" data-trs="${k}" style="margin-top:10px">رجّع النص الأصلي</button>`:''}<div style="margin-top:10px"><button class="btn sec" data-close="1">إلغاء</button></div>`)}
function waSheet(id){const p=roster.find(x=>x.id===id);if(!p)return;const ph=p.phone||'',T=tpls(),s=active(),sch=s&&isT(s)&&s.players.includes(id);
  const a=(l,t)=>`<a class="rw orow wa" href="${esc(waLink(ph,t))}" target="_blank" rel="noopener"><span class="gr">${l}</span><span class="chev">‹</span></a>`;
  openSheet(`<h4>${esc(p.name)}</h4><p>${ph?`<bdi dir="ltr">${esc(ph)}</bdi>`:'ما فيه رقم محفوظ له'}</p>
  ${ph?`<div class="grp">${a('طلب الدفع',fillTpl(T.pay,id))}${a('أسئلة المستوى',fillTpl(T.assess,id))}${a('تأكيد المستوى',fillTpl(T.level,id))}${a('القوانين',fillTpl(T.rules,id))}${a('الدعوة',fillTpl(T.invite,id))}${sch?a('جدوله في البطولة',pmText(s,id)):''}${a('محادثة بدون رسالة','')}</div>`:''}
  <div class="sh"><span>${ph?'تغيير الرقم':'أضف رقمه مرة وحدة'}</span></div>
  ${'contacts' in navigator&&'ContactsManager' in window?`<button class="btn sec" data-pickc="${esc(id)}" style="margin-bottom:8px">اختر من جهات الاتصال</button>`:''}
  <form class="attf" id="phf" data-pid="${esc(id)}"><input name="ph" type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx" value="${esc(ph)}" aria-label="رقم الجوال"><button>حفظ</button></form>
  <div style="margin-top:12px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
function moneyPage(){const s=postTour();if(!s){orgPage=null;return rOrg()}const M=moneyOf(s),all=tourList(),sum=all.reduce((a,x)=>{const m=moneyOf(x);a.inc+=m.inc;a.out+=m.out;return a},{inc:0,out:0});
  const st=(k,l,v,sub,step)=>`<div class="rw"><span class="gr">${l}${sub?`<div class="sm">${sub}</div>`:''}</span><div class="stp"><b>${v}</b><div class="pill"><button data-mny="${k}" data-d="-${step}" aria-label="أقل">−</button><button data-mny="${k}" data-d="${step}" aria-label="أكثر">+</button></div></div></div>`;
  $('#v-org').innerHTML=`<button class="back" data-orgback="1">‹ المنظّم</button><div class="sh"><span>حساب ${esc(s.name||'البطولة')}</span></div>
  <div class="stats"><div class="stat"><b>${M.inc}</b><span>الدخل</span></div><div class="stat"><b>${M.out}</b><span>الصرف</span></div><div class="stat"><b class="${M.net<0?'warn':''}">${M.net}</b><span>الربح</span></div></div>
  <div class="grp" style="margin-top:12px"><div class="rw"><span class="gr">نصيب كل شريك (النص)</span><b class="${M.net<0?'warn':''}">${Math.round(M.net/2)} ريال</b></div></div>
  <div class="sh"><span>التفاصيل (عدّل بالأزرار إذا لزم)</span></div><div class="grp">
  ${st('paid','اللي دفعوا',M.paid,`من ${s.players.length} لاعب${M.free?` · ${M.free} مقعد مجاني`:''}`,1)}${st('fee','الرسوم',M.fee,'ريال للاعب',5)}${st('courts','الملاعب',M.courts,`${s.booked||s.courts} ملاعب · ${s.booking||90} دقيقة`,10)}${st('prize','الجائزة',M.prize,'ريال',50)}</div>
  <div class="sh"><span>من أول بطولة (${all.length})</span></div><div class="stats"><div class="stat"><b>${sum.inc}</b><span>الدخل</span></div><div class="stat"><b>${sum.out}</b><span>الصرف</span></div><div class="stat"><b class="${sum.inc-sum.out<0?'warn':''}">${sum.inc-sum.out}</b><span>الربح</span></div></div>
  <p class="foot">الدخل = اللي دفعوا × الرسوم. المقاعد المجانية ما تدخل في الدخل. سعر الملاعب محسوب من المكان ومدة الحجز.</p>`}
/* ---------- أسئلة المستوى: رسالة اللاعب ← مستواه + ملف اللعب (اليد والجهة) ---------- */
const LVH={R:'اليمين',L:'اليسار'},LVS={R:'اليمين',L:'اليسار',B:'الثنتين'};
let lvIn=null; // {a,name,pid,rq} الرسالة أو الطلب المفتوح قبل الحفظ
const lvKey=n=>String(n||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim();
function lvMatch(name){const k=lvKey(name),f=k.split(' ')[0];if(!k)return[];const x=roster.filter(p=>lvKey(p.name)===k);return x.concat(roster.filter(p=>!x.includes(p)&&lvKey(p.name).split(' ')[0]===f))}
const lvAns=a=>`<div class="grp">${LVQ.rows(a).map(r=>`<div class="rw lva"><span class="gr sm">${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</div>`;
const lvHead=a=>{const l=LVQ.level(a);return `<div class="lvh"><b class="lvn"><bdi>${l}</bdi></b><span>${LVQ.TX[l]}<br><span class="sm">تقييم ${LVQ.kind(a)}</span></span></div>`};
function lvPasteSheet(t,bad){openSheet(`<h4>رسالة اللاعب</h4><p>انسخ رسالته كاملة من المحادثة، والصقها هنا.</p>
  <form id="lvf"><textarea name="t" aria-label="رسالة اللاعب" style="height:150px">${esc(t||'')}</textarea>${bad?'<p class="foot warn" role="alert">ما لقينا رمز كامل في الرسالة. تأكد إن السطر اللي يبدأ بـ<bdi>NQ</bdi> منسوخ كله.</p>':''}<div style="margin-top:10px"><button class="btn pri">شوف المستوى</button></div></form>
  <div style="margin-top:10px"><button class="btn sec" data-close="1">إلغاء</button></div>`)}
function lvRead(t){const r=LVQ.decode(t);if(!r){lvPasteSheet(t,true);return}const m=lvMatch(r.name);lvIn=Object.assign(r,{pid:m[0]&&lvKey(m[0].name)===lvKey(r.name)?m[0].id:''});lvSheet()}
function lvSheet(){const r=lvIn;if(!r)return;const M=lvMatch(r.name),on=regOf().list.some(x=>x.id===r.pid),p=roster.find(x=>x.id===r.pid),C=p&&!M.includes(p)?[p,...M]:M,rest=roster.filter(x=>!C.includes(x)).sort((a,b)=>a.name.localeCompare(b.name,'ar'));
  const chip=x=>`<button class="chip" data-lvp="${esc(x.id)}" aria-pressed="${x.id===r.pid}">${esc(x.name)}</button>`;
  const bs=[['lvreg','احفظ وسجّله في البطولة'],['lvsave','احفظ في ملفه بس']];if(on)bs.splice(0,2,['lvsave','احفظ في ملفه']);
  if(r.rq)bs.push(['lqdel','احذف الطلب']);
  openSheet(`<h4>${esc(r.name||'لاعب')}</h4>${lvHead(r.a)}
  ${roster.length?`<div class="sh"><span>مين هذا عندك؟</span></div><div class="chips ngrid">${C.map(chip).join('')}<button class="chip" data-lvp="" aria-pressed="${!r.pid}">لاعب جديد</button></div>${rest.length?r.all?`<div class="sh"><span>كل اللاعبين</span></div><div class="chips ngrid">${rest.map(chip).join('')}</div>`:`<div class="grp" style="margin-top:10px"><button class="rw orow" id="lvall"><span class="gr">اختر لاعب ثاني من قائمتك</span><span class="chev">‹</span></button></div>`:''}${p&&lvKey(p.name)!==lvKey(r.name)?`<p class="foot">إجابات «${esc(r.name)}» تنحفظ في ملف ${esc(p.name)}، واسمه ما يتغير.</p>`:''}`:'<p class="foot">ينضاف كلاعب جديد.</p>'}
  ${p&&p.lv&&LVQ.ok(p.lv.a)?`<p class="foot">مستواه المحفوظ: <bdi>${LVQ.level(p.lv.a)}</bdi> (${fmtDate(p.lv.at,{day:'numeric',month:'long'})}). الجديد يحل مكانه.</p>`:''}
  <div style="margin-top:14px">${bs.map((b,i)=>`<button class="btn ${b[0]==='lqdel'?'dng':i?'sec':'pri'}" id="${b[0]}">${b[1]}</button>`).join('')}</div>
  <div class="sh"><span>إجاباته</span></div>${lvAns(r.a)}<div style="margin-top:12px"><button class="btn sec" data-close="1">إلغاء</button></div>`)}
async function lvSave(reg){const r=lvIn;if(!r)return;lvIn=null;let p=roster.find(x=>x.id===r.pid);if(!p){p={id:'p'+uid(),name:r.name||'لاعب جديد'};roster.push(p);grp().roster=roster}
  p.lv={a:r.a,at:Date.now()};const hd='RL'[LVQ.at(r.a,'hand')-1],sd='RLB'[LVQ.at(r.a,'side')-1];if(hd)p.hand=hd;if(sd)p.side=sd;
  if(reg){const R=regOf();if(!R.list.some(x=>x.id===p.id))R.list.push({id:p.id,paid:0,at:Date.now(),free:null})}
  if(r.rq)lqDone(r);closeSheet();await saveGroups();render();toast(reg?`انحفظ ${p.name} وتسجل`:`انحفظ ملف ${p.name}`)}
/* ملف اللعب داخل صفحة اللاعب: يتعبى من الأسئلة، ويتعدل بالضغط */
function lvProf(id){const p=roster.find(x=>x.id===id);if(GUEST||!p)return '';const seg=(k,O,v)=>`<div class="seg" role="group">${Object.entries(O).map(([x,l])=>`<button data-lvset="${k}" data-v="${x}" data-pid="${esc(id)}" aria-pressed="${v===x}">${l}</button>`).join('')}</div>`,lv=p.lv&&LVQ.ok(p.lv.a)?p.lv:null;
  return `<div class="sh"><span>ملف اللعب</span></div><div class="grp"><div class="rw"><span class="gr">اليد</span>${seg('hand',LVH,p.hand)}</div><div class="rw"><span class="gr">الجهة</span>${seg('side',LVS,p.side)}</div>
  ${lv?`<button class="rw orow" data-lvsee="${esc(id)}"><span class="gr">المستوى<div class="sm">من إجاباته، ${fmtDate(lv.at,{day:'numeric',month:'long'})}</div></span><b><bdi>${LVQ.level(lv.a)}</bdi></b><span class="chev">‹</span></button>`:''}</div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='lvlink'){copyAny(lvUrl(),'انسخ الرابط',b);return}
  if(b.id==='lvstop'){lvStopSheet();return}
  if(b.id==='lqnew'||b.id==='lqoff'){const nw=b.id==='lqnew';if(DEMO){LQ=[];closeSheet();render();toast('في التجربة ما فيه رابط حقيقي');return}
    btnBusy(b,nw?'يجهز…':'يوقف…');try{await lvBoxOff();if(nw)await lvBoxNew();closeSheet();render();toast(nw?'الرابط القديم وقف. انسخ الجديد وأرسله':'وقف الاستقبال')}
    catch(err){if(lvBox())btnIdle(b);else{closeSheet();render()}toast(lvBox()?'ما وقف، تأكد من النت وجرّب مرة ثانية':'القديم وقف، والجديد ما اشتغل. اضغط «شغّل استقبال الطلبات»')}return}
  if(b.id==='lvon'){btnBusy(b,'يجهز…');try{await lvBoxNew();render();toast('اشتغل. انسخ الرابط الجديد وأرسله للاعبين')}catch(err){render();toast('ما اشتغل، تأكد من النت وجرّب مرة ثانية')}return}
  if(d.lqsee){const r=LQ.find(x=>x.id===d.lqsee);if(r)lqOpen(r);return}
  if(d.lqreg){const r=LQ.find(x=>x.id===d.lqreg);if(!r)return;lqOpen(r,true);if(!lvIn.pid&&roster.length){lvSheet();return}await lvSave(true);return} // الاسم مو مطابق لأحد عنده: يختار بنفسه، عشان ما ينضاف مكرر
  if(b.id==='lqdel'){const r=lvIn;if(!r)return;lvIn=null;lqDone(r);closeSheet();await saveGroups();render();toast('انحذف الطلب');return}
  if(b.id==='lvpaste'){let t='';try{t=await navigator.clipboard.readText()}catch(err){}if(LVQ.decode(t))lvRead(t);else lvPasteSheet('');return}
  if(b.id==='lvreg'||b.id==='lvsave'){await lvSave(b.id==='lvreg');return}
  if(d.lvp!=null){if(lvIn){lvIn.pid=d.lvp;lvIn.all=false;lvSheet()}return}
  if(b.id==='lvall'){if(lvIn){lvIn.all=true;lvSheet()}return}
  if(d.lvset){const p=roster.find(x=>x.id===d.pid);if(!p)return;p[d.lvset]=p[d.lvset]===d.v?'':d.v;await saveGroups();profile(p.id);return}
  if(d.lvsee){const p=roster.find(x=>x.id===d.lvsee);if(p&&p.lv)openSheet(`<h4>${esc(p.name)}</h4>${lvHead(p.lv.a)}<div class="sh"><span>إجاباته</span></div>${lvAns(p.lv.a)}<div style="margin-top:12px"><button class="btn sec" data-close="1">تم</button></div>`)}});
/* ---------- طلبات اللاعبين من صفحة الأسئلة ----------
   صندوق الطلبات q/{c} في مشروع LVQ.base المنفصل: k المفتاح العام، g خانة لكل إرسال، s='off' يعني موقوف.
   المفتاح السري g.lvb.key ينحفظ مع الجماعة، فيوصل لأجهزة المنظّم المربوطة. ومنه سر الكتابة رقم n: القواعد ما تخلي غير المنظّم يمسح أو يوقف (h = sha للسر الجاي، x = السر الحالي).
   الطلب يبقى في الصندوق لين يتسجل أو ينحذف (g.lvd يتذكره)، وينمسح من النت بعد نص دقيقة عشان «تراجع» يرجعه. */
const LQMAX=40; // أكثر من كذا ما تنعرض، ويطلع تنبيه بالرابط الجديد
let lqMem=new Map(),LQ=DEMO?[{id:'r1',name:'سلمان',a:'3030108281816037200010',t:1},{id:'r2',name:'أبو ذر',a:'4040209292928049201020',t:2}]:[],lqBusy=false,lqNew=null;
let lqJunk=0,lqSafe='';const lvHome=()=>tourG()||grp(),lvBox=()=>{const g=groups.length&&lvHome();return DEMO?{c:''}:g&&g.lvb&&g.lvb.c?g.lvb:null};
const lvUrl=()=>{const x=lvBox();return LVURL+(x&&x.c?'?b='+x.c:'')};
const lqKey=r=>r.id+'.'+r.t,lqGone=g=>new Set(((g&&g.lvd)||[]).map(x=>x.k)),lqList=()=>{const s=lqGone(groups.length&&lvHome());return LQ.filter(r=>!s.has(lqKey(r)))};
function lqDone(r){const g=lvHome();g.lvd=((g.lvd)||[]).concat({k:r.rq,at:Date.now()}).slice(-200)}
function lqOpen(r,quiet){const m=lvMatch(r.name);lvIn={a:r.a,name:r.name,rq:lqKey(r),pid:m[0]&&lvKey(m[0].name)===lvKey(r.name)?m[0].id:''};if(!quiet)lvSheet()}
function lqHTML(){const L=lqList();return L.length?`${L.length>LQMAX?`<div class="note" style="margin:0 0 10px">وصلك ${L.length} طلب، والمعروض أول ${LQMAX}. إذا أغلبها مزح، سجّل اللي تعرفهم وبعدها سوِّ رابط جديد.</div>`:''}<div class="grp lqs">${L.slice(0,LQMAX).map(r=>`<div class="rw"><button class="gr lqn" data-lqsee="${esc(r.id)}"><b>${esc(r.name)}</b><span class="sm">المستوى <bdi>${LVQ.level(r.a)}</bdi> ${LVQ.kind(r.a)}${[['يده',LVH['RL'[LVQ.at(r.a,'hand')-1]]],['جهته',LVS['RLB'[LVQ.at(r.a,'side')-1]]]].map(z=>z[1]?` · ${z[0]} ${z[1]}`:'').join('')}</span></button><button class="paid on" data-lqreg="${esc(r.id)}">سجّله</button><button class="rgx" data-lqsee="${esc(r.id)}" aria-label="تفاصيل طلب ${esc(r.name)}">‹</button></div>`).join('')}</div><p class="foot" style="margin-bottom:10px">الطلب ما يحجز مقعد. اضغط على الاسم لإجاباته أو لحذفه.</p>`:''}
const lqSec=(key,n)=>sha(key+'.'+n),lqNet=async(u,f)=>{const r=await fetch(LVQ.base()+u,f?{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})}:{cache:'no-store'});if(!r.ok){const e=new Error('box '+r.status);e.st=r.status;throw e}return r.json()};
async function lvBoxNew(){const g=lvHome(),k=await LVQ.boxNew(),f={s:fsStr(''),g:fsMap({}),n:fsStr('0'),h:fsStr(await sha(await lqSec(k.key,0))),k:fsStr(k.pub)};
  for(let i=0;;i++){const c=String(Math.floor(1e5+Math.random()*9e5));try{await lqNet(c+'?'+Object.keys(f).map(x=>'updateMask.fieldPaths='+x).join('&')+'&currentDocument.exists=false',f);g.lvb={c,key:k.key};break}catch(e){if(i>3||![400,403,409].includes(e.st))throw e}}
  await saveGroups()}
/* كتابة المنظّم. لو سبقه جهازه الثاني يرفضها السيرفر (403)، فيعيد مرة بالرقم الجديد */
async function lqWrite(x,f,paths,again){const n=+((await lqNet(x.c+'?mask.fieldPaths=n')).fields.n.stringValue);
  try{await lqNet(x.c+'?'+[...paths,'x','n','h'].map(p=>'updateMask.fieldPaths='+p).join('&')+'&mask.fieldPaths=n',{...f,x:fsStr(await lqSec(x.key,n)),n:fsStr(String(n+1)),h:fsStr(await sha(await lqSec(x.key,n+1)))})}catch(e){if(e.st===403&&!again)return lqWrite(x,f,paths,1);throw e}}
/* الإيقاف: علامة off في الصندوق (صفحة اللاعب تقراها قبل الإرسال) ومسح كل الطلبات. ما يدخل في «تراجع» لأن الصندوق القديم ما يرجع */
async function lvBoxOff(){const x=lvBox();if(!x)return;await lqWrite(x,{s:fsStr('off'),g:fsMap({})},['s','g']);delete lvHome().lvb;LQ=[];lqNew=null;lqJunk=0;lqMem.clear();if(window.APPUX)APPUX.toasted('',true);await saveGroups()}
function lvStopSheet(){const n=lqList().length;openSheet(`<h4>وقّف الاستقبال</h4><p>الرابط الحالي يوقف، ${n?`و${n===1?'الطلب اللي ما سجلته ينمسح':n===2?'الطلبين اللي ما سجلتهم ينمسحون':'الطلبات اللي ما سجلتها ('+n+') تنمسح'}`:'واللي يفتحه تطلع له الرسالة ينسخها'}. اللاعبين المسجلين ما يتغير عليهم شي.</p>
  <div style="display:grid;gap:10px;margin-top:14px"><button class="btn pri" id="lqnew">سوِّ رابط جديد</button><button class="btn dng" id="lqoff">وقّف بدون رابط جديد</button><button class="btn sec" data-close="1">إلغاء</button></div>`)}
/* الصندوق مفتوح لأي أحد يكتب فيه، فممكن ينملي خرابيط. قبل ما نمسح أي خانة نتأكد إن مفتاحنا يقفل ويفتح في هالمتصفح، عشان ما ينمسح طلب حقيقي بالغلط */
async function lqKeyOK(x){if(lqSafe===x.c)return true;try{const pub=(await lqNet(x.c+'?mask.fieldPaths=k')).fields.k.stringValue,t='t';if(await LVQ.junk(x.key,t,await LVQ.seal(pub,t,{name:'t',a:'',t:1,i:''})))return false;lqSafe=x.c;return true}catch(e){return false}}
const lqWarn=()=>lqJunk?`<div class="note" id="lqjunk" style="margin:0 0 10px">وصلت صندوق الطلبات خانات خربانة (${lqJunk}) والتطبيق ينظفها. ${PARTNER?'إذا تكررت، بلّغ المالك.':'إذا تكررت، سوِّ رابط جديد من «رابط أسئلة المستوى».'}</div>`:'';
async function lqTick(){if(GUEST||DEMO||lqBusy||document.visibilityState!=='visible'||!groups.length)return;const g=lvHome(),x=lvBox();if(!x)return;lqBusy=true;
  try{const G=Object.entries(fsDecode(await lqNet(x.c+'?mask.fieldPaths=g')).g),M=new Map(),J=[];for(const[f,v]of G){if(!/^r[0-9a-f]{16}$/.test(f)||!v){J.push(f);continue}const k=f+v;let r=lqMem.get(k);if(r===undefined){r=await LVQ.open(x.key,f,v);if(!r)r=await LVQ.junk(x.key,f,v)?false:null}M.set(k,r);if(r===false)J.push(f)}
    if((lvBox()||{}).c!==x.c){lqBusy=false;return} // تغيّر الرابط وإحنا نقرا القديم
    lqMem=M;const A=[...M.values()].filter(Boolean).sort((a,b)=>a.t-b.t),last=new Map(A.map(r=>[r.dev,r.id])),N=A.filter(r=>last.get(r.dev)===r.id);
    const old=new Set(((lvHome()||{}).lvd||[]).filter(d=>Date.now()-d.at>3e4).map(d=>d.k)),del=A.filter(r=>last.get(r.dev)!==r.id||old.has(lqKey(r))).map(r=>r.id).slice(0,75);
    const was=JSON.stringify(lqList()),seen=lqNew;LQ=N.filter(r=>!del.includes(r.id));const L=lqList();lqNew=new Set(L.map(lqKey));
    if(JSON.stringify(L)!==was)safeRender();const nw=L.filter(r=>!seen||!seen.has(lqKey(r)));if(nw.length&&(!seen||L.length<=LQMAX))toast(nw.length===1?`طلب تسجيل جديد: ${nw[0].name}`:`عندك ${nw.length} طلبات تسجيل جديدة`);
    const P=del.map(i=>'g.'+i);let more=false;if(J.length){if(!lqJunk){lqJunk=J.length;safeRender();toast('وصلت طلبات خربانة، والتطبيق ينظفها')}else if(J.length>lqJunk){lqJunk=J.length;safeRender()}
      if(await lqKeyOK(x)){let n=P.join('').length+P.length*23;for(const f of J){const p=encodeURIComponent('g.'+bq(f));if((n+=p.length+23)>3400){more=true;break}P.push(p)}}} // حد لطول الرابط، والباقي في جولة بعدها على طول
    if(P.length)await lqWrite(x,{},P);if(more)setTimeout(lqTick,1000)}catch(e){}
  lqBusy=false}
if(!GUEST&&!DEMO){setInterval(lqTick,15000);setTimeout(lqTick,1500);document.addEventListener('visibilitychange',lqTick);addEventListener('online',lqTick)}
/* عداد رابط المستوى: صندوق لحاله (LVQ.ctBox) يسويه التطبيق أول مرة، وسره من نفس مفتاح الطلبات. CTS = {c, all, days} أو null لين يوصل.
   الخانات إذا كثرت تنضغط في t دفعة دفعة: نجمع خانات بأسمائها ونمسحها هي بس، فاللي يدخل وقتها ما يضيع. n مقروء مع الخانات نفسها، فلو جهاز ثاني ضغط قبلنا يرفضها السيرفر */
const CTMAX=50;let CTS=DEMO?{c:'',all:[64,41,12],days:{[LVQ.ctDay()]:[9,6,2]},all2:[36,31,29,27,14,5,17,3]}:null,ctAt=0,ctBusy=false;
async function ctTick(){if(GUEST||DEMO||ctBusy||document.visibilityState!=='visible')return;const x=lvBox();if(!x)return;if(CTS&&CTS.c!==x.c){CTS=null;ctAt=0}if(Date.now()-ctAt<6e4)return;ctBusy=true;ctAt=Date.now();
  const c=LVQ.ctBox(x.c),w={c,key:x.key+'.c'},was=JSON.stringify(CTS);
  try{let d;const get='?mask.fieldPaths=g&mask.fieldPaths=n';try{d=await lqNet(c+get)}catch(e){if(e.st!==404)throw e;const f={s:fsStr(''),g:fsMap({}),n:fsStr('0'),h:fsStr(await sha(await lqSec(w.key,0))),k:fsStr('-')};d=await lqNet(c+'?'+Object.keys(f).map(k=>'updateMask.fieldPaths='+k).join('&')+'&currentDocument.exists=false',f)}
    let g=fsDecode(d).g;CTS={c:x.c,...LVQ.ctSum(g)};if(JSON.stringify(CTS)!==was&&tab==='ppl')safeRender();
    for(let i=0;i<20;i++){const K=Object.keys(g).filter(LVQ.ctKey);if(K.length<=CTMAX)break;const k=K.slice(0,CTMAX),n=+d.fields.n.stringValue,t=LVQ.ctSum({t:g.t,t2:g.t2,...Object.fromEntries(k.map(q=>[q,'']))});
      await lqNet(c+'?'+['g.t','g.t2',...k.map(q=>'g.'+q),'x','n','h'].map(p=>'updateMask.fieldPaths='+p).join('&')+'&mask.fieldPaths=n',{g:fsMap({t:JSON.stringify(t.days),t2:JSON.stringify(t.days2)}),x:fsStr(await lqSec(w.key,n)),n:fsStr(String(n+1)),h:fsStr(await sha(await lqSec(w.key,n+1)))});d=await lqNet(c+get);g=fsDecode(d).g}}catch(e){}
  ctBusy=false}
function ctHTML(){if(!lvBox())return'';const t=CTS&&CTS.days[LVQ.ctDay()]||[0,0,0];return`<div id="lvct"><div class="stats">${['فتحوا الرابط','كمّلوا الأسئلة','أرسلوا بياناتهم'].map((l,i)=>`<div class="stat"><b>${CTS?CTS.all[i].toLocaleString('en-US'):'–'}</b><span>${l}</span><span class="td">اليوم ${CTS?t[i]:'–'}</span></div>`).join('')}</div>${CTS&&CTS.all2?`<div class="grp" style="margin-top:10px">${[['كمّلوا الزجاج، الشبكة، من ورا',CTS.all2.slice(0,3).join(' · ')],['كمّلوا التقييم الأدق',CTS.all2[3]],['فتحوا صورة المشاركة',CTS.all2[4]],['قالوا مستواهم أعلى، مضبوط، أقل',CTS.all2.slice(5).join(' · ')]].map(z=>`<div class="rw"><span class="gr sm">${z[0]}</span><b>${z[1]}</b></div>`).join('')}</div>`:''}<p class="foot">العدد تقريبي وبدون أسماء. الجوال الواحد ينحسب مرة.</p></div>`}
if(!GUEST&&!DEMO){setTimeout(ctTick,2000);setInterval(()=>{if(tab==='ppl')ctTick()},2e4)}
/* إشعارات الجوال لطلبات اللاعبين. المرسل سكربت صغير في حساب Google (docs/push-sender.gs): يعرف إن فيه طلب جديد بس، وما يقدر يقرا الاسم.
   sw.js على جوال المنظّم هو اللي يجيب الطلب ويفك تشفيره، ومفتاح الصندوق محفوظ له في IndexedDB (padel-push).
   لو PUSH_URL فاضي في levelq.js، الميزة كلها مخفية */
const PUSH=(()=>{
const LK='padel-push',URLP=LVQ.pushUrl(),sup='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),app=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
let st={};try{st=JSON.parse(localStorage.getItem(LK)||'{}')||{}}catch(e){}
const keep=()=>{try{localStorage.setItem(LK,JSON.stringify(st))}catch(e){}};
const usable=()=>!!URLP&&!GUEST&&!DEMO&&!!lvBox();
const on=()=>!!st.c&&sup&&Notification.permission==='granted';
/* text/plain عشان المتصفح ما يسوي طلب تمهيدي، وسكربت Google ما يرد عليه */
async function call(o){const ab=new AbortController(),t=setTimeout(()=>ab.abort(),25000);try{const r=await fetch(URLP,{method:'POST',body:JSON.stringify(o),signal:ab.signal}),j=await r.json();if(!j.ok)throw new Error(j.e||'push');return j}finally{clearTimeout(t)}}
/* يثبت للمرسل إن الجهاز جهاز المنظّم: السر الحالي للصندوق، والسيرفر عنده بصمته بس */
async function enlist(sub){const x=lvBox();for(let i=0;;i++){const n=(await lqNet(x.c+'?mask.fieldPaths=n')).fields.n.stringValue;
  try{const j=await call({a:'on',c:x.c,x:await lqSec(x.key,n),ep:sub.endpoint,k:st.k||''});st={c:x.c,k:j.k,ep:sub.endpoint};keep();await LVQ.pushBox({c:x.c,key:x.key,fb:/localhost/.test(LVQ.base())?LVQ.base().replace(/q\/$/,'t/'):''});return}catch(e){if(e.message!=='proof'||i)throw e}}}
async function turnOn(){
  if(await Notification.requestPermission()!=='granted')return'no';
  const reg=await navigator.serviceWorker.ready,g=await(await fetch(URLP)).json(),want=Uint8Array.from(atob(g.pub.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
  let s=await reg.pushManager.getSubscription();if(s){const k=new Uint8Array(s.options.applicationServerKey||0);if(k.length!==want.length||k.some((v,i)=>v!==want[i])){await s.unsubscribe();s=null}}
  s=s||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:want});
  await enlist(s);return''}
async function turnOff(){const o=st;st={};keep();await LVQ.pushBox(null).catch(()=>{});try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(s)await s.unsubscribe()}catch(e){}badge(0);if(o.ep)await call({a:'off',ep:o.ep,k:o.k}).catch(()=>{})}
/* لو تغيّر رابط الاستقبال أو جدد النظام العنوان: نسجل من جديد بدون ما نسأله */
let busy=false;async function sync(){if(!usable()||!on()||busy)return;busy=true;try{const s=await(await navigator.serviceWorker.ready).pushManager.getSubscription();if(!s){st={};keep();safeRender()}else if(s.endpoint!==st.ep||lvBox().c!==st.c)await enlist(s)}catch(e){}busy=false}
function badge(n){try{if(n&&on())navigator.setAppBadge(n).catch(()=>{});else if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{})}catch(e){}}
function row(){if(!usable())return'';const w=(t)=>`<div class="rw"><span class="gr">إشعارات الجوال<div class="sm">${t}</div></span></div>`;
  if(ios&&!app)return w('افتح التطبيق من أيقونته في الشاشة الرئيسية، ومن هناك تفعّلها');
  if(!sup)return w('هذا المتصفح ما يدعمها');
  if(Notification.permission==='denied')return w('مقفولة من إعدادات الجوال. افتح الإعدادات ← الإشعارات ← التطبيق، واسمح بها');
  return`<div class="rw"><span class="gr">إشعارات الجوال<div class="sm">يرن جوالك إذا لاعب أرسل بياناته، حتى والتطبيق مقفل</div></span><button class="sw" role="switch" id="pushsw" aria-label="إشعارات الجوال" aria-checked="${on()}"></button></div>`}
document.addEventListener('click',async e=>{const b=e.target.closest('#pushsw');if(!b||b.disabled)return;b.disabled=true;
  if(on()){await turnOff();render();toast('وقفت إشعارات الجوال');return}
  b.setAttribute('aria-checked','true');let r;try{r=await turnOn()}catch(err){r='net'}render();
  toast(r===''?'اشتغلت. أول طلب جديد يرن على جوالك':r==='no'?'ما انسمح بالإشعارات':'ما اشتغلت، تأكد من النت وجرّب مرة ثانية')});
const openReg=()=>{if(!GUEST&&groups.length)APP.go('ppl')};
if(sup)navigator.serviceWorker.addEventListener('message',e=>{if(e.data==='open-reg'){openReg();lqTick()}});
if(QS.get('open')==='reg'){history.replaceState(null,'',location.pathname);setTimeout(openReg,0)}
if(URLP&&!GUEST&&!DEMO){setTimeout(sync,3000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()})}
return{row,badge,sync,on}})();
document.addEventListener('submit',e=>{if(e.target.id==='lvf'){e.preventDefault();lvRead(e.target.t.value)}});
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.rgadd){const R=regOf();if(!R.list.some(x=>x.id===d.rgadd))R.list.push({id:d.rgadd,paid:0,at:Date.now(),free:null});await regSave();return}
  if(d.rgpay){const x=regOf().list.find(z=>z.id===d.rgpay);if(x){x.paid=x.paid?0:1;await regSave()}return}
  if(d.rgfree){const x=regOf().list.find(z=>z.id===d.rgfree),v=freeFor(d.rgfree);if(x&&v){x.free=v.from.id;x.paid=0;await regSave();toast('استخدم مقعده المجاني')}return}
  if(d.rgdel){if(d.sure!=='1'){askSure(b,'تأكيد');return}const R=regOf();R.list=R.list.filter(z=>z.id!==d.rgdel);await regSave();return}
  if(b.id==='rgclear'){if(d.sure!=='1'){d.sure='1';b.textContent='متأكد؟ اضغط مرة ثانية';return}grp().reg={list:[]};await regSave();return}
  if(b.id==='rgaddtile'){addOpen=true;render();const i=$('#rgnew');i&&i.focus();return}
  if(b.id==='rggo'){const t=tourG(),src=grp();if(!t){groupSheet();toast('حدد جماعة البطولة من «تعديل»');return}
    if(t!==src){t.reg=t.reg||{list:[]}; // المسجلين في جماعة حبية ينتقلون لجماعة البطولة بالاسم
      src.reg.list.forEach(x=>{const p=src.roster.find(z=>z.id===x.id);if(!p)return;let q=t.roster.find(z=>z.name===p.name);if(!q){q={id:'p'+uid(),name:p.name};t.roster.push(q)}if(!q.phone&&p.phone)q.phone=p.phone;if(!t.reg.list.some(z=>z.id===q.id))t.reg.list.push(Object.assign({},x,{id:q.id}))});
      src.reg={list:[]};await saveGroups();switchGroup(t.id)}
    backTo=null;setLG(gid);kindSync();const L=regOf().list.slice(0,regCap());present=new Set(L.map(x=>x.id));addOpen=false;
    cfg.booking=[60,90,120].includes(+(PP||ppLoad()).tdur)?+(PP||ppLoad()).tdur:120;cfg.rounds=null;cfg.courts=null;
    tab='play';orgPage=null;render();window.scrollTo(0,0);toast('المسجلين محددين، راجع وولّد');return}
  if(d.rgwa){waSheet(d.rgwa);return}
  if(d.pickc){try{const r=await navigator.contacts.select(['tel'],{multiple:false});const t=r&&r[0]&&r[0].tel&&r[0].tel[0];if(t){const p=roster.find(x=>x.id===d.pickc);p.phone=t.trim();await saveRoster();waSheet(p.id)}}catch(err){}return}
  if(d.tcp){copyAny(fillTpl(tpls()[d.tcp],null),'انسخت '+TPLN[d.tcp],b);return}
  if(d.ted){tplSheet(d.ted);return}
  if(d.trs){const g=grp();if(g.tpl){delete g.tpl[d.trs]}await saveGroups();closeSheet();render();toast('رجع النص الأصلي');return}
  if(d.mny){const s=postTour();if(!s)return;const c=clone(s),M=moneyOf(s);c.money={paid:M.paid,fee:M.fee,courts:M.courts,prize:M.prize};c.money[d.mny]=Math.max(0,c.money[d.mny]+(+d.d));await saveSession(c);return}
  if(b.id==='pmwa'){const s=active()||sessions.find(isT),p=roster.find(x=>x.id===pmSel);if(p&&p.phone)window.open(waLink(p.phone,pmText(s,pmSel)),'_blank');else if(!isT(s))window.open('https://wa.me/?text='+encodeURIComponent(pmText(s,pmSel)),'_blank');else waSheet(pmSel);return}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='rgaddf'){e.preventDefault();const inp=f.querySelector('input'),v=inp.value.trim();addOpen=false;inp.blur();pendingRender=false;if(!v){render();return}
    let p=roster.find(x=>x.name===v);if(!p){p={id:'p'+uid(),name:v};roster.push(p);grp().roster=roster}const R=regOf();if(!R.list.some(x=>x.id===p.id))R.list.push({id:p.id,paid:0,at:Date.now(),free:null});await saveGroups();render();return}
  if(f.id==='phf'){e.preventDefault();const p=roster.find(x=>x.id===f.dataset.pid),v=f.ph.value.trim();f.ph.blur();if(p){p.phone=v;await saveRoster();toast(v?'انحفظ الرقم':'انشال الرقم');waSheet(p.id)}return}
  if(f.id==='tplf'){e.preventDefault();const g=grp();g.tpl=Object.assign({},g.tpl||{},{[f.dataset.k]:f.t.value});await saveGroups();closeSheet();render();toast('انحفظت الرسالة');return}});

/* ---------- sheets ---------- */
function openSheet(html){$('#sheet').innerHTML='<div class="grab"></div>'+html;$('#sheetbg').classList.add('on');$('#toast').classList.remove('on','act')}
function closeSheet(){$('#sheetbg').classList.remove('on')}
$('#sheetbg').addEventListener('click',e=>{if(e.target.id!=='sheetbg')return;closeSheet();setW=null;attSel=null;restSel=null;subSel=null;sset=null;if(fmtOpen){fmtOpen=false;fmtKeep();render()}});
function pickSheet(k,i){const s=active();const [ri,mi]=k.split('_').map(Number);const m=s.schedule[ri].m[mi];const cur=(drafts[k]||s.scores[k]||[])[i];
  const f=fmtOf(s),max=Math.max(f.count==='pts'?s.points:f.count==='games'?f.games:7,cur||0);
  openSheet(`<h4>${team(s,m[i])}</h4><p>${f.count==='pts'?'كم نقطة جابوا؟ النتيجة الثانية تتعبى تلقائياً.':f.count==='games'?'كم شوط كسبوا؟':'كم شوط كسبوا؟ ثم اختر نتيجة الفريق الثاني.'}</p><div class="nums">${Array.from({length:max+1},(_,v)=>`<button data-num="${v}" data-k="${k}" data-i="${i}" aria-pressed="${cur===v}">${v}</button>`).join('')}</div>`)}
function fmtSheet(){fmtLoad();fmtOpen=true;
  openSheet(`<h4>طريقة اللعب الحبي</h4><p>الأصل أمريكانو. اللي تختاره هنا يتحفظ لـ«${esc(grp().name)}» ويمشي على كل الجلسات الجاية.</p>
  <div class="sh" style="margin-top:6px"><span>الفرق</span></div><div class="grp"><div class="rw"><div class="seg two wide">${[['rot','متغيرة'],['fixed','ثابتة']].map(([k,l])=>`<button data-fm="${k}" aria-pressed="${cfg.mode===k}">${l}</button>`).join('')}</div></div>
  <div class="rw"><span class="gr sm">${cfg.mode==='fixed'?'نفس الزميل طول الجلسة، وكل فريق يلعب ضد الفرق الثانية.':'الزميل والخصوم يتغيرون كل جولة.'}</span></div></div>
  ${cfg.mode==='fixed'?'':(()=>{const rt=ratings();return `<div class="sh"><span>التوزيع</span></div><div class="grp"><div class="rw"><div class="seg two wide">${[['am','أمريكانو'],['mex','مكسيكانو']].map(([k,l])=>`<button data-ff="${k}" aria-pressed="${cfg.fmt===k}">${l}</button>`).join('')}</div></div>
  <div class="rw"><span class="gr sm">${cfg.fmt==='mex'?'كل جولة تتركب حسب الترتيب: الأول مع الأخير ضد الثاني مع قبل الأخير، والثالث والرابع نفس الشي، فالفرق تتوازن.':'الجدول كامل من البداية: زميل جديد كل جولة، والخصوم يتوزعون بالتساوي.'}</span></div>
  ${cfg.fmt==='am'?`<div class="rw"><span class="gr">وازن المستويات<div class="sm">${rt.n?'الفرق تتقارب حسب نتايج الجلسات السابقة':'يشتغل بعد أول جلسة منتهية'}</div></span><button class="sw" role="switch" id="balsw" aria-label="وازن المستويات" aria-checked="${cfg.bal&&!!rt.n}" ${rt.n?'':'disabled'}></button></div>`:''}</div>`})()}
  <div class="sh"><span>العدّ</span></div><div class="grp"><div class="rw"><div class="seg wide" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[['pts','نقاط'],['games','أشواط'],['set','مجموعة 6']].map(([k,l])=>`<button data-fc="${k}" aria-pressed="${cfg.count===k}">${l}</button>`).join('')}</div></div>
  ${cfg.count==='pts'?`<div class="rw"><span class="gr">نقاط المباراة<div class="sm">${cfg.points%4?'ننصح بمضاعفات 4 عشان الإرسال يتساوى':'كل نقطة لها قيمة، بدون 15/30/40'}</div></span><div class="stp"><b>${cfg.points}</b>${pillBtns('points',cfg.points<=4,cfg.points>=40)}</div></div>`
   :cfg.count==='games'?`<div class="rw"><span class="gr">أول من يوصل<div class="sm">أشواط بنظام 15/30/40</div></span><div class="stp"><b>${cfg.games}</b>${pillBtns('games',cfg.games<=2,cfg.games>=9)}</div></div>`
   :`<div class="rw"><span class="gr sm">أول من يوصل 6 أشواط بفارق شوطين، وإذا تعادلوا 6–6 شوط فاصل. النتيجة تسجلها بعد ما تخلص المجموعة.</span></div>`}</div>
  <div style="margin-top:14px"><button class="btn pri" data-close="1">تم</button></div>`)}
const TCOL=['#123f8c','#248a3d','#c96f00','#8e3ab8','#b0303a','#0f7c8c','#5a4400','#3a3a3c'];
function lastTeams(){const ids=new Set(present);const s=sessions.find(x=>x.mode==='fixed'&&x.teams&&x.teams.length);if(!s)return null;const t=s.teams.filter(t=>t.every(id=>ids.has(id)));return t.length?t.map(x=>x.slice()):null}
function teamSheet(){const ids=roster.filter(p=>present.has(p.id)).map(p=>p.id),ti=id=>tb.pairs.findIndex(t=>t.includes(id)),done=tb.pairs.length*2===ids.length,lt=lastTeams();
  openSheet(`<h4>كوّن الفرق</h4><p>${tb.pick?'اختر زميله':'اضغط على لاعبين يصيرون فريق، واضغط على فريق لفكّه.'}</p>
  <div class="chips ngrid">${ids.map(id=>{const i=ti(id);return `<button class="chip" data-tb="${esc(id)}" style="${i>=0?`background:${TCOL[i%TCOL.length]};border-color:${TCOL[i%TCOL.length]};color:#fff;font-weight:700`:tb.pick===id?'border:2px solid var(--tint);font-weight:700':''}">${esc(nm(null,id))}${i>=0?` <span style="opacity:.75;font-size:13px">${i+1}</span>`:''}</button>`}).join('')}</div>
  <p class="foot" style="text-align:center">${tb.pairs.length} من ${ids.length/2} فرق</p>
  <div class="row" style="display:grid;grid-template-columns:${lt?'1fr 1fr':'1fr'};gap:8px;margin-top:6px"><button class="btn sec" id="tbrand" style="margin:0">وزّع عشوائياً</button>${lt?'<button class="btn sec" id="tblast" style="margin:0">نفس فرق آخر مرة</button>':''}</div>
  <div style="margin-top:10px"><button class="btn pri" id="tbgo" ${done?'':'disabled'}>ابدأ</button><button class="btn sec" data-close="1">رجوع</button></div>`)}
let setW=null;
function setSheet(k){const s=active();const [ri,mi]=k.split('_').map(Number),m=s.schedule[ri].m[mi];
  if(setW==null){openSheet(`<h4>مين كسب المجموعة؟</h4><p>بعدها تختار النتيجة.</p><div style="display:grid;gap:10px">${[0,1].map(i=>`<button class="btn sec" style="min-height:64px;font-size:18px" data-setw="${i}" data-k="${k}">${team(s,m[i])}</button>`).join('')}</div>
    <div style="margin-top:12px"><button class="btn sec" data-setfree="${k}">نتيجة ثانية (ما خلصت المجموعة)</button></div>`);return}
  const sc=['6-0','6-1','6-2','6-3','6-4','7-5','7-6'];
  openSheet(`<h4>${team(s,m[setW])}</h4><p>كسبوا المجموعة بكم؟</p><div class="nums" style="grid-template-columns:repeat(4,minmax(0,1fr))">${sc.map(x=>`<button data-setsc="${x}" data-k="${k}" dir="ltr" style="font-size:19px">${x.replace('-','–')}</button>`).join('')}</div>
    <div style="margin-top:12px"><button class="btn sec" data-setback="${k}">رجوع</button></div>`)}
let attSel=null;
function attSheet(){const s=active();attSel=attSel||new Set(act(s));restSel=restSel||new Set();[...restSel].forEach(id=>{if(!attSel.has(id))restSel.delete(id)});
  const n=attSel.size,nx=n-restSel.size,bk=s.booked||s.courts,c=Math.max(1,Math.min(bk,Math.floor(n/4))),cn=Math.min(bk,Math.floor(nx/4));
  const here=roster.filter(p=>attSel.has(p.id));
  openSheet(`<h4>تعديل الحاضرين</h4><p>${s.fmt==='mex'?'التغيير يطبق من الجولة الجاية.':'الجولات اللي انلعبت تظل محفوظة، والجولات الباقية ينعاد توزيعها.'}</p>
  <div class="sh" style="margin-top:4px"><span>مين حاضر (اضغط على اللي وصل أو مشى)</span></div>
  <div class="chips ngrid">${roster.map(p=>`<button class="chip" data-att="${esc(p.id)}" aria-pressed="${attSel.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>
  <form class="attf" id="attaddf"><input id="attnew" placeholder="لاعب جديد وصل" maxlength="30" enterkeyhint="done" aria-label="اسم لاعب جديد"><button>أضف</button></form>
  ${here.length?`<div class="sh"><span>مين يبي يرتاح الجولة الجاية بس</span></div>
  <div class="chips ngrid ptiles">${here.map(p=>`<button class="chip" data-rst="${esc(p.id)}" aria-pressed="${restSel.has(p.id)}">${esc(p.name)}</button>`).join('')}</div>`:''}
  <p class="foot" style="text-align:center">${n<4?'لازم 4 حاضرين على الأقل':nx<4?'لازم 4 يلعبون الجولة الجاية على الأقل':`${n} حاضرين · ${c} ${c>1?'ملاعب':'ملعب'}${restSel.size?` · الجولة الجاية ${cn*4} يلعبون على ${cn} ${cn>1?'ملاعب':'ملعب'}`:''}`}</p>
  <div style="margin-top:10px"><button class="btn pri" id="attok" ${n<4||nx<4?'disabled':''}>طبّق وأعد التوزيع</button><button class="btn sec" data-close="1">إلغاء</button></div>`)}
/* قبل أي نتيجة: المنسحب ينشال من البطولة، واللي بداله ياخذ مكانه باسمه وتنحسب له النقاط */
const preStart=s=>!Object.keys(s.scores).length&&!Object.values(drOf(s)).some(Boolean);
async function swapPlayer(s0,id,name){const s=clone(s0),g=grp();let p=roster.find(x=>x.name===name);
  if(p&&s.players.includes(p.id)){toast(name+' موجود في البطولة');return false}
  if(!p){p={id:'p'+uid(),name};roster.push(p);g.roster=roster}
  const sw=x=>x===id?p.id:x;s.players=s.players.map(sw);if(s.active)s.active=s.active.map(sw);delete s.names[id];s.names[p.id]=name;
  s.schedule.forEach(r=>{r.m=r.m.map(m=>m.map(t=>t.map(sw)));r.rest=r.rest.map(sw)});Object.values(s.subs||{}).forEach(r=>{delete r[id]});
  const L=g.reg&&g.reg.list,i=L?L.findIndex(e=>e.id===id):-1;
  if(i>=0){const e=L.find(x=>x.id===p.id)||{id:p.id,paid:0,at:Date.now(),free:null};L[i]=e;g.reg.list=L.filter((x,j)=>x!==e||j===i)}
  await saveGroups();await saveSession(s);return true}
function subSheet(){const s=active(),cur=Math.max(0,curRound(s));subSel=subSel||{ri:cur,id:null,w:false,name:''};const ri=subSel.ri,r=s.schedule[ri];
  if(!subSel.id){const inR=r.m.flatMap(m=>m.flat());
    openSheet(`<h4>بديل في الجولة ${ri+1}</h4><p>مين غايب أو تأخر؟ الجدول ما يتغير، والبديل يلعب مكانه.</p>
    <div class="chips ngrid">${inR.map(id=>{const sb=subOf(s,ri,id);return `<button class="chip" data-subp="${esc(id)}" style="${sb?'border:2px solid var(--orange)':''}">${esc(nm(s,id))}${sb?`<i class="stx">بداله ${esc(sb.n)}</i>`:''}</button>`}).join('')}</div>
    <p class="foot" style="text-align:center">المتأخر ياخذ نص نقاط البديل، والكسر ينزل لتحت، وبحد أعلى 7. الشريك والخصوم ياخذون نقاطهم كاملة.</p>
    <div style="margin-top:10px"><button class="btn sec" data-close="1">إلغاء</button></div>`);return}
  const id=subSel.id,sb=subOf(s,ri,id),others=roster.filter(p=>!s.players.includes(p.id)),full=subSel.w&&preStart(s),opts=(full?[]:['المنظم']).concat(others.map(p=>p.name));if(full&&subSel.name==='المنظم')subSel.name='';
  openSheet(`<h4>${esc(nm(s,id))} · الجولة ${ri+1}</h4><p>${sb?`حالياً يلعب بداله ${esc(sb.n)}.`:'اختر البديل، أو اكتب اسمه.'}</p>
  <div class="seg two wide">${[[0,'هالجولة بس'],[1,'انسحب من البطولة']].map(([k,l])=>`<button data-subw="${k}" aria-pressed="${subSel.w===!!k}">${l}</button>`).join('')}</div>
  <p class="foot" style="text-align:center;margin-bottom:10px">${full?'البديل ياخذ مكانه من البداية باسمه، وتنحسب له النقاط ويدخل الترتيب.':subSel.w?'البديل يكمل مكانه كل الجولات الباقية، واللاعب ما ياخذ نقاط عنها وينزل آخر الترتيب.':`${esc(nm(s,id))} ياخذ نص نقاط البديل في هالجولة وبحد أعلى 7، ويرجع يلعب الجولة الجاية.`}</p>
  <div class="chips ngrid ptiles">${opts.map(x=>`<button class="chip" data-subn="${esc(x)}" aria-pressed="${subSel.name===x}">${esc(x)}</button>`).join('')}</div>
  <form class="attf" id="subf"><input id="subname" placeholder="اسم بديل ثاني" maxlength="30" enterkeyhint="done" aria-label="اسم البديل" value="${opts.includes(subSel.name)?'':esc(subSel.name)}"></form>
  <div style="margin-top:12px"><button class="btn pri" id="subok" ${subSel.name?'':'disabled'}>${subSel.name?'ثبّت البديل':'اختر البديل أولاً'}</button>${sb?`<button class="btn dng" id="subrm">رجّع ${esc(nm(s,id))}${sb.w?' للبطولة':''}</button>`:''}<button class="btn sec" id="subback">رجوع</button></div>`)}
/* مكسيكانو: الجولات اللي ما تركبت للحين */
const mexLeft=s=>s.fmt==='mex'?Math.max(0,total(s)-s.schedule.length):0;
/* جولات اللاعب. بالحبي ممكن ينضم متأخر، فالجولات اللي ما كان فيها ما تنحسب راحة */
const plRounds=(s,id)=>s.schedule.map((r,ri)=>ri).filter(ri=>isT(s)||s.schedule[ri].rest.includes(id)||s.schedule[ri].m.some(m=>m.some(t=>t.includes(id))));
const pmIds=s=>isT(s)?s.players:act(s);
function pmText(s,id){const L=[],cnt={},mates=new Set(),T=isT(s),left=mexLeft(s);
  plRounds(s,id).forEach(ri=>{const r=s.schedule[ri],mi=r.m.findIndex(m=>m.some(t=>t.includes(id)));
    if(mi<0){L.push(`الجولة ${ri+1} · راحة`);return}
    const m=r.m[mi],ti=m[0].includes(id)?0:1,mate=m[ti].find(x=>x!==id),op=m[1-ti];mates.add(mate);op.forEach(x=>cnt[x]=(cnt[x]||0)+1);
    L.push(`الجولة ${ri+1} · ملعب ${mi+1}\nمعك: ${nm(s,mate)} · ضدك: ${op.map(x=>nm(s,x)).join(' و')}`)});
  if(!T)return `هلا ${nm(s,id)} 👋 هذا جدولك في ${sName(s)}:\n\n${L.join('\n\n')}${left?`\n\nباقي ${cntW(left,W_RD)}، تتركب حسب الترتيب أول بأول.`:''}\n\nبالتوفيق 🎾`;
  const two=Object.keys(cnt).filter(x=>cnt[x]>1).map(x=>nm(s,x));
  return `هلا ${nm(s,id)} 👋 هذا جدولك في ${s.name||'البطولة'}:\n${s.day?`\n📅 ${fmtDate(sDay(s))}${s.time?`\n⏰ ${s.time}`:''}${s.venue?`\n📍 ${s.venue}`:''}\n`:''}\n${L.join('\n\n')}\n\nبتلعب مع ${mates.size} شركاء مختلفين${two.length?`، وبتواجه ${two.join(' و')} مرتين`:''}.\nبالتوفيق 🎾`}
function msgSheet(){const s=active()||sessions.find(isT);if(!s)return;const T=isT(s),ids=pmIds(s).slice().sort((a,b)=>nm(s,a).localeCompare(nm(s,b),'ar'));if(!pmSel||!ids.includes(pmSel))pmSel=ids[0];
  openSheet(`<h4>${T?'رسائل وجداول اللاعبين':'جدول لاعب واحد'}</h4><p>اختر اللاعب، وأرسل له ${T?'رسالته':'جدوله'} نص أو صورة.</p>
  <div class="pchips">${ids.map(id=>`<button data-pm="${esc(id)}" aria-pressed="${pmSel===id}">${esc(nm(s,id))}</button>`).join('')}</div>
  <div class="pmtxt" id="pmtxt">${esc(pmText(s,pmSel))}</div>
  <div class="two pmact"><button class="btn pri" id="pmwa">إرسال بالواتساب</button><button class="btn sec" id="pmimg">صورة جدوله</button><button class="btn sec" id="pmcopy">نسخ الرسالة</button><button class="btn sec" id="pmall">نسخ رسائل الكل</button><button class="btn sec" id="pmfull">صورة للقروب</button><button class="btn sec" data-close="1">تم</button></div>`)}
async function copyAny(t,ok,b){try{await navigator.clipboard.writeText(t);if(b&&b.isConnected)copied(b);else toast(ok||'تم النسخ')}catch(e){openSheet(`<h4>انسخ النص</h4><p>اضغط مطولاً على النص ثم «نسخ».</p><textarea readonly>${esc(t)}</textarea><div style="margin-top:10px"><button class="btn sec" data-close="1">تم</button></div>`);setTimeout(()=>{const a=$('#sheet textarea');a&&a.select()},300)}}
const parseNum=v=>{v=String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.').trim();const n=parseFloat(v);return isFinite(n)&&n>0?n:0};

function groupSheet(){
  openSheet(`<h4>الجماعات</h4><p>كل جماعة لها لاعبين وجلسات وترتيب خاص فيها.</p>
  <div class="grp">${groups.map(g=>{const n=allSessions.filter(x=>(x.gid||'g1')===g.id).length;return `<div class="rw" data-grow="${esc(g.id)}"><button class="gr nmb" style="text-align:start;min-height:44px" data-gpick="${esc(g.id)}"><b>${esc(g.name)}</b>${isTourG(g)?'<span class="tag fr">بطولة</span>':''}<div class="sm">${g.roster.length} لاعبين · ${n} جلسات</div></button>${g.id===gid?'<span class="ok">✓</span>':''}<button class="lnk" data-gren="${esc(g.id)}">تعديل</button>${groups.length>1?`<button class="lnk" style="color:var(--red)" data-gdel="${esc(g.id)}">حذف</button>`:''}</div>`}).join('')}</div>
  <p class="foot">الجماعة اللي عليها «بطولة» تفتح بطولات، والباقي لعب حبي. تغيّرها من «تعديل».</p>
  <div class="sh"><span>جماعة جديدة</span></div>
  <form class="grp" id="gaddf"><div class="rw"><input id="gnew" placeholder="اسم الجماعة" maxlength="24" enterkeyhint="done" style="flex:1;border:0;background:none;font-size:17px;min-height:34px;outline:none"><button class="lnk">أضف</button></div></form>
  <div style="margin-top:14px"><button class="btn sec" data-close="1">تم</button></div>`)}
/* ---------- actions ---------- */
async function startSession(teams){
  const ids=roster.filter(p=>present.has(p.id)).map(p=>p.id),names={};ids.forEach(id=>names[id]=roster.find(p=>p.id===id).name);
  const T=cfg.kind==='tour',f=fmtOf(cfg);if(!T){grp().fmt=f;await saveGroups()}
  const s={id:'s'+Date.now(),gid,created:Date.now(),startedAt:null,fmt:T?'am':(f.mode==='fixed'?'am':f.fmt),mode:T?'rot':f.mode,count:T?'pts':f.count,games:f.games,bal:!T&&f.bal,players:ids,active:ids.slice(),names,courts:cfg._c,booked:cfg._c,points:f.points,booking:cfg.booking,total:cfg._R,scores:{},done:false,schedule:[]};
  if(T)Object.assign(s,{kind:'tour',venue:(PP||(PP=ppLoad())).venue,day:evDay(),time:PP.time,name:cfg.tname.trim()||autoName(),roundLen:tRoundMin(f.points),subs:{}});
  if(teams){s.teams=teams.map(t=>t.slice());s.schedule=genFixed(s.teams,s.courts,cfg._R)}
  else if(s.fmt==='mex')s.schedule=genSchedule(ids,cfg._c,1).rounds.map(r=>({m:r.m,rest:r.rest}));
  else{const rt=s.bal?ratings().r:null;s.schedule=genSchedule(ids,cfg._c,cfg._R,T?400:null,rt?{rating:rt}:null).rounds.map(r=>({m:r.m,rest:r.rest}))}
  drafts={};openR=new Set();tb=null;await saveSession(s);window.scrollTo(0,0);if(T){pmSel=null;msgSheet()}}
async function applyAttendance(){
  const s=clone(active()),ids=roster.filter(p=>attSel.has(p.id)).map(p=>p.id);if(ids.length<4)return;
  ids.forEach(id=>{if(!s.players.includes(id))s.players.push(id);s.names[id]=(roster.find(p=>p.id===id)||{}).name||s.names[id]});
  const rs=[...(restSel||[])].filter(id=>ids.includes(id)),av=ids.filter(id=>!rs.includes(id));if(av.length<4)return;
  s.active=ids;if(!s.booked)s.booked=s.courts;s.courts=Math.max(1,Math.min(s.booked,Math.floor(ids.length/4)));
  const D=s.schedule.map((r,i)=>i).filter(i=>roundDone(s,i)),dc=D.length,keep=D.map(i=>s.schedule[i]),ns={};D.forEach((i,j)=>s.schedule[i].m.forEach((m,mi)=>ns[j+'_'+mi]=s.scores[i+'_'+mi]));s.scores=ns;s.focus=null;drafts={};
  const c1=Math.max(1,Math.min(s.courts,Math.floor(av.length/4)));
  if(s.fmt==='mex'){s.schedule=keep;if(s.schedule.length<total(s)){const {arr}=standings(s);const rank=arr.map(o=>o.id).filter(id=>av.includes(id));av.forEach(id=>{if(!rank.includes(id))rank.push(id)});
    const last=keep.length?keep[keep.length-1].rest:[];const nr=mexRound(rank,c1,restCounts(s),last);nr.rest=nr.rest.concat(rs);s.schedule.push(nr)}}
  else{const left=total(s)-dc,rt=s.bal?ratings().r:null;let gen=[];
    if(left>0&&rs.length){const r1=genSchedule(av,c1,1,null,Object.assign(schedHistory(keep),rt?{rating:rt}:{})).rounds[0];gen.push({m:r1.m,rest:r1.rest.concat(rs)})}
    const L2=left-gen.length;if(L2>0){const base=keep.concat(gen);gen=gen.concat(genSchedule(ids,s.courts,L2,null,Object.assign(schedHistory(base),rt?{rating:rt}:{})).rounds.map(r=>({m:r.m,rest:r.rest})))}
    s.schedule=keep.concat(gen)}
  restSel=null;
  attSel=null;closeSheet();undoSnap=clone(active());await saveSession(s);toast(`انحدّث الحاضرين (${ids.length})`,true);
}
async function saveRound(ri){
  const prev=active(),s=clone(prev),sc={};let bad=false;
  s.schedule[ri].m.forEach((m,mi)=>{const k=ri+'_'+mi,v=drafts[k]||s.scores[k];if(!v||v[0]==null||v[1]==null)bad=true;else sc[k]=v.map(Number)});
  if(bad){toast('كمّل نتايج كل الملاعب');return}
  const wasCur=ri===curRound(prev);if(wasCur)s.focus=ri+1;
  Object.assign(s.scores,sc);Object.keys(sc).forEach(k=>delete drafts[k]);openR.delete(ri);
  const now=Date.now();if(!s.startedAt)s.startedAt=s.clk?s.clk.a:now-matchMin(s)*60000;
  if(!roundDone(prev,ri)){clkSave(s,ri,now,endM&&endM.k===s.id+'_'+ri?endM.t:0);wakeSnd()} // تعديل نتيجة قديمة ما يلمس الوقت
  if(s.fmt==='mex'&&curRound(s)<0&&s.schedule.length<total(s))s.schedule.push(mexNext(s));
  if(curRound(s)<0)delete s.clk;
  undoSnap=clone(prev);await saveSession(s);
  if(wasCur)nextSheet(active());
  toast(`انحفظت الجولة ${ri+1}`,true);
}
function nextHTML(s){const cur=curRound(s),{arr,eq}=rankFor(s),R=total(s),dc=doneCount(s);
  const r=cur>=0?s.schedule[cur]:null;
  const m=r?`<div class="sh"><span>الجولة ${cur+1} من ${R}</span></div><div class="grp">${r.m.map((m,mi)=>`<div class="rw"><span class="sm" style="flex:none">ملعب ${mi+1}</span><span class="gr" style="font-size:15px"><b>${teamR(s,m[0],cur)}</b> <span class="sm">ضد</span> <b>${teamR(s,m[1],cur)}</b></span></div>`).join('')}${r.rest.length?`<div class="rw"><span class="gr sm">راحة: ${r.rest.map(id=>esc(nm(s,id))).join('، ')}</span></div>`:''}</div>`:'';
  const t=`<div class="sh"><span>${cur>=0?`الترتيب بعد ${dc} ${dc===1?'جولة':'جولات'}`:'الترتيب النهائي'}</span></div><div class="grp rkl">${arr.filter(o=>o.mp).map((o,i)=>`<div class="rw" data-k="${rkey(o)}" style="min-height:42px"><span class="rk ${i<2?'k'+(i+1):''}">${i+1}</span><span class="gr">${esc(ename(s,o))}${o.out?'<span class="tag out">انسحب</span>':''}</span><b data-n style="font-variant-numeric:tabular-nums">${o.team?o.w+' فوز':evalue(s,o,eq)}</b></div>`).join('')}</div>`;
  return{m,t,cur}}
function nextSheet(s){if(!s)return;const {m,t,cur}=nextHTML(s);
  openSheet(`<h4>${cur>=0?'الجولة الجاية':'خلصت الجولات 🎉'}</h4><p>${cur>=0?'المباريات الجاية والترتيب الحين.':'أنهِ الجلسة عشان تنحفظ في السجل.'}</p>${m}${t}
  <div style="margin-top:14px">${cur>=0?`<button class="btn pri" data-gonext="${cur}">يلا الجولة ${cur+1}</button>`:'<button class="btn pri" id="finish2">إنهاء الجلسة</button>'}<button class="btn sec" data-close="1">إغلاق</button></div>`)}

/* ---------- session settings mid-session ---------- */
let sset=null;
const pillSS=(k,dn,up)=>pillBtns(k,dn,up).replace(/data-st=/g,'data-ss=');
function ssetMin(s){return Math.max(1,lastScored(s)+1,s.fmt==='mex'?s.schedule.length:0)}
function ssetSheet(){const s=active();if(!s)return;const f=fmtOf(s);sset=sset||{points:s.points,games:f.games,total:total(s)};
  const mn=ssetMin(s),dc=doneCount(s),N=isT(s)?s.players.length:act(s).length,pl=s.mode==='fixed'?null:plays(N,s.courts,sset.total);
  openSheet(`<h4>إعدادات الجلسة</h4><p>الجولات اللي انلعبت تظل بنتايجها، والتغيير يطبق على الباقي.</p>
  <div class="grp">
  ${f.count==='pts'?`<div class="rw"><span class="gr">نقاط المباراة${sset.points%4?'<div class="sm">ننصح بمضاعفات 4 عشان الإرسال يتساوى</div>':''}</span><div class="stp"><b>${sset.points}</b>${pillSS('points',sset.points<=4,sset.points>=40)}</div></div>`
   :f.count==='games'?`<div class="rw"><span class="gr">أول من يوصل</span><div class="stp"><b>${sset.games}</b>${pillSS('games',sset.games<=2,sset.games>=9)}</div></div>`:''}
  <div class="rw"><span class="gr">عدد الجولات<div class="sm">${dc} انلعبت${s.fmt==='mex'?'':` · أقل شي ${mn}`}</div></span><div class="stp"><b>${sset.total}</b>${pillSS('total',sset.total<=mn,sset.total>=30)}</div></div>
  </div>
  ${pl&&!pl.eq?'<p class="foot">بهذا العدد من الجولات ما يتساوى عدد المباريات بين اللاعبين، والترتيب يصير بالمعدل.</p>':''}
  ${f.count==='pts'&&sset.points!==s.points?'<p class="foot">النتايج اللي ما انحفظت في الجولة الحالية تنمسح عشان تنعاد بالنقاط الجديدة.</p>':''}
  <div style="margin-top:14px"><button class="btn pri" id="ssok">طبّق</button><button class="btn sec" data-close="1">إلغاء</button></div>`)}
async function applySset(){const prev=active(),s=clone(prev),f=fmtOf(s);if(!sset)return;
  if(f.count==='pts'&&sset.points!==s.points){s.points=sset.points;if(isT(s))s.roundLen=tRoundMin(s.points);Object.keys(drafts).forEach(k=>{if(!s.scores[k])delete drafts[k]});}
  if(f.count==='games')s.games=sset.games;
  const N=Math.max(ssetMin(s),sset.total),cur=s.schedule.length;
  if(s.fmt!=='mex'){
    if(N<cur){s.schedule=s.schedule.slice(0,N);Object.keys(drafts).forEach(k=>{if(+k.split('_')[0]>=N)delete drafts[k]})}
    else if(N>cur){if(s.mode==='fixed')s.schedule=s.schedule.concat(genFixed(s.teams,s.courts,N).slice(cur));
      else{const ids=isT(s)?s.players:act(s),rt=s.bal?ratings().r:null;s.schedule=s.schedule.concat(genSchedule(ids,s.courts,N-cur,isT(s)?300:null,Object.assign(schedHistory(s.schedule),rt?{rating:rt}:{})).rounds.map(r=>({m:r.m,rest:r.rest})))}}
    if(s.subs){Object.keys(s.subs).forEach(r=>{if(+r>=s.schedule.length)delete s.subs[r]});const lw=s.subs[cur-1];if(lw&&N>cur)for(let r=cur;r<N;r++)Object.keys(lw).forEach(id=>{if(lw[id].w){s.subs[r]=s.subs[r]||{};s.subs[r][id]=Object.assign({},lw[id])}})}
  }
  s.total=N;if(s.focus!=null&&s.focus>=s.schedule.length)s.focus=null;
  sset=null;closeSheet();undoSnap=clone(prev);await saveSession(s);toast('انحفظت الإعدادات',true)}

/* ---------- تفاعل الأزرار ---------- */
const OKI='<svg class="oki" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.6 4.5L19 7.5"/></svg>';
/* دوّار أثناء الإرسال، ثم صح أخضر */
function btnBusy(b,t){b.disabled=true;b.classList.add('busy');b.innerHTML=`<i class="spn"></i>${esc(t)}`}
function btnIdle(b,t){b.disabled=false;b.classList.remove('busy');b.textContent=t}
function btnDone(b,t){b.classList.remove('busy');b.classList.add('okd');b.innerHTML=OKI+esc(t)}
/* خانة الكود الغلط: تهتز وتحمر مع السبب، وترجع عادية أول ما يكتب */
function codeBad(i,t){if(!i)return;i.classList.remove('bad');void i.offsetWidth;i.classList.add('bad');i.setAttribute('aria-invalid','true');const e=$('#cerr');if(e)e.textContent=t;i.focus();i.select()}
document.addEventListener('input',e=>{const i=e.target;if(!i.classList.contains('bad'))return;i.classList.remove('bad');i.removeAttribute('aria-invalid');const x=$('#cerr');if(x)x.textContent=''});
/* «تم النسخ» على الزر نفسه، ثم يرجع لشكله */
function copied(b){const z=b.querySelector('.gr')||b;clearTimeout(b._ct);if(b._co==null)b._co=z.innerHTML;b.classList.add('cpd');z.innerHTML=OKI+'تم النسخ';
  b._ct=setTimeout(()=>{z.innerHTML=b._co;b._co=null;b.classList.remove('cpd')},1500)}
/* ضغطة مطولة لإلغاء البطولة: يمتلئ الزر، ورفع الإصبع قبل يكتمل يوقفها */
const HOLD_MS=1200;let HOLD=null,holdEat=0;
function holdEnd(done){const h=HOLD;if(!h)return;HOLD=null;clearTimeout(h.t);h.b.classList.remove('hold');h.b.textContent=h.o;
  if(done){holdEat=Infinity;cancelSession()}else if(pendingRender){pendingRender=false;render()}}
document.addEventListener('pointerdown',e=>{holdEat=0;const b=e.target.closest&&e.target.closest('#cancel[data-hold]');if(!b||HOLD||e.button||!e.isPrimary)return;
  clearTimeout(b._ht);const o=b.dataset.hold;HOLD={b,o,x:e.clientX,y:e.clientY,t:setTimeout(()=>holdEnd(b.isConnected),HOLD_MS)};b.dataset.sure='';b.classList.add('hold');b.textContent=doneCount(active())?'بتنمسح النتايج…':'استمر…'});
document.addEventListener('pointermove',e=>{if(!HOLD)return;const r=HOLD.b.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)holdEnd()});
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{holdEnd();if(holdEat===Infinity)holdEat=Date.now()+400}));
addEventListener('blur',()=>holdEnd());
document.addEventListener('contextmenu',e=>{if(HOLD||e.target.closest&&e.target.closest('#cancel[data-hold]'))e.preventDefault()});
/* رفع الإصبع بعد الإلغاء ما يضغط الزر اللي طلع مكانه */
addEventListener('click',e=>{if(e.isTrusted&&Date.now()<holdEat){holdEat=0;e.preventDefault();e.stopImmediatePropagation()}},true);
function holdHint(b){clearTimeout(b._ht);b.textContent='اضغط مطولاً للإلغاء';b._ht=setTimeout(()=>{if(b.isConnected&&!HOLD&&b.dataset.sure!=='1')b.textContent=b.dataset.hold},2500)}
async function cancelSession(){const s=active();if(!s)return;const T=isT(s);closeSheet();present=new Set(s.players);if(SY&&SY.sid===s.id)syStop();if(VW&&VW.sid===s.id){VW.gid=s.gid||'g1';vwSave()}undoSnap=clone(s);const fr=isTourG(grp())&&lastFr();await delSession(s.id);if(fr)switchGroup(fr);toast(T?'انلغت البطولة':'انلغت الجلسة',true);setTimeout(vwTick,600)}
/* تأكيد بضغطة ثانية، ويرجع الزر لحاله بعد 5 ثواني */
function askSure(b,t){const o=b.textContent;b.dataset.sure='1';b.textContent=t;setTimeout(()=>{if(b.isConnected&&b.dataset.sure==='1'){b.dataset.sure='';b.textContent=o}},5000)}
/* ---------- events ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='undo'){if(!undoSnap)return;const u=undoSnap;undoSnap=null;$('#toast').classList.remove('on','act');if(u.done===false&&tab!=='play')tab='play';if(u.gid&&u.gid!==gid&&groups.some(g=>g.id===u.gid))switchGroup(u.gid);else if(backTo){backTo=null;setLG(gid)}await saveSession(u);toast('تم التراجع');return}
  if(d.close){closeSheet();attSel=null;restSel=null;subSel=null;sset=null;if(fmtOpen){fmtOpen=false;fmtKeep();render()}return}
  if(b.id==='gsel'){groupSheet();return}
  if(d.gpick){closeSheet();if(backTo){backTo=null;setLG(gid)}if(d.gpick!==gid){switchGroup(d.gpick);window.scrollTo(0,0);toast('الجماعة: '+grp().name)}return}
  if(d.gren){const g=groups.find(x=>x.id===d.gren),row=b.closest('[data-grow]');row.innerHTML=`<form class="gr" data-grenf="${esc(g.id)}" style="display:flex;gap:8px"><input value="${esc(g.name)}" maxlength="24" style="flex:1;border:0;background:var(--fill);border-radius:8px;padding:0 10px;font-size:17px;min-height:36px"><button class="lnk">حفظ</button></form>${isTourG(g)?'':`<button class="lnk" data-gtour="${esc(g.id)}" style="flex-basis:100%;text-align:start">خلّها جماعة البطولة</button>`}`;row.style.flexWrap='wrap';row.querySelector('input').focus();return}
  if(d.gtour){groups.forEach(g=>{if(g.id===d.gtour)g.tour=1;else delete g.tour});await saveGroups();groupSheet();render();return}
  if(d.gdel){if((groups.find(x=>x.id===d.gdel)||{}).ptn){toast('ألغِ الشريك أول، من ⚙');return}const g=groups.find(x=>x.id===d.gdel),n=allSessions.filter(x=>(x.gid||'g1')===g.id).length;if(d.sure!=='1'){d.sure='1';b.textContent=n?`يحذف ${n} جلسات، تأكيد؟`:'تأكيد';return}
    const ids=allSessions.filter(x=>(x.gid||'g1')===g.id).map(x=>x.id);groups=groups.filter(x=>x.id!==g.id);allSessions=allSessions.filter(x=>!ids.includes(x.id));
    if(db){for(const id of ids)await db.doc('sessions/'+id).delete()}await saveGroups();if(gid===g.id){gid=null}applyGroup();present=new Set();groupSheet();render();return}
  if(d.hk){histF=d.hk;histMonth=null;render();return}
  if(d.ff){cfg.fmt=d.ff;cfg.rounds=null;fmtSheet();return}
  if(b.id==='balsw'){cfg.bal=!cfg.bal;fmtSheet();return}
  if(b.id==='subbtn'){subSel=null;subSheet();return}
  if(b.id==='sset'){sset=null;ssetSheet();return}
  if(d.ss){const x=+d.d;if(d.ss==='points')sset.points=Math.max(4,Math.min(40,sset.points+x));else if(d.ss==='games')sset.games=Math.max(2,Math.min(9,sset.games+x));else sset.total=Math.max(ssetMin(active()),Math.min(30,sset.total+x));ssetSheet();return}
  if(b.id==='ssok'){b.disabled=true;b.textContent='جاري التطبيق…';await new Promise(r=>setTimeout(r,30));await applySset();return}
  if(d.focus!=null){const s=clone(active()),ri=+d.focus;s.focus=ri;openR.delete(ri);await saveSession(s);window.scrollTo(0,0);toast(`الجولة ${ri+1} صارت الحالية`);return}
  if(d.gonext!=null){closeSheet();const el=$('#r'+d.gonext);el&&el.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(d.shf){shFmt=d.shf;shareSheet(shareSheet.s);return}
  if(b.id==='tcsv'||b.id==='tcopy'){const t=tourG();if(t)toGroup(t.id)}
  if(b.id==='tcsv'){exportTours();return}
  if(b.id==='tcopy'){const {L}=tourTable();copyAny(L.map(r=>r.join('\t')).join('\n'),'انسخ الجدول، الصقه في Excel',b);return}
  if(d.subp){subSel.id=d.subp;const sb=subOf(active(),subSel.ri,d.subp);subSel.w=!!(sb&&sb.w);subSel.name=sb?sb.n:'';subSheet();return}
  if(d.subw!=null){subSel.w=d.subw==='1';subSheet();return}
  if(d.subn){subSel.name=d.subn;subSheet();return}
  if(b.id==='subback'){subSel.id=null;subSheet();return}
  if(b.id==='subok'||b.id==='subrm'){const prev=active(),s=clone(prev),{ri,id}=subSel,nmv=(subSel.name||'').trim();if(b.id==='subok'&&!nmv)return;
    if(b.id==='subok'&&subSel.w&&preStart(prev)){const who=nm(prev,id);if(await swapPlayer(prev,id,nmv)){subSel=null;closeSheet();toast(`${nmv} دخل مكان ${who}`)}return}
    s.subs=s.subs||{};
    const old=subOf(s,ri,id),to=b.id==='subok'?(subSel.w?s.schedule.length:ri+1):(old&&old.w?s.schedule.length:ri+1);
    for(let r=ri;r<to;r++){s.subs[r]=s.subs[r]||{};if(b.id==='subok')s.subs[r][id]={n:nmv,w:subSel.w?1:0,h:subSel.w?0:1};else delete s.subs[r][id]}
    if(b.id==='subok'&&!subSel.w){for(let r=ri+1;r<s.schedule.length;r++){const x=subOf(s,r,id);if(x&&x.w)delete s.subs[r][id]}}
    const who=nm(s,id);subSel=null;closeSheet();undoSnap=clone(prev);await saveSession(s);toast(b.id==='subok'?`${nmv} بدل ${who}`:`رجع ${who}`,true);return}
  if(b.id==='pmsg'){pmSel=null;msgSheet();return}
  if(d.pm){pmSel=d.pm;msgSheet();return}
  if(b.id==='pmcopy'){const s=active()||sessions.find(isT);copyAny(pmText(s,pmSel),'انسخت رسالة '+nm(s,pmSel),b);return}
  if(b.id==='pmall'){const s=active()||sessions.find(isT);copyAny(pmIds(s).map(id=>pmText(s,id)).join('\n\n———\n\n'),'انسخت رسائل الكل',b);return}
  if(d.rst){restSel.has(d.rst)?restSel.delete(d.rst):restSel.add(d.rst);attSheet();return}
  if(d.t){if(backTo&&d.t==='play')switchGroup(backTo.id,true);if(d.t==='hist'&&navTab()==='hist')histOpen=null;if(photoPage(orgPage)||(tab===d.t&&d.t==='org')){orgPage=null;orgFrom=null}if(d.t==='ppl'){toGroup(pplHome().id);pplQ='';addOpen=false}tab=d.t;render();window.scrollTo(0,0);return}
  if(d.p){present.has(d.p)?present.delete(d.p):present.add(d.p);cfg.rounds=null;render();return}
  if(b.id==='selall'){present=present.size===roster.length?new Set():new Set(roster.map(p=>p.id));cfg.rounds=null;render();return}
  if(d.bk){cfg.booking=+d.bk;render();return}
  if(b.id==='fmtrow'){fmtSheet();return}
  if(d.fm){cfg.mode=d.fm;cfg.rounds=null;fmtSheet();return}
  if(d.fc){cfg.count=d.fc;fmtSheet();return}
  if(b.id==='tofour'){cfg.count='games';cfg.games=4;render();return}
  if(d.tb){const id=d.tb,i=tb.pairs.findIndex(t=>t.includes(id));if(i>=0){tb.pairs.splice(i,1);tb.pick=null}else if(!tb.pick)tb.pick=id;else if(tb.pick===id)tb.pick=null;else{tb.pairs.push([tb.pick,id]);tb.pick=null}teamSheet();return}
  if(b.id==='tbrand'){const ids=shuffle(roster.filter(p=>present.has(p.id)).map(p=>p.id));tb={pairs:[],pick:null};for(let i=0;i<ids.length;i+=2)tb.pairs.push([ids[i],ids[i+1]]);teamSheet();return}
  if(b.id==='tblast'){const t=lastTeams();if(t){tb={pairs:t,pick:null};teamSheet()}return}
  if(b.id==='tbgo'){closeSheet();await startSession(tb.pairs);return}
  if(d.setw!=null){setW=+d.setw;setSheet(d.k);return}
  if(d.setback){setW=null;setSheet(d.setback);return}
  if(d.setfree){setW=null;pickSheet(d.setfree,0);return}
  if(d.setsc){const [a,c]=d.setsc.split('-').map(Number);drafts[d.k]=setW===0?[a,c]:[c,a];setW=null;closeSheet();render();return}
  if(d.st){const x=+d.d;if(d.st==='courts'){cfg.courts=Math.max(1,cfg._c+x);cfg.rounds=null}else if(d.st==='points'){cfg.points=Math.max(4,Math.min(40,cfg.points+x));if(cfg.kind==='tour'){cfg.rounds=null;cfg.absent=null}}else if(d.st==='games')cfg.games=Math.max(2,Math.min(9,cfg.games+x));else if(d.st==='absent')cfg.absent=Math.max(0,Math.min(cfg.points,cfg._ab+x));else cfg.rounds=Math.max(1,Math.min(30,cfg._R+x));if(fmtOpen)fmtSheet();else render();return}
  if(b.id==='fit'){let R=cfg._R;if(cfg.count==='pts')while(cfg.points>8&&estMin(cfg,R)>cfg.booking)cfg.points-=4;while(R>1&&estMin(cfg,R)>cfg.booking)R--;cfg.rounds=R;render();return}
  if(b.id==='addtile'){addOpen=true;render();const i=$('#newn2');i&&i.focus();return}
  if(b.id==='go'){if(cfg.mode==='fixed'&&cfg.kind!=='tour'){tb={pairs:[],pick:null};teamSheet();return}btnBusy(b,'جاري التجهيز…');await new Promise(r=>setTimeout(r,90)); // وقت كافي تبدأ الكورة تنط قبل حساب الجدول
    await startSession(null);return}
  if(d.pick){if(fmtOf(active()).count==='set'){setW=null;setSheet(d.pick)}else pickSheet(d.pick,+d.i);return}
  if(d.num!=null){const s=active();const k=d.k,i=+d.i,v=+d.num,cur=drafts[k]||(s.scores[k]?s.scores[k].slice():[null,null]);
    const f=fmtOf(s);cur[i]=v;if(f.count==='pts'){if(v<=s.points)cur[1-i]=s.points-v}else if(f.count==='games'){if(v<f.games)cur[1-i]=f.games;else if(cur[1-i]===f.games)cur[1-i]=null}
    drafts[k]=cur;closeSheet();if(f.count==='set'&&cur[1-i]==null){pickSheet(k,1-i);return}render();return}
  if(d.tog!=null){const r=+d.tog;openR.has(r)?openR.delete(r):openR.add(r);render();return}
  if(d.save!=null){const s=active();if(isT(s)&&roundDone(s,+d.save)&&d.sure!=='1'){d.sure='1';b.textContent='النتيجة محفوظة، اضغط مرة ثانية لتأكيد التعديل';return}await saveRound(+d.save);return}
  if(b.id==='tgo'){if(GUEST)return;wakeSnd();const s=clone(active()),now=Date.now(),c=s.clk;
    if(!c){s.clk={a:now,p:0,z:0};if(!s.startedAt)s.startedAt=now}else if(c.z){c.p=(c.p||0)+now-c.z;c.z=0}else c.z=now;
    await saveSession(s);return}
  if(b.id==='editp'){attSel=null;restSel=null;attSheet();return}
  if(d.att){attSel.has(d.att)?attSel.delete(d.att):attSel.add(d.att);attSheet();return}
  if(b.id==='attok'){await applyAttendance();return}
  if(b.id==='share'){const s=active()||sessions[0];s&&shareSheet(s);return}
  if(d.sharei){const s=sessions.find(x=>x.id===d.sharei);s&&shareSheet(s);return}
  if(b.id==='shimg'||b.id==='shsave'){const f=shareSheet.file;if(f)(b.id==='shsave'?saveBlob:shareBlob)(f,f.name);return}
  if(b.id==='shtxt'){copyText(shareSheet.s,b);return}
  if(d.prof){if(tab==='hist'&&!(histOpen&&histOpen!=='stats')){const g=histOpen?tourG():groups.find(x=>x.id===histF);if(g)toGroup(g.id)}profile(d.prof);return}
  if(d.dec||d.undec){const s0=allSessions.find(x=>x.id===d.sid);if(!s0)return;const s=clone(s0),t=openTie(s);if(d.undec){if(s.decs)delete s.decs[d.undec];delete s.dec}else if(t&&tieLeft(t).includes(d.dec))decAdd(s,t,d.dec);else return;undoSnap=s0;await saveSession(s);if(d.dec)toast(`${nm(s,d.dec)} ${tiePl(t)}`,true);return}
  if(b.id==='finish'||b.id==='finish2'||b.id==='finish3'||d.decf){const last=b.id==='finish3'||d.decf;closeSheet();const s=active();if(!s)return;if(!last&&doneCount(s)<total(s)&&d.sure!=='1'){askSure(b,'باقي جولات، متأكد؟');return}
    let t=openTie(s);if(d.decf){if(!t||!tieLeft(t).includes(d.decf))return;const q=clone(s);decAdd(q,t,d.decf);t=openTie(q);if(t){await saveSession(q);tieSheet(q,t);return}s.decs=q.decs;delete s.dec}
    else if(t&&!last){tieSheet(s,t);return}
    const c=clone(s);c.done=true;c.finishedAt=Date.now();if(isT(c)&&grp().reg&&grp().reg.list.length){c.reg=grp().reg.list.map(x=>Object.assign({},x));grp().reg={list:[]};await saveGroups()}delete c.clk;present=new Set();undoSnap=clone(s);const fr=isTourG(grp())&&lastFr();tab='hist';histOpen=c.id;orgPage=null;await saveSession(c);if(fr){backTo={id:fr};setLG(fr)}window.scrollTo(0,0);toast(isT(c)?'انتهت البطولة':'انتهت الجلسة',true);return}
  if(b.id==='cancel'){if(d.hold&&e.detail){holdHint(b);return}if(d.sure!=='1'){askSure(b,doneCount(active())?'بتنمسح النتايج، متأكد؟':'متأكد؟');return}cancelSession();return}
  if(d.del){if(d.sure!=='1'){d.sure='1';b.textContent='تأكيد الحذف';return}if($('#sheet [data-pf]'))closeSheet();roster=roster.filter(p=>p.id!==d.del);present.delete(d.del);const R=grp().reg;if(R&&!PARTNER)R.list=R.list.filter(z=>z.id!==d.del);await saveRoster();return}
  if(d.ren){const p=roster.find(x=>x.id===d.ren),row=b.closest('[data-row]');row.innerHTML=`<form class="gr" data-renf="${esc(p.id)}" style="display:flex;gap:8px"><input value="${esc(p.name)}" maxlength="30" style="flex:1;border:0;background:var(--fill);border-radius:8px;padding:0 10px;font-size:17px;min-height:36px"><button class="lnk">حفظ</button></form>`;row.querySelector('input').focus();return}
  if(d.hopen){const x=allSessions.find(z=>z.id===d.hopen);if(x)toGroup(x.gid||'g1');histOpen=d.hopen;render();window.scrollTo(0,0);return}
  if(d.hback){histOpen=null;render();return}
  if(d.month){histMonth=d.month;render();return}
  if(d.rm){if(d.sure!=='1'){d.sure='1';b.textContent='اضغط مرة ثانية لحذف الجلسة نهائياً';return}histOpen=null;await delSession(d.rm);return}
  if(b.id==='backup'){backup();return}
  if(b.id==='askai')askAI(b);
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target;
  if(f.id==='gaddf'||f.id==='gfirst'){const v=f.querySelector('input').value.trim();if(!v)return;if(groups.some(g=>g.name===v)){toast('الاسم موجود');return}pinTour();const g={id:'g'+uid(),name:v,roster:[]};groups.push(g);await saveGroups();closeSheet();switchGroup(g.id);tab='play';render();toast('انضافت جماعة '+v);return}
  if(f.dataset.grenf){const v=f.querySelector('input').value.trim(),g=groups.find(x=>x.id===f.dataset.grenf);f.querySelector('input').blur();if(v&&g){pinTour();g.name=v;await saveGroups()}groupSheet();render();return}
  if(f.id==='attaddf'){const inp=f.querySelector('input'),v=inp.value.trim();inp.blur();if(!v)return;let p=roster.find(x=>x.name===v);if(!p){p={id:'p'+uid(),name:v};roster.push(p);await saveRoster()}attSel.add(p.id);attSheet();return}
  if(f.id==='subf'){const v=f.querySelector('input').value.trim();f.querySelector('input').blur();if(v){subSel.name=v;subSheet()}return}
  if(f.id==='addf'||f.id==='addf2'){const inp=f.querySelector('input'),v=inp.value.trim();addOpen=false;inp.blur();pendingRender=false;
    if(!v||roster.some(p=>p.name===v)){inp.value='';render();return}
    const p={id:'p'+uid(),name:v};roster.push(p);if(f.id==='addf2')present.add(p.id);await saveRoster();if(f.id==='addf'){toast('انضاف '+v)}return}
  if(f.dataset.renf){const v=f.querySelector('input').value.trim(),p=roster.find(x=>x.id===f.dataset.renf);f.querySelector('input').blur();pendingRender=false;if(v&&p){p.name=v;await saveRoster()}else render()}
});
document.addEventListener('input',e=>{const t=e.target,id=t.id;if(id==='tname')cfg.tname=t.value;
  else if(id==='subname'&&subSel){subSel.name=t.value.trim();const ok=$('#subok');if(ok){ok.disabled=!subSel.name;ok.textContent=subSel.name?'ثبّت البديل':'اختر البديل أولاً'}document.querySelectorAll('[data-subn]').forEach(x=>x.setAttribute('aria-pressed','false'))}});
document.addEventListener('change',async e=>{if(e.target.id!=='restore')return;const f=e.target.files[0];if(!f)return;
  f.text().then(t=>{const d=JSON.parse(t);if(d.app!=='padel-social'||!(Array.isArray(d.roster)||Array.isArray(d.groups)))throw 0;const m=migrate(d);if(ptG())ptKeep(m.groups,m.sessions);groups=m.groups;allSessions=m.sessions;gid=null;applyGroup();present=new Set();drafts={};lsSave();toast('تم استرجاع النسخة');render()}).catch(()=>toast('الملف مو نسخة احتياطية صحيحة'))});
function backup(){const blob=new Blob([JSON.stringify({app:'padel-social',v:3,saved:Date.now(),groups,sessions:allSessions})],{type:'application/json'});
  const d=new Date(),name=`padel-backup-${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}.json`,file=new File([blob],name,{type:'application/json'});
  const done=()=>{try{localStorage.setItem(LB,String(Date.now()))}catch(e){}render()};
  if(navigator.canShare&&navigator.canShare({files:[file]})&&/iP(hone|ad|od)/.test(navigator.userAgent)){navigator.share({files:[file]}).then(done).catch(()=>{});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);done();toast('انحفظت النسخة')}
async function askAI(b){
  const s=active()||sessions[0];if(!s||!sample)return;const box=$('#ai');box.hidden=false;b.disabled=true;box.textContent='…';
  const {arr}=standings(s);
  const data={format:s.fmt==='mex'?'mexicano':'americano',players:act(s).length,courts:s.courts,format:fmtLabel(s),booking_min:s.booking,rounds_total:total(s),rounds_done:doneCount(s),minutes_elapsed:s.startedAt?Math.round((Date.now()-s.startedAt)/60000):null,
    standings:arr.map(o=>({name:nm(s,o.id),pts:o.pts,matches:o.mp,w:o.w,d:o.d,l:o.l,diff:o.diff})),
    results:s.schedule.flatMap((r,ri)=>r.m.map((m,mi)=>{const sc=s.scores[ri+'_'+mi];return sc?{round:ri+1,team1:m[0].map(id=>nm(s,id)),team2:m[1].map(id=>nm(s,id)),score:sc}:null}).filter(Boolean))};
  const prompt=`أنت مساعد لمجموعة أصدقاء يلعبون بادل سوشل (عدد نقاط ثابت لكل مباراة، وكل لاعب ياخذ نقاط فريقه). بيانات الجلسة JSON:\n${JSON.stringify(data)}\n\nاكتب بالعربي وبلهجة سعودية خفيفة 3 إلى 5 اقتراحات قصيرة وعملية، كل اقتراح في سطر يبدأ بـ "- ". غطِّ: هل الوقت يكفي وكيف يعدلون النقاط، من الأقوى والأضعف حسب الأرقام (بدون مبالغة إذا البيانات قليلة)، واقتراح لتوازن الفرق في الجلسة القادمة. لا تخترع أرقام. بدون مقدمة أو خاتمة.`;
  try{await sample(prompt,{onText:({text})=>{box.textContent=text},cache:false})}
  catch(err){box.textContent=err&&err.code==='rate_limited'?'وصلت الحد، جرّب بعد شوي.':'ما قدرت أجيب التحليل الحين.'}
  b.disabled=false;
}

/* no zoom */
['gesturestart','gesturechange'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
document.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});

/* large title → compact bar */
new IntersectionObserver(([en])=>$('#bar').classList.toggle('on',!en.isIntersecting),{rootMargin:'-40px 0px 0px 0px'}).observe($('#ttl'));


/* ---------- ربط جوالين (المنظّم + مساعد) عبر Firestore REST ---------- */
const FB_PID='nuqta-padel';
function SYB(){let o='';try{o=localStorage.getItem('padel-fb-base')||''}catch(e){}return o||(FB_PID&&!FB_PID.startsWith('__')?`https://firestore.googleapis.com/v1/projects/${FB_PID}/databases/(default)/documents/t/`:'')}
let SY=null;if(!GUEST){try{SY=JSON.parse(localStorage.getItem('padel-sync')||'null')}catch(e){}}
const sySave=()=>{try{if(JOIN)localStorage.setItem('padel-join',JSON.stringify(JOIN));else if(!GUEST){if(SY)localStorage.setItem('padel-sync',JSON.stringify(SY));else localStorage.removeItem('padel-sync')}}catch(e){}};
const syNet={ok:null,at:0,busy:false,miss:false};let syBuilt={},syLast='';
const fk=k=>'k'+k,kf=f=>f.slice(1);
const nv=v=>v?JSON.stringify([v[0]==null||v[0]===''?null:+v[0],v[1]==null||v[1]===''?null:+v[1]]):'';
const msig=(s,k)=>{const [ri,mi]=k.split('_').map(Number),r=s.schedule[ri];return r&&r.m[mi]?JSON.stringify(r.m[mi]):''};
const fsStr=v=>({stringValue:String(v)}),fsMap=o=>({mapValue:{fields:Object.fromEntries(Object.entries(o).map(([k,v])=>[k,fsStr(v)]))}});
const same=(a,b)=>JSON.stringify(Object.entries(a).map(([k,v])=>[k,String(v)]).sort())===JSON.stringify(Object.entries(b).map(([k,v])=>[k,String(v)]).sort());
function fsDecode(doc){const f=(doc&&doc.fields)||{},str=x=>x&&x.stringValue!=null?x.stringValue:'',map=x=>{const o={},ff=(x&&x.mapValue&&x.mapValue.fields)||{};Object.keys(ff).forEach(k=>o[k]=str(ff[k]));return o};return{s:str(f.s),h:map(f.h),a:map(f.a),g:map(f.g)}}
/* أي شي يجي من النت ينظف قبل يدخل التطبيق: النصوص بدون رموز HTML، والنتايج أرقام صحيحة بس */
const clean=x=>typeof x==='string'?x.replace(/[<>"`]/g,''):Array.isArray(x)?x.map(clean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).map(([k,v])=>[clean(k),clean(v)])):x;
const scOK=a=>{if(!Array.isArray(a)||a.length!==2)return null;const o=a.map(n=>n==null||n===''?null:Number.isInteger(+n)&&+n>=0&&+n<1000?+n:NaN);return o.some(Number.isNaN)?null:o};
const kOK=k=>/^\d{1,3}_\d{1,2}$/.test(k);
function cleanS(raw){const s=clean(raw);['points','total','courts','booked','games','created','startedAt','booking','roundLen'].forEach(k=>{if(s[k]!=null)s[k]=Number.isFinite(+s[k])?+s[k]:0});
  s.scores=Object.fromEntries(Object.entries(s.scores||{}).map(([k,v])=>[k,scOK(v)]).filter(([k,v])=>kOK(k)&&v));if(s._in&&!/^\d{6}$/.test(s._in))delete s._in;return s}
async function fsGet(code){const r=await fetch(SYB()+code,{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error('get '+r.status);return fsDecode(await r.json())}
async function fsPatch(code,fields,paths){const q=paths.map(x=>'updateMask.fieldPaths='+encodeURIComponent(x)).join('&');const r=await fetch(SYB()+code+'?'+q,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});if(!r.ok)throw new Error('patch '+r.status)}
const syLink=k=>location.origin+location.pathname+'?'+k+'='+(VIEWC||(JOIN&&JOIN.code)||(SY&&SY.code));
function pubS(s){const o=ptStrip(clone(s));delete o.reg;delete o.money;const n=Object.assign({},o.names||{});[...new Set([...(o.players||[]),...(o.active||[])])].forEach(id=>{if(!n[id])n[id]=nm(s,id)});o.names=n;const g=groups.find(x=>x.id===(s.gid||'g1'))||grp();o._g=g?g.name:'';try{const b=(g&&g.brand)||{},P=PP||(PP=ppLoad());o._b=b.name||ident().name;o._h=b.handle!=null?b.handle:P.handle;o._l=b.tag!=null?b.tag:P.tag}catch(_){}
  if(s.done&&isT(s)){o._tc={};s.players.forEach(id=>o._tc[id]=allSessions.filter(x=>x.done&&isT(x)&&(x.gid||'g1')===(s.gid||'g1')&&x.created<=s.created&&x.players.includes(id)).length)}return JSON.stringify(o)}
async function hostTick(){
  const s0=allSessions.find(x=>x.id===SY.sid);if(!s0){SY=null;sySave();return}
  const doc=(await fsGet(SY.code))||{s:'',h:{},a:{},g:{}};
  let saveS=null,dirty=false;const drafts=drOf(s0);
  Object.entries(doc.g).forEach(([f,raw])=>{let e;try{e=JSON.parse(raw)}catch(_){return}const k=kf(f);if(!e||!kOK(k)||!Number.isFinite(e.t)||!(e.v=scOK(e.v))||!(e.t>(SY.seen[k]||0)))return;SY.seen[k]=e.t;SY.ack[k]=e.t;
    const s=saveS||s0;if(s.done||e.m!==msig(s,k))return;
    const cur=drafts[k]||s.scores[k],curN=nv(cur),newN=nv(e.v),ad=SY.adopted[k]||'';
    if(cur&&curN!==newN&&curN+'|'+e.m!==ad)return;            // قيمة المنظّم نفسه: جواله يغلب
    SY.adopted[k]=newN+'|'+e.m;if(curN===newN)return;dirty=true;
    if(s.scores[k]&&e.v[0]!=null&&e.v[1]!=null){saveS=saveS||clone(s0);saveS.scores[k]=e.v.map(Number);delete drafts[k]}else drafts[k]=e.v.slice()});
  if(saveS)await saveSession(saveS);else if(dirty)safeRender();
  const s=allSessions.find(x=>x.id===SY.sid)||s0,S=pubS(s),H={},A={};
  Object.keys(drafts).forEach(k=>{const m=msig(s,k);if(!s.scores[k]&&m&&drafts[k])H[fk(k)]=JSON.stringify({v:drafts[k],m})});
  Object.keys(SY.ack).forEach(k=>A[fk(k)]=SY.ack[k]);
  const fields={},paths=[];if(S!==doc.s){fields.s=fsStr(S);paths.push('s')}if(!same(H,doc.h)){fields.h=fsMap(H);paths.push('h')}if(!same(A,doc.a)){fields.a=fsMap(A);paths.push('a')}
  if(paths.length)await fsPatch(SY.code,fields,paths);
  sySave();if(s.done){SY=null;sySave()}
}
function syDetect(){const s=active();if(!JOIN||!s)return;Object.keys(drafts).forEach(k=>{const n=nv(drafts[k]);if(n!==(syBuilt[k]||'')){JOIN.pend[k]={v:drafts[k].slice(),t:Date.now(),m:msig(s,k)};syBuilt[k]=n}});sySave()}
async function guestTick(){
  const code=VIEWC||JOIN.code;
  if(JOIN){syDetect();const L=Object.entries(JOIN.pend).filter(([k,e])=>!e.sent);
    if(L.length){const fl={};L.forEach(([k,e])=>fl[fk(k)]=fsStr(JSON.stringify({v:e.v,t:e.t,m:e.m})));await fsPatch(code,{g:{mapValue:{fields:fl}}},L.map(([k])=>'g.'+fk(k)));L.forEach(([k,e])=>e.sent=1);sySave()}}
  let doc;if(VIEWC){const r=await fetch(VWB()+code,{cache:'no-store'});if(r.status===404)doc=null;else if(!r.ok)throw new Error('get '+r.status);else{const j=await r.json(),f=(j&&j.fields)||{},sv=k=>f[k]&&f[k].stringValue||'';let D={};try{D=JSON.parse(sv('d')||'{}')}catch(_){}
    doc={s:sv('s'),a:{},g:{},h:Object.fromEntries(Object.entries(D).map(([k,v])=>[fk(k),JSON.stringify({v,m:''})]))}}}else doc=await fsGet(code);
  if(!doc||!doc.s){syNet.miss=true;if(!groups.length)safeRender();return}
  syNet.miss=false;const s=cleanS(JSON.parse(doc.s));
  if(VIEWC){syNet.gone=!!s.gone;if(s.gone){if(syLast!==doc.s){syLast=doc.s;groups=[];allSessions=[];drafts={};applyGroup();lsSave();safeRender()}return}}
  if(JOIN){syDetect();Object.keys(JOIN.pend).forEach(k=>{const a=+(doc.a[fk(k)]||0);if(JOIN.pend[k].sent&&a>=JOIN.pend[k].t)delete JOIN.pend[k]});sySave()}
  const D={};Object.entries(doc.h).forEach(([f,raw])=>{try{const e=JSON.parse(raw),k=kf(f),v=scOK(e.v);if(v&&kOK(k)&&!s.scores[k]&&(VIEWC||e.m===msig(s,k)))D[k]=v}catch(_){}});
  if(JOIN)Object.entries(JOIN.pend).forEach(([k,e])=>{if(e.m===msig(s,k))D[k]=e.v});
  const sig=doc.s+JSON.stringify(D);if(sig===syLast)return;syLast=sig;
  const g={id:s.gid||'gj',name:s._g||'البطولة',brand:s._b?{name:s._b,handle:s._h,tag:s._l}:undefined,roster:Object.entries(s.names||{}).map(([id,name])=>({id,name}))};
  groups=[g];allSessions=[s];gid=g.id;applyGroup();lsSave();
  drafts=D;syBuilt={};Object.keys(D).forEach(k=>syBuilt[k]=nv(D[k]));safeRender();
}
async function syTick(){if(syNet.busy||!SYB()||!(GUEST||SY))return;syNet.busy=true;const was=syNet.ok;
  try{await (GUEST?guestTick():hostTick());syNet.ok=true;syNet.at=Date.now()}catch(e){syNet.ok=false}
  syNet.busy=false;if(was!==syNet.ok||(JOIN&&tab==='play'))syPaint()}
function syPaint(){const el=$('#sybar');if(el)el.outerHTML=syBar();const b=$('#sybtn.syon');if(b)b.classList.toggle('syoff',syNet.ok===false)}
function syBar(){if(!GUEST&&!(SY&&active()&&SY.sid===active().id))return '';
  const n=JOIN?Object.keys(JOIN.pend).length:0,off=syNet.ok===false;
  const t=syNet.miss?'الكود ما له بطولة شغّالة. تأكد منه.':off?(JOIN&&n?`ما فيه نت. ${n} نتيجة محفوظة عندك وبتنرسل لما يرجع.`:'ما فيه نت. التطبيق شغّال وبيتحدّث لما يرجع.'):syNet.ok==null?'جاري الربط…':JOIN?(n?'يرسل…':'مربوط · نتايجك توصل للمنظّم'):VIEWC?'عرض مباشر · يتحدث تلقائياً':'مربوط · كود '+SY.code;
  return `<div class="grp" id="sybar"><div class="rw"><span class="gr sm"><i class="sydot ${off||syNet.miss?'off':syNet.ok?'on':''}"></i>${esc(t)}</span>${GUEST?`<button class="lnk sm" id="syexit">خروج</button>`:`<button class="lnk sm" id="sybtn">التفاصيل</button>`}</div></div>`}
function syGuestWait(){return syBar()+`<p class="mute${syNet.miss||syNet.gone?'':' ldc'}" style="margin:20px 4px">${syNet.miss?'':syNet.gone?'المنظّم يجهّز جدول جديد. خلّ الصفحة مفتوحة وبيطلع لك هنا.':LDB+'جاري جلب البطولة…'}</p>`}
function sySheet(){const s=active();if(!s)return;const on=SY&&SY.sid===s.id;
  if(!on){openSheet(`<h4>ربط جوال ثاني</h4><p>يطلع لك كود ورابط. اللي معك (مثل أحمد) يفتح الرابط من جواله ويسجّل نتايج ملعبه، وتوصلك هنا تلقائياً. لو سجّلتوا نفس المباراة بنتيجتين مختلفة، نتيجتك أنت هي اللي تمشي. حفظ الجولة يبقى من جوالك.</p><p class="sm mute">ما ينرفع إلا الأسماء والنتايج. الجوالات والفلوس تبقى عندك.</p><div class="ract"><button class="btn pri" id="systart">ابدأ الربط</button><button class="btn sec" data-close="1">إغلاق</button></div>`);return}
  openSheet(`<h4>مربوط</h4><p>الكود</p><div class="sycode">${SY.code}</div><p class="sm mute">${syNet.ok===false?'ما فيه نت الحين. التطبيق شغّال عادي.':syNet.ok?'متصل':'جاري الاتصال…'}</p><div class="grp">
  <button class="rw orow" id="sywa"><span class="gr">أرسل رابط التسجيل بالواتساب<div class="sm">لأحمد أو اللي يساعدك</div></span><span class="chev">‹</span></button>
  <button class="rw orow" id="sycopy" data-k="join"><span class="gr">نسخ رابط التسجيل</span><span class="chev">‹</span></button></div>
  <button class="btn dng" id="systop" style="margin-top:14px">إيقاف الربط</button><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
/* ---------- رابط العرض للاعبين: كود مستقل، قراءة فقط ----------
   المنظّم يكتب v/{code}. كل كتابة لازم تحمل x = السر الحالي، والقاعدة تتأكد إن sha256(x) = h المخزّن،
   وتحط h جديد لسر جديد. فاللي يقرا المستند يشوف سر قديم ما عاد يفتح شي. */
const VIEW_HOME='https://nuqtapadel.github.io/';
const VWB=()=>SYB()?SYB().replace(/t\/$/,'v/'):'';
let VW=null;if(!GUEST&&!DEMO){try{VW=JSON.parse(localStorage.getItem('padel-view-host')||'null')}catch(e){}}
const vwSave=()=>{try{if(VW)localStorage.setItem('padel-view-host',JSON.stringify(VW));else localStorage.removeItem('padel-view-host')}catch(e){}};
const vwNet={ok:null,busy:false};
const rnd=n=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')};
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()}
const vwLink=c=>VIEW_HOME+'?w='+c;
function vwPub(s){if(!s)return '{"gone":1}\u0001{}';const D={},drafts=drOf(s);if(!s.done)Object.keys(drafts).forEach(k=>{if(!s.scores[k]&&drafts[k])D[k]=drafts[k]});return pubS(s).slice(0,-1)+(VW&&VW.ic?`,"_in":"${VW.ic}","_rj":${JSON.stringify(VW.rj||{})}`:'')+'}\u0001'+JSON.stringify(D)}
async function vwWrite(s,first){const [S,D]=vwPub(s).split('\u0001'),nx=rnd(16),f={s:fsStr(S),d:fsStr(D),t:fsStr(Date.now()),h:fsStr(await sha(nx))},paths=['s','d','t','h'];
  if(!first){f.x=fsStr(VW.cur);paths.push('x')}
  VW.pend=nx;vwSave();
  const q=paths.map(x=>'updateMask.fieldPaths='+x).join('&')+(first?'&currentDocument.exists=false':'');
  const r=await fetch(VWB()+VW.code+'?'+q,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:f})});
  if(r.ok){VW.cur=nx;VW.pend=null;VW.last=vwPub(s);vwSave();return true}
  if(first&&(r.status===409||r.status===403||r.status===400)){VW.code=String(Math.floor(1e5+Math.random()*9e5));vwSave();return false}
  if(r.status===403&&VW.pend&&VW.prev!==VW.pend){VW.prev=VW.pend;VW.cur=VW.pend;VW.pend=null;vwSave()} // الكتابة السابقة وصلت بس الرد ضاع
  throw new Error('view '+r.status)}
async function vwTick(){if(!VW||vwNet.busy||!VWB())return;let s=allSessions.find(x=>x.id===VW.sid);
  // انلغت البطولة: الرابط يبقى، اللاعبين يشوفون «يتجهز جدول جديد»، وأول جدول جديد في نفس الجماعة ياخذ الرابط
  if(s){if(!VW.gid){VW.gid=s.gid||'g1';vwSave()}}
  else{if(!VW.gid||!VW.made){VW=null;vwSave();return}s=openS().find(x=>(x.gid||'g1')===VW.gid)||null;if(s){VW.sid=s.id;vwSave()}}
  if(VW.made&&vwPub(s)===VW.last)return; // يبقى مربوط بعد الإنهاء: «تراجع» وتعديل النتيجة يوصلون للاعبين
  vwNet.busy=true;try{if(!VW.made){if(await vwWrite(s,true)){VW.made=1;vwSave()}}else await vwWrite(s,false);vwNet.ok=true}catch(e){vwNet.ok=false}vwNet.busy=false}
/* ---------- نتايج يرسلها اللاعبين من «أنا» ----------
   صندوق مستقل t/{كود} (نفس قواعد الربط)، كوده ينرسل مع رابط العرض في _in. كل فريق له خانة k{جولة}_{مباراة}_{فريق}.
   اللي فيه مجرد اقتراح: ما يدخل النتايج إلا إذا المنظّم ضغط «اعتمد»، ونتيجة المنظّم أو أحمد دايم تغلب. */
let INB={},inBusy=false;
const inOK=s=>s&&fmtOf(s).count==='pts';
function inRead(s,g){const o={};Object.entries(g).forEach(([f,raw])=>{const x=/^k(\d+)_(\d+)_([01])$/.exec(f);if(!x)return;let e;try{e=JSON.parse(raw)}catch(_){return}
    const v=e&&e.v;if(!Array.isArray(v)||v.length!==2||!v.every(n=>Number.isInteger(n)&&n>=0)||v[0]+v[1]!==s.points||e.s!==s.id||e.m!==msig(s,x[1]+'_'+x[2])||!Number.isFinite(e.t)||(VW.hd||{})[f]===e.t)return;o[f]={v,t:e.t}});return o}
async function inTick(){if(!VW||!VW.made||inBusy||!SYB()||document.visibilityState!=='visible')return;const s=allSessions.find(x=>x.id===VW.sid);if(!inOK(s)||s.done)return;inBusy=true;
  try{if(!VW.ic){const c=String(Math.floor(1e5+Math.random()*9e5)),q=await fetch(SYB()+c+'?updateMask.fieldPaths=s&currentDocument.exists=false',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{s:fsStr('')}})});if(q.ok&&VW){VW.ic=c;vwSave()}}
    else{const doc=await fsGet(VW.ic),N=doc&&VW?inRead(s,doc.g):{};if(JSON.stringify(N)!==JSON.stringify(INB)){const nw=Object.keys(N).some(f=>!INB[f]||INB[f].t!==N[f].t);INB=N;safeRender();if(nw&&tab!=='play')toast('وصلت نتيجة من لاعب، تلقاها في «اللعب»')}}}catch(e){}
  inBusy=false}
const inTxt=(s,ri,m,v)=>{const w=v[0]>v[1]?0:1,T=t=>esc(t.map(id=>pn(s,ri,id)).join(' و'));return v[0]===v[1]?`تعادل <bdi>${v[0]}–${v[1]}</bdi>`:`فوز ${T(m[w])} <bdi>${v[w]}–${v[1-w]}</bdi>`};
function inStrip(s,ri,mi){if(GUEST||!VW||VW.sid!==s.id)return '';const k=ri+'_'+mi,c=drafts[k]||s.scores[k];if(c&&c[0]!=null&&c[1]!=null)return '';
  const m=s.schedule[ri].m[mi],L=[0,1].map(t=>['k'+k+'_'+t,INB['k'+k+'_'+t],t]).filter(x=>x[1]);if(!L.length)return '';
  const row=(f,who,v)=>`<div class="insub"><span><i>${who}</i><b>${inTxt(s,ri,m,v)}</b></span><button class="ok" data-inok="${f}">اعتمد</button><button data-inno="${f}">رفض</button></div>`;
  if(L.length===2&&L[0][1].v[0]===L[1][1].v[0])return row(L[0][0],'وصلت نفس النتيجة باسم الفريقين. تأكد منهم قبل ما تعتمد',L[0][1].v);
  return (L.length===2?'<p class="indif">وصلت نتيجتين مختلفة باسم الفريقين، اعتمد الصحيحة</p>':'')+L.map(([f,e,t])=>row(f,'باسم فريق '+esc(m[t].map(id=>pn(s,ri,id)).join(' و')),e.v)).join('')}
if(!GUEST){setInterval(inTick,4000);document.addEventListener('click',e=>{const b=e.target.closest('[data-inok],[data-inno]');if(!b||!VW)return;const s=active(),f=b.dataset.inok||b.dataset.inno,x=INB[f];if(!s||!x||VW.sid!==s.id)return;
  const k=f.slice(1,-2),o=f.slice(0,-1)+(1-f.slice(-1)),y=INB[o],ok=!!b.dataset.inok,hd=VW.hd=VW.hd||{},rj=VW.rj=VW.rj||{};
  const both=ok||(y&&y.v[0]===x.v[0]);hd[f]=x.t;if(!ok)rj[f]=x.t;if(y&&both){hd[o]=y.t;if(!ok)rj[o]=y.t;delete INB[o]}delete INB[f];if(ok)drafts[k]=x.v.slice();vwSave();render();toast(ok?'انحطت النتيجة':'انرفضت النتيجة')})}
function vwSheet(){const s=active();if(!s)return;vwTick();const on=VW&&VW.sid===s.id,T=isT(s);
  if(!on){openSheet(`<h4>رابط العرض للاعبين</h4><p>رابط يفتحه أي أحد من جواله أو على تابلت: يختار اسمه ويشوف ملعبه ومبارياته ومركزه، ومعها كل الجولات والترتيب. يتحدث تلقائياً.</p><p class="sm mute">يقدر يرسل نتيجة مباراته، وما تنحسب إلا إذا اعتمدتها أنت. وما يوصله إلا الأسماء والنتايج لهذي ${T?'البطولة':'الجلسة'} بس: لا جوالات، ولا تسجيل ودفع، ولا السجل.</p><div class="ract"><button class="btn pri" id="vwstart">أنشئ الرابط</button><button class="btn sec" data-close="1">إغلاق</button></div>`);return}
  const L=vwLink(VW.code);
  openSheet(`<h4>رابط العرض للاعبين</h4><div class="sycode" dir="ltr" style="font-size:17px;letter-spacing:0">${esc(L.replace('https://',''))}</div><p class="sm mute">${vwNet.ok===false?'ما فيه نت الحين، بيتحدث لما يرجع.':VW.made?'شغّال · يتحدث تلقائياً':'جاري التجهيز…'}</p><div class="grp">
  <button class="rw orow" id="vwshare"><span class="gr">أرسله للقروب<div class="sm">واتساب أو أي تطبيق</div></span><span class="chev">‹</span></button>
  <button class="rw orow" id="vwcopy"><span class="gr">نسخ الرابط</span><span class="chev">‹</span></button></div>
  <button class="btn dng" id="vwstop" style="margin-top:14px">إيقاف الرابط</button><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
/* ---------- «أنا»: صفحة اللاعب في رابط العرض (قراءة فقط) ----------
   الاسم المختار ينحفظ في جوال اللاعب بس: {c: كود الرابط، id، n} أو بديل {c، n} أو {watch}. */
const LME='padel-me';
let ME=null,meCard={};if(VIEWC){try{ME=JSON.parse(localStorage.getItem(LME)||'null')}catch(e){}if(!ME||!ME.watch)tab='me'}
const meSet=v=>{ME=v;try{if(v)localStorage.setItem(LME,JSON.stringify(v));else localStorage.removeItem(LME)}catch(e){}};
const mePlayers=s=>[...new Set([...(s.players||[]),...act(s)])];
function meSubs(s){const own=new Set(mePlayers(s).map(id=>nm(s,id))),o=new Set();Object.values(s.subs||{}).forEach(r=>Object.values(r||{}).forEach(x=>{if(x&&x.n&&!own.has(x.n))o.add(x.n)}));return [...o]}
/* رابط ثاني (بطولة جديدة): نعرف اللاعب لو رقمه واسمه نفسهم، وإلا يختار من جديد */
function meNow(s){if(!ME||ME.watch)return null;
  if(ME.id)return mePlayers(s).includes(ME.id)&&(ME.c===VIEWC||nm(s,ME.id)===ME.n)?{id:ME.id,n:nm(s,ME.id)}:null;
  return ME.c===VIEWC&&ME.n&&meSubs(s).includes(ME.n)?{id:null,n:ME.n}:null}
/* وش وضع اللاعب في الجولة: يلعب (بنفسه أو بديل لغيره)، راحة، بديله يلعب، أو مو فيها */
function meRound(s,ri,me){const r=s.schedule[ri];let own=null,asSub=null,by=null,got=null;
  r.m.forEach((m,mi)=>m.forEach((t,ti)=>t.forEach(id=>{const sb=subOf(s,ri,id),x={ri,mi,ti,slot:id};if(id===me.id){if(sb){by=sb;const c=s.scores[ri+'_'+mi];if(c)got=subGot(sb,c[ti])}else own=x}else if(sb&&sb.n===me.n)asSub=Object.assign(x,{sub:true})})));
  const x=own||asSub;if(x){const m=r.m[x.mi],k=ri+'_'+x.mi,sv=s.scores[k],sc=sv||drafts[k],ok=sc&&[0,1].every(i=>sc[i]!=null&&sc[i]!=='');
    return Object.assign(x,{k:'play',mate:m[x.ti].filter(id=>id!==x.slot).map(id=>pn(s,ri,id)),opp:m[1-x.ti].map(id=>pn(s,ri,id)),sc:ok?[+sc[x.ti],+sc[1-x.ti]]:null,saved:!!sv})}
  return by?{k:'subbed',ri,by,got}:{k:me.id&&r.rest.includes(me.id)?'rest':'none',ri}}
const cntW=(n,[a,b,c,d])=>n===1?a:n===2?b:n>=3&&n<=10?n+' '+c:n+' '+d;
const W_PT=['نقطة','نقطتين','نقاط','نقطة'],W_GM=['شوط','شوطين','أشواط','شوط'],W_WIN=['فوز واحد','فوزين','مرات فوز','فوز'],W_RD=['جولة وحدة','جولتين','جولات','جولة'],W_MT=['مباراة وحدة','مباراتين','مباريات','مباراة'];
const meVs=x=>`${x.mate.length?'مع '+esc(x.mate.join(' و'))+' ':''}ضد ${esc(x.opp.join(' و'))}`;
const meAt=x=>`الجولة ${x.ri+1} · ملعب&nbsp;${x.mi+1}`;
const meRes=sc=>sc[0]>sc[1]?['فوز','w']:sc[0]<sc[1]?['خسارة','l']:['تعادل','d'];
const meGame=s=>isT(s)?'البطولة':'الجلسة';
/* إرسال نتيجة مباراتي للمنظّم */
const LMS='padel-me-sent';let MS={};if(VIEWC)try{MS=JSON.parse(localStorage.getItem(LMS)||'{}');if(MS.c!==VIEWC)MS={c:VIEWC}}catch(e){MS={c:VIEWC}}
const msF=x=>`k${x.ri}_${x.mi}_${x.ti}`;
const msGet=(s,x)=>{const e=MS[msF(x)];return e&&e.s===s.id&&e.m===msig(s,x.ri+'_'+x.mi)?e:null};
function meSend(s,x){if(!s._in||!inOK(s))return '';const e=msGet(s,x),no=e&&(s._rj||{})[msF(x)]===e.t;
  return `<div class="mesnd">${e?`<p>${no?`المنظّم ما اعتمد <bdi>${e.v[x.ti]}–${e.v[1-x.ti]}</bdi>، تأكد منها وأرسلها مرة ثانية`:`أرسلت <bdi>${e.v[x.ti]}–${e.v[1-x.ti]}</bdi>، ننتظر المنظّم يعتمدها`}</p>`:''}<button class="btn" data-msopen="${x.ri}">${e?no?'أرسل النتيجة من جديد':'عدّل النتيجة':'خلصتوا؟ أرسل النتيجة'}</button></div>`}
function msSheet(s,x,v){const us=x.mate.length?'أنت و'+esc(x.mate.join(' و')):'أنت',op=esc(x.opp.join(' و'));
  if(v==null)openSheet(`<h4>نتيجة مباراتك</h4><p>كم نقطة جبتوا ${us}؟ نقاط الخصم تتعبى تلقائياً.</p><div class="nums">${Array.from({length:s.points+1},(_,n)=>`<button data-msv="${n}" data-r="${x.ri}">${n}</button>`).join('')}</div>`);
  else openSheet(`<h4>تأكد من النتيجة</h4><div class="grp" style="margin-top:12px"><div class="rw"><span class="gr">${us}</span><b class="big">${v}</b></div><div class="rw"><span class="gr">${op}</span><b class="big">${s.points-v}</b></div></div><p class="sm mute" style="margin-top:10px">توصل للمنظّم، وتنحسب بعد ما يعتمدها.</p><div class="ract"><button class="btn pri" id="mssend" data-v="${v}" data-r="${x.ri}">أرسل</button><button class="btn sec" data-msopen="${x.ri}">تغيير</button></div>`)}
if(VIEWC)document.addEventListener('click',async e=>{const b=e.target.closest('[data-msopen],[data-msv],#mssend');if(!b)return;const s=active(),me=s&&meNow(s);if(!me)return;const d=b.dataset,x=meRound(s,+(d.msopen||d.r),me);
  if(x.k!=='play'||x.sc){closeSheet();toast('النتيجة مسجلة عند المنظّم');return}
  if(d.msopen!=null){msSheet(s,x);return}if(d.msv!=null){msSheet(s,x,+d.msv);return}
  const u=+d.v,v=x.ti?[s.points-u,u]:[u,s.points-u],E={v,t:Date.now(),m:msig(s,x.ri+'_'+x.mi),s:s.id},f=msF(x);btnBusy(b,'يرسل…');
  try{await fsPatch(s._in,{g:{mapValue:{fields:{[f]:fsStr(JSON.stringify(E))}}}},['g.'+f]);MS[f]=E;try{localStorage.setItem(LMS,JSON.stringify(MS))}catch(_){}render();const on=()=>b.isConnected&&$('#sheetbg').classList.contains('on');if(!on()){toast('وصلت للمنظّم');return}btnDone(b,'وصلت للمنظّم');setTimeout(()=>{if(on())closeSheet()},1000)}
  catch(_){btnIdle(b,'أرسل');toast('ما انرسلت، تأكد من النت وجرّب مرة ثانية')}});
function meHero(s,me,X,ord){const R=total(s),open=s.schedule.length<R,card=(k,b,foot,act)=>`<div class="mecd"><div class="mek">${k}</div>${b}${act||''}${foot?`<div class="mef">${foot}</div>`:''}</div>`,H=t=>`<div class="meh">${t}</div>`;
  if(!ord.length)return card(`خلصت الجولات`,H('ننتظر المنظّم ينهي '+meGame(s)),me.id?'بعدها تطلع بطاقتك هنا.':'');
  const x=X[ord[0]],nx=ord.slice(1).map(i=>X[i]).find(y=>y.k==='play');
  const after=nx?`بعدها: ${meAt(nx)}<br>${meVs(nx)}`:open?'مباراتك الجاية تتحدد حسب الترتيب بعد ما تخلص هذي الجولة.':'';
  const back=nx?`ترجع في الجولة ${nx.ri+1}، ملعب ${nx.mi+1}<br>${meVs(nx)}`:open?after:'خلصت مبارياتك.';
  const kick=`الجولة ${x.ri+1} من ${R}`;
  if(x.k==='play'&&!x.sc)return card(kick+(x.sub?` · بديل ${esc(nm(s,x.slot))}`:''),`<div class="mect"><span>ملعب</span><b>${x.mi+1}</b></div><div class="mel"><span>معك</span><b>${esc(x.mate.join(' و'))}</b></div><div class="mel"><span>ضد</span><b>${esc(x.opp.join(' و'))}</b></div>`,after||'هذي آخر مباراة لك.',meSend(s,x));
  if(x.k==='play')return card(kick,H(`خلصت مباراتك <bdi>${x.sc[0]}–${x.sc[1]}</bdi>`),after||'خلصت مبارياتك.');
  if(x.k==='rest')return card(kick,H('ترتاح هالجولة'),back);
  if(x.k==='subbed')return card(kick,H(x.by.w?`${esc(x.by.n)} يكمّل مكانك`:`بديلك ${esc(x.by.n)} يلعب هالجولة`),nx||(open&&!x.by.w)?back:'');
  return card(kick,H('ما عندك مباراة هالجولة'),nx?back:'')}
function meRank(s,me){if(!me.id)return '';const {arr,eq,ties}=rankFor(s),L=arr.filter(o=>o.mp),i=L.findIndex(o=>o.team?o.team.includes(me.id):o.id===me.id),o=L[i];
  const head=`<div class="sh"><span>${s.done?'مركزي النهائي':'مركزي'}</span></div>`;
  if(!o)return s.done?'':head+'<div class="grp"><div class="pend">يطلع بعد ما تنحفظ أول مباراة لك.</div></div>';
  if(o.out)return head+'<div class="grp"><div class="pend">انسحبت من البطولة، ونتايج بديلك ما تنحسب لك.</div></div>';
  const pts=fmtOf(s).count==='pts',V=x=>x.team?x.w:eq?x.pts:x.avg,gap=(a,b)=>{const d=V(a)-V(b);return o.team&&!eq?'':o.team?(d>0?cntW(d,W_WIN):0):eq?(d>0?cntW(d,pts?W_PT:W_GM):0):(d>=.05?d.toFixed(1)+' بالمعدل':0)};
  let t='';const up=L[i-1],dn=L[i+1];
  if(up){const g=gap(up,o),n=esc(ename(s,up));t=g===''?`قدامك ${n}`:g?`بينك وبين ${n} اللي فوقك: <b>${g}</b>`:`متعادل مع ${n} اللي فوقك`}
  else if(dn&&!dn.out){const g=gap(o,dn),n=esc(ename(s,dn));t=g===''?`وراك ${n}`:g?`متقدم على ${n} بـ <b>${g}</b>`:(ties||[]).some(z=>z.ids.includes(o.id)&&z.ids.includes(dn.id))?ties[0].picks.length?`متعادل مع ${n}، وأنت الأول بالنقطة الحاسمة`:`متعادل مع ${n} في كل شي`:`متعادل مع ${n}، وأنت فوق بفارق كسر التعادل`}
  return head+`<div class="stats"><div class="stat"><b>${i+1}</b><span>من ${L.length}</span></div><div class="stat"><b>${o.team||eq?o.pts:o.avg.toFixed(1)}</b><span>${o.team||eq?(pts?'النقاط':'الأشواط'):'معدلك'}</span></div><div class="stat"><b>${o.w}</b><span>فوز من ${o.mp}</span></div></div>${t?`<div class="grp megap"><div class="rw"><span class="gr">${t}</span></div></div>`:''}`}
function meSched(s,me,X){const L=X.filter(x=>me.id||x.k==='play'),left=total(s)-s.schedule.length,cur=curRound(s);
  const row=x=>{const now=!s.done&&x.ri===cur;
    if(x.k!=='play')return `<div class="rw"><span class="rk">${x.ri+1}</span><span class="gr mute">${x.k==='rest'?'راحة':x.k==='subbed'?(roundDone(s,x.ri)?'لعب':'يلعب')+' بدالك '+esc(x.by.n)+(x.got!=null?' · لك '+cntW(x.got,W_PT):''):roundDone(s,x.ri)?'ما لعبت فيها':'مو فيها'}</span>${now?'<span class="tag menow">الحين</span>':''}</div>`;
    const rs=x.sc&&meRes(x.sc);
    return `<div class="rw"><span class="rk">${x.ri+1}</span><span class="gr">${x.mate.length?`<b>مع ${esc(x.mate.join(' و'))}</b>`:''}<div class="sm">ضد ${esc(x.opp.join(' و'))} · ملعب&nbsp;${x.mi+1}${x.sub?' · بديل '+esc(nm(s,x.slot)):''}</div></span>${rs?`<span class="mers ${rs[1]}"><b>${x.sc[0]}–${x.sc[1]}</b><i>${x.saved?rs[0]:'مبدئية'}</i></span>`:now?'<span class="tag menow">الحين</span>':''}</div>`};
  return `<div class="sh"><span>جدولي</span></div><div class="grp">${L.map(row).join('')}${left>0&&!s.done?`<div class="rw"><span class="gr mute">باقي ${cntW(left,W_RD)}، تتركب حسب الترتيب أول بأول.</span></div>`:''}</div>${me.id?'':'<p class="foot">أنت بديل، ونقاطك ما تدخل في ترتيب باسمك.</p>'}`}
function rMe(){const v=$('#v-me'),s=active()||sessions[0];if(!s){v.innerHTML=syGuestWait();return}
  const me=meNow(s);
  if(!me){const sb=meSubs(s),chip=(a,n)=>`<button class="chip" ${a}>${esc(n)}</button>`;
    v.innerHTML=`${syBar()}<div class="mepk"><h2>اختر اسمك</h2><p>يطلع لك ملعبك ومبارياتك ومركزك، وجوالك يتذكرك.</p></div><div class="chips ngrid mech">${mePlayers(s).map(id=>chip(`data-me="${esc(id)}"`,nm(s,id))).join('')}</div>
    ${sb.length?`<div class="sh"><span>البدلاء</span></div><div class="chips ngrid mech">${sb.map(n=>chip(`data-mesub="${esc(n)}"`,n)).join('')}</div>`:''}
    <div style="margin-top:18px"><button class="btn sec" id="mewatch">بس أتفرج</button></div>`;return}
  const X=s.schedule.map((r,i)=>meRound(s,i,me)),n=s.schedule.length,c=curRound(s),ord=c<0?[]:Array.from({length:n},(_,k)=>(c+k)%n).filter(i=>!roundDone(s,i));
  const ob=me.id&&rankFor(s).arr.find(o=>o.team?o.team.includes(me.id):o.id===me.id),hasCard=s.done&&ob&&ob.mp&&!ob.out;
  const who=`<div class="mewho"><b>${esc(me.n)}</b><button class="lnk" id="mechg">تغيير الاسم</button></div>`;
  const cardH=hasCard?`<div class="sh"><span>بطاقتي</span></div><div class="ppv">${LDB}<img class="shimg" id="mecard" alt="بطاقة ${esc(me.n)}"></div><div style="margin-top:12px"><button class="btn pri" id="meshare">شارك بطاقتك في ستوريك</button><button class="btn sec" id="mesave">حفظ الصورة</button>${saveHint()}<button class="btn sec" id="melog">سجل مبارياتك صورة</button></div>`:'';
  v.innerHTML=who+(s.done?`<div class="mecd"><div class="mek">${esc(sName(s))}</div><div class="meh">خلصت ${meGame(s)}، شكراً على مشاركتك</div></div>`:syBar()+meHero(s,me,X,ord))+meRank(s,me)+cardH+meSched(s,me,X);
  if(hasCard)meDraw(s,me)}
/* البطاقة تنرسم مرة وحدة لكل نتيجة، والرسم الجاي للصفحة ياخذها جاهزة */
async function meDraw(s,me){const key=JSON.stringify([s.id,me.id,me.n,s.scores,s.subs,s.dec,s.decs,s.name,s._b,s._h,s._l,s._tc]);
  if(meCard.key!==key){if(meCard.url)URL.revokeObjectURL(meCard.url);const c=meCard={key};
    try{c.blob=await drawPost('card','story',{s,pid:me.id,chart:x=>{c.ch=x}});if(c.blob)c.url=URL.createObjectURL(c.blob)}catch(e){console.error(e)}
    if(meCard!==c){if(c.url)URL.revokeObjectURL(c.url);return}}
  const im=$('#mecard');if(im&&meCard.url){const l=im.parentNode.querySelector('.ldb');if(l)l.remove();im.src=meCard.url;if(window.MOTION)MOTION.chart(im,meCard.ch,meCard.key)}}
if(VIEWC)document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=active()||sessions[0];
  if(d.me&&s)meSet({c:VIEWC,id:d.me,n:nm(s,d.me)});else if(d.mesub)meSet({c:VIEWC,n:d.mesub});
  else if(b.id==='mewatch'){meSet({watch:1});tab='play'}else if(b.id==='mechg')meSet(null);
  else if(b.id==='melog'){const me=s&&meNow(s);if(me&&me.id)imgSheet('سجل مبارياتك',()=>drawPost('plog','story',{s,pid:me.id}),'nuqta-matches.png');return}
  else if(b.id==='meshare'||b.id==='mesave'){if(meCard.blob)(b.id==='mesave'?saveBlob:shareBlob)(meCard.blob,'nuqta-card.png');else toast('البطاقة تتجهز، جرّب بعد ثانية');return}else return;
  render();window.scrollTo(0,0)});
function syStart(){const s=active();if(!s)return;const c=String(Math.floor(1e5+Math.random()*9e5));SY={code:c,sid:s.id,seen:{},adopted:{},ack:{}};sySave();syNet.ok=null;sySheet();render();syTick()}
function syStop(){SY=null;sySave()}
function syLeave(){try{localStorage.removeItem('padel-join');localStorage.removeItem('padel-join-v1')}catch(e){}location.href=location.pathname}
/* الكود له بطولة؟ بدون نت أو نت ضعيف ما نحكم عليه، ويكمل الانضمام وينتظر النت مثل قبل */
async function codeLive(c){const a=new AbortController(),t=setTimeout(()=>a.abort(),6000);try{const r=await fetch(SYB()+c,{cache:'no-store',signal:a.signal});if(r.status===404)return false;if(!r.ok)return true;const d=await r.json();return !!(d.fields&&d.fields.s)}catch(e){return true}finally{clearTimeout(t)}}
function joinSheet(){openSheet(`<h4>الانضمام بكود</h4><p>اكتب الكود اللي يطلع عند المنظّم (6 أرقام).</p><input id="sycode" inputmode="numeric" maxlength="6" placeholder="000000" class="codein" aria-describedby="cerr"><p class="cerr" id="cerr" role="alert"></p><div class="ract"><button class="btn pri" id="syjoin">انضم</button><button class="btn sec" data-close="1">إغلاق</button></div><button class="lnk" id="ptjoinq" style="display:block;margin:12px auto 0;min-height:44px">معي كود شريك</button>`);setTimeout(()=>{const i=$('#sycode');i&&i.focus()},80)}
/* توفير القراءات: صفحة اللاعب ما تسأل السيرفر وهي مخفية، وبعد نهاية البطولة تسأل كل دقيقة. أول ما ترجع للصفحة تتحدث فورًا.
   اللي يسجّل نتايج (JOIN) وعنده نتيجة ما انرسلت يكمل يحاول حتى وهي مخفية */
const syIdle=()=>GUEST&&(document.visibilityState!=='visible'?!(JOIN&&Object.values(JOIN.pend||{}).some(e=>!e.sent)):!!(VIEWC&&syNet.ok&&allSessions[0]&&allSessions[0].done&&Date.now()-syNet.at<6e4));
setInterval(()=>{if(!syIdle())syTick()},VIEWC?8000:3000);if(!GUEST){setInterval(vwTick,4000);document.addEventListener('click',()=>setTimeout(vwTick,600))}if(!VIEWC)document.addEventListener('click',()=>setTimeout(syTick,350));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syTick()});addEventListener('online',syTick);


/* ---------- مزامنة كل البيانات بين أجهزة المنظّم (مفتاح خاص + كود ربط) ---------- */
const FSR=()=>SYB().replace(/t\/$/,'');
let AC=null;if(!GUEST&&!DEMO&&!PARTNER){try{AC=JSON.parse(localStorage.getItem('padel-acct')||'null')}catch(e){}}
const acSave=()=>{try{if(AC)localStorage.setItem('padel-acct',JSON.stringify(AC));else localStorage.removeItem('padel-acct')}catch(e){}};
const acNet={ok:null,at:0,busy:false,again:false};let acT=null;
function acSoon(){if(!AC)return;clearTimeout(acT);acT=setTimeout(acTick,1200)}
const hsh=s=>{let x=2166136261;for(let i=0;i<s.length;i++){x^=s.charCodeAt(i);x=Math.imul(x,16777619)}return (x>>>0).toString(36)+'.'+s.length};
const bq=id=>'`'+String(id).replace(/[`\\]/g,c=>'\\'+c)+'`';
function acLocal(){const o={};groups.forEach(g=>o['g:'+g.id]=JSON.stringify(g));allSessions.forEach(s=>o['s:'+s.id]=JSON.stringify(s));let pp=null;try{pp=localStorage.getItem(LPP)}catch(e){}if(pp)o.pp=pp;return o}
function acScan(){const L=acLocal(),now=Date.now();
  Object.entries(L).forEach(([id,j])=>{const x=hsh(j);if(AC.hash[id]!==x){AC.hash[id]=x;AC.dirty[id]=now}});
  Object.keys(AC.hash).forEach(id=>{if(!(id in L)&&AC.hash[id]!=='-'){AC.hash[id]='-';AC.dirty[id]=now}});return L}
async function acGet(path){const r=await fetch(FSR()+path,{cache:'no-store'});if(r.status===404)return null;if(!r.ok)throw new Error('get '+r.status);return r.json()}
async function acPatch(path,fields,paths){const q=paths.map(x=>'updateMask.fieldPaths='+encodeURIComponent(x)).join('&');const r=await fetch(FSR()+path+'?'+q,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});if(!r.ok)throw new Error('patch '+r.status)}
const fv=x=>x&&x.stringValue!=null?x.stringValue:'',fm=x=>(x&&x.mapValue&&x.mapValue.fields)||{};
async function acTick(){if(!AC||!SYB())return;if(acNet.busy){acNet.again=true;return}acNet.busy=true;let ch=false;
  try{
    const K=AC.k,L=acScan();
    if(AC.pair){if(AC.pair.e<Date.now()){if(await pairBlank(AC.pair.c))AC.pair=null}else{const pd=await acGet('p/'+AC.pair.c).catch(()=>1);if(pd!==1&&!fv(((pd||{}).fields||{}).k)){AC.pair=null;toast('انربط جهاز جديد ✓');if($('#sheet .sycode'))acSheet()}}}
    const doc=await acGet('a/'+K),f=(doc&&doc.fields)||{},R={};
    let mv=false;try{mv=!!JSON.parse(fv(f.pp)||'{}').moved}catch(_){}
    if(mv){AC=null;acSave();acNet.busy=acNet.again=false;const o=$('#acoff');if(o&&$('#sheetbg').classList.contains('on'))closeSheet();toast('تغيّر مفتاح المزامنة. اربط هذا الجهاز من جديد');return}
    const ORD={};Object.entries(fm(f.g)).forEach(([id,v])=>{try{R['g:'+id]=JSON.parse(fv(v));ORD[id]=R['g:'+id].o}catch(_){}});
    Object.entries(fm(f.ix)).forEach(([id,v])=>{const t=+fv(v);R['s:'+id]={t:Math.abs(t),del:t<0}});
    if(f.pp)try{R.pp=JSON.parse(fv(f.pp))}catch(_){}
    for(const [id,r] of Object.entries(R)){if(!(r.t>(AC.known[id]||0)))continue;if(AC.dirty[id]&&AC.dirty[id]>r.t)continue;
      let j=null;
      if(r.del||r.d==='-'){j=null}
      else if(id.startsWith('s:')){const sd=await acGet('a/'+K+'/s/'+encodeURIComponent(id.slice(2)));j=sd?fv((sd.fields||{}).d):null;if(!j)continue}
      else j=r.d;
      const x=id.slice(2);
      if(id.startsWith('g:')){const i=groups.findIndex(g=>g.id===x);if(j==null){if(i>=0)groups.splice(i,1)}else{const g=JSON.parse(j);if(i>=0)groups[i]=g;else groups.push(g)}}
      else if(id.startsWith('s:')){const i=allSessions.findIndex(s=>s.id===x);if(j==null){if(i>=0)allSessions.splice(i,1)}else{const s=JSON.parse(j);if(i>=0)allSessions[i]=s;else allSessions.unshift(s)}}
      else if(id==='pp'){try{if(j==null)localStorage.removeItem(LPP);else localStorage.setItem(LPP,j)}catch(e){}PP=null}
      AC.known[id]=r.t;AC.hash[id]=j==null?'-':hsh(j);delete AC.dirty[id];ch=true}
    if(ch){acNet.gen=(acNet.gen||0)+1;groups.sort((a,b)=>(ORD[a.id]??1e9)-(ORD[b.id]??1e9));allSessions.sort((a,b)=>(b.created||0)-(a.created||0));try{localStorage.setItem(LS,JSON.stringify({v:3,groups,sessions:allSessions}))}catch(e){}applyGroup()}
    const D=Object.entries(AC.dirty);
    if(D.length){const L2=acLocal(),fields={g:{mapValue:{fields:{}}},ix:{mapValue:{fields:{}}}},paths=[];
      for(const [id,t] of D){const x=id.slice(2),j=L2[id];
        if(id.startsWith('s:')){if(j)await acPatch('a/'+K+'/s/'+encodeURIComponent(x),{d:fsStr(j),t:fsStr(t)},['d','t']);fields.ix.mapValue.fields[x]=fsStr(j?t:-t);paths.push('ix.'+bq(x))}
        else if(id.startsWith('g:')){fields.g.mapValue.fields[x]=fsStr(JSON.stringify({t,d:j||'-',o:groups.findIndex(g=>g.id===x)}));paths.push('g.'+bq(x))}
        else if(id==='pp'){fields.pp=fsStr(JSON.stringify({t,d:j||'-'}));paths.push('pp')}}
      await acPatch('a/'+K,fields,paths);
      D.forEach(([id,t])=>{AC.known[id]=Math.max(AC.known[id]||0,t);if(AC.dirty[id]===t)delete AC.dirty[id]})}
    if(AC.old)await acWipe();
    acNet.ok=true;acNet.at=Date.now()}catch(e){acNet.ok=false}
  acSave();acNet.busy=false;if(ch)safeRender();if(acNet.again){acNet.again=false;acSoon()}}
const acKey=()=>{const a=new Uint8Array(24),c='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';crypto.getRandomValues(a);return [...a].map(x=>c[x%c.length]).join('')};
function acTime(t){if(!t)return '';const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')}
function acSheet(){if(!SYB())return;
  if(!AC){openSheet(`<h4>ربط أجهزتي</h4><p>خلّ الجوال والتابلت والماك يشوفون نفس البيانات: اللاعبين، الجماعات، التسجيل، الإعدادات، والجلسات. أي تعديل في جهاز يوصل للباقي خلال ثواني.</p><p class="sm mute">البيانات (ومعها أرقام الجوالات) تنحفظ في حسابك على Firebase بمفتاح سري ما يعرفه إلا أجهزتك. التطبيق يبقى يشتغل بدون نت.</p><div class="grp">
    <button class="rw orow" id="acnew"><span class="gr">هذا الجهاز الأساسي<div class="sm">ارفع بياناته وابدأ الربط من هنا (الجوال)</div></span><span class="chev">‹</span></button>
    <button class="rw orow" id="acjoinq"><span class="gr">عندي كود ربط<div class="sm">لجهاز ثاني (تابلت أو ماك): ياخذ البيانات من الأساسي</div></span><span class="chev">‹</span></button></div>
    <div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`);return}
  const n=Object.keys(AC.dirty).length,st=acNet.ok===false?'ما فيه نت الحين، التعديلات محفوظة وبتنرفع لما يرجع':acNet.ok?`متزامن · آخر مرة ${acTime(acNet.at)}`:'جاري المزامنة…';
  openSheet(`<h4>ربط أجهزتي</h4><p><i class="sydot ${acNet.ok===false?'off':acNet.ok?'on':''}"></i>${esc(st)}${n&&acNet.ok!==false?` · ${n} تعديل ينتظر`:''}</p>
  ${AC.pair&&AC.pair.sec&&AC.pair.e>Date.now()?`<p>اكتب هذا الكود في الجهاز الثاني (⚙ ← ربط أجهزتي ← عندي كود ربط). صالح 10 دقايق.</p><div class="sycode" id="acshown" style="font-size:26px;letter-spacing:1px">${pairFmt(AC.pair.c+AC.pair.sec)}</div><button class="btn sec" id="accopy" style="margin:8px 0 12px">نسخ الكود</button>`:''}
  <div class="grp"><button class="rw orow" id="acpair"><span class="gr">ربط جهاز ثاني<div class="sm">يطلع لك كود تلصقه أو تكتبه في التابلت أو الماك</div></span><span class="chev">‹</span></button>
  <button class="rw orow" id="acnow"><span class="gr">زامن الحين</span><span class="chev">‹</span></button></div>
  <p class="sm mute" style="margin-top:14px">ضاع جهاز أو بعته؟ غيّر المفتاح: توقف المزامنة في كل الأجهزة الثانية وتربطها من جديد. اللي محفوظ في الجهاز الضايع نفسه ما ينمسح.</p><button class="btn sec" id="acrot">غيّر المفتاح</button><button class="btn dng" id="acoff" style="margin-top:10px">فك الربط عن هذا الجهاز</button><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
/* كود الربط = 6 أرقام (مكان المستند) + 8 خانات ما تنرفع أبدًا، وبها يتشفر المفتاح. فاللي يخمّن الأرقام يلقى نص مشفر */
const PAIR_AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',pairFmt=c=>c.slice(0,6)+'-'+c.slice(6,10)+'-'+c.slice(10);
const b64=u=>btoa(String.fromCharCode(...u)),ub64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function pairKey(sec,salt){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(sec),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:300000},m,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function pairSeal(k,sec){const h=crypto.getRandomValues(new Uint8Array(28)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv:h.slice(16)},await pairKey(sec,h.slice(0,16)),new TextEncoder().encode(k));return 'v2.'+b64(h)+'.'+b64(new Uint8Array(ct))}
async function pairOpen(t,sec){const [v,h0,c0]=String(t).split('.');if(v!=='v2')throw new Error('old');const h=ub64(h0);return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:h.slice(16)},await pairKey(sec,h.slice(0,16)),ub64(c0)))}
/* الكود المنتهي أو المستبدل ينمسح من السيرفر، لأن الوقت المكتوب فيه ما يمنع اللي عنده الكود. لو ما انمسح (نت) يبقى محفوظ هنا وينعاد */
const pairBlank=c=>acPatch('p/'+c,{},['k','e']).then(()=>true,()=>false);
async function acPair(){if(AC.pair&&!await pairBlank(AC.pair.c)){toast('ما فيه نت، جرّب بعدين');return}const r=crypto.getRandomValues(new Uint32Array(9)),c=String(1e5+r[0]%9e5),sec=[...r.slice(1)].map(x=>PAIR_AB[x%32]).join(''),e=Date.now()+6e5;try{await acPatch('p/'+c,{k:fsStr(await pairSeal(AC.k,sec)),e:fsStr(e)},['k','e']);AC.pair={c,sec,e};acSave();acSheet()}catch(_){toast('ما فيه نت، جرّب بعدين')}}
function acJoinSheet(){openSheet(`<h4>عندي كود ربط</h4><p>من الجهاز الأساسي: ⚙ ← ربط أجهزتي ← ربط جهاز ثاني، واكتب الكود هنا.</p><p class="sm mute">بيانات هذا الجهاز الحالية بتتبدل ببيانات الأساسي (وتنحفظ منها نسخة هنا احتياط).</p><input id="accode" autocapitalize="characters" autocomplete="off" autocorrect="off" spellcheck="false" dir="ltr" maxlength="24" placeholder="000000-XXXX-XXXX" class="codein" style="font-size:20px;letter-spacing:1px" aria-describedby="cerr"><p class="cerr" id="cerr" role="alert"></p><div class="ract"><button class="btn pri" id="acjoin">اربط</button><button class="btn sec" data-close="1">إغلاق</button></div>`);setTimeout(()=>{const i=$('#accode');i&&i.focus()},80)}
async function acJoin(){const full=($('#accode').value||'').replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).toUpperCase().replace(/[^A-Z0-9]/g,''),c=full.slice(0,6);if(!/^\d{6}[A-Z0-9]{8}$/.test(full)){codeBad($('#accode'),'الكود 14 خانة: 6 أرقام وبعدها 8 حروف وأرقام');return}
  let d=null;try{d=await acGet('p/'+c)}catch(_){toast('ما فيه نت');return}const f=(d&&d.fields)||{},e=+fv(f.e);let k='';if(fv(f.k)&&e>=Date.now())try{k=await pairOpen(fv(f.k),full.slice(6))}catch(_){}
  if(/^P[A-Za-z0-9]{24}$/.test(k)){ptJoin(k.slice(1),c);return}
  if(PARTNER||GUEST||!/^[A-Za-z0-9]{24}$/.test(k)){codeBad($('#accode'),'الكود غلط أو انتهى، اطلب كود جديد');return}
  try{localStorage.setItem('padel-prelink',localStorage.getItem(LS)||'');localStorage.setItem('padel-prelink-pp',localStorage.getItem(LPP)||'');localStorage.removeItem(LPP)}catch(_){}
  acPatch('p/'+c,{},['k','e']).catch(()=>{});
  groups=[];allSessions=[];PP=null;AC={k,known:{},hash:{},dirty:{}};
  try{localStorage.setItem(LS,JSON.stringify({v:3,groups,sessions:allSessions}))}catch(_){}acSave();applyGroup();closeSheet();render();toast('انربط، جاري جلب البيانات…');await acTick();acSheet()}
/* تغيير المفتاح: ينرفع كل شي بمفتاح جديد أول، وبعدها بس ينمسح القديم وتنحط فيه علامة توقف أي جهاز عليه. لو انقطع النت يكمل المسح لاحقًا */
async function acWipe(){const o=AC.old;if(!o.ids){const d=await acGet('a/'+o.k);o.ids=Object.keys(fm(((d||{}).fields||{}).ix));acSave()}
  const e={mapValue:{fields:{}}};await acPatch('a/'+o.k,{g:e,ix:e,pp:fsStr(JSON.stringify({t:Date.now(),d:'-',moved:1}))},['g','ix','pp']);
  while(o.ids.length){await acPatch('a/'+o.k+'/s/'+encodeURIComponent(o.ids[0]),{d:fsStr(''),t:fsStr(Date.now())},['d','t']);o.ids.shift();acSave()}
  delete AC.old}
async function acRotate(){while(acNet.busy)await new Promise(r=>setTimeout(r,150));if(!AC)return false;
  if(AC.old||Object.keys(AC.dirty).length||!acNet.ok){await acTick();if(!AC||AC.old||acNet.ok!==true)return false}
  if(AC.pair){await acPatch('p/'+AC.pair.c,{},['k','e']).catch(()=>{})}
  const was=AC;AC={k:acKey(),known:{},hash:{},dirty:{}};await acTick();
  if(acNet.ok!==true){AC=was;acSave();return false}
  AC.old={k:was.k};acSave();await acTick();return true}
function acNew(){AC={k:acKey(),known:{},hash:{},dirty:{}};acSave();acTick().then(()=>acSheet());acSheet()}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='acnew'){acNew();return}if(b.id==='acjoinq'){acJoinSheet();return}if(b.id==='acjoin'){acJoin();return}
  if(b.id==='acpair'){acPair();return}if(b.id==='accopy'){if(AC&&AC.pair)copyAny(pairFmt(AC.pair.c+AC.pair.sec),'',b);return}
  if(b.id==='acrot'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='متأكد؟ بتربط أجهزتك الثانية من جديد';return}btnBusy(b,'يغيّر المفتاح…');const ok=await acRotate();if($('#acoff'))acSheet();toast(ok?'تغيّر المفتاح، اربط أجهزتك الثانية من جديد':'ما تغيّر المفتاح، تأكد من النت وجرّب مرة ثانية');return}
  if(b.id==='acnow'){await acTick();acSheet();return}
  if(b.id==='acoff'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='متأكد؟ البيانات تبقى بس ما تتزامن';return}if(AC&&AC.pair)await pairBlank(AC.pair.c);AC=null;acSave();closeSheet();toast('انفك الربط عن هذا الجهاز')}});
setInterval(()=>{if(AC&&document.visibilityState==='visible')acTick()},10000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&AC)acTick()});addEventListener('online',()=>{if(AC)acTick()});

/* ---------- الشريك: يدير البطولة من جهازه، والمالك جهازه مقفل ----------
   مساحة ثانية a/{مفتاح الشريك} فيها جماعة البطولة بس. مفتاح أجهزة المالك (padel-acct) والجماعات الخاصة ما تنرفع لها أبدًا.
   g: G الجماعة، P إعلان البطولة، D نتايج الجولة قبل الحفظ، s_{id} البطولة المفتوحة أو اللي خلصت من يومين وأقل. ix: البطولات الأقدم، كل وحدة في مستندها s/{id}، ويكتبها المالك بس.
   كل كتابة مشروطة بوقت آخر قراءة (updateTime)، فما أحد يكتب فوق الثاني: اللي يتأخر يقرا ويدمج (partner.js) ويعيد.
   المنع الحقيقي عند جهاز المالك: وهو يدمج ما ياخذ من الشريك إلا اللاعبين والتسجيل والدفع والبطولة الجارية وإعلانها. غيرها يرجع لنسخة المالك.
   الأساس ينحفظ مع البيانات نفسها (g.ptn و s._pb) عشان ينتقل بين أجهزة المالك معها. */
const PTA=['title','date','tstart','tdur','time','venue','level','fee','prize','prize2','players','fmt'],PTF=['_pb','_pu','_pt','_ph'],PT_KEEP=1728e5;
const LPTL=PARTNER?'padel-partner-local':'padel-ptn-local';let PTL={dr:{}};try{PTL=Object.assign(PTL,JSON.parse(localStorage.getItem(LPTL)||'{}'))}catch(e){}
const ptlSave=()=>{try{localStorage.setItem(LPTL,JSON.stringify(PTL))}catch(e){}};
const ptNet={ok:null,at:0,busy:false,again:false};let ptT=null;
const ptG=()=>groups.find(g=>g.ptn)||null,ptK=()=>GUEST||DEMO?'':PARTNER?PARTNER.k:(ptG()||{ptn:{}}).ptn.k||'';
function ptSoon(){if(!ptK())return;clearTimeout(ptT);ptT=setTimeout(ptTick,900)}
const ptOld=s=>!!s.done&&Date.now()-(s.finishedAt||s.created)>PT_KEEP;
const ptStrip=s=>{PTF.forEach(k=>delete s[k]);return s};
const ptCarry=(s,old)=>{PTF.forEach(k=>{if(old&&old[k]!==undefined)s[k]=old[k];else delete s[k]});return s};
const ptS=(s,gi)=>{const o=ptStrip(clone(s));delete o.money;o.gid=gi;return o};
/* الهوية تنرسل جاهزة، لأن بعضها عند المالك محفوظ في إعدادات المنشورات القديمة */
function ptShare(g){const P=PP||(PP=ppLoad()),b=g.brand||{},pick=k=>b[k]!=null?b[k]:P[k]||'';
  return clone({id:g.id,name:g.name,tour:1,brand:Object.assign({},b,{name:b.name||P.brand||'نقطة'},Object.fromEntries(['tag','handle','wa','pay'].map(k=>[k,pick(k)]))),tpl:g.tpl,lvb:g.lvb,roster:g.roster||[],reg:{list:(g.reg&&g.reg.list)||[]},lvd:g.lvd||[]})}
const ptPick=P=>clone(Object.fromEntries(PTA.map(k=>[k,P[k]])));
/* لو رجّعنا نسخة قديمة (تراجع أو استرجاع ملف): الأساس يبقى الحالي، فالرجوع ينحسب تعديل وينرسل للثاني */
function ptKeep(G,S){const c=ptG(),M=new Map(allSessions.map(s=>[s.id,s]));G.forEach(g=>{if(c&&g.id===c.id)g.ptn=c.ptn;else delete g.ptn});S.forEach(s=>ptCarry(s,M.get(s.id)))}
/* «تراجع» يرجّع تعديلك أنت بس، واللي وصل من الثاني بعده يبقى */
function ptUndo(j,now){const a=JSON.parse(now),b=JSON.parse(j),c=JSON.parse(JSON.stringify({groups,allSessions}));[a,b,c].forEach(x=>{x.groups.forEach(g=>delete g.ptn);x.allSessions.forEach(ptStrip)});
  const G=PTM.merge3(a.groups,c.groups,b.groups,false),S=PTM.merge3(a.allSessions,c.allSessions,b.allSessions,false);ptKeep(G,S);groups=G;allSessions=S}
const ptStore=()=>{try{localStorage.setItem(LS,JSON.stringify({v:3,groups,sessions:allSessions}))}catch(e){}acSoon()};
async function ptPatch(k,fields,paths,u){const r=await fetch(FSR()+'a/'+k+'?'+paths.map(x=>'updateMask.fieldPaths='+x).join('&')+(u===''?'&currentDocument.exists=false':u?'&currentDocument.updateTime='+encodeURIComponent(u):''),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields})});
  if(!r.ok){const e=new Error('pt '+r.status);e.st=r.status;throw e}return (await r.json()).updateTime||''}
const ptArch=(k,id)=>acGet('a/'+k+'/s/'+encodeURIComponent(id)).then(d=>{const s=JSON.parse(fv(((d||{}).fields||{}).d));if(!PTM.okS(s))throw new Error('arch');return s});
const ptTm=u=>{const m=/^(.*?)(?:\.(\d+))?Z$/.exec(u||'');return m?m[1]+'.'+(m[2]||'').padEnd(9,'0'):''}; // خانات الثواني تختلف بين رد ورد
/* الدمج كله هنا بدون انتظار، عشان ما يدخل تعديل بالنص. يرجع اللي لازم ينكتب */
function ptMerge(T,u,AR){const own=!PARTNER,g=ptG(),P=PP||(PP=ppLoad());let ch=false,st=false;
  // الجماعة
  const M=ptShare(g),B=g.ptn.b||(own?M:undefined);let O=M;
  if(T.G){const t=own?Object.assign({},T.G,clean({roster:T.G.roster,reg:T.G.reg,lvd:T.G.lvd})):T.G,L=x=>PTM.keyed(x)?x:null;O=own?clone(M):clone(T.G);
    const r=PTM.merge3((B||{}).roster,M.roster,L(t.roster)||M.roster,own),q=PTM.merge3(((B||{}).reg||{}).list,M.reg.list,L((t.reg||{}).list)||M.reg.list,own),v=PTM.merge3((B||{}).lvd,M.lvd,L(t.lvd)||M.lvd,own);
    O.roster=own?r.concat(M.roster.filter(p=>!r.some(x=>x.id===p.id))):r;O.reg={list:q};O.lvd=v.slice(-200); // الشريك ما يحذف لاعب من عند المالك
    if(!PTM.eq(O,M)){ch=true;g.roster=clone(O.roster);g.reg=Object.assign({},g.reg,{list:clone(q)});g.lvd=clone(O.lvd);if(!own)Object.assign(g,clone({name:O.name,tour:1,brand:O.brand,tpl:O.tpl||{},lvb:O.lvb||null}))}}
  // إعلان البطولة: التاريخ والمكان والعدد
  const Mp=ptPick(P);let Op=Mp;if(T.P){Op=PTM.merge3(g.ptn.p||(own?Mp:undefined),Mp,ptPick(own?clean(T.P):T.P),own);if(!PTM.eq(Op,Mp)){ch=true;Object.assign(P,clone(Op));try{localStorage.setItem(LPP,JSON.stringify(P))}catch(e){}}}
  // البطولات
  const ids=new Set(g.ptn.ids||[]),mine=new Map(allSessions.filter(s=>(s.gid||'g1')===g.id).map(s=>[s.id,s])),S={},ix=own?{}:T.ix,arch=[],put=s=>{const i=allSessions.findIndex(x=>x.id===s.id);if(i<0)allSessions.unshift(s);else allSessions[i]=s;ch=true},drop=id=>{allSessions=allSessions.filter(x=>x.id!==id);ch=true};
  const inl=(s,id)=>{if(s._pb&&PTM.eq(s._pb,T.S[id]))return;s._pb=T.S[id];s._pu=u;st=true};
  if(!own)Object.keys(T.ix).forEach(id=>{const a=AR.get(id);if(a)put(Object.assign(a,{gid:g.id,_pt:T.ix[id]}));mine.delete(id);delete T.S[id]});
  new Set([...mine.keys(),...Object.keys(T.S)]).forEach(id=>{const m=mine.get(id),raw=T.S[id];let t=raw;
    if(own&&m&&ptOld(m)){const h=hsh(PTM.cj(ptS(m,g.id)));if(m._pt&&m._ph===h&&T.ix[id]===m._pt)ix[id]=m._pt;else arch.push({id,h});return}
    if(t&&own)try{t=cleanS(t);if(!PTM.okS(t)||t.id!==id||t.gid!==g.id)t=null}catch(e){t=null}else if(t&&!PTM.okS(t))t=null;
    if(!m){if(!t)return;if(ids.has(id)&&!(PARTNER&&t.done)&&(!AC||'s:'+id in AC.hash))return;const s=clone(t);s._pb=raw;s._pu=u;put(s);S[id]=ptS(s,g.id);return} // عندي محذوفة: تنحذف هناك، إلا بطولة خلصت حذفها الشريك
    if(!raw){if((m._pb||m._pt)&&!(own&&m.done)){drop(id);return}S[id]=ptS(m,g.id);return}
    const x=ptS(m,g.id);if(!t){S[id]=x;inl(m,id);return}
    const r=PTM.mergeS(m._pb||(own?x:undefined),x,t,own);
    if(!PTM.eq(r,x)){const s=clone(r);if(m.money)s.money=m.money;s._pb=raw;s._pu=u;const D=drOf(m);Object.keys(s.scores).forEach(k=>{if(!PTM.eq(s.scores[k],m.scores[k]))delete D[k]});put(s)}else inl(m,id);
    S[id]=r});
  // نتايج الجولة قبل «احفظ»: كل واحد يشوف اللي سجله الثاني
  const Md={},Od={};allSessions.filter(s=>S[s.id]&&!s.done).forEach(s=>{const D=drOf(s),o=Md[s.id]={};Object.keys(D).forEach(k=>{const v=scOK(D[k]);if(v&&msig(s,k))o[k]={v,m:msig(s,k)}});
    const r=Od[s.id]=PTM.merge3(PTL.dr[s.id]||{},o,(T.D||{})[s.id]||{},own)||{};Object.keys(r).forEach(k=>{const v=kOK(k)&&r[k]&&scOK(r[k].v);if(!v||r[k].m!==msig(s,k)||(s.scores[k]&&PTM.eq(v,s.scores[k])))delete r[k]});
    new Set([...Object.keys(o),...Object.keys(r)]).forEach(k=>{if(PTM.eq(o[k],r[k]))return;ch=true;if(r[k])D[k]=r[k].v.slice();else delete D[k]})});
  Object.keys(Od).forEach(k=>{if(!Object.keys(Od[k]).length)delete Od[k]});
  const I=[...Object.keys(S),...Object.keys(ix),...arch.map(a=>a.id)].sort(),was=JSON.stringify([g.ptn.ids,PTM.cj(g.ptn.b),PTM.cj(g.ptn.p)]);
  if(T.G){g.ptn.b=T.G;g.ptn.p=T.P;g.ptn.ids=I;PTL.dr=clone(T.D||{});if(JSON.stringify([g.ptn.ids,PTM.cj(g.ptn.b),PTM.cj(g.ptn.p)])!==was){g.ptn.u=u;st=true}}
  if(ch||st){applyGroup();ptStore();ptlSave()}
  return{ch,O,Op,S,Od,ix,arch,I,need:!T.G||arch.length>0||!PTM.eq(O,T.G)||!PTM.eq(Op,T.P)||!PTM.eq(S,T.S)||!PTM.eq(Od,T.D||{})||!PTM.eq(ix,T.ix)}}
async function ptTick(n){const K=ptK();if(!K||!SYB())return;if(ptNet.busy){ptNet.again=true;return}
  ptNet.busy=true;let ch=false,retry=false;
  if(AC){while(acNet.busy)await new Promise(r=>setTimeout(r,60));if(AC&&acNet.ok!==true){ptNet.busy=false;ptNet.ok=acNet.ok;return}} // جهاز المالك ياخذ آخر نسخة من أجهزته أول، والمحاولة الجاية بعد 5 ثواني
  try{if(PTL.wipe)await ptWipe();
    const doc=await acGet('a/'+K),f=(doc&&doc.fields)||{},u=(doc&&doc.updateTime)||'';let mv=false;try{mv=!!JSON.parse(fv(f.pp)||'{}').moved}catch(_){}
    if(mv){ptNet.busy=false;ptGone();return}
    const raw=Object.fromEntries(Object.entries(fm(f.g)).map(([k,v])=>[k,JSON.parse(fv(v))])),T={G:raw.G,P:raw.P,D:raw.D,S:{},ix:Object.fromEntries(Object.entries(fm(f.ix)).map(([k,v])=>[k,+fv(v)]))};
    Object.keys(raw).forEach(k=>{if(k.startsWith('s_'))T.S[k.slice(2)]=raw[k]});
    if(PARTNER&&!T.G)throw new Error('empty');
    const AR=new Map();if(PARTNER){const have=new Map(allSessions.map(s=>[s.id,s._pt])),L=Object.keys(T.ix).filter(id=>have.get(id)!==T.ix[id]);for(let i=0;i<L.length;i+=6)(await Promise.all(L.slice(i,i+6).map(id=>ptArch(K,id)))).forEach((s,j)=>AR.set(L[i+j],s));
      if(!groups.length){groups=[{id:T.G.id,name:T.G.name,tour:1,roster:[],ptn:{}}];applyGroup()}}
    while(AC&&acNet.busy)await new Promise(r=>setTimeout(r,100)); // ما ندمج ومزامنة الأجهزة بنصها، عشان الجماعة وبطولاتها ينرفعون سوا
    if(ptK()!==K){ptNet.busy=false;return}
    const g=ptG(),late=v=>v&&ptTm(v)>ptTm(u);
    if(late(g.ptn.u)||allSessions.some(s=>late(s._pu)))retry=(n|0)<4; // وصلنا من جهاز ثاني نسخة أحدث من اللي قريناها
    else{const R=ptMerge(T,u,AR),gen=acNet.gen;ch=R.ch;
      if(R.need){const at=Date.now();for(const a of R.arch){const s=allSessions.find(x=>x.id===a.id);if(!s)continue;await acPatch('a/'+K+'/s/'+encodeURIComponent(a.id),{d:fsStr(JSON.stringify(ptS(s,g.id))),t:fsStr(at)},['d','t']);R.ix[a.id]=at}
        if(!PARTNER)g.ptn.ar=[...new Set([...(g.ptn.ar||[]),...Object.keys(T.ix),...R.arch.map(a=>a.id)])]; // كل مستند انكتب، عشان ينمسح مع الإلغاء
        const F={G:JSON.stringify(R.O),P:JSON.stringify(R.Op),D:JSON.stringify(R.Od)};Object.entries(R.S).forEach(([id,s])=>F['s_'+id]=JSON.stringify(s));
        const nu=await ptPatch(K,{g:fsMap(F),ix:fsMap(R.ix)},['g','ix'],u),c=ptG();
        if(c&&ptK()===K&&acNet.gen===gen){if(!(ptTm(c.ptn.u)>ptTm(nu)))Object.assign(c.ptn,{b:R.O,p:R.Op,ids:R.I,u:nu});if(!PARTNER)Object.keys(T.ix).filter(id=>!R.ix[id]).forEach(id=>acPatch('a/'+K+'/s/'+encodeURIComponent(id),{d:fsStr(''),t:fsStr(at)},['d','t']).catch(()=>{}));PTL.dr=clone(R.Od);
          allSessions.forEach(s=>{if(R.S[s.id]&&!(ptTm(s._pu)>ptTm(nu))){s._pb=R.S[s.id];s._pu=nu}const a=R.arch.find(x=>x.id===s.id);if(a){ptStrip(s);s._pt=at;s._ph=a.h}});ptStore();ptlSave()}}}
    if(PTL.pair&&PTL.pair.e<Date.now()){if(await pairBlank(PTL.pair.c)){PTL.pair=null;ptlSave()}}
    else if(PTL.pair){const pd=await acGet('p/'+PTL.pair.c).catch(()=>1);if(pd!==1&&!fv(((pd||{}).fields||{}).k)){PTL.pair=null;ptlSave();const c=ptG();if(c){c.ptn.on=(c.ptn.on||0)+1;ptStore()}toast('انربط الشريك ✓');if($('#ptshown'))ptSheet()}}
    ptNet.ok=true;ptNet.at=Date.now()}catch(e){if([400,409,412].includes(e.st)&&(n|0)<4)retry=true;else{ptNet.ok=false;if(!e.st&&e.name!=='TypeError')console.warn('pt',e.message)}}
  ptNet.busy=false;if(ch)safeRender();ptPaint();
  if(retry){await new Promise(r=>setTimeout(r,200+Math.random()*500));return ptTick((n|0)+1)}
  if(ptNet.again){ptNet.again=false;ptSoon()}}
/* المالك لغى الشراكة: جهاز الشريك يمسح نسخته ويرجع لبياناته هو */
function ptLeave(f){try{['padel-partner',LS,LS+'-drafts',LPP,LPTL,'padel-sync','padel-view-host'].forEach(k=>localStorage.removeItem(k));if(f)localStorage.setItem('padel-partner-end','1')}catch(e){}location.href=location.pathname}
function ptOff(){groups.forEach(g=>delete g.ptn);allSessions.forEach(ptStrip);PTL={dr:{},wipe:PTL.wipe};ptlSave();ptStore();ptNet.ok=null}
function ptGone(){if(PARTNER){ptLeave(1);return}ptOff();render()}
async function ptWipe(){const w=PTL.wipe;while(w.ids.length){await acPatch('a/'+w.k+'/s/'+encodeURIComponent(w.ids[0]),{d:fsStr(''),t:fsStr(Date.now())},['d','t']);w.ids.shift();ptlSave()}delete PTL.wipe;ptlSave()}
async function ptRevoke(){while(ptNet.busy)await new Promise(r=>setTimeout(r,100));const k=ptK();if(!k)return true;ptNet.busy=true;
  try{const d=await acGet('a/'+k),ids=[...new Set([...Object.keys(fm(((d||{}).fields||{}).ix)),...((ptG()||{ptn:{}}).ptn.ar||[])])],e={mapValue:{fields:{}}};if(PTL.pair)await acPatch('p/'+PTL.pair.c,{},['k','e']);
    await ptPatch(k,{g:e,ix:e,pp:fsStr(JSON.stringify({t:Date.now(),d:'-',moved:1}))},['g','ix','pp']);PTL.wipe={k,ids};ptOff();ptNet.busy=false;ptWipe().catch(()=>{});return true}catch(e){ptNet.busy=false;return false}}
async function ptCode(){const g=ptG()||tourG();if(!g)return false;if(!g.ptn){g.ptn={k:acKey()};ptStore()}ptNet.ok=null;await ptTick();if(ptNet.ok!==true||PTL.pair&&!await pairBlank(PTL.pair.c))return false;
  const r=crypto.getRandomValues(new Uint32Array(9)),c=String(1e5+r[0]%9e5),sec=[...r.slice(1)].map(x=>PAIR_AB[x%32]).join(''),e=Date.now()+864e5;
  try{await acPatch('p/'+c,{k:fsStr(await pairSeal('P'+g.ptn.k,sec)),e:fsStr(e)},['k','e'])}catch(_){return false}PTL.pair={c,sec,e};ptlSave();return true}
function ptJoin(k,c){if(AC||(!PARTNER&&ptG())){codeBad($('#accode'),'هذا جهاز المالك نفسه. افتح الكود من جوال الشريك');return}
  acPatch('p/'+c,{},['k','e']).catch(()=>{}).then(()=>{try{['padel-join','padel-join-v1','padel-partner-v1','padel-partner-v1-drafts','padel-partner-posts','padel-partner-local','padel-demo'].forEach(x=>localStorage.removeItem(x));localStorage.setItem('padel-partner',JSON.stringify({k}))}catch(e){}location.href=location.pathname})}
const PTR=[['المالك','كل شي، ومعه الإعدادات والحذف وجماعاتك الخاصة'],['شريك','يستقبل الطلبات، يسجّل اللاعبين، يأشر الدفع، ويدير البطولة من جهازه. ما يحذف السجل ولا يغيّر الإعدادات'],['مسجّل','يسجّل نتايج بطولة وحدة بكودها'],['مشاهد','يتابع النتايج من رابط العرض']];
const ptMsg=()=>`هلا، هذا كود الشراكة في تطبيق ${ident().name}:\n${pairFmt(PTL.pair.c+PTL.pair.sec)}\n\n1. افتح التطبيق: ${location.origin+location.pathname}\n2. ⚙ ← الانضمام بكود ← معي كود شريك\n3. الصق الكود\n\nصالح 24 ساعة ولجهاز واحد.`;
function ptSheet(){const g=ptG(),on=!!g,p=PTL.pair&&PTL.pair.e>Date.now()?PTL.pair:null;
  const roles=`<div class="sh"><span>الصلاحيات</span></div><div class="grp">${PTR.map(([a,b])=>`<div class="rw"><span class="gr"><b>${a}</b><div class="sm">${b}</div></span></div>`).join('')}</div><p class="foot">المسجّل من «ربط جوال» والمشاهد من «رابط العرض»، والاثنين في صفحة اللعب وقت البطولة.</p>`;
  openSheet(`<h4>الشريك والصلاحيات</h4>${on?`<p><i class="sydot ${ptNet.ok===false?'off':ptNet.ok?'on':''}"></i>${ptNet.ok===false?'ما فيه نت الحين، التعديلات محفوظة وبتنرفع لما يرجع':g.ptn.on?`${g.ptn.on>1?g.ptn.on+' أجهزة مربوطة':'الشريك مربوط'}${ptNet.at?' · آخر مزامنة '+acTime(ptNet.at):''}`:'ننتظر الشريك يدخل الكود'}</p>`:'<p>الشريك يدير البطولة من جواله حتى لو جوالك مقفل، واللي يسويه يوصلك لما تفتح التطبيق.</p>'}
  ${p?`<div class="sycode" id="ptshown" style="font-size:26px;letter-spacing:1px">${pairFmt(p.c+p.sec)}</div><p class="sm mute" style="text-align:center">صالح لجهاز واحد، 24 ساعة من وقت ما سويته</p><button class="btn pri" id="ptwa">أرسله بالواتساب</button><button class="btn sec" id="ptcopy">نسخ الكود</button>`:`<button class="btn pri" id="ptnew">${on?'كود لجهاز ثاني':'أضف شريك'}</button>`}
  ${on?'':'<p class="sm mute" style="margin-top:10px">يشوف جماعة البطولة بس: اللاعبين وأرقامهم، التسجيل والدفع، والبطولات السابقة.</p>'}${roles}
  ${on?`<button class="btn dng" id="ptstop" style="margin-top:14px">إلغاء الشريك</button><p class="foot">يوقف الربط، وتنمسح البيانات من تطبيقه أول ما يفتحه. لو ما تبيه يقرا طلبات المستوى بعدها، غيّر رابط الاستقبال من «التسجيل».</p>`:''}<div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
function ptJoinSheet(){acJoinSheet();$('#sheet h4').textContent='معي كود شريك';const p=$('#sheet').querySelectorAll('p');p[0].textContent='الصق الكود اللي أرسله لك المالك. بعدها تفتح لك البطولة على جوالك.';p[1].textContent='بياناتك أنت في التطبيق ما تنمسح، وترجع لها إذا طلعت من الشراكة.'}
function ptMySheet(){openSheet(`<h4>أنت شريك</h4><p>تسجّل اللاعبين، تأشر الدفع، وتدير البطولة. الحذف من السجل والإعدادات عند المالك.</p><button class="btn dng" id="ptexit">الخروج من الشراكة</button><div style="margin-top:10px"><button class="btn sec" data-close="1">إغلاق</button></div>`)}
/* سطر الشريك فوق الصفحة: دايم في المنظّم، وفي باقي الصفحات لو انقطع النت بس */
function ptPaint(){const el=$('#ptbar');if(!el)return;const off=ptNet.ok===false;el.hidden=!PARTNER||!(off||tab==='org'||tab==='ppl'||!groups.length);if(!el.hidden)el.innerHTML=`<i class="sydot ${off?'off':ptNet.ok?'on':''}"></i>${off?'ما فيه نت. كمّل عادي، وتعديلاتك تنرفع لما يرجع':ptNet.ok?'شريك · تعديلاتك توصل للمالك':'شريك · جاري الربط…'}`}
const ptWait=()=>`<p class="mute ldc" style="margin:20px 4px">${LDB}جاري جلب البطولة…</p>`;
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='ptnew'){if(DEMO){toast('في التجربة ما فيه كود حقيقي');return}if(!tourG()){toast('سوِّ جماعة البطولة أول');return}btnBusy(b,'يجهز…');if(window.APPUX)APPUX.toasted('',true);const ok=await ptCode();if($('#ptnew'))ptSheet();if(!ok)toast('ما اشتغل، تأكد من النت وجرّب مرة ثانية');return}
  if(b.id==='ptcopy'){copyAny(pairFmt(PTL.pair.c+PTL.pair.sec),'',b);return}
  if(b.id==='ptwa'){window.open('https://wa.me/?text='+encodeURIComponent(ptMsg()),'_blank');return}
  if(b.id==='ptjoinq'){ptJoinSheet();return}
  if(b.id==='ptstop'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='متأكد؟ ما راح يقدر يدير البطولة';return}btnBusy(b,'يلغي…');if(window.APPUX)APPUX.toasted('',true);const ok=await ptRevoke();if(!$('#ptstop')){toast(ok?'انلغت الشراكة':'ما انلغت، تأكد من النت');return}ptSheet();toast(ok?'انلغت الشراكة':'ما انلغت، تأكد من النت وجرّب مرة ثانية');return}
  if(b.id==='ptexit'){if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='متأكد؟ ترجع تحتاج كود جديد';return}ptLeave()}});
/* أزرار المالك: مخفية عند الشريك (html.partner في app.css)، وهذا احتياط لو وصل لها */
if(PARTNER)document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rm],[data-del],[data-ted],[data-trs],[data-gdel],[data-gren],[data-gtour],[data-mny],#lvstop,#lvon,#lqnew,#lqoff,#backup,#gsel,[data-org=ident],[data-org=groups]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();toast('هذي عند المالك بس')},true);
setInterval(()=>{if(document.visibilityState==='visible')ptTick()},5000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')ptTick()});addEventListener('online',()=>ptTick());

/* ---------- boot ---------- */
function startLocal(msg){mode='local';
  lsLoad();drLoad();
  try{localStorage.setItem('_t','1');localStorage.removeItem('_t')}catch(e){msg='المتصفح مانع الحفظ. افتح التطبيق من أيقونة الشاشة الرئيسية.'}
  note(msg||'');render()}
if(!inClaude){
  startLocal();if(GUEST||SY)syTick();if(AC)acTick();ptTick();try{if(localStorage.getItem('padel-partner-end')){localStorage.removeItem('padel-partner-end');toast('المالك ألغى الشراكة، ورجعت لبياناتك')}}catch(e){}
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
}else{
  render();
  (async()=>{
    const timer=setTimeout(()=>{if(mode==='wait')startLocal('ما قدرت أوصل للتخزين المشترك. الحفظ الحين على هذا الجهاز فقط.')},10000);
    let d=null;try{d=await window.claude.use('db')}catch(e){}
    if(!d){clearTimeout(timer);if(mode==='wait')startLocal('الحفظ على هذا الجهاز فقط (سجّل دخولك لحفظ دائم).')}
    else{db=d;let got=0;const ready=()=>{if(++got>=2&&mode!=='db'){clearTimeout(timer);mode='db';note('')}if(mode==='db')safeRender()};
      db.doc('app/groups').onSnapshot(snap=>{groups=(snap.exists&&snap.data().groups)?clone(snap.data().groups):[];applyGroup();ready()},()=>note('تعذر قراءة الجماعات.'));
      db.collection('sessions').onSnapshot(q=>{allSessions=q.docs.map(x=>clone(x.data()));applyGroup();ready()},()=>note('تعذر قراءة الجلسات.'));}
    try{const sm=await window.claude.use('sample');if(sm){sample=sm;if(tab==='board')safeRender()}}catch(e){}
  })();
}
/* واجهة صغيرة لملف app-ux.js (الشكل والتجربة بس) */
window.APP={fmtSheet,get fmtName(){if(!groups.length||isTourG(grp()))return '';const f=fmtOf(Object.assign({},cfg,grp().fmt||{}));return f.mode==='fixed'?'فرق ثابتة':f.fmt==='mex'?'مكسيكانو':'أمريكانو'},get tab(){return tab},get orgPage(){return orgPage},get db(){return db},DEMO,GUEST,get JOINED(){return !!JOIN},get ACCT(){return !!AC},PARTNER:!!PARTNER,get PTN(){return !!ptG()},ptSheet,ptMySheet,ptJoinSheet,acSheet,get SYNC(){return !!SYB()},joinSheet,syLeave,render,openSheet,closeSheet,toast,identSheet,groupSheet,setDemo,backup,
  /* الرقم الأحمر على «اللاعبين»: طلبات اللاعبين الجديدة بس. اللي ما دفعوا ما يطلع عنهم إشعار */
  pushBadge:n=>PUSH.badge(n),
  get newReqs(){try{return Math.min(lqList().length,99)}catch(e){return 0}},
  go(t,op){if(t==='org'&&op)toTour();if(t==='ppl')toGroup(pplHome().id);orgFrom=null;tab=t;if(op!==undefined)orgPage=op;render();window.scrollTo(0,0)},
  // للحركات (motion.js): قراءة بس
  mot(){if(!groups.length)return null;const a=active(),s=a||sessions[0];if(!s)return{sid:null,gid};const {arr,eq}=rankFor(s),u=arr[0]&&arr[0].team?'w':eq?'p':'a';
    return{sid:s.id,gid,live:!!a,guest:GUEST,created:s.created,scored:Object.keys(s.scores).length>0,cur:curRound(s),who:ME&&ME.n||null,rank:{sid:s.id,u,rows:arr.map(o=>[o.team?tkey(o.team):o.id,o.team?o.w:eq?o.pts:o.avg])}}},
  snap(){return JSON.stringify({groups,allSessions})},
  restore(j,now){if(now&&ptK())ptUndo(j,now);else{const o=JSON.parse(j);groups=o.groups;allSessions=o.allSessions}applyGroup();lsSave();render()}};
}
