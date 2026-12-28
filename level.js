/* صفحة أسئلة المستوى. الأجوبة تبقى في جوال اللاعب لين يضغط «أرسل».
   ?b=كود: الإرسال مباشر ومشفر لتطبيق المنظّم. بدون الكود، أو لو فشل الإرسال: نسخ الرسالة */
(function(){
var Q=LVQ.Q,N=Q.length,app=document.getElementById('app'),KEY='nuqta-level';
var IG='https://ig.me/m/nuqtapadel';
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
var BOX=((/[?&]b=(\d{6})(?:&|$)/.exec(location.search)||[])[1])||'',fell=false;
var FS=(function(){try{return(localStorage.getItem('padel-fb-base')||'').replace(/t\/$/,'')}catch(e){return''}})()||'https://firestore.googleapis.com/v1/projects/nuqta-padel/databases/(default)/documents/';
var S={i:-1,a:[],name:''},lock=false;
try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.a)&&o.i>=-1&&o.i<=N+1){S.a=o.a.slice(0,N);S.name=LVQ.cleanName(o.name);S.rid=/^r[0-9a-f]{16}$/.test(o.rid)?o.rid:'';S.rn=String(o.rn||'');S.sent=String(o.sent||'');S.i=o.i;
  if(S.i>0&&!S.a.slice(0,Math.min(S.i,N)).every(function(v,k){return v>=1&&v<=Q[k].o.length}))S.i=-1;if(S.i>=N&&!LVQ.ok(S.a))S.i=-1;if(S.i===N+1&&!S.name)S.i=N}}catch(e){}
/* الشكل تلقائي حسب الجهاز. زر الشمس والقمر يعكسه لهالزيارة بس (sessionStorage)، والفتحة الجاية ترجع تلقائي */
var mq=matchMedia('(prefers-color-scheme: dark)'),sun=document.getElementById('sun'),MK='nuqta-level-mode',pick='';
try{pick=sessionStorage.getItem(MK)||''}catch(e){}
var isDark=function(){return pick?pick==='dark':mq.matches};
var paint=function(){var h=document.documentElement,d=isDark();h.classList.toggle('light',pick==='light');h.classList.toggle('dark',pick==='dark');sun.classList.toggle('d',d);sun.setAttribute('aria-label',d?'الوضع الفاتح':'الوضع الداكن');sun.title=d?'الوضع الفاتح':'الوضع الداكن';document.querySelector('meta[name=theme-color]').content=d?'#10263B':'#ffffff'};
paint();if(mq.addEventListener)mq.addEventListener('change',paint);
sun.addEventListener('click',function(){var d=!isDark();pick=d===mq.matches?'':d?'dark':'light';try{pick?sessionStorage.setItem(MK,pick):sessionStorage.removeItem(MK)}catch(e){}paint()});
var save=function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
var go=function(i,first){S.i=i;lock=false;save();draw();if(!first){scrollTo(0,0);var h=app.querySelector('h1');if(h)h.focus({preventScroll:true})}};
var head=function(){var p=Math.min(S.i+1,N+1)/(N+1)*100;return'<div class="top"><button class="back" type="button" data-back>‹ رجوع</button><span class="cnt">'+(S.i<N?(S.i+1)+' من '+N:'')+'</span></div>'+
  '<div class="line" role="progressbar" aria-label="التقدم" aria-valuemin="0" aria-valuemax="'+N+'" aria-valuenow="'+Math.min(S.i+1,N)+'"><svg aria-hidden="true"><line x1="100%" x2="'+(100-p)+'%" y1="9" y2="9" stroke-width="2"/><circle cx="'+(100-p)+'%" cy="9" r="8"/></svg></div>'};
function draw(){
  if(S.i<0){app.innerHTML='<div class="start"><img src="icon-192.png" alt="نقطة" width="84" height="84"><h1 tabindex="-1">وش مستواك؟</h1><p>'+N+' سؤال بالضغط، تاخذ حوالي دقيقتين. بعدها يطلع لك مستواك، وترسله لنا عشان نسجلك.</p><p class="dim sm">جاوب على لعبك الحالي، مو أحسن يوم لك. كذا تلعب مع ناس قريبين منك.</p><button class="go" type="button" data-go>'+(S.a.length?'كمّل':'ابدأ')+'</button></div>';return}
  if(S.i<N){var q=Q[S.i];app.innerHTML=head()+'<div class="q"><h1 tabindex="-1" id="qt">'+esc(q.q)+'</h1>'+(q.h?'<p class="dim">'+esc(q.h)+'</p>':'')+'<div class="opts" role="group" aria-labelledby="qt">'+q.o.map(function(t,k){return'<button class="opt" type="button" data-o="'+(k+1)+'" aria-pressed="'+(S.a[S.i]===k+1)+'">'+esc(t)+'</button>'}).join('')+'</div></div>';return}
  if(S.i===N){app.innerHTML=head()+'<div class="q"><h1 tabindex="-1">وش اسمك؟</h1><p class="dim">الاسم اللي يعرفونك فيه في الملعب.</p><form><input name="n" maxlength="30" autocomplete="name" enterkeyhint="done" aria-label="اسمك" placeholder="اسمك" value="'+esc(S.name)+'"><button class="go">شوف مستواك</button></form></div>';return}
  var l=LVQ.level(S.a),done=BOX&&S.sent===sig(),MSG='<div class="msg" id="msg">'+esc(LVQ.message(S.name,S.a))+'</div>',ACC='<a href="'+IG+'" rel="noopener">افتح حساب نقطة</a>';
  var way=done?'<div class="sent" role="status"><b>وصلتنا أجوبتك.</b><p>باقي تراسلنا في الإنستقرام عشان الدفع وتأكيد مقعدك. الإرسال لحاله ما يحجز المقعد.</p><p class="st">'+ACC+'</p></div>':
    BOX&&!fell?'<div><button class="go" type="button" data-post>أرسل</button><p class="st sm" role="status" id="st">يوصلنا اسمك ومستواك وأجوبتك بس.</p></div>':
    (BOX?'<p role="alert">ما انرسلت. تأكد من النت وجرّب مرة ثانية، أو انسخ الرسالة وأرسلها لنا في الإنستقرام.</p><button class="go" type="button" data-post>أرسل مرة ثانية</button>':'<p class="dim sm">باقي ترسل لنا هالرسالة عشان نسجلك:</p>')+MSG+'<div><button class="go'+(BOX?' two':'')+'" type="button" data-send>انسخ الرسالة</button><p class="st sm" role="status" id="st"></p></div>';
  app.innerHTML='<div class="res"><h1 tabindex="-1">'+esc(S.name)+'، هذا مستواك</h1><div class="lvl">'+l+'</div><ol class="scale" aria-hidden="true">'+LVQ.LV.map(function(x){return'<li'+(x===l?' class="on"':'')+'><bdi dir="ltr">'+x+'</bdi></li>'}).join('')+'</ol><p>'+esc(LVQ.TX[l])+'</p>'+way+'<button class="alt" type="button" data-edit>عدّل أجوبتي</button></div>'}
function sig(){return BOX+'|'+S.a.join('')+'|'+S.name}
/* نفس اللاعب لو عدّل وأرسل ثاني ياخذ نفس الخانة، فما يطلع للمنظّم مرتين. اسم ثاني = خانة ثانية */
function post(){if(!S.rid||S.rn!==S.name){S.rid='r'+[].map.call(crypto.getRandomValues(new Uint8Array(8)),function(x){return('0'+x.toString(16)).slice(-2)}).join('');S.rn=S.name;save()}
  var ab=new AbortController(),t=setTimeout(function(){ab.abort()},12000),s0=sig(),rid=S.rid,rq=function(u,o){o=o||{};o.signal=ab.signal;o.cache='no-store';return fetch(FS+u,o).then(function(r){if(!r.ok)throw new Error(r.status);return r.json()})};
  return rq('v/'+BOX).then(function(d){var b=JSON.parse(d.fields.s.stringValue).box;if(!/^\d{6}$/.test(b.q))throw new Error('box');
    return LVQ.seal(b.k,rid,{name:S.name,a:S.a,t:Date.now()}).then(function(x){var f={};f[rid]={stringValue:x};return rq('t/'+b.q+'?updateMask.fieldPaths=g.'+rid+'&currentDocument.exists=true',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{g:{mapValue:{fields:f}}}})})})})
    .then(function(){S.sent=s0;save();return true},function(){return false}).then(function(y){clearTimeout(t);return y})}
function copy(t){var old=function(){var x=document.createElement('textarea'),r=false;x.value=t;x.setAttribute('readonly','');document.body.appendChild(x);x.select();x.setSelectionRange(0,t.length);try{r=document.execCommand('copy')}catch(e){}x.remove();return r};
  if(!navigator.clipboard||!navigator.clipboard.writeText)return Promise.resolve(old());
  return navigator.clipboard.writeText(t).then(function(){return true},old)}
app.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||lock)return;var d=b.dataset,msg=function(){return LVQ.message(S.name,S.a)};
  if('go' in d)return go(S.a.length?Math.min(S.a.length,N):0);
  if('back' in d)return go(S.i-1);
  if('edit' in d)return go(0);
  if(d.o){S.a[S.i]=+d.o;app.querySelectorAll('.opt').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});lock=true;save();setTimeout(function(){go(S.i+1)},180);return}
  if('post' in d){lock=true;b.disabled=true;b.textContent='يرسل…';post().then(function(y){lock=false;fell=!y;if(S.i!==N+1)return;draw();var z=app.querySelector('.sent,[role=alert]');if(z)z.scrollIntoView({block:'nearest'})});return}
  if('send' in d){copy(msg()).then(function(y){var st=document.getElementById('st');if(!st)return;
    if(!y){st.textContent='ما قدرنا ننسخها. اضغط مطوّل على الرسالة وانسخها، ثم أرسلها لنا.';return}
    st.innerHTML='<b>تم النسخ.</b> ارجع لمحادثة نقطة والصقها.<br>ما عندك محادثة؟ <a href="'+IG+'" rel="noopener">افتح حساب نقطة</a> واضغط «مراسلة».'})}});
app.addEventListener('submit',function(e){e.preventDefault();var n=LVQ.cleanName(e.target.n.value);if(!n){e.target.n.focus();return}S.name=n;go(N+1)});
go(S.i,true);
})();
