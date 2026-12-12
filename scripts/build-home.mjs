// Builds the home page (index.html) and puts the shared header and footer into the plain pages
// (support, privacy, terms, 404). Their text is never touched. Usage: node scripts/build-home.mjs
// Run it after scripts/build-food-pages.mjs so the food count and links match the built guide.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_ID, SITE, STORE_URL, badge, daysClass, daysWord, esc, food, footer, headShared, header, phone, root } from './site.mjs';

// ── Food guide teaser: real pages only ─────────────────────────────────────────
const slugs = readdirSync(join(root, 'food'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const WANT = ['milk', 'raw-chicken', 'strawberries', 'eggs', 'spinach', 'avocados', 'bread', 'bananas'];
const guide = WANT.filter((s) => slugs.includes(s)).map((slug) => {
  const html = readFileSync(join(root, 'food', slug, 'index.html'), 'utf8');
  return { slug, name: html.match(/<li aria-current="page">([^<]+)</)[1], art: html.match(/og:image" content="[^"]*\/assets\/food\/([^".]+)\.webp/)[1] };
});
if (guide.length < 6) throw new Error('home page: fewer than 6 of the teaser foods exist in /food/');

// ── Content ────────────────────────────────────────────────────────────────────
const title = 'Spoiled: scan your receipt, eat it before it spoils';
const description = 'Spoiled is an iPhone app. Scan your grocery receipt and it fills in your fridge, freezer and pantry, shows what goes bad first, and picks a dinner that uses it up.';
const SHELF = [['milk', 'Whole milk', 1, 7], ['chicken', 'Chicken thighs', 2, 3], ['strawberry', 'Strawberries', 2, 5], ['spinach', 'Baby spinach', 3, 6],
  ['avocado', 'Avocados', 4, 6], ['yogurt', 'Greek yogurt', 9, 14], ['eggs', 'Eggs', 18, 28]];
const DEMO = [['eggs', 'Eggs', 18, 21], ['yogurt', 'Yogurt', 9, 14], ['strawberry', 'Berries', 4, 5], ['milk', 'Milk', 2, 7]];
const STEPS = [
  ['scan', 'Scan your receipt', 'Take one photo when you get home. Every food goes in by itself, with its own timer.', 'The app reading a grocery receipt'],
  ['fridge', 'See what goes bad first', 'Your fridge, freezer and pantry, each with the foods to use first standing in front.', 'The Fridge screen with milk, chicken and strawberries to use first'],
  ['tonight', 'Cook it tonight', 'Spoiled picks a dinner that uses it up, with what you already have.', 'The Tonight screen suggesting sheet-pan chicken fajitas'],
];
const FAQ = [
  ['Do I have to type in my food?', 'No. Take a photo of your grocery receipt and Spoiled reads it. You can add a food by hand too.'],
  ['How does it know when food goes bad?', 'It uses storage times based on USDA FoodKeeper and FDA guidance and counts from the day you shopped. They are estimates. Always check the date on the package, and when in doubt, throw it out.'],
  ['What happens to my receipt photo?', 'It is read to find your groceries, then deleted. We do not sell your data. The <a href="/privacy">Privacy Policy</a> says exactly what we keep.'],
  ['Is the food guide free?', `Yes. All ${slugs.length} food pages on this site are free to read, with no sign-up.`],
  ['Is there an Android app?', 'Not yet. Spoiled is an iPhone app.'],
];
const check = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const cartRow = (art, name, why) => `<li><i>${check}</i><img src="/assets/food/${art}.webp" width="256" height="256" alt="" loading="lazy" decoding="async"><span>${name}<small>${why}</small></span></li>`;
const note = (t, s) => `<div class="nt"><img src="/assets/app/icon.png" width="192" height="192" alt="" loading="lazy" decoding="async"><span><b>${t}</b>${s}</span></div>`;

const jsonld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Spoiled', url: `${SITE}/`, logo: `${SITE}/favicon.svg`, email: 'support@tryspoiled.com' },
  { '@type': 'WebSite', '@id': `${SITE}/#site`, url: `${SITE}/`, name: 'Spoiled', publisher: { '@id': `${SITE}/#org` }, inLanguage: 'en-US' },
  { '@type': 'SoftwareApplication', '@id': `${SITE}/#app`, name: 'Spoiled', operatingSystem: 'iOS', applicationCategory: 'LifestyleApplication', description,
    url: `${SITE}/`, publisher: { '@id': `${SITE}/#org` }, ...(STORE_URL ? { installUrl: STORE_URL } : {}) },
] };

const CSS = `
body{--flow-h:1040px}
section{padding:112px 0}
.hero{padding:44px 0 0;overflow:hidden}
.hero .wrap{display:grid;grid-template-columns:minmax(0,1fr) 590px;gap:36px;align-items:center}
.hero .lead{margin:24px 0 32px}
.cta{display:flex;flex-wrap:wrap;gap:14px 22px;align-items:center}
.cta .more{color:var(--ink);font-family:var(--head);font-weight:600;text-decoration:underline;text-decoration-color:rgba(30,42,22,.3);text-underline-offset:5px;padding:12px 0}
.tiny{font-size:.9375rem;color:var(--soft);margin:14px 0 0}
.fan{position:relative;height:610px;margin:0 -24px;-webkit-mask-image:linear-gradient(#000 76%,transparent 99%);mask-image:linear-gradient(#000 76%,transparent 99%)}
.fan .phone{position:absolute;left:50%}
.fan .f1{--pw:304px;margin-left:-152px;top:12px;z-index:2}
.fan .f0{--pw:244px;margin-left:-296px;top:78px}
.fan .f2{--pw:244px;margin-left:52px;top:78px}
.shelf{position:relative;z-index:3;margin-top:-4px}
.shelf .row,.shelf .tags{display:flex;padding:0 3%}
.shelf .row>span,.shelf .tags>span{flex:1;display:flex;justify-content:center;text-align:center}
.shelf .fr{--s:112px;margin-bottom:-3px}
.shelf .tags{padding-top:14px}
.shelf .tags>span{flex-direction:column;font:600 .9375rem/1.3 var(--head)}
.tags em,.life em{font-style:normal;font-family:var(--body);font-weight:400;font-size:.9375rem;color:var(--soft)}
em.soon{color:var(--soon)!important;font-weight:600!important}em.late{color:var(--late)!important;font-weight:600!important}
.head{display:flex;justify-content:space-between;align-items:flex-end;gap:40px;margin-bottom:56px}
.head .lead{max-width:26em;margin:0}
/* how it works: the phone stays put while the three steps scroll past */
.how{background:radial-gradient(48% 40% at 88% 44%,rgba(114,212,166,.5),transparent 100%),radial-gradient(38% 34% at 2% 60%,rgba(190,230,92,.38),transparent 100%)}
.how .grid2{display:grid;grid-template-columns:1fr 420px;gap:64px}
.step{min-height:min(54vh,500px);display:flex;flex-direction:column;justify-content:center;max-width:460px;transition:opacity .3s var(--ease)}
.step .n{font:600 6rem/1 var(--head);letter-spacing:-.04em;color:#B4CC9C;margin-bottom:18px}
.step h3{font-size:clamp(1.625rem,2.8vw,2.375rem);letter-spacing:-.025em}.step p{color:var(--soft);margin:12px 0 0;font-size:1.25rem;line-height:1.5}
.how.js .step{opacity:.34}
.how.js[data-step="0"] .step[data-i="0"],.how.js[data-step="1"] .step[data-i="1"],.how.js[data-step="2"] .step[data-i="2"]{opacity:1}
.stage{position:sticky;top:clamp(24px,calc(50vh - 345px),140px);height:690px;display:grid;place-items:center}
.stage .phone{--pw:286px;grid-area:1/1;opacity:0;transition:opacity .24s var(--ease)}
.how[data-step="0"] .stage .phone:nth-child(1),.how[data-step="1"] .stage .phone:nth-child(2),.how[data-step="2"] .stage .phone:nth-child(3){opacity:1}
.win{display:none}
/* bento */
.bento{display:grid;grid-template-columns:repeat(12,1fr);gap:16px}
.bx{position:relative;border-radius:var(--r);padding:36px;min-height:430px;display:flex;flex-direction:column;overflow:hidden;box-shadow:var(--shadow)}
.bx h3{font-size:clamp(1.5rem,2.3vw,1.9375rem);line-height:1.12;letter-spacing:-.02em}.bx p{color:var(--soft);margin:12px 0 0;max-width:27em}
.c7{grid-column:span 7}.c5{grid-column:span 5}
.t-fridge{background:linear-gradient(165deg,#DDF3E2 0%,#B9E7CD 55%,#8FDBBB 100%)}
.t-pantry{background:radial-gradient(120% 95% at 100% 100%,#F0A847 0%,#F6CF85 42%,#FBEFD0 82%)}
.t-freezer{background:radial-gradient(120% 95% at 0% 100%,#77B3EA 0%,#B4D5F4 44%,#E9F2FA 84%)}
.t-plain{background:var(--surface)}
.life{display:flex;justify-content:space-between;margin-top:auto;padding-top:30px}
.life>span{display:flex;flex-direction:column;align-items:center;font:600 1rem/1.3 var(--head)}
.life .fr{--s:98px;margin-bottom:8px}
.demo{margin-top:22px;padding:14px 18px;border-radius:14px;background:rgba(255,255,255,.55);box-shadow:inset 0 1px 0 #fff;display:flex;align-items:center;gap:16px;font-size:.9375rem}
.demo label{flex:none;color:var(--soft)}.demo output{flex:none;min-width:6.4em;text-align:right;font:600 1rem var(--head)}
.demo input{flex:1;min-width:0;height:44px;accent-color:var(--accent);margin:0}
.dish{position:absolute;right:-64px;bottom:-78px;width:390px;filter:drop-shadow(0 28px 34px rgba(90,50,10,.4))}
.nts{margin-top:auto;padding-top:28px}
.nt{display:flex;gap:14px;align-items:center;padding:14px 16px;border-radius:22px;background:rgba(255,255,255,.82);box-shadow:inset 0 1px 0 #fff,0 18px 34px -18px rgba(20,60,110,.5);font-size:.9375rem;line-height:1.35;color:var(--soft)}
.nt img{width:44px;height:44px;border-radius:11px;flex:none}.nt b{display:block;color:var(--ink);font-weight:600}
.nt+.nt{margin:10px 14px 0;opacity:.6}
.cart{list-style:none;margin:auto 0 0;padding:30px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.cart li{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:14px;background:var(--note);font:600 1rem/1.25 var(--head)}
.cart img{width:40px;height:40px;flex:none}.cart small{display:block;font:400 .875rem var(--body);color:var(--soft)}
.cart i{width:24px;height:24px;border-radius:50%;background:var(--accent);color:#fff;display:grid;place-items:center;flex:none}
/* privacy pledge */
.pledge{display:grid;grid-template-columns:repeat(3,1fr);gap:0;padding:14px 8px}
.pledge div{padding:22px 28px}.pledge div+div{border-left:1px solid var(--line)}
.pledge p{color:var(--soft);margin:8px 0 0;font-size:1rem}
/* food guide: the pantry */
.band{border-radius:56px 56px 0 0;padding:104px 0 96px;background-color:var(--bg);background-image:url(/assets/grain.png),var(--pantry);background-size:64px 64px,100% 100%,100% 100%,100% 100%;background-repeat:repeat,no-repeat,no-repeat,no-repeat}
.foods,.names{display:flex;padding:0 2%}
.foods a{flex:1;display:flex;justify-content:center;transition:transform .26s var(--ease)}
.foods a:hover{transform:translateY(-6px)}
.foods img{width:86px;height:86px;margin-bottom:-2px;filter:drop-shadow(0 8px 8px rgba(90,60,10,.3))}
.names{padding-top:14px}
.names a{flex:1;text-align:center;color:var(--ink);text-decoration:none;font:600 1rem var(--head);padding:6px 0}
.names a:hover{text-decoration:underline}
/* questions */
.faqgrid{display:grid;grid-template-columns:.8fr 1.2fr;gap:64px}
.faq details{background:var(--surface);border-radius:20px;box-shadow:var(--shadow);margin-bottom:12px;padding:0 24px}
.faq summary{list-style:none;cursor:pointer;padding:20px 36px 20px 0;font:600 1.1875rem/1.3 var(--head);position:relative}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"";position:absolute;right:4px;top:50%;width:9px;height:9px;border-right:2px solid var(--accent);border-bottom:2px solid var(--accent);transform:translateY(-70%) rotate(45deg);transition:transform .24s var(--ease)}
.faq details[open] summary::after{transform:translateY(-30%) rotate(-135deg)}
.faq p{color:var(--soft);padding:0 20px 22px 0;margin:0}
/* closing: the freezer */
.close{margin:0 var(--gut);border-radius:48px;padding:104px 28px 100px;text-align:center;position:relative;overflow:hidden;background-color:#CFE3F4;background-image:url(/assets/grain.png),radial-gradient(60% 80% at 92% 0%,rgba(96,200,222,.6),transparent 72%),radial-gradient(56% 76% at 6% 0%,rgba(150,226,200,.65),transparent 72%),radial-gradient(125% 120% at 50% -12%,#6FAEEB 0%,#A3CCF3 34%,#D5E7F6 74%);background-size:64px 64px,auto,auto,auto}
.close::after{content:"";position:absolute;inset:0 0 45% 0;background-image:radial-gradient(rgba(255,255,255,.9) .8px,transparent 1.3px),radial-gradient(rgba(255,255,255,.7) .6px,transparent 1.1px);background-size:37px 41px,23px 29px;background-position:0 0,11px 17px;opacity:.5;-webkit-mask-image:linear-gradient(#000,transparent);mask-image:linear-gradient(#000,transparent);pointer-events:none}
.close>*{position:relative;z-index:1}
.close .lead{margin:16px auto 30px;color:#2F4257}
@media (max-width:920px){
 body{--flow-h:900px}
 section{padding:72px 0}
 .hero{padding-top:20px}
 .hero .wrap{grid-template-columns:1fr;gap:34px}
 .fan{height:430px;margin:0 calc(var(--gut)*-1)}.fan .f1{--pw:232px;margin-left:-116px;top:0}.fan .f0,.fan .f2{--pw:184px;top:58px}.fan .f0{margin-left:-236px}.fan .f2{margin-left:52px}
 .shelf{margin-top:-8px}.shelf .fr{--s:78px}
 .shelf .row>span:nth-child(n+5),.shelf .tags>span:nth-child(n+5){display:none}
 .shelf .tags>span{font-size:.8125rem}.tags em{font-size:.8125rem}
 .head{flex-direction:column;align-items:flex-start;gap:14px;margin-bottom:34px}
 .how .grid2{grid-template-columns:1fr}.stage{display:none}
 .step{min-height:0;max-width:none;background:var(--surface);border-radius:var(--r);box-shadow:var(--shadow);padding:28px 24px 0;margin-bottom:16px;overflow:hidden}
 .how.js .step{opacity:1}
 .step .n{font-size:3.75rem;margin-bottom:10px}.step p{font-size:1.0625rem}
 .win{display:flex;justify-content:center;align-items:flex-start;height:290px;margin:24px -24px 0;padding-top:26px;overflow:hidden;background:linear-gradient(165deg,#C9ECD4,#8FDBBB)}
 .win .phone{--pw:226px}
 .bento{display:flex;flex-direction:column}.bx{padding:28px 22px;min-height:0}
 .life .fr{--s:68px}.life>span{font-size:.875rem}.life em{font-size:.8125rem}
 .demo{flex-wrap:wrap;gap:4px 12px}.demo input{flex-basis:100%;order:3}.demo output{margin-left:auto}
 .dish{position:relative;right:auto;bottom:auto;width:84%;margin:18px auto -64px}
 .cart{grid-template-columns:1fr}
 .pledge{grid-template-columns:1fr;padding:6px 4px}.pledge div{padding:18px 20px}.pledge div+div{border-left:0;border-top:1px solid var(--line)}
 .band{border-radius:36px 36px 0 0;padding:72px 0 64px}
 .foods a:nth-child(n+5),.names a:nth-child(n+5){display:none}.foods img{width:66px;height:66px}.names a{font-size:.875rem}
 .faqgrid{grid-template-columns:1fr;gap:26px}
 .close{margin:0 12px;border-radius:32px;padding:72px 20px}
}`.replace(/\n\s*/g, '\n').trim();

const JS = `(function(){var S=[[0,[198,59,40]],[.24,[194,122,10]],[.46,[111,154,30]],[.74,[46,154,99]],[1,[46,154,99]]];
function col(t){for(var i=1;i<5;i++)if(t<=S[i][0]){var a=S[i-1],b=S[i],u=(t-a[0])/(b[0]-a[0]||1);return'rgb('+a[1].map(function(c,j){return Math.round(c+(b[1][j]-c)*u)})+')'}return'rgb(46,154,99)'}
var r=document.getElementById('days'),o=document.getElementById('daysout');
if(r){var F=[].slice.call(document.querySelectorAll('.life [data-d]'));
function draw(){var add=+r.value;F.forEach(function(el){var s=+el.dataset.s,d=+el.dataset.d-add,p=el.querySelectorAll('path'),n=p.length,x=d<0,pos=x?0:d<=3?.03+.07*d:.34+.66*Math.min(1,d/s),lit=x?0:Math.max(1,Math.round(pos*n)),c=col(pos);
for(var i=0;i<n;i++)p[i].setAttribute('stroke',i<lit?c:x?'rgba(198,59,40,.42)':'rgba(30,42,22,.13)');
var t=el.querySelector('em');t.textContent=x?'Expired':d===0?'Today':d===1?'1 day':d+' days';t.className=x?'late':d<=3?'soon':'ok'});
o.textContent=add===0?'Today':add===1?'Tomorrow':'In '+add+' days'}
r.addEventListener('input',draw)}
var h=document.querySelector('.how');
if(h&&'IntersectionObserver'in window){h.classList.add('js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)h.dataset.step=e.target.dataset.i})},{rootMargin:'-45% 0px -45% 0px'});
[].forEach.call(h.querySelectorAll('.step'),function(s){io.observe(s)})}})();`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}/">
${headShared}
<link rel="preload" as="image" href="/assets/app/fridge.webp" imagesrcset="/assets/app/fridge-s.webp 468w, /assets/app/fridge.webp 780w" imagesizes="304px" fetchpriority="high">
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
<div class="hero">
  <div class="wrap">
    <div>
      <h1>Scan your receipt. Eat what's in your fridge before it spoils.</h1>
      <p class="lead">One photo of your grocery receipt fills in your fridge, freezer and pantry. Spoiled shows what to use first and picks a dinner for it.</p>
      <div class="cta" id="get">${badge()}<a class="more" href="#how">See how it works</a></div>
      <p class="tiny">${STORE_URL ? 'Available on the App Store for iPhone.' : 'An iPhone app. Coming soon to the App Store.'}</p>
    </div>
    <div class="fan">
      ${phone('freezer', 'The Freezer screen in Spoiled', { css: 244, lazy: false, cls: 'f0' })}
      ${phone('pantry', 'The Pantry screen in Spoiled', { css: 244, lazy: false, cls: 'f2' })}
      ${phone('fridge', 'The Fridge screen in Spoiled: milk, chicken thighs and strawberries stand on the top shelf to use first', { css: 304, lazy: false, cls: 'f1' })}
    </div>
  </div>
</div>

<div class="shelf"><div class="wrap">
  <div class="row">${SHELF.map(([art, , d, s]) => `<span>${food(art, d, s, { lazy: false })}</span>`).join('')}</div>
  <div class="ledge"></div>
  <div class="tags">${SHELF.map(([, name, d]) => `<span>${name}<em class="${daysClass(d)}">${daysWord(d)}</em></span>`).join('')}</div>
</div></div>

<section class="how" id="how" data-step="0"><div class="wrap">
  <div class="head"><h2>From receipt to dinner in three small steps.</h2><p class="lead">You shop like always. Spoiled does the remembering.</p></div>
  <div class="grid2">
    <div>
${STEPS.map(([shot, h, p, alt], i) => `      <div class="step" data-i="${i}"><div class="n" aria-hidden="true">${i + 1}</div><h3>${h}</h3><p>${p}</p><div class="win">${phone(shot, alt, { css: 226 })}</div></div>`).join('\n')}
    </div>
    <div><div class="stage" aria-hidden="true">${STEPS.map(([shot]) => phone(shot, '', { css: 286 })).join('')}</div></div>
  </div>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="head"><h2>Small things that save the food.</h2><p class="lead">Four quiet helpers. None of them ask for your time.</p></div>
  <div class="bento">
    <div class="bx t-fridge c7 rv"><h3>A little clock on every food.</h3><p>Each food gets a ring that shows how much life is left. Green means plenty of time. Amber means use it soon.</p>
      <div class="life">${DEMO.map(([art, name, d, s]) => `<span data-d="${d}" data-s="${s}">${food(art, d, s)}${name}<em class="${daysClass(d)}">${daysWord(d)}</em></span>`).join('')}</div>
      <div class="demo"><label for="days">Move time forward</label><input type="range" id="days" min="0" max="20" value="0"><output id="daysout" for="days">Today</output></div></div>
    <div class="bx t-pantry c5 rv"><h3>Dinner from what you already bought.</h3><p>Rescue recipes use the foods that are about to turn.</p>
      <img class="dish" src="/assets/dishes/creamy-tuscan-chicken-spinach-pasta.webp" width="480" height="480" alt="A bowl of creamy chicken and spinach pasta" loading="lazy" decoding="async"></div>
    <div class="bx t-freezer c5 rv"><h3>One nudge, right when you ask what's for dinner.</h3><p>The dinner nudge is one message a day. No nagging.</p>
      <div class="nts">${note('Your chicken thighs go bad tomorrow', 'Tonight: Sheet-Pan Chicken Fajitas')}${note('Your strawberries go bad in 2 days', 'Tap for a recipe that uses it up.')}</div></div>
    <div class="bx t-plain c7 rv"><h3>Your next list writes itself.</h3><p>Finish the milk and it lands in your restock cart. So do foods that ran out of time.</p>
      <ul class="cart">${cartRow('milk', 'Whole milk', 'Finished today')}${cartRow('eggs', 'Eggs', 'Running low')}${cartRow('banana', 'Bananas', 'Finished yesterday')}${cartRow('garlic', 'Garlic', 'Expired')}</ul></div>
  </div>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="card pledge rv">
    <div><h3>Read, then deleted.</h3><p>Your receipt photo is read to find your groceries. Then we delete it.</p></div>
    <div><h3>Never sold.</h3><p>We do not sell your data. We do not track you across other apps or websites.</p></div>
    <div><h3>Plain rules.</h3><p>The <a href="/privacy">Privacy Policy</a> says what we keep, in words you can read.</p></div>
  </div>
</div></section>

<div class="band"><div class="wrap">
  <div class="head"><h2>How long does it really last?</h2><div><p class="lead" style="margin-bottom:20px;color:#4A3D22">A free guide with plain answers for ${slugs.length} everyday foods, based on USDA FoodKeeper and FDA guidance. Each page has a quick "Is it still good?" check.</p><a class="btn" href="/food/">Open the food guide</a></div></div>
  <div class="rv">
    <div class="foods">${guide.map((g) => `<a href="/food/${g.slug}/" tabindex="-1" aria-hidden="true"><img src="/assets/food/${g.art}.webp" width="256" height="256" alt="" loading="lazy" decoding="async"></a>`).join('')}</div>
    <div class="ledge"></div>
    <div class="names">${guide.map((g) => `<a href="/food/${g.slug}/">${esc(g.name)}</a>`).join('')}</div>
  </div>
</div></div>

<section id="faq"><div class="wrap faqgrid">
  <div><h2>Questions</h2><p class="lead" style="margin-top:16px">Something else? Write to <a href="mailto:support@tryspoiled.com">support@tryspoiled.com</a>.</p></div>
  <div class="faq">
${FAQ.map(([q, a], i) => `    <details${i === 0 ? ' open' : ''}><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
  </div>
</div></section>

<div class="close rv">
  <h2>Tonight, cook what you already bought.</h2>
  <p class="lead">Scan one receipt and see what to use first.</p>
  ${badge()}
</div>
</main>
${footer}<script>${JS}</script>
</body>
</html>
`;
writeFileSync(join(root, 'index.html'), html);

// ── Plain pages: same header and footer, text untouched ────────────────────────
for (const [file, href] of [['support.html', '/support'], ['privacy.html', '/privacy'], ['terms.html', '/terms'], ['404.html', '']]) {
  const path = join(root, file);
  if (!existsSync(path)) continue;
  let page = readFileSync(path, 'utf8');
  const cut = (re, to) => { if (!re.test(page)) throw new Error(`${file}: cannot find ${re}`); page = page.replace(re, to); };
  cut(/(?:<a class="skip"[^>]*>[^<]*<\/a>\s*)?<header class="site">[\s\S]*?<\/header>\r?\n?/, header(href));
  cut(/<footer class="site">[\s\S]*?<\/footer>\r?\n?/, footer);
  cut(/(?:<meta name="color-scheme"[^>]*>\r?\n<meta name="theme-color"[^>]*>\r?\n)?<link rel="icon"[^>]*>\r?\n(?:<link rel="preload"[^>]*>\r?\n)?<link rel="stylesheet" href="\/style\.css">/, headShared);
  page = page.replace(/<main id="main"(?: class="plain")?>/, '<main id="main" class="plain">');
  writeFileSync(path, page);
}
console.log(`built index.html (${(html.length / 1024).toFixed(1)} KB) and stamped the header and footer on the plain pages`);
