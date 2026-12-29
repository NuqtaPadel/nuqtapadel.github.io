/* صفحة أسئلة المستوى. المستوى يطلع بعد آخر سؤال وما ينرسل شي. اللي يبي يسجل يضغط «أرسل بياناتي»، يكتب اسمه، وتنرسل أجوبته مشفرة لتطبيق المنظّم.
   الخطوات: 0 إلى N-1 الأسئلة، N المستوى، N+1 الاسم والإرسال
   ?b=كود: صندوق المنظّم. الرابط بدون كود يروح لصندوق نقطة الأساسي. لو الصندوق موقوف أو فشل الإرسال: نسخ الرسالة */
(function(){
var Q=LVQ.Q,N=Q.length,app=document.getElementById('app'),KEY='nuqta-level';
var IG='https://ig.me/m/nuqtapadel';
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
var BOX=((/[?&]b=(\d{6})(?:&|$)/.exec(location.search)||[])[1])||'751162',fell='',busy=false;
var S={i:-1,a:[],name:''},lock=false;
try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.a)&&o.i>=-1&&o.i<=N+1){S.a=o.a.slice(0,N);S.name=LVQ.cleanName(o.name);S.rid=/^[0-9a-f]{16}$/.test(o.rid)?o.rid:'';S.rn=String(o.rn||'');S.sent=String(o.sent||'');S.i=Math.min(o.i,N);
  if(S.i>0&&!S.a.slice(0,Math.min(S.i,N)).every(function(v,k){return v>=1&&v<=Q[k].o.length}))S.i=-1;if(S.i>=N&&!LVQ.ok(S.a))S.i=-1;}}catch(e){}
/* الشكل تلقائي حسب الجهاز. زر الشمس والقمر يعكسه لهالزيارة بس (sessionStorage)، والفتحة الجاية ترجع تلقائي */
var mq=matchMedia('(prefers-color-scheme: dark)'),sun=document.getElementById('sun'),MK='nuqta-level-mode',pick='';
try{pick=sessionStorage.getItem(MK)||''}catch(e){}
var isDark=function(){return pick?pick==='dark':mq.matches};
var paint=function(){var h=document.documentElement,d=isDark();h.classList.toggle('light',pick==='light');h.classList.toggle('dark',pick==='dark');sun.classList.toggle('d',d);sun.setAttribute('aria-label',d?'الوضع الفاتح':'الوضع الداكن');sun.title=d?'الوضع الفاتح':'الوضع الداكن';document.querySelector('meta[name=theme-color]').content=d?'#10263B':'#ffffff'};
paint();if(mq.addEventListener)mq.addEventListener('change',paint);
sun.addEventListener('click',function(){var d=!isDark();pick=d===mq.matches?'':d?'dark':'light';try{pick?sessionStorage.setItem(MK,pick):sessionStorage.removeItem(MK)}catch(e){}paint()});
var save=function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
var go=function(i,first){S.i=i;lock=false;save();draw();if(!first){scrollTo(0,0);var h=app.querySelector('h1');if(h)h.focus({preventScroll:true})}};
var head=function(){var p=Math.min(S.i+1,N)/N*100;return'<div class="top"><button class="back" type="button" data-back>‹ رجوع</button><span class="cnt">'+(S.i<N?(S.i+1)+' من '+N:'')+'</span></div>'+
  '<div class="line" role="progressbar" aria-label="التقدم" aria-valuemin="0" aria-valuemax="'+N+'" aria-valuenow="'+Math.min(S.i+1,N)+'"><svg aria-hidden="true"><line x1="100%" x2="'+(100-p)+'%" y1="9" y2="9" stroke-width="2"/><circle cx="'+(100-p)+'%" cy="9" r="8"/></svg></div>'};
function draw(){
  if(S.i<0){app.innerHTML='<div class="start"><img src="icon-192.png" alt="نقطة" width="84" height="84"><h1 tabindex="-1">وش مستواك؟</h1><p>'+N+' سؤال بالضغط، تاخذ حوالي دقيقتين. وفي النهاية يطلع لك مستواك.</p><p class="dim sm">جاوب على لعبك الحالي، مو أحسن يوم لك. كذا تلعب مع ناس قريبين منك.</p><button class="go" type="button" data-go>'+(S.a.length?'كمّل':'ابدأ')+'</button></div>';return}
  if(S.i<N){var q=Q[S.i];app.innerHTML=head()+'<div class="q"><h1 tabindex="-1" id="qt">'+esc(q.q)+'</h1>'+(q.h?'<p class="dim">'+esc(q.h)+'</p>':'')+'<div class="opts" role="group" aria-labelledby="qt">'+q.o.map(function(t,k){return'<button class="opt" type="button" data-o="'+(k+1)+'" aria-pressed="'+(S.a[S.i]===k+1)+'">'+esc(t)+'</button>'}).join('')+'</div></div>';return}
  if(S.i>N){app.innerHTML=head()+'<div class="q"><h1 tabindex="-1">وش اسمك؟</h1><p class="dim">الاسم اللي يعرفونك فيه في الملعب. يوصلنا اسمك ومستواك وأجوبتك بس.</p><form><input name="n" maxlength="30" autocomplete="name" enterkeyhint="done" aria-label="اسمك" placeholder="اسمك" value="'+esc(S.name)+'"><button class="go">أرسل</button></form></div>';return}
  var l=LVQ.level(S.a),done=S.sent===sig(),MSG='<div class="msg" id="msg">'+esc(LVQ.message(S.name,S.a))+'</div>',ACC=function(u,t,h){return'<a class="ig" href="'+u+'" rel="noopener"><img src="icon-192.png" alt="" width="52" height="52"><span><b>'+t+'</b><span>'+h+'</span></span><i aria-hidden="true">‹</i></a>'},AT='<bdi dir="ltr">@nuqtapadel</bdi>';
  var way=done?'<div class="sent" role="status"><b>وصلتنا أجوبتك.</b><p>باقي تراسلنا في الإنستقرام عشان الدفع وتأكيد مقعدك. الإرسال لحاله ما يحجز المقعد.</p></div>'+ACC(IG,'راسلنا في الإنستقرام',AT):
    busy?'<button class="go" type="button" disabled>يرسل…</button>':!fell?'<div class="ask"><b>تبي تلعب معنا؟</b><p>أرسل لنا مستواك ونعرف البطولة اللي تناسبك. ما عليك إلا اسمك.</p><button class="go" type="button" data-reg>أرسل بياناتي</button></div>'+ACC('https://www.instagram.com/nuqtapadel/','نقطة في الإنستقرام',AT):
    (fell==='off'?'<p role="alert">الإرسال من هنا متوقف حاليًا. انسخ الرسالة وأرسلها لنا في الإنستقرام.</p>':'<p role="alert">ما انرسلت. تأكد من النت وجرّب مرة ثانية، أو انسخ الرسالة وأرسلها لنا في الإنستقرام.</p><button class="go" type="button" data-post>أرسل مرة ثانية</button>')+MSG+'<div><button class="go'+(fell==='net'?' two':'')+'" type="button" data-send>انسخ الرسالة</button><p class="st sm" role="status" id="st"></p></div>';
  app.innerHTML='<div class="res"><h1 tabindex="-1">هذا مستواك</h1><div class="lvl">'+l+'</div><ol class="scale" aria-hidden="true">'+LVQ.LV.map(function(x){return'<li'+(x===l?' class="on"':'')+'><bdi dir="ltr">'+x+'</bdi></li>'}).join('')+'</ol><p>'+esc(LVQ.TX[l])+'</p>'+way+'<button class="alt" type="button" data-edit>عدّل أجوبتي</button></div>'}
function sig(){return BOX+'|'+S.a.join('')+'|'+S.name}
/* كل إرسال ياخذ خانة جديدة (القواعد تمنع تغيير خانة موجودة)، والمنظّم يشوف آخر إرسال من نفس الجهاز ونفس الاسم */
function post(){if(!S.rid||S.rn!==S.name){S.rid=LVQ.hex16();S.rn=S.name;save()}
  var ab=new AbortController(),t=setTimeout(function(){ab.abort()},12000),s0=sig(),U=LVQ.base()+BOX,rq=function(u,o){o=o||{};o.signal=ab.signal;o.cache='no-store';return fetch(u,o).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})};
  return rq(U+'?mask.fieldPaths=s&mask.fieldPaths=k').then(function(d){if(d.fields.s.stringValue==='off')throw new Error('off');var id='r'+LVQ.hex16();
    return LVQ.seal(d.fields.k.stringValue,id,{name:S.name,a:S.a,t:Date.now(),i:S.rid}).then(function(x){var f={};f[id]={stringValue:x};return rq(U+'?updateMask.fieldPaths=g.'+id+'&mask.fieldPaths=s&currentDocument.exists=true',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{g:{mapValue:{fields:f}}}})})})})
    .then(function(){S.sent=s0;save();ping();return''},function(e){return/^(off|400|403|404|413|429)$/.test(e.message)?'off':'net'}).then(function(y){clearTimeout(t);return y})}
/* ينبّه مرسل الإشعارات إن فيه طلب جديد: بدون أي بيانات، وفشله ما يأثر على الإرسال */
function ping(){var u=LVQ.pushUrl();if(u)try{fetch(u,{method:'POST',mode:'no-cors',keepalive:true,body:'{"a":"ping"}'}).catch(function(){})}catch(e){}}
function copy(t){var old=function(){var x=document.createElement('textarea'),r=false;x.value=t;x.setAttribute('readonly','');document.body.appendChild(x);x.select();x.setSelectionRange(0,t.length);try{r=document.execCommand('copy')}catch(e){}x.remove();return r};
  if(!navigator.clipboard||!navigator.clipboard.writeText)return Promise.resolve(old());
  return navigator.clipboard.writeText(t).then(function(){return true},old)}
function send(){if(S.sent===sig())return;fell='';busy=true;lock=true;draw();post().then(function(y){busy=false;lock=false;fell=y;draw();var z=app.querySelector('.sent,[role=alert]');if(z)z.scrollIntoView({block:'nearest'})})}
app.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||lock)return;var d=b.dataset,msg=function(){return LVQ.message(S.name,S.a)};
  if('go' in d)return go(S.a.length?Math.min(S.a.length,N):0);
  if('back' in d)return go(S.i-1);
  if('edit' in d){fell='';return go(0)}
  if('reg' in d)return go(N+1);
  if(d.o){S.a[S.i]=+d.o;app.querySelectorAll('.opt').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});lock=true;save();setTimeout(function(){go(S.i+1)},180);return}
  if('post' in d)return send();
  if('send' in d){copy(msg()).then(function(y){var st=document.getElementById('st');if(!st)return;
    if(!y){st.textContent='ما قدرنا ننسخها. اضغط مطوّل على الرسالة وانسخها، ثم أرسلها لنا.';return}
    st.innerHTML='<b>تم النسخ.</b> ارجع لمحادثة نقطة والصقها.<br>ما عندك محادثة؟ <a href="'+IG+'" rel="noopener">افتح حساب نقطة</a> واضغط «مراسلة».'})}});
app.addEventListener('submit',function(e){e.preventDefault();var n=LVQ.cleanName(e.target.n.value);if(!n){e.target.n.focus();return}S.name=n;go(N);send()});
go(S.i,true);
})();
