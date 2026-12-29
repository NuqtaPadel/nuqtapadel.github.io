/* =====================================================================
   تجربة نقطة فوق ux-kit.js: الشكل والتجربة بس، بدون أي منطق بيانات.
   يتكلم مع التطبيق عن طريق window.APP (معرّفة في آخر index.html).
   ===================================================================== */
(function(){
var A=function(){return window.APP;};
var $=function(s,r){return (r||document).querySelector(s);};
var $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s));};
var mk=UX.mk;
var X=window.APPUX={};

/* ---------- ثيم «نقطة» (السابع) ويكون الافتراضي ---------- */
UX.THEMES.unshift(['nuqta','نقطة']);
UX.THPV.nuqta=['#f2f2f7','#fff','#123f8c','#d9f23a','#000','#1c1c1e','#9db8ff','#d9f23a'];
var themeGet0=UX.themeGet;
UX.themeGet=function(){var g=themeGet0();try{if(!localStorage.getItem('theme'))g.t='nuqta';}catch(e){}return g;};

/* ---------- تبويبات مقسّمة: الكِت يعتمد .on، والتطبيق aria-pressed ---------- */
function syncSeg(root){$$('.seg>button',root||document).forEach(function(b){b.classList.toggle('on',b.getAttribute('aria-pressed')==='true');});}

/* ---------- الأوراق ---------- */
var bg=$('#sheetbg'),psh=$('.psh'),sheet=$('#sheet');
function closeSheet(){if(bg.classList.contains('on'))bg.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
X.closeSheet=closeSheet;
$('#shx').addEventListener('click',function(e){e.stopPropagation();closeSheet();});
new MutationObserver(function(){var on=bg.classList.contains('on');document.documentElement.classList.toggle('noscr',on);if(on)sheet.scrollTop=sheet.scrollTop;}).observe(bg,{attributes:true,attributeFilter:['class']});
// السحب لتحت يقفل الورقة (الجوال)
(function(){var y0=null,dy=0;
  psh.addEventListener('touchstart',function(e){y0=null;if(innerWidth>=760||sheet.scrollTop>0||e.touches.length>1||e.target.closest('input,textarea,select,.ppv,.nums')||((e.target.closest('.pmtxt,.pchips')||{}).scrollTop>0))return;y0=e.touches[0].clientY;dy=0;},{passive:true});
  psh.addEventListener('touchmove',function(e){if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy<=0){psh.classList.remove('drag');psh.style.transform='';if(dy<-6)y0=null;return;}psh.classList.add('drag');psh.style.transform='translateY('+dy+'px)';if(e.cancelable)e.preventDefault();},{passive:false});
  psh.addEventListener('touchend',function(){if(y0==null)return;y0=null;psh.classList.remove('drag');psh.style.transform='';if(dy>90)closeSheet();dy=0;});})();
var shBusy=false;
new MutationObserver(function(){if(shBusy)return;shBusy=true;try{afterSheet();}finally{shBusy=false;}}).observe(sheet,{childList:true,subtree:true});
function afterSheet(){syncSeg(sheet);msgPager();$$('.pmtxt',sheet).forEach(function(p){p.classList.add('priv');});}

/* رسائل اللاعبين: لاعب في كل مرة «3 من 12» */
function msgPager(){var chips=$$('.pchips button[data-pm]',sheet),txt=$('#pmtxt',sheet);if(!chips.length||!txt||$('.pmnav',sheet))return;
  var i=chips.findIndex(function(b){return b.getAttribute('aria-pressed')==='true';});if(i<0)i=0;
  var nav=mk('div','pmnav'),pv=mk('button','dsb','→'),nx=mk('button','dsb','←');pv.type=nx.type='button';pv.setAttribute('aria-label','اللاعب السابق');nx.setAttribute('aria-label','اللاعب التالي');
  pv.disabled=i===0;nx.disabled=i>=chips.length-1;pv.onclick=function(){chips[i-1].click();};nx.onclick=function(){chips[i+1].click();};
  nav.append(pv,mk('span','pnt',chips[i].textContent+' · '+(i+1)+' من '+chips.length),nx);txt.before(nav);
  var bx=chips[i].parentNode,c=chips[i];bx.scrollTop=c.offsetTop-bx.offsetTop-(bx.clientHeight-c.offsetHeight)/2;}
X.msgNext=function(){var chips=$$('.pchips button[data-pm]',sheet),i=chips.findIndex(function(b){return b.getAttribute('aria-pressed')==='true';});if(i>=0&&i<chips.length-1)chips[i+1].click();};

/* ---------- ملاعب الجولة الحالية: بطاقة وحدة بالجوال، شبكة بالماك ---------- */
var mtIdx={},mtDone={};
// بعد ما تكتمل نتيجة ملعب نوقف عليه لحظة عشان تتأكد منها، ثم ننتقل للي بعده. لو لمست البطاقة قبلها ما تتغير تحت إصبعك
var ADV=null,advT=0,HOLD_MT=600;
function advStop(){ADV=null;clearTimeout(advT);}
document.addEventListener('pointerdown',function(e){if(ADV&&e.target.closest&&e.target.closest('.rnd.pager'))clearTimeout(advT);},true);
document.addEventListener('pointercancel',function(){if(ADV)ADV.arm();},true);
document.addEventListener('click',function(e){if(ADV&&e.isTrusted&&e.target.closest&&e.target.closest('.rnd.pager'))advStop();},true);
function courts(v){X.court=null;var r=$$('.rnd',v).filter(function(x){return $('.rhead',x);})[0];if(!r)return;
  r.classList.add('pager');var sv=$('[data-save]',r);if(sv)sv.classList.add('pok');
  var mts=$$(':scope>.mt',r);if(!mts.length)return;var box=mk('div','mts');mts[0].before(box);mts.forEach(function(m){box.append(m);});
  if(innerWidth>=760||mts.length<2)return;
  var key=r.id,st=mts.map(function(m){return $$('.sc.v,.sc.win',m).length>=2;}),i=mtIdx[key];
  if(i==null||i>=mts.length){i=st.indexOf(false);if(i<0)i=0;}
  var pr=mtDone[key];if(pr&&pr[i]===false&&st[i]){var n=-1;for(var j=1;j<mts.length;j++){var k=(i+j)%mts.length;if(!st[k]){n=k;break;}}if(n>=0){if(window.MOTION&&MOTION.on())ADV={key:key,from:i,at:Date.now()+HOLD_MT};else i=n;}}
  mtDone[key]=st;
  var nav=mk('div','pnav'),pv=mk('button','dsb','→'),nx=mk('button','dsb','←'),t=mk('span','pnt'),dots=mk('div','mdots');pv.type=nx.type='button';pv.setAttribute('aria-label','الملعب السابق');nx.setAttribute('aria-label','الملعب التالي');
  var wt=mts.map(function(m){return !!$('.insub',m);}),go=mk('button','inother');go.type='button';
  function show(){mtIdx[key]=i;var w=wt.findIndex(function(x,j){return x&&j!==i;});go.hidden=w<0;go.textContent='وصلت نتيجة من ملعب '+(w+1)+' ‹';go.onclick=function(){advStop();i=w;show();};mts.forEach(function(m,j){m.classList.toggle('mhide',j!==i);});pv.disabled=i===0;nx.disabled=i>=mts.length-1;
    var left=st.filter(function(d){return !d;}).length;t.textContent='ملعب '+(i+1)+' من '+mts.length+(left?' · باقي '+left:' · كلها جاهزة ✓');
    dots.replaceChildren.apply(dots,st.map(function(d,j){var e=mk('i',(d?'ok':'')+(j===i?' cur':''));return e;}));}
  pv.onclick=function(){advStop();if(i>0){i--;show();}};nx.onclick=function(){advStop();if(i<mts.length-1){i++;show();}};
  X.court=function(j){if(j!==i&&j>=0&&j<mts.length){advStop();i=j;show();}};
  clearTimeout(advT);if(ADV&&(ADV.key!==key||ADV.from!==i||!st[i]))ADV=null;
  if(ADV){ADV.arm=function(){clearTimeout(advT);advT=setTimeout(function(){if(!ADV)return;ADV=null;for(var j=1;j<mts.length;j++){var k=(i+j)%mts.length;if(!st[k]){i=k;show();if(mts[k].animate&&MOTION.on())mts[k].animate([{transform:'translateX(-32px)',opacity:.3},{transform:'none',opacity:1}],{duration:220,easing:'ease-out'});return;}}},Math.max(0,ADV.at-Date.now()));};ADV.arm();}
  nav.append(pv,t,nx);box.before(nav,go);box.after(dots);show();}

/* ---------- الماك والتابلت: الأقسام بأعمدة، وكل عمود يتمرر لحاله ---------- */
var colScroll={},wideNow=innerWidth>=760;
function pageKey(){var a=A();return a.tab+'|'+(a.orgPage||'');}
document.addEventListener('scroll',function(e){var c=e.target;if(!c.classList||!c.classList.contains('col'))return;var k=c.dataset.k;if(!k)return;(colScroll[k]=colScroll[k]||{})[c.dataset.i]=c.scrollTop;},true);
function sections(v){var secs=[],cur=null;
  [].slice.call(v.children).forEach(function(el){var isH=el.classList.contains('sh');
    if(!cur||(isH&&cur.hasH)||el.classList.contains('sact')){cur={els:[],hasH:false};secs.push(cur);}if(isH)cur.hasH=true;cur.els.push(el);});
  return secs;}
function layout(v,tab){
  if(tab==='org'&&!A().orgPage)orgTrim(v);
  if(innerWidth<760)return;
  var secs=sections(v);if(secs.length<2)return;
  var n=innerWidth>=1000?3:2;if(tab==='board'||(tab==='play'&&!$('.rnd',v)))n=2;n=Math.min(n,secs.length);
  // اللعب: يمين التقدم والترتيب، ثم الجولة الحالية، ثم الباقي والأزرار
  var live=tab==='play'&&$('.sact,.srank',v);
  if(live){var has=function(s,q){return s.els.some(function(e){return e.matches(q);});};
    secs.forEach(function(s,i){s.c=i===0||has(s,'.srank')?0:has(s,'.pager')?1:2;});
    if(!secs.some(function(s){return s.c===1;})||!secs.some(function(s){return s.c===2;})||n<3){n=2;secs.forEach(function(s){if(s.c>1)s.c=1;});}}
  var hs=secs.map(function(s){return s.els.reduce(function(a,e){return a+(e.offsetHeight||0)+24;},0);}),H=hs.reduce(function(a,b){return a+b;},0);
  var grid=mk('div','pgrid'+(n===3?' g3':'')+(live?' live':'')),cols=[];for(var c=0;c<n;c++){var col=mk('div','col');col.dataset.i=c;col.dataset.k=pageKey();cols.push(col);grid.append(col);}
  var c2=0,acc=0;secs.forEach(function(s,i){var left=secs.length-i,colsLeft=n-c2;
    if(live)c2=s.c;else if(c2<n-1&&cols[c2].children.length&&(left<=colsLeft-1||acc+hs[i]/2>H*(c2+1)/n))c2++;
    var w=mk('div','sec');s.els.forEach(function(e){w.append(e);});cols[c2].append(w);acc+=hs[i];});
  v.append(grid);
  var saved=colScroll[pageKey()];UX.fit();if(saved)cols.forEach(function(c,i){if(saved[i])c.scrollTop=saved[i];});}
// المنظّم: الإعدادات والنسخة الاحتياطية انتقلت لزر ⚙ فوق
function orgTrim(v){var kill=false;[].slice.call(v.children).forEach(function(el){if(el.classList.contains('sh')){var t=el.textContent.trim();kill=t.indexOf('الإعدادات')===0||t.indexOf('نسخة احتياطية')===0;}if(kill)el.remove();});
  // الجوال: «قبل | بعد» بتبويب صغير
  if(innerWidth>=760)return;var secs=sections(v);if(secs.length<2)return;
  var sub=mk('div','subt all');sub.dataset.pg='org';
  secs.forEach(function(s,i){var t=$('span',s.els[0]),lbl=t?t.textContent.split(' · ')[0]:'قسم '+(i+1);var g='o'+i;s.els.forEach(function(e){e.dataset.g=g;});var b=mk('button',null,lbl.replace('البطولة','').trim()||lbl);b.type='button';b.dataset.g=g;b.onclick=function(){UX.setSub('org',g);};sub.append(b);});
  v.prepend(sub);var keep=UX.SUB.org;UX.setSub('org',keep&&$('[data-g="'+keep+'"]',sub)?keep:'o0');}

/* ---------- إخفاء الأرقام (من ⚙): الجوالات والفلوس، مو النتائج ---------- */
function hideNums(v){if(!UX.HIDE)return;var a=A();if(a.tab!=='org')return;
  var roots=a.orgPage==='money'?[v]:$$('[data-org=money] .sm',v);
  roots.forEach(function(r){var w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT),n,L=[];while((n=w.nextNode()))L.push(n);
    L.forEach(function(t){if(/\d/.test(t.nodeValue))t.nodeValue=t.nodeValue.replace(/\d[\d,.]*/g,'•••');});});}

/* ---------- أسماء بطاقة المباراة كاملة: الطويل يصغر خطه، وإذا ما كفّى ينزل سطر ثاني ---------- */
function fitName(sp){sp.classList.remove('lng');sp.classList.add('msr');var o=sp.scrollWidth>sp.clientWidth;sp.classList.remove('msr');sp.classList.toggle('lng',o);}
function fitNames(z){if(z.clientWidth)$$('span',z).forEach(fitName);}
// المراقب يغطي الملعب المخفي أول ما يظهر وتغيّر مقاس الشاشة
var nmRO=window.ResizeObserver&&new ResizeObserver(function(L){L.forEach(function(e){var w=e.contentRect.width;if(w&&e.target._w!==w){e.target._w=w;fitNames(e.target);}});});
function names(v){if(nmRO)nmRO.disconnect();$$('.nmz',v).forEach(function(z){if(nmRO)nmRO.observe(z);else fitNames(z);});}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){$$('.nmz').forEach(fitNames);});

/* ---------- بعد كل رسم ---------- */
X.after=function(tab){var v=document.getElementById('v-'+tab);if(!v)return;
  syncSeg(v);if(tab==='play'){courts(v);names(v);}layout(v,tab);hideNums(v);
  var b=$('#tabs [data-t=org]'),n=A().newReqs,bd=b&&$('.badge',b);if(b){if(n>0){if(!bd){bd=mk('span','badge');b.append(bd);}bd.textContent=n;}else if(bd)bd.remove();A().pushBadge(n);}
  UX.fitLater();if(window.MOTION)MOTION.after(tab);};
addEventListener('resize',function(){var w=innerWidth>=760;if(w!==wideNow){wideNow=w;A().render();}});

/* ---------- «تراجع» لكل حفظ/تعديل/حذف ---------- */
var undoByApp=false,lastToast=null,pend=null,pendT=0;
X.toasted=function(t,u){lastToast=t;if(u)undoByApp=true;};
function pre(e){var a=A();if(!a||a.db||a.GUEST)return;var t=e.target;
  if(e.type==='click'){var b=t.closest&&t.closest('button,label');if(!b||b.closest('#undo,#tabs,.hb,.undo,.pnav,.pmnav,.shx,.thg,.seg'))return;}
  try{pend={s:a.snap(),n:0};}catch(x){pend=null;return;}undoByApp=false;lastToast=null;clearTimeout(pendT);pendT=setTimeout(check,350);}
function check(){var p=pend;if(!p)return;if(undoByApp){pend=null;return;}var now=A().snap();
  if(now===p.s){if(p.n++<1){pendT=setTimeout(check,1200);}else pend=null;return;}
  pend=null;var snap=p.s;UX.undo(lastToast||'انحفظ ✓',function(){A().restore(snap,now);});}
document.addEventListener('click',pre,true);document.addEventListener('submit',pre,true);document.addEventListener('change',pre,true);

/* ---------- خانات الجوال: الأرقام الهندية تتحول إنجليزية وقت الكتابة ---------- */
document.addEventListener('input',function(e){var i=e.target;if(i.tagName!=='INPUT'||i.inputMode!=='tel')return;var v=String(i.value).replace(/[٠-٩۰-۹]/g,function(c){var k='٠١٢٣٤٥٦٧٨٩'.indexOf(c);return String(k>=0?k:'۰۱۲۳۴۵۶۷۸۹'.indexOf(c));});if(v!==i.value)i.value=v;},true);

/* ---------- يحتاج نت ---------- */
addEventListener('click',function(e){if(navigator.onLine)return;var b=e.target.closest&&e.target.closest('.wab,#pmwa,a[href*="wa.me"]');if(!b)return;e.preventDefault();e.stopPropagation();UX.toast('تحتاج نت');},true);
// بعد «إرسال بالواتساب» يجهّز اللاعب اللي بعده
addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#pmwa')&&navigator.onLine)setTimeout(X.msgNext,600);},true);

/* ---------- الهيدر: وضع التجربة، الإعدادات ---------- */
var demo=$('#demoBtn'),armT=0;
function hdrState(){var d=!!A().DEMO,t=d?'وضع التجربة شغّال · اضغط للخروج':'وضع التجربة';demo.classList.toggle('demo-on',d);demo.title=t;demo.setAttribute('aria-label',t);}
function playing(){try{return JSON.parse(A().snap()).allSessions.some(function(s){return !s.done;});}catch(e){return false;}}
function disarm(){clearTimeout(armT);armT=0;demo.classList.remove('arm');}
// لو فيه لعب شغّال: الدخول بضغطتين، عشان ضغطة بالغلط ما تخفي الجدول وقت البطولة
demo.onclick=function(){var a=A();if(a.DEMO){a.setDemo(false);return;}
  if(!armT&&playing()){demo.classList.add('arm');armT=setTimeout(disarm,3000);UX.toast('فيه لعب شغّال · اضغط مرة ثانية لوضع التجربة');return;}
  disarm();a.setDemo(true);};
var I={pal:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21a3 3 0 0 1 0-6h1.5a2 2 0 0 0 0-4"/></svg>',
  id:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16.5c.8-1.6 2-2.3 3.5-2.3s2.7.7 3.5 2.3M15 10h3M15 13h3"/></svg>',
  pp:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.6 2.5 3 5.2"/></svg>',
  gr:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
  msg:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  dl:'<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  ul:'<svg viewBox="0 0 24 24"><path d="M12 20V9M7 14l5-5 5 5M5 4h14"/></svg>',
  eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>'};
function setSheet(){var a=A(),ph=innerWidth<760;
  var row=function(k,ic,c,t,v){return '<button class="si" type="button" data-sx="'+k+'"><span class="sgi'+(c?' '+c:'')+'">'+I[ic]+'</span><span class="sgt">'+t+'</span>'+(v?'<span class="sgv">'+v+'</span>':'')+'<span class="sgc">‹</span></button>';};
  a.openSheet('<h4>الإعدادات</h4><div class="setv">'+
    (a.GUEST?'':a.PARTNER?'<div class="sgh">نقطة</div><div class="sgl">'+row('roster','pp','c2','اللاعبين')+row('ptme','id','','أنت شريك','الخروج')+'</div>':'<div class="sgh">نقطة</div><div class="sgl">'+row('ident','id','','الهوية')+row('roster','pp','c2','اللاعبين')+row('groups','gr','','الجماعات')+(a.fmtName?row('fmt','play','c3','طريقة اللعب الحبي',a.fmtName):'')+row('tpl','msg','c2','الرسائل الجاهزة')+'</div>')+
    (a.GUEST&&!a.JOINED?'':'<div class="sgh">البيانات</div><div class="sgl">'+(a.GUEST?(a.JOINED?row('ptjoin','id','','معي كود شريك')+row('syleave','pp','c3','الخروج من البطولة المشتركة'):''):(a.SYNC&&!a.PARTNER?row('ptn','id','','الشريك والصلاحيات',a.PTN?'شغّال':'')+row('acct','gr','c2','ربط أجهزتي',a.ACCT?'مربوط':'جوال، تابلت، ماك')+row('syjoin','pp','c2','الانضمام بكود','تسجيل نتايج من جوالك'):'')+row('hide','eye','','إخفاء الجوالات والمبالغ',UX.HIDE?'مخفية':'ظاهرة')+row('demo','play','c3',a.DEMO?'الخروج من وضع التجربة':'وضع التجربة',a.DEMO?'شغّال':'بيانات وهمية'))+(a.db||a.GUEST||a.PARTNER?'':row('backup','dl','c4','تنزيل نسخة احتياطية')+'<label class="si"><span class="sgi c4">'+I.ul+'</span><span class="sgt">استرجاع نسخة</span><span class="sgc">‹</span><input type="file" id="restore" accept="application/json,.json"></label>')+'</div>')+
    '<div class="sgh">المظهر</div><div class="sgl"><button class="si" type="button" data-sx="theme" aria-expanded="false"><span class="sgi">'+I.pal+'</span><span class="sgt">الألوان والوضع الليلي</span><span class="sgc thch">⌄</span></button><div class="frm" id="thpick" hidden></div></div>'+
    (a.db||a.GUEST||a.PARTNER?'':'<p class="m">البيانات محفوظة على هذا الجهاز بس. خذ نسخة كل فترة، وقبل ما تغيّر الجوال.</p>')+
    (ph?'':'<p class="m">اختصارات: 1–4 الصفحات · N لاعب جديد · Enter احفظ الجولة · ← → بين الملاعب · Esc يقفل</p>')+
    '<div style="margin-top:14px"><button class="btn sec" data-close="1">إغلاق</button></div></div>');
  UX.themePicker($('#thpick'));}
$('#setBtn').onclick=setSheet;
sheet.addEventListener('click',function(e){var b=e.target.closest('[data-sx]');if(!b)return;var k=b.dataset.sx,a=A();
  if(k==='theme'){var tp=$('#thpick');tp.hidden=!tp.hidden;b.setAttribute('aria-expanded',String(!tp.hidden));$('.thch',b).textContent=tp.hidden?'⌄':'⌃';if(!tp.hidden)setTimeout(function(){tp.scrollIntoView({block:'nearest',behavior:'smooth'})},30);return;}
  if(k==='hide'){UX.toggleHide();$('.sgv',b).textContent=UX.HIDE?'مخفية':'ظاهرة';return;}
  if(k==='fmt'){a.fmtSheet();return;}
  if(k==='ident')a.identSheet();else if(k==='roster')a.rosterSheet();else if(k==='groups')a.groupSheet();
  else if(k==='tpl'){closeSheet();a.go('org','tpl');}else if(k==='demo')a.setDemo(!a.DEMO);else if(k==='syjoin')a.joinSheet();else if(k==='acct')a.acSheet();else if(k==='syleave')a.syLeave();else if(k==='ptn')a.ptSheet();else if(k==='ptme')a.ptMySheet();else if(k==='ptjoin')a.ptJoinSheet();else if(k==='backup'){a.backup();}});

/* ---------- اختصارات الكيبورد ---------- */
['play','board','hist','org'].forEach(function(t,i){UX.keys['Digit'+(i+1)]=function(){var b=$('#tabs [data-t='+t+']');if(b)b.click();};});
UX.keys.KeyN=function(){var v=$('.page:not([hidden])'),b=v&&($('.chip.nadd',v)||$('#addtile',v)||$('#rgaddtile',v));if(b)b.click();else A().go('org','reg');};
addEventListener('keydown',function(e){if(e.key==='Escape'&&bg.classList.contains('on')){e.preventDefault();closeSheet();}});
$$('#tabs [data-t]').forEach(function(b,i){var s=$('span',b);b.title=(s?s.textContent:'')+(i<4?' (اختصار '+(i+1)+')':'');});

/* ---------- التشغيل ---------- */
var g=UX.themeGet();UX.themeApply(g.t,g.m);document.body.classList.toggle('hideamt',UX.HIDE);
UX.onRender=function(){A().render();};UX.placeTabs();UX.netStatus();hdrState();syncSeg();X.after(A().tab);UX.segAll();
})();
