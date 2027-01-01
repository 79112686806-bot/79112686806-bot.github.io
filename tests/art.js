const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,c,s='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const group=(x,y,k,body)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+body+'</g>'
const pine='<path fill="#624633" d="M-2 0v-24h4V0"/><path fill="#16484b" d="M0-57l-10 26h5L-15-16h7L-18-5h36L8-16h6L5-31h5Z"/><path fill="#498164" d="M0-57l-10 26h5L-15-16h7L-18-5H0Z"/>'
function island(x,y,k){
return group(x,y,k,`<ellipse cy="9" rx="118" ry="27" fill="#287b7d"/><ellipse cy="6" rx="113" ry="23" fill="none" stroke="#fff4cc" stroke-width="3"/><path d="M-102 5l19-20 23 3 35-31 34 8 28-10 39 29 18 2 12 20-30 9-91 8-61-4Z" fill="#885b45"/><path d="M-102 5l19-20 23 3 35-31 22 9-22 8-8 22-27 4-16 14Z" fill="#c48452"/><path d="M-93 2l18-21 25-2 24-23 45 4 20-6 52 38-41 12-61-5-53 11Z" fill="#8d9f51"/><path d="M-93 2l18-21 25-2 24-23 18 4-17 19-25 7-18 17Z" fill="#e1bd60"/>`+series(5,i=>group([-64,-47,41,56,70][i],[-11,-20,-24,-17,-10][i],[.64,1,.82,1.14,.55][i],pine)))
}
function beacon(on){return `<path d="M-29 0L-14-114H14L29 0Z" fill="#fff1ce"/><path d="M-24-36l4-30 39-16 4 30ZM-16-100l2-14h28l1 5Z" fill="#bf4526"/><path fill="#522e2a" opacity=".22" d="M5-114h9L29 0H9Z"/><path fill="#203948" d="M-32 0v-7h64v7M-7-7v-14a7 7 0 0 1 14 0v14M-23-112v-8h46v8M-16-121v-26h32v26"/><path d="M-20-147l20-18 20 18Z" fill="#b63f21"/><path d="M0-165v-16l17 6-17 4" fill="#df5a23" stroke="#853925"/><path d="M-11-125v-17h22v17" fill="${on?'#fff39a':'#e3a949'}"/><path d="M-24-119v-10h48v10M0-142v19" stroke="#293543" fill="none" stroke-width="2"/>`}
function scenery(done){
return `<svg viewBox="0 0 1000 625" role="img" aria-label="Архипелаг с маяком, мастерскими и маршрутом экспедиции" xmlns="http://www.w3.org/2000/svg"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7ebec4"/><stop offset="1" stop-color="#ffdc90"/></linearGradient><linearGradient id="sea" x2=".15" y2="1"><stop stop-color="#78bfb3"/><stop offset=".7" stop-color="#288995"/><stop offset="1" stop-color="#19556b"/></linearGradient>
<pattern id="grid" width="65" height="65" patternUnits="userSpaceOnUse"><path d="M0 65V0H65" stroke="#fbe6ab" opacity=".32" fill="none"/></pattern></defs>
<path fill="url(#sky)" d="M0 0h1000v208H0Z"/><circle cx="784" cy="111" r="96" fill="#fff4bd" opacity=".45"/><circle cx="784" cy="111" r="78" fill="#ffe59e"/>
${series(7,i=>group(i*165-42,48+(i*79)%98,.52+i%3*.26,'<path fill="#fff3cd" opacity=".84" d="M0 0q1-12 32-13 25-41 65-10 26-9 37 10 51 3 51 13Z"/>'))}
<path fill="#688f89" d="M0 160l115-75 38 29 24-9 98 70 52-11 60 17 74-11 70 21 70-32 73 18 58-19 64 10 72-64 20 9 37-41 75 78v80H0Z"/><path fill="#3c7375" d="M0 134l65-19 65 54 68 3 141 36h362l106-28 60-10 50-37 33 8 50-40v133H0Z"/>
<path fill="url(#sea)" d="M0 200h1000v425H0Z"/><path fill="url(#grid)" d="M0 200h1000v425H0Z"/>
${series(104,i=>group(i*193%1011,204+(i*67%417),.35+i%7*.12,'<path d="M0 0q10 3 18 0t21 0" fill="none" stroke="#ceede0" opacity=".5" stroke-width="3"/>'))}
${series(5,i=>group(320+i*48,56+i*i*3,.5+i%3*.24,'<path d="M0 0q10-2 18 9 4-9 16-10" fill="none" stroke="#29484b" stroke-width="3"/>'))}
<path d="M141 452Q-20 276 232 244T511 348Q620 410 746 239T844 442Q829 607 508 530T141 452" fill="none" stroke="#ffe0a2" stroke-width="5" stroke-dasharray="10 10"/>
<g class="links">${[[145,460],[234,245],[758,235],[841,463],[495,538]].map(([x,y],i)=>get(i)?`<path d="M${x} ${y}Q${(x+495)/2+42} ${(y+336)/2+26} 495 336" stroke="#fff591" fill="none" stroke-width="6"/>`:'').join('')}</g>
${island(495,336,1.23)}${group(495,313,1.25,beacon(done))}
${series(5,i=>`<circle cx="${445+i*25}" cy="341" r="10" stroke="#ffe0a2" stroke-width="3" fill="${get(i)?'#fff26b':'#224554'}"/>`)}
${done?'<path class="beam" d="M482 135L0 30v166l482-40ZM509 135L1000 21v175l-491-40Z" fill="#fff59a" opacity=".55"/>':''}
${[[145,460],[234,245],[758,235],[841,463],[495,538]].map(([x,y])=>island(x,y,.9)).join('')}
${group(359,402,.85,'<path d="M-21 0h53L17 13h-27Z" fill="#853f32"/><path d="M0-52V0H-20Z" fill="#ffe7bc"/><path d="M4-44L26-4H4Z" fill="#df5a34"/>')}
${group(924,552,.73,'<circle r="49" fill="none" stroke="#fed394"/><path fill="#ffe1a0" d="M0-64L11-11 50 0 11 11 0 54-11 11-50 0-11-11Z"/><path fill="#b94d2b" d="M0-64L11-11 0 0Z"/><path fill="#214457" d="M0 0L11 11 0 54Z"/>')}
</svg>`}
