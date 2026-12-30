(()=>{
 const $=id=>document.getElementById(id),slate=$('slate'),controls=$('controls')
 slate.innerHTML='<section id="settings"><h2>План полёта</h2></section><section id="landing"><h2 id="score"></h2><div id="actions"></div></section>'
 $('settings').append(controls)
 for(const id of ['next','slow','back'])$('actions').append($(id))
 slate.append($('result'))
 const notebook=document.createElement('details')
 notebook.id='notes';notebook.innerHTML='<summary>Заглянуть в дневник</summary>'
 $('journal').before(notebook);notebook.append($('journal'))
 function layout(){
 const compact=$('stage').clientWidth<=680
 const place=compact?$('stage').parentNode:$('stage')
 if(slate.parentNode!==place){
 if(compact)$('stage').after(slate)
 else $('stage').append(slate)
 }
 }
 new ResizeObserver(layout).observe($('stage'));layout()
 window.switchBoard=(mode,cm)=>{
 window.boardMode=mode;slate.dataset.mode=mode
 slate.hidden=mode==='off'||mode==='flight'
 $('settings').hidden=mode!=='ready'
 $('landing').hidden=mode!=='land'
 if(mode!=='class')$('result').hidden=$('question').hidden=true
 notebook.hidden=mode==='off'||mode==='flight'
 if(mode==='land')$('score').textContent='Дальность · '+cm+' см'
 if(mode==='class')$('stage').dataset.view='class'
 else delete $('stage').dataset.view
 }
 notebook.hidden=true
})()

