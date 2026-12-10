// lib/widgetHtml.js — TrustDrop public review widget: coverflow testimonial carousel.
//
// Rendered as a standalone HTML document inside an iframe, so it ships its own
// inline CSS + a small vanilla JS controller. No React, no bundler, no external
// JS — the route's Content-Security-Policy allows inline style/script only.

const WIDGET_CSS = `.td-w{
  --td-navy:#211a46;
  --td-ink:#2b2160;
  --td-muted:#6b6489;
  --td-faint:#6f6789;
  --td-line:#e6e2f2;
  --td-accent:#3b2e7c;
  --td-accent2:#4a3a96;
  --td-mint:#a8dadc;
  --td-gold:#e0a03c;
  --td-green:#1f9d5c;
  --td-cream:#f7f6fb;
  position:relative;
  isolation:isolate;
  width:100%;
  max-width:620px;
  margin:0 auto;
  padding:clamp(8px,2vw,16px);
  color:var(--td-navy);
  color-scheme:light;
  font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  line-height:1.55;
  -webkit-font-smoothing:antialiased;
  text-rendering:optimizeLegibility;
  overflow-wrap:anywhere;
}
.td-w *{box-sizing:border-box}
.td-w{box-sizing:border-box}
.td-w h1,.td-w h2,.td-w h3,.td-w p,.td-w figure,.td-w blockquote{margin:0}
.td-w button,.td-w a{font:inherit}
.td-w a{color:inherit}

/* ---------- Header ---------- */
.td-head{
  position:relative;
  isolation:isolate;
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:14px 20px;
  flex-wrap:wrap;
  padding:clamp(13px,2.4vw,18px) clamp(14px,2.4vw,20px);
  overflow:hidden;
  border:1px solid rgba(226,221,240,.95);
  border-radius:20px;
  background:linear-gradient(130deg,#fff 0%,#fff 40%,#f6f3ff 100%);
  box-shadow:0 8px 26px rgba(33,26,70,.05),0 1px 2px rgba(33,26,70,.04);
  animation:td-enter .55s cubic-bezier(.16,1,.3,1) both;
}
.td-head:before{
  position:absolute;z-index:-1;content:"";width:250px;height:200px;right:-90px;top:-115px;
  border-radius:50%;background:radial-gradient(circle,rgba(168,218,220,.5),rgba(168,218,220,0) 70%);
  animation:td-glow 16s ease-in-out infinite alternate;
}
.td-biz{display:flex;align-items:center;gap:11px;flex:1 1 200px;min-width:0}
.td-mark{
  display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:12px;
  background:linear-gradient(140deg,#4a3a96 0%,#3b2e7c 58%,#2b2160 100%);
  box-shadow:0 8px 18px -8px rgba(43,33,96,.75),inset 0 1px 0 rgba(255,255,255,.28);
  position:relative;overflow:hidden;
}
.td-mark svg{position:relative;z-index:1;width:21px;height:21px;fill:var(--td-mint)}
.td-brand-copy{min-width:0}
.td-eyebrow{display:flex;align-items:center;gap:6px;margin-bottom:2px!important;color:var(--td-accent);font-size:9px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.td-eyebrow:before{content:"";width:13px;height:2px;border-radius:2px;background:linear-gradient(90deg,var(--td-mint),var(--td-accent))}
.td-biz h2{font-family:"Space Grotesk",Inter,system-ui,sans-serif;font-size:clamp(17px,2vw,21px);line-height:1.2;font-weight:700;letter-spacing:-.04em;color:var(--td-navy);overflow-wrap:anywhere}
.td-biz p.td-subtitle{margin-top:3px!important;color:var(--td-muted);font-size:12px;line-height:1.4}
.td-scorebox{
  position:relative;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;
  flex:0 1 auto;min-width:132px;padding:2px 0 2px 18px;border-left:1px solid rgba(226,221,240,.95);
  animation:td-enter .6s cubic-bezier(.16,1,.3,1) .08s both;
}
.td-scoreline{display:flex;align-items:baseline;gap:5px}
.td-scoreline b{font-family:"Space Grotesk",Inter,system-ui,sans-serif;font-size:clamp(26px,3.2vw,32px);font-weight:700;letter-spacing:-.06em;line-height:1;color:var(--td-navy);font-variant-numeric:tabular-nums}
.td-scoreline span{font-size:12px;color:var(--td-muted)}
.td-score-stars{margin-top:5px}
.td-count{display:block;margin-top:2px;color:var(--td-muted);font-size:11px}
.td-stars{display:inline-flex;align-items:center;gap:1.5px;color:var(--td-gold);white-space:nowrap;font-size:12px;letter-spacing:0}
.td-stars i{font-style:normal;color:#ded9ea}

/* ---------- Carousel panel ---------- */
.td-cf{
  position:relative;
  margin-top:12px;
  padding:clamp(12px,2.2vw,18px) clamp(12px,2.2vw,18px) clamp(10px,2vw,14px);
  overflow:hidden;
  border:1px solid rgba(226,221,240,.95);
  border-radius:24px;
  background:linear-gradient(160deg,#fff 0%,#fff 52%,#f7f5ff 100%);
  box-shadow:0 2px 4px rgba(33,26,70,.03),0 16px 38px -24px rgba(33,26,70,.38),inset 0 1px 0 #fff;
  animation:td-enter .6s cubic-bezier(.16,1,.3,1) .06s both;
}
.td-cf:before{
  content:"";position:absolute;left:50%;top:-40px;width:70%;height:220px;transform:translateX(-50%);
  border-radius:50%;background:radial-gradient(closest-side,rgba(74,58,150,.13),rgba(74,58,150,0) 78%);
  pointer-events:none;z-index:0;
}
.td-cf-head{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:10px}
.td-cf-title{font-family:"Space Grotesk",Inter,system-ui,sans-serif;font-size:15.5px;font-weight:700;letter-spacing:-.03em;color:var(--td-navy)}
.td-cf-nav{display:flex;gap:6px}
.td-cf-btn{
  display:grid;place-items:center;width:38px;height:38px;padding:0;
  border:1px solid rgba(226,221,240,.95);border-radius:999px;background:#fff;color:var(--td-ink);
  cursor:pointer;transition:background .18s ease,transform .18s cubic-bezier(.16,1,.3,1),opacity .18s ease,box-shadow .18s ease;
}
.td-cf-btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.td-cf-btn:disabled{opacity:.32;cursor:not-allowed}
.td-cf-btn:focus-visible{outline:2px solid var(--td-accent);outline-offset:2px}
.td-cf-stage{
  position:relative;z-index:1;margin-top:8px;height:17rem;perspective:1000px;
  overflow:hidden;
  touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  cursor:grab;outline:none;
}
.td-cf-stage.is-dragging{cursor:grabbing}
.td-cf-stage:focus-visible{outline:2px solid var(--td-accent);outline-offset:4px;border-radius:18px}
.td-cf-rail{position:relative;height:100%;margin:0;padding:0;list-style:none;transform-style:preserve-3d}
.td-cf-item{position:absolute;left:50%;top:50%;height:100%;list-style:none;transform-style:preserve-3d;will-change:transform,opacity,filter}
.td-cf-card{
  position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;justify-content:center;
  height:100%;
  padding:18px 20px 16px;
  border:1px solid var(--td-line);
  border-radius:22px;
  background:#fff;
  box-shadow:0 30px 60px -30px rgba(43,33,96,.5);
}
.td-cf-card:after{
  content:"";position:absolute;z-index:-1;right:-44px;top:-52px;width:180px;height:180px;border-radius:50%;
  filter:blur(46px);background:rgba(168,218,220,.55);
}
.td-cf-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.td-cf-quote{display:flex;color:var(--td-accent2);opacity:.9}
.td-cf-quote svg{width:26px;height:26px;fill:currentColor}
.td-cf-text{
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;line-clamp:5;
  flex:none;overflow:hidden;
  font-size:16.5px;line-height:1.58;color:#2c2650;letter-spacing:-.011em;
}
.td-cf-who{display:flex;align-items:center;gap:10px;margin-top:16px;flex-wrap:nowrap}
.td-cf-av{
  display:grid;place-items:center;flex:none;width:42px;height:42px;border-radius:999px;
  font-size:11.5px;font-weight:700;letter-spacing:.01em;
  background:linear-gradient(140deg,#4a3a96,#2b2160);color:#fff;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.3);
}
.td-cf-meta{display:flex;flex-direction:column;min-width:0;line-height:1.32}
.td-cf-meta b{font-size:13.5px;font-weight:700;color:var(--td-navy);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.td-cf-meta span{font-size:11.5px;color:var(--td-muted);display:flex;align-items:center;gap:4px;white-space:nowrap}
.td-cf-meta span svg{width:11px;height:11px;fill:none;stroke:var(--td-green);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.td-cf-time{margin-left:auto;font-size:11px;color:var(--td-faint);white-space:nowrap}
/* ---------- Progress + dots ---------- */
.td-cf-foot{position:relative;z-index:1;display:flex;align-items:center;gap:12px;margin-top:8px}
.td-cf-track{flex:1;height:4px;border-radius:99px;background:#ece9f6;overflow:hidden}
.td-cf-bar{height:100%;width:0;border-radius:99px;background:linear-gradient(90deg,var(--td-accent2),var(--td-mint))}
.td-cf-dots{display:flex;flex:none}
.td-cf-dot{display:grid;place-items:center;width:22px;height:22px;padding:0;border:0;background:none;cursor:pointer}
.td-cf-dot i{display:block;width:6px;height:6px;border-radius:99px;background:#ded9ea;transition:width .28s cubic-bezier(.16,1,.3,1),background .28s ease}
.td-cf-dot[aria-current="true"] i{width:18px;background:var(--td-accent)}
.td-cf-dot:focus-visible{outline:2px solid var(--td-accent);outline-offset:1px;border-radius:99px}
.td-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}

/* ---------- States ---------- */
.td-state{
  position:relative;margin-top:12px;padding:clamp(26px,4.4vw,38px) 20px;text-align:center;
  border:1px solid rgba(226,221,240,.95);border-radius:20px;
  background:radial-gradient(100% 140% at 50% 0%,rgba(74,58,150,.08),transparent 64%),#fff;
  box-shadow:0 2px 4px rgba(33,26,70,.025),0 10px 24px -10px rgba(33,26,70,.15),inset 0 1px 0 #fff;
  animation:td-enter .45s cubic-bezier(.16,1,.3,1) both;
}
.td-ico{display:grid;place-items:center;width:48px;height:48px;margin:0 auto 13px;border:1px solid #e3ddf7;border-radius:15px;background:linear-gradient(135deg,#efeaff,#e6f5f6);box-shadow:0 3px 6px rgba(59,46,124,.06),0 9px 20px -10px rgba(59,46,124,.25),inset 0 1px 0 #fff}
.td-ico svg{width:22px;height:22px;stroke:var(--td-accent);fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.td-state h3{font-family:"Space Grotesk",Inter,system-ui,sans-serif;color:var(--td-navy);font-size:17px;font-weight:700;letter-spacing:-.03em}
.td-state p{margin:5px auto 0!important;max-width:34ch;color:var(--td-muted);font-size:13px;line-height:1.65}
.td-btn{display:inline-flex;align-items:center;justify-content:center;min-height:38px;margin-top:14px;padding:9px 18px;border:1px solid rgba(255,255,255,.3);border-radius:999px;background:linear-gradient(135deg,#4a3a96,#2b2160);box-shadow:0 8px 18px -9px rgba(43,33,96,.8);color:#fff;font:700 12.5px Inter,system-ui,sans-serif;cursor:pointer;transition:transform .2s cubic-bezier(.16,1,.3,1),box-shadow .2s ease}
.td-btn:focus-visible,.td-foot a:focus-visible{outline:3px solid rgba(59,46,124,.4);outline-offset:3px}
.td-btn:active{transform:scale(.98)}
.td-sk{border-radius:9px;background:linear-gradient(100deg,#f1eff8 20%,#fbfaff 43%,#eaf3f4 55%,#f1eff8 78%);background-size:240% 100%;animation:td-shimmer 1.45s linear infinite}
.td-skeleton-card{padding:18px 20px 16px;border:1px solid var(--td-line);border-radius:22px;background:#fff;box-shadow:0 18px 26px -24px rgba(33,26,70,.35),inset 0 1px 0 #fff}
.td-foot{display:flex;justify-content:center;align-items:center;gap:4px;margin-top:13px!important;padding:2px 0 1px;color:var(--td-faint);font-size:11px}
.td-foot a{color:var(--td-navy);font-weight:750;text-decoration:none;transition:color .18s ease}
.td-foot a:hover{color:var(--td-accent);text-decoration:underline;text-underline-offset:3px}
.td-foot .td-foot-mark{display:inline-grid;place-items:center;width:16px;height:16px;margin-right:1px;border-radius:5px;background:linear-gradient(135deg,#4a3a96,#2b2160);color:var(--td-mint);font-size:9px}

/* ---------- Grid layout (?layout=grid) ----------
   Same card markup as the carousel, laid out as a plain responsive grid.
   Nothing here runs unless the embed asks for it. */
.td-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:12px;margin:8px 0 0;padding:0;list-style:none}
.td-grid .td-cf-item{position:static;left:auto;top:auto;height:auto;transform:none!important;opacity:1;visibility:visible;filter:none;will-change:auto}
.td-grid .td-cf-card{height:auto;justify-content:flex-start;box-shadow:0 16px 36px -28px rgba(43,33,96,.5)}
.td-grid .td-cf-text{-webkit-line-clamp:6;line-clamp:6;font-size:15.5px}
.td-grid .td-cf-who{margin-top:auto;padding-top:14px}
@media(max-width:420px){.td-grid{grid-template-columns:1fr}}

@keyframes td-enter{from{opacity:0;transform:translate3d(0,10px,0)}to{opacity:1;transform:translate3d(0,0,0)}}
@keyframes td-shimmer{to{background-position:-240% 0}}
@keyframes td-glow{0%{transform:translate3d(0,0,0) scale(1);opacity:.7}100%{transform:translate3d(-18px,14px,0) scale(1.08);opacity:1}}

@media(hover:hover) and (pointer:fine){
  .td-cf-btn:hover:not(:disabled){background:#f6f4ff;box-shadow:0 6px 14px -10px rgba(43,33,96,.6)}
  .td-btn:hover{transform:translateY(-1px);box-shadow:0 11px 22px -9px rgba(43,33,96,.85)}
}
@media(max-width:560px){
  .td-w{padding:8px}
  .td-head{gap:12px;padding:14px;border-radius:18px}
  .td-biz{flex-basis:100%}
  .td-mark{width:36px;height:36px;border-radius:11px}
  .td-scorebox{flex-basis:100%;min-width:0;padding:11px 0 0;border-left:0;border-top:1px solid rgba(226,221,240,.95)}
  .td-scoreline b{font-size:27px}
  .td-scoreline{display:inline-flex}
  .td-score-stars{display:inline-block;margin-top:0;margin-left:6px}
  .td-score-summary{display:flex;align-items:center;flex-wrap:wrap;gap:3px 8px}
  .td-cf{padding:11px;border-radius:20px}
  .td-cf-stage{height:16.5rem;margin-top:6px}
  .td-cf-card{padding:15px 16px 14px;border-radius:19px}
  .td-cf-text{font-size:15px;line-height:1.55}
  .td-cf-quote svg{width:22px;height:22px}
  .td-cf-top{margin-bottom:8px}
  .td-cf-who{margin-top:13px;gap:9px}
  .td-cf-av{width:38px;height:38px;font-size:11px}
  .td-cf-meta b{font-size:13px}
  .td-cf-time{font-size:10.5px}
  .td-cf-btn{width:36px;height:36px}
  .td-state{padding:26px 16px}
}
@media(max-width:360px){
  .td-w{padding:6px}
  .td-cf-stage{height:15.5rem}
  .td-cf-text{font-size:14.5px}
}
@media(prefers-reduced-motion:reduce){
  .td-w *,.td-w *::before,.td-w *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important;transition-duration:.01ms!important}
  .td-head:before{animation:none!important}
  .td-cf-stage{cursor:default}
}
`;

function tdEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

const TD_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
const TD_TONES = [
  ['#efeaff', '#4a3a96'],
  ['#e6f5f6', '#1d6b6b'],
  ['#e3f6ec', '#1f9d5c'],
  ['#fff1de', '#b56a12'],
  ['#fce8f1', '#b03268'],
  ['#e8ecff', '#3a4bb5'],
];
const TD_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l4.2 4.2L19.5 6"/></svg>';
const TD_QUOTE = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13.2 5.2c-6 2.9-9.6 7.6-9.6 13.7 0 4.8 2.7 7.9 6.6 7.9 3.3 0 5.8-2.4 5.8-5.6 0-3-2.1-5.2-5-5.2-.5 0-1 .1-1.3.2.6-2.7 2.6-5 5.4-6.5l-1.9-4.5zm13.7 0c-6 2.9-9.6 7.6-9.6 13.7 0 4.8 2.7 7.9 6.6 7.9 3.3 0 5.8-2.4 5.8-5.6 0-3-2.1-5.2-5-5.2-.5 0-1 .1-1.3.2.6-2.7 2.6-5 5.4-6.5l-1.9-4.5z"/></svg>';
const TD_CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
const TD_CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg>';
const TD_ICON_WARN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3.9L2.4 17.5A2 2 0 004.1 20.5h15.8a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/><path d="M12 9v4.2M12 16.5v.01"/></svg>';
const TD_ICON_SPARKLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 1.9 5.8L20 11l-6.1 2.1L12 19l-1.9-5.9L4 11l6.1-2.2L12 3Z"/><path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z"/></svg>';

function tdInitials(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  const a = Array.from(parts[0] || '?')[0] || '?';
  const b = parts.length > 1 ? Array.from(parts[parts.length - 1])[0] || '' : '';
  return (a + b).toUpperCase();
}

function tdTone(name) {
  const value = String(name || 'customer');
  let hash = 0;
  for (let i = 0; i < value.length; i++) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  return TD_TONES[Math.abs(hash) % TD_TONES.length];
}

function tdStars(n) {
  const score = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return '<span class="td-stars" role="img" aria-label="' + score + ' out of 5 stars">' +
    '<span aria-hidden="true">' + '★'.repeat(score) + '</span><i aria-hidden="true">' + '★'.repeat(5 - score) + '</i></span>';
}

function tdDate(d) {
  const t = new Date(d);
  return isNaN(t) ? '' : t.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function tdState(icon, title, text, action) {
  return '<section class="td-state" role="status"><div class="td-ico">' + icon + '</div><h3>' + title + '</h3><p>' + text + '</p>' + (action || '') + '</section>';
}

function tdCard(review, i) {
  const name = String(review.name || 'Customer').trim() || 'Customer';
  const tone = tdTone(name);
  const date = tdDate(review.date);
  const iso = review.date && !isNaN(new Date(review.date)) ? new Date(review.date).toISOString() : '';
  return '<li class="td-cf-item" data-td-card>' +
    '<figure class="td-cf-card">' +
      '<div class="td-cf-top"><span class="td-cf-quote">' + TD_QUOTE + '</span>' + tdStars(review.rating) + '</div>' +
      '<blockquote class="td-cf-text">' + tdEsc(review.text || '') + '</blockquote>' +
      '<figcaption class="td-cf-who">' +
        '<span class="td-cf-av" aria-hidden="true" style="background:linear-gradient(140deg,' + tone[0] + ',' + tone[1] + ');color:' + tone[1] + '">' + tdEsc(tdInitials(name)) + '</span>' +
        '<span class="td-cf-meta"><b>' + tdEsc(name) + '</b><span>' + TD_CHECK + 'Verified customer</span></span>' +
        (date ? '<time class="td-cf-time" datetime="' + tdEsc(iso) + '">' + tdEsc(date) + '</time>' : '') +
      '</figcaption>' +
    '</figure></li>';
}

/* data: { state: 'ready' | 'loading' | 'error' | 'notFound', businessName, reviews: [{ name, rating, text, date }] } */
function renderWidget(data) {
  const biz = tdEsc(data.businessName || 'this business');
  let head = '';
  let body = '';

  if (data.state === 'loading') {
    head = '<header class="td-head" aria-busy="true"><div class="td-biz"><span class="td-mark">' + TD_STAR + '</span><div class="td-brand-copy"><p class="td-eyebrow">TrustDrop reviews</p><div class="td-sk" style="width:160px;max-width:52vw;height:20px"></div><div class="td-sk" style="width:105px;height:11px;margin-top:7px"></div></div></div><div class="td-scorebox"><div class="td-sk" style="width:80px;height:30px"></div><div class="td-sk" style="width:104px;height:11px;margin-top:7px"></div></div></header>';
    body = '<section class="td-cf" aria-busy="true"><div class="td-cf-head"><div class="td-sk" style="width:118px;height:17px"></div><div class="td-sk" style="width:38px;height:38px;border-radius:99px"></div></div><div class="td-skeleton-card"><div class="td-cf-top"><div class="td-sk" style="width:26px;height:26px"></div><div class="td-sk" style="width:64px;height:12px"></div></div><div class="td-sk" style="width:94%;height:15px;margin-top:12px"></div><div class="td-sk" style="width:80%;height:15px;margin-top:8px"></div><div class="td-sk" style="width:56%;height:15px;margin-top:8px"></div><div class="td-cf-who"><div class="td-sk" style="width:42px;height:42px;border-radius:99px"></div><div><div class="td-sk" style="width:96px;height:13px"></div><div class="td-sk" style="width:112px;height:11px;margin-top:6px"></div></div></div></div></section>';
  } else if (data.state === 'notFound') {
    body = tdState(TD_ICON_WARN, 'Widget not found', 'This TrustDrop widget link is invalid or the business is unavailable.');
  } else if (data.state === 'error') {
    body = tdState(TD_ICON_WARN, 'Reviews couldn’t load', 'Check your connection and try again. Your page is unaffected.', '<button type="button" class="td-btn" data-td-retry>Try again</button>');
  } else {
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    const rated = reviews.map((r) => Number(r.rating)).filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
    const avg = rated.length ? rated.reduce((sum, r) => sum + r, 0) / rated.length : 0;
    const countLabel = reviews.length === 1 ? '1 approved review' : reviews.length + ' approved reviews';

    head = '<header class="td-head">' +
      '<div class="td-biz"><span class="td-mark">' + TD_STAR + '</span><div class="td-brand-copy">' +
      '<p class="td-eyebrow">TrustDrop · customer feedback</p><h2>' + biz + '</h2><p class="td-subtitle">Real experiences from real customers</p>' +
      '</div></div>' +
      (reviews.length
        ? '<div class="td-scorebox"><div class="td-scoreline"><b>' + avg.toFixed(1) + '</b><span>/ 5</span></div><div class="td-score-summary"><span class="td-score-stars">' + tdStars(avg) + '</span><span class="td-count">' + countLabel + '</span></div></div>'
        : '<div class="td-scorebox"><span class="td-count">Building customer trust</span></div>') +
      '</header>';

    if (!reviews.length) {
      body = tdState(TD_ICON_SPARKLE, 'Your story starts here', 'Approved reviews from ' + biz + ' customers will appear here.');
    } else if (data.layout === 'grid') {
      /* Same cards, no carousel: the plain grid some sites embed instead. */
      body = '<section class="td-grid-wrap">' +
        '<div class="td-cf-head"><h3 class="td-cf-title">What people say</h3></div>' +
        '<ul class="td-grid">' + reviews.map(tdCard).join('') + '</ul>' +
      '</section>';
    } else {
      const multi = reviews.length > 1;
      body = '<section class="td-cf" data-td-cf data-index="0" aria-roledescription="carousel" aria-label="Customer testimonials">' +
        '<div class="td-cf-head"><h3 class="td-cf-title">What people say</h3>' +
          (multi ? '<div class="td-cf-nav"><button type="button" class="td-cf-btn" data-td-prev aria-label="Previous testimonial">' + TD_CHEV_L + '</button>' +
            '<button type="button" class="td-cf-btn" data-td-next aria-label="Next testimonial">' + TD_CHEV_R + '</button></div>' : '') +
        '</div>' +
        '<div class="td-cf-stage" data-td-stage tabindex="0" role="group" aria-label="Testimonials. Use the left and right arrow keys, or drag.">' +
          '<ul class="td-cf-rail">' + reviews.map(tdCard).join('') + '</ul>' +
        '</div>' +
        '<p class="td-sr" data-td-live aria-live="polite">Testimonial 1 of ' + reviews.length + '</p>' +
        (multi
          ? '<div class="td-cf-foot"><div class="td-cf-track"><div class="td-cf-bar" data-td-bar></div></div>' +
            '<div class="td-cf-dots">' + reviews.map((r, i) =>
              '<button type="button" class="td-cf-dot" data-td-dot aria-label="Show testimonial ' + (i + 1) + ' of ' + reviews.length + '" aria-current="' + (i === 0) + '"><i></i></button>'
            ).join('') + '</div></div>'
          : '') +
      '</section>';
    }
  }

  return '<div class="td-w">' + head + body +
    '<footer class="td-foot"><span class="td-foot-mark" aria-hidden="true">★</span> Powered by <a href="https://trustdrop-lac.vercel.app" target="_blank" rel="noopener noreferrer">TrustDrop</a></footer>' +
    '</div>';
}

// Coverflow controller: spring-damped motion value, drag with momentum,
// arrows/dots/keyboard, and a flat (non-3D) fallback for reduced motion.
const WIDGET_JS = `(function(){
  var root = document.querySelector('[data-td-cf]');
  if(!root) return;
  var cards = [].slice.call(root.querySelectorAll('[data-td-card]'));
  var n = cards.length;
  if(!n) return;

  var stage = root.querySelector('[data-td-stage]');
  var prev = root.querySelector('[data-td-prev]');
  var next = root.querySelector('[data-td-next]');
  var bar = root.querySelector('[data-td-bar]');
  var dots = [].slice.call(root.querySelectorAll('[data-td-dot]'));
  var live = root.querySelector('[data-td-live]');
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mq.matches;

  var index = Math.max(0, Math.min(n - 1, parseInt(root.getAttribute('data-index') || '0', 10) || 0));
  var pos = index, target = index, vel = 0, raf = null, last = 0, w = 340;
  var drag = null;

  function clamp(v, a, b){ return Math.max(a, Math.min(b, v)); }

  function paint(){
    for(var i = 0; i < n; i++){
      var el = cards[i], d = i - pos, ad = Math.abs(d), sgn = d < 0 ? -1 : 1;
      var x, ry, sc, z, op, zi, bl;
      if(reduce){
        x = d * (w + 16); ry = 0; sc = 1; z = 0; bl = 0;
        op = ad <= 0.5 ? 1 : 0;
      } else {
        x = sgn * Math.min(ad, 1) * w * 0.62 + Math.max(0, ad - 1) * w * 0.3 * sgn;
        ry = clamp(d, -1.4, 1.4) * -38;
        sc = 1 - Math.min(ad, 2) * 0.12;
        z = -Math.min(ad, 2) * 120;
        op = Math.max(0, 1 - ad * 0.38);
        bl = Math.min(ad, 2) * 1.6;
      }
      zi = 100 - Math.round(ad * 10);
      el.style.width = w + 'px';
      el.style.marginLeft = (-w / 2) + 'px';
      el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,-50%,' + z.toFixed(1) + 'px) rotateY(' + ry.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
      el.style.opacity = op < 0.02 ? '0' : String(op.toFixed(3));
      el.style.zIndex = String(zi);
      el.style.filter = bl > 0.04 ? 'blur(' + bl.toFixed(2) + 'px)' : '';
      el.style.visibility = op < 0.02 ? 'hidden' : 'visible';
    }
    if(bar) bar.style.width = (n > 1 ? clamp(pos, 0, n - 1) / (n - 1) * 100 : 100) + '%';
  }

  function sync(){
    [].forEach.call(cards, function(el, i){
      el.setAttribute('aria-hidden', i === index ? 'false' : 'true');
    });
    dots.forEach(function(d, i){ d.setAttribute('aria-current', i === index ? 'true' : 'false'); });
    if(prev) prev.disabled = index <= 0;
    if(next) next.disabled = index >= n - 1;
    if(live) live.textContent = 'Testimonial ' + (index + 1) + ' of ' + n;
  }

  function measure(){
    var ww = stage.clientWidth - 40;
    w = Math.max(200, Math.min(380, ww));
    paint();
  }

  function tick(now){
    raf = null;
    var dt = last ? (now - last) / 1000 : 0.016;
    last = now;
    if(!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.032);
    var steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for(var s = 0; s < steps; s++){
      var f = -140 * (pos - target) - 17 * vel;
      vel += f * h;
      pos += vel * h;
    }
    if(Math.abs(pos - target) < 0.0015 && Math.abs(vel) < 0.04){
      pos = target; vel = 0; paint(); return;
    }
    paint();
    raf = window.requestAnimationFrame(tick);
  }

  function run(){
    if(reduce){ pos = target; vel = 0; paint(); return; }
    if(raf) return;
    last = 0;
    raf = window.requestAnimationFrame(tick);
  }

  function goTo(i, v){
    index = clamp(Math.round(i), 0, n - 1);
    target = index;
    if(typeof v === 'number' && isFinite(v)) vel = v;
    run();
    sync();
  }

  if(prev) prev.addEventListener('click', function(){ goTo(index - 1); });
  if(next) next.addEventListener('click', function(){ goTo(index + 1); });
  dots.forEach(function(d, i){ d.addEventListener('click', function(){ goTo(i); }); });

  stage.addEventListener('keydown', function(e){
    var k = e.key;
    if(k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Home' || k === 'End'){
      e.preventDefault();
      if(k === 'ArrowRight') goTo(index + 1);
      else if(k === 'ArrowLeft') goTo(index - 1);
      else if(k === 'Home') goTo(0);
      else goTo(n - 1);
    }
  });

  function down(e){
    if(reduce || !e.isPrimary) return;
    if(raf){ window.cancelAnimationFrame(raf); raf = null; }
    vel = 0; target = pos;
    drag = { x: e.clientX, p: pos, t: performance.now(), v: 0 };
    try { stage.setPointerCapture(e.pointerId); } catch(err) {}
    stage.classList.add('is-dragging');
  }
  function move(e){
    if(!drag) return;
    var dnext = drag.p - (e.clientX - drag.x) / (w * 0.62);
    var now = performance.now();
    var dt = Math.max(1, now - drag.t);
    drag.v = ((drag.p - dnext) - (drag.p - pos)) / dt * 1000;
    drag.t = now;
    pos = clamp(dnext, -0.4, n - 0.6);
    paint();
  }
  function up(){
    if(!drag) return;
    var d = drag; drag = null;
    stage.classList.remove('is-dragging');
    var fling = -d.v * 0.12;
    goTo(pos + fling, -d.v);
  }
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('lostpointercapture', up);

  var onMq = function(){
    reduce = mq.matches;
    if(reduce && raf){ window.cancelAnimationFrame(raf); raf = null; pos = target; vel = 0; }
    paint();
  };
  if(mq.addEventListener) mq.addEventListener('change', onMq);
  else if(mq.addListener) mq.addListener(onMq);

  if(window.ResizeObserver){
    new ResizeObserver(measure).observe(stage);
  } else {
    window.addEventListener('resize', measure);
  }

  measure();
  sync();
})();

document.addEventListener('click', function(e){
  if(e.target.closest('[data-td-retry]')) location.reload();
});`;

export function renderWidgetDocument(data) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><meta name="referrer" content="strict-origin-when-cross-origin">' +
    '<title>Customer reviews · TrustDrop</title>' +
    '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">' +
    '<style>html,body{margin:0;min-height:100%;background:#f7f6fb}body{padding:0}button{font-family:inherit}' + WIDGET_CSS + '</style></head><body>' + renderWidget(data) +
    '<script>' + WIDGET_JS + '</script></body></html>';
}
