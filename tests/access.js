// Доступ выдаёт сервер после проверки покупки текущего пользователя.
(() => {
  let seq = 0, player
  const heading = '<div class="eyebrow">Тесты · 9+</div><h2>Остров изобретателей</h2>'
  const intro='<p>После шторма погас маяк. Чтобы корабль нашёл дорогу домой, школьнику предстоит доставить батарею, расшифровать сигнал и собрать фонарь.</p><p>В пяти мастерских ребёнок пройдёт 13 испытаний с 3D-моделями и отметит, что ему понравилось. В конце родители получат рекомендацию по выбору курса. Итоги можно сохранить в PDF.</p>'
  function explain(user){
    return action('Оплатить',()=>checkout(user),intro+'<p><b>Разовая покупка — 500 ₽.</b> Повторные прохождения без доплаты.</p>')
  }
  function action(label,fn,html=''){
    show(heading+html+'<button id="testAction" class="btn primary">'+label+'</button>')
    const b=document.getElementById('testAction')
    b.onclick=fn
    b.focus()
    return b
  }
  function launch(html,account,book){
    window.beaconBook=book||{}
    window.saveBeaconReport=async (report,action="report")=>{
      const {data:{session}}=await sb.auth.getSession()
      if(!player?.open||session?.user.id!==account)throw Error()
      const {data,error}=await sb.functions.invoke('beacon-access',{body:{action,report},headers:{Authorization:'Bearer '+session.access_token}})
      if(error||!data||(action!=='history'&&!data.saved))throw Error()
      return data
    }
    closeModal()
    player=document.createElement('dialog')
    player.style.cssText='width:100%;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:#24160c;margin:0'
    player.innerHTML='<iframe title="Остров изобретателей" style="width:100%;height:100%;display:block;border:0"></iframe>'
    const frame=player.querySelector('iframe')
    const exit=window.exitBeacon=async()=>{
      const saved=await frame.contentWindow?.flushBook?.()
      if(!player?.open)return
      if(confirm(saved===false?'Запись не сохранилась. Выйти без сохранения?':'Выйти из теста? Записи дневника сохранятся. Незаконченное испытание нужно будет пройти заново.'))player.close()
    }
    if(!html.includes('leaveTest'))html=html.replace('</header>','<button class="plain" onclick="window.parent.exitBeacon()">Выйти из теста</button></header>')
    player.oncancel=e=>{e.preventDefault();exit()}
    player.onclose=()=>{delete window.saveBeaconReport;delete window.beaconBook;delete window.exitBeacon;player.remove();player=null}
    document.body.append(player)
    player.showModal()
    player.querySelector('iframe').srcdoc=html
  }
  // Черновик содержит только время начала. Права и платёж проверяются заново.
  const key='beaconDraftStart'
  let timer,memoryStart=0
  function started(){
    let t=memoryStart
    try{t=Number(localStorage.getItem(key))||memoryStart}catch{}
    return t>0&&t<=Date.now()&&Date.now()-t<DRAFT_MS?t:0
  }
  function refreshCart(){
    clearTimeout(timer)
    const t=started()
    if(t)timer=setTimeout(refreshCart,Math.max(1,t+DRAFT_MS-Date.now()))
    else{
      memoryStart=0
      try{if(localStorage.getItem(key))localStorage.removeItem(key)}catch{}
      if(document.querySelector('[data-draft-index]'))closeModal()
    }
    showDraftChip()
  }
  function markDraft(){
    const t=started()||Date.now()
    try{localStorage.setItem(key,String(t))}catch{memoryStart=t}
    refreshCart()
  }
  function forgetDraft(){
    memoryStart=0
    try{localStorage.removeItem(key)}catch{}
    refreshCart()
  }
  window.beaconDraft=()=>{
    const ts=started()
    if(!ts||document.getElementById('testPaymentPage')?.style.display==='block')return null
    return {id:'beacon',kind:'beacon',title:'Остров изобретателей',price:500,ts}
  }
  window.resumeBeacon=()=>open('status',null,true)
  window.addEventListener('storage',e=>{if(e.key===key||e.key===DRAFT_KEY||e.key===null)refreshCart()})
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&started()&&document.getElementById('testPaymentPage')?.style.display==='block'){
      showPage('home')
      window.resumeBeacon()
    }
    refreshCart()
  })
  function checkout(user){
    closeModal()
    const source=document.getElementById('paymentPage')
    const page=source.cloneNode(true)
    page.id='testPaymentPage'
    const find=q=>page.querySelector(q)
    find('#paymentSuccess').remove()
    find('#paymentForm').style.display='block'
    find('#paymentH').textContent='Игровой тест'
    find('#paymentTitle').textContent='«Остров изобретателей»'
    find('#paymentText').textContent='Пять мастерских, 13 испытаний и рекомендация по выбору курса для родителей.'
    find('#addonBox').remove()
    find('#productBox').remove()
    find('#deliveryBox').remove()
    find('#planBox').innerHTML='<div class="plan-sum"><span class="plan-badge">Тест</span><b>Остров изобретателей</b><span class="plan-price">500 ₽</span><small>После оплаты тест появится в личном кабинете. Повторные прохождения без доплаты. Итоги и ответы дневника видят администратор и ваш репетитор.</small></div><p class="plan-total">К оплате: <b>500 ₽</b></p>'
    const account=find('#accountFields'),accept=find('#payConsent'),buy=find('#payBtn')
    find('#payMsg').textContent=''
    page.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
    account.hidden=false
    account.innerHTML='<p class="note" style="margin-bottom:14px;overflow-wrap:anywhere"></p>'
    accept.id='testAccept'
    accept.checked=false
    buy.id='testCheckoutButton'
    buy.removeAttribute('onclick')
    buy.disabled=!!user
    if(user){
      account.firstChild.append('Тест откроется в вашем аккаунте: ')
      const email=document.createElement('b')
      email.textContent=user.email
      account.firstChild.append(email)
      buy.textContent='Оплатить'
      accept.onchange=()=>buy.disabled=!accept.checked
      buy.onclick=()=>{if(accept.checked)open('buy',user.id)}
    }else{
      account.firstChild.textContent='Войдите или создайте аккаунт, чтобы проверить доступ и перейти к оплате.'
      accept.closest('label').remove()
      buy.textContent='Войти или зарегистрироваться'
      buy.onclick=()=>{afterLogin=()=>open('status',null,true);showLogin()}
    }
    document.getElementById(page.id)?.remove()
    source.after(page)
    showPage('testPayment',false)
    markDraft()
  }
  let cabinetVersion=0
  const notice='Ответы дневника и итоговый выбор будут доступны администратору клуба и вашему репетитору. Итоги можно сохранить в PDF.'
  function cabinetCard(state,account){
    if(state==='paid')forgetDraft()
    const box=document.getElementById('cabTests')
    if(!box)return
    box.hidden=state==='new'
    box.replaceChildren()
    if(box.hidden)return
    const ready=state==='paid'
    box.innerHTML='<div><div class="eyebrow">Мои тесты</div><h3>Остров изобретателей</h3><p></p></div><button class="btn primary"></button>'
    box.querySelector('p').textContent=ready?notice:state==='error'?'Не удалось проверить доступ.':'Проверяем оплату. Повторно платить не нужно.'
    const btn=box.querySelector('button')
    btn.textContent=ready?'Пройти тест':'Проверить доступ'
    btn.onclick=()=>ready?open('play',account):open()
  }
  window.loadCabinetTests=async account=>{
    const version=++cabinetVersion
    cabinetCard('new')
    try{
      const {data,error}=await sb.functions.invoke('beacon-access',{body:{action:'status'}})
      if(version!==cabinetVersion)return
      cabinetCard(error||!data?'error':data.state,account)
    }catch{if(version===cabinetVersion)cabinetCard('error',account)}
  }
  async function open(mode='status',buyerId,fromLogin=false){
    const id=++seq
    const preview=mode==='status'&&!fromLogin
    show(heading+(preview?intro:'')+'<p id="beaconWait" role="status">'+(mode==='play'?'Открываем игру…':'Проверяем доступ…')+'</p>')
    const wait=document.getElementById('beaconWait')
    const live=()=>id===seq&&document.getElementById('modal').classList.contains('open')&&wait.isConnected
    try{
      const {data:{session}}=await sb.auth.getSession()
      if(!live())return
      if(!session)return fromLogin?checkout(null):explain(null)
      if(buyerId&&buyerId!==session.user.id)return open()
      const {data,error}=await sb.functions.invoke('beacon-access',{body:{action:mode,offer:mode==='buy'}})
      if(!live())return
      if(error||!data)throw Error()
      if(document.getElementById('myCoursesPage')?.style.display==='block'){
        cabinetVersion++
        cabinetCard(data.state,session.user.id)
      }
      if(data.state!=='new'&&document.getElementById('testPaymentPage')?.style.display==='block')showPage('home')
      if(data.state==='paid'){
        forgetDraft()
        if(data.html)return launch(data.html,session.user.id,data.diary)
        return action('Пройти тест',()=>open('play',session.user.id),'<p><b>Доступ открыт.</b> Пройти игру повторно можно в разделе «Мои тесты» в <a href="/?kabinet">личном кабинете</a>.</p><p>'+notice+'</p>')
      }
      if(data.state==='processing')return action('Проверить оплату',()=>open(),'<p>Платёж обрабатывается. Повторно платить не нужно.</p>')
      if(data.state==='pending'){
        const url=new URL(data.url)
        if(url.protocol!=='https:'||!/(^|\.)(yookassa|yoomoney)\.ru$/.test(url.hostname))throw Error()
        if(mode==='buy')return location.assign(url.href)
        action('Проверить оплату',()=>open(),'<p>Ожидаем подтверждения. Если вы уже оплатили, повторно платить не нужно.</p><p><a id="resumeTest">Продолжить оплату</a></p>')
        document.getElementById('resumeTest').href=url.href
        return
      }
      if(data.state!=='new')throw Error()
      if(mode==='status'&&!fromLogin)return explain(session.user)
      checkout(session.user)
    }catch{if(live())action('Проверить ещё раз',()=>open(),'<p>Не удалось проверить покупку. Если деньги списаны, не платите повторно. Проверьте доступ позже или обратитесь в поддержку.</p>')}
  }
  window.openBeacon=()=>open()
  if(location.hash==='#tests'||new URLSearchParams(location.search).get('beacon')==='return')open()
  if(typeof sb!=='undefined'&&sb)sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){seq++;cabinetVersion++;cabinetCard('new');player?.close();const page=document.getElementById('testPaymentPage');if(page?.style.display==='block')showPage('home');page?.remove();forgetDraft()}})
})()
