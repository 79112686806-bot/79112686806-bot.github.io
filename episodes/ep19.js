Episode.define('ep19', {
  title: Episode.titles.ep19,
  endText: 'Дорисуй в инженерном дневнике свой планер. Покажи, что изменишь во второй версии и как проверишь результат.',
  mount({root,wrap,stage,$,sb,fmt,store,KEY,poke,pause,askQ,asking,answer,listenLab,finishScene,applyVol}) {
    const files = [
  "greetings/_.wav",
  "greetings/adam.wav",
  "greetings/adelina.wav",
  "greetings/agata.wav",
  "greetings/aleksandr.wav",
  "greetings/aleksandra.wav",
  "greetings/aleksey.wav",
  "greetings/alina.wav",
  "greetings/alisa.wav",
  "greetings/alyona.wav",
  "greetings/ameliya.wav",
  "greetings/amir.wav",
  "greetings/anastasiya.wav",
  "greetings/andrey.wav",
  "greetings/angelina.wav",
  "greetings/anna.wav",
  "greetings/anton.wav",
  "greetings/anya.wav",
  "greetings/arina.wav",
  "greetings/arseniy.wav",
  "greetings/artur.wav",
  "greetings/artyom.wav",
  "greetings/bogdan.wav",
  "greetings/daniil.wav",
  "greetings/danya.wav",
  "greetings/darya.wav",
  "greetings/dasha.wav",
  "greetings/david.wav",
  "greetings/demid.wav",
  "greetings/denis.wav",
  "greetings/diana.wav",
  "greetings/dima.wav",
  "greetings/dmitriy.wav",
  "greetings/egor.wav",
  "greetings/ekaterina.wav",
  "greetings/elena.wav",
  "greetings/elisey.wav",
  "greetings/elizaveta.wav",
  "greetings/emil.wav",
  "greetings/emiliya.wav",
  "greetings/eseniya.wav",
  "greetings/eva.wav",
  "greetings/evelina.wav",
  "greetings/evgeniy.wav",
  "greetings/evgeniya.wav",
  "greetings/fedya.wav",
  "greetings/fyodor.wav",
  "greetings/georgiy.wav",
  "greetings/gleb.wav",
  "greetings/gosha.wav",
  "greetings/grigoriy.wav",
  "greetings/grisha.wav",
  "greetings/igor.wav",
  "greetings/ilya.wav",
  "greetings/ira.wav",
  "greetings/irina.wav",
  "greetings/ivan.wav",
  "greetings/kamila.wav",
  "greetings/karina.wav",
  "greetings/katya.wav",
  "greetings/kira.wav",
  "greetings/kirill.wav",
  "greetings/kolya.wav",
  "greetings/konstantin.wav",
  "greetings/kostya.wav",
  "greetings/kristina.wav",
  "greetings/kseniya.wav",
  "greetings/ksenya.wav",
  "greetings/ksyusha.wav",
  "greetings/lena.wav",
  "greetings/leonid.wav",
  "greetings/lera.wav",
  "greetings/lev.wav",
  "greetings/liliya.wav",
  "greetings/lilya.wav",
  "greetings/liza.wav",
  "greetings/lyosha.wav",
  "greetings/lyova.wav",
  "greetings/maksim.wav",
  "greetings/margarita.wav",
  "greetings/marina.wav",
  "greetings/mariya.wav",
  "greetings/mark.wav",
  "greetings/masha.wav",
  "greetings/matvey.wav",
  "greetings/mayya.wav",
  "greetings/mihail.wav",
  "greetings/mila.wav",
  "greetings/milana.wav",
  "greetings/mira.wav",
  "greetings/miron.wav",
  "greetings/miroslava.wav",
  "greetings/misha.wav",
  "greetings/nadezhda.wav",
  "greetings/nadya.wav",
  "greetings/nastya.wav",
  "greetings/natalya.wav",
  "greetings/natasha.wav",
  "greetings/nika.wav",
  "greetings/nikita.wav",
  "greetings/nikol.wav",
  "greetings/nikolay.wav",
  "greetings/oleg.wav",
  "greetings/olesya.wav",
  "greetings/olga.wav",
  "greetings/olya.wav",
  "greetings/pasha.wav",
  "greetings/pavel.wav",
  "greetings/petya.wav",
  "greetings/platon.wav",
  "greetings/polina.wav",
  "greetings/pyotr.wav",
  "greetings/rita.wav",
  "greetings/roma.wav",
  "greetings/roman.wav",
  "greetings/rostislav.wav",
  "greetings/ruslan.wav",
  "greetings/sasha.wav",
  "greetings/saveliy.wav",
  "greetings/semyon.wav",
  "greetings/senya.wav",
  "greetings/sergey.wav",
  "greetings/seryozha.wav",
  "greetings/seva.wav",
  "greetings/slava.wav",
  "greetings/sofiya.wav",
  "greetings/sofya.wav",
  "greetings/sonya.wav",
  "greetings/stefaniya.wav",
  "greetings/stepan.wav",
  "greetings/styopa.wav",
  "greetings/sveta.wav",
  "greetings/svetlana.wav",
  "greetings/svyatoslav.wav",
  "greetings/taisiya.wav",
  "greetings/tanya.wav",
  "greetings/tatyana.wav",
  "greetings/tima.wav",
  "greetings/timofey.wav",
  "greetings/timur.wav",
  "greetings/ulyana.wav",
  "greetings/vadim.wav",
  "greetings/valeriya.wav",
  "greetings/vanya.wav",
  "greetings/varvara.wav",
  "greetings/varya.wav",
  "greetings/vasilisa.wav",
  "greetings/vasiliy.wav",
  "greetings/vasya.wav",
  "greetings/vera.wav",
  "greetings/veronika.wav",
  "greetings/vika.wav",
  "greetings/viktor.wav",
  "greetings/viktoriya.wav",
  "greetings/vitya.wav",
  "greetings/vlad.wav",
  "greetings/vlada.wav",
  "greetings/vladimir.wav",
  "greetings/vladislav.wav",
  "greetings/vova.wav",
  "greetings/vsevolod.wav",
  "greetings/vyacheslav.wav",
  "greetings/yan.wav",
  "greetings/yana.wav",
  "greetings/yaroslav.wav",
  "greetings/yuliya.wav",
  "greetings/yulya.wav",
  "greetings/zahar.wav",
  "greetings/zhenya.wav",
  "greetings/zlata.wav",
  "intro.mp4",
  "lines.json",
  "review.mp4",
  "speech/balance_0.wav",
  "speech/balance_1.wav",
  "speech/build_0.wav",
  "speech/build_1.wav",
  "speech/build_2.wav",
  "speech/build_3.wav",
  "speech/build_4.wav",
  "speech/build_5.wav",
  "speech/build_6.wav",
  "speech/build_7.wav",
  "speech/build_8.wav",
  "speech/build_9.wav",
  "speech/case1_0.wav",
  "speech/compare_0.wav",
  "speech/compare_1.wav",
  "speech/compare_2.wav",
  "speech/defence_0.wav",
  "speech/defence_1.wav",
  "speech/defence_2.wav",
  "speech/defence_3.wav",
  "speech/diary_0.wav",
  "speech/diary_1.wav",
  "speech/diary_2.wav",
  "speech/diary_3.wav",
  "speech/diary_4.wav",
  "speech/end_0.wav",
  "speech/end_1.wav",
  "speech/end_10.wav",
  "speech/end_2.wav",
  "speech/end_3.wav",
  "speech/end_4.wav",
  "speech/end_5.wav",
  "speech/end_6.wav",
  "speech/end_7.wav",
  "speech/end_8.wav",
  "speech/end_9.wav",
  "speech/history_0.wav",
  "speech/history_1.wav",
  "speech/history_2.wav",
  "speech/history_3.wav",
  "speech/history_4.wav",
  "speech/history_5.wav",
  "speech/history_6.wav",
  "speech/history_7.wav",
  "speech/history_8.wav",
  "speech/intro_0.wav",
  "speech/intro_1.wav",
  "speech/intro_2.wav",
  "speech/land_0.wav",
  "speech/land_1.wav",
  "speech/land_2.wav",
  "speech/land_3.wav",
  "speech/land_4.wav",
  "speech/land_5.wav",
  "speech/land_6.wav",
  "speech/mean_0.wav",
  "speech/mean_1.wav",
  "speech/mean_2.wav",
  "speech/mean_3.wav",
  "speech/mean_4.wav",
  "speech/proof1_0.wav",
  "speech/proof1_1.wav",
  "speech/proof4_0.wav",
  "speech/proof4_1.wav",
  "speech/proof5_0.wav",
  "speech/proof5_1.wav",
  "speech/q1_0.wav",
  "speech/q1_1.wav",
  "speech/q1_2.wav",
  "speech/q1_3.wav",
  "speech/q2_0.wav",
  "speech/q2_1.wav",
  "speech/q2_2.wav",
  "speech/q2_3.wav",
  "speech/q3_0.wav",
  "speech/q3_1.wav",
  "speech/q3_2.wav",
  "speech/q3_3.wav",
  "speech/q4_0.wav",
  "speech/q4_1.wav",
  "speech/q4_2.wav",
  "speech/q4_3.wav",
  "speech/q5_0.wav",
  "speech/q5_1.wav",
  "speech/q5_2.wav",
  "speech/q5_3.wav",
  "speech/results_0.wav",
  "speech/results_1.wav",
  "speech/results_2.wav",
  "speech/results_3.wav",
  "speech/start_0.wav",
  "speech/start_1.wav",
  "speech/start_10.wav",
  "speech/start_11.wav",
  "speech/start_2.wav",
  "speech/start_3.wav",
  "speech/start_4.wav",
  "speech/start_5.wav",
  "speech/start_6.wav",
  "speech/start_7.wav",
  "speech/start_8.wav",
  "speech/start_9.wav",
  "speech/tilt_0.wav",
  "speech/tilt_1.wav",
  "speech/tilt_2.wav",
  "speech/tilt_3.wav",
  "speech/tilt_4.wav",
  "speech/tilt_5.wav",
  "speech/tilt_6.wav",
  "speech/tilt_7.wav",
  "speech/tilt_8.wav"
];
    const frame = document.createElement('iframe');
    frame.title = Episode.titles.ep19;
    frame.style.cssText = 'display:block;width:100%;height:100%;border:0';
    frame.allowFullscreen = true;
    frame.allow = 'autoplay; fullscreen';
    let gone = false, api, lastMarks='';
    const saved=()=>{
      const data=store.get(KEY);
      return data?.version===1 && Date.now()-data.ts<60*864e5 ? data : null;
    };
    const start=$('[data-a=start]');
    frame.style.position='absolute';
    frame.style.inset='0';
    frame.style.visibility='hidden';
    frame.setAttribute('scrolling','no');
    function ready(controller){
      api=controller;
      if(wrap.classList.contains('started')){frame.style.visibility='visible';applyVol();api.begin(null);return;}
      const data=saved();
      start.textContent=data?'▶ Продолжить с '+fmt(data.at):'▶ Начать';
      $('[data-a=fresh]').hidden=!data;
      start.disabled=false;
    }
    async function question(q,labels,words){
      asking(true);
      const result=await askQ({kind:'choice',q,opts:labels.map((label,j)=>[j,label,[label.toLowerCase(),...words[j]]])});
      asking(false);
      wrap.focus({preventScroll:true});
      return result;
    }
    async function pupil() {
      try {
        const { data } = await sb.auth.getUser();
        if (!data?.user) return '';
        const result = await sb.from('episode_answers').select('answer')
          .eq('user_id', data.user.id).eq('episode', 'ep1').eq('node', 'n01')
          .neq('answer', '').order('created_at', { ascending: false }).limit(1);
        return result.data?.[0]?.answer.trim().split(/\s+/)[0].slice(0, 24) || '';
      } catch { return ''; }
    }
    async function open() {
      const name = pupil();
      const { data, error } = await sb.storage.from('episodes')
        .createSignedUrls(files.map(f => 'ep19/' + f), 14400);
      if (error || files.some((_, i) => !data?.[i]?.signedUrl)) throw Error('media');
      const urls = Object.fromEntries(files.map((f,i) => [f, new URL(data[i].signedUrl, location.href).href]));
      const response = await fetch(urls['lines.json']);
      if (!response.ok) throw Error('lines');
      frame.lesson = { urls, lines: await response.json(), name: await name, answer, ready, question, pause,
        listenLab,
        layout(height){
          // Только мобильные задания и открытый дневник требуют места сверх кадра.
          const full=!!document.fullscreenElement||wrap.classList.contains('ep-max');
          const scale=height&&full?Math.min(1,(innerHeight-62)/height):1;
          stage.style.height=height?Math.ceil(height*scale+62)+'px':'';
          stage.style.aspectRatio=height?'auto':'';
          frame.style.height=height?height+'px':'100%';
          frame.style.transformOrigin='top center';
          frame.style.transform=scale<1?'scale('+scale+')':'';
        },
        finishScene,
        save(data){ if(!gone) data ? store.set(KEY,{...data,version:1,ts:Date.now()}) : store.del(KEY); },
        move(){if(wrap.classList.contains('started'))poke();},
        key(e){const ev=new KeyboardEvent('keydown',{code:e.code,bubbles:true,cancelable:true});if(!wrap.dispatchEvent(ev))e.preventDefault();},
        tap(e,type){
          wrap.focus({preventScroll:true});
          const x=frame.getBoundingClientRect().left+e.clientX;
          stage.dispatchEvent(new PointerEvent('pointerdown',{pointerType:type,bubbles:true}));
          stage.dispatchEvent(new MouseEvent(e.type,{clientX:x,bubbles:true}));
        } };
      if (gone) return;
      frame.src = '/episodes/air10-v5/index.html';
      stage.prepend(frame);
    }
    open().catch(() => {
      if (!gone) root.textContent = 'Не удалось открыть серию. Проверьте доступ к уроку и обновите страницу.';
    });
    return {
      saved,
      restart(){
        if(gone)return;
        frame.style.visibility='hidden';
        frame.contentWindow.location.reload();
      },
      begin(data){
        if(!data)store.del(KEY);
        frame.style.visibility='visible';
        api.begin(data);
      },
      pause:on=>api?.pause(on),
      volume:(v,m)=>api?.volume(v,m),
      save:()=>api?.save(),
      time:()=>api?.time()||0,
      total:()=>api?.total()||1,
      limit:()=>api?.limit()||0,
      locked:()=>!api||api.locked(),
      seek:t=>api.seek(t),
      mark(el){
        const key=api.marks().join(',');
        if(key===lastMarks)return;
        lastMarks=key;
        el.replaceChildren(...api.marks().map(x=>{
          const mark=document.createElement('i');mark.style.left=x+'%';return mark;
        }));
      },
      destroy(){gone=true; frame.remove();}
    };
  }
});
