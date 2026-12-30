(()=>{
const $=id=>document.getElementById(id),L=window.lines,voice=new Audio(),S=window.story={view:'wide',u:0}
const lesson=frameElement.lesson
for(const id of ['intro','review'])$(id).src=lesson.urls[id+'.mp4']
function resize(){
 const h=$('box').getBoundingClientRect().height
 const extra=h>innerWidth*9/16+1 || $('stage').offsetHeight===0
 lesson.layout(extra?Math.ceil(h):0)
}
new ResizeObserver(resize).observe($('box'))
window.addEventListener('resize',resize)
const test=false,names=['у крыла','на средней метке','у носа']
const TR={ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' }
let pupil='',greeting=''
function chooseName(){
 const value=$('pupil').value.trim().normalize('NFC').toLowerCase()
 pupil=/^[а-яё]+(?:-[а-яё]+)?$/.test(value)?value.replace(/(^|-)[а-яё]/g,t=>t.toUpperCase()):''
 const key=[...pupil.toLowerCase()].map(c=>TR[c]??c).join('')
 const variants=Object.keys(window.hello).filter(n=>n.replaceAll('yo','e')===key)
 greeting=Object.hasOwn(window.hello,key)?key:variants.length===1?variants[0]:''
 $('availability').textContent=!value?'':!pupil?'Введи имя кириллицей':greeting?'Имя прозвучит в серии':'Имя появится в субтитрах'
}
$('pupil').value=(lesson.name||'').slice(0,32)
$('pupil').oninput=chooseName
$('pupil').onkeydown=e=>{if(e.key==='Enter')$('start').click()}
chooseName()
const Q=[
 ['Сколько сантиметров записать в графу «Полёт»?',1,'215 — до остановки','180 — до касания','200 — до черты'],
 ['Что произойдёт, когда Дима уберёт руку?',2,'Хвост опустится','Останется ровно','Нос опустится'],
 ['Как проверить влияние груза?',1,'Изменим и груз, и угол','Оставим угол и передвинем груз','Повторим всё без изменений'],
 ['Нужно три рейса по 200 см или дальше. Что выберешь?',1,'I — разброс 20 см','II — минимум 210 см','III — рекорд 280 см'],
 ['Что мы можем доказать записями?',2,'Средняя метка подойдёт любой модели','Вторая версия всегда долетит до цели','Вторая версия справилась в трёх рейсах']
]
const titles={case1:'Спорный финиш',proof1:'Где закончился полёт?',proof4:'Проверяем каждый рейс',proof5:'Наш вывод',start:'Спор на аэродроме',build:'Как устроен планер',history:'Мастерская братьев Райт',balance:'Пассажир без места',tilt:'Точка равновесия',intro:'Твой запуск',compare:'Сравнение',results:'Три версии',diary:'Дневник испытаний',mean:'Среднее и рекорд',defence:'Защита проекта',end:'Твоя очередь'}
let attempts=[],paused=false,flying=false,active=false,clip=null,seq=0,after=null,missed=0
const quiz=$('question');quiz.className='ep-ask';$('stage').append(quiz);
const phase=t=>$('phase').textContent=t
const number=r=>Math.round(r.range*100)
function board(mode){
 window.switchBoard(mode)
 $('question').hidden=$('result').hidden=true
 $('legend').hidden=true
 $('experiment').hidden=!['ready','land','flight'].includes(mode)
 $('caption').hidden=!$('experiment').hidden
 $('journal').hidden=false
 $('notes').hidden=!attempts.length||mode==='off'
 if(mode!=='class')$('notes').open=false
}
function page(html){
 board('class');S.view='board';$('result').hidden=false;$('result').innerHTML=html
}
function legend(t){$('legend').hidden=!t;$('legend').textContent=t||''}
function table(i=-1,mean=false){
 const rows=[['I',120,140,130,130],['II',210,220,230,220],['III',280,160,190,210]]
 page('<h2>Пример ручных запусков</h2><table><tr><th>Модель</th><th>1</th><th>2</th><th>3</th><th>Среднее</th></tr>'+rows.map((r,j)=>'<tr class="'+(j===i?'lit':'')+'">'+r.map((v,k)=>'<td>'+(k===4&&!mean?'·':v)+'</td>').join('')+'</tr>').join('')+'</table><small>'+(mean?'(210 + 220 + 230) ÷ 3 = 220 см':'Дальность в сантиметрах · цель 200 см')+'</small>')
}
function marks(proof){
 page('<h2>Первый бросок</h2><div class="distance"><div class="track"><span>Старт</span><span>180 см</span><span>200 см</span><span>215 см</span></div><div class="track"><span>0</span><span>Касание</span><span>Цель</span><span>Стоп</span></div></div><p>'+(proof?'В воздухе 180 см. По полу ещё 35 см.':'Что запишем в дневник?')+'</p>')
}
function minima(){
 const sets=[[120,140,130],[210,220,230],[280,160,190]]
 page('<h2>Самый короткий рейс</h2><table><tr><th>Версия</th><th>1</th><th>2</th><th>3</th></tr>'+sets.map((r,j)=>'<tr><td>'+['I','II','III'][j]+'</td>'+r.map(n=>'<td class="'+(n===Math.min(...r)?'shortest':'covered')+'">'+n+'</td>').join('')+'</tr>').join('')+'</table><small>Цель каждого рейса — не меньше 200 см</small>')
}
function visual(k,i){
 const [who,text,view]=L[k][i]
 S.view=view;S.u=0;S.key=k;S.i=i
 board('off')
 if(view==='marks')return marks(k==='proof1')
 if(view==='minima')return minima()
 if(view==='table'||view==='sum')table(view==='sum'?(i===0?1:2):k==='diary'?Math.min(i-1,2):k==='defence'||k==='proof5'?1:-1,view==='sum')
 else legend(({kite:'1899 · Змей для проверки управления',tunnel:'1901 · Испытания крыла в потоке',flyer:'1903 · Первый полёт с мотором · 12 секунд',balance:'Ось опоры под центром тяжести',scale:'5 г из 25 г　 ·　 45 мм ÷ 5 = 9 мм',runway:'Старт　 ⟶　 2 м',wing:k==='build'?'Нервюры придают крылу форму':'Сила тяжести · подъёмная сила · сопротивление',tail:'Киль и стабилизатор',tip:'Груз впереди опоры',reset:'Опора смещается к носу'})[view])
}
function say(k,i,done,where='caption',offset=0){
 const id=k+'_'+i,[who,text]=L[k][i],token=++seq
 S.who=who==='R'?'m':'d';S.u=0;S.energy=0
 const hello=id==='start_1'&&greeting
 const line=id==='start_1'&&pupil?text.replace('Привет!',hello?'Привет! Очень приятно, '+pupil+'!':'Привет, '+pupil+'!'):text
 $(where).textContent=(who==='R'?'Миша. ':'Дима. ')+line
 $('pause').disabled=false
 active=true
 voice.pause()
 const end=()=>{
 if(seq!==token)return
 voice.onended=voice.onerror=null;S.who='';S.energy=0;active=false;$('pause').disabled=true
 done()
 }
 if(test){after=setTimeout(end,100);return}
 voice.onended=end;voice.onerror=()=>{$(where).textContent+=' [Нет записи]';after=setTimeout(end,4200)}
 voice.src=lesson.urls[hello?'greetings/'+hello+'.wav':'speech/'+id+'.wav']
 if(offset)voice.currentTime=offset
 if(!paused)voice.play().catch(()=>{if(seq===token&&voice.error==null)lesson.pause()})
 function tick(){
 if(token!==seq||!active)return
 S.u=voice.currentTime/(voice.duration||10);S.energy=(hello?window.hello[hello]:window.levels[id])?.[Math.floor(voice.currentTime*25)]||0
 $('progress').style.width=100*S.u+'%'
 requestAnimationFrame(tick)
 }
 tick()
}
function run(k,done){
 phase(titles[k]);let i=0
 function step(){
 if(i===L[k].length){done();return}
 visual(k,i);say(k,i++,step)
 }
 step()
}
function ask(n,done){
 board('off');S.view='team';S.key='q'+n;S.i=0;S.u=0;phase('Вопрос '+n+' из 5')
 const [label,right,...choices]=Q[n-1],q=$('question'),k='q'+n
 q.hidden=false
 const data=n===4?'<div class="record">I · 120 / 140 / 130 см<br>II · 210 / 220 / 230 см<br>III · 280 / 160 / 190 см</div>':''
 q.innerHTML='<div class="ep-q">— '+label+'</div>'+data+'<div class="ep-opts">'+choices.map(t=>'<button class="btn primary" disabled>'+t+'</button>').join('')+'</div>'
 const opts=[...q.querySelectorAll('.ep-opts button')]
 const lock=b=>opts.forEach(o=>o.disabled=b)
 let stop,heard
 say(k,0,()=>{
  lock(false)
  stop=lesson.listenLab(keys[2],(j,text)=>{heard=text;opts[j].click()})
 })
 opts.forEach((b,j)=>b.onclick=()=>{
 stop?.()
 lock(true)
 record(n,{val:j,via:heard?'voice':'button',heard})

 say(k,j+1,()=>{q.hidden=true;done()})
 })

}
function stopClip(){
 if(clip){clip.pause();clip.hidden=true;clip=null}
}
function film(id){
 S.view=null;board('off');clip=$(id);clip.hidden=false;clip.currentTime=0;clip.playbackRate=1
 if(!test)clip.play().catch(()=>{})
}
function lab(){
 S.key="lab"
 stopClip();S.view=null;board('ready')
 if(!$('back').disabled)$('back').click()
 phase('Лётные испытания');$('pause').disabled=true
 const r=attempts.at(-1),missing=r?names.filter((_,s)=>!attempts.some(x=>x.a===r.a&&x.slot===s)):[]
 const hint=$('planHint')||document.createElement('p')
 hint.id='planHint'
 hint.textContent=r&&missing.length?'Угол '+r.a+'° · груз '+missing.join(' или '):''
 hint.hidden=!hint.textContent
 $('settings').append(hint)
 $('next').hidden=true
}
window.addEventListener('setup',()=>{if(!S.view&&!clip&&!flying&&$('cover').hidden){board('ready');$('next').hidden=true}})
window.addEventListener('takeoff',()=>{
 flying=true;board('flight');$('pause').disabled=false;$('next').hidden=true
})
function subset(r){
 const x=new Map()
 for(const a of attempts)if(a.a===r.a){x.delete(a.slot);x.set(a.slot,a)}
 return [...x.values()]
}
window.addEventListener('land',({detail:x})=>{
 const r={...x,a:x.angle}
 if(!x.replay)attempts.push(r)
 flying=false;board('land');window.switchBoard('land',number(r));$('next').hidden=false;$('pause').disabled=true
 $('next').textContent='К Мише →';$('next').onclick=review
 queueMicrotask(()=>{
  const rows=document.querySelectorAll('#journal tbody tr')
  if(rows.length)rows[0].cells[0].textContent=rows.length
  save()
 })
})
let learned=false
function review(){
 const b=attempts.at(-1),a=attempts.at(-2),rows=subset(b)
 let j=b.range>=2?0:1
 if(a)j=a.a!==b.a?(a.slot===b.slot?6:4):a.slot===b.slot?5:number(b)>number(a)?2:3
 film('review');phase('Разбор полёта')
 clip.playbackRate=Math.min(2,7/(window.lengths?.['land_'+j]||5))
 say('land',j,()=>{
 stopClip()
 if(!learned){learned=true;ask(3,()=>rows.length>=2?compare(rows):lab())}
 else if(rows.length>=2)compare(rows)
 else lab()
 })
}
function compare(rows){
 const a=rows.at(-2),b=rows.at(-1),d=number(b)-number(a)
 page('<h2>Твои запуски при '+b.a+'°</h2>'+rows.map(r=>'<div>'+names[r.slot]+'　 '+number(r)+' см</div>').join('')+'<p>'+(d?'Последние две разные метки отличаются на '+Math.abs(d)+' см.':'Дальности совпали.')+'</p><button id="more">К разбору →</button>')
 $('caption').textContent='Миша. Посмотри, как положение груза влияет на дальность.'
 $('more').onclick=()=>rows.length===3?second():run('compare',lab)
}
function final(){
 phase('Серия завершена');$('pause').disabled=true
 const rows=subset(attempts.at(-1)),best=rows.reduce((a,b)=>a.range>b.range?a:b)
 board('off');S.view='team';S.key='finish';S.who='';S.u=0
 quiz.hidden=false
 quiz.innerHTML='<div class="ep-q">Дорисуй в инженерном дневнике свой планер. Покажи, что изменишь во второй версии и как проверишь результат.</div><div class="ep-opts"><button id="repeat" class="btn primary">Посмотреть ещё раз</button><button id="save" class="btn primary">Сохранить дневник</button><button id="more" class="btn primary">Ещё полетать</button></div>'
 $('caption').textContent='Проект защищён! Все пять задач пройдены. При угле '+best.a+'° дальше всего летел планер с грузом '+names[best.slot]+' — '+number(best)+' см.'
 $('notes').hidden=false;$('notes').open=true;$('more').onclick=()=>{quiz.hidden=true;part='lab';lab()};$('repeat').onclick=lesson.restart
 $('save').onclick=()=>{
 const data=['Мой летательный аппарат','Расчётные полёты',...attempts.map((r,i)=>(i+1)+'. Груз '+names[r.slot]+', угол '+r.a+'°, дальность '+number(r)+' см.'),'','Мой опыт. Цель __________','Версия | Изменение | Три запуска, см | Устойчивость','1 | | |','2 | | |','3 | | |','Вывод __________'].join('\r\n')
 const link=document.createElement('a');link.download='Дневник планера.txt';link.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/plain;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}
// Время фильма считается по озвучке выбранной ветки. Испытание ждёт ученика.
const keys=[
 [['215','двести пятнадцать','останов'],['180','сто восемьдесят','касани'],['200','двести','черты']],
 [['хвост'],['ровно','равновес'],['нос']],
 [['и груз','оба'],['оставим угол','передвин'],['повтор','без измен']],
 [['разброс','20 см','двадцать'],['минимум','210','двести десять'],['рекорд','280','двести восемьдесят']],
 [['средняя','любой'],['всегда'],['трёх','трех','справилась']]
]
const prompts=['','Спорный финиш','Проверяем равновесие','Вопрос 3 из 5','Выбор команды','Защита проекта']
let answers={},part='idle',row=null,runId,ended=false,track=[],mid=0,total=0
function rebuild(){
 track=[]; total=0
 const add=(k,i,n=0)=>{
  const duration=window.lengths[k+'_'+i]||3
  track.push({k,i,n,at:total,duration})
  total+=duration
 }
 function group(items){
  for(const item of items){
   if(typeof item==='string') L[item].forEach((_,i)=>add(item,i))
   else {add('q'+item,0,item);add('q'+item,(answers[item]??0)+1)}
  }
 }
 group(['start','case1',1,'proof1','build','history','balance',2,'tilt','intro'])
 mid=total
 group(['results','diary',4,'proof4','mean','defence',5,'proof5','end'])
}
function time(){
 if(ended)return total
 if(!row)return mid
 return row.at+(active?Math.min(row.duration,voice.currentTime):row.duration)
}
function limit(){
 if(part==='lab')return mid
 const until=part==='first'?mid:total
 const q=track.find(r=>r.n&&answers[r.n]==null&&r.at<until)
 return q?q.at+q.duration:until
}
function save(){
 if(part==='idle'||ended)return
 const journal=Array.from(document.querySelectorAll('tbody tr'),tr=>Array.from(tr.cells,c=>c.textContent))
 lesson.save({at:time(),part,answers,attempts,runId,journal,review:part==='lab'&&!!attempts.length&&($('next').hidden===false||!!clip||S.key==='q3'||!$('result').hidden)})
}
function record(n,r){
 const [label,right,...choices]=Q[n-1]
 const j=r.val
 answers[n]=j
 if(j!==right)missed++
 lesson.answer({run:runId,node:'n0'+n,question:label,answer:choices[j],heard:r.heard||null,via:r.via,tag:'n0'+n+'abc'[j]})
}
function seek(at){
 if(part==='lab'||ended)return
 at=Math.max(0,Math.min(at,limit()-.04))
 const index=track.findIndex(r=>r.at+r.duration>at)
 playRow(index,at-track[index].at)
}
function playRow(index,offset=0){
 const r=track[index]
 if(!r||r.k!=='intro')stopClip()
 if(!r){ended=true;lesson.save(null);final();return}
 if(part==='first'&&r.at>=mid){row=null;part='lab';lab();save();return}
 row=r
 const {k,i,n}=r
 const q=k.startsWith('q')?Number(k[1]):0
 phase(q?prompts[q]:titles[k])
 if(k==='intro'){
  if(!clip)film('intro')
  clip.playbackRate=Math.max(.4,Math.min(2,[3.6,2.6,2.8][i]/r.duration))
  clip.currentTime=[0,3.6,6.2][i]+offset*clip.playbackRate
  if(paused)clip.pause()
 }else visual(k,i)
 say(k,i,async()=>{
  if(n&&answers[n]==null){
   const extra=n===1?' Касание — 180 см · Цель — 200 см · Остановка — 215 см':n===4?' I · 120 / 140 / 130 см   II · 210 / 220 / 230 см   III · 280 / 160 / 190 см':''
   const result=await lesson.question(Q[n-1][0]+extra,Q[n-1].slice(2),keys[n-1])
   record(n,result);rebuild()
  }
  playRow(index+1)
 },'caption',offset)
}
function second(){part='second';playRow(track.findIndex(r=>r.at===mid))}
function begin(data){
 requestAnimationFrame(resize)
 chooseName();$('identity').hidden=true;$('cover').hidden=true
 runId=data?.runId||crypto.randomUUID()
 part=data?.part||'first';answers=data?.answers||{};attempts=data?.attempts||[]
 learned=answers[3]!=null
 missed=Object.entries(answers).filter(([n,j])=>Q[n-1][1]!==j).length
 for(const cells of data?.journal||[]){
  const tr=document.querySelector('#journal tbody').insertRow()
  for(const text of cells)tr.insertCell().textContent=text
 }
 rebuild()
 if(part==='lab'){if(data.review)review();else lab()}
 else seek(Math.max(0,(data?.at||0)-2))
}
function ready(){
 if($('start').disabled)return requestAnimationFrame(ready)
 lesson.ready({begin,seek,save,time,limit,total:()=>total,locked:()=>part==='lab'||ended,
  marks:()=>[...track.filter(r=>r.n).map(r=>100*(r.at+r.duration)/total),100*mid/total],
  pause(on){
   if(paused===on)return
   paused=window.pausedLab=on
   if(on){voice.pause();clip?.pause()}
   else {if(active)voice.play().catch(()=>lesson.pause());clip?.play().catch(()=>{})}
  },
  volume(v,m){voice.volume=v;voice.muted=m}
 })
}
let pointer='mouse'
document.addEventListener('pointerdown',e=>pointer=e.pointerType)
document.addEventListener('pointermove',()=>lesson.move())
for(const name of ['click','dblclick'])$('stage').addEventListener(name,e=>{
 if(part!=='lab'&&!ended&&!e.target.closest('button,input,summary,a'))lesson.tap(e,pointer)
})
document.addEventListener('keydown',e=>{
 if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('button,input,summary'))lesson.key(e)
})
window.addEventListener('pagehide',save)
requestAnimationFrame(ready)

})()
