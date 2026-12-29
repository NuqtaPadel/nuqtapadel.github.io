/* صفحة أسئلة المستوى: 11 سؤال مبدئي ← المستوى ← 17 سؤال أدق (اختياري) ← المستوى الأدق. ما ينرسل شي لحاله.
   اللي يبي يسجل يضغط «أرسل بياناتي»، يكتب اسمه، وتنرسل أجوبته مشفرة لتطبيق المنظّم.
   S.i: ‎-1 البداية، 0 إلى N-1 الأسئلة. S.at: q سؤال، r النتيجة، n الاسم
   ?b=كود: صندوق المنظّم. الرابط بدون كود يروح لصندوق نقطة الأساسي. لو الصندوق موقوف أو فشل الإرسال: نسخ الرسالة */
(function(){
var A=LVQ.ALL,NQ=LVQ.Q.length,N=A.length,app=document.getElementById('app'),KEY='nuqta-level2';
var CAT=A.findIndex(function(q){return q.k==='cat'}),STG=CAT+1;
var IG='https://ig.me/m/nuqtapadel';
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
/* اللغة: عربي ما لم يختار اللاعب الإنجليزي (ينحفظ على جهازه)، أو الرابط فيه ?lang=en. T تترجم نصوص levelq.js، وt نصوص هالصفحة */
var LK='nuqta-level-lang',en=false,qL=(/[?&]lang=(en|ar)(?:&|$)/.exec(location.search)||[])[1];
try{en=(qL||localStorage.getItem(LK))==='en'}catch(e){en=qL==='en'}
var T=function(x){return en&&LVEN[x]||x},t=function(ar,e){return en?e:ar};
var BOX=((/[?&]b=(\d{6})(?:&|$)/.exec(location.search)||[])[1])||'751162',fell='',busy=false;
var S={i:-1,at:'q',a:[],name:'',mix:{}},lock=false,was=null,wide=false;
var read=function(k){try{var o=JSON.parse(localStorage.getItem(k)||'null');return o&&typeof o==='object'?o:null}catch(e){return null}};
/* من جاوب الأسئلة القديمة يبقى له اسمه ورقم جهازه بس، والأجوبة يعيدها */
var o=read(KEY),old=o||read('nuqta-level');
if(old){S.name=LVQ.cleanName(old.name);S.rid=/^[0-9a-f]{16}$/.test(old.rid)?old.rid:'';S.rn=String(old.rn||'')}
var good=function(i){return LVQ.okA(i,S.a[i])&&!(i===STG&&S.a[CAT]&&(S.a[CAT][0]===0)!==(S.a[i][0]===0))};
var have=function(n){for(var i=0;i<n;i++)if(!good(i))return false;return true};
var code=function(){return LVQ.pack(S.a.slice(0,have(N)?N:NQ))};
if(o&&Array.isArray(o.a)){S.a=o.a.slice(0,N);S.sent=String(o.sent||'');
  if(o.mix&&typeof o.mix==='object')Object.keys(o.mix).forEach(function(k){var q=A[+k],x=o.mix[k];if(q&&q.mix&&Array.isArray(x)&&x.slice().sort().join()===q.o.map(function(_,j){return j}).join())S.mix[k]=x});
  if(Number.isInteger(o.i)&&o.i>=-1&&o.i<N&&have(Math.max(o.i,0)))S.i=o.i;
  if((o.at==='r'||o.at==='n')&&have(NQ))S.at='r';
  if(o.i===N&&have(N)){S.i=N-1;S.at='r'}} /* كان واقف على سؤال انحذف */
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
/* عداد الرابط (LVQ.visit): فتح، كمّل المبدئي، أرسل. بدون اسم */
var seen=function(){LVQ.visit(BOX,['o'].concat(have(NQ)?['f']:[],S.sent?['s']:[]))};
var save=function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
var go=function(i,at,first){wide=false;S.i=i;S.at=at||'q';lock=false;save();draw();if(first||S.at==='r')seen();if(!first){scrollTo(0,0);var h=app.querySelector('h1');if(h)h.focus({preventScroll:true})}};
var noTour=function(){return S.a[CAT]&&S.a[CAT][0]===0};
/* مرحلة السؤال: من أي رقم تبدأ، وكم فيها. سؤال «وين وصلت» ينحذف للي ما لعب بطولة */
var stage=function(i){return i<NQ?{f:0,n:NQ,p:i+1}:{f:NQ,n:N-NQ-(noTour()?1:0),p:i-NQ+1-(noTour()&&i>STG?1:0)}};
var next=function(){var i=S.i+1;if(i===STG&&noTour()){S.a[STG]=[0,0];i++}if(i===NQ||i>=N)return go(S.i,'r');go(i)};
var back=function(){if(S.at==='n')return go(S.i,'r');if(S.i===NQ)return go(NQ-1,'r');go(S.i-1===STG&&noTour()?S.i-2:S.i-1)};
/* التقدم: ملعب من فوق، والكرة تمشي من جهتك لين الجهة الثانية. رقمها رقم السؤال */
var XY=function(p,n){var d=322*(p-.5)/n;return en?14+d:336-d};
function court(){var o=stage(S.i),n=o.n,p=o.p,x=XY(p,n),fine=o.f>0,m='',c=0,i;
  for(i=1;i<=n;i++)if(i!==p)m+='<circle class="'+(i<p?'dn':'td')+'" cx="'+XY(i,n)+'" cy="20" r="'+(i<p?3.6:2.6)+'"/>';
  var g=fine?A[S.i].g:0,lines='';
  if(fine){for(i=0;i<LVQ.G.length-1;i++){c+=A.filter(function(q,j){return j>=NQ&&q.g===i}).length;lines+='<path class="ln" d="M'+(en?14+322*c/n:336-322*c/n)+' 11V29"/>'}}
  else lines='<path class="nt" d="M175 0V40"/>';
  return'<div class="top"><button class="back" type="button" data-back>‹ '+t('رجوع','Back')+'</button>'+(fine?'<span class="cnt"><b>'+T(LVQ.G[g])+'</b> · '+(g+1)+t(' من ',' of ')+LVQ.G.length+'</span>':'<span class="cnt"><b>'+p+'</b>'+t(' من ',' of ')+n+'</span>')+'</div>'+
  '<div class="court" role="progressbar" aria-label="'+t('السؤال ','Question ')+p+t(' من ',' of ')+n+'" aria-valuemin="1" aria-valuemax="'+n+'" aria-valuenow="'+p+'"><svg viewBox="0 0 350 40" aria-hidden="true"><rect class="pl" x="'+(en?0:x)+'" width="'+(en?x:350-x)+'" height="40"/><path class="bg" d="M52 0V40M298 0V40M52 20H298"/>'+lines+m+'<g class="mv" data-x="'+x+'"><circle class="bl" cx="0" cy="20" r="13"/><text x="0" y="25.5" text-anchor="middle">'+p+'</text></g></svg></div>'}
/* الكرة تتحرك من مكانها السابق */
function roll(){var g=app.querySelector('.mv');if(!g)return void(was=null);var x=+g.dataset.x,f=S.i<NQ?'q':'p',from=was&&was.f===f?was.x:x;g.style.transform='translateX('+from+'px)';was={f:f,x:x};if(from!==x){g.getBoundingClientRect();g.classList.add('go2')}g.style.transform='translateX('+x+'px)'}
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
  if(S.at==='q'&&S.i<0){was=null;app.className='';app.innerHTML='<div class="start"><img src="icon-192.png" alt="نقطة" width="84" height="84"><h1 tabindex="-1">'+t('وش مستواك؟','What’s your level?')+'</h1><p>'+NQ+t(' سؤال بالضغط، تاخذ حوالي دقيقتين، ويطلع لك مستواك المبدئي. وبعدها تقدر تكمل لتقييم أدق.',' quick questions, about two minutes, and you get your first level. After that you can go on to a more accurate one.')+'</p><p class="dim sm">'+t('جاوب على لعبك الحالي، مو أحسن يوم لك. كذا تلعب مع ناس قريبين منك.','Answer for how you play now, not your best day. That way you play with people close to your level.')+'</p><button class="go" type="button" data-go>'+(S.a.length?t('كمّل','Continue'):t('ابدأ','Start'))+'</button></div>';return}
  app.className=S.at==='q'&&S.i>=0?'qz':'';
  if(S.at==='q'){app.innerHTML=quiz().replace('<div class="q','<div class="q new');roll();[S.i+1,S.i+2].forEach(function(j){var u=A[j]&&LVA.src(A[j].k);if(u)new Image().src=u});return}
  was=null;
  if(S.at==='n'){app.innerHTML='<div class="top"><button class="back" type="button" data-back>‹ '+t('رجوع','Back')+'</button></div><div class="q"><h1 tabindex="-1">'+t('وش اسمك؟','What’s your name?')+'</h1><p class="dim">'+t('الاسم اللي يعرفونك فيه في الملعب. يوصلنا اسمك ومستواك وأجوبتك بس.','The name people know you by on court. We only get your name, level and answers.')+'</p><form><input name="n" maxlength="30" autocomplete="name" enterkeyhint="done" aria-label="'+t('اسمك','Your name')+'" placeholder="'+t('اسمك','Your name')+'" value="'+esc(S.name)+'"><button class="go">'+t('أرسل','Send')+'</button></form></div>';return}
  var a=code(),R=LVQ.calc(a),l=LVQ.LV[R.i],full=R.full,up=LVQ.LV[R.i+1],done=S.sent===sig(),MSG='<div class="msg" id="msg">'+esc(LVQ.message(S.name,a))+'</div>',ACC=function(u,b,h){return'<a class="ig" href="'+u+'" rel="noopener"><img src="icon-192.png" alt="" width="52" height="52"><span><b>'+b+'</b><span>'+h+'</span></span><i aria-hidden="true">'+t('‹','›')+'</i></a>'},AT='<bdi dir="ltr">@nuqtapadel</bdi>',L=function(x){return'<bdi dir="ltr">'+x+'</bdi>'};
  var way=done?'<div class="sent" role="status"><b>'+t('وصلتنا أجوبتك.','We got your answers.')+'</b><p>'+t('باقي تراسلنا في الإنستقرام ونكمل معك التسجيل. الإرسال لحاله ما يحجز المقعد.','Now message us on Instagram to finish signing up. Sending your answers alone doesn’t save you a spot.')+'</p></div>'+ACC(IG,t('راسلنا في الإنستقرام','Message us on Instagram'),AT):
    busy?'<button class="go" type="button" disabled>'+t('يرسل…','Sending…')+'</button>':!fell?'<div class="ask"><b>'+t('تبي تلعب معنا؟','Want to play with us?')+'</b><p>'+t('أرسل لنا مستواك ونعرف البطولة اللي تناسبك. ما عليك إلا اسمك.','Send us your level and we’ll find the right tournament for you. We only need your name.')+'</p><button class="go" type="button" data-reg>'+t('أرسل بياناتي','Send my details')+'</button></div>'+ACC('https://www.instagram.com/nuqtapadel/',t('نقطة في الإنستقرام','Nuqta on Instagram'),AT):
    (fell==='off'?'<p role="alert">'+t('الإرسال من هنا متوقف حاليًا. انسخ الرسالة وأرسلها لنا في الإنستقرام.','Sending from here is paused. Copy the message and send it to us on Instagram.')+'</p>':'<p role="alert">'+t('ما انرسلت. تأكد من النت وجرّب مرة ثانية، أو انسخ الرسالة وأرسلها لنا في الإنستقرام.','It wasn’t sent. Check your connection and try again, or copy the message and send it to us on Instagram.')+'</p><button class="go" type="button" data-post>'+t('أرسل مرة ثانية','Send again')+'</button>')+MSG+'<div><button class="go'+(fell==='net'?' two':'')+'" type="button" data-send>'+t('انسخ الرسالة','Copy the message')+'</button><p class="st sm" role="status" id="st"></p></div>';
  /* المبدئي: دعوة للأدق. الأدق: أقوى شي عنده، وشنو يشتغل عليه */
  var more=full?'<dl class="tip">'+(R.best?'<div><dt>'+t('أقوى شي عندك','Your strongest area')+'</dt><dd>'+esc(T(R.best))+'</dd></div>':'')+(R.work.length?'<div><dt>'+(up?t('عشان توصل ','To reach ')+L(up):t('اشتغل على','Work on'))+'</dt><dd>'+R.work.map(T).map(esc).join(t('، ',', '))+'</dd></div>':'')+(R.fit?'<div><dt>'+t('اللياقة','Fitness')+'</dt><dd>'+t('نزّلت مستواك درجة','Lowered your level by one step')+'</dd></div>':'')+'</dl>'+(R.need?'<p class="dim sm">'+(en?'Your shots are above '+L('C+')+', but '+L('B')+' and up needs results in open tournaments.':'ضرباتك أعلى من '+L('C+')+'، بس '+L('B')+' وفوق يحتاج نتايج في البطولات المفتوحة.')+'</p>':''):
    '<div class="ask fine"><b>'+t('كمّل لتقييم أدق','Go on to a more accurate level')+'</b><p>'+(N-NQ)+t(' سؤال، حوالي 4 دقايق. تعرف أقوى شي عندك وعلى وش تشتغل.',' questions, about 4 minutes. You’ll see your strongest area and what to work on.')+(LVQ.LV.indexOf(l)===4?(en?' Levels above '+L('C+')+' only come from this part.':' والمستويات الأعلى من '+L('C+')+' تطلع منه بس.'):'')+'</p><button class="go two" type="button" data-fine>'+(S.a[NQ]?t('كمّل من وين وقفت','Continue where you stopped'):t('ابدأ التقييم الأدق','Start the accurate level'))+'</button></div>';
  app.innerHTML='<div class="res"><h1 tabindex="-1">'+(full?t('مستواك','Your level'):t('تقييمك المبدئي','Your first level'))+'</h1><div class="lvl">'+l+'</div><ol class="scale" aria-hidden="true">'+LVQ.LV.map(function(x){return'<li'+(x===l?' class="on"':'')+'><bdi dir="ltr">'+x+'</bdi></li>'}).join('')+'</ol><p>'+esc(T(LVQ.TX[l]))+'</p>'+more+way+(full?'<div class="edits"><button type="button" data-edit="0">'+t('عدّل أجوبة المبدئي','Edit first answers')+'</button><button type="button" data-edit="'+NQ+'">'+t('عدّل أجوبة الأدق','Edit detailed answers')+'</button></div>':'<button class="alt" type="button" data-edit="0">'+t('عدّل أجوبتي','Edit my answers')+'</button>')+'</div>'}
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
function send(){if(S.sent===sig())return;fell='';busy=true;lock=true;draw();post().then(function(y){busy=false;lock=false;fell=y;draw();var z=app.querySelector('.sent,[role=alert]');if(z)z.scrollIntoView({block:'nearest'})})}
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
  if('fine' in d){var j=NQ;while(j<N-1&&good(j))j++;return go(j)}
  if('reg' in d)return go(S.i,'n');
  if('next' in d)return next();
  if(d.m)return answer('m',+d.m);
  if(d.s)return answer('s',+d.s);
  if('post' in d)return send();
  if('send' in d){copy(msg()).then(function(y){var st=document.getElementById('st');if(!st)return;
    if(!y){st.textContent=t('ما قدرنا ننسخها. اضغط مطوّل على الرسالة وانسخها، ثم أرسلها لنا.','We couldn’t copy it. Press and hold the message, copy it, then send it to us.');return}
    st.innerHTML=en?'<b>Copied.</b> Go back to your chat with Nuqta and paste it.<br>No chat yet? <a href="'+IG+'" rel="noopener">Open Nuqta</a> and tap “Message”.':'<b>تم النسخ.</b> ارجع لمحادثة نقطة والصقها.<br>ما عندك محادثة؟ <a href="'+IG+'" rel="noopener">افتح حساب نقطة</a> واضغط «مراسلة».'})}});
/* رسمة ما نزلت (بدون نت): نشيل مكانها، والسؤال يكفي لحاله */
app.addEventListener('error',function(e){var p=e.target.closest&&e.target.closest('.pic');if(p)p.remove()},true);
app.addEventListener('submit',function(e){e.preventDefault();var n=LVQ.cleanName(e.target.n.value);if(!n){e.target.n.focus();return}S.name=n;go(S.i,'r');send()});
go(S.i,S.at,true);
})();
