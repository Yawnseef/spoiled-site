// Builds the home page (index.html) and puts the shared header and footer into the plain pages
// (support, privacy, terms, 404). Their text is never touched. Usage: node scripts/build-home.mjs
// Run it after scripts/build-food-pages.mjs so the food count, links and times match the built guide.
//
// The page follows the research playbook's beats, in order: stage-lit hero, pinned 3-step walkthrough,
// tappable expiry-ring demo, uneven feature grid, proof and pledge, food library, closing call and footer.
// Colours come from tokens in style.css only. Only real features and checked facts go on the page.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_ID, SITE, STORE_URL, badge, config, colAt, esc, food, footer, headShared, header, lifePos, phone, ring, root, ticks, withCss } from './site.mjs';

// ── From the built food guide: real pages, real names, real times ───────────────
const slugs = readdirSync(join(root, 'food'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const hub = readFileSync(join(root, 'food/index.html'), 'utf8');
const groups = [...hub.matchAll(/<h2 id="([a-z]+)">([^<]+)<\/h2>/g)].map(([, k, label]) => [k, label.replace(/&amp;/g, '&')]);
const tileOf = (slug) => {
  const m = hub.match(new RegExp(`<a href="/food/${slug}/"[^>]*><img src="/assets/food/([^".]+)\\.webp"[^>]*><span><strong>([^<]+)</strong><span>([^<]+)</span>`));
  return m ? { slug, art: m[1], name: m[2], time: m[3] } : null;
};
const library = ['milk', 'raw-chicken', 'strawberries', 'spinach', 'eggs', 'bread'].map(tileOf).filter(Boolean);
if (library.length < 6) throw new Error('home page: one of the six food-library pages is missing from /food/');
/** Shelf life in days and the first rescue recipe, straight from a built food page. */
const fromPage = (slug, pick = 0) => {
  const html = readFileSync(join(root, 'food', slug, 'index.html'), 'utf8');
  const all = [...html.match(/<ul class="recipes">([\s\S]*?)<\/ul>/)[1].matchAll(/<li><strong>([^<]+)<\/strong> <span class="soft">(\d+) min/g)];
  const r = all[Math.min(pick, all.length - 1)];
  return { shelf: +html.match(/data-shelf="(\d+)"/)[1], recipe: r[1].replace(/&amp;/g, '&'), minutes: +r[2] };
};

// ── Content ────────────────────────────────────────────────────────────────────
const title = 'Spoiled: scan your receipt, eat it before it spoils';
// Official profiles (App Store, socials) from food-data/config.json `sameAs`; empty until they exist.
const SAME_AS = [...(config.sameAs ?? []), ...(STORE_URL ? [STORE_URL] : [])].filter((u, i, all) => u && all.indexOf(u) === i);
const description = 'Spoiled is an iPhone app. Scan your grocery receipt and it fills in your fridge, freezer and pantry, shows what goes bad first, and picks a dinner that uses it up.';
const STEPS = [
  ['scan', 'Scan any grocery receipt', 'Take one photo when you get home. Every food goes in by itself, with its own timer.', 'The app reading a grocery receipt'],
  ['fridge', 'Watch expiry rings tick down across Fridge, Freezer and Pantry', 'Each food gets a ring that empties as it ages. The ones to use first sit at the top.', 'The Fridge screen with milk, chicken and strawberries to use first'],
  ['tonight', 'Cook rescue recipes before food turns', 'Spoiled picks a dinner that uses the food closest to going bad.', 'The Tonight screen suggesting sheet-pan chicken fajitas'],
];
// The four foods of the ring demo: icon, label, days since it was bought. Shelf life and recipe come from its own page.
// The last number picks which of the page's rescue recipes to show, so no two foods show the same dish.
const DEMO = [['spinach', 'spinach', 'Spinach', 3, 0], ['raw-chicken', 'chicken', 'Chicken', 1, 1], ['strawberries', 'strawberry', 'Strawberries', 2, 0], ['milk', 'milk', 'Milk', 2, 0]]
  .map(([slug, art, name, age, pick]) => { const p = fromPage(slug, pick); return { slug, art, name, low: name.toLowerCase(), left: p.shelf - age, ...p }; });
const leftWord = (d) => (d <= 0 ? 'Use it today' : d === 1 ? '1 day left' : `${d} days left`);
const check = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const cartRow = (art, name, why) => `<li><i>${check}</i><img src="/assets/food/${art}.webp" width="256" height="256" alt="" loading="lazy" decoding="async"><span>${name}<small>${why}</small></span></li>`;
const note = (t, s) => `<div class="nt"><img src="/assets/app/icon.png" width="192" height="192" alt="" loading="lazy" decoding="async"><span><b>${t}</b>${s}</span></div>`;

const jsonld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Spoiled', url: `${SITE}/`, logo: `${SITE}/favicon.svg`, email: 'support@tryspoiled.com',
    description, ...(SAME_AS.length ? { sameAs: SAME_AS } : {}) },
  { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Spoiled', publisher: { '@id': `${SITE}/#org` }, inLanguage: 'en-US' },
  { '@type': 'SoftwareApplication', '@id': `${SITE}/#app`, name: 'Spoiled', operatingSystem: 'iOS', applicationCategory: 'LifestyleApplication', description,
    url: `${SITE}/`, publisher: { '@id': `${SITE}/#org` }, ...(STORE_URL ? { installUrl: STORE_URL } : {}) },
] };

const CSS = `
@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}
main>section{padding:112px 0}
.head{max-width:680px;margin-bottom:48px}
.head .lead{margin:16px 0 0}
/* 1 hero: one lamp, one line, one phone. The only centred block besides the closing call. */
.hero{position:relative;padding:72px 0 0;text-align:center}
.hero::after{content:"";position:absolute;left:0;right:0;top:35%;bottom:-420px;z-index:-1;pointer-events:none;background:var(--shelf-pools)}
.hero .shelf{--shelf-w:1160px;--shelf-rise:320px;--shelf-fall:170px}
.hero h1{max-width:17em;margin:0 auto}
.hero .lead{margin:24px auto 0;max-width:33em}
.cta{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:center;margin-top:24px}
.tiny{font-size:.875rem;color:var(--ink-3);margin:4px auto 0}
.stage{--stage-h:540px;position:relative;height:var(--stage-h);margin-top:40px;overflow:hidden}
.stage::before{content:"";position:absolute;left:50%;top:-60px;width:1000px;height:640px;margin-left:-500px;background:var(--halo);pointer-events:none}
.stage .phone{--pw:340px;position:absolute;left:50%;top:0;margin-left:-170px}
.stage .phone img{position:relative}
.stage .phone::after{content:"";position:absolute;left:0;right:0;top:calc(var(--stage-h) - 150px);height:150px;background:linear-gradient(transparent,var(--bg-canvas));opacity:.78;pointer-events:none}
.lift{position:absolute;z-index:2;text-align:left;display:flex;gap:12px;align-items:center;padding:12px 16px 12px 12px;border-radius:var(--r);background:var(--lift);border:1px solid var(--border-hairline);box-shadow:var(--rim);font-size:.875rem;line-height:1.35}
.lift b{display:block;font:600 1rem/1.25 var(--head)}
.lift img.app{width:40px;height:40px;border-radius:10px;flex:none}
.l2{left:calc(50% + 196px);top:232px;max-width:300px}
em{font-style:normal}em.soon{color:var(--soon)}em.late{color:var(--late)}em.ok{color:var(--ink-2)}
@keyframes bloom{from{opacity:0}to{opacity:1}}
@keyframes rise{from{transform:translateY(14px)}to{transform:none}}
@media (prefers-reduced-motion:no-preference){body::before{animation:bloom .6s var(--ease) both}.hero h1,.hero .stage{animation:rise .6s var(--ease) both}}
/* 2 walkthrough: the phone stays put, the three steps scroll past it */
.how .grid2{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:64px}
.how .step{max-width:520px}
.how ol{list-style:none;margin:0;padding:0;counter-reset:s}
.step{counter-increment:s;min-height:min(46vh,420px);display:flex;flex-direction:column;justify-content:center;max-width:460px}
.step h3{font-size:clamp(1.75rem,3.2vw,2.75rem);line-height:1.14;letter-spacing:-.025em}
.step h3::before{content:counter(s) ". ";color:var(--ink-3)}
.step p{margin:16px 0 0;font-size:clamp(1.0625rem,1.3vw,1.25rem);line-height:1.5}
.how.js .step h3{color:var(--ink-2)}.how.js .step p{color:var(--ink-3)}
.how.js[data-step="0"] .step[data-i="0"] h3,.how.js[data-step="1"] .step[data-i="1"] h3,.how.js[data-step="2"] .step[data-i="2"] h3{color:var(--ink)}
.how.js[data-step="0"] .step[data-i="0"] p,.how.js[data-step="1"] .step[data-i="1"] p,.how.js[data-step="2"] .step[data-i="2"] p{color:var(--ink-2)}
.pin{position:sticky;top:14vh;height:660px;display:grid;place-items:center;background:var(--halo)}
.pin .phone{--pw:286px;grid-area:1/1;opacity:0;transform:scale(.985);transition:opacity .24s var(--ease),transform .24s var(--ease)}
.how[data-step="0"] .pin .phone:nth-child(1),.how[data-step="1"] .pin .phone:nth-child(2),.how[data-step="2"] .pin .phone:nth-child(3){opacity:1;transform:none}
.win{display:none}
/* 3 ring demo */
.demo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:48px;align-items:center;padding:48px}
.picks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:28px;max-width:380px}
.picks button{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 18px 0 8px;border-radius:9999px;border:1px solid var(--border-hairline);background:var(--surface-2);color:var(--ink-2);font:1rem var(--body);cursor:pointer}
.picks button:hover{background:var(--surface-hover);color:var(--ink)}
.picks button[aria-pressed="true"]{color:var(--ink);border-color:var(--accent);background:var(--surface-hover)}
.picks img{width:32px;height:32px}
.dial{display:flex;flex-direction:column;align-items:center;text-align:center;background:var(--halo);background-size:100% 320px;background-repeat:no-repeat;padding-top:8px}
.dial .fr{--s:232px}
.dial .shelf{--shelf-w:280px;--shelf-rise:110px;--shelf-fall:56px;margin-top:-3px}
.dial .ring path[style]{transition:opacity .14s var(--ease);transition-delay:calc(var(--i)*5ms)}
.dial .ring.reset path[style]{opacity:0;transition:none}
.dial p{margin:16px 0 0;max-width:24em}
.dial a,.more a{display:inline-flex;align-items:center;min-height:44px}
.dial .left{font:600 1.5rem/1.2 var(--head);color:var(--ink)}
/* 4 feature grid: one tall wide card, two narrow ones */
.bento{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}
.bx{position:relative;overflow:hidden;display:flex;flex-direction:column;padding:32px}
.bx p{margin:8px 0 0;max-width:27em}
.wide{grid-row:span 2;background-image:var(--spot)}
.wide .shot{margin:36px auto -210px;position:relative}
.wide .phone{--pw:300px}
.dish{align-self:center;width:210px;margin:20px 0 -8px;filter:drop-shadow(0 24px 30px var(--shade))}
.cart{list-style:none;margin:24px 0 0;padding:0;display:grid;gap:8px}
.cart li{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:var(--r-in);background:var(--surface-2);color:var(--ink);font:600 .9375rem/1.25 var(--body)}
.cart img{width:36px;height:36px;flex:none}.cart small{display:block;font:400 .8125rem var(--body);color:var(--ink-2)}
.cart i{width:22px;height:22px;border-radius:50%;background:var(--surface-hover);color:var(--ink);display:grid;place-items:center;flex:none}
/* 5 proof and pledge */
.proof{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:64px;align-items:start}
.pledge{margin:0;padding:0;list-style:none}
.pledge li{font:600 clamp(1.75rem,3.2vw,2.75rem)/1.14 var(--head);letter-spacing:-.025em;color:var(--ink);padding:20px 0;border-bottom:1px solid var(--border-hairline)}
.pledge li:first-child{padding-top:0}
.facts{margin:0}
.facts div{padding:0 0 24px}
.facts dt{font:600 1.0625rem var(--head);color:var(--ink)}
.facts dd{margin:4px 0 0}
/* 6 food library: six lit cards */
.lib{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.lib a{display:flex;flex-direction:column;align-items:center;text-align:center;padding:24px 8px 20px;text-decoration:none;background-image:var(--spot)}
.lib a:hover{background-color:var(--surface-hover)}
.lib img{width:84px;height:84px;margin-bottom:2px;filter:drop-shadow(0 12px 10px var(--shade))}
.lib .shelf{--shelf-w:112px;--shelf-rise:70px;--shelf-fall:34px;margin-bottom:20px}
.lib b{font:600 1.0625rem var(--head)}
.lib span{font-size:.875rem;color:var(--ink-2)}
.more{margin-top:32px}
main>section.last{padding-bottom:0}
/* 7 closing call: the lamp again */
main>.close{position:relative;isolation:isolate;text-align:center;padding:128px 0 0}
.close .shelf{--shelf-w:1160px;--shelf-rise:260px;--shelf-fall:150px;margin-top:96px}
footer.site{border-top:0;margin-top:0}
.close::before{content:"";position:absolute;left:0;right:0;top:0;height:600px;z-index:-1;pointer-events:none;background:var(--light-core),var(--light-cone);-webkit-mask-image:linear-gradient(transparent,black 26%);mask-image:linear-gradient(transparent,black 26%)}
.close h2{max-width:16em;margin:0 auto}
.close .lead{margin:16px auto 0}
/* lock-screen messages inside the wide card */
.nt{display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:var(--r-in);background:var(--surface-2);border:1px solid var(--border-hairline);font-size:.875rem;line-height:1.35;color:var(--ink-2)}
.nt img{width:40px;height:40px;border-radius:10px;flex:none}.nt b{display:block}
@media (max-width:920px){
 main>section{padding:72px 0}
 .head{margin-bottom:32px}
 .hero{padding-top:32px}
 .stage{--stage-h:390px;margin-top:32px}.hero .shelf{--shelf-rise:210px;--shelf-fall:110px}.stage .phone{--pw:264px;margin-left:-132px}.stage::before{width:100%;left:0;height:460px;margin-left:0;top:-40px}
 .lift{display:none}
 .how .grid2{grid-template-columns:1fr}.pin{display:none}
 .step{min-height:0;max-width:none;padding:24px 20px 0;margin-bottom:12px;overflow:hidden;background:var(--surface-1);border:1px solid var(--border-hairline);border-radius:var(--r);box-shadow:var(--card-shadow)}
 .how.js .step h3{color:var(--ink)}.how.js .step p{color:var(--ink-2)}
 .win{display:flex;justify-content:center;align-items:flex-start;height:300px;margin:24px -20px 0;padding-top:24px;overflow:hidden;background:var(--halo);-webkit-mask-image:linear-gradient(black 62%,transparent 98%);mask-image:linear-gradient(black 62%,transparent 98%)}
 .win .phone{--pw:224px}
 .step h3{font-size:1.5rem}
 .demo{grid-template-columns:1fr;gap:32px;padding:24px 20px 28px}.dial .fr{--s:196px}
 .bento{grid-template-columns:1fr}.bx{padding:24px 20px}.wide{grid-row:auto}.wide .shot{margin-bottom:-250px}.wide .phone{--pw:260px}
 .dish{width:190px}
 .proof{grid-template-columns:1fr;gap:40px}
 .lib{grid-template-columns:repeat(2,minmax(0,1fr))}
 main>.close{padding:88px 0 0}.close .shelf{margin-top:64px;--shelf-rise:180px;--shelf-fall:100px}
}
/* on a phone the two hero buttons stack: side by side they sit on the edge of wrapping, and the row would jump when the font loads */
@media (max-width:480px){.hero .cta{flex-direction:column}}
@media (min-width:600px) and (max-width:920px){
 .step{display:grid;grid-template-columns:minmax(0,1fr) 264px;column-gap:24px;align-items:center;padding:0 0 0 28px}
 .step h3,.step p{grid-column:1}.step h3{align-self:end}.step p{align-self:start}
 .win{grid-column:2;grid-row:1/span 2;margin:0;height:340px}
 .demo{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center}
 .bento{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.wide{grid-column:1/-1}
 .lib{grid-template-columns:repeat(3,minmax(0,1fr))}
}`.replace(/\n\s*/g, '\n').trim();

// Ring demo data for the page script: the same numbers the food pages carry.
const demoData = DEMO.map((f) => ({ a: f.art, n: f.name, l: f.low, d: f.left, s: f.shelf, r: f.recipe, m: f.minutes, u: `/food/${f.slug}/` }));
const JS = `(function(){var D=${JSON.stringify(demoData)},S=[[0,[244,126,110]],[.24,[243,180,67]],[.46,[183,217,106]],[.74,[91,212,154]],[1,[91,212,154]]];
function col(t){for(var i=1;i<5;i++)if(t<=S[i][0]){var a=S[i-1],b=S[i],u=(t-a[0])/(b[0]-a[0]||1);return'rgb('+a[1].map(function(c,j){return Math.round(c+(b[1][j]-c)*u)})+')'}return'rgb(91,212,154)'}
var box=document.querySelector('.dial');
if(box){var fr=box.querySelector('.fr'),img=fr.querySelector('img'),left=box.querySelector('.left'),rec=box.querySelector('.rec'),bs=[].slice.call(document.querySelectorAll('.picks button'));
function show(k){var f=D[k],s=f.s,n=Math.round(24*Math.max(.62,Math.min(1,.62+.38*Math.log(Math.max(1,s))/Math.log(60)))),p=f.d<=3?.03+.07*Math.max(0,f.d):.34+.66*Math.min(1,f.d/s),lit=Math.max(1,Math.round(p*n)),c=col(p),q='';
for(var i=0;i<n;i++){var a=i/n*Math.PI*2-Math.PI/2,x=Math.cos(a),y=Math.sin(a);q+='<path d="M'+(50+x*47.2).toFixed(1)+' '+(50+y*47.2).toFixed(1)+'L'+(50+x*37.2).toFixed(1)+' '+(50+y*37.2).toFixed(1)+'"'+(i<lit?' style="stroke:'+c+';--i:'+i+'"':'')+'/>'}
var old=fr.querySelector('svg'),sv=old.cloneNode(false);sv.setAttribute('class','ring reset');sv.innerHTML=q;fr.replaceChild(sv,old);img.src='/assets/food/'+f.a+'.webp';
left.textContent=f.n+': '+(f.d<=0?'use it today':f.d===1?'1 day left':f.d+' days left');rec.innerHTML='Rescue recipe: '+f.r+', '+f.m+' min. <a href="'+f.u+'">How long '+f.l+' lasts</a>';
bs.forEach(function(b,i){b.setAttribute('aria-pressed',i===k?'true':'false')});requestAnimationFrame(function(){requestAnimationFrame(function(){sv.setAttribute('class','ring')})})}
bs.forEach(function(b,i){b.addEventListener('click',function(){show(i)})})}
var h=document.querySelector('.how');
if(h&&'IntersectionObserver'in window){h.classList.add('js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)h.dataset.step=e.target.dataset.i})},{rootMargin:'-45% 0px -45% 0px'});
[].forEach.call(h.querySelectorAll('.step'),function(s){io.observe(s)})}})();`;

const d0 = DEMO[0];
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}/">
${headShared}
<link rel="preload" as="image" href="/assets/app/fridge.webp" imagesrcset="/assets/app/fridge-s.webp 468w, /assets/app/fridge.webp 780w" imagesizes="(max-width: 920px) 264px, 340px" fetchpriority="high">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Spoiled">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}/">
<meta property="og:image" content="${SITE}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/assets/og.jpg">
${APP_ID ? `<meta name="apple-itunes-app" content="app-id=${esc(APP_ID)}">\n` : ''}<style>${CSS}</style>
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${header('/')}<main id="main">
<div class="hero"><div class="wrap">
  <h1>Scan your receipt. Eat what’s in your fridge before it spoils.</h1>
  <p class="lead">One photo fills in your fridge, freezer and pantry. Spoiled shows what goes bad first and picks a dinner that uses it.</p>
  <div class="cta" id="get"><a class="btn" href="#how">See how it works</a>${badge()}</div>
  <p class="tiny">${STORE_URL ? 'Available on the App Store for iPhone.' : 'Made for iPhone.'}</p>
  <div class="stage">
    <div class="lift l2"><img class="app" src="/assets/app/icon.png" width="192" height="192" alt=""><span><b>Your chicken thighs go bad in 2 days</b>Tonight: Sheet-Pan Chicken Fajitas</span></div>
    ${phone('fridge', 'The Fridge screen in Spoiled: milk, chicken thighs and strawberries stand on the top shelf, each in a ring that shows the days it has left', { css: '(max-width: 920px) 264px, 340px', lazy: false })}
  </div>
</div>
<i class="shelf"></i></div>

<section class="how later" id="how" data-step="0" aria-labelledby="how-h"><div class="wrap">
  <div class="head"><h2 id="how-h">From receipt to dinner in three steps.</h2><p class="lead">You shop like always. Spoiled does the remembering.</p></div>
  <div class="grid2">
    <ol>
${STEPS.map(([shot, h, p, alt], i) => `      <li class="step" data-i="${i}"><h3>${h}</h3><p>${p}</p><div class="win">${phone(shot, alt, { css: 224 })}</div></li>`).join('\n')}
    </ol>
    <div><div class="pin" aria-hidden="true">${STEPS.map(([shot]) => phone(shot, '', { css: 286 })).join('')}</div></div>
  </div>
</div></section>

<section class="later" aria-labelledby="ring-h" style="padding-top:0"><div class="wrap">
  <div class="card demo rv">
    <div><h2 id="ring-h">Every food gets a ring.</h2><p class="lead" style="margin-top:16px">The ring empties as the food ages. Pick one to see its ring and a recipe for it.</p>
      <div class="picks" role="group" aria-label="Pick a food">${DEMO.map((f, i) => `<button type="button" aria-pressed="${i === 0}"><img src="/assets/food/${f.art}.webp" width="256" height="256" alt="" loading="lazy" decoding="async">${f.name}</button>`).join('')}</div></div>
    <div class="dial" role="status" aria-live="polite">
      ${food(d0.art, d0.left, d0.shelf)}<i class="shelf"></i>
      <p class="left">${d0.name}: ${leftWord(d0.left).toLowerCase()}</p>
      <p class="rec">Rescue recipe: ${esc(d0.recipe)}, ${d0.minutes} min. <a href="/food/${d0.slug}/">How long ${d0.low} lasts</a></p>
    </div>
  </div>
</div></section>

<section class="later" aria-labelledby="feat-h" style="padding-top:0"><div class="wrap">
  <div class="head"><h2 id="feat-h">After the scan, Spoiled keeps watch.</h2><p class="lead">One message a day, a dinner picked for you, and a list for your next shop.</p></div>
  <div class="bento">
    <div class="card bx wide rv"><h3>One nudge a day, around dinner time.</h3><p>Once a day, Spoiled tells you which food to use first and what to cook with it.</p>
      <div class="shot">${phone('lock', 'An iPhone lock screen with a Spoiled message: your chicken thighs go bad in 2 days, tonight sheet-pan chicken fajitas', { css: 300 })}</div></div>
    <div class="card bx rv"><h3>Dinner from what you already bought.</h3><p>Rescue recipes use the foods that are about to turn.</p>
      <img class="dish" src="/assets/dishes/creamy-tuscan-chicken-spinach-pasta.webp" width="480" height="480" alt="A bowl of creamy chicken and spinach pasta" loading="lazy" decoding="async"></div>
    <div class="card bx rv"><h3>Your next list writes itself.</h3><p>Finish the milk and it lands in your restock cart.</p>
      <ul class="cart">${cartRow('milk', 'Whole milk', 'Finished today')}${cartRow('eggs', 'Eggs', 'Running low')}${cartRow('banana', 'Bananas', 'Finished yesterday')}</ul></div>
  </div>
</div></section>

<section class="later" aria-labelledby="proof-h" style="padding-top:0"><div class="wrap proof">
  <div><h2 id="proof-h" class="vh">Our pledge</h2>
    <ul class="pledge"><li>Built independently for iPhone.</li><li>Your receipt photo is read, then deleted.</li><li>We do not sell your data.</li></ul></div>
  <dl class="facts">
    <div><dt>Times from USDA and FDA guidance</dt><dd>Storage times are based on USDA FoodKeeper and FDA guidance. They are estimates, so always check the date on the package.</dd></div>
    <div><dt>${slugs.length} food pages, free to read</dt><dd>Each one has a working “Is it still good?” calculator. No sign-up.</dd></div>
    <div><dt>Plain rules</dt><dd>The <a href="/privacy">Privacy Policy</a> says what we keep, in words you can read.</dd></div>
  </dl>
</div></section>

<section class="last later" aria-labelledby="lib-h" style="padding-top:0"><div class="wrap">
  <div class="head"><h2 id="lib-h">How long does it really last?</h2><p class="lead">Look up any of ${slugs.length} everyday foods. Every page gives the time, the signs it has gone bad, and how to store it.</p></div>
  <div class="lib">${library.map((g) => `<a class="card" href="/food/${g.slug}/"><img src="/assets/food/${g.art}.webp" width="256" height="256" alt="" loading="lazy" decoding="async"><i class="shelf"></i><b>${esc(g.name)}</b><span>${esc(g.time)}</span></a>`).join('')}</div>
  <p class="more"><a href="/food/">See all ${slugs.length} foods</a></p>
</div></section>

<div class="close"><div class="wrap">
  <h2>Tonight, cook what you already bought.</h2>
  <p class="lead">Scan one receipt and see what to use first.</p>
  <div class="cta"><a class="btn" href="${STORE_URL || '#get'}">Get Spoiled</a></div>
</div>
<i class="shelf"></i></div>
</main>
${footer(groups)}<script>${JS}</script>
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), withCss(html));

// ── Plain pages: same header and footer, text untouched ────────────────────────
for (const [file, href] of [['support.html', '/support'], ['privacy.html', '/privacy'], ['terms.html', '/terms'], ['404.html', '']]) {
  const path = join(root, file);
  if (!existsSync(path)) continue;
  let page = readFileSync(path, 'utf8');
  const cut = (re, to) => { if (!re.test(page)) throw new Error(`${file}: cannot find ${re}`); page = page.replace(re, () => to); };
  cut(/(?:<a class="skip"[^>]*>[^<]*<\/a>\s*)?<header class="site">[\s\S]*?<\/header>\r?\n?/, header(href));
  cut(/<footer class="site">[\s\S]*?<\/footer>\r?\n?/, footer(groups));
  cut(/(?:<meta name="color-scheme"[^>]*>\r?\n<meta name="theme-color"[^>]*>\r?\n)?<link rel="icon"[^>]*>\r?\n(?:<link rel="preload"[^>]*>\r?\n)?(?:<link rel="stylesheet" href="\/style\.css">|<style id="base">[\s\S]*?<\/style>)/, headShared);
  page = page.replace(/<main id="main"(?: class="plain")?>/, '<main id="main" class="plain">');
  writeFileSync(path, withCss(page));
}
console.log(`built index.html (${(html.length / 1024).toFixed(1)} KB) and stamped the header and footer on the plain pages`);
