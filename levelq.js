/* أسئلة مستوى اللاعب: مشتركة بين صفحة اللاعب (level.html) والتطبيق وsw.js.
   Q1 = الأسئلة القديمة (رمز NQ1): ما تنعرض للاعبين، وباقية عشان تنقري الأجوبة المحفوظة قبل. أجوبتها مصفوفة أرقام.
   Q2 + P2 = رمز NQ2: ما تنعرض للاعبين بعد، وباقية لنفس السبب. أجوبتها نص، حرفين لكل سؤال.
   Q + P = اللي يشوفها اللاعب (رمز NQ3): 11 مبدئي و16 أدق. نصها يبدا بحرف v. ترتيب الأسئلة والخيارات جزء من الرمز: أي تغيير فيها يحتاج رقم نسخة جديد */
const LVQ=(()=>{
const Q1=[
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
const W1={years:13,freq:12,coach:4,tours:8,serve:10,net:18,glass:20,smash:12,fit:3};
const LV=['D','D+','C-','C','C+','B','B+','A'],CUT=[15,28,40,54,66,80,92];
const TX={D:'كل لاعب بدأ من هنا. ركّز إن الكرة تعدي الشبكة وتبقى في الملعب.','D+':'الكرات السهلة صارت عندك، والزجاج هو خطوتك الجاية.','C-':'تلعب مباراة كاملة، والباقي إن ضربتك تثبت.',C:'ثابت في أغلب الكرات، وتعرف متى تتقدم للشبكة.','C+':'ثابت وتوجه الكرة، وتبني النقطة قبل ما تنهيها.',B:'تتقن أغلب الضربات تحت الضغط، ونتايجك في البطولات تبين.','B+':'أخطاؤك قليلة، وتغيّر لعبك على حسب الخصم.',A:'تتحكم في المباراة من أولها لآخرها.'};
const ok1=a=>Array.isArray(a)&&a.length===Q1.length&&a.every((v,i)=>Number.isInteger(v)&&v>=1&&v<=Q1[i].o.length);
const score1=a=>Q1.reduce((t,q,i)=>W1[q.k]?t+W1[q.k]*(a[i]-1)/(q.o.length-1):t,0);
/* أقل من 3 شهور: أعلى مستوى D+ مهما كانت الأجوبة */
const level1=a=>{const s=score1(a);let i=CUT.filter(c=>s>=c).length;if(a[0]===1)i=Math.min(i,1);return LV[i]};
/* ---------- NQ2 ----------
   o = أزرار، n = 10 كرات (n نص زر الصفر). f(m) = السؤال الصغير بعد الجواب m (أزرار o أو كرات n)، أو null. v(m,s) = ترتيب المستوى في LV. mix = ترتيب الخيارات عشوائي. two = زرين في السطر */
const YN=['لا','إي'],HIT='من 10، كم تضبط؟',up=(...c)=>n=>c.filter(x=>n>=x).length; // up(3,6): أقل من 3 = 0، من 3 = 1، من 6 = 2
const yes=(q,o=YN)=>m=>m>=8?{q,o}:null;
const Q2=[
 {k:'years',l:'يلعب من',q:'من متى تلعب بادل؟',h:'اختر آخر وحدة كملتها.',two:1,o:['توّي بديت','3 شهور','6 شهور','سنة','سنتين','4 سنوات+']},
 {k:'freq',l:'بالشهر',q:'كم مرة تلعب بالشهر؟',h:'احسبها على آخر 3 شهور.',two:1,o:['أقل من مرة','مرة','2 أو 3','من 4 إلى 7','من 8 إلى 15','16 أو أكثر']},
 {k:'tours',l:'البطولات',q:'كم بطولة لعبت؟',h:'الودية تنحسب.',two:1,o:['ولا وحدة','1 أو 2','من 3 إلى 6','7 أو أكثر']},
 {k:'serve',l:'الإرسال',q:'الإرسال',h:'من 10 إرسالات، كم وحدة تضبط من أول محاولة؟',n:'ولا وحدة',f:yes('تختار مكانها؟',['لا','أحيانًا','غالبًا']),v:(m,s)=>m>=8?1+s:up(4,7)(m)},
 {k:'glass',l:'الزجاج',q:'رد الزجاج الخلفي',h:'ضربة أرضية متوسطة، ارتدت من الزجاج اللي وراك. من 10، كم ترجّع؟',n:'ولا وحدة',f:yes('تختار وين تروح؟'),v:(m,s)=>m>=8?2+s:up(3,6)(m)},
 {k:'net',l:'الفولي',q:'الفولي',h:'أنت عند الشبكة، وترد الكرة قبل ما تلمس الأرض. من 10، كم ترد؟',n:'ما أطلع للشبكة',f:yes('تختار مكانها؟'),v:(m,s)=>m>=8?2+s:up(3,5)(m)},
 {k:'lob',l:'اللوب',q:'اللوب',h:'كرة عالية من ورا، تعدي الخصمين وتنزل قريب من زجاجهم. من 10، كم تضبط؟',n:'ما ألعب لوب',v:up(1,4,6,8)},
 {k:'over',l:'لوب عليه',q:'لوب عليك',h:'كرة عالية فوق راسك وأنت عند الشبكة. وش تسوي غالبًا؟',mix:1,o:['أتركه يعدي','سماش بقوة','أرجّعه بهدوء','بانديخا','بانديخا أو سماش'],d:['','','وأرجع ورا','ضربة هادية فوق الراس وأبقى قدام','أختار بينهم'],f:m=>m?{q:HIT,n:'ولا وحدة'}:null,v:(m,s)=>{if(!m)return 0;const n=s-1;return n<5?1:n<6||m<3?2:m===4&&n>=8?4:3}},
 {k:'fit',l:'اللياقة',q:'تلعب ساعة ونص متواصلة، وش يصير؟',o:['أتعب بدري','أتعب بآخرها','أكملها مرتاح','ألعب زيادة']},
 {k:'hand',l:'اليد',q:'بأي يد تلعب؟',h:'لملفك كلاعب، وما يأثر على مستواك.',o:['اليمين','اليسار']},
 {k:'side',l:'الجهة',q:'أي جهة تفضّل؟',h:'لملفك كلاعب، وما يأثر على مستواك. شريكك وجهتك يتغيرون في البطولة.',o:['اليمين','اليسار','عادي']}];
const G=['الزجاج','الشبكة','من ورا','القرار','النتايج'];
const P2=[
 {g:0,k:'fast',l:'الزجاج الخلفي',q:'رد الزجاج الخلفي',h:'هالمرة ضربة أرضية قوية وسريعة، ارتدت من الزجاج اللي وراك. من 10، كم ترجّع؟',n:'ولا وحدة',f:yes('تصعّبها على الخصم؟'),v:(m,s)=>m>=8?3+s:1+up(3,6)(m)},
 {g:0,k:'double',l:'الزجاج المزدوج',q:'رد الزجاج المزدوج',h:'الكرة ضربت الزجاج الجانبي ثم الخلفي. من 10، كم ترجّع؟',n:'ما ألحق عليها',f:yes('تهاجم من بعضها؟'),v:(m,s)=>m>=8?3+s:1+up(1,4,7)(m)},
 {g:0,k:'bajada',l:'الباخادا',q:'لوب ارتد عالي من زجاجك',h:'طلع من الزجاج الخلفي وصار فوق راسك. وش تسوي؟',mix:1,o:['أنتظره ينزل','أرفعه لوب','باخادا'],d:['','','أضربه لتحت بقوة'],f:m=>m===2?{q:HIT,n:'ولا وحدة'}:null,v:(m,s)=>m<2?2+m:3+up(5,7)(s-1)},
 {g:1,k:'volleys',l:'فولي ورا فولي',q:'فولي ورا فولي',h:'الخصمين يضربون عليك بقوة وأنت عند الشبكة. كم كرة ترد ورا بعض قبل ما تضيع منك؟',two:1,o:['1 أو أقل','2','3 أو 4','5 أو أكثر'],f:m=>m===3?{q:'تنتهي لكم غالبًا؟',o:YN}:null,v:(m,s)=>m<3?1+m:3+s},
 {g:1,k:'bandeja',l:'البانديخا',q:'البانديخا',h:'ضربة هادية فوق الراس، تنزل عميقة وترجع أنت للشبكة. من 10، كم تضبط؟',n:'ما ألعبها',v:m=>1+up(1,4,7,9)(m)},
 {g:1,k:'vibora',l:'الفيبورا',q:'الفيبورا',h:'مثل البانديخا، بس أسرع وبدوران جانبي. من 10، كم تضبط؟',n:'ما ألعبها',v:m=>2+up(1,4,7)(m)},
 {g:1,k:'smash',l:'السماش',q:'السماش',h:'الخصم رفع لوب قصير، وأنت قريب من الشبكة. من 10، كم مرة تنهي النقطة بالسماش؟',n:'ولا وحدة',f:yes('بأكثر من طريقة؟'),v:(m,s)=>m>=8?3+s:1+up(3,6)(m)},
 {g:2,k:'return',l:'رد الإرسال',q:'رد الإرسال',h:'من 10 إرسالات عليك، كم ترجّع؟',n:'ولا وحدة',f:yes('وين تروح أغلبها؟',['أي مكان','لوب أو واطية','عند رجولهم']),v:(m,s)=>m>=8?2+s:1+up(5)(m)},
 {g:2,k:'chiquita',l:'التشيكيتا',q:'التشيكيتا',h:'كرة هادية من ورا، تنزل عند رجول الخصم وهو عند الشبكة. من 10، كم تضبط؟',n:'ما ألعبها',v:m=>2+up(1,5,8)(m)},
 {g:2,k:'deflob',l:'اللوب الدفاعي',q:'لوب دفاعي',h:'محصور ورا وترفع كرة عالية حتى تاخذ وقت. من 10، كم مرة تعدي الخصمين؟',n:'ولا وحدة',v:m=>1+up(3,5,7,9)(m)},
 {g:2,k:'errors',l:'الأخطاء السهلة',q:'الأخطاء السهلة',h:'كرة سهلة وتضيعها بدون ضغط من الخصم. كم مرة تصير لك في الشوط الواحد؟',o:['3 مرات أو أكثر','مرتين','مرة','مرة كل شوطين','نادرًا'],v:m=>1+m},
 {g:3,k:'ground',l:'كرة سهلة ورا',q:'ضربة أرضية سهلة عليك',h:'أنت ورا ومرتاح، والخصمين عند الشبكة. وش تختار؟',mix:1,o:['بقوة بينهم','أرجّعها بالنص','لوب وأتقدم','لوب أو تشيكيتا'],v:m=>m+1+(m===3)},
 {g:3,k:'afterlob',l:'بعد اللوب',q:'لوبك ضبط',h:'الخصمين رجعوا ورا. وش تسوي؟',mix:1,o:['أنتظر ورا','أتقدم لحالي','نتقدم للشبكة','نتقدم خطوة خطوة'],v:m=>m+1+(m===3)},
 {g:3,k:'cover',l:'تغطية الشريك',q:'شريكك انسحب لجهتك',h:'راح يرد كرة في جهتك، وصارت جهته فاضية. وش تسوي؟',mix:1,o:['أثبت في مكاني','أفسح له وأنتظر','أروح لجهته لين يرجع','آخذ جهته ونكمل مبدلين'],v:m=>m+1+(m===3)},
 {g:3,k:'hard',l:'كرة صعبة',q:'كرة بالكاد لحقتها',h:'الخصم ضرب بعيد عنك، ووصلت للكرة وأنت تركض. كيف ترجّعها؟',mix:1,o:['أضربها بقوة وأحاول أنهي النقطة','أرجّعها كيف ما كان','أرفعها لوب عالي وأرجع لمكاني','لوب أو كرة واطية، حسب مكان الخصمين'],v:m=>m+1+(m===3)},
 {g:4,k:'cat',l:'أعلى فئة',q:'أعلى فئة لعبتها ببطولة مفتوحة؟',two:1,o:['ما لعبت','D','C','B','A']},
 {g:4,k:'stage',l:'وصل فيها',q:'وين وصلت فيها؟',o:['ما لعب','خرجت من الأول','فزت بمباراة','نصف النهائي','النهائي','أخذتها'],hide:0}];
/* أول نسخة من الأدق (v75) كان آخرها سؤال «آخر 10 مباريات»، وبعض أجوبتها بكلمات ثانية. اللي وصل منها يبقى بمستواه وكلامه */
const OLD={errors:['13 أو أكثر','من 9 إلى 12','من 6 إلى 8','من 3 إلى 5','2 أو أقل'],cover:['أبقى بجهتي','أبعد عنه','أغطي جهته','أغطيه ونبدّل'],hard:['أنهي النقطة','أرجّعها وبس','لوب عالي','أبعدها عنهم']};
const ALL2=[...Q2,...P2],NQ2=Q2.length,N2=ALL2.length,ix2=k=>ALL2.findIndex(q=>q.k===k),of2=k=>ALL2[ix2(k)];
/* ---------- NQ3: نفس الأسئلة، بس اليد والجهة صارت في صفحة «العب مع نقطة»، ومكانها خلفية المضرب والأخطاء السهلة ---------- */
const Q=[...['years','freq','tours'].map(of2),
 {k:'racket',l:'رياضة مضرب',q:'لعبت تنس أو اسكواش قبل البادل؟',h:'أو أي رياضة مضرب ثانية.',o:['لا','أحيانًا','بانتظام، سنة أو أكثر','في نادي أو بطولات']},
 ...['serve','glass','net','lob','over','errors','fit'].map(of2)];
const P=P2.filter(q=>q.k!=='errors');
const ALL=[...Q,...P],NQ=Q.length,N=ALL.length,ix=k=>ALL.findIndex(q=>q.k===k);
/* ضربات متقدمة ما تنسأل للي مهاراته D أو D+، وتنكتب zz */
const HARD=['bajada','vibora','chiquita'],SKIP=[35,35];
const SK=[['serve','الإرسال'],['glass','الزجاج'],['net','الفولي'],['over','لوب عليك'],['lob','اللوب'],['errors','الثبات']];
/* الجواب [m,s]: m رقم الخيار أو عدد الكرات. s جواب السؤال الصغير من 1، و0 يعني ما فيه (الكرات: العدد + 1) */
const okIn=(A,i,x)=>{const q=A[i];if(!q||!Array.isArray(x))return false;const[m,s]=x;if(!Number.isInteger(m)||!Number.isInteger(s)||m<0||m>(q.o?q.o.length-1:10))return false;const f=q.f&&q.f(m);return f?s>=1&&s<=(f.o?f.o.length:11):s===0};
const okA=(i,x)=>okIn(ALL,i,x);
const D36=c=>c.charCodeAt(0)<58?+c:c.charCodeAt(0)-87,pack=L=>L.map(x=>x[0].toString(36)+x[1].toString(36)).join(''),unpack=a=>a.match(/../g).map(t=>[D36(t[0]),D36(t[1])]);
const okS2=a=>{if(!/^[0-9a-z]+$/.test(a)||![NQ2*2,N2*2,N2*2+2].includes(a.length))return false;const L=unpack(a),z=L[N2];if(!L.slice(0,N2).every((x,i)=>okIn(ALL2,i,x))||z&&(z[0]>10||z[1]))return false;return L.length===NQ2||(L[ix2('cat')][0]===0)===(L[ix2('stage')][0]===0)};
/* v ثم المبدئي ثم اليد (2 = ما قال) والجهة (3 = ما قال) ثم الأدق */
const v3=a=>typeof a==='string'&&a[0]==='v',un3=a=>{const L=unpack(a.slice(1));return{L:[...L.slice(0,NQ),...L.slice(NQ+2)],hand:L[NQ],side:L[NQ+1]}};
const okS3=a=>{if(!/^v[0-9a-z]+$/.test(a)||![NQ*2+5,N*2+5].includes(a.length))return false;const{L,hand:h,side:d}=un3(a);if(h[0]>2||h[1]||d[0]>3||d[1]||!L.slice(0,NQ).every((x,i)=>okA(i,x)))return false;if(L.length===NQ)return true;const adv=isAdv(L);
 return L.every((x,i)=>!adv&&HARD.includes(ALL[i].k)?x[0]===35&&x[1]===35:okA(i,x))&&(L[ix('cat')][0]===0)===(L[ix('stage')][0]===0)};
const okS=a=>typeof a==='string'&&(v3(a)?okS3(a):okS2(a));
const val3=(L,k)=>ALL[ix(k)].v(...L[ix(k)]),isAdv=L=>near(mean(SK.map(s=>Math.min(val3(L,s[0]),4))))>=2;
const code=(L,h,d,full)=>'v'+pack([...L.slice(0,NQ),[h===0||h===1?h:2,0],[d>=0&&d<3?d:3,0],...(full?P.map((q,j)=>!isAdv(L)&&HARD.includes(q.k)?SKIP:L[NQ+j]):[])]);
const ok=a=>okS(a)||ok1(a);
const mean=L=>L.reduce((t,x)=>t+x,0)/L.length,near=x=>Math.ceil(x-.5-1e-9); // النص ينزل
const val=(L,i)=>ALL2[i].v(...L[i]);
function calc2(a){const L=unpack(a),m=k=>L[ix2(k)][0],full=L.length>=N2;
 /* الخبرة سقف بس. الزجاج والشبكة: النتيجة ما تعلى أكثر من درجة فوق الأضعف بينهم */
 const cap=Math.min([1,2,3,7,7,7][m('years')],m('freq')<2?3:7,m('tours')?7:3);
 const sk=['serve','glass','net','lob','over'].map(k=>val(L,ix2(k))),base=Math.min(near(mean(sk)),sk[1]+1,sk[2]+1,cap,4);let l=base,r={full};
 if(full){const V=P2.map((q,j)=>q.v?val(L,NQ2+j):null),of=g=>P2.map((q,j)=>q.g===g&&q.v?V[j]:null).filter(x=>x!==null),gs=[0,1,2,3].map(g=>mean(of(g))),all=mean(V.filter(x=>x!==null)),w=L[N2]?L[N2][0]:5,c=m('cat'),t=m('stage');
  l=near(all+(w>=7?.15:w<=3?-.15:0));l=Math.min(l,5,near(gs[0])+1,near(gs[1])+1,cap);const skill=l;
  if(l===5){const b=c===4||c===3&&t>=2||c===2&&t>=3;if(!b)l=4;else if(all>=4.7&&cap>5){if(c===4&&t>=2)l=7;else if(c===3&&t>=3)l=6}}
  if(base<4)l=Math.min(l,base+1);
  const hi=Math.max(...gs),lo=Math.min(...V.filter(x=>x!==null));r.best=hi-Math.min(...gs)>.01?G[gs.indexOf(hi)]:'';r.work=P2.filter((q,j)=>V[j]===lo&&lo<5).slice(0,2).map(q=>q.l);r.need=skill===5&&l===4&&base===4}
 if(m('fit')===0){l=Math.max(0,l-1);r.fit=1}
 r.i=l;return r}
/* NQ3. نفس قواعد NQ2 مع: الأخطاء السهلة تدخل في المبدئي، ولاعب المضرب المنتظم سقف خبرته أعلى درجة، وأضعف جواب في الأدق قيمته D+ فما يكفي لحاله يرفع D.
   bars = [المهارة، رقم المستوى] للأشرطة. low = المستوى وقف عند سقف الخبرة، وضرباته أعلى */
function calc3(a){const{L}=un3(a),m=k=>L[ix(k)][0],full=L.length>NQ,yr=m('years');
 const cap=Math.min([1,2,3,7,7,7][yr]+(yr<3&&m('racket')>1?1:0),m('freq')<2?3:7,m('tours')?7:3);
 const sk=SK.map(s=>Math.min(val3(L,s[0]),4)),raw=Math.min(near(mean(sk)),sk[1]+1,sk[2]+1,4),base=Math.min(raw,cap);let l=base,r={full,adv:isAdv(L),low:raw>cap};
 const pickBest=(V,n)=>{const hi=Math.max(...V);return hi-Math.min(...V)>.01?n[V.indexOf(hi)]:''};
 if(!full){const lo=Math.min(...sk);r.bars=SK.map((s,j)=>[s[1],sk[j]]);r.best=pickBest(sk,SK.map(s=>s[1]));r.work=lo<4?SK.filter((s,j)=>sk[j]===lo).slice(0,2).map(s=>s[1]):[]}
 else{const it=[...P.map((q,j)=>({q,x:L[NQ+j]})).filter(o=>o.q.v&&o.x[0]!==35),{q:ALL[ix('errors')],x:L[ix('errors')]}].map(o=>({l:o.q.l,g:o.q.g,v:o.q.v(...o.x)})),gs=[0,1,2,3].map(g=>mean(it.filter(o=>o.g===g).map(o=>o.v))),all=mean(it.map(o=>o.v)),c=m('cat'),t=m('stage');
  const free=Math.min(near(all),5,near(gs[0])+1,near(gs[1])+1);l=Math.min(free,cap);r.low=free>cap&&cap<4;const skill=l;
  if(l===5){const b=c===4||c===3&&t>=2||c===2&&t>=3;if(!b)l=4;else if(all>=4.7&&cap>5){if(c===4&&t>=2)l=7;else if(c===3&&t>=3)l=6}}
  if(l<2)l=all>=(base?1.05:1.5)?Math.min(1,l):0;
  if(base<4)l=Math.min(l,base+1);
  const lo=Math.min(...it.map(o=>o.v));r.bars=gs.map((g,j)=>[G[j],(l<1||near(mean(sk))<1)&&g<1.5?0:Math.min(near(g),5)]);r.best=pickBest(gs,G);r.work=lo<5?it.filter(o=>o.v===lo).slice(0,2).map(o=>o.l):[];r.need=skill===5&&l===4&&base===4}
 if(m('fit')===0){l=Math.max(0,l-1);r.fit=1}
 r.i=l;return r}
/* شريط كل جزء خلص (p = كم جزء)، قبل ما تكتمل باقي الأجوبة */
const partBars=(A,p)=>{const adv=isAdv(A),low=near(mean(SK.map(s=>Math.min(val3(A,s[0]),4))))<1;return[0,1,2,3].slice(0,p).map(g=>{const v=P.filter(q=>q.g===g&&q.v&&(adv||!HARD.includes(q.k))).map(q=>val3(A,q.k));if(g===2)v.push(val3(A,'errors'));const m=mean(v);return low&&m<1.5?0:Math.min(near(m),5)})};
const calc=a=>v3(a)?calc3(a):calc2(a);
const level=a=>typeof a==='string'?LV[calc(a).i]:level1(a);
/* اليد والجهة في NQ3: رقم برا الخيارات يعني اللاعب ما قال */
const at=(a,k)=>v3(a)?(k==='hand'||k==='side'?un3(a)[k]:un3(a).L[ix(k)])[0]+1:typeof a==='string'?unpack(a)[ix2(k)][0]+1:a[Q1.findIndex(q=>q.k===k)];
const kind=a=>typeof a!=='string'?'قديم':a.length>(v3(a)?NQ*2+5:NQ2*2)?'دقيق':'مبدئي';
/* الأجوبة كسطور [العنوان، الجواب] لتطبيق المنظّم */
const cnt=(q,n)=>n?n+' من 10':q.n;
const row=(q,m,s,o)=>{const f=q.f&&q.f(m);return q.hide===m?null:[q.l,(q.o?(o||q.o)[m]:cnt(q,m))+(f?' · '+(f.o?f.q+' '+f.o[s-1]:cnt(f,s-1)):'')]};
const rows=a=>{if(typeof a!=='string')return Q1.map((q,i)=>[q.l,q.o[a[i]-1]]);
 if(v3(a)){const{L,hand:h,side:d}=un3(a),R=L.map(([m,s],i)=>m===35?null:row(ALL[i],m,s));R.splice(NQ,0,...[['hand',h],['side',d]].map(([k,x])=>of2(k).o[x[0]]?[of2(k).l,of2(k).o[x[0]]]:null));return R.filter(Boolean)}
 return unpack(a).map(([m,s],i)=>i===N2?['آخر 10 مباريات','فاز '+m]:row(ALL2[i],m,s,a.length>N2*2&&OLD[ALL2[i].k])).filter(Boolean)};
/* الرمز: NQ3- (أو NQ2- للي قبل) ثم الأجوبة ثم حرف يكشف النسخ الناقص. NQ1 القديم ينقري ويطلع بمستواه القديم */
const chk1=d=>[...d].reduce((t,c,i)=>(t+(+c)*(i%9+1))%10,0),chk=d=>[...d].reduce((t,c,i)=>(t+D36(c)*(i%35+1)+i)%36,0).toString(36);
const encode=a=>v3(a)?'NQ3-'+a.slice(1)+chk(a.slice(1)):typeof a==='string'?'NQ2-'+a+chk(a):'NQ1-'+a.join('')+chk1(a.join(''));
const latin=t=>String(t||'').slice(0,4000).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'');
function decode(t){t=latin(t);let a=null,m=new RegExp('NQ3[-–—\\s]*([0-9a-z]{'+(NQ*2+4)+'}|[0-9a-z]{'+(N*2+4)+'})([0-9a-z])(?![0-9a-z])','i').exec(t);
 if(m){a=m[1].toLowerCase();if(chk(a)!==m[2].toLowerCase())return null;a='v'+a}
 else if(m=/NQ2[-–—\s]*([0-9a-z]{22}|[0-9a-z]{56}|[0-9a-z]{58})([0-9a-z])(?![0-9a-z])/i.exec(t)){a=m[1].toLowerCase();if(chk(a)!==m[2].toLowerCase())return null}
 else{m=/NQ1[-–—\s]*(\d{11})(\d)(?!\d)/i.exec(t);if(!m||chk1(m[1])!==+m[2])return null;a=[...m[1]].map(Number)}
 if(!ok(a))return null;const n=/الاسم\s*:\s*([^\n]+)/.exec(t);return{a,name:n?cleanName(n[1]):''}}
const cleanName=n=>String(n||'').replace(/[<>"`&]/g,'').replace(/\s+/g,' ').trim().slice(0,30);
const message=(name,a)=>`الاسم: ${cleanName(name)}\nالمستوى: \u2066${level(a)}\u2069\nالرمز: \u2066${encode(a)}\u2069`;
/* الإرسال المباشر: الطلب يتشفر في جوال اللاعب بمفتاح المنظّم العام (ECDH P-256 + AES-GCM). اللي يفتح الصندوق من النت يشوف نص مشفر، والمفتاح السري في أجهزة المنظّم بس */
const E={name:'ECDH',namedCurve:'P-256'},b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),ub=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const boxKey=async(priv,pub,eph)=>{const z=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256)),m=new Uint8Array(z.length+eph.length);m.set(z);m.set(eph,z.length);return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',m),'AES-GCM',false,['encrypt','decrypt'])};
const boxNew=async()=>{const k=await crypto.subtle.generateKey(E,true,['deriveBits']);return{pub:b64(await crypto.subtle.exportKey('raw',k.publicKey)),key:b64(await crypto.subtle.exportKey('pkcs8',k.privateKey))}};
/* id = خانة الطلب في الصندوق، وتدخل في التشفير عشان ما تنفع نسخة منه في خانة ثانية */
async function seal(pub,id,r){const k=await crypto.subtle.generateKey(E,true,['deriveBits']),eph=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)),iv=crypto.getRandomValues(new Uint8Array(12)),te=new TextEncoder();
 const key=await boxKey(k.privateKey,await crypto.subtle.importKey('raw',ub(pub),E,false,[]),eph);
 return'v1.'+b64(eph)+'.'+b64(iv)+'.'+b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:te.encode(id)},key,te.encode(JSON.stringify({n:cleanName(r.name),a:typeof r.a==='string'?r.a:r.a.join(''),t:r.t,i:r.i}))))}
/* يرجع {id,dev,name,a,t} (dev = نفس الجهاز ونفس الاسم) أو null لأي شي خربان أو مو من صفحتنا */
async function dec(key,id,txt){if(typeof txt!=='string'||txt.length>1500)throw 0;const[v,e,iv,c]=txt.split('.');if(v!=='v1')throw 0;const eph=ub(e);
 const k=await boxKey(await crypto.subtle.importKey('pkcs8',ub(key),E,false,['deriveBits']),await crypto.subtle.importKey('raw',eph,E,false,[]),eph);
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(iv),additionalData:new TextEncoder().encode(id)},k,ub(c))))}
/* خانة خربانة؟ (ما تنفك بمفتاحنا أصلًا). اللي ينفك وأجوبته ما نعرفها، أو رمزه من نسخة أحدث، مو خربان: يمكن لاعب من صفحة أجدد من التطبيق، فما ينمسح */
const junk=async(key,id,txt)=>{if(typeof txt==='string'&&txt.length<=1500&&/^v([2-9]|\d\d)\./.test(txt))return false;try{await dec(key,id,txt);return false}catch(_){return true}};
async function open(key,id,txt){try{const o=await dec(key,id,txt),a=/^\d{11}$/.test(o.a)?[...o.a].map(Number):typeof o.a==='string'?o.a:null,name=cleanName(o.n);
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
/* عداد الرابط: o فتح، f كمّل المبدئي، s أرسل بياناته. a b c d كمّل جزء الزجاج، الشبكة، من ورا، القرار. w فتح صورة المشاركة. h m l رأيه: مستواه أعلى، مضبوط، أقل.
   كل جوال ينحسب مرة لكل خطوة، وما ينكتب عنه إلا الخطوة واليوم.
   الخانات في صندوق لحالها (كود الطلبات وأوله صفر)، فما تملأ صندوق الطلبات. t = المجموع القديم اللي يضغطه تطبيق المنظّم (o f s)، وt2 للباقي: منفصل عشان نسخة قديمة من التطبيق ما تمسحه */
const CT='ofs',CT2='abcdwhml',ctBox=c=>'0'+String(c).slice(1),ctKey=k=>/^[ofsabcdwhml]\d{6}[0-9a-f]{8}$/.test(k);
function ctSum(g){const sum=(C,tk)=>{const days={},add=(d,i,n)=>{(days[d]=days[d]||[...C].map(()=>0))[i]+=n};let t=null;try{t=JSON.parse(g[tk])}catch(_){}
 for(const[d,v]of Object.entries(t||{}))if(/^\d{6}$/.test(d)&&Array.isArray(v))v.slice(0,C.length).forEach((n,i)=>Number.isInteger(n)&&n>0&&add(d,i,n));
 for(const k of Object.keys(g))if(ctKey(k)&&C.includes(k[0]))add(k.slice(1,7),C.indexOf(k[0]),1);
 return{all:Object.values(days).reduce((a,v)=>a.map((n,i)=>n+v[i]),[...C].map(()=>0)),days}},x=sum(CT,'t'),y=sum(CT2,'t2');return{...x,all2:y.all,days2:y.days}}
const ctDay=()=>{const d=new Date();return String(d.getFullYear()*10000+d.getMonth()*100+100+d.getDate()).slice(2)};
let ctM=null;const ctOn={};
/* يفشل بصمت، وما يوقف الصفحة ولا الإرسال. الخانة نفسها تنعاد لو فشل. 403 يا إن الخانة انكتبت قبل، يا إن الصندوق ما انخلق بعد، فنتأكد بقراءة */
function visit(c,steps){try{if(!ctM)ctM=JSON.parse(localStorage.getItem('nuqta-level-ct')||'null')}catch(_){}if(!ctM||ctM.b!==c)ctM={b:c};
 const m=ctM,keep=()=>{try{localStorage.setItem('nuqta-level-ct',JSON.stringify(m))}catch(_){}};
 for(const i of steps){let x=m[i];if(!x||!ctKey(x.k))x=m[i]={k:i+ctDay()+hex16().slice(8)};const on=c+x.k;if(x.d||ctOn[on])continue;ctOn[on]=1;keep();
  fetch(base()+ctBox(c)+'?updateMask.fieldPaths=g.'+x.k+'&mask.fieldPaths=s&currentDocument.exists=true',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{g:{mapValue:{fields:{[x.k]:{stringValue:''}}}}}})}).then(r=>r.ok||r.status===403&&fetch(base()+ctBox(c)+'?mask.fieldPaths=g.'+x.k).then(y=>y.ok?y.json():{}).then(d=>!!((((d.fields||{}).g||{}).mapValue||{}).fields||{})[x.k])).then(y=>{if(y){x.d=1;keep()}}).catch(()=>{}).then(()=>{delete ctOn[on]})}}
return{ctBox,ctSum,ctKey,code,isAdv,partBars,HARD,SK,Q2,P2,ctDay,visit,base,pushUrl,pushBox,hex16,boxNew,seal,open,junk,Q1,Q,P,G,ALL,LV,TX,ok,okA,pack,score1,calc,level,kind,rows,encode,decode,cleanName,message,at}})();
if(typeof module!=='undefined'&&module.exports)module.exports=LVQ;
