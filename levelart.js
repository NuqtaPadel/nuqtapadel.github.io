/* رسومات أسئلة المستوى. الضربات ملفات في pics/، والباقي (الرزنامة، الكاسات، الشجرة…) ينرسم هنا ويتعبى حسب جواب اللاعب.
   LVA.html(k, m, en): m الجواب أو undefined. الألوان ثابتة بالفاتح والداكن */
var LVA=(function(){
var NV='#10263B',CT='#1C55B5',DB='#123F8C',LM='#CDEB4B',SK='#A9C3EA',LT='#BBD0F0',MU='#8FAEDD',W='#fff',DM='#54626F';
var FILES=['serve','glass','net','lob','over','fast','double','bajada','volleys','bandeja','vibora','smash','return','chiquita','deflob','errors','ground','afterlob','cover','hard'];
var rr=function(x,y,w,h,q,c){return'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+q+'" fill="'+c+'"/>'};
var ln=function(d,c,w,x){return'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"'+(x||'')+'/>'};
var tx=function(x,y,t,s,c){return'<text x="'+x+'" y="'+y+'" font-size="'+s+'" fill="'+c+'" text-anchor="middle">'+t+'</text>'};
var ball=function(x,y,r){var a=r*.72,b=r*.62;return'<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="'+LM+'" stroke="'+NV+'" stroke-width="2.6"/><path d="M'+-a+' '+-b+'Q0 0 '+-a+' '+b+'M'+a+' '+-b+'Q0 0 '+a+' '+b+'" fill="none" stroke="#fff" stroke-width="'+r*.17+'"/></g>'};
var floor=rr(0,340,700,60,0,CT)+rr(0,338,700,6,0,W),ray='<path d="M700 0H470L620 340H700Z" fill="'+LT+'"/>';
var cup=function(x,y,k,on){return'<g transform="translate('+x+' '+y+') scale('+k+')"><path d="M-27 -40Q-50 -38 -42 -14Q-36 0 -20 -4M27 -40Q50 -38 42 -14Q36 0 20 -4" fill="none" stroke="'+(on?NV:MU)+'" stroke-width="7" stroke-linecap="round"/><path d="M-28 -52H28Q28 6 5 12V28H18V40H-18V28H-5V12Q-28 6 -28 -52Z" fill="'+(on?LM:LT)+'" stroke="'+(on?NV:MU)+'" stroke-width="4" stroke-linejoin="round"/>'+(on?'<path d="M-16 -42Q-16 -14 -8 -4" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>':'')+'</g>'};
var A={
 /* 4 رزنامات، كل وحدة سنة، وكل كرة 3 شهور */
 years:function(m,en){var n=m===undefined?0:[0,1,2,4,8,16][m],o=floor,i,j;for(i=0;i<4;i++){var x=en?110+i*160:590-i*160,on=n>i*4;
  o+=rr(x-66,80,132,230,16,W)+'<path d="M'+(x-66)+' 126V96Q'+(x-66)+' 80 '+(x-50)+' 80H'+(x+50)+'Q'+(x+66)+' 80 '+(x+66)+' 96V126Z" fill="'+(on?DB:MU)+'"/>'+rr(x-40,64,12,34,6,NV)+rr(x+28,64,12,34,6,NV)+tx(x,194,i+1,58,on?NV:MU)+tx(x,224,en?(i?'years':'year'):['سنة','سنتين','سنوات','سنوات'][i],20,on?DM:MU);
  for(j=0;j<4;j++){var bx=x+(en?j-1.5:1.5-j)*29;o+=n>i*4+j?ball(bx,272,12):'<circle cx="'+bx+'" cy="272" r="10" fill="#E3EDFB"/>'}}return o},
 /* رزنامة شهر، وكل كرة يوم لعب */
 freq:function(m,en){var n=m===undefined?0:[0,1,3,5,11,18][m],ord=[17,3,24,12,8,27,20,1,15,6,29,10,22,4,13,25,18,7],o='<path d="M120 100V64Q120 44 140 44H560Q580 44 580 64V100Z" fill="'+DB+'"/>',i;o=rr(120,44,460,322,20,W)+o;[210,350,490].forEach(function(x){o+=rr(x-6,24,12,38,6,NV)});
  for(i=0;i<30;i++){var c=i%7,x=en?158+c*64:542-c*64,y=134+Math.floor(i/7)*50;o+=ord.indexOf(i)>-1&&ord.indexOf(i)<n?ball(x,y,19):'<circle cx="'+x+'" cy="'+y+'" r="15" fill="#E3EDFB"/>'}return o},
 tours:function(m,en){var n=m===undefined?0:[0,2,5,7][m],o=floor,i;for(i=0;i<7;i++)o+=cup(en?68+i*94:632-i*94,276,i===3?1.5:.95,i<n).replace('translate('+(en?350:350)+' 276)','translate(350 260)');return o},
 fit:function(m,en){var f=m===undefined?0:[.33,.88,1,1][m],C=2*Math.PI*98,o='<circle cx="350" cy="204" r="150" fill="#fff"/>',i,d='';for(i=0;i<12;i++){var a=i*Math.PI/6,s=Math.sin(a),c=Math.cos(a);d+='M'+(350+s*122).toFixed(1)+' '+(204-c*122).toFixed(1)+'L'+(350+s*134).toFixed(1)+' '+(204-c*134).toFixed(1)}
  return rr(328,28,44,28,8,DB)+o+ln(d,DB,6)+'<circle cx="350" cy="204" r="98" fill="none" stroke="#E3EDFB" stroke-width="17"/>'+(f?'<circle cx="350" cy="204" r="98" fill="none" stroke="'+LM+'" stroke-width="17" stroke-dasharray="'+C*f+' '+C+'" transform="rotate(-90 350 204)"/>':'')+tx(350,214,'90',84,NV)+tx(350,250,en?'minutes':'دقيقة',26,DM)+(m===3?ball(546,204,30)+ln('M604 204h34M621 187v34',NV,8):'')},
 /* مضرب تنس، وكراته تزيد مع الجواب */
 racket:function(m){var n=m===undefined?0:m,d='',i,o=floor;for(i=-60;i<=60;i+=20){var h=Math.sqrt(1-i*i/8100)*112;d+='M'+i+' '+-h.toFixed(1)+'V'+h.toFixed(1)}for(i=-90;i<=90;i+=20){var w=Math.sqrt(1-i*i/12544)*90;d+='M'+-w.toFixed(1)+' '+i+'H'+w.toFixed(1)}
  o+='<ellipse cx="236" cy="362" rx="150" ry="10" fill="'+NV+'" opacity=".25"/><g transform="translate(250 158) rotate(24)">'+ln('M-34 104L-9 160M34 104L9 160',NV,11)+rr(-13,152,26,96,9,DB)+'<ellipse rx="90" ry="112" fill="#ffffff66"/>'+ln(d,DB,2)+'<ellipse rx="90" ry="112" fill="none" stroke="'+NV+'" stroke-width="13"/></g>';
  for(i=0;i<3;i++)o+=i<n?ball(430+i*86,304,32):'<circle cx="'+(430+i*86)+'" cy="304" r="30" fill="#E3EDFB"/>';return o},
 /* درج الفئات. o: ما لعبت، D، C، B، A */
 cat:function(m){var o=floor;['A','B','C','D'].forEach(function(l,i){var h=[214,164,114,64][i],x=70+i*142,on=m===4-i;o+=rr(x,340-h,134,h,12,on?LM:i%2?CT:DB)+tx(x+67,340-h+46,l,42,on?NV:W)+(on?cup(x+67,340-h-42,1,1):'')});return o},
 /* m: 1 خرجت من الأول، 2 فزت بمباراة، 3 نصف النهائي، 4 النهائي، 5 أخذتها */
 stage:function(m,en){var X=[600,478,356,234],Y=[318,254,190,126],o='',i,n=m||0,fx=function(x){return en?700-x:x};
  for(i=0;i<4;i++){var nx=i<3?X[i+1]:120,ny=i<3?Y[i+1]:Y[3],on=n>i+1;o+=ln('M'+fx(X[i])+' '+Y[i]+'V'+(i<3?ny:Y[3])+'H'+fx(nx),on?NV:MU,on?8:6)}
  for(i=0;i<4;i++)o+=rr(fx(X[i])-46,Y[i]-27,92,54,13,n>i?DB:W)+(n>i?ball(fx(X[i]),Y[i],16):'');return o+cup(fx(104),132,1.7,n===5)}
};
return{files:FILES,live:A,src:function(k){return FILES.indexOf(k)>-1?'pics/'+k+'.svg':''},
 html:function(k,m,en){var s=this.src(k);return'<div class="pic'+(s?'':' lv')+'" aria-hidden="true">'+(s?'<img src="'+s+'" alt="" width="700" height="400">':A[k]?'<svg viewBox="0 0 700 400"><path d="M0 0H700V400H0Z" fill="'+SK+'"/>'+ray+A[k](m,en)+'</svg>':'')+'</div>'}};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LVA;
