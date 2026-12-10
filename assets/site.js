/* Extraa Events · shared behaviour */
(function(){
'use strict';
const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt=n=>new Intl.NumberFormat('en-IN').format(n);
const yr=$('#yr');if(yr)yr.textContent=new Date().getFullYear();
const inView=(el,cb,opt)=>{if(!el)return;new IntersectionObserver(e=>cb(e[0].isIntersecting),opt||{threshold:.2}).observe(el)};

/* ---------- nav, progress, dock, back to top ---------- */
const nav=$('#nav'),prog=$('#progress'),dock=$('#dock'),band=$('#band');let lastY=0;
function onScroll(){
  const y=scrollY,h=document.documentElement.scrollHeight-innerHeight;
  if(prog)prog.style.transform=`scaleX(${h>0?y/h:0})`;
  const menu=document.body.classList.contains('menu-open');
  if(nav&&!menu){nav.classList.toggle('hide',y>lastY+2&&y>480)}
  if(nav&&y<lastY-2)nav.classList.remove('hide');
  lastY=y;
  if(dock){const br=band?band.getBoundingClientRect().top:1e9;dock.classList.toggle('on',y>innerHeight*.7&&br>innerHeight*.6&&!menu)}
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
const burger=$('#burger');
function setMenu(o){document.body.classList.toggle('menu-open',o);if(burger){burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'Close menu':'Open menu')}if(nav)nav.classList.remove('hide');document.body.style.overflow=o?'hidden':''}
if(burger)burger.onclick=()=>setMenu(!document.body.classList.contains('menu-open'));
$$('#mmenu a').forEach((a,i)=>{if(a.classList.contains('big'))a.style.transitionDelay=(.06+i*.04)+'s';a.addEventListener('click',()=>setMenu(false))});
addEventListener('keydown',e=>{if(e.key==='Escape')setMenu(false)});

/* ---------- reveal + counters ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
$$('.rv,.rv-st').forEach(e=>io.observe(e));
function count(el){
  const to=parseFloat(el.dataset.count),dec=+(el.dataset.dec||0),suf=el.dataset.suf||'';
  if(RM){el.textContent=(dec?to.toFixed(dec):fmt(to))+suf;return}
  const t0=performance.now(),d=1400;
  (function f(t){const p=Math.min(1,(t-t0)/d),e=1-Math.pow(1-p,3),v=to*e;
    el.textContent=(dec?v.toFixed(dec):fmt(Math.round(v)))+suf;if(p<1)requestAnimationFrame(f)})(t0);
}
const cio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){count(e.target);cio.unobserve(e.target)}}),{threshold:.6});
$$('[data-count]').forEach(e=>cio.observe(e));

/* ---------- carousels ---------- */
$$('.car').forEach(car=>{
  const tr=$('.car-track',car),prev=$('.car-prev',car),next=$('.car-next',car),bar=$('.car-bar i',car);
  if(!tr)return;
  const step=()=>{const k=tr.children[1],a=tr.children[0];return k?k.offsetLeft-a.offsetLeft:tr.clientWidth*.8};
  function upd(){
    const max=tr.scrollWidth-tr.clientWidth;
    if(prev)prev.disabled=tr.scrollLeft<4;
    if(next)next.disabled=tr.scrollLeft>max-4;
    if(bar){const vis=tr.clientWidth/tr.scrollWidth;bar.style.width=Math.max(12,vis*100)+'%';bar.style.transform=`translateX(${max>0?(tr.scrollLeft/max)*(100/vis-100):0}%)`}
  }
  if(prev)prev.onclick=()=>tr.scrollBy({left:-step(),behavior:RM?'auto':'smooth'});
  if(next)next.onclick=()=>tr.scrollBy({left:step(),behavior:RM?'auto':'smooth'});
  tr.addEventListener('scroll',()=>requestAnimationFrame(upd),{passive:true});addEventListener('resize',upd);upd();setTimeout(upd,400);
  /* mouse drag (touch already scrolls natively) */
  let down=false,sx=0,sl=0,moved=false;
  tr.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;down=true;moved=false;sx=e.clientX;sl=tr.scrollLeft});
  addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-sx;if(Math.abs(dx)>6&&!moved){moved=true;tr.classList.add('drag')}if(moved)tr.scrollLeft=sl-dx});
  addEventListener('pointerup',()=>{if(!down)return;down=false;if(moved){tr.classList.remove('drag');const s=step(),i=Math.round(tr.scrollLeft/s);tr.scrollTo({left:i*s,behavior:'smooth'})}});
  tr.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
  tr.addEventListener('dragstart',e=>e.preventDefault());
});

/* ---------- tabs ---------- */
$$('[data-tabs]').forEach(g=>{
  const tabs=$$('.tab[data-t]',g),panels=$$('.tpanel[data-p]',g.hasAttribute('data-global')?document:g);
  function show(id,push){
    const t=tabs.find(x=>x.dataset.t===id)||tabs[0];id=t.dataset.t;
    tabs.forEach(x=>{const on=x===t;x.classList.toggle('on',on);x.setAttribute('aria-selected',on)});
    panels.forEach(p=>{const on=p.dataset.p===id;p.hidden=!on;if(on){p.style.animation='none';void p.offsetWidth;p.style.animation=''}});
    if(push&&g.dataset.tabs==='hash')history.replaceState(null,'','#'+id);
    if(push)t.scrollIntoView({block:'nearest',inline:'center',behavior:RM?'auto':'smooth'});
    panels.forEach(p=>{if(!p.hidden)$$('.rv,.rv-st',p).forEach(e=>e.classList.add('in'))});
    dispatchEvent(new CustomEvent('tabshow',{detail:id}));
  }
  tabs.forEach(t=>t.addEventListener('click',()=>{show(t.dataset.t,true);const bar=$('.sticky-tabs',g.parentElement)||g;if(g.dataset.jump!==undefined){const y=g.getBoundingClientRect().top+scrollY-80;if(scrollY>y)scrollTo({top:y,behavior:RM?'auto':'smooth'})}}));
  const h=location.hash.slice(1);show(tabs.some(t=>t.dataset.t===h)?h:(g.dataset.def||tabs[0].dataset.t),false);
  addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(tabs.some(t=>t.dataset.t===h))show(h,false)});
});

/* ---------- selector + stage ---------- */
$$('[data-sel]').forEach(g=>{
  const bs=$$('.sel-list button',g),ps=$$('.sel-pane',g);let i=0,t=null;
  const go=n=>{i=n;bs.forEach((b,k)=>b.classList.toggle('on',k===n));ps.forEach((p,k)=>p.classList.toggle('on',k===n))};
  const stop=()=>{clearInterval(t);t=null};
  bs.forEach((b,k)=>{b.addEventListener('click',()=>{go(k);stop()});b.addEventListener('mouseenter',()=>{if(matchMedia('(hover:hover)').matches){go(k);stop()}})});
  if(!RM)t=setInterval(()=>go((i+1)%bs.length),5200);
});

/* ---------- video modal (YouTube) ---------- */
(function(){
  const reel=$('#reel');if(!reel)return;
  const box=$('#reelBox'),x=$('#reelX');let back=null;
  function open(id,portrait,title,from){
    box.classList.toggle('portrait',portrait);
    box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1" title="${title.replace(/"/g,'')}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    reel.setAttribute('aria-label',title);back=from;reel.hidden=false;requestAnimationFrame(()=>reel.classList.add('on'));document.body.style.overflow='hidden';x.focus();
  }
  function close(){reel.classList.remove('on');document.body.style.overflow='';setTimeout(()=>{reel.hidden=true;box.innerHTML=''},300);if(back)back.focus()}
  $$('.vid[data-yt]').forEach(a=>{
    const id=a.dataset.yt;
    $$('.vid-th img',a).forEach(img=>{
      const fb=()=>{if(img.dataset.local)return;if(!img.dataset.fb){img.dataset.fb=1;img.src=`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}else img.classList.add('miss')};
      img.addEventListener('error',fb);
      const chk=()=>{if(img.naturalWidth&&img.naturalWidth<=120)fb()};img.addEventListener('load',chk);if(img.complete)chk();
    });
    a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();open(id,a.hasAttribute('data-short'),a.querySelector('h3').textContent,a)});
  });
  x.onclick=close;reel.addEventListener('click',e=>{if(e.target===reel)close()});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!reel.hidden)close()});
})();

/* ---------- copy buttons ---------- */
$$('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
  const v=b.dataset.copy;
  try{await navigator.clipboard.writeText(v)}catch(e){const t=document.createElement('textarea');t.value=v;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(_){}t.remove()}
  const lab=$('span',b),old=lab?lab.textContent:'';b.classList.add('ok');if(lab)lab.textContent='Copied';
  setTimeout(()=>{b.classList.remove('ok');if(lab)lab.textContent=old},1600);
}));

/* ---------- home hero stage ---------- */
(function(){
  const stage=$('#stage');if(!stage)return;
  const cards=$$('.sc',stage),cats=$$('.cat'),toast=$('#heroToast'),tT=$('#htT'),tS=$('#htS'),gate=$('#gateN'),rings=$('#heroRings');
  const msgs=[['Card tapped · Access granted','Gate 2 · VIP Fanpit'],['Delegate checked in','Hall A · Session 2'],['Lead shared with Stall B-14','Media Expo · Day 2'],['₹250 paid · Ride pass','WE1 Carnival · Counter 3'],['₹480 paid at the bar','The Vibe · Table 6'],['Guest checked in','Dandiya Nite · Gate 1']];
  let act=0,gn=12486,hold=0,t0=0;
  function show(i){
    cards.forEach((c,k)=>{c.classList.toggle('on',k===i);c.classList.toggle('prev',k===act&&k!==i)});
    cats.forEach((c,k)=>c.classList.toggle('on',k===i));
    act=i;
    if(toast){toast.style.opacity=0;setTimeout(()=>{tT.textContent=msgs[i][0];tS.textContent=msgs[i][1];toast.style.opacity=1},380)}
    if(rings){rings.classList.remove('go');void rings.offsetWidth;rings.classList.add('go')}
    gn+=3+Math.floor(Math.random()*12);if(gate)gate.textContent=fmt(gn);
  }
  cats.forEach((c,k)=>c.addEventListener('click',()=>{hold=Date.now()+9000;show(k)}));
  show(0);
  if(!RM)setInterval(()=>{if(document.hidden||Date.now()<hold)return;show((act+1)%cards.length)},3600);
})();

/* ---------- ticketing: typed search, tier switch, notifications ---------- */
(function(){
  const typed=$('#typed');
  if(typed){const words=['Darshan Raval live','Dandiya Nite','Rajasthani Bazaar','JINNAAD concert'];let w=0,c=0,del=false;
    (function tick(){const s=words[w];typed.textContent=s.slice(0,c);
      if(!del&&c<s.length){c++;setTimeout(tick,70)}else if(!del){del=true;setTimeout(tick,1400)}else if(c>0){c--;setTimeout(tick,35)}else{del=false;w=(w+1)%words.length;setTimeout(tick,300)}})();}
  const tk=$('#ticket');
  if(tk){const sw=$$('.tsw button'),tier=$('#tTier'),tn=$$('.tn');
    sw.forEach(b=>b.addEventListener('click',()=>{sw.forEach(x=>x.setAttribute('aria-pressed',x===b));const n=b.textContent;tk.dataset.t=b.dataset.t;tier.textContent=n;tn.forEach(t=>t.textContent=n)}));}
  const ns=$$('.ntf');
  if(ns.length){const box=ns[0].parentElement;let k=0;
    function run(){ns.forEach(n=>n.classList.remove('on'));k=0;(function nx(){if(k<ns.length){ns[k].classList.add('on');k++;setTimeout(nx,900)}else setTimeout(run,3600)})()}
    inView(box,v=>{if(v&&!box.dataset.r){box.dataset.r=1;run()}});}
})();

/* ---------- entry: live gate + tap ---------- */
(function(){
  const g=$('#gate2'),ok=$('#turnOk'),r=$('#turnRings');if(!g)return;let n=4812;
  function beat(){if(r){r.classList.remove('go');void r.offsetWidth;r.classList.add('go')}
    if(ok){ok.classList.add('on');setTimeout(()=>ok.classList.remove('on'),1700)}
    n+=1+Math.floor(Math.random()*4);g.textContent=fmt(n)}
  const turn=$('.turn');let tm=null;
  inView(turn,v=>{clearInterval(tm);if(v){beat();if(!RM)tm=setInterval(beat,2800)}},{threshold:.3});
})();

/* ---------- passes ---------- */
(function(){
  const big=$('#bigPass');if(!big)return;
  const front=$('#bigFront'),cur=$('#curTier'),tiers=$$('#tiers .tier');
  big.addEventListener('click',()=>big.classList.toggle('flip'));
  tiers.forEach(t=>t.addEventListener('click',()=>{
    tiers.forEach(x=>x.setAttribute('aria-pressed',x===t));
    big.classList.remove('flip');front.src=$('img',t).src;
    cur.innerHTML=`<i style="background:${t.dataset.c}"></i>${t.dataset.n}`;
  }));
})();

/* ---------- expo flip cards ---------- */
$$('.ecard').forEach(c=>c.addEventListener('click',()=>c.classList.toggle('flip')));

/* ---------- website mock tiers ---------- */
(function(){const bs=$$('#evTiers button');bs.forEach(b=>b.addEventListener('click',()=>bs.forEach(x=>{const on=x===b;x.setAttribute('aria-pressed',on);$('small',x).textContent=on?'Selected ✓':'Select ›'})))})();

/* ---------- apps: roles ---------- */
(function(){
  const rs=$$('#roles button');if(!rs.length)return;let k=0,hold=0;
  function set(i){rs.forEach((r,j)=>r.classList.toggle('on',j===i));k=i}
  rs.forEach((r,i)=>r.addEventListener('click',()=>{hold=Date.now()+8000;set(i)}));set(0);
  if(!RM)setInterval(()=>{if(Date.now()>hold&&!document.hidden)set((k+1)%rs.length)},2600);
})();

/* ---------- lead capture demo ---------- */
(function(){
  const ll=$('#leadList');if(!ll)return;
  const people=[['PS','Priya S.','Buyer · Textiles · Chennai','#7b4dd8'],['RK','Rahul K.','Owner · Retail · Coimbatore','#e0457b'],['AM','Anita M.','Procurement · Hospitality','#f0a01a'],['VN','Vikram N.','Founder · Home Decor · Madurai','#2a9d8f'],['SR','Sneha R.','Merchandiser · Apparel · Tiruppur','#5b33a6'],['KI','Karthik I.','Buyer · Lifestyle · Bengaluru','#d9534f']];
  let pi=0,vv=9240,tv=31600;const visN=$('#visN'),tapN=$('#tapN'),nb=$('#newB');
  const row=p=>{const li=document.createElement('li');li.innerHTML=`<i style="background:${p[3]}">${p[0]}</i><span><b>${p[1]}</b></span><small>${p[2].split(' · ')[0]}</small>`;return li};
  for(let q=2;q>=0;q--)ll.insertBefore(row(people[q]),ll.firstChild);pi=3;
  if(!RM)setInterval(()=>{if(document.hidden)return;ll.insertBefore(row(people[pi%people.length]),ll.firstChild);pi++;if(ll.children.length>3)ll.removeChild(ll.lastChild);
    vv+=4+Math.floor(Math.random()*7);tv+=9+Math.floor(Math.random()*14);if(visN)visN.textContent=fmt(vv);if(tapN)tapN.textContent=fmt(tv)},2800);
})();

/* ---------- spin wheel ---------- */
(function(){
  const wheel=$('#wheel');if(!wheel)return;
  const segs=[['20% OFF','#FDB713'],['₹500','#6A48A6'],['Free ride','#e0457b'],['Try again','#2A1A4D'],['₹250 OFF','#FDB713'],['Goodies','#6A48A6'],['100% OFF','#e0457b'],['Ride pass','#2A1A4D']];
  let h='';const R=46;
  segs.forEach((s,i)=>{const a0=(i*45-22.5-90)*Math.PI/180,a1=(i*45+22.5-90)*Math.PI/180;
    h+=`<path d="M0 0L${(R*Math.cos(a0)).toFixed(2)} ${(R*Math.sin(a0)).toFixed(2)}A${R} ${R} 0 0 1 ${(R*Math.cos(a1)).toFixed(2)} ${(R*Math.sin(a1)).toFixed(2)}Z" fill="${s[1]}" stroke="#0B0A10" stroke-width=".8"/>`;
    h+=`<text transform="rotate(${i*45}) translate(0 -30)" text-anchor="middle" font-size="6" font-weight="700" font-family="Plus Jakarta Sans,sans-serif" fill="${s[1]==='#FDB713'?'#0B0A10':'#fff'}">${s[0]}</text>`});
  h+=`<circle r="${R}" fill="none" stroke="#FDB713" stroke-width="2.4"/>`;wheel.innerHTML=h;
  let rot=0,busy=false;const win=$('#win');
  $('#spin').addEventListener('click',()=>{if(busy)return;busy=true;win.classList.remove('hit');win.textContent='Spinning…';
    rot+=1440+Math.floor(Math.random()*360);wheel.style.transform=`rotate(${rot}deg)`;
    setTimeout(()=>{busy=false;const c=((-rot)%360+360)%360,i=Math.round(c/45)%8,s=segs[i][0];
      win.classList.toggle('hit',s!=='Try again');win.innerHTML=s==='Try again'?'So close. <b>Try again</b> from the QR.':`You won <b>${s}</b>. It lands on the guest’s card.`},RM?50:4300)});
})();

/* ---------- lucky draw video: play when visible ---------- */
$$('video[data-auto]').forEach(v=>inView(v,on=>{if(on)v.play().catch(()=>{});else v.pause()},{threshold:.25}));

/* ---------- Paytm walkthrough ---------- */
(function(){
  const dataEl=$('#pwData'),tr=$('#pwTrack');if(!dataEl||!tr)return;
  const PW=JSON.parse(dataEl.textContent);
  const imgs=$$('img',tr),N=imgs.length,seg=$('#pwSeg'),chaps=$$('#pwChap button');
  const els={n:$('#pwN'),t:$('#pwT'),s:$('#pwSub'),d:$('#pwDo'),sh:$('#pwShows'),shw:$('#pwShowsW'),tip:$('#pwTip')};
  const chapStart=[0,3,6];let cur=0,timer=null;
  seg.innerHTML=PW.map((p,i)=>`<button type="button" aria-label="Go to step ${i+1}" data-i="${i}"></button>`).join('');
  const segb=$$('button',seg);
  function render(i){
    const p=PW[i];cur=i;
    els.n.textContent=`Step ${i+1} of ${N}`;els.t.textContent=p.t;els.s.textContent=p.sub;
    els.d.innerHTML=(p.todo||[]).map(x=>`<li>${x}</li>`).join('');
    els.sh.innerHTML=(p.shows||[]).map(x=>`<li>${x}</li>`).join('');els.shw.hidden=!(p.shows&&p.shows.length);
    els.tip.innerHTML=p.tip||'';els.tip.hidden=!p.tip;
    segb.forEach((b,j)=>{b.classList.toggle('on',j===i);b.classList.toggle('done',j<i)});
    const ci=i>=6?2:i>=3?1:0;chaps.forEach((c,j)=>c.classList.toggle('on',j===ci));
    const box=$('#pwDetail');box.classList.remove('pw-fade');void box.offsetWidth;box.classList.add('pw-fade');
  }
  function go(i,scroll){i=(i+N)%N;if(scroll!==false)tr.scrollTo({left:i*tr.clientWidth,behavior:RM?'auto':'smooth'});render(i)}
  let st=null;tr.addEventListener('scroll',()=>{clearTimeout(st);st=setTimeout(()=>{const i=Math.round(tr.scrollLeft/tr.clientWidth);if(i!==cur){stop();render(i)}},90)},{passive:true});
  const play=$('#pwPlay');
  function setPlay(on){play.dataset.on=on?1:0;play.innerHTML=on?'<svg class="ico"><use href="#i-pause"/></svg>Pause':'<svg class="ico"><use href="#i-play"/></svg>Play'}
  function stop(){clearInterval(timer);timer=null;setPlay(false)}
  function start(){stop();setPlay(true);timer=setInterval(()=>{if(cur>=N-1){stop();return}go(cur+1)},3600)}
  play.onclick=()=>timer?stop():(cur>=N-1?go(0):0,start());
  $('#pwPrev').onclick=()=>{stop();go(cur-1)};$('#pwNext').onclick=()=>{stop();go(cur+1)};
  segb.forEach(b=>b.onclick=()=>{stop();go(+b.dataset.i)});
  chaps.forEach((c,j)=>c.onclick=()=>{stop();go(chapStart[j])});
  tr.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();stop();go(cur+1)}if(e.key==='ArrowLeft'){e.preventDefault();stop();go(cur-1)}});
  addEventListener('resize',()=>tr.scrollTo({left:cur*tr.clientWidth}));
  setPlay(false);render(0);
  addEventListener('tabshow',e=>{if(e.detail!=='paytm')stop();else tr.scrollTo({left:cur*tr.clientWidth})});
})();

/* ---------- case/tool art: gentle parallax on hover (desktop) ---------- */
})();
