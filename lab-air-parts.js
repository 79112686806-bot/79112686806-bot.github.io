import * as T from 'three';
import {OrbitControls} from '/vendor/OrbitControls.js';
const CSS = `
.lab2{position:relative;border:1.5px solid var(--line,rgba(74,44,20,.26));border-bottom-width:4px;border-radius:14px;overflow:hidden;background:rgba(255,250,238,.55);font-family:"PT Serif",Georgia,serif;color:var(--ink,#3a2313)}
.lab-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 12px 0}
.lm-s{display:none}.lab-modes{display:inline-flex;padding:3px;border-radius:22px;background:rgba(74,44,20,.1)}
.lab-modes button{padding:7px 14px;border:0;border-radius:18px;background:none;font:700 14.5px "PT Serif",Georgia,serif;color:var(--ink-soft,#6e4b2c);cursor:pointer;white-space:nowrap}
.lab-modes button.on{background:#fffaf0;color:var(--sanguine,#9a3a1b);box-shadow:0 2px 0 rgba(74,44,20,.18)}
.lab-chaps{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;scrollbar-width:thin}
.lab-chaps button{flex:none;display:flex;align-items:center;gap:6px;padding:6px 12px 6px 6px;border-radius:18px;border:1.5px solid var(--line,rgba(74,44,20,.26));background:#fffaf0;font:700 13.5px "PT Serif",Georgia,serif;color:var(--ink-soft,#6e4b2c);cursor:pointer;white-space:nowrap}
.lab-chaps button i{font-style:normal;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;background:rgba(74,44,20,.08);font-size:14px}
.lab-chaps button.on{border-color:var(--sanguine,#9a3a1b);color:#fff6e6;background:var(--sanguine,#9a3a1b)}.lab-chaps button.on i{background:rgba(255,255,255,.2)}
.lab-chaps button.seen:not(.on){color:#3f6a32;border-color:rgba(63,106,50,.45)}
.lab-stage{position:relative;height:min(62vh,560px);min-height:340px;touch-action:none;background:radial-gradient(ellipse at 50% 38%,rgba(255,250,236,.95),rgba(242,228,196,.6) 70%),var(--parchment,#f2e4c4);border-top:1px solid var(--line,rgba(74,44,20,.2));border-bottom:1px solid var(--line,rgba(74,44,20,.2))}
.lab-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;outline:none;cursor:grab}.lab-stage canvas.grab{cursor:grabbing}
.lab-labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lab-lb{position:absolute;left:0;top:0;transition:opacity .25s;will-change:transform}
.lab-lb i{position:absolute;left:-4px;top:-4px;width:8px;height:8px;border-radius:50%;background:var(--sanguine,#9a3a1b);box-shadow:0 0 0 2px #fff8ea}
.lab-leads{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.lab-leads path{fill:none;stroke:#9a3a1b;stroke-width:1.2;stroke-dasharray:3 2;opacity:.75}
.lab-lb span{position:absolute;left:8px;top:-30px;white-space:nowrap;padding:3px 9px;border-radius:12px;background:rgba(255,250,238,.95);border:1px solid rgba(74,44,20,.35);font-size:13px;line-height:1.3;color:var(--ink,#3a2313);box-shadow:0 2px 0 rgba(74,44,20,.15)}
.lab-lb.hot span{background:var(--sanguine,#9a3a1b);border-color:var(--sanguine,#9a3a1b);color:#fff6e6}
.lab-lb.dim i{display:none}.lab-lb.dim span{left:0;top:0;transform:translate(-50%,-50%);background:#fff3cf;border-color:#c9a227;font-weight:700}
.lab-lb.cg i{width:14px;height:14px;left:-7px;top:-7px;background:conic-gradient(#3a2313 0 25%,#fff8ea 0 50%,#3a2313 0 75%,#fff8ea 0);border:1.5px solid #3a2313;box-shadow:none}
.lab-lb.n i{display:none}.lab-lb.n span{left:0;top:0;transform:translate(-50%,-50%);width:26px;height:26px;padding:0;display:grid;place-items:center;border-radius:50%;background:var(--sanguine,#9a3a1b);border:2px solid #fff8ea;color:#fff6e6;font-weight:700}
.lab-lb.tiny i{display:none}.lab-lb.tiny span{left:0;top:0;transform:translate(-50%,-50%);padding:0 4px;font-size:11px;border-radius:6px;background:rgba(255,250,238,.85)}
.lab-lb.tiny.sel span{background:var(--sanguine,#9a3a1b);color:#fff6e6;border-color:var(--sanguine,#9a3a1b)}
.lab-lb.row i{display:none}.lab-lb.row span{left:auto;right:0;top:0;transform:translateY(-50%);background:none;border:0;box-shadow:none;font-style:italic;color:var(--ink-soft,#6e4b2c);font-size:12.5px}
.lab-spots{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lab-spot{position:absolute;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;padding:0;border:0;background:none;cursor:pointer;pointer-events:auto;transition:opacity .25s}
.lab-spot:before{content:"";position:absolute;inset:7px;border-radius:50%;background:#e0661b;border:2.5px solid #fff8ea;box-shadow:0 2px 6px rgba(58,35,19,.45)}
.lab-spot:after{content:"";position:absolute;inset:3px;border-radius:50%;border:2px solid #e0661b;animation:lsPulse 1.8s ease-out infinite}
.lab-spot.seen:before{background:#5d8a48}.lab-spot.seen:after{border-color:#5d8a48;animation-duration:3.2s;opacity:.5}
.lab-spot.on:before{background:var(--sanguine,#9a3a1b);transform:scale(1.2)}
.lab-spot b{position:absolute;left:50%;bottom:100%;transform:translate(-50%,4px);padding:2px 8px;border-radius:10px;background:rgba(58,35,19,.88);color:#fff6e6;font:700 12px "PT Serif",Georgia,serif;white-space:nowrap;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none}
.lab-spot:hover b,.lab-spot:focus-visible b{opacity:1;transform:translate(-50%,-2px)}
@keyframes lsPulse{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.5);opacity:0}}
.lab-cap{position:absolute;left:12px;top:12px;max-width:calc(100% - 70px);padding:7px 14px;border-radius:18px;background:rgba(58,35,19,.88);color:#fff6e6;font-size:14.5px;line-height:1.35;pointer-events:none;z-index:2}
.lab-prog{position:absolute;right:62px;top:12px;padding:5px 12px;border-radius:16px;background:rgba(255,250,238,.95);border:1.5px solid #e0a35b;font-size:13px;font-weight:700;color:#8a4a1b;pointer-events:none;z-index:2}
.lab-prog.done{background:#e9f4e2;border-color:#3f6a32;color:#2f5f2a}.lab-prog.pop{animation:lfPop .5s}@keyframes lfPop{40%{transform:scale(1.12)}}
.lab-hint{position:absolute;left:12px;right:70px;bottom:12px;margin:auto;max-width:max-content;display:flex;align-items:center;gap:8px;padding:6px 14px 6px 8px;border-radius:16px;background:rgba(58,35,19,.86);font-size:13px;line-height:1.3;color:#fff6e6;pointer-events:none;transition:opacity .5s;z-index:2}.lab-hint.off{opacity:0}
.lab-hint b{color:#ffd98a}.lh-hand{font-size:20px;display:inline-block;animation:lhDrag 2.2s ease-in-out infinite}@keyframes lhDrag{0%,100%{transform:translateX(-6px) rotate(-8deg)}50%{transform:translateX(8px) rotate(8deg)}}
.lh-t{display:none}@media(hover:none) and (pointer:coarse){.lh-m{display:none}.lh-t{display:inline}}
.lab-nav{position:absolute;right:10px;top:50%;transform:translateY(-50%);display:grid;gap:6px;z-index:3}
.lab-nav button{width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(74,44,20,.35);background:rgba(255,250,238,.95);font:700 18px/1 Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;box-shadow:0 2px 0 rgba(74,44,20,.22);touch-action:manipulation}
.lab-nav button:hover{border-color:var(--sanguine,#9a3a1b);color:var(--sanguine,#9a3a1b)}.lab-nav button:active{transform:translateY(2px);box-shadow:none}
.lab-nav button.on{background:var(--sanguine,#9a3a1b);border-color:var(--sanguine,#9a3a1b);color:#fff6e6}
.lab-info{position:absolute;left:0;top:0;z-index:4;width:min(270px,calc(100% - 70px));padding:12px 32px 12px 14px;border-radius:12px;background:#fffaf0;border:2px solid var(--sanguine,#9a3a1b);box-shadow:0 10px 24px rgba(58,35,19,.3);font-size:14.5px;line-height:1.4}
.lab-info.pop{animation:liPop .35s cubic-bezier(.2,.9,.3,1.3)}@keyframes liPop{0%{opacity:0;scale:.6}100%{opacity:1;scale:1}}
.lab-info b{display:block;font:700 21px/1.15 "Cormorant Garamond",Georgia,serif;color:var(--sanguine,#9a3a1b)}.lab-info p{margin:5px 0 0}
.lab-info .li-toy{margin-top:8px;padding:6px 9px;border-radius:8px;background:#fff3cf;font-size:13.5px}
.lab-info .li-x{position:absolute;right:4px;top:3px;width:28px;height:28px;border:0;background:none;font-size:22px;color:var(--ink-soft,#6e4b2c);cursor:pointer}
.lab-info .li-go{margin-top:9px;padding:6px 13px;border-radius:15px;border:1.5px solid var(--sanguine,#9a3a1b);background:var(--sanguine,#9a3a1b);color:#fff6e6;font:700 13px "PT Serif",Georgia,serif;cursor:pointer}
.lab-coach{position:absolute;inset:0;z-index:6;display:grid;place-items:center;padding:20px;background:rgba(36,22,12,.55);color:#fff6e6;text-align:center;cursor:pointer;animation:lcIn .4s}
.lab-coach div{max-width:420px;display:grid;gap:12px;justify-items:center}
.lab-coach .big{font-size:56px;line-height:1;animation:lcTap 1.3s ease-in-out infinite}
.lab-coach p{margin:0;font-size:19px;line-height:1.4}.lab-coach p.s{font-size:15px;color:#f2dcb4}
.lab-coach .dot{display:inline-block;width:18px;height:18px;border-radius:50%;background:#e0661b;border:2.5px solid #fff8ea;vertical-align:-3px;box-shadow:0 0 0 4px rgba(224,102,27,.35)}
.lab-coach button{padding:10px 26px;border-radius:22px;border:0;background:#e0661b;color:#fff;font:700 16px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 4px 0 #9a3a1b}
@keyframes lcIn{from{opacity:0}}@keyframes lcTap{0%,100%{transform:translateY(0)}50%{transform:translateY(10px) scale(.92)}}
.lab-load{display:grid;place-items:center;height:100%;color:var(--ink-soft,#6e4b2c)}
/* ---------- кнопки опыта ---------- */
.lab-deck{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:flex-start;padding:12px 14px;background:linear-gradient(#fff6e2,#fbefd6);border-bottom:1px solid var(--line,rgba(74,44,20,.2))}
.lab-deck[hidden]{display:none}
.dk-g{display:grid;gap:6px;min-width:0}.dk-l{font-size:13px;font-weight:700;color:var(--ink-soft,#6e4b2c)}
.dk-o{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.dk-b{display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:12px;border:1.5px solid rgba(74,44,20,.3);border-bottom-width:3px;background:#fffaf0;font:700 14px "PT Serif",Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;touch-action:manipulation}
.dk-b:hover{border-color:var(--sanguine,#9a3a1b)}.dk-b.on{background:var(--sanguine,#9a3a1b);border-color:#6e2a12;color:#fff6e6}
.dk-b svg{flex:none}
.dk-step{display:inline-flex;align-items:center;gap:8px}.dk-step button{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(74,44,20,.3);border-bottom-width:3px;background:#fffaf0;font:700 20px/1 Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;touch-action:manipulation}
.dk-step span{display:inline-flex;align-items:flex-end;gap:2px;min-width:44px;justify-content:center;font-weight:700;font-size:15px}
.dk-go{padding:11px 22px;border-radius:24px;border:0;background:linear-gradient(#7cc35a,#3f8a3a);color:#fff;font:700 17px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 4px 0 #285a24;text-shadow:0 1px 0 rgba(0,0,0,.25);touch-action:manipulation;user-select:none;-webkit-user-select:none}
.dk-go:active,.dk-go.hold{transform:translateY(3px);box-shadow:0 1px 0 #285a24}
.dk-go.red{background:linear-gradient(#e2593b,#a83218);box-shadow:0 4px 0 #6e1f0e}.dk-go.red:active,.dk-go.red.hold{box-shadow:0 1px 0 #6e1f0e}
.dk-go[disabled]{opacity:.6;cursor:wait}
.dk-out{flex:1 1 100%;margin:0;font-size:15px;line-height:1.45}.dk-out small{color:var(--ink-soft,#6e4b2c)}
.dk-out .big{font-size:19px}
.dk-bars{flex:1 1 100%;display:grid;gap:4px;margin:0;padding:0;list-style:none;font-size:13.5px}
.dk-bars li{display:grid;grid-template-columns:minmax(90px,auto) 1fr auto;gap:8px;align-items:center}
.dk-bars li i{display:block;height:12px;border-radius:6px;background:linear-gradient(90deg,#e3b341,#e0661b);transition:width .6s cubic-bezier(.2,.8,.2,1)}
.dk-range{display:flex;align-items:center;gap:8px;min-width:200px}.dk-range input{flex:1;accent-color:var(--sanguine,#9a3a1b)}
.v-no,.v-loose,.v-hard{color:#a63a1b;font-weight:700}.v-free,.v-snug,.v-tight{color:#3f6a32;font-weight:700}.v-gap{color:#8a6d1f;font-weight:700}
/* ---------- плеер и текст ---------- */
.lab-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line,rgba(74,44,20,.2))}
.lb-btn{flex:none;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(74,44,20,.35);background:#fffaf0;font:700 20px/1 Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;box-shadow:0 2px 0 rgba(74,44,20,.2)}
.lb-play{background:var(--sanguine,#9a3a1b);border-color:var(--sanguine,#9a3a1b);color:#fff6e6;font-size:14px}
.lab-seek{flex:1;min-width:60px;accent-color:var(--sanguine,#9a3a1b)}
.lb-num{flex:none;font-size:13px;color:var(--ink-soft,#6e4b2c);min-width:44px;text-align:right}
.lab-text{padding:12px 18px 16px;font-size:16px;line-height:1.6}
.lab-text h3{font:700 26px/1.15 "Cormorant Garamond",Georgia,serif;margin:0 0 6px}
.lab-lead{font-size:17px;margin:0 0 10px;max-width:820px}
.lab-acc{border-top:1px solid var(--line,rgba(74,44,20,.2));max-width:820px}
.lab-acc summary{list-style:none;display:flex;align-items:center;gap:8px;padding:9px 0;font-weight:700;font-size:15.5px;color:var(--ink,#3a2313);cursor:pointer}
.lab-acc summary::-webkit-details-marker{display:none}
.lab-acc summary:after{content:"＋";margin-left:auto;color:var(--sanguine,#9a3a1b);font-weight:700}.lab-acc[open] summary:after{content:"−"}
.lab-acc div{padding:0 0 10px;font-size:15.5px}.lab-acc ol{margin:0;padding-left:22px}
.lab-next{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:12px}
.lab-next button{padding:9px 18px;border-radius:20px;border:1.5px solid var(--sanguine,#9a3a1b);background:var(--sanguine,#9a3a1b);color:#fff6e6;font:700 15px "PT Serif",Georgia,serif;cursor:pointer}
@media(max-width:700px){.lab-stage{height:58vh;min-height:300px}.lab-cap{font-size:13px;max-width:calc(100% - 64px)}.lab-prog{top:auto;bottom:12px;right:auto;left:12px}
  .lab-nav{top:auto;bottom:10px;transform:none;grid-template-columns:1fr 1fr}.lab-nav button{width:36px;height:36px;font-size:16px}.lab-hint{display:none}
  .lab-modes{width:100%;box-sizing:border-box}.lm-l{display:none}.lm-s{display:inline}.lab-modes button{flex:1;min-width:0;padding:7px 6px;font-size:13.5px;overflow:hidden;text-overflow:ellipsis}.lab-text{padding:10px 14px 14px}.lab-text h3{font-size:23px}.lab-deck{padding:10px 12px;gap:10px 14px}.dk-go{flex:1}}
@media(prefers-reduced-motion:reduce){.lab-spot:after,.lh-hand,.lab-coach .big{animation:none}}
/* ---------- значки вместо эмодзи: тонкие линии цветом текста ---------- */
.lc-ico{width:1.05em;height:1.05em;flex:none;vertical-align:-.15em;margin-right:.25em}
.lab-modes button .lc-ico,.lab-chaps button .lc-ico,.lab-next button .lc-ico,.dk-b .lc-ico,.dk-go .lc-ico,.lab-info .li-go .lc-ico{margin-right:.3em}
.lab-chaps button i .lc-ico,.lh-hand .lc-ico,.lab-coach .big .lc-ico{margin:0;width:1em;height:1em}
`;

// ---------- Значки вместо цветных эмодзи: тонкие линии в стиле чертежа (stroke = currentColor), 24×24 ----------
const LI = {
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17l3 3 5.5-5.5a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  car: '<path d="M4 15.2v-1.6c0-.9.6-1.7 1.4-2l1.2-.4 1.3-2.1A2 2 0 0 1 9.6 8h5.1a2 2 0 0 1 1.7 1l1.4 2.2 1.2.4c.8.3 1.4 1.1 1.4 2v1.6"/><path d="M8.2 11.2h7.6"/><circle cx="7.6" cy="15.8" r="1.9"/><circle cx="16.4" cy="15.8" r="1.9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  bolt: '<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3.2"/>',
  driver: '<path d="M14.4 3.6a3.4 3.4 0 0 1 4.8 0l1.2 1.2a3.4 3.4 0 0 1 0 4.8l-2.2 2.2-6-6z"/><path d="M12.2 5.8l6 6"/><path d="M12.6 11.4l-8.2 8.2"/><path d="M3.4 20.6l1.6-1.6"/>',
  magnet: '<path d="M4.5 20.5V11a7.5 7.5 0 0 1 15 0v9.5"/><path d="M4.5 20.5h3.6M15.9 20.5h3.6M4.5 16h3.6M15.9 16h3.6"/>',
  hill: '<path d="M2 19.5l6.5-12 6.5 12z"/><path d="M5.4 13.3l3.1 2 3-2"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21"/>',
  sparkle: '<path d="M12 3.5c.8 4.4 4.1 7.7 8.5 8.5-4.4.8-7.7 4.1-8.5 8.5-.8-4.4-4.1-7.7-8.5-8.5 4.4-.8 7.7-4.1 8.5-8.5z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  tap: '<path d="M9 12V6a2 2 0 1 1 4 0v6"/><path d="M13 11.5V9.5a2 2 0 1 1 4 0V14"/><path d="M17 13.5a2 2 0 1 1 4 0V16a5 5 0 0 1-5 5h-2.4a4 4 0 0 1-3-1.4L6 15.2a2 2 0 0 1 2.9-2.7L11 15"/>',
  bush: '<ellipse cx="12" cy="6.3" rx="5.8" ry="2.6"/><path d="M6.2 6.3v9.4c0 1.4 2.6 2.6 5.8 2.6s5.8-1.2 5.8-2.6V6.3"/><path d="M6.2 11c0 1.4 2.6 2.6 5.8 2.6s5.8-1.2 5.8-2.6"/>',
  plate: '<path d="M3.5 9.2l8.5-3.7 8.5 3.7-8.5 3.7z"/><path d="M3.5 9.2v4.1l8.5 3.7 8.5-3.7V9.2"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><path d="M12 9.6v4.8M10.4 10.8h3.2M10.4 13.2h3.2"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M10 17h4v3h-4zM8.5 20.5h7"/>',
  ruler: '<rect x="2.5" y="8.5" width="19" height="7" rx="1.2"/><path d="M6.5 8.5v3M10 8.5v4.5M13.5 8.5v3M17 8.5v4.5"/>',
  square: '<path d="M4.5 19.5V4.5l15 15z"/><path d="M8 16V12l4 4z"/>',
  brick: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 14.5h18"/><path d="M8 5v5M16 5v5M5 10v4.5M12 10v4.5M19 10v4.5M8 14.5V19M16 14.5V19"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.3"/><circle cx="12" cy="8.2" r=".8"/><circle cx="15.4" cy="10.7" r=".8"/><circle cx="14.1" cy="14.7" r=".8"/><circle cx="9.9" cy="14.7" r=".8"/><circle cx="8.6" cy="10.7" r=".8"/>',
  micro: '<path d="M9.2 3.5h4.6v5.4H9.2z"/><path d="M11.5 8.9l-2.3 5.4"/><path d="M8 14.3h6.8"/><path d="M14.8 14.3a5.6 5.6 0 0 1 5.6 5.6"/><path d="M4 20.5h16"/>',
  cut: '<circle cx="6.2" cy="6.2" r="2.6"/><circle cx="6.2" cy="17.8" r="2.6"/><path d="M8.4 7.8L20 18.2M20 5.8L8.4 16.2"/>',
  clipboard: '<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3.2" width="6" height="3.4" rx="1"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  puzzle: '<path d="M9.8 4.3a2.2 2.2 0 0 1 4.4 0v1.2h3.3a1 1 0 0 1 1 1v3.3h-1.2a2.2 2.2 0 0 0 0 4.4h1.2v3.3a1 1 0 0 1-1 1h-3.3v-1.2a2.2 2.2 0 0 0-4.4 0v1.2H6.5a1 1 0 0 1-1-1v-3.3h1.2a2.2 2.2 0 0 0 0-4.4H5.5V6.5a1 1 0 0 1 1-1h3.3z"/>',
  cycle: '<path d="M20 11a8 8 0 0 0-14.3-4.3M4 13a8 8 0 0 0 14.3 4.3M5.5 3v4h4M18.5 21v-4h-4"/>',
  thermo: '<path d="M12 3.4a2 2 0 0 0-2 2v7.3a4 4 0 1 0 4 0V5.4a2 2 0 0 0-2-2z"/><path d="M12 9v6"/><path d="M14.6 6.2h1.7M14.6 8.8h1.7M14.6 11.4h1.7"/>',
  slow: '<path d="M3.5 17a7 7 0 0 1 14 0z"/><path d="M3.5 17h14"/><circle cx="19.6" cy="14.4" r="1.7"/><path d="M7.5 17v2M13.5 17v2"/>',
  rocket: '<path d="M12 2.6c2.8 2 4.5 5 4.5 8.4 0 3-1.5 5.6-4.5 8.1-3-2.5-4.5-5.1-4.5-8.1 0-3.4 1.7-6.4 4.5-8.4z"/><circle cx="12" cy="9.2" r="1.7"/><path d="M8.2 16.4l-2.1 4 3.6-1.1M15.8 16.4l2.1 4-3.6-1.1"/>',
  wave: '<path d="M2.5 8.5c1.8-1.8 3.6-1.8 5.4 0s3.6 1.8 5.4 0 3.6-1.8 5.4 0"/><path d="M2.5 13c1.8-1.8 3.6-1.8 5.4 0s3.6 1.8 5.4 0 3.6-1.8 5.4 0"/><path d="M2.5 17.5c1.8-1.8 3.6-1.8 5.4 0s3.6 1.8 5.4 0 3.6-1.8 5.4 0"/>',
  arrowUp: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  arrowLR: '<path d="M3.5 12h17M7 8.5l-3.5 3.5 3.5 3.5M17 8.5l3.5 3.5-3.5 3.5"/>',
  flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-5.5-3.5-9-2 1.5-3 3.5-3 5.5-1-1-1.5-2-1.5-3C7.5 10.5 6 12.6 6 15a6 6 0 0 0 6 6z"/>',
  stop: '<path d="M8.6 3.5h6.8l5.1 5.1v6.8l-5.1 5.1H8.6l-5.1-5.1V8.6z"/><path d="M8.5 12h7"/>',
};
// эмодзи → значок; вариантный селектор U+FE0F (⚙️, ⛰️) отрезается регуляркой ниже
const LI_EMOJI = {
  '🛠': 'wrench', '🔧': 'wrench', '🚗': 'car', '🚙': 'car', '⚙': 'gear', '🔩': 'bolt', '🪛': 'driver', '🧲': 'magnet',
  '⛰': 'hill', '🎯': 'target', '💡': 'bulb', '🔍': 'search', '✨': 'sparkle', '👁': 'eye', '👆': 'tap', '🟫': 'bush',
  '🪙': 'coin', '🏆': 'trophy', '📏': 'ruler', '📐': 'square', '🧱': 'brick', '🛞': 'wheel', '🔬': 'micro', '🔪': 'cut',
  '📋': 'clipboard', '🧩': 'puzzle', '🔄': 'cycle', '🌡': 'thermo', '🐢': 'slow', '🚀': 'rocket', '🌊': 'wave', '⬆': 'arrowUp',
  '↔': 'arrowLR', '🔥': 'flame', '🛑': 'stop',
};
const iconSvg = (name) => `<svg class="lc-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LI[name] || LI.sparkle}</svg>`;
const LI_RE = new RegExp('(' + Object.keys(LI_EMOJI).map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'g');
function iconNode(name) { const t = document.createElement('template'); t.innerHTML = iconSvg(name); return t.content.firstElementChild; }
// Проходим по текстовым узлам внутри el и режем их: эмодзи → <svg class="lc-ico">, остальное — текст.
function iconize(el) {
  if (!el || el.nodeType !== 1) return el;
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  const nodes = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { LI_RE.lastIndex = 0; if (LI_RE.test(n.nodeValue)) nodes.push(n); }
  for (const n of nodes) {
    const txt = n.nodeValue, frag = document.createDocumentFragment();
    let last = 0, m; LI_RE.lastIndex = 0;
    while ((m = LI_RE.exec(txt))) {
      if (m.index > last) frag.append(txt.slice(last, m.index));
      frag.append(iconNode(LI_EMOJI[m[1]]));
      last = m.index + m[0].length;
    }
    if (last < txt.length) frag.append(txt.slice(last));
    n.replaceWith(frag);
  }
  return el;
}
export function start(root){
  if (!document.getElementById('lab-css')) { const s = document.createElement('style'); s.id = 'lab-css'; s.textContent = CSS + ".lab2{border:1px solid rgba(58,35,19,.24)!important;border-bottom-width:1px!important;border-radius:10px!important;background:rgba(255,250,238,.35)!important}\n.lab-modes{background:rgba(58,35,19,.08)!important}\n.lab-modes button.on{background:var(--sanguine)!important;color:var(--paper-light)!important;box-shadow:none!important}\n.lab-chaps button{border-radius:6px!important;border-width:1px!important;background:rgba(255,250,238,.55)!important}\n.lab-chaps button.on{background:var(--sanguine)!important;color:var(--paper-light)!important}\n.lab-nav button{border-radius:8px!important;border-width:1px!important;box-shadow:none!important}\n.lab-cap,.lab-hint{border-radius:6px!important}\n.lab-prog{border-radius:6px!important;border-width:1px!important}"; document.head.append(s); }
  root.innerHTML = `<div class="lab2" tabindex="-1">
<div class="lab-top"><div class="lab-modes" role="tablist"></div></div>
  <div class="lab-chaps" id="labChaps" role="tablist"></div>
  <div class="lab-stage" id="labView"><canvas id="labCanvas"></canvas><div class="lab-labels" id="labLabels"><svg class="lab-leads" id="labLeads"><path d=""/></svg></div><div class="lab-spots" id="labSpots"></div>
    <div class="lab-cap" id="labCap" hidden></div><div class="lab-prog" id="labProg" hidden></div><div class="lab-info" id="labInfo" hidden></div>
    <div class="lab-nav" role="group" aria-label="Управление видом"><button type="button" data-v="l" aria-label="Повернуть влево" title="Повернуть влево">⟲</button><button type="button" data-v="r" aria-label="Повернуть вправо" title="Повернуть вправо">⟳</button><button type="button" data-v="+" aria-label="Ближе" title="Ближе">+</button><button type="button" data-v="-" aria-label="Дальше" title="Дальше">−</button><button type="button" data-v="t" aria-label="Подписи деталей" title="Подписи деталей" style="font-size:14px">Aa</button><button type="button" data-v="h" aria-label="Весь вид" title="Весь вид">⌂</button></div>
    <div class="lab-hint" id="labHint"><span class="lh-hand" aria-hidden="true">👆</span><span class="lh-m">Тяни — повернуть · колёсико — ближе · <b>нажми на точку</b></span><span class="lh-t">Палец — повернуть · два пальца — ближе · <b>нажми на точку</b></span></div></div>
  <div class="lab-deck" id="labCtl" hidden></div>
  <div class="lab-bar"><button type="button" class="lb-btn" id="labPrev" aria-label="Предыдущая глава">‹</button><button type="button" class="lb-btn lb-play" id="labPlay" aria-label="Пауза">❚❚</button><button type="button" class="lb-btn" id="labNext" aria-label="Следующая глава">›</button>
    <input type="range" class="lab-seek" id="labSeek" min="0" max="1000" value="0" aria-label="Перемотка"><span class="lb-num" id="labNum"></span></div>
  <article class="lab-text" id="labText" aria-live="polite"></article></div>`;
  iconize(root);   // эмодзи во вкладках и подсказке — значками
﻿function responseView(panel){
 const strip=document.createElement('section')
 strip.className='air-result'
 strip.innerHTML=`<style>
 .air-result{background:#fff5df;padding:10px 14px;border-top:1px solid #d6bd96;color:#55331b}
 .air-impact strong{color:#95391d;margin-right:12px}
 .air-impact .change{color:#17625b;font-size:14px}
 .air-impact p{font-size:14px;line-height:1.35;margin:4px 0}
 .air-impact button{background:none;color:#973919;border:0;border-bottom:1px dotted;cursor:pointer;padding:2px 0;font:inherit}
 </style><div class="air-impact"><strong></strong><span class="change"></span><p></p><button type="button">↻ Повторить изменение</button></div>`
 panel.after(strip)
 const title=strip.querySelector('strong'),text=strip.querySelector('p'),again=strip.querySelector('button'),change=strip.querySelector('.change')
 let previous,initial,until,startPose,age=0,lastPaint=-1,vertical=0,bank=0,nose=0,turn=0,snap=false
 const clamp=(n,a=-1,b=1)=>Math.max(a,Math.min(b,n))
 function load(kind){strip.hidden=kind===3}
 function clearance(){
  if(mode===3)return 0
  if(mode===2)return [.68,.21,1.35,.04,0,0,.54,1,.65,0][index]
  return mode===1&&index===5?1.12:Math.min(.62,chapter.dist*.072)
 }
 function reset(){
  previous={...setting};initial=null;again.hidden=true
  snap=true;age=vertical=bank=nose=turn=0
  startPose=null;until=null
  change.textContent=''

  built.g.position.set(0,0,0)
  built.g.rotation.set(0,0,0)
  lastPaint=-1
 }
 function compare(s){
  const signed=n=>Math.round(n)>0?'+'+Math.round(n):String(Math.round(n))
  if(mode===0){
   if(index===2||index===3)return Math.round(index===2?30+80*s.heat:105-70*s.valve)+' °C'
   if(index===5)return Math.round((s.mass-100)*9.81/4)+' Н'
   return signed(2205*(1-288.15/(273.15+s.temp))-s.mass)+' кг'
  }
  if(mode===1){
   if(activeKey==='throttle')return Math.round(s.throttle)+' %'
   if(index===5)return signed(s[activeKey])+'°'
   if(index===2)return Math.round(1100*(1-s.gas/100))+' м³'
   return signed(11.616*s.gas-s.mass)+' кг'
  }
  if(index<=1)return Math.round(.5*1.225*s.speed*s.speed*16*.08*s.alpha)+' Н'
  if(index===9)return (s.speed*s.speed/(s.brake?4:8)).toFixed(1)+' м'
  if(index===8)return (s.load<1?3.8*(1-s.load):-13.2*(s.load-1)).toFixed(1)+' см'
  if(activeKey==='rpm')return Math.round(s.rpm)+' об/мин'
  return signed(index===3?s.flap*15:s[activeKey])+'°'
 }
 function seek(){snap=true;age=time;startPose=null;lastPaint=-1}
 again.onclick=()=>{
  if(!initial)return
  auto=false;updateDemo()
  Object.assign(built.s,initial)
  if(startPose)[vertical,bank,nose,turn]=startPose
  snap=false;age=0;play(true)
  if(mode===2&&index===9)time=0
 }
 function update(dt,now){
  const s=built.s
  const changed=Object.keys(setting).find(k=>setting[k]!==previous[k])
  if(changed){
   if(!auto&&!['cut','cover'].includes(changed)){
    if(until!==changed||age>.45||!initial){
     initial={...previous};startPose=[vertical,bank,nose,turn]
    }
    until=changed;age=0
    again.hidden=initial[changed]===setting[changed]
    if(!again.hidden){
     const label=mode===0?(index===5?'На узел':index===2||index===3?'Пример':'Баланс'):
      mode===1?(index===2?'Воздух':index===5?'Руль':activeKey==='throttle'?'Мощность':'Баланс'):
      index<=1?'Подъём':index===8?'Центр масс':index===9?'Путь':activeKey==='rpm'?'Вал':'Отклонение'
     change.textContent=label+' · '+compare(initial)+' → '+compare(setting)
    }
   }else{again.hidden=true;until=null}
   if(again.hidden)change.textContent=''
   previous={...setting}
  }
  age+=dt
  let height=0,angle=0,roll=0,yaw=0,headline="",explanation=""
  
  const load=(margin,scale)=>{
   height=Math.tanh(margin/scale)
   headline=Math.abs(margin)<.5?'В равновесии':margin>0?'Поднимается':'Снижается'
   explanation=margin>=0?'Запас подъёма около '+Math.round(margin)+' кг.':'Для равновесия не хватает подъёма на '+Math.round(-margin)+' кг.'
  }
  if(mode===0){
   const demo=index===2||index===3
   const temp=demo?(index===2?30+80*s.heat:105-70*s.valve):s.temp
   const mass=demo?420:s.mass
   load(2205*(1-288.15/(273.15+temp))-mass,112)
   if(index===2)explanation=setting.heat?'Воздух нагревается и становится легче.':'Без нагрева воздух остывает. Остывание показано ускоренно.'
   if(index===3)explanation=setting.valve?'Тёплый воздух выходит. Подъёмная сила падает.':'Заслонка закрыта. В примере горелка снова нагревает воздух.'
   if(index===5)explanation='Чем больше груз, тем сильнее натянуты четыре подвеса.'
  }else if(mode===1){
   
   load(1100*1.056*s.gas/100-s.mass,172)
   if(index===4||index===0&&activeKey==='throttle'){
    headline=s.throttle<1?'Двигатели остановлены':'Тяга вперёд'
    explanation=s.throttle<1?'Винты стоят. Гелий по-прежнему даёт подъёмную силу.':'Винты ускоряют воздух назад. Их тяга не меняет массу гелия.'
   }
   if(index===5){
    height=0;angle=s.pitch*.65;yaw=-s.yaw

    headline=activeKey==='yaw'?(s.yaw>1?'Нос вправо':s.yaw< -1?'Нос влево':'Прямо по курсу'):(s.pitch>1?'Нос вверх':s.pitch< -1?'Нос вниз':'Без наклона')
    explanation='При обдуве рули отклоняют хвост, и нос поворачивается в другую сторону.'
   }
  }else{
   const ratio=.5*1.225*s.speed*s.speed*16*.08*s.alpha/5886
   
   if(index<=1){
    angle=s.alpha;height=clamp((ratio-1)*1.6)
    headline=Math.abs(ratio-1)<.01?'Силы уравновешены':ratio>1?'Начнёт набирать высоту':'Начнёт снижаться'
    explanation=(activeKey==='alpha'?'Угол меняет подъёмную силу. ':'Скорость вдвое больше — подъём вчетверо больше. ')+'Сейчас '+Math.round(100*ratio)+' % веса.'
    if(s.speed<1){headline='Без обдува';explanation='На неподвижном крыле в спокойном воздухе аэродинамического подъёма нет.'}
    else if(ratio<0)explanation='При отрицательном угле этого профиля сила направлена вниз.'
   }else if(index===2||index===6&&activeKey==='roll'){
    roll=-s.roll*1.5
    headline=Math.abs(s.roll)<1?'Крылья ровно':s.roll>0?'Правое крыло вверх':'Левое крыло вверх'
    explanation='На стороне опущенного элерона подъёмная сила больше.'
   }else if(index===3){
    height=s.flap*.36;
    headline=s.flap<.05?'Закрылки убраны':'Подъём возрастает'
    explanation='При той же скорости оба закрылка вниз увеличивают подъём и сопротивление.'
   }else if(index===4||index===5){
    
    headline=s.rpm<1?'Винт остановился':Math.round(s.rpm/60)+' оборотов в секунду'
    explanation='Поршень вращает вал, вал — винт. Вращение показано в 60 раз медленнее.'
   }else if(index===6||index===7){
    const steer=activeKey==='yaw'

    angle=s.pitch*.65;yaw=-s.yaw*.82;
    headline=steer?(Math.abs(s.yaw)<1?'Руль прямо':s.yaw>0?'Нос вправо':'Нос влево'):(Math.abs(s.pitch)<1?'Без наклона':s.pitch>0?'Нос вверх':'Нос вниз')
    explanation=steer?'Руль отклоняет хвост поперёк потока.':'Когда задняя кромка руля поднимается, хвост опускается, нос идёт вверх.'
   }else if(index===8){
    angle=s.load<=1?-10*(1-s.load):18*(s.load-1);
    headline=['Нос тянет вниз','Момент уравновешен','Нос тянет вверх'][setting.load]
    explanation='При прежних настройках груз меняет баланс. Вес всего самолёта тот же.'
   }else{
    const speed=s.speed*(1-time/12)
    height=-1;
    headline='Осталось '+Math.round(speed*speed/(s.brake?4:8))+' м'
    explanation=(s.brake?'Мокрая полоса. ':'Сухая полоса. ')+'Скорость '+Math.round(speed*3.6)+' км/ч. На шкале один цикл торможения.'
   }
  }
  if(mode===2&&index===6){
   roll=-s.roll*.85
   angle=s.pitch*.45
   yaw=-s.yaw*.45
  }
  const ease=snap?1:1-Math.exp(-dt*3.2);snap=false
  vertical+=(height-vertical)*ease;bank+=(roll-bank)*ease
  nose+=(angle-nose)*ease;turn+=(yaw-turn)*ease

  // Поворачиваем вокруг выбранного узла, сохраняя его в поле зрения камеры.
  const g=built.g,focus=V(...chapter.focus),base=clearance()
  const profile=mode===2&&index===1
  const pitch=profile?0:nose
  g.rotation.set(bank*rad,turn*rad,pitch*rad,'YZX')
  g.position.copy(focus).sub(focus.clone().applyQuaternion(g.quaternion))
  const span=mode===2?(index===3?.38:index<=1?base*.75:0):base
  g.position.y+=base+vertical*span
  if(mode===1&&(index===0||index===4))g.position.x+=(s.throttle/100-.5)*(index?.33:.94)
  if(mode===2&&index===9)g.position.x+=.34*(1-(1-time/12)**2)*s.speed**2/(45**2)*(s.brake?1:.5)-.12
  if(lastPaint>=0&&now-lastPaint<42)return
  lastPaint=now
  if(title.textContent!==headline)title.textContent=headline
  if(text.textContent!==explanation)text.textContent=explanation
 }
 return {load,reset,update,seek,clearance}
}

const $=q=>root.querySelector(q), id=n=>$('#lab'+n)
const holder=$('.lab2'),view=id('View'),canvas=id('Canvas'),nav=id('Chaps'),panel=id('Ctl')
const reaction=responseView(panel)
let setting={},activeKey='',rotor=0,windTime=0
const style=document.createElement('style')
style.textContent=`
.lab2.air{background:linear-gradient(112deg,#f8eedb,#f2e3c9 80%,#fbf2df)}
.lab2.air .lab-modes{max-width:100%;overflow:auto}
.air .lab-modes button.on{background:var(--sanguine,#9a3a1b);color:#fff7e6}
.air .lab-cap{max-width:64%;pointer-events:none}
.air .lab-info{left:10px;bottom:12px;top:auto;width:min(350px,83%);transform:none;z-index:5}
.air .lab-info button{cursor:pointer}
.air .lab-spot.named b{opacity:1;transform:none;position:static;font-size:12px}
.air .lab-spot.named{width:auto;height:auto;margin:0}
.air .lab-spot.named:before,.air .lab-spot.named:after{display:none}
.air #labLeads{pointer-events:none}
.air #labLeads circle{fill:#df671c;stroke:#fff4db;stroke-width:1.6}
.air .lab-spot.named:focus-visible{outline:2px solid #d39245}
.air .lab-spot.named b{display:block;white-space:nowrap;max-width:none}
@media(max-width:500px){.air .lab-modes button{min-width:0}.air .lab-modes button .long{display:none}.air .lab-spot.named b{font-size:11px}}
.air .lab-spot b{pointer-events:none}
.air .lab-deck{background:#fff4dc99;align-items:flex-end}
.air .dk-g input{width:min(190px,52vw);accent-color:#993b1c}
.air .dk-l output{font-weight:bold;color:#993b1c}
.air .lab-hint{pointer-events:none}
@media(min-width:560px){
.air .lab-nav{top:50%;bottom:auto;transform:translateY(-50%);grid-template-columns:1fr}
.air .lab-prog{top:12px;bottom:auto;left:auto;right:62px}
.air .lab-hint:not([hidden]){display:flex}}
.air .lab-stage [hidden]{display:none!important}
.air .dk-b.on{color:white;background:#993b1c}
.air .lab-next{gap:7px}.air .lab-next button{border-radius:7px}
@media(max-width:550px){.air .lab-modes button{font-size:13px;padding:8px}.air .lab-cap{font-size:12px;max-width:59%}.air .lab-prog{font-size:11px;padding:5px}.air .lab-top{padding:9px 5px 0}.air .lab-stage{height:min(53vh,430px)}}
`
holder.classList.add('air');holder.append(style)
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),pi=Math.PI,tau=2*pi,rad=pi/180
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.025,100)
const orbit=new OrbitControls(camera,canvas)
orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=.36;orbit.maxDistance=23;orbit.maxPolarAngle=pi*.62
const sun=new T.DirectionalLight(0xffefd8,1.9)
sun.position.set(4,8,4);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536)
Object.assign(sun.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.1,far:24})
sun.shadow.normalBias=.006;sun.shadow.bias=-.00015
const rim=new T.DirectionalLight(0xfff4e3,1.05);rim.position.set(-4,3,-4)
scene.add(sun,rim,new T.HemisphereLight(0xfff7eb,0xe5b680,1.56))
const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.19}))
floor.rotation.x=-pi/2;floor.receiveShadow=true
const grid=new T.GridHelper(40,64,0xb79564,0xc0a172);grid.material.opacity=.29;grid.material.transparent=true
scene.add(floor,grid)
const storage='airlab.2'
let memory={}
try{memory=JSON.parse(localStorage.getItem(storage))||{}}catch{}
function save(){try{localStorage.setItem(storage,JSON.stringify(memory))}catch{}}
let mode=0,index=0,built,chapter,playing=true,time=0,labels=false,spin=false,explode=false,parts=[],flight,highlight,seen,spots=[],opened,auto=false,hover=false
const models=['Воздушный шар','Дирижабль','Самолёт','Опыты']
const icons=['<circle cx="12" cy="8" r="6"/><path d="M7 12l3 6h4l3-6M10 21h4"/>','<ellipse cx="12" cy="10" rx="10" ry="5"/><path d="M8 15v3h6v-3M4 7L2 3v7"/>','<path d="M12 2l2 7 8 5-1 2-7-2v5l2 2H8l2-2v-5l-7 2-1-2 8-5z"/>']
icons.push('<path d="M8 3h8m-6 0v7L4 20h16l-6-10V3M7 15h10"/>')
$('.lab-modes').innerHTML=models.map((m,i)=>'<button role="tab"><svg class="lc-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">'+icons[i]+'</svg> '+m+'</button>').join('')
const firstMode=$('.lab-modes button')
firstMode.innerHTML=firstMode.innerHTML.replace('Воздушный шар','<span class="long">Воздушный шар</span><span class="air-short">Шар</span>')
style.textContent+='@media(min-width:501px){.air .air-short{display:none}}'
style.textContent+='@media(max-width:550px){.air .lab-modes button{flex:1 0 auto;padding:9px 7px}.air .lab-modes button .lc-ico{display:none}}.air .lab-modes{width:100%}.air .lab-modes button{flex:auto}.air .lab-seek[hidden]{display:none}'
;[...$('.lab-modes').children].forEach((b,i)=>b.onclick=()=>load(i))
function release(g){
 const geo=new Set(),mats=new Set()
 g.traverse(o=>{if(o.geometry)geo.add(o.geometry);if(o.material)[o.material].flat().forEach(m=>mats.add(m));if(o.isInstancedMesh)o.dispose()})
 geo.forEach(o=>o.dispose());mats.forEach(m=>{m.map?.dispose();m.bumpMap?.dispose();m.dispose()});g.removeFromParent()
}
function load(i,chapterIndex){
 if(!Number.isInteger(i)||i<0||i>3)i=0
 if(built)release(built.g)
 mode=i;memory.mode=i;seen=new Set(memory['seen'+i]||[])
 built=[balloon,zeppelin,airplane,experiments][i]();scene.add(built.g)
 setting={...built.s}
 reaction.load(i)
 id('Seek').hidden=i===3
 $('[data-v=t]').hidden=i===3
 ;[...$('.lab-modes').children].forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-selected',i===j)})
 nav.replaceChildren();id('Spots').replaceChildren()
 parts=built.chapters.map((c,j)=>{
  const b=document.createElement('button');b.type='button';b.setAttribute('role','tab')
  b.innerHTML='<i>'+iconSvg(c.icon)+'</i>'+c.name;b.onclick=()=>go(j);nav.append(b)
  return {c,b}
 })
 go(Math.max(0,Math.min(parts.length-1,chapterIndex??(memory['chapter'+i]|0))),true)
}
function redrawSpots(){
 const box=id('Spots')
 box.replaceChildren();id('Leads').replaceChildren();hover=false
 const list=mode===3?[]:index?chapter.details:built.chapters.slice(1)
 spots=list.map((c,i)=>{
  const dot=document.createElement('button')
  dot.type='button';dot.className='lab-spot';dot.innerHTML='<b>'+c.name+'</b>';dot.setAttribute('aria-label',c.name)
  dot.onclick=()=>{
   if(!index){go(i+1);info(c);return}
   seen.add(c.name);memory['seen'+mode]=[...seen];save()
   opened=c;info(c);progress()
  }
  dot.onpointerenter=e=>{if(e.pointerType==='mouse'&&index)hover=true}
  dot.onpointerleave=dot.onpointercancel=()=>hover=false
  dot.onpointerdown=()=>{hover=true}
  dot.onpointerup=()=>hover=false
  const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag)
  const line=svg('path'),pin=svg('circle');pin.setAttribute('r',5)
  id('Leads').append(line,pin)
  box.append(dot);return {c,dot,line,pin}
 })
 progress()
}
function progress(){
 let count=0
 spots.forEach(({c,dot},i)=>{
  const done=seen.has(index?c.name:i+1)
  if(done)count++
  dot.classList.toggle('seen',done);dot.classList.toggle('on',opened===c)
 })
 id('Prog').hidden=!spots.length
 id('Prog').textContent=count===spots.length?'Все детали изучены':'Изучено '+count+' из '+spots.length
 id('Prog').classList.toggle('done',count===spots.length)
}
function info(c){
 const el=id('Info');el.hidden=false;id('Hint').hidden=true
 el.innerHTML='<button class="li-x" aria-label="Закрыть">×</button><b>'+c.name+'</b><p>'+c.lead+'</p>'
 el.querySelector('button').onclick=()=>{el.hidden=true;opened=null;progress()}
}
function home(immediate=false){
 const target=V(...chapter.focus),distance=chapter.dist*(mode<2&&index===0?1.16:1)*Math.max(1,1.09/camera.aspect)*(explode?1.27:1)
 target.y+=reaction.clearance()
 const end=target.clone().addScaledVector(V(...chapter.dir).normalize(),distance)
 flight={a:camera.position.clone(),b:orbit.target.clone(),end,target,t:immediate?1:0}
}
orbit.addEventListener('start',()=>{
 flight=null;spin=false;id('Hint').hidden=true
 const btn=$('[data-spin]');if(btn)btn.textContent='Вращать'
})
function play(on){
 playing=on;id('Play').textContent=on?'❚❚':'▶';id('Play').setAttribute('aria-label',on?'Пауза':'Смотреть')
}
function go(j,first=false){
 index=(j+parts.length)%parts.length;chapter=parts[index].c
 time=0;play(true);spin=false;explode=false;highlight=null;opened=null;auto=false
 if(index||mode===3)seen.add(index)
 memory['chapter'+mode]=index;memory['seen'+mode]=[...seen];save()
 parts.forEach(({b},i)=>{
  b.classList.toggle('on',i===index);b.classList.toggle('seen',seen.has(i));b.setAttribute('aria-selected',i===index)
 })
 const chip=parts[index].b
 nav.scrollLeft+=chip.getBoundingClientRect().left-nav.getBoundingClientRect().left-nav.clientWidth/2+chip.offsetWidth/2
 id('Info').hidden=true;id('Hint').hidden=!!index||mode===3
 redrawSpots()
 id('Num').textContent=(index+1)+' / '+parts.length
 if(mode===3){built.select(index);home(first);return}
 activeKey=chapter.controls[0][0]
 Object.assign(built.s,setting)
 rotor=windTime=0
 reaction.reset()
 id('Text').innerHTML='<h3>'+chapter.title+'</h3><p class="lab-lead">'+chapter.lead+'</p><details class="lab-acc"><summary>Проверь сам</summary><div>'+chapter.task+'</div></details><details class="lab-acc"><summary>Как это работает</summary><div>'+chapter.explain+'</div></details><div class="lab-next"><button data-next>Дальше · '+(parts[index+1]?.c.name||models[(mode+1)%3])+' →</button><button data-spin>Вращать</button><button data-reset>Сбросить опыт</button></div>'
 $('[data-next]').onclick=()=>index===parts.length-1?load((mode+1)%3):go(index+1)
 $('[data-spin]').onclick=e=>{spin=!spin;e.target.textContent=spin?'Остановить вращение':'Вращать'}
 $('[data-reset]').onclick=()=>{Object.assign(setting,built.init);go(index)}
 const related=[[0,0,0,0,0,4],[0,0,0,3,5,7],[1,2,1,1,5,5,3,7,3,4]][mode][index]
 const test=document.createElement('button');test.textContent='Опыт · '+trialNames[related]
 test.onclick=()=>load(3,related);$('.lab-next').append(test)
 drawControls();home(first)
}
function change(key,value){
 if(setting[key]===value)return
 activeKey=key
 setting[key]=value
 if(!playing)play(true)
 if(mode===2&&index===9)time=0
}
function formatControl(key,value,unit){
 if(mode===1&&key==='mass')return ((value-700)/50)+' из 10 · '+(value-700)+' кг'
 return value+unit
}
function drawControls(){
 panel.hidden=false;panel.replaceChildren()
 for(const [key,name,range,unit=''] of chapter.controls){
  const box=document.createElement('div');box.className='dk-g'
  box.innerHTML='<div class="dk-l">'+name+' <output></output></div><div class="dk-o"></div>'
  const line=box.lastChild
  if(typeof range[0]==='string'){
   range.forEach((v,i)=>{
    const b=document.createElement('button');b.className='dk-b';b.textContent=v;b.classList.toggle('on',setting[key]===i)
    b.setAttribute('aria-pressed',setting[key]===i)
    b.onclick=()=>{auto=false;change(key,i);drawControls()};line.append(b)
   })
  }else{
   const input=document.createElement('input')
   input.type='range';[input.min,input.max,input.step]=range;input.value=setting[key];input.setAttribute('aria-label',name)
   const paint=()=>{
    const label=formatControl(key,input.value,unit)
    box.querySelector('output').textContent=label
    input.setAttribute('aria-valuetext',label)
   }
   if(mode===1&&key==='mass'){
    const seats=document.createElement('div')
    seats.style.cssText='display:grid;grid-template-columns:repeat(5,14px);gap:3px;margin:6px 0'
    seats.setAttribute('aria-hidden','true')
    for(let n=0;n<10;n++){
     const cell=document.createElement('span')
     cell.style.cssText='height:9px;border-radius:3px;border:1px solid #987552'
     cell.dataset.seat=(4-n%5)*2+Math.floor(n/5)
     seats.append(cell)
    }
    box.append(seats)
   }
   input.oninput=()=>{auto=false;change(key,+input.value);paint();updateDemo()}
   setting[key]=+input.value;paint();line.append(input)
  }
  panel.append(box)
 }
 if(!index){
  const x=document.createElement('button');x.className='dk-b';x.textContent=explode?'Собрать':'Разобрать'
  x.onclick=()=>{explode=!explode;home();drawControls()};panel.append(x)
 }
 if(chapter.controls.length){
  const demo=document.createElement('button');demo.className='dk-b';demo.dataset.demo=''
  demo.onclick=()=>{auto=!auto;if(auto){time=0;play(true)}updateDemo()}
  panel.append(demo);updateDemo()
 }
 const out=document.createElement('p');out.className='dk-out';panel.append(out);highlight=out
}
function updateDemo(){
 const b=panel.querySelector('[data-demo]')
 b.textContent=auto?'Ручное управление':'Показать опыт'
 b.classList.toggle('on',auto)
}
function demonstrate(){
 const [key,,r]=chapter.controls[0],u=(1-Math.cos(time*pi/6))/2
 const v=typeof r[0]==='string'?Math.round(u*(r.length-1)):r[0]+r[2]*Math.round(u*(r[1]-r[0])/r[2])
 if(setting[key]!==v){
  activeKey=key;setting[key]=v
  const field=panel.firstElementChild
  const input=field.querySelector('input')
  if(input){input.value=v;field.querySelector('output').textContent=formatControl(key,v,chapter.controls[0][3]||'');input.setAttribute('aria-valuetext',field.querySelector('output').textContent)}
  else field.querySelectorAll('button').forEach((b,j)=>{b.classList.toggle('on',j===v);b.setAttribute('aria-pressed',j===v)})
 }
}
function resize(){
 const w=view.clientWidth,h=view.clientHeight;if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(chapter)home(true)
}
const ro=new ResizeObserver(resize);ro.observe(view)
id('Prev').onclick=()=>go(index-1);id('Next').onclick=()=>go(index+1);id('Play').onclick=()=>play(!playing)
id('Seek').oninput=e=>{
 time=+e.target.value/1000*12;play(false)
 if(auto)demonstrate()
 Object.assign(built.s,setting)
 rotor=time*(mode===2?setting.rpm/3600:mode===1?setting.throttle/60:0)
 windTime=time*(setting.speed||0)/72
 reaction.seek()
}
$('.lab-nav').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 const k=b.dataset.v;flight=null
 if(k==='h')return home()
 if(k==='t'){labels=!labels;b.classList.toggle('on',labels);return}
 const v=camera.position.clone().sub(orbit.target)
 if(k==='l'||k==='r')v.applyAxisAngle(V(0,1,0),k==='l'?-.32:.32)
 else v.multiplyScalar(k==='+'?.8:1.25)
 camera.position.copy(orbit.target).add(v)
}
function points(){
 const used=[],w=view.clientWidth,h=view.clientHeight,tagged=[]
 id('Leads').style.display=labels?'block':'none'
 for(const {c,dot,line,pin} of spots){
  let visible=true
  for(let o=c.anchor;o;o=o.parent)if(!o.visible)visible=false
  const v=c.anchor.getWorldPosition(V()).project(camera),x=(v.x+1)*w/2,y=(1-v.y)*h/2
  const ok=visible&&Math.abs(v.z)<1&&x>8&&x<w-(labels?8:46)&&y>16&&y<h-12&&(labels||!used.some(([a,b])=>Math.abs(a-x)<30&&Math.abs(b-y)<30))
  dot.hidden=!ok
  if(labels){
   line.style.display=pin.style.display=ok?'':'none'
   if(ok){tagged.push({dot,line,pin,x,y});dot.classList.add('named')}
   continue
  }
  if(ok){used.push([x,y]);dot.style.transform='translate('+x+'px,'+y+'px)';dot.classList.toggle('named',labels)}
 }
 if(labels){
  tagged.sort((a,b)=>a.x-b.x)
  const split=Math.ceil(tagged.length/2)
  for(const [side,arr] of [tagged.slice(0,split),tagged.slice(split)].entries()){
   arr.sort((a,b)=>a.y-b.y)
   arr.forEach(({dot,line,pin,x,y},i)=>{
    const right=w<560?9:60,top=58,bottom=w<560&&side?144:68
    const cy=top+(h-top-bottom)*(i+.5)/arr.length
    const cx=side?w-right-dot.offsetWidth:9
    dot.style.transform='translate('+cx+'px,'+(cy-dot.offsetHeight/2)+'px)'
    pin.setAttribute('cx',x);pin.setAttribute('cy',y)
    line.setAttribute('d','M'+x+' '+y+' L'+(side?cx:cx+dot.offsetWidth)+' '+cy)
   })
  }
 }
}
let last=0
function frame(now){
 if(!holder.isConnected){ro.disconnect();orbit.dispose();release(scene);renderer.dispose();return}
 const dt=Math.min(.05,(now-last)/1000);last=now
 if(document.hidden){requestAnimationFrame(frame);return}
 if(playing&&!hover){time=(time+dt)%12;id('Seek').value=time/12*1000}
 if(flight){
  const f=flight;f.t=Math.min(1,f.t+dt*1.65);const u=f.t*f.t*(3-2*f.t)
  camera.position.lerpVectors(f.a,f.end,u);orbit.target.lerpVectors(f.b,f.target,u)
  if(f.t===1)flight=null
 }
 orbit.autoRotate=spin&&!hover;orbit.update()
 if(auto)demonstrate()
 const elapsed=playing&&!hover?dt:0
 if(mode!==3){
  const s=built.s
  for(const key of Object.keys(setting)){
   const d=setting[key]-s[key]
   if(['cut','cover','brake'].includes(key)||Math.abs(d)<.002)s[key]=setting[key]
   else s[key]+=d*(1-Math.exp(-elapsed*(key==='temp'?3.4:6)))
  }
  rotor+=elapsed*(mode===2?s.rpm/3600:mode===1?s.throttle/60:0)
  windTime+=elapsed*(s.speed||0)/72
 }
 if(mode===1&&chapter.controls.some(c=>c[0]==='mass')){
  const count=Math.round((built.s.mass-700)/50)
  if(panel.dataset.count!==String(count)||!panel.querySelector('[data-seat][style*="background"]')){
   panel.dataset.count=count
   panel.querySelectorAll('[data-seat]').forEach(el=>el.style.background=+el.dataset.seat<count?'#19636a':'#fff6df')
  }
 }
 const [cap,readout]=built.tick(time,index,elapsed)
 built.separate(explode,dt)
 id('Cap').hidden=false
 const clean=text=>mode===3?text:String(text).replace(/-?\d+\.\d{2,}/g,n=>String(Math.round(Number(n)*10)/10))
 if(id('Cap').textContent!==clean(cap))id('Cap').textContent=clean(cap)
 if(highlight.textContent!==clean(readout))highlight.textContent=clean(readout)
 if(mode!==3)reaction.update(elapsed,now)
 renderer.render(scene,camera);points()
 requestAnimationFrame(frame)
}


// Геометрия и условные масштабы учебного стенда.
const cream=0xffefc6,red=0xb8321d,blue=0x155267,gold=0xd98b30,black=0x28252a,steel=0x909a9d,wood=0x995128
const sides=[-1,1],circle=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*tau/n,i))
const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.48,metalness:color===steel?.62:.08,...options})
function group(p,x=0,y=0,z=0){const g=new T.Group();p?.add(g);g.position.set(x,y,z);return g}
function mesh(p,geo,color,x=0,y=0,z=0){
 const o=new T.Mesh(geo,color.isMaterial?color:mat(color))
 o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o
}
const box=(p,c,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),c,x,y,z)
function oval(p,c,x,y,z,w,h,d){
 const o=mesh(p,new T.SphereGeometry(1,36,22),c,x,y,z);o.scale.set(w,h,d);return o
}
const cyl=(p,c,x,y,z,r,h,r2=r)=>mesh(p,new T.CylinderGeometry(r,r2,h,32),c,x,y,z)
const ring=(p,c,x,y,z,r,a)=>mesh(p,new T.TorusGeometry(r,a,10,52),c,x,y,z)
function link(p,c,a,b,r=.012){
 const v=V(...b).sub(V(...a)),o=cyl(p,c,0,0,0,r,v.length())
 o.position.copy(V(...a)).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o
}
function pipe(p,c,points,r=.012){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>V(...a))),Math.max(28,points.length*2),r,7),c)
}
function model(s){
 const g=group(),chapters=[],offsets=[],markers=[]
 function unit(...d){const o=group(g);offsets.push([o,V(...d)]);return o}
 function ch(name,icon,obj,pos,focus,dir,dist,controls,title,lead,task,explain){
  const details=markers[chapters.length]??=[]
  chapters.push({name,icon,anchor:group(obj,...pos),focus,dir,dist,controls,title,lead,task,explain,details})
 }
 let f=0
 function separate(open,dt){
  f+=(+open-f)*Math.min(1,dt*6)
  for(const [o,d] of offsets)o.position.copy(d).multiplyScalar(f)
 }
 function details(i,...list){
  ;(markers[i]??=[]).push(...list.map(([obj,pos,name,lead])=>({anchor:group(obj,...pos),name,lead})))
 }
 return {s,g,init:{...s},ch,chapters,unit,separate,details}
}
function stream(g,n,c,r){
 const geo=new T.SphereGeometry(r,9,7),m=new T.MeshBasicMaterial({color:c})
 const o=new T.InstancedMesh(geo,m,n);o.frustumCulled=false;g.add(o)
 const matrix=new T.Matrix4()
 return (visible,fn)=>{
  o.visible=!!visible
  if(visible){for(let i=0;i<n;i++)o.setMatrixAt(i,matrix.makeTranslation(...fn(i)));o.instanceMatrix.needsUpdate=true}
 }
}
function arrow(p,c,x,y,z,dir){
 const o=new T.ArrowHelper(V(...dir),V(x,y,z),1,c);p.add(o)
 return l=>{o.visible=Math.abs(l)>.01;o.setDirection(V(...dir).multiplyScalar(Math.sign(l)).applyAxisAngle(V(0,0,1),mode===2&&!index&&dir[1]?-built.s.alpha*rad:0));o.setLength(Math.abs(l),Math.min(.13,Math.abs(l)*.4),.09)}
}
// Повторяющийся крепёж рисуется одним вызовом на узел.
function studs(parent,points,r=.007,color=steel){
 const bolts=new T.InstancedMesh(new T.IcosahedronGeometry(r,1),mat(color),points.length)
 points.forEach((v,j)=>bolts.setMatrixAt(j,new T.Matrix4().makeTranslation(...v)))
 parent.add(bolts)
}
function helix(parent,x,y,z,r,h,n){
 const path=Array.from({length:12*n+1},(_,j)=>V(x+r*Math.cos(j*pi/6),y+h*j/(12*n),z+r*Math.sin(j*pi/6)))
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(path),n*18,r*.16,6),steel)
}
function propeller(p,x,y,z,r){
 const hub=group(p,x,y,z)
 for(const a of [0,pi]){
  const blade=group(hub);blade.rotation.x=a
  oval(blade,black,0,r*.5,0,.047*r,r*.5,.11*r).rotation.y=.38
  oval(blade,gold,0,r*.918,0,.032*r,r*.082,.071*r).rotation.y=.38
 }
 oval(hub,red,.045,0,0,r*.24,r*.155,r*.155)
 ring(hub,steel,0,0,0,r*.15,.012).rotation.y=pi/2
 cyl(hub,steel,-.026,0,0,r*.18,.035).rotation.z=pi/2
 studs(hub,circle(8,a=>[-.006,r*.159*Math.cos(a),r*.159*Math.sin(a)]),r*.018,gold)
 for(const side of sides)for(const u of [.22,.26])ring(hub,steel,0,side*r*u,0,r*.079,r*.009).rotation.x=pi/2
 return hub
}
// Сшитые секции с выпуклой поверхностью, непрерывным швом и отдельными поясами.
function skin(p,point,gores,colours){
 const pieces=[]
 for(let k=0;k<gores;k++){
  const vertices=[],faces=[],seam=[]
  for(let i=0;i<=44;i++){
   for(let j=0;j<=8;j++){
    const v=point(i/44,(k+j/8)*tau/gores,1+.024*Math.sin(j*pi/8))
    vertices.push(...v);if(!j)seam.push(v)
    const a=9*i+j
    if(i&&j)faces.push(a-10,a-9,a,a-10,a,a-1)
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(faces);geo.computeVertexNormals()
  const patch=mesh(p,geo,mat(colours[k%colours.length],{side:T.DoubleSide,roughness:.82}))
  const stitches=[]
  for(let j=1;j<44;j++){
   const a=(k+.055)*tau/gores
   stitches.push(point(j/44,a,1.005))
  }
  studs(patch,stitches,.004,0xbd8e5c)
  patch.receiveShadow=false;pieces.push(patch);pipe(p,0x96673b,seam,.005)
 }
 return cut=>pieces.forEach((v,i)=>v.visible=!cut||i>=gores/2)
}
function balloon(){
 const m=model({temp:95,mass:420,valve:0,heat:1,cut:0}),{s,ch,unit,g}=m
 const shell=unit(0,.52,0),basket=unit(0,-.21,0),frame=unit(0,0,.68),burner=unit(.77,.03,0),top=unit(0,1,0)
 const profile=u=>.195+1.085*Math.pow(Math.sin(pi*u),.69)*(.64+.6*u)
 const point=(u,a,f=1)=>[profile(u)*f*Math.cos(a),1.25+2.85*(u-.14*Math.sin(pi*u)),profile(u)*f*Math.sin(a)]
 const capTape=group(shell)
 for(const u of [.1,.89]){
  const h=point(u,0)[1]
  studs(capTape,circle(60,a=>[profile(u)*1.023*Math.cos(a),h,profile(u)*1.023*Math.sin(a)]),.007,wood)
 }
 const cut=skin(shell,point,20,[red,red,cream,cream,gold,cream,cream,red,red,blue])
 for(const u of [.035,.09,.91,.97])ring(shell,cream,0,point(u,0)[1],0,profile(u)*1.018,.012).rotation.x=pi/2
 const ventLines=group(top)
 const cords=circle(8,a=>{
  const x=Math.cos(a),z=Math.sin(a)
  ring(top,steel,.222*x,4.099,.222*z,.017,.004).rotation.x=pi/2
  return link(ventLines,wood,[.225*x,4.098,.225*z],[.155*x,4.118,.155*z],.0035)
 })
 const exhaust=stream(top,36,0xe6882e,.013)
 const valve=cyl(top,blue,0,4.104,0,.202,.03)
 ring(valve,cream,0,.017,0,.17,.005).rotation.x=pi/2
 cyl(valve,gold,0,.02,0,.034,.014)
 circle(8,a=>link(valve,0x458399,[0,.016,0],[.17*Math.cos(a),.016,.17*Math.sin(a)],.004))
 studs(valve,circle(16,a=>[.185*Math.cos(a),.017,.185*Math.sin(a)]),.005)
 ring(top,gold,0,4.11,0,.2,.018).rotation.x=pi/2
 for(const side of sides){
  for(const z of sides){
   const x=.26*side,w=.18*z
   box(frame,steel,x,1,w,.054,.051,.056)
   ring(frame,gold,x,1.04,w,.026,.006)
   link(frame,steel,[x,1.06,w],[.15*side,1.25,z*.13],.005)
   for(const u of [.12,.18,.84,.9]){
    const band=cyl(frame,gold,(.32-.06*u)*side,.35+.65*u,(.22-.04*u)*z,.025,.014)
    band.rotation.z=.092*side;band.rotation.x=-.062*z
   }
   link(frame,black,[.32*side,.35,z*.22],[.26*side,1,z*.18],.021)
   link(frame,steel,[.26*side,1,z*.18],[.15*side,1.25,z*.13],.009)
   link(frame,wood,[.26*side,1,z*.18],[.34*side,1.56,z*.32],.007)
   link(frame,steel,[.26*side,1,z*.18],[-.26*side,1,z*.18],.013)
   link(frame,steel,[.26*side,1,z*.18],[.26*side,1,-.18*z],.013)
  }
 }
 // Плетёная корзина с открытым верхом, ремнями и кожаным кантом.
 box(basket,wood,0,.07,0,.68,.08,.48)
 for(const side of sides){
  for(let i=0;i<15;i++){
   box(basket,i%2?0xc38b49:0xd9a765,0,.115+i*.021,side*.238,.68,.019,.027)
   box(basket,i%2?0xd9a765:0xb17435,.331*side,.115+i*.021,0,.022,.019,.48)
  }
  for(let i=-5;i<=5;i++)box(basket,i%4?wood:black,i*.061,.26,.252*side,i%4?.008:.03,.36,.01)
  box(basket,0x61311d,0,.43,.24*side,.71,.05,.05)
  box(basket,0x61311d,.33*side,.43,0,.05,.05,.48)
  for(const a of sides){
   const b=group(basket,a*.244,.351,.263*side)
   for(const k of sides){
    box(b,gold,.021*k,0,0,.006,.064,.008)
    box(b,gold,0,.029*k,0,.043,.006,.008)
   }
   box(b,steel,0,0,0,.009,.04,.011)
  }
  studs(basket,Array.from({length:15},(_,j)=>[-.314+j*.045,.432,.265*side]),.006,gold)
  pipe(basket,0x6f4024,[[-.067,.398,.255*side],[-.047,.33,.284*side],[.049,.33,.284*side],[.067,.398,.255*side]],.009)
  for(const h of [.236,.458,.501])ring(basket,blue,side*.23,h,0,.075,.006).rotation.x=pi/2
  ring(basket,red,side*.23,.584,0,.042,.006).rotation.x=pi/2
  for(const u of sides)link(basket,red,[side*.23,.58,0],[side*.23+.042*u,.584,0],.004)
  cyl(basket,steel,side*.23,.32,0,.075,.39)
  cyl(basket,red,side*.23,.54,0,.034,.07)
  pipe(frame,black,[[side*.23,.54,0],[side*.28,.69,.08],[side*.12,.81,0]],.011)
  const x=side*.11
  cyl(burner,steel,x,.966,0,.085,.014)
  studs(burner,circle(12,a=>[x+.066*Math.cos(a),.973,.066*Math.sin(a)]),.007,black)
  for(const k of sides){
   link(burner,steel,[x+.092*k,.807,0],[x+.092*k,.977,0],.007)
   ring(burner,gold,x,.891+.085*k,0,.093,.006).rotation.x=pi/2
  }
  cyl(burner,steel,x,.783,.047,.016,.083).rotation.x=pi/2
  box(burner,red,x,.783,.095,.089,.015,.017)
  pipe(burner,0xb86a38,[[x,.755,0],[x,.742,-.063],[x,.77,-.087],[x,.828,-.087]],.009)
  cyl(burner,black,x,.88,0,.083,.15)
  for(let j=0;j<7;j++)ring(burner,j===0?steel:0xb86a38,x,.82+.025*j,0,.086,.01).rotation.x=pi/2
  cyl(burner,gold,x,.775,0,.032,.06)
 }
 const fire=group(burner,0,.96,0)
 for(const side of sides){
  oval(fire,mat(0xff9827,{emissive:0xf75b00}),side*.11,.135,0,.054,.15,.054)
  oval(fire,mat(0x2196ff,{emissive:0x007fff}),side*.11,.05,0,.065,.09,.065)
 }
 const bags=circle(6,(a,i)=>{
  const o=group(basket,.215*(i%3-1),.285,i<3?.323:-.323)
  oval(o,0xb47438,0,0,0,.084,.12,.07)
  cyl(o,0xbd8b52,0,.119,0,.044,.058,.018)
  ring(o,wood,0,.103,0,.027,.008).rotation.x=pi/2
  link(o,black,[0,.113,0],[0,.148,i<3?-.081:.081],.009)
  return o
 })
 m.details(1,[shell,[.97,2.88,-.22],'Полотнища','Сшитые полосы ткани образуют купол. Нагрузку вдоль швов принимают силовые ленты.'],[shell,[0,1.25,0],'Горловина','Нижнее отверстие остаётся открытым. Давление внутри почти такое же, как снаружи.'])
 m.details(2,[burner,[.11,.88,.09],'Испаритель','Витки металлической трубки прогреваются пламенем. Жидкое топливо внутри превращается в газ.'],[frame,[-.27,.68,.08],'Топливный шланг','По шлангу топливо поступает от баллона к горелке.'],[burner,[0,1.13,0],'Струя','Нагретый воздух поднимается через горловину. Синие и оранжевые участки показывают пламя условно.'])
 m.details(3,[valve,[],'Заслонка','Потяни за трос — и круглый клапан отойдёт от верхнего отверстия.'],[shell,[.32,4,.17],'Кромка','Клапан должен перекрывать отверстие по всему периметру.'])
 m.details(4,[basket,[.23,.54,0],'Баллон','Здесь хранится топливо для горелки.'],[basket,[0,.432,.24],'Борт','Мягкая окантовка защищает край корзины.'],[basket,[.331,.25,0],'Плетение','Упругие стенки помогают смягчить удар при приземлении.'])
 m.details(5,[frame,[.26,1,.18],'Рама','Удерживает горелки над корзиной.'],[frame,[-.18,1.19,.15],'Подвеска','Тросы передают нагрузку от корзины к оболочке.'],[frame,[-.31,.5,.21],'Стойка','Защищает экипаж и поддерживает раму.'])
 const dots=stream(g,84,0xeb6821,.012)
 const up=arrow(g,0x197555,-1.47,2,.05,[0,1,0]),down=arrow(g,0xa83418,1.48,2.8,0,[0,-1,0])
 const Tm=['temp','Воздух внутри',[30,120,5],' °C'],weight=['mass','Масса без воздуха',[300,540,40],' кг'],heat=['heat','Горелка',['Выключена','Работает']],open=['valve','Клапан',['Закрыт','Открыт']],section=['cut','Оболочка',['Целиком','Разрез']]
 ch('Целиком','eye',g,[],[0,2.12,0],[.38,.13,1],8.7,[Tm,weight,section],'Когда шар оторвётся от земли?','Сравни запас подъёмной силы и вес корзины, оболочки, топлива и пассажиров.','Найди температуру, при которой шар поднимет 460 кг. Что изменится при добавлении груза?','Объём 1800 м³, снаружи 15 °C. При одинаковом давлении плотность воздуха обратно пропорциональна абсолютной температуре. Стрелки сравнивают полезную подъёмную силу и вес конструкции с грузом.')
 ch('Оболочка','thermo',shell,[0,2.7,1.12],[0,2.55,0],[.22,.13,1],6.9,[Tm,section],'Почему помогает нагрев?','В разрезе видно, как нагретый воздух поднимается от горелки.','Сравни массу воздуха при 30 и 110 °C.','Оболочка открыта снизу. При нагревании часть воздуха выходит и масса внутри уменьшается. Точки показывают направление потока.')
 ch('Горелка','flame',burner,[0,.92,.11],[0,.91,0],[.52,.25,1],1.85,[heat],'От баллона к пламени','Проследи путь топлива по шлангу к медной спирали над корзиной.','Выключи горелку и сравни потоки.','Спираль нагревает топливо перед сгоранием. Здесь показана струя, а температуру всего купола задают отдельно.')
 ch('Клапан','arrowUp',top,[0,4.14,0],[0,4.06,0],[.35,1,.6],2.65,[open],'Как начать снижение?','Пилот тянет за трос. Верхняя заслонка опускается, открывая проход для воздуха.','Найди зазор между заслонкой и кольцом.','Тёплый воздух выходит, его замещает более холодный. Подъёмная сила уменьшается постепенно.')
 ch('Корзина','brick',basket,[0,.26,.3],[0,.35,0],[.54,.45,1],1.92,[weight,Tm],'Сколько груза взять?','Каждый мешок добавляет 40 кг к массе пустого аппарата.','Добавляй мешки до первой перегрузки.','Вместе с пассажирами шар поднимает и саму корзину, оболочку, горелки, запас топлива.')
 ch('Стропы','arrowLR',frame,[.3,.65,.22],[0,.87,0],[.72,.1,1],2.95,[weight],'Что держит корзину?','Подвеска передаёт нагрузку на усиленные ленты купола.','Как меняется нагрузка при добавлении двух мешков?','Для оценки считаем, что четыре узла делят вес подвешенной массы поровну. При наклоне троса натяжение больше вертикальной составляющей.')
 m.tick=(t,i)=>{
  const rho=1.225*288.15/(273.15+s.temp),lift=(1.225-rho)*1800,margin=lift-s.mass
  const heatOn=i===2?s.heat:1,opened=i===3?s.valve:0
  capTape.visible=!((i===1||!i)&&s.cut);cut((i===1||!i)&&s.cut);valve.position.y=4.104-.16*opened
  cords.forEach((c,j)=>{
   const a=j*tau/8,dy=.021-.16*opened
   const v=V(-.07*Math.cos(a),dy,-.07*Math.sin(a))
   c.position.set(.19*Math.cos(a),4.098+dy/2,.19*Math.sin(a))
   c.scale.y=v.length()/Math.hypot(.07,.02)
   c.quaternion.setFromUnitVectors(V(0,1,0),v.normalize())
  })
  exhaust(opened>.04,j=>{
   const u=(t*.84+j/36)%1
   return [Math.sin(j*2.4)*(.16+.13*u),4.102+.52*u,Math.cos(j*2.4)*(.16+.13*u)]
  })
  fire.visible=heatOn>.01;fire.scale.y=heatOn*(.87+.1*Math.sin(t*tau*4))
  bags.forEach((o,j)=>{const a=T.MathUtils.clamp((s.mass-300)/40-j,0,1);o.visible=a>.001;o.scale.setScalar(a)})
  const u=j=>(t/3+j/84)%1
  dots(heatOn&&(i===1||i===2||(!i&&s.cut)),j=>[Math.cos(j*2.4)*u(j)*.67,1+u(j)*2.65,.065+Math.sin(j*2.4)*.1])

  up(i===0?lift/380:0);down(i===0?s.mass/380:0)
  const state=Math.abs(margin)<.5?'Равновесие':margin>0?'Может подняться':'Не хватает подъёмной силы'
  return [[state,'Меньше плотность — легче воздух',heatOn?'Горячая струя вверх':'Пламя погасло',opened?'Воздух выходит':'Клапан закрыт','Груз · '+(s.mass-300)+' кг','Четыре точки подвеса'][i],
   i===1?'Внутри '+Math.round(rho*1800)+' кг воздуха. Снаружи тот же объём весил бы 2205 кг.':i===2?'Горелка '+(heatOn?'нагревает воздух.':'выключена. Купол остывает постепенно.'):i===3?(opened?'При открытом клапане шар теряет тепло.':'Заслонка прижата к горловине.'):i===5?'Если на подвеску приходится '+(s.mass-100)+' кг, на один узел по вертикали приходится '+Math.round((s.mass-100)*9.81/4)+' Н. Массу оболочки приняли равной 100 кг.':'При '+s.temp+' °C можно поднять около '+Math.round(lift)+' кг. '+(margin>=0?'Запас ':'Перегрузка ')+Math.round(Math.abs(margin))+' кг.']
 }
 return m
}
function zeppelin(){
 const m=model({gas:90,throttle:55,yaw:10,pitch:0,mass:900,cut:0}),{s,ch,unit,g}=m
 const y=1.89,hull=unit(0,.55,0),pod=unit(0,-.4,0),power=unit(0,-.12,.54),tail=unit(-.86,0,0),cells=unit(0,.1,1.1)
 const path=(u,a,f=1)=>{
  const r=Math.sin(pi*u)*(.96-.19*Math.cos(pi*u))*f
  return [-2.64*Math.cos(pi*u),y+r*Math.cos(a),r*Math.sin(a)]
 }
 const cut=skin(hull,path,24,Array.from({length:24},(_,j)=>[5,18].includes(j)?blue:[6,17].includes(j)?red:j%2?0xeeddb7:0xfff1d0))
 for(const u of [.17,.29,.45,.6,.77,.91]){
  const pts=circle(64,a=>path(u,a,1.018));pipe(hull,0xae8655,[...pts,pts[0]],.007)
 }
 oval(hull,steel,2.61,y,0,.112,.12,.12)
 const bags=[-.88,1.02].map(x=>oval(cells,0x64adc7,x,1.42,0,.7,.32,.52))
 const fan=group(cells,0,1.06,0)
 cyl(fan,steel,0,0,0,.122,.14)
 for(const x of [-.88,1.02])pipe(cells,steel,[[0,1.06,0],[x*.8,1.12,0],[x,1.44,0]],.034)
 const rotorFan=group(fan,0,0,.131)
 cyl(fan,blue,0,0,.065,.132,.122).rotation.x=pi/2
 ring(fan,steel,0,0,.137,.129,.012)
 cyl(rotorFan,gold,0,0,0,.029,.035).rotation.x=pi/2
 circle(6,a=>{
  const arm=group(rotorFan);arm.rotation.z=a
  oval(arm,cream,.07,0,0,.05,.024,.009).rotation.x=.45
 })
 for(const r of [.057,.094])ring(fan,steel,0,0,.158,r,.003)
 for(const x of [-.88,1.02]){
  for(const u of [.34,.68])cyl(cells,blue,x*u,1.06+.066*u,0,.041,.046).rotation.z=pi/2
 }
 bags.forEach(b=>{
  for(const u of [-.58,0,.58]){
   const band=ring(b,0x367b98,u,0,0,Math.sqrt(1-u*u),.012)
   band.rotation.y=pi/2
  }
 })
 const intake=stream(cells,32,0x157591,.022)
 let fillPhase=0
 studs(hull,circle(12,a=>[2.658,y+.106*Math.sin(a),.106*Math.cos(a)]),.01,gold)

 const motors=[],rudders=[],elevators=[]
 for(const side of sides){
  const z=side*.98
  // Стабилизатор с отдельной задней кромкой на оси шарнира.
  for(const vertical of [true,false]){
   const base=group(tail,-1.98,y,0)
   base.rotation.x=vertical?side*pi/2:side===1?0:pi
   const shape=new T.Shape()
   shape.moveTo(-.31,.28);shape.lineTo(.72,.28);shape.lineTo(-.05,1.21);shape.lineTo(-.31,1.21);shape.closePath()
   const geo=new T.ExtrudeGeometry(shape,{depth:.052,bevelEnabled:false}).rotateX(pi/2)
   mesh(base,geo,cream)
   const rud=group(base,-.31,0,0)
   box(rud,red,-.14,0,.79,.27,.055,.84)
   box(rud,cream,-.14,0,1.06,.273,.06,.062)
   for(const at of [.57,.97])cyl(base,steel,-.31,0,at,.036,.08).rotation.x=pi/2
   for(const h of [.57,.97]){
    box(rud,steel,-.061,.031,h,.115,.008,.043)
    studs(rud,[[-.104,.038,h],[-.046,.038,h]],.008,gold)
   }
   for(const h of [.5,.72,.94])box(base,0xc79962,-.09,-.054,h,.39,.006,.009)
   ;(vertical?rudders:elevators).push([rud,side])
  }
  link(power,blue,[.41,.63,0],[.41,.74,z],.05)
  link(power,steel,[0,.86,0],[.31,.72,z],.018)
  oval(power,blue,.38,.76,z,.36,.128,.123)
  for(const x of [.46,.51,.56])ring(power,steel,x,.76,z,.12-(x-.46)*.51,.01).rotation.y=pi/2
  for(let n=0;n<5;n++){
   const x=.301+.028*n
   box(power,black,x,.76,z+side*.122,.014,.052,.008).rotation.z=-.21
  }
  ring(power,gold,.61,.76,z,.095,.006).rotation.y=pi/2
  cyl(power,steel,.716,.76,z,.043,.089).rotation.z=pi/2
  motors.push(propeller(power,.754,.76,z,.43))
 }
 const windows=mat(0x71b4ca,{transparent:true,opacity:.32,depthWrite:false})
 const frontWall=group(pod),passengers=[]
 box(pod,blue,.28,.4,0,1.47,.085,.5)
 box(pod,wood,.28,.448,0,1.46,.016,.49)
 box(frontWall,wood,.28,.86,0,1.49,.044,.53)
 for(const a of sides){
  box(pod,wood,.28,.846,a*.217,1.49,.021,.028)
  for(const x of [-.38,.95])link(pod,steel,[x,.4,.21*a],[x,.86,.21*a],.011)
 }
 box(pod,cream,-.43,.65,0,.026,.39,.49)
 oval(pod,cream,.99,.521,0,.205,.117,.245)
 box(pod,windows,1.02,.715,0,.014,.249,.47).rotation.z=.21
 box(pod,black,.955,.62,0,.07,.07,.38)
 for(const z of [-.1,0,.1])ring(pod,gold,.916,.628,z,.021,.004).rotation.y=pi/2
 const fabric=[0x287583,0xc35736,0xe4a339,0x527958,0x665281]
 function seat(x,z,j){
  box(pod,blue,x,.507,z,.151,.034,.153)
  box(pod,blue,x-.074,.588,z,.022,.18,.153).rotation.z=.1
  box(pod,steel,x,.48,z,.075,.05,.09)
  const person=group(pod,x,.524,z)
  const skin=[0xf1ba86,0xb9774b,0xe69d68][j%3]
  oval(person,j===10?0x233d58:fabric[j%5],0,.067,0,.052,.086,.068)
  oval(person,skin,.005,.187,0,.056,.064,.053)
  oval(person,j===10?blue:0x49271e,0,.221,0,.059,.038,.057)
  if(j===10)box(person,gold,.044,.211,0,.077,.009,.107)
  for(const a of sides){
   oval(person,black,.057,.19,a*.02,.004,.006,.005)
   link(person,blue,[0,.02,a*.03],[.09,.015,a*.03],.023)
   link(person,blue,[.09,.015,a*.03],[.1,-.05,a*.03],.019)
   link(person,fabric[j%5],[0,.104,a*.056],[.058,.039,a*.062],.017)
   oval(person,skin,.073,.043,a*.06,.021,.016,.016)
  }
  return person
 }
 for(let j=0;j<10;j++)passengers.push(seat(.554-.214*Math.floor(j/2),j%2?-.123:.123,j))
 seat(.784,0,10)
 for(const side of sides){
  const wall=side>0?frontWall:pod
  box(wall,cream,.28,.518,.247*side,1.43,.135,.018)
  for(let j=0;j<6;j++){
   box(wall,windows,-.309+.237*j,.71,.247*side,.22,.25,.012)
   box(wall,cream,-.42+.237*j,.71,.247*side,.021,.25,.022)
  }
  box(wall,cream,.993,.71,.247*side,.028,.257,.026)
  box(wall,red,.28,.51,.259*side,1.43,.038,.018)
  for(const x of [-.38,.95]){
   link(pod,steel,[x,.86,.21*side],[x,1.18,.43*side],.019)
   link(pod,black,[x,.38,.12*side],[x,.16,.12*side],.016)
   ring(pod,black,x,.132,.12*side,.077,.034)
  }
 }
 const flow=stream(power,72,0xed8b1a,.027),force=arrow(power,0x166558,.89,.76,.98,[1,0,0])
 const gas=['gas','Доля гелия',[70,100,5],' %'],load=['mass','Пассажиры',[700,1200,50],' кг'],speed=['throttle','Мощность моторов',[0,100,5],' %']
 const yaw=['yaw','Руль направления',[-25,25,5],'°'],pitch=['pitch','Руль высоты',[-20,20,5],'°']
 ch('Целиком','eye',g,[],[0,1.51,0],[.48,.26,1],9.5,[gas,speed,['cut','Корпус',['Обшивка','Разрез']]],'Зачем дирижаблю винты?','Гелий помогает держаться в воздухе, а двигатели перемещают аппарат вперёд.','Поставь мощность на ноль. Изменилась ли грузоподъёмность?','На стенде отдельно показаны вертикальная подъёмная сила и горизонтальная тяга. Ветер может унести аппарат с выключенными моторами.')
 ch('Оболочка','eye',hull,[1.34,2.36,.71],[0,y,0],[.36,.1,1],9.2,[gas,load],'Гелий вместо горелки','В герметичной оболочке находится газ легче воздуха. Винты для этого не нужны.','Подбери долю гелия для груза в 950 кг.','Сравниваем варианты заполнения корпуса объёмом 1100 м³. При одинаковых температуре и давлении берём 1,225 кг/м³ для воздуха и 0,169 кг/м³ для гелия.')
 ch('Баллонеты','cut',cells,[-.88,1.38,.4],[.04,1.42,0],[.055,.085,1],6.35,[gas],'Зачем внутри ещё два мешка?','Голубые баллонеты заполнены обычным воздухом. Они занимают свободный объём внутри оболочки.','Сравни три варианта заполнения. Где останется больше воздуха?','В полёте при расширении гелия часть воздуха выпускают из баллонетов. Здесь показаны разные заполнения на земле, без расчёта изменения давления с высотой.')
 ch('Гондола','brick',pod,[.55,.61,.27],[.34,.62,0],[.35,.27,1],3.87,[load,gas],'Сколько пассажиров поднимет дирижабль?','В разрезе видны пять рядов по два места. Аппарат с пилотом весит 700 кг. Для опыта каждый пассажир весит 50 кг.','Установи 90 % гелия. Сравни шесть и семь пассажиров. Как вернуть запас подъёма?','Из предела подъёма вычти 700 кг и раздели остаток на 50 кг. Учитывай только целые места. В салоне их десять.')
 ch('Винты','cycle',power,[.76,.76,.98],[.47,.76,.98],[.92,.17,.7],2.65,[speed],'Как возникает тяга?','Два винта отбрасывают воздух назад. Зелёная стрелка показывает силу, действующую на аппарат.','Останови винты, затем включи половину мощности.','Вращение замедлено. Поток за винтом показан условно, он не равен скорости самого дирижабля.')
 ch('Рули','arrowLR',tail,[-2.45,2.87,.02],[-2.05,y,0],[-.91,.54,1],5.64,[yaw,pitch],'Четыре плавника в хвосте','Вертикальные рули отвечают за поворот, горизонтальные помогают поднять или опустить нос.','Посмотри сзади. Отклони сначала одну пару, потом другую.','Поток действует на отклонённую поверхность и толкает хвост. Без обдува аэродинамические рули почти не работают.')
 m.tick=(t,i,dt)=>{
  frontWall.visible=i!==3;power.visible=i!==3&&i!==2
  passengers.forEach((p,j)=>{
   const u=Math.min(1,Math.max(0,(s.mass-700)/50-j))
   p.visible=u>.001;p.scale.setScalar(u*u*(3-2*u))
  })
  const v=1100*s.gas/100,net=v*(1.225-.169),margin=net-s.mass
  cut(i===2||i===1||(!i&&s.cut));bags.forEach(o=>{o.visible=s.gas<100;o.scale.y=.39*(100-s.gas)/30;o.position.y=1.14+o.scale.y})
  const filling=i===2&&setting.gas<s.gas-.01
  if(filling)rotorFan.rotation.z=(fillPhase+=dt*7)
  intake(filling,j=>{
   const u=(fillPhase/tau+j/32)%1
   return [(j%2?1.02:-.88)*Math.min(1,u*1.35),1.102+.067*u+Math.max(0,u-.74)*1.45,.052]
  })
  for(const [o,a] of rudders)o.rotation.z=-s.yaw*rad*a
  for(const [o,a] of elevators)o.rotation.z=-s.pitch*rad*a
  motors.forEach(o=>o.rotation.x=rotor*tau)
  force(i===4?.78*s.throttle/100:0)
  flow(s.throttle&&i===4,j=>[.69-((rotor*.5+j/36)%1)*1.7,.76+.24*Math.cos(j*2.7),(j<36?1:-1)*.98+.24*Math.sin(j*2.7)])
  return [[margin>=0?'Есть запас подъёма':'Слишком тяжело','Оболочка в разрезе','Воздушные камеры','На борту · '+Math.round((s.mass-700)/50)+' из 10','Поток назад · тяга вперёд','Поворот и наклон'][i],
   i===3?'700 кг + '+((setting.mass-700)/50)+' × 50 кг = '+setting.mass+' кг. При этой доле гелия можно взять до '+Math.min(10,Math.max(0,Math.floor((net-700)/50)))+' из 10 пассажиров.':i===2?'Гелий занимает '+v+' м³, воздух — '+(1100-v)+' м³.':i===4?'Мощность '+s.throttle+' %. '+(s.throttle?'Винты создают тягу.':'Тяги нет, подъёмная сила сохраняется.'):i===5?'Поворот руля направления '+s.yaw+'°, руля высоты '+s.pitch+'°.':'Предел подъёма '+Math.round(net)+' кг при массе '+s.mass+' кг. '+(margin>=0?'Запас ':'Перегрузка ')+Math.round(Math.abs(margin))+' кг.']
 }
 m.details(1,[hull,[1.95,y,.63],'Носовая часть','Скруглённый нос плавно разделяет встречный поток.'],[hull,[-1.42,y+.7,0],'Силовая лента','Распределяет усилие по ткани.'],[hull,[0,y,0],'Гелий','Негорючий газ легче воздуха. В этой части оболочки он окружает баллонеты.'])
 m.details(2,[bags[0],[],'Задний баллонет','Наполнение воздухом помогает поддерживать форму оболочки и регулировать наклон.'],[bags[1],[],'Передний баллонет','Содержит воздух, отделённый гибкой стенкой от гелия.'],[fan,[.185,0,.135],'Вентилятор','Нагнетает воздух по двум воздуховодам.'])
 m.details(3,[pod,[.12,.56,.14],'Места','Каждый ряд вмещает двух пассажиров. В опыте полный ряд добавляет 100 кг.'],[pod,[.82,.7,.25],'Пост пилота','В передней части гондолы расположены органы управления.'],[pod,[-.38,.14,.12],'Колесо','Принимает часть веса аппарата на стоянке.'],[pod,[.94,.97,.29],'Подвес','Удерживает гондолу под оболочкой.'])
 m.details(4,[power,[.4,.78,1.1],'Мотогондола','Обтекатель скрывает двигатель и уменьшает сопротивление.'],[motors[1],[],'Ступица','Передаёт вращение от вала лопастям.'],[power,[.41,.7,.67],'Пилон','Крепление передаёт тягу на конструкцию аппарата.'])
 m.details(5,[tail,[-2.44,y+.91,0],'Руль направления','Поворот вокруг вертикальной оси изменяет направление носа.'],[tail,[-2.44,y,.88],'Руль высоты','Отклоняется вверх и вниз, меняя наклон аппарата.'],[tail,[-2.11,y-.97,0],'Киль','Неподвижная часть оперения помогает удерживать курс.'])
 return m
}
function airplane(){
 const m=model({speed:36,alpha:6,roll:0,flap:0,pitch:0,yaw:0,rpm:1800,cover:0,brake:0,load:0}),{s,ch,unit,g}=m
 const body=unit(0,0,0),airfoil=unit(0,.71,0),motor=unit(.77,.03,0),tail=unit(-.75,.28,0),gear=unit(0,-.16,.5),cockpit=unit(0,.5,.5)
 const y=1.02,wy=1.45
 const glass=mat(0x71b4ca,{transparent:true,opacity:.38,depthWrite:false,roughness:.18})
 const metal=mat(steel),rubber=mat(black),paint=mat(red),linen=mat(cream)
 function lathe(p,c,profile){
  const o=mesh(p,new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),56),c,0,y,0)
  o.rotation.z=-pi/2;return o
 }
 const panels=[],covers=[],wingSkin=[],ribs=[],sideGlass=[]
 const coverMat=mat(cream,{side:T.DoubleSide})
 const aft=[[-2.63,.02],[-2.48,.085],[-2.05,.133],[-1.42,.197],[-.83,.255],[-.29,.34]]
 panels.push(lathe(body,coverMat,aft))
 for(const [x,r] of aft.slice(1))ring(body,metal,x,y,0,r,.009).rotation.y=pi/2
 for(const z of sides){
  for(const a of [-.65,.65])link(body,wood,[-2.5,y+a*.065,z*.045],[-.29,y+a*.32,z*.247],.015)
  for(let i=0;i<5;i++){
   const [x,r]=aft[i],[u,b]=aft[i+1]
   link(body,metal,[x,y+r*.59,z*r*.6],[u,y-b*.59,z*b*.6],.009)
  }
  const tape=pipe(body,red,aft.slice(1).map(([x,r])=>[x,y+.025,(r+.005)*z]),.023)
  panels.push(tape)
 }
 const fuselage=group(body)
 const cradle=group(body)
 for(const side of sides){
  for(const h of [.81,1.19])link(cradle,steel,[-.3,h,.226*side],[.548,h,.226*side],.016)
  link(cradle,wood,[-.3,.81,.226*side],[.548,1.19,.226*side],.013)
  link(cradle,blue,[.54,.81,.226*side],[.54,1.19,.226*side],.017)
  link(cradle,wood,[-1.53,.949,.072*side],[.541,.949,.072*side],.01)
 }
 box(fuselage,cream,.115,y-.163,0,.84,.334,.645)
 box(fuselage,blue,.11,y-.285,0,.84,.093,.65)
 for(const side of sides){
  const z=side*.324
  box(fuselage,red,.11,y-.066,z,.84,.043,.012)
  box(fuselage,metal,.11,y+.014,z,.85,.025,.02)
  for(let j=0;j<10;j++)oval(fuselage,steel,-.24+j*.08,y-.18,z,.008,.008,.008)
  for(const x of [-.3,.09,.52])sideGlass.push(link(cockpit,cream,[x,y,z],[x-.075,y+.39,z*.9],.023))
  const pane=box(cockpit,glass,.08,y+.195,z*.95,.797,.39,.01)
  pane.rotation.x=-side*.083;sideGlass.push(pane)
  sideGlass.push(box(cockpit,steel,.17,y-.033,z,.08,.016,.03))
 }
 box(cockpit,glass,.482,y+.2,0,.009,.394,.596).rotation.z=.19
 box(cockpit,glass,-.34,y+.2,0,.01,.39,.6).rotation.z=.19
 sideGlass.push(box(cockpit,cream,.055,1.414,0,.876,.051,.618))
 for(const a of sides){
  box(cockpit,steel,.07,.87,a*.298,.732,.028,.021)
  for(let k=0;k<8;k++)oval(cockpit,black,-.236+.09*k,.875,a*.31,.005,.006,.003)
 }
 const leather=0x994629
 box(cockpit,blue,.082,.86,0,.788,.052,.61)
 box(cockpit,blue,.48,1.026,0,.026,.325,.598)
 box(cockpit,blue,.072,.948,-.296,.803,.167,.016)
 for(const z of [-.205,-.054,.054,.205])link(cockpit,steel,[.091,.89,z],[.298,.89,z],.005)
 box(cockpit,leather,-.138,1.076,0,.064,.35,.32).rotation.z=.16
 box(cockpit,leather,-.021,.94,0,.239,.062,.32)
 oval(cockpit,leather,-.17,1.248,0,.05,.066,.122)
 for(const a of sides){
  box(cockpit,black,-.078,1.096,a*.092,.012,.287,.026).rotation.z=.16
  box(cockpit,steel,-.061,1.053,a*.092,.02,.031,.034)
 }
 for(const a of sides){
  oval(cockpit,wood,-.016,.972,a*.147,.115,.039,.025)
  link(cockpit,steel,[-.12,.886,a*.114],[.08,.886,a*.114],.009)
 }
 box(cockpit,black,.375,1.11,0,.054,.276,.566)
 const indicators=[]
 for(let j=0;j<6;j++){
  const z=(j%3-1)*.172,h=j<3?1.172:1.057
  const dial=group(cockpit,.346,h,z)
  ring(dial,steel,0,0,0,.05,.005).rotation.y=pi/2
  cyl(dial,0x11232a,0,0,0,.047,.009).rotation.z=pi/2
  for(let k=0;k<11;k++){
   const tick=group(dial,-.006);tick.rotation.x=(k-5)*.46
   box(tick,k===10?red:cream,0,.039,0,.003,k%2?.006:.011,.003)
  }
  const needle=group(dial,-.01);indicators.push(needle)
  box(needle,gold,0,.016,0,.004,.036,.004)
  oval(needle,cream,0,0,0,.005,.005,.005)
  needle.rotation.x=(j-2.5)*.52
 }
 for(let k=0;k<5;k++)cyl(cockpit,k===0?red:steel,.334,.989,(k-2)*.042,.009,.03).rotation.z=pi/2
 const pedals=sides.map(a=>{
  const p=group(cockpit,.299,.895,a*.119)
  cyl(p,steel,0,.046,0,.009,.09)
  box(p,black,0,.09,0,.019,.058,.108)
  for(let k=-1;k<=1;k++)box(p,steel,-.011,.09+k*.014,0,.005,.005,.098)
  return p
 })
 const stick=group(cockpit,.152,.895,0)
 cyl(stick,steel,0,.119,0,.013,.238)
 for(let j=0;j<5;j++)cyl(stick,black,0,.012+j*.013,0,.048-.006*j,.013)
 cyl(stick,black,0,.251,0,.026,.11)
 for(let j=0;j<4;j++)ring(stick,0x545353,0,.218+.019*j,0,.026,.003).rotation.x=pi/2
 oval(stick,black,0,.308,0,.03,.021,.03)
 cyl(stick,red,0,.326,0,.012,.011)
 const weight=box(body,gold,-.59,1.034,0,.146,.146,.146)
 const rail=group(body)
 box(rail,blue,-.47,.949,0,1.89,.018,.132)
 for(const a of sides)link(rail,steel,[-1.42,.959,.062*a],[.47,.959,.062*a],.008)
 for(let j=0;j<=18;j++)box(rail,j%5?cream:gold,-1.4+j*.1,.962,0,.008,.006,j%5?.046:.092)
 for(const a of sides)box(weight,wood,.041*a,0,0,.015,.151,.151)
 const balance=group(body)
 mesh(balance,new T.ConeGeometry(.12,.22,4),blue,0,.54,0)
 // Нервюры и обшивка заданы одним симметричным профилем толщиной 12%.
 const section=new T.Shape()
 function thickness(u){return .6*(.2969*Math.sqrt(u)-.126*u-.3516*u*u+.2843*u**3-.1036*u**4)}
 for(let j=0;j<=96;j++){
  const u=(1-Math.cos(j*pi/48))/2,x=.62-u,h=thickness(u)*(j<=48?1:-1)
  if(j===0)section.moveTo(x,h);else section.lineTo(x,h)
 }
 const skinMat=mat(0xe4cca5,{side:T.DoubleSide,roughness:.72})
 const flap=[],ailerons=[]
 function rib(c,z,d){return mesh(airfoil,new T.ExtrudeGeometry(section,{depth:d,bevelEnabled:false}),c,0,wy,z)}
 const seams=group(airfoil)
 wingSkin.push(seams)
 const rivets=new T.InstancedMesh(new T.SphereGeometry(.005,6,4),metal,192)
 seams.add(rivets)
 let bolt=0
 for(const side of sides){
  wingSkin.push(rib(skinMat,side<0?-2.82:0,2.82),rib(skinMat,side<0?-2.96:2.88,.08))
  rib(paint,side<0?-3.12:2.96,.16)
  rib(paint,side<0?-2.88:2.82,.06)
  for(let i=1;i<=13;i++){
   const o=rib(wood,side*(.29+i*.196),.012)
   o.scale.set(.945,.88,1);ribs.push(o)
   const z=side*(.29+i*.196)
   const pts=Array.from({length:25},(_,j)=>{
    const u=.04+.92*j/24
    return [.62-u,wy+thickness(u)+.001,z]
   })
   pipe(seams,0xc0a580,pts,.0023)
  }
  for(const x of [-.16,.33]){
   for(let j=0;j<48;j++)rivets.setMatrixAt(bolt++,new T.Matrix4().makeTranslation(x,wy+thickness(.62-x)+.002,side*(.39+j*.051)))
  }
  for(const z of [.77,1.9]){
   cyl(seams,steel,.31,wy+.061,z*side,.06,.008)
   box(seams,blue,.31,wy+.066,z*side,.014,.006,.062)
  }
  for(const [radius,h,c] of [[.186,.062,blue],[.125,.067,cream],[.069,.072,red]]){
   cyl(seams,c,.256,wy+h,side*2.47,radius,.005)
  }
  for(const x of [.02,.34])box(airfoil,wood,x,wy,1.49*side,.026,.067,2.95)
  for(const x of [-.12,.41]){
   link(airfoil,metal,[.135,.79,.303*side],[x,wy-.04,1.87*side],.022)
   link(airfoil,blue,[.135,.79,.303*side],[x,wy-.04,1.4*side],.011)
  }
  const light=side>0?0x0dc579:0xff3120
  oval(airfoil,mat(light,{emissive:light}),.34,wy,3.126*side,.046,.026,.024)
  for(const outer of [true,false]){
   const span=outer?1.26:1.28,z=(outer?2.36:1.035)*side
   const a=group(airfoil,-.38,wy,z)
   box(a,outer?red:cream,-.098,0,0,.193,.037,span)
   for(const at of [-.48,0,.48])cyl(a,metal,0,0,at,.023,.09).rotation.x=pi/2
   const pins=[]
   for(const at of [-.48,0,.48]){
    box(a,steel,-.061,.021,at,.117,.006,.038)
    for(const x of [-.104,-.041])pins.push([x,.026,at])
   }
   for(let j=0;j<20;j++)pins.push([-.168,.019,-span*.46+j*span*.92/19])
   studs(a,pins,.0055)
   for(const sign of sides)box(a,0xb68b55,-.094,0,.49*span*sign,.183,.039,.007)
   ;(outer?ailerons:flap).push([a,side])
  }
 }
 // Хвостовые плоскости и петли.
 const fin=new T.Shape()
 fin.moveTo(-2.45,0);fin.lineTo(-2.45,.84);fin.lineTo(-2.19,.82);fin.lineTo(-1.69,0);fin.closePath()
 mesh(tail,new T.ExtrudeGeometry(fin,{depth:.054,bevelEnabled:false}),paint,0,y,-.027)
 for(const side of sides)box(tail,cream,-2.285,y+.6,.029*side,.29,.065,.008)
 const rudder=group(tail,-2.46,y,0)
 box(rudder,cream,-.109,.39,0,.218,.78,.05)
 for(const h of [.16,.65])cyl(rudder,metal,0,h,0,.033,.1)
 box(tail,cream,-2.037,y+.11,0,.68,.054,1.94)
 const elevator=group(tail,-2.39,y+.11,0)
 for(const side of sides){
  box(elevator,red,-.122,0,.543*side,.244,.045,.838)
  link(tail,metal,[-2.23,y,.056*side],[-2.03,y+.11,.82*side],.01)
 }
 for(const side of sides){
  for(const z of [.27,.72]){
   cyl(elevator,steel,0,0,z*side,.03,.095).rotation.x=pi/2
   box(elevator,steel,-.067,.025,z*side,.12,.008,.045)
  }
  studs(elevator,Array.from({length:15},(_,j)=>[-.21,.024,(.16+j*.054)*side]),.006)
  studs(rudder,Array.from({length:13},(_,j)=>[-.183,.04+j*.058,.025*side]),.005)
  for(const h of [.16,.65])box(rudder,steel,-.055,h,.028*side,.114,.032,.006)
 }


 // Двигатель в разрезе. Ось коленвала совпадает с осью винта.
 const cowlMat=mat(red,{side:T.DoubleSide})
 covers.push(cyl(motor,black,1.198,y,0,.286,.031))
 covers.at(-1).rotation.z=pi/2
 circle(14,a=>{
  covers.push(oval(motor,steel,1.216,y+.247*Math.cos(a),.247*Math.sin(a),.01,.012,.012))
 })
 covers.push(lathe(motor,cowlMat,[[.527,.349],[.645,.379],[1.095,.36],[1.214,.288]]))
 for(const x of [.555,1.177])covers.push(ring(motor,steel,x,y,0,x<1?.356:.311,.016))
 for(const z of sides){
  for(let j=0;j<5;j++)covers.push(box(motor,black,.68+.062*j,y+.004,z*.373,.028,.12,.02))
  if(z<0)pipe(motor,steel,[[.929,1.339,z*.018],[.99,1.337,z*.16],[1.038,1.26,z*.218],[.92,.98,z*.22],[.83,.75,z*.26],[.71,.62,z*.24],[.57,.62,z*.24]],.032)
 }
 const shaft=group(motor,0,y,0)
 for(const [a,b] of [[.53,.81],[.956,1.37]])cyl(shaft,steel,(a+b)/2,0,0,.041,b-a).rotation.z=pi/2
 const prop=propeller(shaft,1.348,0,0,.879)
 const piston=group(motor,.882,y+.18,0),conrod=group(motor,.882,y,0)
 cyl(piston,steel,0,0,0,.096,.088)
 for(const h of [.012,.027])ring(piston,black,0,h,0,.096,.004).rotation.x=pi/2
 cyl(conrod,gold,0,.093,0,.02,.186)
 for(const h of [0,.186])cyl(conrod,metal,0,h,0,.034,.084).rotation.z=pi/2
 cyl(shaft,steel,.882,.061,0,.021,.156).rotation.z=pi/2
 for(const x of [.805,.96])box(shaft,blue,x,.021,0,.022,.13,.057)
 const sleeve=mat(0x4490ac,{transparent:true,opacity:.32,depthWrite:false})
 const block=group(motor,.882,y+.2,0)
 for(let i=0;i<9;i++){
  const geo=new T.TorusGeometry(.117,.006,8,36,pi)
  mesh(block,geo,metal,0,-.076+i*.022,0).rotation.x=-pi/2
 }
 box(block,blue,0,-.245,-.105,.295,.168,.072)
 cyl(motor,sleeve,.882,y+.201,0,.104,.239)
 for(const h of [.114,.302,.327])ring(motor,steel,.882,y+h,0,.108,.008).rotation.x=pi/2
 pipe(block,blue,[[-.046,.117,0],[-.074,.12,-.123],[-.158,.048,-.14],[-.208,-.111,-.093]],.023)
 const spark=oval(motor,mat(0xffbb27,{emissive:0xff7400}),.882,y+.304,0,.081,.017,.081)
 const valves=sides.map(side=>{
  const a=group(motor,.882+side*.046,y+.324,0)
  cyl(a,side<0?blue:red,0,0,0,.036,.009)
  cyl(a,metal,0,.024,0,.007,.05)
  return a
 })
 const springs=valves.map((v,j)=>{
  const x=.882+(j?1:-1)*.046
  cyl(block,steel,x-.882,.14,0,.026,.009)
  cyl(v,gold,0,.049,0,.024,.008)
  return helix(block,x-.882,.14,0,.017,.033,4)
 })
 cyl(block,cream,0,.157,0,.013,.055)
 cyl(block,steel,0,.138,0,.019,.016)
 pipe(block,black,[[0,.184,0],[0,.217,0],[.101,.225,-.065],[.136,.075,-.13]],.007)
 for(const x of [-.147,.147]){
  cyl(block,metal,x,.007,0,.008,.282)
  cyl(block,gold,x,.149,0,.018,.016)
 }
 for(const x of [.704,1.072]){
  ring(block,steel,x-.882,-.2,0,.056,.013).rotation.y=pi/2
 }
 studs(block,[-.115,.115].flatMap(x=>[-.294,-.19].map(h=>[x,h,-.065])),.012,gold)

 const wheels=[]
 for(const side of sides){
  const z=side*.721
  for(const x of [-.186,.415])link(gear,metal,[x,.747,.25*side],[.22,.209,z],.029)
  link(gear,blue,[.22,.206,z],[.22,.206,.597*side],.04)
  for(const x of [-.186,.415]){
   const a=V(x,.747,.25*side),b=V(.22,.209,z)
   link(gear,blue,a.clone().lerp(b,.31).toArray(),a.clone().lerp(b,.65).toArray(),.039)
   for(const f of [.31,.63])link(gear,gold,a.clone().lerp(b,f).toArray(),a.clone().lerp(b,f+.024).toArray(),.041)
  }
  pipe(gear,black,[[.415,.747,.28*side],[.351,.53,.49*side],[.283,.304,.63*side],[.226,.259,.65*side]],.008)
  box(gear,red,.22,.266,.652*side,.079,.065,.036)
  const w=group(gear,.22,.208,z);wheels.push(w)
  studs(w,circle(6,a=>[.045*Math.cos(a),.045*Math.sin(a),.055*side]),.007,gold)
  for(const u of [-.024,0,.024])ring(w,0x171719,0,0,u,.205-u*u*9,.0035)
  ring(w,steel,0,0,.054*side,.107,.008)
  ring(w,metal,0,0,-.055*side,.079,.014)
  box(w,cream,.144,0,.059*side,.024,.012,.005)
  ring(w,rubber,0,0,0,.15,.058)
  cyl(w,steel,0,0,0,.112,.103).rotation.x=pi/2
  circle(8,a=>oval(w,black,.075*Math.cos(a),.075*Math.sin(a),.055*side,.019,.019,.009))
  cyl(w,red,0,0,.056*side,.032,.016).rotation.x=pi/2
 }
 link(gear,steel,[-.21,.77,0],[-1.04,.132,0],.024)
 const rear=group(gear,-1.04,.135,0)
 ring(rear,black,0,0,0,.099,.036);cyl(rear,steel,0,0,0,.076,.067).rotation.x=pi/2
 const lift=arrow(g,0x098667,.15,wy+.1,1.22,[0,1,0]),gravity=arrow(g,0xc1401f,.15,.87,1.22,[0,-1,0])
 const thrust=arrow(g,0x17806a,1.56,y,0,[1,0,0]),drag=arrow(g,0xcc6a11,-2.65,y+.09,0,[-1,0,0])
 const wind=stream(g,126,0x1d7bac,.017),wash=stream(g,84,0xeb871e,.024)
 const speed=['speed','Скорость',[0,54,3],' м/с'],alpha=['alpha','Угол атаки',[-4,10,1],'°'],rpm=['rpm','Коленвал',[0,2400,600],' об/мин']
 const cut=['cover','Обшивка',['Целиком','Каркас']],roll=['roll','Элероны',[-20,20,5],'°'],pitch=['pitch','Руль высоты',[-20,20,5],'°'],yaw=['yaw','Руль направления',[-25,25,5],'°'],flaps=['flap','Закрылки',['Убраны','15°','30°']]
 ch('Целиком','eye',g,[],[-.28,1.1,0],[1,.49,1],10.3,[speed,alpha,cut],'Четыре силы в полёте','Подъёмная сила и вес действуют по вертикали. Тяга и сопротивление направлены вдоль полёта.','Выбери 6° и сравни 18 и 36 м/с. Во сколько раз изменилась подъёмная сила?','Это стенд, скорость задаётся независимо от мотора. Расчёт для условного самолёта массой 600 кг с крылом 16 м². Длины стрелок условные.')
 ch('Крыло','wave',airfoil,[.2,wy,1.48],[.08,wy,1.34],[.13,.14,1],2.96,[speed,alpha,cut],'Что меняет угол атаки?','Синие точки показывают направление набегающего потока. Угол измеряем между хордой крыла и потоком.','Найди скорость, при которой подъёмная сила уравновешивает вес.','При малых углах для симметричного крыла принимаем коэффициент подъёмной силы равным 0,08 на градус. Сила равна половине плотности воздуха, умноженной на квадрат скорости, площадь и коэффициент. Срыв здесь не моделируется.')
 ch('Элероны','cycle',airfoil,[-.47,wy,2.41],[0,wy,0],[-1,.73,.11],11.9,[roll],'Крен · одна сторона вверх, другая вниз','Ручка управления отклоняет элероны в разные стороны. У опускающегося элерона подъёмная сила обычно возрастает.','Посмотри с хвоста. Какое крыло начнёт подниматься?','Разность подъёмных сил создаёт вращающий момент вокруг продольной оси. Чтобы выполнить согласованный разворот, нужен и руль направления.')
 ch('Закрылки','square',airfoil,[-.49,wy,.99],[-.18,wy,1.1],[-1,.35,.62],4.3,[flaps],'Почему перед посадкой выпускают закрылки?','Обе внутренние секции отклоняются вниз вместе. Меняется кривизна профиля.','Сравни движение с элеронами. Что происходит одновременно на обоих крыльях?','Выпуск обычно увеличивает подъёмную силу при том же угле и увеличивает сопротивление. Можно лететь медленнее. После опыта закрылки убираются.')
 ch('Двигатель','gear',motor,[.9,y+.22,.21],[.87,y+.13,0],[.35,.24,1],1.46,[rpm],'Четыре такта за два оборота','Рассмотри цилиндр, поршень, шатун и коленчатый вал. Жёлтая вспышка отмечает начало рабочего хода.','Поставь паузу и передвинь ползунок. За сколько оборотов повторится вспышка?','Впуск, сжатие, рабочий ход и выпуск. В разрезе показан один цилиндр. Движение замедлено в 60 раз, смена тактов упрощена.')
 ch('Винт','cycle',motor,[1.36,y,0],[1.22,y,0],[1,.28,.5],3.98,[rpm],'Куда винт толкает воздух?','Лопасти разгоняют воздух назад. На винт действует сила, направленная вперёд.','Поставь нулевые обороты и сравни поток.','Здесь винт посажен прямо на коленвал. Частота вращения у них одинаковая, а видимое движение замедлено.')
 ch('Кабина','wheel',cockpit,[.12,1.26,.32],[.185,1.069,0],[-.72,.51,1],1.69,[['roll','Ручка влево / вправо',[-20,20,5],'°'],['pitch','От себя / на себя',[-20,20,5],'°'],['yaw','Педали',[-25,25,5],'°']],'Ручка и педали','В этом самолёте пилот управляет ручкой. Движение вбок меняет крен, движение на себя поднимает нос. Педали поворачивают руль направления.','Потяни ручку на себя. Затем нажми правую педаль. Что изменилось в положении самолёта?','На других самолётах бывает штурвал. Здесь ручка связана с элеронами и рулём высоты. Для реакции самолёта нужен поток воздуха.')
 ch('Хвост','arrowLR',tail,[-2.48,1.59,0],[-2.18,1.28,0],[-.86,.42,.83],4.54,[pitch,yaw],'Тангаж и рыскание','Руль высоты изменяет наклон носа, руль направления поворачивает его влево и вправо.','Поверни камеру за хвост и посмотри, вокруг каких осей движутся рули.','Хвост находится далеко от центра масс. Даже небольшая сила на таком плече создаёт заметный момент.')
 ch('Баланс','target',body,[-1.02,1.15,.22],[-.32,1,0],[.18,.08,1],8.74,[['load','Груз 60 кг',['Впереди','В центре','В хвосте']]],'Где центр масс?','Перемещай жёлтый груз. Синий указатель показывает новое положение центра масс.','Переложи тот же груз в хвост. Меняется ли суммарная масса?','Остальные 540 кг имеют центр масс в нуле шкалы. Для расчёта умножаем массу груза на его смещение и делим на полную массу 600 кг.')
 ch('Шасси','wheel',gear,[.22,.19,.747],[.16,.42,.65],[.52,.23,1],1.88,[['brake','Покрытие',['Сухое','Мокрое']],['speed','Скорость касания',[18,45,3],' м/с']],'Сколько места нужно для остановки?','Сравни торможение с одной скорости на двух покрытиях.','Удвой скорость касания и сравни длины тормозного пути.','Модель с постоянным замедлением 4 или 2 м/с². Путь равен квадрату скорости, делённому на удвоенное замедление. Воздушный тормоз и время реакции не учитываем.')
 // Отдельный поперечный срез для наблюдения профиля без заслоняющего фюзеляжа.
 const sample=group(g,0,wy,1.34)
 mesh(sample,new T.ExtrudeGeometry(section,{depth:.33,bevelEnabled:false}),gold,0,0,-.165)
 const fixed=[body,motor,cockpit,gear,tail]
 m.details(1,[sample,[.62,0,.18],'Передняя кромка','Здесь поток разделяется на две части.'],[sample,[.24,.058,.18],'Профиль','Поперечное сечение симметричного крыла. Меняй угол между хордой и встречным потоком.'],[sample,[-.37,0,.18],'Задняя кромка','Потоки с верхней и нижней стороны сходят с тонкой кромки.'],[airfoil,[.34,wy,1.4],'Лонжерон','Главная продольная балка принимает изгибающую нагрузку.'],[airfoil,[-.14,wy,1.27],'Нервюра','Поперечная деталь задаёт форму профиля.'])
 m.details(2,...ailerons.map(([a,side])=>[a,[-.13,0,0],side>0?'Правый элерон':'Левый элерон','Когда задняя кромка идёт вниз, подъёмная сила на этом крыле обычно возрастает.']),[airfoil,[0,wy,0],'Ось крена','Самолёт наклоняется вокруг продольной оси, от носа к хвосту.'])
 m.details(3,[flap[1][0],[-.17,0,0],'Закрылок','Внутренняя секция меняет кривизну крыла.'],[airfoil,[-.38,wy,1.515],'Шарнир','Вокруг этой оси поворачивается закрылок.'],[ailerons[1][0],[-.1,0,-.45],'Элерон','Внешняя секция остаётся доступной для управления креном.'])
 m.details(4,[piston,[0,0,.092],'Поршень','Давление газов на рабочем ходе толкает поршень вниз.'],[conrod,[0,.081,0],'Шатун','Верхний конец качается у поршня, а нижний описывает окружность.'],[shaft,[.976,0,0],'Коленвал','Вынос шейки от оси вала превращает ход поршня во вращение.'],[valves[0],[],'Впуск','На впуске открывается путь свежей смеси.'],[valves[1],[],'Выпуск','Через выпускной клапан уходят отработавшие газы.'])
 m.details(5,[prop,[.16,0,0],'Кок','Обтекатель закрывает ступицу винта.'],[prop,[0,.58,0],'Лопасть','Лопасть работает как маленькое вращающееся крыло.'],[shaft,[1.227,0,0],'Привод','Крутящий момент от двигателя передаётся на ступицу.'])
 m.details(6,[stick,[0,.28,0],'Ручка','Влево и вправо работают элероны. Вперёд и назад работает руль высоты.'],[cockpit,[.328,1.17,.172],'Приборы','Верхний ряд показывает команды по крену, тангажу и направлению. Нижний ряд — условные шкалы.'],[cockpit,[-.12,1.16,.09],'Кресло','Ремни удерживают пилота при манёврах.'],[pedals[1],[0,.09,0],'Педали','Правая педаль идёт вперёд, левая возвращается. Руль направления поворачивается вправо.'])
 m.details(7,[rudder,[-.12,.52,0],'Руль направления','Пилот управляет им педалями.'],[elevator,[-.13,0,.63],'Руль высоты','При движении задней кромки вверх хвост обычно опускается.'],[tail,[-2.15,1.4,0],'Киль','Неподвижная часть вертикального оперения помогает сохранять курс.'])
 m.details(8,[weight,[],'Груз','Этот груз можно переставить, не меняя общую массу самолёта.'],[balance,[0,.575,0],'Центр масс','Указатель сдвигается к грузу на одну десятую его перемещения.'],[body,[-1.85,1,.1],'Хвостовая ферма','Связанные треугольники придают лёгкой конструкции жёсткость.'])
 m.details(9,[gear,[.22,.208,.799],'Ступица','Колесо вращается вокруг неподвижной оси.'],[gear,[.23,.408,.72],'Шина','Трение резины о покрытие позволяет тормозить.'],[gear,[.3,.46,.54],'Стойка','Передаёт нагрузку на фюзеляж.'])
 m.tick=(t,i)=>{
  const v=i===9?Math.max(18,Math.min(45,s.speed)):s.speed,F=.5*1.225*v*v*16*.08*s.alpha,W=600*9.81
  fixed.forEach(o=>o.visible=i!==1)
  if(i===6)motor.visible=gear.visible=false
  if(i===4)gear.visible=false
  airfoil.visible=i!==6&&i!==8&&(i!==1||!!s.cover)
  sample.visible=i===1&&!s.cover;sample.rotation.z=s.alpha*rad
  sideGlass.forEach(o=>o.visible=i!==6)
  const reveal=i===8||s.cover&&(i===1||!i)
  block.visible=i===4||!!reveal
  wingSkin.forEach(o=>o.visible=!reveal);ribs.forEach(o=>o.visible=!!reveal)
  panels.forEach(o=>o.visible=!reveal)
  covers.forEach(o=>o.visible=i!==4&&!reveal)
  rail.visible=i===8
  weight.visible=balance.visible=i===8
  fuselage.visible=i!==8&&i!==6;cradle.visible=i===8||!!reveal
  if(i===8){weight.position.y=1.034}
  weight.position.x=s.load<=1?.38*(1-s.load):-1.32*(s.load-1);balance.position.x=weight.position.x*.1
  if(i===8)cockpit.visible=false
  const angle=rotor*tau,phase=(angle/(2*tau))%1,stroke=Math.floor(phase*4)
  shaft.rotation.x=angle
  const z=.061*Math.sin(angle),h=.061*Math.cos(angle)
  conrod.position.set(.882,y+h,z);conrod.rotation.x=-Math.asin(z/.186)
  piston.position.y=y+h+Math.sqrt(.186**2-z*z)
  spark.visible=!!s.rpm&&phase>=.5&&phase<.54
  valves.forEach((o,j)=>o.position.y=y+.324-(stroke===j*3?.021*Math.sin(pi*4*phase)**2:0))
  for(const [o,a] of ailerons)o.rotation.z=rad*s.roll*a
  for(const [o] of flap)o.rotation.z=i===3?rad*s.flap*15:0
  elevator.rotation.z=-rad*s.pitch;rudder.rotation.y=s.yaw*rad
  stick.rotation.x=-s.roll*rad;stick.rotation.z=s.pitch*rad
  pedals.forEach((p,j)=>p.rotation.z=(j?-1:1)*s.yaw*rad*.72)
  indicators[0].rotation.x=-s.roll*rad*4
  indicators[1].rotation.x=s.pitch*rad*4
  indicators[2].rotation.x=s.yaw*rad*4
  const decel=s.brake?2:4,stop=v/decel,sec=t/12*stop,d=v*sec-decel*sec*sec/2
  springs.forEach((coil,j)=>{
   const drop=y+.324-valves[j].position.y
   coil.position.y=drop*.14/.033
   coil.scale.y=1-drop/.033
  })
  wheels.forEach(w=>w.rotation.z=i===9?-d/.208:0);rear.rotation.z=i===9?-d/.135:0
  lift(!i?Math.min(1.7,F/W*.84):i===1&&!s.cover?Math.min(.54,F/W*.3):0);gravity(!i?.84:0)
  drag(!i?Math.min(1,v*v/2400):0);thrust(!i||i===5?s.rpm/2400:0)
  wind(i===1&&!s.cover&&v,j=>{
   const x=1.74-((j/126+windTime)%1)*3.2
   const d=Math.exp(-((x-.12)**2)*6)
   return [x,wy+(j%2?1:-1)*(.083+.057*(j%7)+d*.088)-Math.tan(s.alpha*rad)*Math.max(0,-x),1.28+.021*(j%13)]
  })
  wash(i===5&&s.rpm,j=>[1.32-((rotor*3+j/84)%1)*2.1,y+.69*Math.cos(j*2.39),.69*Math.sin(j*2.39)])
  const aero='Подъёмная сила '+Math.round(F)+' Н · вес '+Math.round(W)+' Н. '+(F<W?'Для горизонтального полёта подъёма мало.':'Подъём не меньше веса.')
  return [[F<W?'Вес больше подъёма':'Подъём не меньше веса','Угол атаки '+s.alpha+'°','Крен · '+s.roll+'°','Закрылки · '+s.flap*15+'°',s.rpm?['Впуск','Сжатие','Рабочий ход','Выпуск'][stroke]:'Остановка','Воздух уходит назад','Ручка и педали','Две оси поворота','Центр масс','Торможение'][i],
   [aero,aero,'Левый элерон '+(-s.roll)+'°, правый '+s.roll+'°.','Обе секции отклонены на '+s.flap*15+'°.',s.rpm/120+' рабочих ходов в секунду в одном цилиндре. Показ замедлен в 60 раз.',s.rpm/60+' оборотов за секунду. На экране — в 60 раз медленнее.','Крен · команда '+s.roll+'°. Руль высоты '+s.pitch+'°. Педали · '+s.yaw+'°.','Руль высоты '+s.pitch+'°, руль направления '+s.yaw+'°.','Смещение центра масс '+(weight.position.x*10).toFixed(1)+' см. Знак минус означает смещение к хвосту.','До остановки '+(v*v/(2*decel)).toFixed(1)+' м за '+stop.toFixed(1)+' с. На шкале показан весь путь.'][i]]
 }
 return m
}
// Вкладка опытов использует сборку объектов из восьми уроков курса.
const trialNames=['Плотность','Планеры','Профиль','Центровка','Прочность','Тяга','Ракета','Метла']
function experiments(){
 const {SCENES,buildMaterials}=courseScenes(T,link,ring)
 const m=model({}),M=buildMaterials()
 let api,object,launch,slow=false,results,saveResult=false,previous=V(),follow
 const links=[[0,1],[2,1],[2,1],[2,8],[2,1],[2,5],[1,4],[2,8]]
 SCENES.forEach((sc,i)=>{
  const center=V(...sc.cam.target),diff=V(...sc.cam.pos).sub(center)
  if(i===6){center.set(0,.82,0);diff.set(.52,.21,1).setLength(2.7)}
  if(i===1||i===3){center.set(-.2,.62,0);diff.set(-.55,.52,1).setLength(2.36)}
  if(i===7){center.set(-.17,1.04,0);diff.set(.24,.27,1).setLength(2.6)}
  m.ch(trialNames[i],['thermo','arrowUp','wave','target','brick','cycle','rocket','wrench'][i],m.g,[],center.toArray(),diff.toArray(),diff.length()*1.14,[],sc.title,sc.sub,'',sc.note)
 })
 function button(parent,text,fn){
  const b=document.createElement('button');b.type='button';b.className='dk-b';b.textContent=text;b.onclick=fn;parent.append(b);return b
 }
 m.select=i=>{
  if(object)release(object)
  const sc=SCENES[i]
  object=group(m.g);api=sc.build(object,M)
  slow=false;saveResult=false;previous=V()
  api.reset()
  follow=[1,3,5,6,7].includes(i)?api.focus().clone():null
  panel.hidden=false;panel.replaceChildren()
  const selected=sc.groups.map(()=>0)
  function reset(){
   api.reset();saveResult=false;previous=V();home(true);play(true)
   selected.forEach((choice,k)=>api.set(k,choice))
  }
  sc.groups.forEach((group,k)=>{
   const div=document.createElement('div');div.className='dk-g'
   div.innerHTML='<div class="dk-l">'+group.label+'</div><div class="dk-o"></div>'
   group.chips.forEach((text,j)=>{
    const b=button(div.lastChild,text,()=>{
     selected[k]=j;reset()
     ;[...div.lastChild.children].forEach((el,n)=>el.classList.toggle('on',j===n))
    });b.classList.toggle('on',!j)
   })
   panel.append(div)
  })
  for(const a of api.actions||[])button(panel,a.label,()=>{a.run();play(true)})
  launch=button(panel,'Запустить',()=>{if(api.state()==='flying')return;previous=V();home(true);saveResult=true;play(true);api.play()})
  launch.className='dk-go'
  button(panel,'Сброс',reset)
  const rate=button(panel,'Замедлить',()=>{slow=!slow;rate.classList.toggle('on',slow);rate.textContent=slow?'Обычная скорость':'Замедлить'})
  highlight=document.createElement('p');highlight.className='dk-out';panel.append(highlight)
  id('Text').innerHTML='<h3>'+sc.title+'</h3><p class="lab-lead">'+(i===6?'Меняй долю воды и сравни высоту подъёма.':sc.sub)+'</p><ol></ol><details class="lab-acc"><summary>Объяснение</summary><div>'+sc.note+'<p>Показания получены в учебной модели. Сравнивай запуски при одинаковых условиях.</p></div></details><div class="lab-next"></div>'
  results=id('Text').querySelector('ol')
  button($('.lab-next'),'Следующий опыт →',()=>go(i+1))
  button($('.lab-next'),'К устройству · '+models[links[i][0]],()=>load(...links[i]))
  selected.forEach((choice,k)=>api.set(k,choice))
 }
 m.tick=(t,i,dt)=>{
  api.update(dt*(slow?.25:1))
  const state=api.state()
  if(follow&&!flight){
   const shift=api.focus().clone().sub(follow),delta=shift.clone().sub(previous)
   camera.position.add(delta);orbit.target.add(delta);previous=shift
  }
  const metric=state==='done'?api.metric?.():api.live?.()
  if(state==='done'&&saveResult&&metric){
   saveResult=false
   const li=document.createElement('li')
   li.textContent=[...panel.querySelectorAll('.dk-o .on')].map(b=>b.textContent).join(' · ')+' — '+metric
   results.prepend(li);if(results.children.length>3)results.lastChild.remove()
  }
  const text=state==='flying'?'Идёт опыт':state==='done'?'Ещё раз':api.playLabel||'Запустить'
  if(launch.textContent!==text)launch.textContent=text
  launch.disabled=state==='flying'
  return [trialNames[i]+' · '+(state==='flying'?(playing?'наблюдай':'пауза'):state==='done'?'результат':'готово'),metric||chapter.lead]
 }
 return m
}
resize();load(memory.mode||0);requestAnimationFrame(frame)

}

import {mergeGeometries} from '/vendor/addons/utils/BufferGeometryUtils.js'
function courseScenes(THREE,link,ring){
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = (seed) => { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const clamp = THREE.MathUtils.clamp;
const deg = THREE.MathUtils.degToRad;
// разброс результата, как у настоящего измерения: значение ± доля
const spread = (v, pct) => v * (1 + (Math.random() * 2 - 1) * pct);
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');
function tex(canvas, { srgb = true, rep = [1, 1], aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = aniso;
  return t;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r1, r2, h, mat, x, y, z, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
const sph = (r, mat, x, y, z, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .6 | 0)), mat, x, y, z);

/* ================= текстуры ================= */
function skyCanvas() {
  const w = 4096, h = 2048, c = cvs(w, h), g = c.getContext('2d'), r = rnd(101);
  const grd = g.createLinearGradient(0, 0, 0, h * .5);
  grd.addColorStop(0, '#2f6cb0');
  grd.addColorStop(.5, '#4b8ecb');
  grd.addColorStop(.76, '#6fa9d8');
  grd.addColorStop(.88, '#93c1e2');
  grd.addColorStop(.94, '#b6d5e6');
  grd.addColorStop(.975, '#dbe7e6');
  grd.addColorStop(1, '#f2e8d0');
  g.fillStyle = grd; g.fillRect(0, 0, w, h * .56);
  const sun = g.createRadialGradient(w * .82, h * .17, 10, w * .82, h * .17, w * .42);
  sun.addColorStop(0, 'rgba(255,250,232,.95)'); sun.addColorStop(.35, 'rgba(255,240,206,.45)'); sun.addColorStop(1, 'rgba(255,240,206,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h * .56);
  for (let k = 0; k < 26; k++) {
    const cx = r() * w, cy = h * (.40 + r() * .085), rad = 40 + r() * 95;
    for (let j = 0; j < 7; j++) {
      const x = cx + (r() - .5) * rad * 2.4, y = cy + (r() - .5) * rad * .5, rr = rad * (.45 + r() * .55);
      const grd2 = g.createRadialGradient(x, y, 0, x, y, rr);
      const a = .3 + r() * .45;
      grd2.addColorStop(0, `rgba(255,253,247,${a})`);
      grd2.addColorStop(.5, `rgba(253,250,242,${a * .6})`);
      grd2.addColorStop(1, 'rgba(253,250,242,0)');
      g.fillStyle = grd2; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    }
  }
  const haze = g.createLinearGradient(0, h * .488, 0, h * .5);
  haze.addColorStop(0, 'rgba(246,238,220,0)'); haze.addColorStop(1, 'rgba(246,238,220,.5)');
  g.fillStyle = haze; g.fillRect(0, h * .488, w, h * .012);
  const hill = (baseY, amp, col, seed) => {
    const rr = rnd(seed);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h * .56);
    for (let x = 0; x <= w; x += 16) {
      const y = baseY + Math.sin(x * .0021 + seed) * amp + Math.sin(x * .0072 + seed * 2) * amp * .5 + (rr() - .5) * 3;
      g.lineTo(x, y);
    }
    g.lineTo(w, h * .6); g.lineTo(0, h * .6); g.closePath(); g.fill();
  };
  hill(h * .494, 6, 'rgba(150,162,142,.9)', 3);
  const rr = rnd(17);
  for (let pass = 0; pass < 2; pass++) {
    const baseY = h * (.5 - pass * .004), col = pass ? 'rgba(72,90,64,.96)' : 'rgba(96,116,84,.85)';
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h * .58);
    for (let x = 0; x <= w; x += 6) {
      const hh = 2 + rr() * (pass ? 10 : 7);
      g.lineTo(x, baseY - hh);
    }
    g.lineTo(w, h * .58); g.lineTo(0, h * .58); g.closePath(); g.fill();
  }
  const gnd = g.createLinearGradient(0, h * .56, 0, h);
  gnd.addColorStop(0, '#8a9468'); gnd.addColorStop(.3, '#5d6b40'); gnd.addColorStop(1, '#3f4a2a');
  g.fillStyle = gnd; g.fillRect(0, h * .56, w, h * .44);
  return c;
}
function grassCanvas() {
  const s = 1024, c = cvs(s, s), g = c.getContext('2d'), r = rnd(7);
  g.fillStyle = '#5f7d38'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    const x = r() * s, y = r() * s, rad = 12 + r() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const k = r() > .5 ? '126,132,66' : '72,92,48';
    grd.addColorStop(0, `rgba(${k},${.05 + r() * .12})`); grd.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 26000; i++) {
    const x = r() * s, y = r() * s, len = 3 + r() * 11, a = -1.55 + (r() - .5) * .9;
    const t = r();
    g.strokeStyle = t > .82 ? `rgba(178,172,96,${.3 + r() * .4})` : t > .55 ? `rgba(108,134,58,${.3 + r() * .4})` : `rgba(60,84,38,${.25 + r() * .4})`;
    g.lineWidth = .8 + r() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  return c;
}
function grassBumpCanvas() {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(19);
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    g.strokeStyle = r() > .5 ? 'rgba(210,210,210,.5)' : 'rgba(50,50,50,.5)';
    g.lineWidth = 1;
    const x = r() * s, y = r() * s;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y + (r() - .5) * 4); g.stroke();
  }
  return c;
}
function stripCanvas() {
  const w = 1024, h = 256, c = cvs(w, h), g = c.getContext('2d'), r = rnd(23);
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(126,146,74,.75)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16000; i++) {
    const x = r() * w, y = r() * h, len = 2 + r() * 7, a = -1.55 + (r() - .5) * .8;
    const t = r();
    g.strokeStyle = t > .8 ? `rgba(186,190,112,${.3 + r() * .4})` : t > .5 ? `rgba(132,158,74,${.3 + r() * .4})` : `rgba(92,118,52,${.3 + r() * .4})`;
    g.lineWidth = .8 + r() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(160,176,96,${.03 + r() * .05})`; g.fillRect(r() * w, 0, 6 + r() * 30, h); }
  g.globalCompositeOperation = 'destination-in';
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(.22, 'rgba(0,0,0,1)');
  grd.addColorStop(.78, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function paperCanvasColored(base, dark, light) {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(29);
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2400; i++) {
    g.strokeStyle = r() > .45 ? dark : light;
    g.globalAlpha = .05 + r() * .1;
    g.lineWidth = .5 + r();
    const x = r() * s, y = r() * s, l = 3 + r() * 18, a = r() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 400; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1); }
  return c;
}
function tapeCanvas() {
  const w = 1024, h = 128, c = cvs(w, h), g = c.getContext('2d'), r = rnd(5);
  g.fillStyle = '#e9c53c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,246,190,${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 2 + r() * 14, 1); }
  g.fillStyle = 'rgba(120,92,20,.3)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  g.fillStyle = '#2a2118';
  for (let mm = 0; mm <= 1000; mm += 10) {
    const x = mm / 1000 * w;
    const big = mm % 100 === 0, mid = mm % 50 === 0;
    const hh = big ? h * .46 : mid ? h * .31 : h * .19;
    g.fillRect(x - (big ? 2.4 : 1.1), 5, big ? 4.8 : 2.2, hh);
    if (big && mm > 0) { g.font = '700 36px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(String(mm / 10), x, h * .47); }
  }
  g.font = '700 30px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('см', w * .05, h * .5);
  return c;
}
function woodCanvas() {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(37);
  g.fillStyle = '#b68a58'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 340; i++) {
    const y = r() * s, amp = 1 + r() * 3, f = .006 + r() * .02;
    g.strokeStyle = r() > .5 ? `rgba(80,52,26,${.1 + r() * .2})` : `rgba(214,178,126,${.08 + r() * .16})`;
    g.lineWidth = .6 + r() * 1.6;
    g.beginPath();
    for (let x = 0; x <= s; x += 8) g.lineTo(x, y + Math.sin(x * f) * amp);
    g.stroke();
  }
  return c;
}
function metalCanvas() {
  const s = 256, c = cvs(s, s), g = c.getContext('2d'), r = rnd(31);
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, '#d6dcdf'); grd.addColorStop(.4, '#9fa9af'); grd.addColorStop(.55, '#c9d1d5'); grd.addColorStop(1, '#828c92');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${r() > .5 ? '255,255,255' : '60,70,76'},${.03 + r() * .1})`; g.lineWidth = .6 + r(); const y = r() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + (r() - .5) * 5); g.stroke(); }
  return c;
}
function bladeCanvas() {
  const w = 128, h = 256, c = cvs(w, h), g = c.getContext('2d'), r = rnd(43);
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x0 = 20 + r() * (w - 40), hh = 90 + r() * 150, bend = (r() - .5) * 50;
    const grd = g.createLinearGradient(x0, h, x0 + bend, h - hh);
    grd.addColorStop(0, '#4c6a30'); grd.addColorStop(.55, '#7d9840'); grd.addColorStop(1, '#b3c069');
    g.strokeStyle = grd; g.lineWidth = 2 + r() * 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + bend * .4, h - hh * .55, x0 + bend, h - hh); g.stroke();
  }
  return c;
}
function sheetCanvas() {
  const w = 512, h = 384, c = cvs(w, h), g = c.getContext('2d'), r = rnd(13);
  g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(160,140,110,${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
  g.strokeStyle = 'rgba(90,120,150,.14)'; g.lineWidth = 1;
  for (let y = 62; y < h - 20; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(58,44,30,.7)'; g.lineWidth = 2.6; g.fillStyle = 'rgba(58,44,30,.05)';
  g.save(); g.translate(112, 96);
  g.beginPath(); g.moveTo(62, 0); g.lineTo(-24, 32); g.lineTo(-24, -32); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.save(); g.translate(300, 96);
  g.beginPath(); g.moveTo(56, 0); g.lineTo(-20, 27); g.lineTo(-20, -27); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-20, 27); g.lineTo(4, 27); g.lineTo(4, 5); g.stroke();
  g.beginPath(); g.moveTo(-20, -27); g.lineTo(4, -27); g.lineTo(4, -5); g.stroke();
  g.restore();
  g.fillStyle = 'rgba(58,44,30,.8)'; g.font = 'italic 20px "PT Serif", Georgia, serif';
  g.fillText('прямое', 214, 112); g.fillText('с загибом', 386, 112);
  return c;
}

/* ================= материалы ================= */
function buildMaterials() {
  return {
    grass: new THREE.MeshStandardMaterial({ map: tex(grassCanvas(), { rep: [120, 120] }), bumpMap: tex(grassBumpCanvas(), { srgb: false, rep: [120, 120] }), bumpScale: .06, roughness: .95, metalness: 0, envMapIntensity: .35 }),
    strip: new THREE.MeshStandardMaterial({ map: tex(stripCanvas()), transparent: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    wood: new THREE.MeshStandardMaterial({ map: tex(woodCanvas()), roughness: .72, metalness: .02, envMapIntensity: .5 }),
    woodDark: new THREE.MeshStandardMaterial({ map: tex(woodCanvas()), color: 0x9a7a56, roughness: .78, metalness: .02 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x8a3b22, roughness: .58, metalness: .03 }),
    metal: new THREE.MeshStandardMaterial({ map: tex(metalCanvas()), color: 0xdfe5e8, roughness: .34, metalness: .9, envMapIntensity: 1.1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa4aa, roughness: .35, metalness: .85, envMapIntensity: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c3236, roughness: .5, metalness: .4 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x6d747a, roughness: .42, metalness: .12 }),
    plasticLight: new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: .45, metalness: .1 }),
    tape: new THREE.MeshStandardMaterial({ map: tex(tapeCanvas(), { rep: [11, 1] }), roughness: .82, metalness: .02 }),
    blade: new THREE.MeshStandardMaterial({ map: tex(bladeCanvas()), alphaTest: .42, side: THREE.DoubleSide, roughness: .9, metalness: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdff0f2, roughness: .04, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 1.8 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x2f8ba6, roughness: .04, metalness: 0, transparent: true, opacity: .42, envMapIntensity: 1.4 }),
    egg: new THREE.MeshStandardMaterial({ color: 0xe4cfa4, roughness: .5, metalness: .02 }),
    paper: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#efe4cc', 'rgba(120,98,70,.5)', 'rgba(255,255,245,.5)')), roughness: .92, side: THREE.DoubleSide, envMapIntensity: .45 }),
    paperWhite: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#f6efdd', 'rgba(140,120,92,.35)', 'rgba(255,255,250,.5)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .4 }),
    cardboard: new THREE.MeshStandardMaterial({ color: 0xc9a878, roughness: .88, metalness: 0 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9a3a1b, roughness: .55, metalness: .05 }),
    green: new THREE.MeshStandardMaterial({ color: 0x3f6a3a, roughness: .6, metalness: .02 }),
    gliders: [
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#5f8cba', 'rgba(22,44,76,.55)', 'rgba(190,220,248,.5)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#4f7aa6', 'rgba(16,34,60,.6)', 'rgba(170,205,235,.45)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#3f6a3a', 'rgba(14,34,14,.7)', 'rgba(180,215,160,.4)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#355a32', 'rgba(10,26,10,.72)', 'rgba(160,200,140,.35)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#b4552f', 'rgba(70,24,10,.65)', 'rgba(255,190,150,.5)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#9c4526', 'rgba(60,18,6,.7)', 'rgba(240,170,130,.4)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
    ],
    flag: [0x9a3a1b, 0x3f6a32, 0x2f4a6a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, side: THREE.DoubleSide })),
  };
}

function buildTable(M, { w = 1.5, d = .9, h = .75 } = {}) {
  const g = new THREE.Group();
  const top = box(w, .06, d, M.wood, 0, h - .03, 0); g.add(top);
  for(const sign of [-1,1]){
    g.add(box(w,.009,.005,M.woodDark,0,h-.039,sign*d/2))
    for(const x of [-w/2+.065,w/2-.065]){
      g.add(box(.052,.043,.005,M.metal,x,h-.03,sign*(d/2+.004)))
      for(const u of [-1,1])g.add(sph(.004,M.dark,x+.014*u,h-.03,sign*(d/2+.007),8))
    }
  }
  for (const [x, z] of [[-w / 2 + .08, -d / 2 + .08], [w / 2 - .08, -d / 2 + .08], [-w / 2 + .08, d / 2 - .08], [w / 2 - .08, d / 2 - .08]]) {
    g.add(box(.07, h - .06, .07, M.woodDark, x, (h - .06) / 2, z));
  }
  for (const z of [-d / 2 + .08, d / 2 - .08]) g.add(box(w - .18, .09, .04, M.woodDark, 0, h - .12, z));
  return g;
}
function buildTape(M, x0, len, z) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(len, .065, 200, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin(x * 2.4) * .002 + Math.sin(x * 8.1) * .001);
  }
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.tape);
  m.position.set(x0 + len / 2, .012, z); m.receiveShadow = true; g.add(m);
  g.add(box(.016, .012, .08, M.metal, x0 + .004, .016, z));
  return g;
}
function buildFlag(M, x, z, mat) {
  const g = new THREE.Group();
  g.add(cyl(.002, .0024, .12, M.woodDark, 0, .06, 0, 6));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(.06, .034), mat);
  flag.position.set(.032, .1, 0); flag.castShadow = true; g.add(flag);
  g.position.set(x, 0, z); g.rotation.y = -.35;
  return g;
}
function buildLauncher(M) {
  const g = new THREE.Group();
  const post = (x, h, y) => {
    g.add(box(.06, h, .06, M.woodDark, x, h / 2, 0));
    g.add(box(.18, .04, .18, M.woodDark, x, .02, 0));
  };
  post(-.16, .5); post(.72, .56);
  const ramp = box(1.08, .02, .11, M.wood, .28, .545, 0); ramp.rotation.z = .07; g.add(ramp);
  for (const z of [-.062, .062]) {
    const rail = box(1.08, .025, .012, M.woodDark, .28, .566, z); rail.rotation.z = .07; g.add(rail);
  }
  const wedge = box(.2, .012, .1, M.wood, .78, .57, 0); wedge.rotation.z = .16; g.add(wedge);
  const hook = cyl(.008, .008, .18, M.metal, .78, .585, 0, 8); hook.rotation.x = Math.PI / 2; g.add(hook);
  const car = new THREE.Group();
  car.add(box(.1, .04, .1, M.wood, 0, 0, 0));
  for(const side of [-1,1]){
    for(const x of [-.031,.031]){
      const axle=cyl(.012,.012,.007,M.metal,x,0,.051*side,16)
      axle.rotation.x=Math.PI/2;car.add(axle)
    }
    for(let n=0;n<12;n++){
      const x=-.22+.087*n
      g.add(sph(.0045,M.metal,x,.566+(x-.28)*.07,side*.062,8))
    }
  }
  car.add(cyl(.007, .007, .05, M.metal, -.03, .035, 0, 8));
  car.position.set(-.18, .592, 0);
  g.add(car);
  const bands = [-.055, .055].map((z) => { const b = cyl(.009, .009, 1, M.rubber, 0, 0, 0, 6); g.add(b); return { mesh: b, z }; });
  const trigger = cyl(.006, .006, .14, M.red, -.3, .67, .09, 8); trigger.rotation.x = .55; g.add(trigger);
  g.add(cyl(.012, .014, .09, M.woodDark, -.34, .7, .1, 8));
  return { group: g, car, bands, link() {
    const cx = car.position.x;
    for (const band of bands) {
      const ax = .77, ay = .6, az = 0, bx2 = cx - .02, by = .615, bz = band.z * 1.3;
      const dx = bx2 - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || .01;
      band.mesh.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
      band.mesh.scale.set(1, len, 1);
      band.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    }
  } };
}
function buildFan(M, { up = true } = {}) {
  const g = new THREE.Group();
  const base = cyl(.12, .14, .05, M.plastic, 0, .025, 0, 24); g.add(base);
  const stem = cyl(.02, .026, .18, M.steel, 0, .12, 0, 12); g.add(stem);
  g.add(cyl(.033,.021,.047,M.steel,0,.224,0,20))
  g.add(cyl(.049,.04,.05,M.dark,0,.262,0,20))
  const hub = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .013, 8, 36), M.metal); ring.castShadow = true; hub.add(ring);
  for(const side of [-1,1]){
    for(const r of [.06,.12,.17,.2]){
      const guard=new THREE.Mesh(new THREE.TorusGeometry(r,.0025,6,40),M.steel)
      guard.position.z=side*.056;hub.add(guard)
    }
    for(let k=0;k<12;k++){
      const x=Math.cos(k*Math.PI/6)*.2,y=Math.sin(k*Math.PI/6)*.2
      link(hub,0x777777,[0,0,.056*side],[x,y,.056*side],.002)
      link(hub,0x777777,[x,y,0],[x,y,.056*side],.002)
    }
  }
  const blades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const b = box(.02, .13, .07, M.plasticLight, 0, .055, 0);
    b.rotation.y = .3; b.rotation.z = i * Math.PI / 2;
    const wrap = new THREE.Group(); wrap.rotation.z = i * Math.PI / 2; wrap.add(box(.16,.06,.012,M.plasticLight,.081,0,0));
    wrap.children[0].rotation.x = .35; blades.add(wrap);
  }
  hub.add(blades);
  const cap=cyl(.035,.035,.085,M.red,0,0,0,24)
  cap.rotation.x=Math.PI/2;blades.add(cap)
  hub.position.set(0, .3, 0);
  if (up) hub.rotation.x = -Math.PI / 2;
  g.add(hub);
  g.userData.blades = blades;
  return g;
}
function buildHairdryer(M) {
  const g = new THREE.Group();
  const body = cyl(.055, .05, .19, M.plastic, 0, .09, 0, 20); body.rotation.x = Math.PI / 2; g.add(body);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .07, 18), M.plastic); nozzle.rotation.x = -Math.PI / 2; nozzle.position.set(0, .16, 0); nozzle.castShadow = true; g.add(nozzle);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(.032, 18), M.dark); grill.rotation.x = -Math.PI / 2; grill.position.set(0, .2, 0); g.add(grill);
  for(const r of [.012,.022,.031])ring(g,0x959494,0,.202,0,r,.0015).rotation.x=Math.PI/2
  for(const z of [-.088,.083])ring(g,0xde9f36,0,.09,z,.054,.003)
  g.add(box(.043,.024,.064,M.plastic,0,.058,.11))
  g.add(box(.024,.012,.028,M.red,0,.076,.14))
  g.add(box(.045, .1, .05, M.plastic, 0, .02, .14));
  return g;
}
function airfoilShape(chord, thick, camber) {
  const s = new THREE.Shape();
  s.moveTo(-chord / 2, 0);
  s.bezierCurveTo(-chord / 3, thick, chord / 3, thick, chord / 2, 0);
  s.bezierCurveTo(chord / 3, -thick * camber * 4, -chord / 3, -thick * camber * 4, -chord / 2, 0);
  return s;
}
function buildProfile(M, kind) {
  const g = new THREE.Group();
  const shape = kind === 0 ? new THREE.Shape([new THREE.Vector2(-.22, 0), new THREE.Vector2(.22, 0), new THREE.Vector2(.22, .03), new THREE.Vector2(-.22, .03)])
    : kind === 1 ? airfoilShape(.45, .075, .55) : airfoilShape(.45, .11, .02);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .18, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 });
  geo.translate(0, 0, -.09); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, M.paperWhite); m.castShadow = true; m.receiveShadow = true; g.add(m);
  return g;
}
// подвес с грузиками: тросики, поддон и стопка плит, которые добавляются по одной
function buildWeightHanger(M, max, { cable = .045, plate = [.1, .01, .08] } = {}) {
  const g = new THREE.Group();
  const [pw, ph, pd] = plate;
  for (const dz of [-pd * .32, pd * .32]) g.add(cyl(.0012, .0012, cable, M.steel, 0, -cable / 2, dz, 4));
  g.add(box(pw * 1.12, .008, pd * 1.12, M.metal, 0, -cable - .004, 0));
  const plates = [];
  for (let i = 0; i < max; i++) {
    const k = i % 2 ? .92 : 1;
    const p = box(pw * k, ph, pd * k, i % 2 ? M.metal : M.dark, 0, -cable - .008 - ph / 2 - i * (ph + .0015), 0);
    p.visible = false; g.add(p); plates.push(p);
  }
  g.userData.setCount = (n) => plates.forEach((p, i) => { p.visible = i < n; });
  return g;
}
function buildRocket(M, waterFrac) {
  const g = new THREE.Group();
  const body = cyl(.048, .048, .3, M.glass, 0, .15, 0, 22); g.add(body);
  const water = cyl(.045, .045, .3 * waterFrac, M.water, 0, .04 + .3 * waterFrac / 2, 0, 22); g.add(water);
  g.add(cyl(.048, .048, .1, M.dark, 0, .32, 0, 22));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.048, .12, 20), M.red); nose.position.y = .42; nose.castShadow = true; g.add(nose);
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(.11, .14), M.red);
    const a = i / 3 * Math.PI * 2;
    fin.position.set(Math.cos(a) * .06, .08, Math.sin(a) * .06);
    fin.rotation.y = -a; fin.rotation.z = Math.PI / 2; fin.castShadow = true; g.add(fin);
  }
  g.userData.water = water;
  for(const y of [.022,.255,.347]) {
    const lip=new THREE.Mesh(new THREE.TorusGeometry(.049,.004,8,36),M.metal);
    lip.rotation.x=Math.PI/2;lip.position.y=y;g.add(lip);
  }
  const jet=new THREE.Group();g.add(jet);jet.visible=false;
  for(let i=0;i<32;i++){
    const drop=sph(.008,M.water,0,0,0,8);jet.add(drop)
  }
  g.userData.jet=jet;
  for(let j=0;j<10;j++)g.add(box(j%3?.009:.021,.002,.003,M.dark,0,.046+.021*j,.049))
  g.add(cyl(.024,.014,.032,M.metal,0,-.012,0,20))
  return g;
}
function buildBroom(M) {
  const g = new THREE.Group();
  const stick = cyl(.022, .026, 1.05, M.wood, 0, 0, 0, 12);
  stick.rotation.z = Math.PI / 2; stick.position.set(0, .03, 0); g.add(stick);
  const brush = new THREE.Mesh(new THREE.ConeGeometry(.075, .3, 16), M.cardboard);
  brush.rotation.z = -Math.PI / 2; brush.position.set(-.69, .03, 0); brush.castShadow = true; brush.receiveShadow = true; g.add(brush);
  const binding = cyl(.045, .05, .07, M.rubber, -.5, .03, 0, 12);
  binding.rotation.z = Math.PI / 2; g.add(binding);
  for(let i=0;i<34;i++){
    const a=2*Math.PI*i/34,r=.084+.006*(i%4);
    link(g,i%3?0xab5b26:0xe9a657,[-.5,.03,0],[-.83-.01*(i%3),.03+r*Math.sin(a),r*Math.cos(a)],.006);
  }
  for(const x of [-.54,-.58])ring(g,0xebad47,x,.03,0,.041,.008).rotation.y=Math.PI/2;
  for(let j=0;j<8;j++)ring(g,0x70381a,.36+.019*j,.03,0,.023,.003).rotation.y=Math.PI/2
  for(const x of [-.44,.32,.51])ring(g,0xe8a632,x,.03,0,.026,.004).rotation.y=Math.PI/2
  return g;
}

/* ================= модель самолёта с резиномотором ================= */
// Нос смотрит в +x: фюзеляж, кабина, крыло, хвостовое оперение, винт и шасси. Низ модели — на y = 0.
function buildAirplane(M) {
  const g = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .16, metalness: .3, envMapIntensity: 1.2 });
  const part = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  // фюзеляж: середина, носовая часть, хвостовая
  const body = part(new THREE.CylinderGeometry(.042, .042, .4, 18), M.red);
  body.rotation.z = -Math.PI / 2; body.position.set(-.02, .052, 0); g.add(body);
  const nose = part(new THREE.CylinderGeometry(.028, .042, .1, 18), M.red);
  nose.rotation.z = -Math.PI / 2; nose.position.set(.23, .052, 0); g.add(nose);
  const tail = part(new THREE.CylinderGeometry(.042, .014, .2, 16), M.red);
  tail.rotation.z = -Math.PI / 2; tail.position.set(-.32, .052, 0); g.add(tail);
  // белая полоса по борту
  for (const z of [-.0305, .0305]) {
    const stripe = part(new THREE.BoxGeometry(.36, .009, .002), M.paperWhite);
    stripe.position.set(-.02, .052, z); g.add(stripe);
  }
  // кабина
  const canopy = part(new THREE.SphereGeometry(.05, 20, 12, 0, 6.283, 0, Math.PI / 2), glass);
  canopy.scale.set(1.8, .8, 1); canopy.position.set(.08, .078, 0); g.add(canopy);
  for(const x of [.185,.215,.252])ring(g,0xe2c192,x,.052,0,.042-(x-.18)*.14,.002).rotation.y=Math.PI/2
  for(const side of [-1,1])for(let n=0;n<7;n++)g.add(sph(.0025,M.metal,.16-.041*n,.052,.042*side,8))
  // крыло: сужается к концам, передняя кромка со стреловидностью
  const wingGeo = new THREE.ExtrudeGeometry(new THREE.Shape([
    V(.11, 0), V(.02, .4), V(-.045, .4), V(-.07, 0), V(-.045, -.4), V(.02, -.4),
  ]), { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 });
  wingGeo.translate(0, 0, -.008); wingGeo.rotateX(-Math.PI / 2);
  const wing = part(wingGeo, M.paperWhite); wing.position.set(0, .058, 0); g.add(wing);
  // стабилизатор
  const tpGeo = new THREE.ExtrudeGeometry(new THREE.Shape([
    V(.07, 0), V(.03, .13), V(-.03, .13), V(-.05, 0), V(-.03, -.13), V(.03, -.13),
  ]), { depth: .012, bevelEnabled: false });
  tpGeo.translate(0, 0, -.006); tpGeo.rotateX(-Math.PI / 2);
  const tp = part(tpGeo, M.paperWhite); tp.position.set(-.35, .062, 0); g.add(tp);
  // киль
  const finGeo = new THREE.ExtrudeGeometry(new THREE.Shape([V(.07, 0), V(.0, .15), V(-.08, .15), V(-.11, 0)]), { depth: .012, bevelEnabled: false });
  finGeo.translate(0, 0, -.006);
  const fin = part(finGeo, M.red); fin.position.set(-.36, .05, 0); g.add(fin);
  // винт
  const prop = new THREE.Group(); prop.position.set(.283, .052, 0); g.add(prop);
  for (let i = 0; i < 2; i++) {
    const blade = part(new THREE.BoxGeometry(.014, .13, .03), M.dark);
    blade.position.y = i ? -.055 : .055;
    blade.rotation.z = i ? .3 : -.3;
    prop.add(blade);
  }
  const spinner = part(new THREE.ConeGeometry(.022, .06, 14), M.metal);
  spinner.rotation.z = -Math.PI / 2; spinner.position.set(.03, 0, 0); prop.add(spinner);
  // шасси и костыль
  for (const z of [-.093, .093]) {
    const strut = part(new THREE.CylinderGeometry(.006, .006, .05, 8), M.steel);
    strut.position.set(.06, .03, z * .8); strut.rotation.x = z > 0 ? -.3 : .3; g.add(strut);
    const wheel = part(new THREE.CylinderGeometry(.023, .023, .016, 16), M.dark);
    wheel.rotation.x = Math.PI / 2; wheel.position.set(.06, .023, z); g.add(wheel);
  }
  const skid = part(new THREE.CylinderGeometry(.005, .005, .05, 6), M.steel);
  skid.rotation.z = .5; skid.position.set(-.4, .022, 0); g.add(skid);
  g.userData.prop = prop;
  return g;
}

/* ================= планеры ================= */
function surf(pts, tris, mat) {
  const pos = [], uv = [], idx = [];
  pts.forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push(.5 + p[2] * 1.6, .5 + p[0] * 1.6); });
  tris.forEach((t) => idx.push(t[0], t[1], t[2]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function gliderBase(build, scale = 1) {
  const g = new THREE.Group();
  build(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(scale);
  return g;
}
function wingPanel(P, { x0 = .3, x1 = -.24, span = .22, dih = .07, camber = .012, seg = 9, side = 1 } = {}) {
  const pos = [], uv = [], idx = [];
  const chord = x0 - x1;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    for (let j = 0; j <= seg; j++) {
      const v = j / seg;
      const vv = v * Math.pow(u, .92);
      pos.push(x0 - chord * u, .026 + dih * vv * vv + camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * .85 * vv), side * span * vv);
      uv.push(u, v);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, P.top); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function keel(P, x0, x1, depth) { return surf([[x0, .02, 0], [x1, .016, 0], [x1 + .04, -depth, 0]], [[0, 1, 2]], P.under); }
function stripe(P, len, x0, w = .012) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, .007, w), P.under);
  m.position.set(x0 + len / 2, .031, 0); m.castShadow = true; return m;
}
function gliderStraight(P) {
  return gliderBase((g) => {
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: .235, dih: .1, camber: .018, side: 1 }));
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: .235, dih: .1, camber: .018, side: -1 }));
    g.add(keel(P, .12, -.24, .055));
    g.add(stripe(P, .52, -.24));
    g.add(surf([[.31, .028, 0], [.12, .034, .034], [.1, .03, -.03]], [[0, 1, 2]], P.under));
  }, .88);
}
function gliderFolded(P) {
  return gliderBase((g) => {
    const SPAN0 = .12, SPAN1 = .235, DIH = .096;
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: SPAN0, dih: .02, camber: .012, side: 1 }));
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: SPAN0, dih: .02, camber: .012, side: -1 }));
    for (const side of [-1, 1]) {
      const leX = .3 - .56 * (SPAN0 / SPAN1);
      g.add(surf([[leX, .032, side * SPAN0], [-.26, .028, side * SPAN0], [-.26, .028 + DIH, side * SPAN1]], [[0, 1, 2]], P.top));
      g.add(surf([[leX, .026, side * SPAN0], [-.26, .022, side * SPAN0], [-.26, .022 + DIH, side * SPAN1]], [[0, 2, 1]], P.under));
    }
    g.add(keel(P, .12, -.24, .05));
    g.add(stripe(P, .52, -.24));
    g.add(surf([[.31, .028, 0], [.12, .034, .032], [.1, .03, -.028]], [[0, 1, 2]], P.under));
    g.add(surf([[-.2, .026, 0], [-.27, .024, 0], [-.25, .1, 0]], [[0, 1, 2]], P.under));
  }, .9);
}
function gliderBig(P) {
  return gliderBase((g) => {
    const h = .29, y = .04;
    const geo = new THREE.PlaneGeometry(h * 2, .46, 10, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), yy = pos.getY(i);
      pos.setZ(i, Math.cos(x / h * Math.PI / 2) * .01 + Math.cos(yy / .46 * Math.PI) * .006);
    }
    geo.computeVertexNormals();
    const wing = new THREE.Mesh(geo, P.top); wing.rotation.x = -Math.PI / 2; wing.position.set(-.06, y, 0); wing.castShadow = true; g.add(wing);
    const pod = box(.5, .055, .075, P.under, -.08, .012, 0); g.add(pod);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.042, .13, 6), P.under);
    nose.rotation.z = -Math.PI / 2; nose.position.set(.23, .012, 0); nose.castShadow = true; g.add(nose);
  }, .92);
}

/* ================= сцены ================= */
const SCENES = [
{
  key: 'buoy', title: 'Легче воздуха: плотность и температура',
  sub: 'Опусти яйцо в пресную и солёную воду, подержи бумажный купол над феном.',
  note: 'Солёная вода плотнее пресной, тёплый воздух легче холодного — поэтому в солёной воде яйцо всплывает, а над тёплым воздухом купол поднимается.',
  cam: { pos: [-.72, .96, 1.32], target: [0, .88, .02] },
  groups: [{ label: 'Вода', chips: ['Пресная', 'Солёная'] }, { label: 'Воздух', chips: ['Холодный', 'Тёплый'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.15, d: .72, h: .75 }));
    const jar = cyl(.078, .074, .24, M.glass, -.34, .87, .06, 26); root.add(jar);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.078, .005, 8, 30), M.glass); rim.rotation.x = Math.PI / 2; rim.position.set(-.34, .99, .06); root.add(rim);
    root.add(cyl(.069, .069, .18, M.water, -.34, .84, .06, 26));
    const egg = sph(.033, M.egg, -.34, .9, .06, 22); egg.scale.set(1, 1.22, 1); root.add(egg);
    root.add(cyl(.024, .028, .09, M.paperWhite, -.52, .795, .16, 14));
    root.add(cyl(.026, .026, .014, M.metal, -.52, .845, .16, 14));
    const dryer = buildHairdryer(M); dryer.position.set(.3, .75, -.06); root.add(dryer);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 8, 30), M.woodDark);
    ring.rotation.x = Math.PI / 2; ring.position.set(.3, .83, -.06); ring.castShadow = true; root.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16, 0, 6.283, 0, Math.PI / 2), M.paperWhite);
    dome.castShadow = true; dome.position.set(.3, 1.02, -.06); root.add(dome);
    let water = 0, air = 0, playing = false, done = false;
    const eggTarget = () => (water ? .925 : .812);
    const domeTarget = () => (air ? 1.3 : 1.02);
    const api = {
      play() { playing = true; done = false; },
      reset() { playing = false; done = false; egg.position.y = .9; dome.position.y = 1.02; dome.position.x = .3; },
      set(g, i) { if (g === 0) water = i; else air = i; },
      update(dt) {
        const k = Math.min(1, dt * 3.2);
        egg.position.y += (eggTarget() - egg.position.y) * k;
        const dy = domeTarget() - dome.position.y;
        dome.position.y += dy * k;
        dome.position.x = .3 + (air ? Math.sin(performance.now() / 700) * .012 : 0);
        dome.rotation.z = air ? Math.sin(performance.now() / 900) * .05 : 0;
        if (playing && Math.abs(dy) < .01 && Math.abs(egg.position.y - eggTarget()) < .005) { playing = false; done = true; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(-.2, .92, .05); },
      metric() { return 'яйцо: ' + (water ? 'всплыло' : 'тонет') + ' · купол: ' + (air ? 'поднялся' : 'лежит'); },
    };
    return api;
  },
},
{
  key: 'wings', title: 'Форма крыла и дальность планера',
  sub: 'Три планера с разной формой крыла стартуют с одной высоты. Сравни дальность.',
  note: 'Прямое крыло летит ровно, с загнутыми вверх законцовками — дальше всех, большая площадь тормозит и садится раньше. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.45, .8, 1.95], target: [1.95, .6, .15] },
  groups: [{ label: 'Крыло', chips: ['Прямое крыло', 'С загибом', 'Большая площадь'] }],
  build(root, M) {
    const launcher = buildLauncher(M); root.add(launcher.group);
    const specs = [
      { make: gliderStraight, dist: 5.6, dur: 2.6, rise: .3 },
      { make: gliderFolded, dist: 7.8, dur: 3.0, rise: .34 },
      { make: gliderBig, dist: 4.9, dur: 2.5, rise: .26 },
    ];
    const START = { x: -.2, y: .625, z: 0 };
    const models = specs.map((s, i) => {
      const g = s.make(M.gliders[i]); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); root.add(g); return g;
    });
    const flags = [];
    root.add(buildTape(M, .5, 11, .12));
    const sheetMat = new THREE.MeshStandardMaterial({ map: tex(sheetCanvas()), roughness: .95, side: THREE.DoubleSide });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.34, .25), sheetMat);
    sheet.rotation.set(-Math.PI / 2, 0, -.42); sheet.position.set(-.55, .014, -.35); sheet.receiveShadow = true; root.add(sheet);
    let sel = 0, playing = false, done = false, t = 0, launched = false, run = specs[0].dist;
    const api = {
      play() { if (playing) return; playing = true; done = false; t = 0; launched = false; run = spread(specs[sel].dist, .04); models.forEach((m, i) => { m.visible = i === sel; m.position.set(START.x, START.y, START.z); m.rotation.set(0, -.12, 0); }); launcher.car.position.x = -.18; },
      reset() { playing = false; done = false; t = 0; launched = false; models.forEach((m) => { m.position.set(START.x, START.y, START.z); m.rotation.set(0, -.12, 0); }); launcher.car.position.x = -.18; flags.splice(0).forEach((f) => root.remove(f)); },
      set(g, i) { sel = i; models.forEach((m, j) => { m.visible = j === i; }); },
      update(dt) {
        launcher.link();
        if (!playing) { models.forEach((m, i) => { m.visible = i === sel; }); return {}; }
        const s = specs[sel], it = models[sel];
        t += dt;
        if (!launched) {
          const k = Math.min(1, t / .28), e = 1 - Math.pow(1 - k, 3);
          launcher.car.position.x = -.18 + .88 * e;
          it.position.set(START.x + .88 * e, START.y, START.z);
          it.rotation.z = .06 * e;
          if (k >= 1) { launched = true; t = 0; }
          return { follow: .88 * e * .2 };
        }
        const q = Math.min(1, t / s.dur);
        const x = START.x + .88 + run * q;
        const y = Math.max(.06, .625 - .56 * Math.pow(q, .9) + s.rise * Math.sin(Math.PI * q) * (1 - q * .3));
        it.position.set(x, y, .06 * q * q);
        it.rotation.z = (q < .3 ? .12 * (1 - q / .3) : -.14 * (q - .3));
        it.rotation.y = -.12 + Math.sin(q * 6.5) * .05;
        if (q >= 1) {
          playing = false; done = true;
          it.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, (x - START.x - .88)) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return models[sel].position; },
      metric() { return 'дальность ≈ ' + Math.round(run * 100) + ' см'; },
    };
    models.forEach((m, i) => { m.visible = i === 0; });
    return api;
  },
},
{
  key: 'lift', title: 'Профиль крыла и подъёмная сила',
  sub: 'Подвешивай грузики к крылу над вентилятором и добавляй их до отрыва.',
  note: 'Плоская пластина почти не держит, дуга даёт больше подъёмной силы, симметричный профиль — ещё больше при том же потоке. Грузики висят на подвесе: сколько крыло удержало, столько и записываем в таблицу. Предел у каждого запуска свой, с небольшим разбросом — как на настоящих весах.',
  cam: { pos: [-.78, 1.2, 1.32], target: [-.09, 1.26, 0] },
  groups: [{ label: 'Профиль', chips: ['Плоская пластина', 'Дуга', 'Симметричный'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.1, d: .72, h: .75 }));
    const fan = buildFan(M); fan.position.set(-.1, .75, .02); root.add(fan);
    const blades = fan.userData.blades;
    // стойка с коромыслом
    const post = box(.05, .8, .05, M.woodDark, -.52, 1.15, -.02); root.add(post);
    const arm = box(.62, .04, .04, M.woodDark, -.24, 1.55, -.02); root.add(arm);
    const BASE_Y = 1.36, WIRE_TOP = 1.53, WIRE_LEN = .12;
    const wires = [-.1, .1].map((dx) => cyl(.0025, .0025, WIRE_LEN, M.steel, -.1 + dx, WIRE_TOP - WIRE_LEN / 2, -.02, 4));
    wires.forEach((w) => root.add(w));
  for(const x of [-.2,0]){
    root.add(box(.029,.049,.048,M.metal,x,1.55,-.02))
    root.add(sph(.006,M.dark,x,1.55,.006,8))
  }
  link(root,0x966134,[-.517,1.39,-.02],[-.377,1.54,-.02],.011)
    const rig = new THREE.Group(); rig.position.set(-.1, BASE_Y, .02); root.add(rig);
  for(const x of [-.1,.1]){
    rig.add(box(.018,.012,.102,M.metal,x,.009,-.015))
    rig.add(cyl(.009,.009,.023,M.dark,x,.016,-.04,12))
  }
    const profiles = [0, 1, 2].map((k) => { const p = buildProfile(M, k); rig.add(p); p.visible = k === 0; return p; });
    const hanger = buildWeightHanger(M, 8, { cable: .04, plate: [.1, .01, .09] });
    hanger.position.set(0, -.09, 0); rig.add(hanger);
    rig.add(box(.03, .022, .045, M.dark, 0, -.076, 0)); // зажим, из которого висит подвес
    const CAP = [50, 110, 150]; // сколько граммов держит профиль, г
    const UNIT = 20, MAXW = 8;
    let sel = 0, count = 0, mass = 0, playing = false, done = false, t = 0, cap = CAP[0], held = true;
    const stretchWires = () => {
      for (const w of wires) {
        const len = Math.max(.02, WIRE_TOP - rig.position.y);
        w.scale.y = len / WIRE_LEN; w.position.y = WIRE_TOP - len / 2;
      }
    };
    const applyLoad = (n) => { count = clamp(n, 0, MAXW); mass = count * UNIT; hanger.userData.setCount(count); playing = false; done = false; t = 0; };
    const api = {
      add() { if (count < MAXW) applyLoad(count + 1); },
      drop() { if (count > 0) applyLoad(count - 1); },
      setLoad(n) { applyLoad(n); },
      set(g, i) { sel = i; profiles.forEach((p, k) => { p.visible = k === i; }); done = false; },
      // каждый запуск даёт свой предел: крыло «дышит» в потоке, как настоящие весы
      play() { playing = true; done = false; t = 0; cap = spread(CAP[sel], .05); held = mass <= cap; },
      reset() { count = 0; mass = 0; hanger.userData.setCount(0); playing = false; done = false; t = 0; rig.position.y = BASE_Y; stretchWires(); },
      update(dt) {
        blades.rotation.z += dt * (playing ? 26 : 0);
        if (playing) {
          t += dt;
          const q = Math.min(1, t / 1.1), e = 1 - Math.pow(1 - q, 3);
          const rise = .025 + .05 * Math.max(0, 1 - mass / Math.max(1, cap));
          rig.position.y = held ? BASE_Y + rise * e : BASE_Y - .03 * e;
          if (q >= 1) { playing = false; done = true; }
        } else if (!done) {
          rig.position.y += (BASE_Y - count * .0011 - rig.position.y) * Math.min(1, dt * 4);
        }
        stretchWires();
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(-.1, 1.18, .02); },
      metric() { return held ? 'удержал ' + mass + ' г · предел ≈ ' + Math.round(cap) + ' г' : 'сорвалось: ' + mass + ' г · предел ≈ ' + Math.round(cap) + ' г'; },
      live() { return count ? 'груз на подвесе: ' + mass + ' г (' + count + ' × ' + UNIT + ' г)' : 'подвесьте грузик: «＋ Груз 20 г»'; },
      actions: [{ label: '＋ Груз 20 г', run: () => api.add() }, { label: '− Груз', run: () => api.drop() }],
      playLabel: '▶ Включить вентилятор',
    };
    return api;
  },
},
{
  key: 'cg', title: 'Центр тяжести и управление',
  sub: 'Одна модель, три центровки: груз у носа, посередине и у хвоста.',
  note: 'Груз впереди — нос клюёт вниз. Груз посередине — ровный планирующий полёт. Груз сзади — хвост опускается и планер срывается. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.0, 1.0, 1.5], target: [.45, 1.0, 0] },
  groups: [{ label: 'Груз', chips: ['У носа', 'Посередине', 'У хвоста'] }],
  build(root, M) {
    const launcher = buildLauncher(M); root.add(launcher.group);
    const g = gliderStraight(M.gliders[0]); g.rotation.set(0, -.12, 0); root.add(g);
    const clip = box(.03, .03, .045, M.red, 0, .05, 0); g.add(clip);
    const START = { x: -.2, y: .625, z: 0 };
    root.add(buildTape(M, .5, 11, .12));
    const flags = [];
    const specs = [
      { dist: 2.1, dur: 1.8, drop: 1.1, pitch: -.3, name: 'нос вниз' },
      { dist: 5.6, dur: 2.6, drop: .9, pitch: 0, name: 'ровный полёт' },
      { dist: 2.6, dur: 2.2, drop: .7, pitch: .4, name: 'срыв' },
    ];
    let sel = 0, playing = false, done = false, t = 0, launched = false, run = specs[0].dist;
    const clipX = [-.16, .04, .2];
    const api = {
      set(g2, i) { sel = i; clip.position.x = clipX[i]; },
      play() { if (playing) return; playing = true; done = false; t = 0; launched = false; run = spread(specs[sel].dist, .045); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); g.visible = true; launcher.car.position.x = -.18; },
      reset() { playing = false; done = false; t = 0; launched = false; g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); launcher.car.position.x = -.18; flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        launcher.link();
        if (!playing) return {};
        const s = specs[sel];
        t += dt;
        if (!launched) {
          const k = Math.min(1, t / .28), e = 1 - Math.pow(1 - k, 3);
          launcher.car.position.x = -.18 + .88 * e;
          g.position.set(START.x + .88 * e, START.y, START.z);
          if (k >= 1) { launched = true; t = 0; }
          return {};
        }
        const q = Math.min(1, t / s.dur);
        const x = START.x + .88 + run * q;
        let y = .625 - s.drop * Math.pow(q, 1.3);
        if (sel === 2) y = .625 + .24 * Math.sin(Math.PI * Math.min(1, q * 1.4)) * (1 - q * .5) - .62 * Math.pow(q, 1.9);
        y = Math.max(.06, y);
        g.position.set(x, y, 0);
        g.rotation.z = s.pitch + Math.sin(q * 8) * (sel === 2 ? .5 : .05);
        if (q >= 1) {
          playing = false; done = true;
          g.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, x - START.x - .88) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return g.position; },
      metric() { return specs[sel].name + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
},
{
  key: 'beam', title: 'Материалы и прочность: почему крыло полое',
  sub: 'Подвешивай грузики к рейке и измеряй прогиб: дерево, бамбук, пластик, углепластик.',
  note: 'Труба и углеродная рейка распределяют материал дальше от центра — при той же массе они жёстче и почти не прогибаются. Грузики висят на крюке посередине рейки: добавляй по 100 г и следи за прогибом. Значение немного гуляет от опыта к опыту — повтори и возьми среднее.',
  cam: { pos: [-.72, 1.04, 1.15], target: [0, .9, 0] },
  groups: [{ label: 'Рейка', chips: ['Дерево', 'Бамбук', 'Пластик', 'Углепластик'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.15, d: .68, h: .75 }));
    const sup = (x) => { root.add(box(.07, .15, .14, M.woodDark, x, .825, 0)); };
    sup(-.38); sup(.38);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.0, .025, .06, 40, 1, 1), M.wood);
    beam.position.set(0, .91, 0); beam.castShadow = true; beam.receiveShadow = true; root.add(beam);
    root.add(box(.04, .022, .07, M.dark, 0, .898, 0));
    const hanger = buildWeightHanger(M, 5, { cable: .045, plate: [.13, .009, .11] });
    hanger.position.set(0, .9, 0); root.add(hanger);
    const ruler = box(.5, .004, .03, M.paperWhite, .5, .902, .12); root.add(ruler);
    const mats = [M.wood, new THREE.MeshStandardMaterial({ color: 0xc4a76a, roughness: .6 }), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .45 }), new THREE.MeshStandardMaterial({ color: 0x2f3336, roughness: .35, metalness: .5 })];
    const MM = [9, 6.5, 5, 1.2]; // прогиб, мм при нагрузке 300 г
    const SAG = 2.8; // насколько прогиб в миллиметрах растянут в 3D
    const LOAD = 100, MAXW = 5;
    const base = beam.geometry.attributes.position.array.slice();
    let sel = 0, count = 0, playing = false, done = false, sag = 0, jit = 1;
    const api = {
      add() { if (count < MAXW) { count++; hanger.userData.setCount(count); done = false; } },
      drop() { if (count > 0) { count--; hanger.userData.setCount(count); done = false; } },
      setLoad(n) { count = clamp(n, 0, MAXW); hanger.userData.setCount(count); done = false; },
      set(g, i) { sel = i; beam.material = mats[i]; done = false; },
      play() { playing = true; done = false; jit = spread(1, .03); },
      reset() { playing = false; done = false; jit = 1; sag = 0; count = 0; hanger.userData.setCount(0); hanger.position.y = .9; bend(0); },
      update(dt) {
        const goal = MM[sel] * (count * LOAD / 300) * jit / 1000 * SAG;
        sag += (goal - sag) * Math.min(1, dt * 4);
        if (Math.abs(goal - sag) < .00002) sag = goal;
        bend(sag);
        hanger.position.y = .9 - sag;
        if (playing && Math.abs(goal - sag) < .0006) { sag = goal; bend(sag); hanger.position.y = .9 - sag; playing = false; done = true; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(0, .88, 0); },
      metric() { return count ? 'прогиб ≈ ' + num(sag / SAG * 1000) + ' мм при ' + count * LOAD + ' г' : 'груза нет — прогиб 0 мм'; },
      live() { return count ? 'нагрузка: ' + count * LOAD + ' г (' + count + ' × ' + LOAD + ' г)' : 'подвесьте грузик: «＋ Груз 100 г»'; },
      actions: [{ label: '＋ Груз 100 г', run: () => api.add() }, { label: '− Груз', run: () => api.drop() }],
      playLabel: '▶ Нагрузить рейку',
    };
    function bend(s2) {
      const p = beam.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        p.setY(i, base[i * 3 + 1] - s2 * Math.sin(Math.PI * (x / 1 + .5)));
      }
      p.needsUpdate = true; beam.geometry.computeVertexNormals();
    }
    return api;
  },
},
{
  key: 'motor', title: 'Тяга, ветер и воздушные змеи',
  sub: 'Намотай резиномотор и запусти модель самолёта против ветра, по ветру и сбоку.',
  note: 'Больше оборотов — сильнее тяга. По ветру самолёт улетает дальше, против ветра теряет скорость, сбоку его сносит. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-.55, .86, 2.0], target: [.3, .42, .05] },
  groups: [{ label: 'Обороты', chips: ['50', '100', '150'] }, { label: 'Ветер', chips: ['Против', 'По ветру', 'Сбоку'] }],
  build(root, M) {
    const g = buildAirplane(M); root.add(g);
    const prop = g.userData.prop;
    const START = { x: .3, y: .3, z: 0 };
    g.position.set(START.x, START.y, START.z);
    const stand = new THREE.Group();
    stand.add(box(.1, .27, .08, M.woodDark, .3, .135, 0));
    stand.add(box(.09, .05, .13, M.wood, .3, .275, 0));
    root.add(stand);
    // ветроуказатель
    const pole = cyl(.015, .02, .95, M.metal, -.95, .48, -.95, 8); root.add(pole);
    const sock = new THREE.Group();
    sock.add(new THREE.Mesh(new THREE.ConeGeometry(.08, .34, 14, 1, true), M.red));
    sock.children[0].rotation.z = Math.PI / 2; sock.children[0].position.x = .17; sock.children[0].material.side = THREE.DoubleSide;
    sock.position.set(-.95, .95, -.95); root.add(sock);
    root.add(buildTape(M, .8, 9.4, .12));
    const flags = [];
    let selTurn = 0, selWind = 0, playing = false, done = false, t = 0, spin = 0, run = 0;
    const dists = [[4.2, 6.4, 5.6], [5.6, 8.4, 7.0], [6.6, 9.4, 7.8]];
    const api = {
      set(gr, i) { if (gr === 0) selTurn = i; else selWind = i; sock.rotation.y = [Math.PI, 0, Math.PI / 2][selWind]; },
      play() { if (playing) return; playing = true; done = false; t = 0; spin = 0; run = spread(dists[selTurn][selWind], .05); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); },
      reset() { playing = false; done = false; t = 0; g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        if (!playing) { prop.rotation.x += dt * 0; return {}; }
        t += dt;
        const q = Math.min(1, t / 2.6);
        const d = run;
        spin += dt*(20+selTurn*9)*(1-.7*q);
        prop.rotation.x = spin;
        const x = START.x + d * q;
        const y = Math.max(.06, .3 + .5 * Math.sin(Math.PI * q) * (1 - q * .4) - .5 * Math.pow(q, 1.6));
        const drift = selWind===2 ? .9*q : 0;
        g.position.set(x, y, drift);
        g.rotation.z = .1 - .2 * q;
        if (q >= 1) {
          playing = false; done = true; g.position.y = .02;
          root.add(buildFlag(M, x, drift + .1, M.flag[selTurn])); flags.push(root.children[root.children.length - 1]);
        }
        return { follow: Math.max(0, x - START.x) * .85 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return g.position; },
      metric() { return 'обороты ' + ['50', '100', '150'][selTurn] + ' · ' + ['против ветра', 'по ветру', 'сбоку'][selWind] + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
},
{
  key: 'rocket', title: 'Ракеты, орбиты и космос',
  sub: 'Меняй долю воды и сравни высоту подъёма.',
  note: 'Мало воды — мало тяги, много — тяжёлая ракета. Лучший результат у средней заправки: воды примерно половина. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-.95, .92, 1.55], target: [.1, 1.02, -.05] },
  groups: [{ label: 'Вода', chips: ['1/3', '1/2', '2/3'] }],
  build(root, M) {
    // стартовый стол
    const pad = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      const leg = cyl(.012, .016, .5, M.woodDark, Math.cos(a) * .16, .25, Math.sin(a) * .16, 8);
      leg.rotation.z = Math.cos(a) * -.16; leg.rotation.x = Math.sin(a) * .16; pad.add(leg);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .01, 8, 24), M.metal);
    ring.rotation.x = Math.PI / 2; ring.position.y = .48; pad.add(ring);
    root.add(pad);
    const bottle = buildRocket(M, .5); bottle.position.set(0, .48, 0); root.add(bottle);
    // насос и шланг
    const pump = new THREE.Group();
    pump.add(box(.16, .12, .1, M.plastic, 0, .06, 0));
    const handle = box(.03, .18, .03, M.steel, 0, .2, 0); pump.add(handle);
    pump.position.set(.62, 0, .42); root.add(pump);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(.62, .07, .42), new THREE.Vector3(.4, .02, .3), new THREE.Vector3(.18, .02, .14), new THREE.Vector3(.05, .46, .02),
    ]), 24, .012, 8, false), M.dark);
    hose.castShadow = true; root.add(hose);
    // мерная рейка
    for (let m = 1; m <= 3; m++) {
      const pole = cyl(.01, .012, 1, m % 2 ? M.paperWhite : M.red, 2.25, m - .5, -1.05, 8); root.add(pole);
    }
    let sel = 0, playing = false, done = false, t = 0, h = 0, runH = 0;
    const H = [2.6, 4.2, 3.2];
    const api = {
      set(g, i) {
        sel = i;
        bottle.userData.water.visible=true;bottle.userData.water.scale.y = [1 / 3, .5, 2 / 3][i] / .5;
        bottle.userData.water.position.y = .04 + .3 * [1 / 3, .5, 2 / 3][i] / 2;
      },
      play() { if (playing) return; playing = true; done = false; t = 0; runH = spread(H[sel], .035); bottle.position.set(0, .48, 0); bottle.rotation.set(0, 0, 0); },
      reset() { playing = false; done = false; t = 0; bottle.userData.jet.visible=false; bottle.position.set(0, .48, 0); bottle.rotation.set(0, 0, 0); },
      update(dt) {
        if (!playing) return {};
        t += dt;
        const q = Math.min(1, t / 2.4);
        h=4*runH*q*(1-q);
        const frac=[1/3,.5,2/3][sel]*Math.max(0,1-q/.18);
        const water=bottle.userData.water,jet=bottle.userData.jet;
        water.visible=frac>0;water.scale.y=frac*2;water.position.y=.04+.15*frac;
        jet.visible=frac>0;
        if(jet.visible)jet.children.forEach((o,j)=>{
          const a=(j/32+t*4)%1;o.position.set(.058*a*Math.cos(j*2.39),-.6*a,.058*a*Math.sin(j*2.39))
        });
        bottle.position.y = .48 + h;
        bottle.rotation.z = Math.sin(q * Math.PI) * .25 * (sel === 2 ? 1.4 : 1);
        if (q >= 1) { playing = false; done = true; bottle.position.y = .52; bottle.position.x = 0; bottle.rotation.z = 0; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return bottle.position; },
      metric() { return 'высота ≈ ' + num(runH) + ' м'; },
    };
    return api;
  },
},
{
  key: 'broom', title: 'Полёты на метле: инженерный разбор',
  sub: 'Собери метлу и проверь, как положение груза меняет полёт.',
  note: 'Груз у носа — метла клюёт и падает. Посередине — держится ровно. У хвоста — задирает нос и кувыркается. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.0, 1.0, 1.5], target: [.45, 1.0, 0] },
  groups: [{ label: 'Груз', chips: ['У носа', 'Посередине', 'У хвоста'] }],
  build(root, M) {
    const broom = buildBroom(M); root.add(broom);
    const weight = box(.07, .06, .06, M.red, 0, .06, 0); broom.add(weight);
    const START = { x: -.05, y: 1.05, z: 0 };
    broom.position.set(START.x, START.y, START.z);
    root.add(buildTape(M, .3, 9, .12));
    const flags = [];
    const specs = [{ dist: 2.2, dur: 1.9, kind: 0 }, { dist: 4.6, dur: 2.4, kind: 1 }, { dist: 3.0, dur: 2.2, kind: 2 }];
    let sel = 0, playing = false, done = false, t = 0, run = specs[0].dist;
    const wx = [.36, -.05, -.34];
    const api = {
      set(g, i) { sel = i; weight.position.x = wx[i]; },
      play() { if (playing) return; playing = true; done = false; t = 0; run = spread(specs[sel].dist, .045); broom.position.set(START.x, START.y, START.z); broom.rotation.set(0, -.12, .2); },
      reset() { playing = false; done = false; t = 0; broom.position.set(START.x, START.y, START.z); broom.rotation.set(0, -.12, 0); flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        if (!playing) return {};
        const s2 = specs[sel];
        t += dt;
        const q = Math.min(1, t / s2.dur);
        const x = START.x + run * q;
        let y = START.y + .35 * Math.sin(Math.PI * Math.min(1, q * 1.3)) * (1 - q * .4) - (START.y - .06) * Math.pow(q, 1.35);
        if (s2.kind === 0) y -= .35 * Math.pow(q, 3);
        y = Math.max(.06, y);
        broom.position.set(x, y, 0);
        broom.rotation.z = s2.kind === 0 ? -.6 * q : s2.kind === 1 ? -.1 + .05 * q : .75 * q + Math.sin(q * 12) * .22;
        if (q >= 1) {
          playing = false; done = true; broom.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, x - START.x) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return broom.position; },
      metric() { return ['клюёт носом', 'планирует', 'кувыркается'][sel] + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
}
];
return {SCENES,buildMaterials}
}
