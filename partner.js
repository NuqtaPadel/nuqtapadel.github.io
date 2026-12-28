/* دمج تعديلات المالك والشريك (دوال صافية، بدون واجهة أو شبكة). التطبيق يستعملها من window.PTM
   القاعدة: نقارن بآخر نسخة اتفقوا عليها (الأساس). اللي غيّره طرف واحد ينحفظ، ولو غيّروا نفس الخانة تمشي نسخة المالك. */
var PTM=(function(){
  var obj=function(x){return !!x&&typeof x==='object'&&!Array.isArray(x)};
  var cj=function(x){return x===undefined?'':JSON.stringify(x,function(k,v){if(!obj(v))return v;var o={};Object.keys(v).sort().forEach(function(i){o[i]=v[i]});return o})};
  var eq=function(a,b){return a===b||cj(a)===cj(b)};
  var key=function(x){return obj(x)?(x.id!=null?x.id:x.k):null};
  var keyed=function(L){return Array.isArray(L)&&L.every(function(x){return key(x)!=null})};
  /* b الأساس، m نسختي، t نسخة الطرف الثاني، pm: نسختي تغلب عند التعارض */
  function merge3(b,m,t,pm){
    if(eq(m,t))return m;if(eq(m,b))return t;if(eq(t,b))return m;
    if(m===undefined)return t;if(t===undefined)return m;
    if(obj(m)&&obj(t)){var o={},B=obj(b)?b:{};Object.keys(m).concat(Object.keys(t)).forEach(function(k){if(k in o)return;var v=merge3(B[k],m[k],t[k],pm);if(v!==undefined)o[k]=v});return o}
    if(keyed(m)&&keyed(t)&&(b===undefined||keyed(b))){
      var mp=function(L){var M=new Map();(L||[]).forEach(function(x){M.set(key(x),x)});return M},Bm=mp(b),Mm=mp(m),Tm=mp(t),out=[],seen=new Set();
      (pm?m:t).concat(pm?t:m).forEach(function(x){var i=key(x);if(seen.has(i))return;seen.add(i);var v=merge3(Bm.get(i),Mm.get(i),Tm.get(i),pm);if(v!==undefined)out.push(v)});
      if(out.every(function(x){return Number.isFinite(x.at)}))out.sort(function(a,c){return a.at-c.at});
      return out}
    return pm?m:t}
  /* الجدول وعدد الجولات والملاعب واللاعبين قطعة وحدة: ما ننص جدول من هنا وجدول من هناك */
  var ST=['players','active','courts','booked','points','games','total','schedule','teams','fmt','mode','count','roundLen','bal'];
  var pack=function(s){if(!s)return s;var o=Object.assign({},s),st={};ST.forEach(function(k){if(o[k]!==undefined)st[k]=o[k];delete o[k]});o.st=cj(st);return o};
  var sig=function(s,k){var a=k.split('_'),r=s.schedule[+a[0]];return cj(r&&r.m[+a[1]])};
  function mergeS(b,m,t,pm){if(eq(m,t))return m;var r=merge3(pack(b),pack(m),pack(t),pm),st=JSON.parse(r.st);delete r.st;Object.assign(r,st);
    // نتيجة انكتبت على مباراة تغيّرت بالجدول الثاني ما تنحسب على مباراة غيرها
    Object.keys(r.scores||{}).forEach(function(k){var from=t.scores&&eq(t.scores[k],r.scores[k])?t:m;if(sig(from,k)!==sig(r,k))delete r.scores[k]});
    return r}
  /* شكل البطولة سليم؟ بيانات خربانة من الطرف الثاني ما تدخل */
  function okS(s){try{var ids=function(L){return Array.isArray(L)&&L.every(function(x){return typeof x==='string'})};
    return obj(s)&&typeof s.id==='string'&&/^[\w-]{1,40}$/.test(s.id)&&Number.isFinite(s.created)&&ids(s.players)&&s.players.length<100&&(s.active===undefined||ids(s.active))&&obj(s.names||{})&&obj(s.scores)&&obj(s.subs||{})&&(s.reg==null||keyed(s.reg))&&
      Array.isArray(s.schedule)&&s.schedule.length<=60&&s.schedule.every(function(r){return obj(r)&&ids(r.rest)&&Array.isArray(r.m)&&r.m.every(function(m){return Array.isArray(m)&&m.length===2&&m.every(ids)})})}catch(e){return false}}
  return{cj:cj,eq:eq,merge3:merge3,mergeS:mergeS,okS:okS,keyed:keyed};
})();
if(typeof module!=='undefined')module.exports=PTM;
