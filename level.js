/* صفحة أسئلة المستوى: 11 سؤال ← المحطة (مستوى تقريبي) ← 4 أجزاء أدق، وبعد كل جزء ينفتح شريط مهارته ← النتيجة.
   ما ينطلب من اللاعب شي ولا ينرسل شي لحاله. «نتشرف نلعب معك» رابط صغير: يكتب اسمه، وتنرسل أجوبته مشفرة لتطبيق المنظّم.
   S.i: ‎-1 البداية، 0 إلى N-1 الأسئلة. S.at: q سؤال، p خلّص جزء، r المحطة أو النتيجة، e اكتفى بالتقريبي، n العب مع نقطة، s صورة المشاركة
   ?b=كود: صندوق المنظّم. الرابط بدون كود يروح لصندوق نقطة الأساسي. لو الصندوق موقوف أو فشل الإرسال: نسخ الرسالة */
(function(){
var A=LVQ.ALL,NQ=LVQ.Q.length,N=A.length,app=document.getElementById('app'),KEY='nuqta-level3';
var CAT=A.findIndex(function(q){return q.k==='cat'}),STG=CAT+1;
var IG='https://ig.me/m/nuqtapadel',PG='https://www.instagram.com/nuqtapadel/';
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
/* اللغة: عربي ما لم يختار اللاعب الإنجليزي (ينحفظ على جهازه)، أو الرابط فيه ?lang=en. T تترجم نصوص levelq.js، وt نصوص هالصفحة */
var LK='nuqta-level-lang',en=false,qL=(/[?&]lang=(en|ar)(?:&|$)/.exec(location.search)||[])[1];
try{en=(qL||localStorage.getItem(LK))==='en'}catch(e){en=qL==='en'}
var T=function(x){return en&&LVEN[x]||x},t=function(ar,e){return en?e:ar};
var BOX=((/[?&]b=(\d{6})(?:&|$)/.exec(location.search)||[])[1])||'751162',fell='',busy=false;
var S={i:-1,at:'q',a:[],name:'',mix:{},hand:2,side:3,feel:''},lock=false,was=null,wide=false;
var read=function(k){try{var o=JSON.parse(localStorage.getItem(k)||'null');return o&&typeof o==='object'?o:null}catch(e){return null}};
/* من جاوب الأسئلة قبل التعديل: ننقل أجوبته للأسئلة الجديدة بأساميها، ويكمل الناقص بس. اللي جاوب أول نسخة يبقى له اسمه ورقم جهازه */
var o=read(KEY),o2=o?null:read('nuqta-level2'),old=o||o2||read('nuqta-level');
if(old){S.name=LVQ.cleanName(old.name);S.rid=/^[0-9a-f]{16}$/.test(old.rid)?old.rid:'';S.rn=String(old.rn||'')}
/* الضربات المتقدمة تنشال عن اللي مهاراته D أو D+ */
var pre=function(){for(var i=0;i<NQ;i++)if(!LVQ.okA(i,S.a[i]))return false;return true};
var skip=function(i){return i>=NQ&&LVQ.HARD.indexOf(A[i].k)>-1&&pre()&&!LVQ.isAdv(S.a)};
var good=function(i){return skip(i)||LVQ.okA(i,S.a[i])&&!(i===STG&&S.a[CAT]&&(S.a[CAT][0]===0)!==(S.a[i][0]===0))};
var have=function(n){for(var i=0;i<n;i++)if(!good(i))return false;return true};
var code=function(){return LVQ.code(S.a,S.hand,S.side,have(N))};
if(o2&&Array.isArray(o2.a))S.mig=true,LVQ.Q2.concat(LVQ.P2).forEach(function(q,j){var i=A.indexOf(q),x=o2.a[j];if(!Array.isArray(x))return;if(i>-1)S.a[i]=x;else if(q.k==='hand')S.hand=x[0];else if(q.k==='side')S.side=x[0]});
if(o&&Array.isArray(o.a)){S.a=o.a.slice(0,N);S.sent=String(o.sent||'');S.mig=!!o.mig;S.hand=[0,1].indexOf(o.hand)>-1?o.hand:2;S.side=[0,1,2].indexOf(o.side)>-1?o.side:3;S.feel=/^[hml]$/.test(o.feel)?o.feel:'';S.fc=/^[hml]$/.test(o.fc)?o.fc:'';
  if(o.mix&&typeof o.mix==='object')Object.keys(o.mix).forEach(function(k){var q=A[+k],x=o.mix[k];if(q&&q.mix&&Array.isArray(x)&&x.slice().sort().join()===q.o.map(function(_,j){return j}).join())S.mix[k]=x});
  if(Number.isInteger(o.i)&&o.i>=-1&&o.i<N&&have(Math.max(o.i,0)))S.i=o.i;
  if(have(NQ)){if(/^[rens]$/.test(o.at))S.at=o.at==='e'||o.at!=='r'&&!have(N)?'e':'r';if(o.at==='p'&&o.i>=NQ&&have(o.i+1))S.at='p'}}
/* الشكل تلقائي حسب الجهاز. زر الشمس والقمر يعكسه لهالزيارة بس (sessionStorage)، والفتحة الجاية ترجع تلقائي */
var mq=matchMedia('(prefers-color-scheme: dark)'),sun=document.getElementById('sun'),MK='nuqta-level-mode',pick='';
try{pick=sessionStorage.getItem(MK)||''}catch(e){}
var isDark=function(){return pick?pick==='dark':mq.matches};
var paint=function(){var h=document.documentElement,d=isDark();h.classList.toggle('light',pick==='light');h.classList.toggle('dark',pick==='dark');sun.classList.toggle('d',d);var c=d?t('الوضع الفاتح','Light mode'):t('الوضع الداكن','Dark mode');sun.setAttribute('aria-label',c);sun.title=c;document.querySelector('meta[name=theme-color]').content=d?'#10263B':'#ffffff'};
var lang=document.getElementById('lang');
var speak=function(){var h=document.documentElement;h.lang=en?'en':'ar';h.dir=en?'ltr':'rtl';document.title=t('نقطة · وش مستواك؟','Nuqta · What’s your level?');lang.textContent=en?'ع':'EN';lang.lang=en?'ar':'en';lang.setAttribute('aria-label',en?'العربية':'English');paint()};
lang.addEventListener('click',function(){var n=app.querySelector('input[name=n]'),v=n?n.value:'',y=scrollY;en=!en;try{localStorage.setItem(LK,en?'en':'ar')}catch(e){}speak();was=null;draw();n=app.querySelector('input[name=n]');if(n)n.value=v;scrollTo(0,y)});
speak();if(mq.addEventListener)mq.addEventListener('change',paint);
sun.addEventListener('click',function(){var d=!isDark();pick=d===mq.matches?'':d?'dark':'light';try{pick?sessionStorage.setItem(MK,pick):sessionStorage.removeItem(MK)}catch(e){}paint()});
/* عداد الرابط (LVQ.visit): وين وصل، ورأيه بالنتيجة. بدون اسم */
var seen=function(){LVQ.visit(BOX,['o'].concat(have(NQ)?['f']:[],[0,1,2,3].filter(function(p){return have(ends(p)+1)}).map(function(p){return'abcd'[p]}),S.sent?['s']:[],S.fc?[S.fc]:[],S.at==='s'?['w']:[]))};
var save=function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
var go=function(i,at,first){wide=false;S.i=i;S.at=at||'q';lock=false;save();draw();if(first||S.at!=='q')seen();if(!first){scrollTo(0,0);var h=app.querySelector('h1');if(h)h.focus({preventScroll:true})}};
var noTour=function(){return S.a[CAT]&&S.a[CAT][0]===0};
/* الأجزاء الأربعة. أسئلة النتايج (الفئة ووين وصل) تكمل جزء القرار، وسؤال «وين وصلت» ينحذف للي ما لعب بطولة */
var part=function(i){return i<NQ?-1:Math.min(A[i].g,3)};
var ends=function(p){for(var i=N-1;part(i)!==p;)i--;return i};
var stage=function(i){var L=[],p=part(i);for(var j=0;j<N;j++)if(part(j)===p&&!skip(j)&&!(j===STG&&noTour()))L.push(j);return{f:p<0?0:1,n:L.length,p:L.indexOf(i)+1}};
var step=function(i,d){do i+=d;while(i<N&&i>=0&&(skip(i)||i===STG&&noTour()));return i};
var next=function(){if(noTour())S.a[STG]=[0,0];if(S.mig&&have(NQ)){S.mig=false;return go(have(N)?N-1:NQ-1,'r')}var i=step(S.i,1);if(S.i<NQ&&i>=NQ||i>=N)return go(S.i,'r');if(part(i)!==part(S.i))return go(S.i,'p');go(i)};
var back=function(){if(S.at==='n'||S.at==='s')return go(S.i,have(N)?'r':'e');if(S.at==='p')return go(S.i);var i=step(S.i,-1);if(S.i>=NQ&&i<NQ)return go(NQ-1,'r');go(i)};
/* التقدم: ملعب من فوق، والكرة تمشي من جهتك لين الجهة الثانية. رقمها رقم السؤال */
var XY=function(p,n){var d=322*(p-.5)/n;return en?14+d:336-d};
function court(){var o=stage(S.i),n=o.n,p=o.p,x=XY(p,n),fine=o.f>0,m='',i;
  for(i=1;i<=n;i++)if(i!==p)m+='<circle class="'+(i<p?'dn':'td')+'" cx="'+XY(i,n)+'" cy="20" r="'+(i<p?3.6:2.6)+'"/>';
  var g=part(S.i),lines='<path class="nt" d="M175 0V40"/>';
  return'<div class="top"><button class="back" type="button" data-back>‹ '+t('رجوع','Back')+'</button>'+(fine?'<span class="cnt"><b>'+T(LVQ.G[g])+'</b> · '+(g+1)+t(' من ',' of ')+4+'</span>':'<span class="cnt"><b>'+p+'</b>'+t(' من ',' of ')+n+'</span>')+'</div>'+
  '<div class="court" role="progressbar" aria-label="'+t('السؤال ','Question ')+p+t(' من ',' of ')+n+'" aria-valuemin="1" aria-valuemax="'+n+'" aria-valuenow="'+p+'"><svg viewBox="0 0 350 40" aria-hidden="true"><rect class="pl" x="'+(en?0:x)+'" width="'+(en?x:350-x)+'" height="40"/><path class="bg" d="M52 0V40M298 0V40M52 20H298"/>'+lines+m+'<g class="mv" data-x="'+x+'"><circle class="bl" cx="0" cy="20" r="13"/><text x="0" y="25.5" text-anchor="middle">'+p+'</text></g></svg></div>'}
/* الكرة تتحرك من مكانها السابق */
function roll(){var g=app.querySelector('.mv');if(!g)return void(was=null);var x=+g.dataset.x,f=part(S.i),from=was&&was.f===f?was.x:x;g.style.transform='translateX('+from+'px)';was={f:f,x:x};if(from!==x){g.getBoundingClientRect();g.classList.add('go2')}g.style.transform='translateX('+x+'px)'}
var BALL='<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><path d="M9 9.5c9 7 9 22 0 29M39 9.5c-9 7-9 22 0 29"/></svg>';
/* k = m للجواب، s للسؤال الصغير */
function balls(k,n,zero){var on=Number.isInteger(n),b='';for(var i=1;i<=10;i++)b+='<button class="ball'+(on&&i<=n?' on':'')+'" type="button" data-'+k+'="'+i+'" aria-label="'+i+t(' من 10',' of 10')+'" aria-pressed="'+(n===i)+'">'+BALL+'</button>';
  return'<div class="num'+(on?'':' no')+'" aria-live="polite">'+(on?n:t('؟','?'))+'</div><div class="balls" role="group" aria-label="'+t('عدد الكرات من 10','Number of balls out of 10')+'">'+b+'</div><button class="zero" type="button" data-'+k+'="0" aria-pressed="'+(n===0)+'">'+esc(T(zero))+'</button>'}
function opts(k,o,sel,q){var L=o.map(function(_,j){return j});if(q&&q.mix)L=S.mix[S.i]||(S.mix[S.i]=shuffle(L));if(q&&'hide' in q)L=L.filter(function(j){return j!==q.hide});
  return'<div class="opts'+((q?q.two:o.length<4)?' two2':'')+(o.length===3&&!q?' three':'')+'" role="group">'+L.map(function(j){return'<button class="opt" type="button" data-'+k+'="'+j+'" aria-pressed="'+(sel===j)+'"><span>'+esc(T(o[j]))+(q&&q.d&&q.d[j]?'<small>'+esc(T(q.d[j]))+'</small>':'')+'</span>'+(q&&sel===j&&!wide&&q.f&&q.f(j)?'<u>'+t('غيّر','Change')+'</u>':'')+'</button>'}).join('')+'</div>'}
function shuffle(L){for(var i=L.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=L[i];L[i]=L[j];L[j]=t}return L}
function quiz(){var q=A[S.i],x=S.a[S.i]||[],m=x[0],f=Number.isInteger(m)&&q.f&&!wide?q.f(m):null,s=x[1]?x[1]-1:undefined;
  return court()+(f?'':LVA.html(q.k,m,en))+'<div class="q'+(f?' small':'')+'"><h1 tabindex="-1">'+esc(T(q.q))+'</h1>'+(q.h?'<p class="dim">'+esc(T(q.h))+'</p>':'')+(q.o?opts('m',q.o,m,q):balls('m',m,q.n))+
  (f?'<div class="fu"><b>'+esc(T(f.q))+'</b>'+(f.o?opts('s',f.o,s):balls('s',s,f.n))+'</div>':'')+'</div>'+
  (!q.o||f?'<button class="go nx" type="button" data-next'+(good(S.i)?'':' disabled')+'>'+t('التالي','Next')+'</button>':'')}
function draw(){
  if(S.at==='q'&&S.i<0){was=null;app.className='';app.innerHTML='<div class="start"><img src="icon-192.png" alt="نقطة" width="84" height="84"><h1 tabindex="-1">'+t('يا هلا ومرحبا، نعرف مستواك؟','What’s your level?')+'</h1><p>'+NQ+t(' سؤال سريعة، حوالي دقيقتين، ونقول لك مستواك بالبادل.',' quick questions, about two minutes, and you get your padel level.')+'</p><p class="dim sm">'+t('جاوب على لعبك الحالي، مو أحسن يوم لك.','Answer for how you play now, not your best day.')+'</p><button class="go" type="button" data-go>'+(S.a.length?t('كمّل','Continue'):t('ابدأ','Start'))+'</button></div>';return}
  app.className=S.at==='q'&&S.i>=0?'qz':'';
  if(S.at==='q'){app.innerHTML=quiz().replace('<div class="q','<div class="q new');roll();[S.i+1,S.i+2].forEach(function(j){var u=A[j]&&LVA.src(A[j].k);if(u)new Image().src=u});return}
  was=null;

  if(S.at==='p')return partDone();if(S.at==='n')return join();if(S.at==='s')return share();
  var a=code(),R=LVQ.calc(a),full=R.full;if(!full&&S.at==='r')return stop(R);result(a,R,full)}
var L=function(x){return'<bdi dir="ltr">'+x+'</bdi>'},CK='<svg class="ck" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/><path d="M14 25l7 7 13-15"/></svg>';
var TOP=function(b){return'<div class="top"><button class="back" type="button" data-back>‹ '+(b||t('رجوع','Back'))+'</button></div>'};
var hero=function(R){var l=LVQ.LV[R.i];return'<div class="hero"><div class="lvl">'+l+'</div><p>'+esc(T(LVQ.TX[l]))+'</p></div>'};
/* دواير الأجزاء. d = كم جزء خلص */
var steps=function(d){return'<ol class="steps">'+[0,1,2,3].map(function(i){return'<li class="'+(i<d?'ok':i===d?'on':'')+'">'+(i<d?CK:'<span>'+(i+1)+'</span>')+esc(T(LVQ.G[i]))+'</li>'}).join('')+'</ol>'};
/* أشرطة المهارات. up = المستوى الجاي (خاناته الناقصة متقطعة). v = null جزء ما انفتح */
function bars(B,up,flat){var n=6,V=B.map(function(b){return b[1]}).filter(function(v){return v!==null}),hi=Math.max.apply(0,V),lo=Math.min.apply(0,V);if(hi===lo)flat=true;
  return'<div class="bars"><div class="br hd" aria-hidden="true"><span></span>'+LVQ.LV.slice(0,n).map(function(x,i){return'<span'+(i===up?' class="up"':'')+'>'+L(x)+'</span>'}).join('')+'</div>'+B.map(function(b){var v=b[1],c='';if(v===null)return'<div class="br"><span class="nm off">'+esc(T(b[0]))+'</span><i class="lock"></i></div>';
    for(var i=0;i<n;i++)c+='<i class="'+(i<=v?'f'+(flat?'':v===hi?' hi':v===lo?' lo':''):i<=up?'to':'')+'"></i>';
    return'<div class="br" role="img" aria-label="'+esc(T(b[0]))+': '+LVQ.LV[v]+'"><span class="nm'+(!flat&&(v===hi||v===lo)?' b':'')+'">'+esc(T(b[0]))+'</span>'+c+'</div>'}).join('')+'</div>'}
/* المحطة: مستوى تقريبي، والأدق هو الزر الكبير */
function stop(R){var some=S.a[NQ]!==undefined;
  app.innerHTML='<div class="res"><p class="hey">'+t('تسلم على وقتك','Thanks for your time')+'</p><h1 tabindex="-1">'+t('مستواك حوالي','Your level is about')+'</h1>'+hero(R)+(R.best?'<div class="box"><span class="dim sm">'+t('أقوى شي عندك إلى الحين','Your strongest skill so far')+'</span><b>'+esc(T(R.best))+'</b></div>':'')+'<b class="big">'+t('كمّل وشوف وش يرفع مستواك','See what would raise your level')+'</b>'+steps(partsDone())+'<div class="end"><p class="dim sm mid">'+t('4 أجزاء قصيرة، حوالي 4 دقايق','4 short parts, about 4 minutes')+(R.i===4?t('. والمستويات الأعلى من ','. Levels above ')+L('C+')+t(' تطلع منها بس.',' only come from them.'):'')+'</p><button class="go" type="button" data-fine>'+(some?t('كمّل من وين وقفت','Continue where you stopped'):t('شوف مستواك الأدق','Get your accurate level'))+'</button><div class="links"><button class="alt" type="button" data-enough>'+t('أكتفي بالتقريبي','Keep this level')+'</button><button class="alt" type="button" data-edit="0">'+t('عدّل أجوبتي','Edit my answers')+'</button></div></div></div>'}
var partsDone=function(){for(var p=0;p<4;p++)if(!have(ends(p)+1))return p;return 4};
/* خلّص جزء: شريط مهارته ينفتح، والباقي مقفول لين يخلصه */
function partDone(){var p=part(S.i),V=LVQ.partBars(S.a,p+1);
  app.innerHTML=TOP()+'<div class="res pt"><h1 tabindex="-1">'+[t('بداية طيبة','Good start'),t('الله يعينك، باقي النص','Halfway there'),t('ما بقى إلا القليل','Almost done')][p]+'</h1>'+steps(p+1)+'<div class="box">'+bars(LVQ.G.slice(0,4).map(function(g,i){return[g,i<=p?V[i]:null]}),-1,true)+'</div><p class="dim">'+t('كل جزء تخلّصه يفتح لك شريط مهارته.','Each part you finish opens its skill bar.')+'</p><div class="end"><p class="dim sm mid">'+[t('باقي 3 أجزاء','3 parts left'),t('باقي جزئين','2 parts left'),t('باقي جزء واحد','1 part left')][p]+'</p><button class="go" type="button" data-part>'+t('التالي: ','Next: ')+esc(T(LVQ.G[p+1]))+'</button></div></div>'}
function result(a,R,full){var up=LVQ.LV[R.i+1],done=S.sent===sig(),MSG='<div class="msg" id="msg">'+esc(LVQ.message(S.name,a))+'</div>';
  var way=done?'<div class="sent" role="status">'+CK+'<div><b>'+t('تشرّفنا يا ','Thanks, ')+esc(S.name)+'</b><p>'+t('البطولات ننزّلها بستوري ','We post tournaments on our story: ')+'<a href="'+PG+'" rel="noopener">'+L('@nuqtapadel')+'</a>'+t('، خلّك قريب.','')+'</p></div></div>':
    busy?'<button class="go two" type="button" disabled>'+t('يرسل…','Sending…')+'</button>':
    fell?(fell==='off'?'<p role="alert">'+t('الإرسال من هنا متوقف حاليًا. انسخ الرسالة وأرسلها لنا في الإنستقرام.','Sending from here is paused. Copy the message and send it to us on Instagram.')+'</p>':'<p role="alert">'+t('المعذرة، ما انرسلت. جرّب مرة ثانية، أو انسخ الرسالة وأرسلها لنا في الإنستقرام.','Sorry, it wasn’t sent. Try again, or copy the message and send it to us on Instagram.')+'</p><button class="go" type="button" data-post>'+t('أرسل مرة ثانية','Send again')+'</button>')+MSG+'<div><button class="go'+(fell==='net'?' two':'')+'" type="button" data-send>'+t('انسخ الرسالة','Copy the message')+'</button><p class="st sm" role="status" id="st"></p></div>':'';
  var note=R.need?(en?'Your shots are above '+L('C+')+', but '+L('B')+' and up needs results in open tournaments.':'ضرباتك أعلى من '+L('C+')+'، بس '+L('B')+' وفوق يحتاج نتايج في البطولات المفتوحة.'):R.low?t('ضرباتك أعلى من كذا، ومستواك يرتفع مع اللعب والبطولات.','Your shots are above this. Your level goes up as you play more and enter tournaments.'):'';
  var tip=(R.best?'<div><dt>'+t('أقوى شي عندك','Your strongest skill')+'</dt><dd>'+esc(T(R.best))+'</dd></div>':'')+(R.work.length?'<div><dt>'+(up&&!note?t('عشان توصل ','To reach ')+L(up):t('اشتغل على','Work on'))+'</dt><dd>'+R.work.map(T).map(esc).join(t('، ',', '))+'</dd></div>':'')+(R.fit?'<div><dt>'+t('اللياقة','Fitness')+'</dt><dd>'+t('نزّلت مستواك درجة','Lowered your level by one step')+'</dd></div>':'');
  app.innerHTML='<div class="res"><h1 tabindex="-1">'+(full?t('مستواك','Your level'):t('مستواك التقريبي','Your approximate level'))+'</h1>'+hero(R)+'<div class="box">'+bars(R.bars,Math.min(R.i+1,5))+(tip?'<dl class="tip">'+tip+'</dl>':'')+'</div>'+(note?'<p class="dim sm">'+note+'</p>':'')+
    '<div class="feel" role="group" aria-label="'+t('أنصفناك؟','Does this look right?')+'"><b>'+t('أنصفناك؟','Does this look right?')+'</b><div>'+[['h',t('أعلى','Higher')],['m',t('مضبوط','Correct')],['l',t('أقل','Lower')]].map(function(x){return'<button type="button" data-feel="'+x[0]+'" aria-pressed="'+(S.feel===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>'+way+
    '<div class="end"><p class="dim sm mid">'+t('مستوى نقطة، مو تصنيف الاتحاد.','A Nuqta level, not a federation ranking.')+'</p>'+(full?'':'<button class="go two" type="button" data-fine>'+t('شوف مستواك الأدق','Get your accurate level')+'</button>')+'<button class="go" type="button" data-share>'+t('شارك مستواك','Share your level')+'</button>'+
    (done||busy||fell?'':S.sent&&S.name?'<button class="alt" type="button" data-post>'+t('حدّث مستواي عندكم','Update my level with you')+'</button>':'<button class="alt join" type="button" data-reg>'+t('نتشرف نلعب معك','Join us')+' <span aria-hidden="true">'+t('‹','›')+'</span></button>')+
    (full?'<div class="edits"><button type="button" data-edit="0">'+t('عدّل أجوبة المبدئي','Edit first answers')+'</button><button type="button" data-edit="'+NQ+'">'+t('عدّل أجوبة الأدق','Edit detailed answers')+'</button></div>':'<button class="alt" type="button" data-edit="0">'+t('عدّل أجوبتي','Edit my answers')+'</button>')+'</div></div>'}
/* تنفتح للي ضغط «نتشرف نلعب معك» بس. اليد والجهة اختيارية */
function join(){var seg=function(k,h,o){return'<div class="pick" role="group" aria-label="'+h+'"><span>'+h+'</span><div>'+o.map(function(x,i){return'<button type="button" data-pick="'+k+'" data-v="'+i+'" aria-pressed="'+(S[k]===i)+'">'+x+'</button>'}).join('')+'</div></div>'},R=LVQ.calc(code());
  app.innerHTML=TOP(t('رجوع لنتيجتي','Back to my level'))+'<div class="res pt"><h1 tabindex="-1">'+t('العب مع نقطة','Play with us')+'</h1><div class="box row"><div class="lvl sml">'+LVQ.LV[R.i]+'</div><p>'+t('مستواك وأجوبتك تنرسل مع اسمك، عشان نحطك مع ناس قريبين منك.','We get your level and answers with your name, to match you with people close to your level.')+'</p></div><form><label for="nm">'+t('اسمك الكريم','Your name')+'</label><input id="nm" name="n" maxlength="30" autocomplete="name" enterkeyhint="done" value="'+esc(S.name)+'">'+
  seg('hand',t('بأي يد تلعب؟','Which hand do you play with?'),[t('اليمين','Right'),t('اليسار','Left')])+seg('side',t('أي جهة تفضّل؟','Which side do you prefer?'),[t('اليمين','Right'),t('اليسار','Left'),t('عادي','Either')])+'<p class="dim sm mid">'+t('يشوفها منظّم نقطة بس.','Only the Nuqta organiser sees this.')+'</p><button class="go">'+t('ضيفوني','Add me')+'</button></form></div>'}
/* صورة الستوري: ترسم في الجوال وما تنرسل لنا */
var PIC={'الإرسال':'serve','الزجاج':'glass','الفولي':'net','الشبكة':'net','لوب عليك':'over','اللوب':'lob','من ورا':'ground','القرار':'afterlob','الثبات':'return'};
function paintCard(R){var c=document.createElement('canvas'),x=c.getContext('2d'),W=1080,F='"Thmanyah Sans",system-ui,sans-serif',l='\u2066'+LVQ.LV[R.i]+'\u2069',im=new Image(),X=en?84:W-84,best=R.best?T(R.best):'';c.width=W;c.height=1920;
  var tx=function(s,y,z,col,w){x.font=(w||400)+' '+z+'px '+F;while(x.measureText(s).width>W-168&&z>20){z-=4;x.font=(w||400)+' '+z+'px '+F}x.fillStyle=col;x.fillText(s,X,y)};
  return Promise.all([document.fonts.load('700 60px "Thmanyah Sans"','نقطة'),document.fonts.load('400 60px "Thmanyah Sans"','نقطة'),new Promise(function(ok){im.onload=im.onerror=ok;im.src='pics/'+(PIC[R.best]||'net')+'.svg'})]).then(function(){
    x.fillStyle='#10263B';x.fillRect(0,0,W,1920);x.direction=en?'ltr':'rtl';x.textAlign=en?'left':'right';x.textBaseline='alphabetic';
    var rr=function(a,b,w,h,q){x.beginPath();x.moveTo(a+q,b);x.arcTo(a+w,b,a+w,b+h,q);x.arcTo(a+w,b+h,a,b+h,q);x.arcTo(a,b+h,a,b,q);x.arcTo(a,b,a+w,b,q);x.closePath()},k=.8,lx=en?84:W-84-96;
    rr(lx,230,96,96,22);x.fillStyle='#F6F1E7';x.fill();x.strokeStyle='#10263B';x.lineWidth=4;rr(lx+18*k,230+18*k,84*k,84*k,8);x.stroke();x.beginPath();x.moveTo(lx+48,230+18*k);x.lineTo(lx+48,230+102*k);x.stroke();x.beginPath();x.arc(lx+48,278,12,0,7);x.fillStyle='#CDEB4B';x.fill();x.lineWidth=2.4;x.stroke();
    x.font='700 52px '+F;x.fillStyle='#F6F1E7';x.fillText(t('نقطة','Nuqta'),en?204:W-204,296);
    x.save();rr(84,410,912,521,48);x.clip();x.fillStyle='#A9C3EA';x.fillRect(84,410,912,521);if(im.naturalWidth)x.drawImage(im,84,410,912,521);x.restore();
    if(best){tx(t('أقوى شي عندي بالبادل','My strongest skill in padel'),1050,46,'#B4C2D0');tx(best,1270,200,'#CDEB4B',700);tx(t('ومستواي ','My level: ')+l+(R.full?'':t(' تقريبًا',' (approx.)')),1400,56,'#F6F1E7')}
    else{tx(t('مستواي بالبادل','My padel level'),1050,56,'#B4C2D0');tx(l,1340,300,'#CDEB4B',700)}
    x.strokeStyle='#3A5573';x.lineWidth=3;x.beginPath();x.moveTo(84,1490);x.lineTo(W-84,1490);x.stroke();
    tx(t('وأنت، وش أقوى شي عندك؟','What’s your strongest skill?'),1580,56,'#F6F1E7',700);tx('\u2066nuqtapadel.github.io/level\u2069',1645,40,'#CDEB4B');
    return c})}
var shot=null;
function share(){var R=LVQ.calc(code()),id=shot={};app.innerHTML=TOP(t('رجوع لنتيجتي','Back to my level'))+'<div class="res pt"><h1 tabindex="-1">'+t('شارك مستواك','Share your level')+'</h1><div class="card" id="card"></div><div class="end"><button class="go" type="button" data-give disabled>'+t('شارك الصورة','Share the picture')+'</button><p class="dim sm mid" role="status" id="st">'+t('أو اضغط مطوّل على الصورة واحفظها.','Or press and hold the picture to save it.')+'</p></div></div>';
  paintCard(R).then(function(c){if(shot!==id)return;var g=new Image();g.alt=t('صورة مستواك للستوري','Your level picture for a story');g.src=c.toDataURL('image/png');var d=document.getElementById('card');if(!d)return;d.appendChild(g);c.toBlob(function(b){if(shot!==id)return;try{id.f=new File([b],'nuqta-level.png',{type:'image/png'})}catch(e){}id.u=g.src;var z=app.querySelector('[data-give]');if(z)z.disabled=false},'image/png')}).catch(function(){var z=document.getElementById('st');if(z)z.textContent=t('المعذرة، ما قدرنا نجهز الصورة. خذ لقطة شاشة لنتيجتك.','Sorry, we couldn’t make the picture. Take a screenshot of your level.')})}
/* مشاركة الجوال لو يدعم الصور، وإلا تنزيل. متصفح الإنستقرام ممكن ما يدعم الثنتين، فالضغط المطوّل مكتوب دائمًا */
function give(){var d=shot;if(!d||!d.u)return;var save=function(){var a=document.createElement('a');a.href=d.u;a.download='nuqta-level.png';a.click()};
  if(d.f&&navigator.canShare&&navigator.canShare({files:[d.f]}))navigator.share({files:[d.f]}).catch(function(e){if(e.name!=='AbortError')save()});else save()}
function sig(){return BOX+'|'+code()+'|'+S.name}
/* كل إرسال ياخذ خانة جديدة (القواعد تمنع تغيير خانة موجودة)، والمنظّم يشوف آخر إرسال من نفس الجهاز ونفس الاسم */
function post(){if(!S.rid||S.rn!==S.name){S.rid=LVQ.hex16();S.rn=S.name;save()}
  var ab=new AbortController(),t=setTimeout(function(){ab.abort()},12000),s0=sig(),U=LVQ.base()+BOX,rq=function(u,o){o=o||{};o.signal=ab.signal;o.cache='no-store';return fetch(u,o).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})};
  return rq(U+'?mask.fieldPaths=s&mask.fieldPaths=k').then(function(d){if(d.fields.s.stringValue==='off')throw new Error('off');var id='r'+LVQ.hex16();
    return LVQ.seal(d.fields.k.stringValue,id,{name:S.name,a:code(),t:Date.now(),i:S.rid}).then(function(x){var f={};f[id]={stringValue:x};return rq(U+'?updateMask.fieldPaths=g.'+id+'&mask.fieldPaths=s&currentDocument.exists=true',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{g:{mapValue:{fields:f}}}})})})})
    .then(function(){S.sent=s0;save();ping();seen();return''},function(e){return/^(off|400|403|404|413|429)$/.test(e.message)?'off':'net'}).then(function(y){clearTimeout(t);return y})}
/* ينبّه مرسل الإشعارات إن فيه طلب جديد: بدون أي بيانات، وفشله ما يأثر على الإرسال */
function ping(){var u=LVQ.pushUrl();if(u)try{fetch(u,{method:'POST',mode:'no-cors',keepalive:true,body:'{"a":"ping"}'}).catch(function(){})}catch(e){}}
function copy(t){var old=function(){var x=document.createElement('textarea'),r=false;x.value=t;x.setAttribute('readonly','');document.body.appendChild(x);x.select();x.setSelectionRange(0,t.length);try{r=document.execCommand('copy')}catch(e){}x.remove();return r};
  if(!navigator.clipboard||!navigator.clipboard.writeText)return Promise.resolve(old());
  return navigator.clipboard.writeText(t).then(function(){return true},old)}
function send(){if(S.sent===sig()||busy)return;fell='';busy=true;lock=true;draw();post().then(function(y){busy=false;lock=false;fell=y;draw();var z=app.querySelector('.sent,[role=alert]');if(z)z.scrollIntoView({block:'nearest'})})}
/* جواب: k = m أو s. الأزرار تمشي لحالها إذا اكتمل الجواب، والكرات تحتاج «التالي» لأنها تتعدل */
function answer(k,v){var q=A[S.i],x=S.a[S.i]||[],f;fell='';
  /* ضغط على جوابه وهو تحت السؤال الصغير: نرجّع كل الخيارات */
  if(k==='m'&&q.o&&q.f&&q.f(v)&&x[0]===v&&!wide){wide=true;app.innerHTML=quiz();roll();var z=app.querySelector('[data-m="'+v+'"]');if(z)z.focus({preventScroll:true});return}
  wide=false;
  if(k==='m'){var of=Number.isInteger(x[0])&&q.f?q.f(x[0]):null;f=q.f?q.f(v):null;S.a[S.i]=[v,f&&of&&f.q===of.q?x[1]:0]}else{f=q.f(x[0]);S.a[S.i]=[x[0],v+1]}
  save();var y=scrollY;app.innerHTML=quiz();roll();scrollTo(0,y);var b=app.querySelector('[data-'+k+'="'+v+'"]');if(b)b.focus({preventScroll:true});
  var auto=good(S.i)&&(k==='m'?!!q.o&&!f:!!f.o);if(auto){lock=true;setTimeout(next,LVA.live[q.k]?550:200)}
  else if(k==='m'&&f){/* السؤال الصغير لازم يبان فوق زر «التالي» الثابت */var u=app.querySelector('.fu');if(u&&u.getBoundingClientRect().bottom>innerHeight-92)u.scrollIntoView({block:'end',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}}
app.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||lock)return;var d=b.dataset,msg=function(){return LVQ.message(S.name,code())};
  if('go' in d){var i=0;while(i<NQ-1&&good(i))i++;return go(i)}
  if('back' in d)return back();
  if('edit' in d){fell='';return go(+d.edit)}
  if('fine' in d){var j=step(NQ-1,1);while(good(j)&&step(j,1)<N)j=step(j,1);return go(j)}
  if('enough' in d)return go(S.i,'e');
  if('part' in d)return go(step(S.i,1));
  if('reg' in d)return go(S.i,'n');
  if('share' in d)return go(S.i,'s');
  if('give' in d)return give();
  if('pick' in d){S[d.pick]=S[d.pick]===+d.v?(d.pick==='hand'?2:3):+d.v;save();b.parentNode.querySelectorAll('button').forEach(function(z){z.setAttribute('aria-pressed',S[d.pick]===+z.dataset.v)});return}
  if('feel' in d){S.feel=d.feel;S.fc=S.fc||d.feel;save();seen();b.parentNode.querySelectorAll('button').forEach(function(z){z.setAttribute('aria-pressed',z===b)});return}
  if('next' in d)return next();
  if(d.m)return answer('m',+d.m);
  if(d.s)return answer('s',+d.s);
  if('post' in d)return send();
  if('send' in d){copy(msg()).then(function(y){var st=document.getElementById('st');if(!st)return;
    if(!y){st.textContent=t('ما قدرنا ننسخها. اضغط مطوّل على الرسالة وانسخها، ثم أرسلها لنا.','We couldn’t copy it. Press and hold the message, copy it, then send it to us.');return}
    st.innerHTML=en?'<b>Copied.</b> Go back to your chat with Nuqta and paste it.<br>No chat yet? <a href="'+IG+'" rel="noopener">Open Nuqta</a> and tap “Message”.':'<b>تم النسخ.</b> ارجع لمحادثة نقطة والصقها.<br>ما عندك محادثة؟ <a href="'+IG+'" rel="noopener">افتح حساب نقطة</a> واضغط «مراسلة».'})}});
/* رسمة ما نزلت (بدون نت): نشيل مكانها، والسؤال يكفي لحاله */
app.addEventListener('error',function(e){var p=e.target.closest&&e.target.closest('.pic');if(p)p.remove()},true);
app.addEventListener('submit',function(e){e.preventDefault();var n=LVQ.cleanName(e.target.n.value);if(!n){e.target.n.focus();return}S.name=n;go(S.i,have(N)?'r':'e');send()});
go(S.i,S.at,true);
})();
