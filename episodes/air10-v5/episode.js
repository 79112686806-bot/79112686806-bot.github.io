(()=>{
const $=id=>document.getElementById(id),L=window.lines,voice=new Audio(),S=window.story={view:'wide',u:0}
const lesson=frameElement.lesson,runId=crypto.randomUUID()
for(const id of ['intro','review'])$(id).src=lesson.urls[id+'.mp4']
new ResizeObserver(()=>frameElement.style.height=document.documentElement.offsetHeight+'px').observe(document.body)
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
function say(k,i,done,where='caption'){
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
 voice.play().catch(()=>{if(seq===token&&voice.error==null){paused=true;$('pause').textContent='Продолжить'}})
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
function teamQuestion(n,done){
 const k='q'+n,[label,right,...choices]=Q[n-1]
 visual(k,0)
 phase(['','Спорный финиш','Проверяем равновесие','','Выбор команды','Защита проекта'][n])
 say(k,0,()=>{
  const data=n===4?'<div class="record">I · 120 / 140 / 130 см<br>II · 210 / 220 / 230 см<br>III · 280 / 160 / 190 см</div>':n===1?'<div class="record">Касание — 180 см · Цель — 200 см · Остановка — 215 см</div>':''
  quiz.innerHTML='<div class="ep-q">— '+label+'</div>'+data+'<div class="ep-opts"></div>'
  const row=quiz.querySelector('.ep-opts')
  let answered=false
  choices.forEach((text,j)=>{
   const button=document.createElement('button')
   button.className='btn primary';button.textContent=text
   button.onclick=()=>{
    if(answered)return
    answered=true
    quiz.hidden=true
    lesson.answer?.({run:runId,node:'n0'+n,question:label,answer:choices[j],heard:null,via:'button',tag:'n0'+n+'abc'[j]}); if(j!==right)missed++
    visual(k,j+1)
    say(k,j+1,done)
   }
   row.append(button)
  })
  quiz.hidden=false
 })
}
function ask(n,done){
 board('off');S.view='team';S.key='q'+n;S.i=0;S.u=0;phase('Вопрос '+n+' из 5')
 const [label,right,...choices]=Q[n-1],q=$('question'),k='q'+n
 q.hidden=false
 const data=n===4?'<div class="record">I · 120 / 140 / 130 см<br>II · 210 / 220 / 230 см<br>III · 280 / 160 / 190 см</div>':''
 q.innerHTML='<div class="ep-q">— '+label+'</div>'+data+'<div class="ep-opts">'+choices.map(t=>'<button class="btn primary" disabled>'+t+'</button>').join('')+'</div>'
 const opts=[...q.querySelectorAll('.ep-opts button')]
 const lock=b=>opts.forEach(o=>o.disabled=b)
 say(k,0,()=>lock(false))
 opts.forEach((b,j)=>b.onclick=()=>{
 lock(true)
 lesson.answer?.({run:runId,node:'n0'+n,question:label,answer:choices[j],heard:null,via:'button',tag:'n0'+n+'abc'[j]}); if(j!==right)missed++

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
function opening(){
 phase(titles.intro);film('intro')
 let i=0
 function next(){
 if(i===3){stopClip();lab();return}
 const j=i++,d=window.lengths?.['intro_'+j]||3
 clip.currentTime=[0,3.6,6.2][j];clip.playbackRate=Math.max(.4,Math.min(2,[3.6,2.6,2.8][j]/d))
 say('intro',j,next)
 }
 next()
}
function lab(){
 stopClip();S.view=null;board('ready')
 if(!$('back').disabled)$('back').click()
 phase('Лётные испытания');$('pause').disabled=true
 const r=attempts.at(-1),missing=r?names.filter((_,s)=>!attempts.some(x=>x.a===r.a&&x.slot===s)):[]
 $('say').textContent=r&&missing.length?'Дима. Оставь угол '+r.a+'°. Попробуй груз '+missing.join(' или ')+'.':'Дима. Перетащи красный груз, выбери угол и нажми «Запустить».'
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
function sequence(steps,finish){
 let i=0
 function advance(){
  if(i===steps.length)return finish()
  const item=steps[i++]
  if(typeof item==='number')teamQuestion(item,advance)
  else run(item,advance)
 }
 advance()
}
function second(){sequence(['results','diary',4,'proof4','mean','defence',5,'proof5','end'],final)}
function final(){
 phase('Серия завершена');$('pause').disabled=true
 const rows=subset(attempts.at(-1)),best=rows.reduce((a,b)=>a.range>b.range?a:b)
 board('off');S.view='team';S.key='finish';S.who='';S.u=0
 quiz.hidden=false
 quiz.innerHTML='<div class="ep-q">Дорисуй в инженерном дневнике свой планер. Покажи, что изменишь во второй версии и как проверишь результат.</div><div class="ep-opts"><button id="repeat" class="btn primary">Посмотреть ещё раз</button><button id="save" class="btn primary">Сохранить дневник</button><button id="more" class="btn primary">Ещё полетать</button></div>'
 $('caption').textContent='Проект защищён! Все пять задач пройдены. При угле '+best.a+'° дальше всего летел планер с грузом '+names[best.slot]+' — '+number(best)+' см.'
 $('notes').hidden=false;$('notes').open=true;$('more').onclick=()=>{quiz.hidden=true;lab()};$('repeat').onclick=()=>location.reload()
 $('save').onclick=()=>{
 const data=['Мой летательный аппарат','Расчётные полёты',...attempts.map((r,i)=>(i+1)+'. Груз '+names[r.slot]+', угол '+r.a+'°, дальность '+number(r)+' см.'),'','Мой опыт. Цель __________','Версия | Изменение | Три запуска, см | Устойчивость','1 | | |','2 | | |','3 | | |','Вывод __________'].join('\r\n')
 const link=document.createElement('a');link.download='Дневник планера.txt';link.href=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/plain;charset=utf-8'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
}
$('start').onclick=()=>{
 chooseName();$('identity').hidden=true;$('cover').hidden=true
 sequence(['start','case1',1,'proof1','build','history','balance',2,'tilt'],opening)
}
// Обложку урока уже нажали. Ждём первого кадра сцены.
function startWhenReady(){
 if($('start').disabled)return requestAnimationFrame(startWhenReady)
 $('start').click()
}
requestAnimationFrame(startWhenReady)
$('pause').onclick=()=>{
 paused=!paused;window.pausedLab=paused;$('pause').textContent=paused?'Продолжить':'Пауза'
 if(paused){voice.pause();clip?.pause()}else{if(active)voice.play();clip?.play()}
}
$('mute').onclick=()=>{voice.muted=!voice.muted;$('mute').textContent=voice.muted?'Включить звук':'Без звука'}
$('restart').onclick=()=>location.reload()
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('box').requestFullscreen()
document.addEventListener('keydown',e=>{if(!quiz.hidden&&/^[123]$/.test(e.key)&&!$('save'))quiz.querySelectorAll('.ep-opts button')[Number(e.key)-1]?.click()})
let held=false
window.holdLesson=on=>{
 if(on&&!paused&&!$('pause').disabled){held=true;$('pause').click()}
 if(!on&&held){held=false;if(paused)$('pause').click()}
}
if(test)window.previewQuiz=n=>{$('cover').hidden=true;(n===3?ask:teamQuestion)(n,()=>{})}
if(test)window.debugFrame=(k,i)=>{visual(k,i);S.u=.6;$('cover').hidden=true}
})()



