/* صفحة أسئلة المستوى. الأجوبة تبقى في جوال اللاعب، وما تنرسل لأي مكان إلا لما يرسل الرسالة بنفسه */
(function(){
var Q=LVQ.Q,N=Q.length,app=document.getElementById('app'),KEY='nuqta-level';
var IG='https://ig.me/m/nuqtapadel';
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return'&#'+c.charCodeAt(0)+';'})};
var S={i:-1,a:[],name:''},lock=false;
try{var o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&Array.isArray(o.a)&&o.i>=-1&&o.i<=N+1){S.a=o.a.slice(0,N);S.name=LVQ.cleanName(o.name);S.i=o.i;
  if(S.i>0&&!S.a.slice(0,Math.min(S.i,N)).every(function(v,k){return v>=1&&v<=Q[k].o.length}))S.i=-1;if(S.i>=N&&!LVQ.ok(S.a))S.i=-1;if(S.i===N+1&&!S.name)S.i=N}}catch(e){}
var MODES=[['auto','تلقائي'],['light','فاتح'],['dark','داكن']],mq=matchMedia('(prefers-color-scheme: dark)');
var mode=function(){try{var m=localStorage.getItem('mode');return m==='light'||m==='dark'?m:'auto'}catch(e){return'auto'}};
var paint=function(m){var h=document.documentElement;h.classList.toggle('light',m==='light');h.classList.toggle('dark',m==='dark');document.querySelector('meta[name=theme-color]').content=m==='dark'||(m==='auto'&&mq.matches)?'#10263B':'#ffffff'};
paint(mode());if(mq.addEventListener)mq.addEventListener('change',function(){paint(mode())});
var save=function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
var go=function(i,first){S.i=i;lock=false;save();draw();if(!first){scrollTo(0,0);var h=app.querySelector('h1');if(h)h.focus({preventScroll:true})}};
var head=function(){var p=Math.min(S.i+1,N+1)/(N+1)*100;return'<div class="top"><button class="back" type="button" data-back>‹ رجوع</button><span class="cnt">'+(S.i<N?(S.i+1)+' من '+N:'')+'</span></div>'+
  '<div class="line" role="progressbar" aria-label="التقدم" aria-valuemin="0" aria-valuemax="'+N+'" aria-valuenow="'+Math.min(S.i+1,N)+'"><svg aria-hidden="true"><line x1="100%" x2="'+(100-p)+'%" y1="9" y2="9" stroke-width="2"/><circle cx="'+(100-p)+'%" cy="9" r="8"/></svg></div>'};
function draw(){
  if(S.i<0){app.innerHTML='<div class="start"><img src="icon-192.png" alt="نقطة" width="84" height="84"><h1 tabindex="-1">وش مستواك؟</h1><p>'+N+' سؤال بالضغط، تاخذ حوالي دقيقتين. بعدها يطلع لك مستواك، وترسله لنا عشان نسجلك.</p><p class="dim sm">جاوب على لعبك الحالي، مو أحسن يوم لك. كذا تلعب مع ناس قريبين منك.</p><button class="go" type="button" data-go>'+(S.a.length?'كمّل':'ابدأ')+'</button><div class="mode" role="group" aria-label="شكل الصفحة">'+MODES.map(function(x){return'<button type="button" data-mode="'+x[0]+'" aria-pressed="'+(mode()===x[0])+'">'+x[1]+'</button>'}).join('')+'</div></div>';return}
  if(S.i<N){var q=Q[S.i];app.innerHTML=head()+'<div class="q"><h1 tabindex="-1" id="qt">'+esc(q.q)+'</h1>'+(q.h?'<p class="dim">'+esc(q.h)+'</p>':'')+'<div class="opts" role="group" aria-labelledby="qt">'+q.o.map(function(t,k){return'<button class="opt" type="button" data-o="'+(k+1)+'" aria-pressed="'+(S.a[S.i]===k+1)+'">'+esc(t)+'</button>'}).join('')+'</div></div>';return}
  if(S.i===N){app.innerHTML=head()+'<div class="q"><h1 tabindex="-1">وش اسمك؟</h1><p class="dim">الاسم اللي يعرفونك فيه في الملعب.</p><form><input name="n" maxlength="30" autocomplete="name" enterkeyhint="done" aria-label="اسمك" placeholder="اسمك" value="'+esc(S.name)+'"><button class="go">شوف مستواك</button></form></div>';return}
  var l=LVQ.level(S.a);
  app.innerHTML='<div class="res"><h1 tabindex="-1">'+esc(S.name)+'، هذا مستواك</h1><div class="lvl">'+l+'</div><ol class="scale" aria-hidden="true">'+LVQ.LV.map(function(x){return'<li'+(x===l?' class="on"':'')+'><bdi dir="ltr">'+x+'</bdi></li>'}).join('')+'</ol><p>'+esc(LVQ.TX[l])+'</p><p class="dim sm">باقي ترسل لنا هالرسالة عشان نسجلك:</p>'+
    '<div class="msg" id="msg">'+esc(LVQ.message(S.name,S.a))+'</div><div><button class="go" type="button" data-send>انسخ الرسالة</button><p class="st sm" role="status" id="st"></p><button class="alt" type="button" data-edit>عدّل أجوبتي</button></div></div>'}
function copy(t){var old=function(){var x=document.createElement('textarea'),r=false;x.value=t;x.setAttribute('readonly','');document.body.appendChild(x);x.select();x.setSelectionRange(0,t.length);try{r=document.execCommand('copy')}catch(e){}x.remove();return r};
  if(!navigator.clipboard||!navigator.clipboard.writeText)return Promise.resolve(old());
  return navigator.clipboard.writeText(t).then(function(){return true},old)}
app.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||lock)return;var d=b.dataset,msg=function(){return LVQ.message(S.name,S.a)};
  if(d.mode){try{localStorage.setItem('mode',d.mode)}catch(e){}paint(d.mode);app.querySelectorAll('[data-mode]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});return}
  if('go' in d)return go(S.a.length?Math.min(S.a.length,N):0);
  if('back' in d)return go(S.i-1);
  if('edit' in d)return go(0);
  if(d.o){S.a[S.i]=+d.o;app.querySelectorAll('.opt').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});lock=true;save();setTimeout(function(){go(S.i+1)},180);return}
  if('send' in d){copy(msg()).then(function(y){var st=document.getElementById('st');if(!st)return;
    if(!y){st.textContent='ما قدرنا ننسخها. اضغط مطوّل على الرسالة وانسخها، ثم أرسلها لنا.';return}
    st.innerHTML='<b>تم النسخ.</b> ارجع لمحادثة نقطة والصقها.<br>ما عندك محادثة معنا؟ <a href="'+IG+'" rel="noopener">افتح حساب نقطة</a> واضغط «مراسلة».'})}});
app.addEventListener('submit',function(e){e.preventDefault();var n=LVQ.cleanName(e.target.n.value);if(!n){e.target.n.focus();return}S.name=n;go(N+1)});
go(S.i,true);
})();
