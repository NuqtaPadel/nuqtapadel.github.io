/* =====================================================================
   حركات نقطة: طبقة فوق الشاشة الجاهزة، ما تلمس البيانات ولا الحفظ.
   الشاشة تنرسم كاملة أول، وبعدها الحركة تنضاف فوقها؛ فلو وقفت حركة، الصفحة تبقى صحيحة.
   كل حركة أقل من ثانية، وتنطفي مع «تقليل الحركة». البيانات تجي من APP.mot().
   ===================================================================== */
(function(){
var M=window.MOTION={};
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s));};
var EASE='cubic-bezier(.2,.8,.2,1)',mq=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)');
M.on=function(){return !(mq&&mq.matches)&&!document.hidden&&!!Element.prototype.animate;};
function safe(f){return function(){try{return f.apply(null,arguments);}catch(e){console.warn('motion',e);}};}
function go(el,kf,o){if(!el||!M.on())return null;try{return el.animate(kf,Object.assign({duration:350,easing:EASE,fill:'backwards'},o));}catch(e){return null;}}
// نسخة للعرض بس: ما تنضغط، وتنشال لحالها حتى لو وقفت الحركة
function ghost(node,ms){var g=node.cloneNode(true);[g].concat($$('*',g)).forEach(function(e){e.removeAttribute('id');[].slice.call(e.attributes).forEach(function(a){if(a.name.indexOf('data-')===0)e.removeAttribute(a.name);});});
  g.setAttribute('aria-hidden','true');g.inert=true;g.classList.add('mgh');setTimeout(function(){g.remove();},ms);return g;}

/* الحركات اللي تحت ورقة مفتوحة تنتظر لين تنقفل، عشان ما تفوت */
var bg=$('#sheetbg'),sheet=$('#sheet'),jobs={};
function shut(){return !bg.classList.contains('on');}
function flush(){if(!shut())return;var J=jobs;jobs={};Object.keys(J).forEach(function(k){safe(J[k])();});}
function later(k,f){jobs[k]=f;requestAnimationFrame(flush);}
new MutationObserver(function(){if(shut())flush();}).observe(bg,{attributes:true,attributeFilter:['class']});

/* ---------- 1. الترتيب يتحرك ---------- */
var RK={},base=null; // RK[مكان العرض] = الترتيب اللي شافه آخر مرة، لو تغيّر بعده
function rankNote(m){var r=m.rank;if(!r)return;var j=JSON.stringify(r);if(base&&base.sid===r.sid&&base.j!==j)['board','side','sheet'].forEach(function(p){if(!RK[p])RK[p]=base.r;});
  if(base&&base.sid!==r.sid)RK={};base={sid:r.sid,j:j,r:r};}
function rankPlay(p,box,delay){var from=RK[p];if(!box||!from)return;delete RK[p];if(!M.on())return;
  var rows=$$('.rw[data-k]',box),order=from.rows.map(function(x){return x[0];}).filter(function(k){return rows.some(function(r){return r.dataset.k===k;});}),val={};
  from.rows.forEach(function(x){val[x[0]]=x[1];});if(order.length!==rows.length)return;
  var R=rows.map(function(r){return r.getBoundingClientRect();});
  rows.forEach(function(r,i){var was=order.indexOf(r.dataset.k),d=was-i,a=R[was],b=R[i],n=$('[data-n]',r);
    if(d){r.classList.add('mv');if(d>0)r.classList.add('mvup');
      var an=go(r,[{transform:'translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px)'},{transform:'none'}],{duration:620,delay:delay});
      var end=function(){r.classList.remove('mv','mvup');};if(an){an.onfinish=end;setTimeout(end,delay+900);}else end();}
    if(n&&from.u===base.r.u)count(n,val[r.dataset.k],delay);});
  if(p==='board'){var t3=from.rows.slice(0,3).map(function(x){return x[0];}),now=base.r.rows.slice(0,3).map(function(x){return x[0];});
    [[1,0],[0,1],[2,2]].forEach(function(q){if(t3[q[0]]!==now[q[0]])go($('#v-board .pod>div:nth-child('+(q[1]+1)+')'),[{transform:'translateY(26px)',opacity:.2},{transform:'none',opacity:1}],{duration:450,delay:delay+120});});}}
// العدّاد: النص النهائي محفوظ ويرجع كما هو في كل الأحوال
function count(n,v0,delay){var end=n.textContent,m=/\d+(\.\d+)?/.exec(end);if(!m||typeof v0!=='number'||!isFinite(v0))return;var v1=+m[0],dec=m[1]?1:0;if(Math.abs(v1-v0)<.05)return;
  var put=function(v){n.textContent=end.replace(m[0],v.toFixed(dec));},t0=performance.now()+delay,over=false,fin=function(){if(over)return;over=true;n.textContent=end;};
  put(v0);setTimeout(fin,delay+700);(function f(){if(over||!n.isConnected)return;var k=Math.min(1,Math.max(0,(performance.now()-t0)/600));if(k>=1)return fin();put(v0+(v1-v0)*(1-Math.pow(1-k,3)));requestAnimationFrame(f);})();}
new MutationObserver(safe(function(){var b=$('.rkl',sheet);if(b&&RK.sheet)rankPlay('sheet',b,220);})).observe(sheet,{childList:true});

/* ---------- 2. النتيجة تثبت، ودخول نتيجة اللاعب في الخانة ---------- */
var SC=null,took=null;
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-inok]');if(!b)return;var t=$('b',b.closest('.insub'));took=t?{k:b.dataset.inok.slice(1,-2),r:t.getBoundingClientRect(),at:Date.now()}:null;},true);
function scores(v,sid){var now={},hit={};$$('.sc[data-pick]',v).forEach(function(b){var k=b.dataset.pick;now[k+'|'+b.dataset.i]=b.textContent;
    var was=SC&&SC.sid===sid?SC.t[k+'|'+b.dataset.i]:null;if(was!=null&&was!==b.textContent&&b.textContent!=='—')(hit[k]=hit[k]||[]).push(b);});
  SC={sid:sid,t:Object.assign({},SC&&SC.sid===sid?SC.t:{},now)};
  var from=took&&Date.now()-took.at<1500?took:null;took=null;
  Object.keys(hit).slice(0,6).forEach(function(k){later('s'+k,function(){$$('.sc[data-pick="'+k+'"]',v).forEach(function(b){if(b.textContent==='—'||!b.offsetWidth)return;var r=b.getBoundingClientRect();
      if(from&&from.k===k)go(b,[{transform:'translate('+(from.r.left+from.r.width/2-r.left-r.width/2)+'px,'+(from.r.top-r.top)+'px) scale(.5)',opacity:.3},{transform:'scale(1.12)',opacity:1,offset:.7},{transform:'none'}],{duration:480});
      else go(b,[{transform:'none'},{transform:'scale(1.22)',offset:.4},{transform:'none'}],{duration:380,easing:'ease-out'});
      var s=b.closest('.side.wn');if(s)go(s,[{transform:'scaleY(0)'},{transform:'none'}],{duration:380,pseudoElement:'::before'});});});});}

/* ---------- 3. نتيجة اللاعب تنزل على ملعبه ---------- */
var IN=null;
function inbox(v,sid){var L=$$('.insub',v).map(function(e){return [e,($('[data-inok]',e)||{dataset:{}}).dataset.inok];}),old=IN&&IN.sid===sid?IN.k:null;IN={sid:sid,k:L.map(function(x){return x[1];})};
  if(!old)return;var nw=L.filter(function(x){return old.indexOf(x[1])<0;});if(!nw.length)return;
  later('in',function(){nw.map(function(x){return x[0];}).concat($$('.inother:not([hidden])',v)).forEach(function(e){if(e.offsetWidth)go(e,[{transform:'translateY(-26px)',opacity:0},{transform:'translateY(4px)',opacity:1,offset:.7},{transform:'none'}],{duration:480,easing:'ease-out'});});});}

/* ---------- 4. توليد الجدول: الأسماء تتوزع على الملاعب ---------- */
var idle=null; // الجماعة اللي ما كان فيها لعب شغّال في الرسمة اللي قبل
function deal(v,m){if(idle!==m.gid||m.guest||m.scored||Date.now()-m.created>60000||!M.on())return;
  var mts=$$('.rnd.pager .mt',v);if(!mts.length)return;
  var o=document.createElement('div');o.className='deal';o.setAttribute('aria-hidden','true');var box=document.createElement('div');box.className='dbx';o.append(box);
  var h=document.createElement('b');h.className='dh';h.textContent='الجولة 1';var g=document.createElement('div');g.className='dg';box.append(h,g);
  var N=[],card=function(t){var c=document.createElement('div');c.className='dc';var x=document.createElement('i');x.textContent=t;c.append(x);g.append(c);return c;},nm=function(c,t){var e=document.createElement('span');e.textContent=t;c.append(e);N.push(e);};
  mts.forEach(function(mt,i){var c=card('ملعب '+(i+1));$$('.nmz',mt).forEach(function(z,j){if(j){var s=document.createElement('u');s.textContent='ضد';c.append(s);}$$('span',z).forEach(function(e){nm(c,e.textContent);});});});
  document.body.append(o);
  var B=box.getBoundingClientRect(),cx=B.left+B.width/2,cy=Math.min(innerHeight-60,B.bottom+40),n=N.length;
  // دور بعد دور مثل الورق: أول اسم لكل ملعب، ثم الثاني
  var per=n/mts.length;N.map(function(e,i){return [e,(i%per)*mts.length+Math.floor(i/per)];}).forEach(function(q){var e=q[0],r=e.getBoundingClientRect();
    go(e,[{transform:'translate('+(cx-r.left-r.width/2)+'px,'+(cy-r.top)+'px) rotate('+(q[1]%2?7:-7)+'deg)',opacity:0},{opacity:1,offset:.25},{transform:'none',opacity:1}],{duration:380,delay:q[1]*320/n});});
  var gone=false,out=function(){if(gone)return;gone=true;var a=go(o,[{opacity:1},{opacity:0}],{duration:160,fill:'both'});if(a)a.onfinish=function(){o.remove();};setTimeout(function(){o.remove();},220);};
  o.addEventListener('pointerdown',function(){gone=true;o.remove();});setTimeout(out,1500);}

/* ---------- 5. الجولة الجاية تدخل، و7. التبديل ---------- */
var RD=null;
function round(v,m){var r=$('.rnd.pager',v),box=r&&$('.mts',r),nmz=box?$$('.nmz',box):[],T=nmz.map(function(z){return $$(':scope>span',z);}),was=RD&&RD.sid===m.sid?RD:null;
  RD=box?{sid:m.sid,cur:m.cur,box:box,T:T.map(function(z){return z.map(function(e){return e.textContent;});}),el:T}:null;
  if(!box||!was)return;
  if(was.cur!==m.cur){var keep=jobs.rd&&jobs.rd.old||was.box,back=m.cur<was.cur;
    var f=function(){var b=$('#v-play .rnd.pager .mts');if(!b||!b.offsetWidth||!M.on())return;var p=b.parentNode,w=p.clientWidth*(back?-1:1),g=ghost(keep,520);
      g.style.cssText='position:absolute;left:0;right:0;top:'+b.offsetTop+'px';p.append(g); // العربي يمشي لليسار: القديمة تطلع يمين، والجديدة تدخل من اليسار
      go(g,[{transform:'none',opacity:1},{transform:'translateX('+w+'px)',opacity:.4}],{duration:420,delay:60,fill:'both'});
      go(b,[{transform:'translateX('+-w+'px)'},{transform:'none'}],{duration:420,delay:60});
      go($('.rhead h3',p),[{transform:'translateY(-14px)',opacity:0},{transform:'none',opacity:1}],{duration:320,delay:160});};
    f.old=keep;later('rd',f);return;}
  var ch=[];RD.T.forEach(function(z,i){z.forEach(function(t,j){if(was.T[i]&&was.T[i][j]!=null&&was.T[i][j]!==t)ch.push([i,j,was.el[i][j]]);});});
  if(!ch.length||ch.length>2)return; // أكثر من كذا = جدول جديد، مو تبديل
  if(!m.guest&&window.APPUX&&APPUX.court)APPUX.court(Math.floor(ch[0][0]/2));
  later('sw',function(){ch.forEach(function(c){var z=$$('#v-play .rnd.pager .mts .nmz')[c[0]],e=z&&$$(':scope>span',z)[c[1]];if(!e||!e.offsetWidth||!M.on())return;
    var s=z.closest('.side'),g=ghost(c[2],620),a=e.getBoundingClientRect(),b=s.getBoundingClientRect();g.style.cssText='position:absolute;left:0;right:0;top:'+(a.top-b.top)+'px';g.classList.add('nmo');s.append(g);
    go(g,[{transform:'none',opacity:1},{transform:'translateX(60px)',opacity:0}],{duration:280,delay:180,fill:'both'});
    go(e,[{transform:'translateX(-60px)',opacity:0},{transform:'none',opacity:1}],{duration:380,delay:380});});});}

/* ---------- 6. «دورك»: بطاقة اللاعب تنقلب ---------- */
var ME=null;
function me(v,m){var c=$('.mecd',v),k=c&&$('.mek',c),t=k?k.textContent:null,was=ME&&ME.sid===m.sid&&ME.who===m.who?ME:null;ME=c?{sid:m.sid,who:m.who,t:t,c:c}:null;
  if(!c||!was||was.t===t||!M.on())return;
  var w=document.createElement('div');w.className='flw';c.before(w);w.append(c);var g=ghost(was.c,420);g.style.cssText='position:absolute;left:0;right:0;top:0';w.append(g);
  go(g,[{transform:'none'},{transform:'rotateX(90deg)'}],{duration:190,easing:'ease-in',fill:'both'});
  go(c,[{transform:'rotateX(-90deg)'},{transform:'none'}],{duration:270,delay:190,easing:'ease-out'});
  if($('.mect',c))go(w,[{boxShadow:'0 0 0 0 var(--btn)'},{boxShadow:'0 0 0 9px var(--btn)',offset:.35},{boxShadow:'0 0 0 16px transparent'}],{duration:480,delay:440,easing:'ease-out'});}

/* ---------- 8. شريط الجولات ---------- */
var SG=null;
function segs(v,sid){var L=$$('.segs i',v),on=L.map(function(e){return e.classList.contains('on');}),was=SG&&SG.sid===sid&&SG.on.length===on.length?SG.on:null;SG={sid:sid,on:on};
  if(!was)return;var nw=[];on.forEach(function(x,i){if(x&&!was[i])nw.push(i);});if(!nw.length)return;
  later('sg',function(){var E=$$('#v-play .segs i');nw.forEach(function(i){go(E[i],[{transform:'scaleX(0)'},{transform:'none'}],{duration:450,delay:120,pseudoElement:'::before'});});});}

/* ---------- 9. رسمة المركز ترسم نفسها ----------
   الصورة تحتها كاملة وثابتة (هي اللي تنشارك)؛ الغطاء بس ينسحب جولة بجولة */
var drew=null;
M.chart=safe(function(img,ch,key){if(!img||!ch||drew===key||!M.on()||!window.IntersectionObserver)return;
  var put=function(){if(!img.isConnected||drew===key||$('.mcv',img.parentNode))return;var p=img.parentNode,k=100/ch.W,kh=100/ch.H,c=ch.cover;p.classList.add('mcp');
    c.className='mcv';c.setAttribute('aria-hidden','true');var fit=function(){c.style.left=img.offsetLeft+ch.x*img.offsetWidth/ch.W+'px';c.style.top=img.offsetTop+ch.y*img.offsetHeight/ch.H+'px';c.style.width=ch.w*img.offsetWidth/ch.W+'px';c.style.height=ch.h*img.offsetHeight/ch.H+'px';};
    fit();p.append(c);
    var io=new IntersectionObserver(safe(function(E){if(!E.some(function(e){return e.isIntersecting;}))return;io.disconnect();drew=key;fit();
      var a=go(c,[{clipPath:'inset(0 '+100*ch.from+'% 0 0)'},{clipPath:'inset(0 '+100*ch.to+'% 0 0)'}],{duration:900,easing:'linear',fill:'both'}),end=function(){c.remove();};if(a){a.onfinish=end;setTimeout(end,1100);}else end();}),{threshold:.9});
    io.observe(c);};
  if(img.complete&&img.naturalWidth)put();else img.addEventListener('load',safe(put),{once:true});});

/* ---------- 10. المقاعد تتعبّى ---------- */
var BL=null;
function balls(v,gid){var L=$$('.balls i',v);if(!L.length)return;var on=L.filter(function(e){return e.classList.contains('on');}).length,was=BL&&BL.gid===gid&&BL.n===L.length?BL.on:null;BL={gid:gid,n:L.length,on:on};
  if(was==null||on<=was)return;for(var i=was;i<on;i++)go(L[i],[{transform:'scale(.2)'},{transform:'scale(1.3)',offset:.6},{transform:'none'}],{duration:380,easing:'ease-out'});
  if(on===L.length)L.forEach(function(e,i){go(e,[{transform:'none'},{transform:'translateY(-13px)',offset:.45},{transform:'none'}],{duration:420,delay:380+i*110/L.length,easing:'ease-in-out',fill:'none'});});}

/* ---------- بعد كل رسم ---------- */
M.after=function(tab){var m;try{m=window.APP&&APP.mot();}catch(e){return;}if(!m)return;
  safe(rankNote)(m);var v=document.getElementById('v-'+tab);if(!v)return;
  if(tab==='play'&&m.live){safe(deal)(v,m);safe(round)(v,m);safe(scores)(v,m.sid);safe(inbox)(v,m.sid);safe(segs)(v,m.sid);
    if(RK.side)later('rk',function(){var b=$('#v-play .rkl');if(b&&b.offsetWidth)rankPlay('side',b,120);});}
  else if(tab==='play')RD=null;
  if(tab==='board')safe(rankPlay)('board',$('.rkl',v),120);
  if(tab==='me')safe(me)(v,m);
  if(tab==='org')safe(balls)(v,m.gid);
  idle=m.live?null:m.gid;};
})();
