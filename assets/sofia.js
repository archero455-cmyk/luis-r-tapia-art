// Sofía runs locally. Never put the artist's email or a credential in this file.
(() => {
  'use strict';
  const endpoint = ''; // Optional public Google Apps Script deployment URL ending in /exec
  const canSend = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint);
  const gallery = 'https://luis-r-tapia-art.forsora123.chatgpt.site/';
  const base = new URL('../', document.currentScript.src);
  const url = path => new URL(path, base).href;
  const slug = location.pathname.split('/').pop().replace(/\.html$/, '');
  let es = /^es\b/i.test(navigator.language);
  let works = [], current, pending, busy = false, draft = '', draftWork = '', loaded;
  const t = (en, sp) => es ? sp : en;
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const money = w => '$' + w.price.toLocaleString('en-US') + ' USD';
  const available = w => w.type === 'shop' && Number.isFinite(w.price);
  const state = w => available(w) ? money(w) : w.type === 'sold' ? t('Sold','Vendida') :
    w.type === 'donated' ? t('Donated','Donada') : t('Ask Luis','Consultar con Luis');
  const size = w => es ? w.size.replace(/ in$/, ' pulg.') : w.size;
  const groups = [
    ['Food & Still Life','Comida y bodegones',/\b(food|fruit|still life|fruta|comida|bodegon|bodegones|flowers|flores)\b/],
    ['Musicians','Músicos',/\b(music|musicians?|musica|musicos?|jazz|rock)\b/],
    ['Beach','Playa',/\b(beach|sea|coast|seascapes?|playa|mar|costa)\b/],
    ['Studio','Estudio',/\b(studio|estudio)\b/],
    ['Sports','Deportes',/\b(sports?|deportes?|athletics|atletismo)\b/],
    ['Vehicles','Vehículos',/\b(vehicles?|cars?|vehiculos?|autos?|coches?|carros?)\b/]
  ];
  const aliases = {
    'berry-cheesecake':['cheesecake','berry cheesecake','pastel de queso','tarta de queso','frutos rojos'],
    'apple-pie-by-the-window':['apple pie','pastel de manzana','tarta de manzana'],
    'the-legendary-voodoo-child':['hendrix','jimi','voodoo child'],
    'the-face-of-progress':['face of progress','cara del progreso'],
    'in-crust-we-trust':['pizza'], 'dental_scared':['dental','dentist','dentista'],
    'woman-on-a-black-horse':['caballo','horse','princess of the sea'],
    'the-guitarist':['guitarrista','guitarist'], 'the-bassist':['bassist','contrabajista','bajista'],
    'the-cyclists':['cyclist','cyclists','cycling','bicycle','bicycles','ciclismo','ciclista','ciclistas','bicicleta','bicicletas'],
    'the-runner':['runner','running','marathon','corredor','maraton','maratonista','carrera'],
    'lamborghini-aventador':['lamborghini','aventador','lambo'],
    'camaro-ss-396':['camaro','chevrolet'], 'the-heartbeat-of-merengue':['merengue'],
    'beauty-on-the-beach':['beauty'], 'ocean-front':['ocean front'],
    'flamingo-bird':['flamingo','flamenco'], 'oranges-by-the-window':['oranges','naranjas'],
    'bread-olives-and-rosemary':['bread','pan y aceitunas'], 'apples-and-daisies':['apples','manzanas'],
    'daisies-before-breakfast':['breakfast','desayuno'], 'at-the-moment-of-impact':['impact','impacto','boxing','boxer','boxeo','boxeador']
  };
  const matches = q => works.filter(w => [w.title, ...(aliases[w.slug] || [])].some(s =>
    (' '+q+' ').includes(' '+norm(s)+' ')));
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = url('assets/sofia.css'); document.head.append(css);

  const paths = {
    chat:'M20 11a8 8 0 0 1-8 8H9l-5 3 1-6a8 8 0 1 1 15-5ZM9 10h6m-6 4h4',
    close:'M6 6l12 12M6 18 18 6', reset:'M3 4v6h6M4 10a8 8 0 1 1 2 8',
    paintings:'M3 4h18v16H3zM3 16l6-6 6 6 3-3 3 3M16 8h.1',
    budget:'M3 4h9l10 10-8 8L3 11zM8 8h.1',
    shipping:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10M8 5l9 4',
    mail:'M2 5h20v14H2zM2 6l10 7L22 6', send:'M3 4l18 8-18 8 3-8zM6 12h15'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
  const el = (tag, cls, label) => {
    const n = document.createElement(tag);
    if(cls) n.className=cls;
    if(label!=null) n.textContent=label;
    return n;
  };
  const button = (label, action, cls='sf-pill') => {
    const n=el('button',cls,label); n.type='button';
    n.addEventListener('click',action); return n;
  };
  const launch = button('', open, 'sf-launch');
  launch.setAttribute('aria-haspopup','dialog'); launch.setAttribute('aria-controls','sofia');
  const panel = el('dialog'); panel.id='sofia'; panel.setAttribute('aria-labelledby','sf-title');
  // Only static structural markup goes through innerHTML.
  panel.innerHTML = '<header><span class="sf-seal">S</span><div><h2 id="sf-title">Sofía</h2><small></small></div>'+
    '<button class="sf-lang"></button><button class="sf-reset">'+icon('reset')+'</button>'+
    '<button class="sf-close" autofocus>'+icon('close')+'</button></header>'+
    '<div class="sf-log" role="log" aria-live="polite" aria-relevant="additions"></div>'+
    '<form class="sf-compose"><input maxlength="500" autocomplete="off" required><button>'+icon('send')+'</button></form>';
  const get=s=>panel.querySelector(s), log=get('.sf-log'), input=get('input'), compose=get('form');
  document.body.append(launch,panel);
  function labels(){
    panel.lang=launch.lang=es?'es':'en';
    launch.innerHTML=icon('chat')+'<span>'+t('Ask Sofía','Pregúntale a Sofía')+'</span>';
    get('small').textContent=t('Automated gallery guide','Guía virtual de la galería');
    get('.sf-lang').textContent=t('ES','EN');
    for(const [n,label] of [[get('.sf-lang'),t('Español','English')],[get('.sf-close'),t('Close','Cerrar')],
      [get('.sf-reset'),t('Start over','Empezar de nuevo')],[get('.sf-compose button'),t('Send question','Preguntar')]]){
      n.setAttribute('aria-label',label);n.title=label;
    }
    input.placeholder=t('Ask about a painting…','Pregunta por una obra…');
    input.setAttribute('aria-label',input.placeholder);
    log.setAttribute('aria-label',t('Conversation','Conversación'));
  }
  labels();
  function load(){
    if(!loaded) loaded=(async()=>{
      if(location.protocol==='file:') {
        // Local previews cannot fetch JSON on disk. Use the packaged catalog.
        await new Promise((resolve,reject)=>{
          const s=el('script'); s.src=url('assets/sofia-preview.js');s.onload=resolve;s.onerror=reject;document.head.append(s);
        });
        works=window.sofiaPreview;delete window.sofiaPreview;
      } else {
        const r=await fetch(url('catalog.json'),{cache:'no-cache'});
        if(!r.ok) throw Error('catalog');
        works=await r.json();
      }
      if(!Array.isArray(works)||!works.length||!works.every(w=>/^[a-z0-9_-]+$/.test(w.slug)&&/^assets\/[\w.-]+$/.test(w.photo)&&typeof w.title==='string')) throw Error('catalog');
    })().catch(()=>{works=[];loaded=null;});
    return loaded;
  }
  async function open(){
    if(panel.open)return;
    panel.showModal();launch.hidden=true;
    if(!log.childElementCount){
      input.disabled=true;
      const waiting=el('p','sf-note',t('Opening the catalog…','Abriendo el catálogo…'));
      log.append(waiting);
      await load();input.disabled=false;
      if(waiting.isConnected) home();
    }
  }
  panel.addEventListener('close',()=>{launch.hidden=false;launch.focus({preventScroll:true});});
  get('.sf-close').onclick=()=>panel.close();
  panel.addEventListener('click',e=>{if(e.target!==panel)return;
    const box=panel.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close();});
  get('.sf-reset').onclick=async()=>{if(!busy){await load();input.value='';home();}};
  get('.sf-lang').onclick=()=>{
    if(busy)return;
    es=!es;labels();
    if(get('.sf-contact')) {const value=get('textarea').value, address=get('input[type=email]')?.value;
      contact(value,current,true);
      if(address)get('input[type=email]').value=address;}
    else home(current);
  };
  const bottom=()=>{log.scrollTop=log.scrollHeight;};
  function say(s,mine=false){
    const n=el('p',mine?'sf-mine':'sf-answer',s);log.append(n);bottom();return n;
  }
  function row(){
    const n=el('div','sf-options');log.append(n);return n;
  }
  function startTurn(label){
    log.querySelectorAll('.sf-options,.sf-menu').forEach(x=>x.remove());
    if(label)say(label,true);
  }
  function choices(pairs){
    const n=row();
    for(const [label,action] of pairs)n.append(button(label,()=>{startTurn(label);action();}));
    bottom();
  }
  function card(w,select){
    const n=select?button('',()=>{startTurn(w.title);current=w;select(w);},'sf-card'):el('a','sf-card');
    if(!select)n.href=url('artworks/'+w.slug+'.html');
    const image=el('img');image.src=url(w.photo);image.alt='';
    const info=el('span');info.append(el('b','',w.title),el('small','',[size(w),state(w)].filter(Boolean).join(' · ')));
    n.append(image,info);
    return n;
  }
  function home(w=works.find(x=>x.slug===slug)){
    current=w;pending=null;draft='';draftWork='';compose.hidden=false;log.replaceChildren();
    if(!works.length){
      say(t('I couldn’t open the catalog. Try again or prepare a note for Luis.','No pude abrir el catálogo. Puedes volver a intentar o escribirle a Luis.'));
      choices([[t('Try again','Reintentar'),async()=>{await load();home();}],contactOption()]);return;
    }
    const hello=el('div','sf-welcome');
    if(!w){
      const strip=el('div','sf-strip');
      for(const id of ['the-bassist','beauty-on-the-beach','apples-and-daisies']){
        const work=works.find(x=>x.slug===id);
        if(work){const im=el('img');im.alt='';im.src=url(work.photo);strip.append(im);}
      }
      hello.append(strip);
    } else hello.append(card(w));
    hello.append(el('h3','',t('How can I help?','¿Cómo puedo ayudarte?')),
      el('p','',t('Ask me about Luis’s paintings or write him a note.','Pregúntame por las obras de Luis o escríbele un mensaje.')));
    log.append(hello);
    const menu=el('div','sf-menu');
    const options=[
      ['paintings',w?t('About this painting','Sobre esta obra'):t('Explore the collections','Explorar las colecciones'),()=>w?details(w):collections()],
      ['budget',t('Find art by budget','Buscar por presupuesto'),budget],
      ['shipping',t('Shipping & framing','Envíos y marcos'),()=>shipping(current)],
      ['mail',t('Contact Luis','Contactar a Luis'),()=>contact('',current)]
    ];
    for(const [ico,label,act] of options){
      const b=button('',()=>{startTurn(label);act();},'sf-choice');
      b.innerHTML=icon(ico);b.append(el('span','',label));menu.append(b);
    }
    log.append(menu);log.scrollTop=0;
  }
  function contactOption(message='',w=current){
    return [t('Write to Luis','Escribir a Luis'),()=>contact(message,w)];
  }
  function collections(){
    pending=null;current=null;
    say(t('Which collection would you like to see?','¿Qué colección te interesa?'));
    choices(groups.map(g=>[g[es?1:0],()=>list(works.filter(w=>w.collection.startsWith(g[0])))]));
  }
  function list(items,action=details){
    pending=null;
    if(!items.length){say(t('No paintings match that search.','No hay obras que coincidan con tu búsqueda.'));choices([[t('See all collections','Ver colecciones'),collections],contactOption()]);return;}
    const box=row();box.classList.add('sf-list');
    items.forEach(w=>box.append(card(w,action)));
    box.scrollIntoView({block:'nearest'});
    if(box.offsetHeight>log.clientHeight)log.scrollTop=box.offsetTop-52;
  }
  function budget(){
    current=null;pending='budget';
    say(t('What is your maximum budget in US dollars? You can also type an amount.','¿Cuál es tu presupuesto máximo en dólares? También puedes escribir una cantidad.'));
    choices([200,300,500,800].map(v=>['$'+v,()=>recommend(v)]));
  }
  function recommend(max,strict=false,group=null){
    current=null;pending=null;
    const items=works.filter(w=>available(w)&&(strict?w.price<max:w.price<=max)&&(!group||w.collection.startsWith(group[0]))).sort((a,b)=>a.price-b.price);
    if(!items.length){
      say(t('There are no available originals in that range.','No hay originales disponibles en ese rango.'));
      choices([[t('Change budget','Cambiar presupuesto'),budget],[t('Collections','Colecciones'),collections]]);return;
    }
    say(t('Available originals','Originales disponibles')+' · '+items.length);
    list(items);
  }
  const loose=w=>w?.extra==='Unstretched and unframed';
  function details(w){
    current=w;pending=null;
    const medium=es?({'Original painting':'Pintura original','Original painting on canvas':'Pintura original sobre lienzo','Acrylic on canvas':'Acrílico sobre lienzo','Acrylic on canvas (mixed media)':'Acrílico sobre lienzo (técnica mixta)','Mixed media':'Técnica mixta','Original mixed media painting':'Pintura original en técnica mixta'}[w.medium]||w.medium):w.medium;
    const extra=loose(w)?t('Unstretched and unframed','Lienzo sin bastidor ni marco'):
      w.extra==='Signed by the artist · High-gloss finish'?t(w.extra,'Firmada por el artista · Acabado de alto brillo'):w.extra;
    say([medium,w.year,extra].filter(Boolean).join(' · ')+'.'+
      (!w.size?t(' The dimensions aren’t listed.',' Las medidas no están publicadas.'):'')+
      (!available(w)?t(' This original is not for sale.',' Este original no está a la venta.'):''));
    log.append(card(w));
    choices([[t('Shipping & framing','Envíos y marcos'),()=>shipping(w)],contactOption('',w),[t('Collections','Colecciones'),collections]]);
  }
  function shipping(w,message=''){
    pending=null;
    const frame=loose(w)?t('This is an unstretched, unframed canvas.','Es un lienzo sin bastidor ni marco.'):
      w?t('The framing details are not listed.','La ficha no especifica si incluye marco.'):
      t('Unstretched canvases are marked in the catalog.','La ficha indica si una obra se entrega como lienzo sin bastidor.');
    say(frame+' '+t('Luis can confirm shipping options, costs and timing before you order. Include your city and country in your note.','Luis puede confirmar las opciones, el costo y el plazo de envío antes de la compra. Indica tu ciudad y país en el mensaje.'));
    choices([contactOption(message||t('Could you confirm the framing and shipping options?','¿Podrías confirmarme los detalles del marco y del envío?'),w),[t('Explore art','Explorar obras'),collections]]);
  }
  function privateQuestion(w,q){
    if(w&&!available(w)){details(w);return;}
    if(!w){
      say(t('Which painting is this about?','¿Sobre qué pintura quieres preguntar?'));
      list(works.filter(available),item=>privateQuestion(item,q));return;
    }
    current=w;
    say(t('The listed price is ','El precio publicado es ')+money(w)+'. '+t('Only Luis can approve a price change. You can send him your question privately.','Solo Luis puede autorizar un cambio de precio. Puedes enviarle tu pregunta en privado.'));
    choices([contactOption(q,w),[t('View details','Ver detalles'),()=>details(w)]]);
  }
  function reply(raw){
    const q=norm(raw);
    if(/\b(hola|tienen|cuanto|quiero|precio|precios|cuesta|rebaja|descuento|envio|envios|presupuesto|pintura|obras|marco|medidas|disponible|aceptarias|aceptaria|gracias|comprar|busco|donadas|vendidas|encargo)\b/.test(q))es=true;
    else if(/\b(hello|how much|discount|price|paintings?|budget|available|shipping|would|framing|framed|sold|donated|thanks)\b/.test(q))es=false;
    labels();
    const found=matches(q),group=groups.find(g=>g[2].test(q));
    const amount=raw.replace(/camaro\s*(?:ss\s*)?396/ig,'Camaro').replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+(?:[.,]\d{1,2})?/);
    const cap=amount?Number(amount[0].replace(',','.')):null;
    const byPrice=/\b(budget|under|below|up to|less than|at most|max|maximum|presupuesto|menos de|hasta|maximo|por debajo de|no mas de)\b/.test(q);
    const offer=/\b(negotiable|negotiate|negociable|negociar|rebajas?|descuentos?|discounts?|oferta|bajaria|rebajaria|regatear|offer|best price|lower|cheaper|flexible|take less|better deal|make a deal|lo dejas|la dejas|me lo dejas|me la dejas|bajar el precio|bajar de precio|aceptas menos|can you go down|would you consider|mejor precio|menos dinero|mas barato|mas barata|aceptarias?|aceptan|aceptas|would you take|would he take|would luis take|can you do|te doy|te ofrezco|precio final|precio minimo|precio especial|pagar menos|last price|reduce|could you do)\b/.test(q)||(/\b(accept|take|pago|ofrezco|pay|por|for)\b/.test(q)&&cap!==null&&(found.length||current)&&!byPrice);
    const waiting=pending; pending=null;
    if(!works.length){choices([contactOption(raw)]);return;}
    if(/\b(what is available|what s available|show available|disponibles|en venta|for sale)\b/.test(q)&&!found.length&&!byPrice&&!offer){
      current=null;list(works.filter(w=>available(w)&&(!group||w.collection.startsWith(group[0]))));return;
    }
    if(found.length>1){say(t('Select one painting to continue.','Selecciona una obra para continuar.'));list(found,offer?w=>privateQuestion(w,raw):details);return;}
    if(found.length)current=found[0];
    if(/\b(commission|commissions|custom painting|custom portrait|custom work|encargo|encargos|personalizada|retrato|por encargo)\b/.test(q)){
      current=null;say(t('Tell Luis about your idea, preferred size and timing. He can confirm whether he can take the commission.','Cuéntale a Luis tu idea, el tamaño y la fecha que tienes en mente. Él te confirmará si puede aceptar el encargo.'));
      choices([contactOption(raw,null)]);return;
    }
    if(offer){privateQuestion(current,raw);return;}
    if(/\b(ship|shipped|ships|shipping|delivery|framing|frame|framed|stretched|unstretched|unframed|envios?|envian|entrega|marcos?|enmarcado|bastidor|transporte)\b/.test(q)){
      if(current&&!available(current)){details(current);return;}
      shipping(current,raw);return;
    }
    if(/\b(contact|contacto|contactar|escribir|escribirle|email|correo|hablar con|talk to|message luis)\b/.test(q)){contact('',current);return;}
    if(current && !found.length && !waiting && !byPrice && /^\s*\$?\d+([.,]\d+)?\s*(usd|dollars|dólares)?\s*\?\s*$/i.test(raw)){
      privateQuestion(current,raw);return;
    }
    if(!found.length && (byPrice||waiting==='budget'&&cap!==null||/^\s*\$?\d+([.,]\d+)?\s*(usd|dollars|dólares)?\s*$/i.test(raw))){
      if(cap===null)budget();else recommend(cap,/\b(under|below|less than|menos de|por debajo de)\b/.test(q),group);
      return;
    }
    if(found.length){details(current);return;}
    if(/\b(sold|vendidas|vendidos|donated|donadas|donados)\b/.test(q)&&(!current||/\b(show|list|works|paintings|obras|ver|pinturas)\b/.test(q))){
      current=null;list(works.filter(w=>w.type===(/sold|vendid/.test(q)?'sold':'donated')));return;
    }
    if(/\b(sax|saxofon|saxophonist|saxophone|saxofonista)\b/.test(q)){
      list(works.filter(w=>w.slug.includes('sax')));return;
    }
    if(group){current=null;list(works.filter(w=>w.collection.startsWith(group[0])));return;}
    if(/\b(hello|hi|hola|menu|start|inicio|collections|colecciones|explore|explorar|ayuda|help)\b/.test(q)){collections();return;}
    if(/\b(price|prices|precio|precios|cuanto|cost|cuesta|how much|buy|comprar|size|dimensions|medidas|tamano|dimensiones|available|disponibles?|availability|disponibilidad|sold|donated|vendida|donada|details|detalles|technique|tecnica|medium|material)\b/.test(q)){
      if(current)details(current);
      else list(/\b(size|dimensions|medidas|tamano|dimensiones|details|detalles)\b/.test(q)?works:works.filter(available));
      return;
    }
    if(/\b(thanks|thank you|gracias)\b/.test(q)){say(t('My pleasure.','Con gusto.'));choices([[t('Browse paintings','Explorar obras'),collections]]);return;}
    say(t('Luis can answer that personally. Would you like to prepare a note?','Luis puede responderte personalmente. ¿Quieres preparar un mensaje?'));
    choices([contactOption(raw),[t('Explore paintings','Explorar obras'),collections]]);
  }
  compose.onsubmit=e=>{
    e.preventDefault();const q=input.value.trim();if(!q||busy||compose.hidden)return;
    startTurn(q);input.value='';reply(q);
  };
  function contact(message='',w=current,changing=false){
    if(busy)return;
    pending=null;compose.hidden=true;
    if(changing)get('.sf-contact')?.remove();
    const form=el('form','sf-contact');
    const label=(txt,field)=>{const wrap=el('label','',txt);wrap.append(field);form.append(wrap);return field;};
    form.append(el('h3','',t('A note for Luis','Un mensaje para Luis')));
    const topic=el('select');
    topic.add(new Option(t('General inquiry','Consulta general'),''));
    for(const work of works)topic.add(new Option(work.title,work.slug));
    topic.value=changing?draftWork:w?.slug||'';
    topic.onchange=()=>{draftWork=topic.value;};draftWork=topic.value;
    label(t('Painting','Pintura'),topic);
    const note=el('textarea');note.rows=4;note.maxLength=1000;note.required=true;
    note.value=changing?message:message||draft;
    note.placeholder=t('What would you like to ask Luis?','¿Qué te gustaría preguntarle a Luis?');
    label(t('Message','Mensaje'),note);
    const status=el('p','sf-note');status.setAttribute('role','status');
    function body(){
      const art=works.find(x=>x.slug===topic.value);
      return [art?[art.title,size(art),state(art)].filter(Boolean).join(' · '):'',note.value.trim()].filter(Boolean).join('\n\n');
    }
    const back=button(t('Back','Volver'),()=>{
      draft=note.value;form.remove();compose.hidden=false;
      choices([[t('Edit note','Editar mensaje'),()=>contact(draft,works.find(x=>x.slug===draftWork)||null)],[t('Collections','Colecciones'),collections]]);
    },'sf-back');
    function fallback(){
      const copy=button(t('Copy message','Copiar mensaje'),async()=>{
        if(!note.value.trim()){note.focus();return;}
        try{await navigator.clipboard.writeText(body());status.textContent=t('Copied. Paste your message in “Ask about this work” in the artist’s gallery.','Copiado. Pega tu mensaje en “Ask about this work” en la galería del artista.');}
        catch{note.focus();note.select();status.textContent=t('Copy the selected text manually.','Copia manualmente el texto seleccionado.');}
      },'sf-primary');
      const link=el('a','sf-link',t('Open artist’s gallery','Abrir la galería del artista'));
      link.href=gallery;link.target='_blank';link.rel='noopener noreferrer';
      form.append(copy,link);
    }
    form.onsubmit=e=>e.preventDefault();
    if(!canSend){
      status.textContent=t('Copy the note, then open the artist’s gallery and choose “Ask about this work”. Sign-in may be required. Nothing is sent here.','Copia el mensaje y abre la galería del artista. Elige “Ask about this work”. Es posible que debas iniciar sesión. Aquí no se envía nada.');
      form.append(status);fallback();
    }else{
      const email=el('input');email.type='email';email.autocomplete='email';email.maxLength=180;email.required=true;
      label(t('Your email for the reply','Tu correo para recibir la respuesta'),email);
      const trap=el('input');trap.hidden=true;trap.tabIndex=-1;trap.name='website';trap.autocomplete='off';
      status.textContent=t('Only your selected painting, message and reply email will go to Luis via Google.','Solo se enviarán a Luis la obra elegida, tu mensaje y tu correo a través de Google.');
      const submit=el('button','sf-primary',t('Send to Luis','Enviar a Luis'));
      form.append(trap,status,submit);
      form.onsubmit=async e=>{
        e.preventDefault();if(busy||!note.value.trim()||trap.value||!form.reportValidity())return;
        busy=true;const fields=[submit,topic,note,email,back,get('.sf-reset'),get('.sf-lang')];
        fields.forEach(f=>f.disabled=true);
        const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),18000);
        status.textContent=t('Sending…','Enviando…');
        try{
          const response=await fetch(endpoint,{method:'POST',body:new URLSearchParams({email:email.value.trim(),message:body(),website:trap.value}),credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal});
          if(!response.ok||(await response.json()).sent!==true)throw Error('delivery');
          form.remove();draft='';draftWork='';compose.hidden=false;
          say(t('Your note was sent to Luis.','Tu mensaje se envió a Luis.'));
          choices([[t('Explore paintings','Explorar obras'),collections]]);
        }catch{
          status.textContent=t('Delivery could not be confirmed. Your note is still here.','No se pudo confirmar el envío. Tu mensaje sigue aquí.');
          if(!form.querySelector('a'))fallback();bottom();
        }finally{clearTimeout(timer);busy=false;fields.forEach(f=>f.disabled=false);}
      };
    }
    form.append(back);log.append(form);
    log.scrollTop=form.offsetTop-10;
  }
  if(location.hash==='#sofia')open();
  const contactSection=document.getElementById('contact');
  if(contactSection){
    const trigger=button(t('Ask Sofía','Pregúntale a Sofía'),open,'button button-dark sf-inline');
    contactSection.querySelector('a')?.before(trigger);
  }
  // Keep the assistant clear of checkout controls on narrow product pages.
  const checkout=document.querySelector('.product-purchase');
  if(checkout && 'IntersectionObserver' in window){
    new IntersectionObserver(([entry])=>launch.classList.toggle('sf-compact',entry.isIntersecting)).observe(checkout);
  }
})();
