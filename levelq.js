/* أسئلة مستوى اللاعب: مشتركة بين صفحة اللاعب (level.html) والتطبيق. ترتيب الأسئلة والخيارات جزء من الرمز: أي تغيير فيها يحتاج رقم نسخة جديد بدل NQ1 */
const LVQ=(()=>{
const Q=[
 {k:'years',l:'يلعب من',q:'من متى تلعب بادل؟',o:['أقل من 3 شهور','من 3 إلى 6 شهور','من 6 شهور إلى سنة','من سنة إلى سنتين','من سنتين إلى 4 سنوات','أكثر من 4 سنوات']},
 {k:'freq',l:'كم يلعب',q:'كم مرة تلعب؟',h:'احسبها على آخر 3 شهور.',o:['أقل من مرة في الشهر','مرة في الشهر','مرتين أو ثلاث في الشهر','مرة في الأسبوع','مرتين أو ثلاث في الأسبوع','4 مرات أو أكثر في الأسبوع']},
 {k:'coach',l:'التدريب',q:'تدربت مع مدرب؟',o:['لا','حصة أو حصتين','كم شهر','سنة أو أكثر بانتظام']},
 {k:'tours',l:'البطولات',q:'كم بطولة لعبت؟',h:'الودية تنحسب.',o:['ولا بطولة','بطولة أو ثنتين','من 3 إلى 6','أكثر من 6']},
 {k:'serve',l:'الإرسال',q:'كيف إرسالك غالبًا؟',o:['يضيع مني كثير','يضبط، بس ما أتحكم وين يروح','يضبط من أول محاولة أغلب الوقت','أوجهه للمكان اللي أبيه','أوجهه وأغيّر سرعته ودورانه']},
 {k:'net',l:'عند الشبكة',q:'وش تسوي عند الشبكة؟',o:['أفضّل أبقى ورا','أرد الكرة السهلة بس','أرد أغلب الكرات بثبات','أوجه الكرة وأضغط على الخصم','أنهي النقطة من هناك أغلب الوقت']},
 {k:'glass',l:'بعد الزجاج',q:'والكرة اللي ترجع من الزجاج؟',o:['ما أعرف أتعامل معها','أرد السهلة منها بس','أرد أغلبها من الزجاج الخلفي','أردها من الخلفي والجانبي','أردها من أي زاوية وأهاجم منها']},
 {k:'smash',l:'السماش',q:'والسماش؟',o:['ما أضربه','أضربه ويضيع كثير','يضبط معي أغلب الوقت','أوجهه وأختار متى أقوي','أطلّع الكرة برا الملعب أو أرجعها لجهتي']},
 {k:'fit',l:'اللياقة',q:'لو لعبت ساعة ونص متواصلة؟',o:['أتعب من أول نص ساعة','أتعب في آخرها','أكملها مرتاح','أكملها وأقدر ألعب بعدها']},
 {k:'hand',l:'اليد',q:'بأي يد تلعب؟',h:'لملفك كلاعب، وما يأثر على مستواك.',o:['اليمين','اليسار']},
 {k:'side',l:'الجهة',q:'أي جهة تفضّل في الملعب؟',h:'لملفك كلاعب، وما يأثر على مستواك. شريكك وجهتك يتغيرون في البطولة.',o:['اليمين','اليسار','الثنتين عادي']}];
/* الوزن من 100. اللياقة قليلة، عشان الرياضي الجديد على البادل ما يطلع أعلى من مستواه */
const W={years:13,freq:12,coach:4,tours:8,serve:10,net:18,glass:20,smash:12,fit:3};
const LV=['D','D+','C-','C','C+','B','B+','A'],CUT=[15,28,40,54,66,80,92];
const TX={D:'توك تبدأ. ركّز إن الكرة تعدي الشبكة وتبقى في الملعب.','D+':'الكرات السهلة صارت عندك، والزجاج هو خطوتك الجاية.','C-':'تلعب مباراة كاملة، والباقي إن ضربتك تثبت.',C:'ثابت في أغلب الكرات، وتعرف متى تتقدم للشبكة.','C+':'ثابت وتوجه الكرة، وتبني النقطة قبل ما تنهيها.',B:'تلعب بسرعة، وترد من الزجاج، وتضغط من الشبكة.','B+':'أخطاؤك قليلة، وتغيّر لعبك على حسب الخصم.',A:'تتحكم في المباراة من أولها لآخرها.'};
const at=(a,k)=>a[Q.findIndex(q=>q.k===k)];
const ok=a=>Array.isArray(a)&&a.length===Q.length&&a.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=Q[i].o.length);
const score=a=>Q.reduce((t,q,i)=>W[q.k]?t+W[q.k]*(a[i]-1)/(q.o.length-1):t,0);
/* أقل من 3 شهور: أعلى مستوى D+ مهما كانت الأجوبة */
const level=a=>{const s=score(a);let i=CUT.filter(c=>s>=c).length;if(at(a,'years')===1)i=Math.min(i,1);return LV[i]};
/* الرمز: NQ1- ثم 11 جواب، ثم رقم يكشف النسخ الناقص */
const chk=d=>[...d].reduce((t,c,i)=>(t+(+c)*(i%9+1))%10,0);
const encode=a=>'NQ1-'+a.join('')+chk(a.join(''));
const latin=t=>String(t||'').slice(0,4000).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'');
function decode(t){t=latin(t);const m=/NQ1[-–—\s]*(\d{11})(\d)(?!\d)/i.exec(t);if(!m||chk(m[1])!==+m[2])return null;
 const a=[...m[1]].map(Number);if(!ok(a))return null;
 const n=/الاسم\s*:\s*([^\n]+)/.exec(t);return{a,name:n?cleanName(n[1]):''}}
const cleanName=n=>String(n||'').replace(/[<>"`&]/g,'').replace(/\s+/g,' ').trim().slice(0,30);
const message=(name,a)=>`الاسم: ${cleanName(name)}\nالمستوى: \u2066${level(a)}\u2069\nالرمز: \u2066${encode(a)}\u2069`;
/* الإرسال المباشر: الطلب يتشفر في جوال اللاعب بمفتاح المنظّم العام (ECDH P-256 + AES-GCM). اللي يفتح الصندوق من النت يشوف نص مشفر، والمفتاح السري في أجهزة المنظّم بس */
const E={name:'ECDH',namedCurve:'P-256'},b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const boxKey=async(priv,pub,eph)=>{const z=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256)),m=new Uint8Array(z.length+eph.length);m.set(z);m.set(eph,z.length);return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',m),'AES-GCM',false,['encrypt','decrypt'])};
const boxNew=async()=>{const k=await crypto.subtle.generateKey(E,true,['deriveBits']);return{pub:b64(await crypto.subtle.exportKey('raw',k.publicKey)),key:b64(await crypto.subtle.exportKey('pkcs8',k.privateKey))}};
/* id = خانة الطلب في الصندوق، وتدخل في التشفير عشان ما تنفع نسخة منه في خانة ثانية */
async function seal(pub,id,r){const k=await crypto.subtle.generateKey(E,true,['deriveBits']),eph=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)),iv=crypto.getRandomValues(new Uint8Array(12)),te=new TextEncoder();
 const key=await boxKey(k.privateKey,await crypto.subtle.importKey('raw',ub(pub),E,false,[]),eph);
 return'v1.'+b64(eph)+'.'+b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(id)},key,te.encode(JSON.stringify({n:cleanName(r.name),a:r.a.join(''),t:r.t,i:r.i}))))}
/* يرجع {id,dev,name,a,t} (dev = نفس الجهاز ونفس الاسم) أو null لأي شي خربان أو مو من صفحتنا */
async function open(key,id,txt){try{if(typeof txt!=='string'||txt.length>1500)return null;const[v,e,iv,c]=txt.split('.');if(v!=='v1')return null;const eph=ub(e);
 const k=await boxKey(await crypto.subtle.importKey('pkcs8',ub(key),E,false,['deriveBits']),await crypto.subtle.importKey('raw',eph,E,false,[]),eph);
 const o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(iv),additionalData:new TextEncoder().encode(id)},k,ub(c)))),a=/^\d{11}$/.test(o.a)?[...o.a].map(Number):null,name=cleanName(o.n);
 return ok(a)&&name&&Number.isFinite(o.t)?{id,dev:/^[0-9a-f]{16}$/.test(o.i)?o.i:id,name,a,t:o.t}:null}catch(_){return null}}
/* مشروع Firebase لطلبات اللاعبين بس، منفصل عن البطولات: لو أحد أغرقه ما تتأثر النتايج المباشرة ولا ربط الأجهزة. قواعده في docs/requests-firestore.rules */
const base=fb=>{let o=fb||'';try{o=o||localStorage.getItem('padel-fb-base')||''}catch(_){}return o?o.replace(/t\/$/,'q/'):'https://firestore.googleapis.com/v1/projects/nuqta-requests/databases/(default)/documents/q/'};
/* رابط مرسل الإشعارات (docs/push-sender.gs). فاضي = الإشعارات مخفية */
const PUSH_URL='https://script.google.com/macros/s/AKfycbyOXKyM1XzeuqbhqZ5KhHOd2-XA7js1ilI2etW4LmEdlQBULJ1dabjifopSb9a851Mx/exec';
const pushUrl=()=>{let o='',t='';try{o=localStorage.getItem('padel-push-url')||'';t=localStorage.getItem('padel-fb-base')||''}catch(_){}return /^http:\/\/localhost:\d+\//.test(o)?o:t?'':PUSH_URL};
/* الصندوق ومفتاحه لـ sw.js، لأنه ما يقدر يقرا localStorage. pushBox(x) يحفظ، pushBox(null) يمسح، pushBox() يقرا */
const pushBox=x=>new Promise((ok,no)=>{const q=indexedDB.open('padel-push',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onerror=()=>no(q.error);
 q.onsuccess=()=>{const d=q.result,t=d.transaction('kv',x===undefined?'readonly':'readwrite'),s=t.objectStore('kv'),r=x===undefined?s.get('box'):x?s.put(x,'box'):s.delete('box');t.oncomplete=()=>{d.close();ok(x===undefined?r.result:undefined)};t.onerror=()=>{d.close();no(t.error)}}});
const hex16=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
return{base,pushUrl,pushBox,hex16,boxNew,seal,open,Q,LV,TX,ok,score,level,encode,decode,cleanName,message,at}})();
if(typeof module!=='undefined'&&module.exports)module.exports=LVQ;
