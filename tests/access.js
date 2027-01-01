// Доступ выдаёт сервер после проверки покупки текущего пользователя.
(() => {
  let seq = 0, player
  const heading = '<div class="eyebrow">Тесты · 9–14 лет</div><h2>Остров изобретателей</h2>'
  const intro = '<p>Зажги маяк за 13 испытаний. Исследуй пять мастерских и получи рекомендацию по выбору курса для родителей.</p>'
  function action(label,fn,html=''){
    show(heading+html+'<button id="testAction" class="btn primary">'+label+'</button>')
    const b=document.getElementById('testAction')
    b.onclick=fn
    b.focus()
    return b
  }
  function launch(html,account){
    window.saveBeaconReport=async report=>{
      const {data:{session}}=await sb.auth.getSession()
      if(!player?.open||session?.user.id!==account)throw Error()
      const {data,error}=await sb.functions.invoke('beacon-access',{body:{action:'report',report},headers:{Authorization:'Bearer '+session.access_token}})
      if(error||!data?.saved)throw Error()
    }
    closeModal()
    player=document.createElement('dialog')
    player.style.cssText='width:100%;height:100dvh;max-width:none;max-height:none;padding:0;border:0;background:#24160c;margin:0'
    player.innerHTML='<button class="btn" style="display:block;margin:4px auto;padding:5px 16px;min-height:36px;color:#ffe8bc">← Выйти из теста</button><iframe title="Остров изобретателей" style="width:100%;height:calc(100% - 46px);display:block;border:0"></iframe>'
    const exit=()=>{if(confirm('Выйти из теста? Незавершённое прохождение будет потеряно. Итоги можно сохранить в PDF перед выходом.'))player.close()}
    player.querySelector('button').onclick=exit
    player.oncancel=e=>{e.preventDefault();exit()}
    player.onclose=()=>{delete window.saveBeaconReport;player.remove();player=null}
    document.body.append(player)
    player.showModal()
    player.querySelector('iframe').srcdoc=html
  }
  async function open(mode='status'){
    const id=++seq
    show(heading+'<p>Проверяем доступ…</p>')
    const live=()=>id===seq&&document.getElementById('modal').classList.contains('open')&&modalContent.innerHTML.includes('Проверяем доступ')
    try{
      const {data:{session}}=await sb.auth.getSession()
      if(!live())return
      if(!session)return action('Войти или зарегистрироваться',()=>{afterLogin=()=>open();showLogin()},intro+'<p>500 ₽ за доступ. Повторные прохождения входят в стоимость. После входа откройте «Тесты» в верхнем меню.</p>')
      const {data,error}=await sb.functions.invoke('beacon-access',{body:{action:mode,offer:mode==='buy'}})
      if(!live())return
      if(error||!data)throw Error()
      if(data.state==='paid'){
        if(data.html)return launch(data.html,session.user.id)
        return action('Пройти тест',()=>open('play'),intro+'<p>Доступ открыт. Проходить можно несколько раз. После завершения администратор клуба увидит ответы дневника и итоги в вашем аккаунте. Свою копию можно сохранить в PDF.</p>')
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
      const buy=action('Оплатить 500 ₽',()=>{if(accept.checked)open('buy')},intro+'<p>Разовая покупка для этого аккаунта. Повторные прохождения без доплаты.</p><p><label><input id="testAccept" type="checkbox"> Принимаю условия <a href="/dokumenty/oferta/" target="_blank" rel="noopener">публичной оферты</a></label></p>')
      const accept=document.getElementById('testAccept')
      buy.disabled=true
      accept.onchange=()=>buy.disabled=!accept.checked
    }catch{if(live())action('Проверить ещё раз',()=>open(),'<p>Не удалось проверить покупку. Если деньги списаны, не платите повторно. Проверьте доступ позже или обратитесь в поддержку.</p>')}
  }
  window.openBeacon=()=>open()
  if(location.hash==='#tests'||new URLSearchParams(location.search).get('beacon')==='return')open()
  if(typeof sb!=='undefined'&&sb)sb.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){seq++;player?.close()}})
})()
