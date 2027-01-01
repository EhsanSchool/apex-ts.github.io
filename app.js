const $=s=>document.querySelector(s),P=document.body.dataset.page;
let en=false;try{en=localStorage.lang==='en'}catch(e){}
const t=(f,e)=>en?e:f;
document.documentElement.lang=en?'en':'fa';document.documentElement.dir=en?'ltr':'rtl';
document.body.insertAdjacentHTML('afterbegin',`<nav><b>SanaPersian</b><a href="index.html">${t('خانه','Home')}</a><a href="provinces.html">${t('استان‌ها','Provinces')}</a><a href="dynasties.html">${t('سلسله‌ها','Dynasties')}</a><button id="lang">${en?'فا':'EN'}</button></nav>`);
$('#lang').onclick=()=>{try{localStorage.lang=en?'fa':'en'}catch(e){}location.reload()};
const m=$('main'),card=(h,b,href)=>`<${href?`a href="${href}"`:'div'} class="card"><h3>${h}</h3>${b}</${href?'a':'div'}>`;
const head=(f,e)=>`<h1>${t(f,e)}</h1><input id="q" placeholder="${t('جست‌وجو…','Search…')}"><section class="grid">`;
const info=(s,g)=>`<p><i>${t('دیدنی‌ها','Sights')}</i> ${s}</p><p><i>${t('سوغات','Souvenirs')}</i> ${g}</p>`;
const pc=p=>card(t(p[1],p[2]),`<p>${p[3]}</p>`,'province.html#'+p[0]);
if(P==='home')m.innerHTML=`<header><div class="blob"></div><h1>DISCOVER IRAN</h1><p>${t('سرزمین هزار رنگ','A land of a thousand colors')}</p><a class="btn" href="provinces.html">${t('شروع سفر','Start exploring')}</a></header><section class="grid">${PROV.slice(0,6).map(pc).join('')}</section>`;
if(P==='provinces')m.innerHTML=head('۳۱ استان','31 Provinces')+PROV.map(pc).join('')+'</section>';
if(P==='dynasties')m.innerHTML=head('سلسله‌های ایران','Dynasties of Iran')+DYN.map(d=>card(t(d[0],d[1]),`<time>${d[2]}</time><p>${t('پایتخت','Capital')}: ${d[3]}</p><p>${d[4]}</p>`)).join('')+'</section>';
if(P==='province'){const p=PROV.find(x=>x[0]===location.hash.slice(1))||PROV[3];
m.innerHTML=`<h1>${t(p[1],p[2])}</h1><p id="w"></p><section class="grid">${card(t('شهرها','Cities'),`<p>${p[3]}</p>`)}${card(t('گزیده‌ها','Highlights'),info(p[4],p[5]))}</section>`+(p[0]==='fars'?`<h2>${t('شهرستان‌های فارس','Counties of Fars')}</h2><input id="q" placeholder="${t('جست‌وجو…','Search…')}"><section class="grid">${FARS.map(c=>card(c[0],info(c[1],c[2]))).join('')}</section>`:'');
const city=p[3].split('،')[0];
fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=fa&countryCode=IR&name='+encodeURIComponent(city)).then(r=>r.json()).then(g=>{const l=g.results[0];return fetch(`https://api.open-meteo.com/v1/forecast?latitude=${l.latitude}&longitude=${l.longitude}&current=temperature_2m`)}).then(r=>r.json()).then(w=>$('#w').textContent=`${t('دمای اکنون','Now in')} ${city}: ${w.current.temperature_2m}°C`).catch(()=>{});
addEventListener('hashchange',()=>location.reload())}
document.querySelectorAll('.card').forEach((c,i)=>{c.style.animationDelay=Math.min(i*60,900)+'ms';
c.onpointermove=e=>{const r=c.getBoundingClientRect();c.style.transform=`perspective(700px) rotateY(${((e.clientX-r.left)/r.width-.5)*12}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*12}deg) scale(1.03)`};
c.onpointerleave=()=>c.style.transform=''});
const q=$('#q');if(q)q.oninput=()=>document.querySelectorAll('#q+.grid .card').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(q.value.trim().toLowerCase()));
m.insertAdjacentHTML('afterend',`<footer>${t('طراحی توسط محمد کشتی آرای','Designed by Mohammad Kashtiaray')}</footer>`);
