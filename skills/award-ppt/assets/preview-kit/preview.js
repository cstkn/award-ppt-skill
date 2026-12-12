/* Plain HTML slides in isolated roots. No network, build step or external libraries. */
window.Preview = (() => {
  const move = (x=0,y=0,scale=1,angle=0) => ({
    transform:'translate('+x+'px,'+y+'px) scale('+scale+') rotate('+angle+'deg)'
  });
  const fade = (opacity=1) => ({opacity});
  const wipe = (percent,side='left') => {
    const edge={top:2,left:1,bottom:0,right:3}[side], inset=[0,0,0,0];
    inset[edge]=(100-percent)+'%';
    return {clipPath:'inset('+inset.join(' ')+')'};
  };
  const focus = (active, offset=0) => ({
    ...move(0,offset,active?1.06:.94),...fade(active?1:.46)
  });
  const paths={
    stack:'M3 6l9-4 9 4-9 4z M3 11l9 4 9-4 M3 16l9 4 9-4',
    grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    swap:'M3 5h7v14H3z M14 5h7v14h-7z',full:'M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5',
    save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',close:'M6 6l12 12M6 18 18 6',
    play:'M7 4v16l13-8z',pause:'M8 5v14M16 5v14',again:'M4 10a8 8 0 1 1 1.6 7M4 4v6h6',
    prev:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';
  const button=(id,k,label,show=true)=>'<button id="pk-'+id+'" aria-label="'+label+'" title="'+label+'">'+icon(k)+(show?'<span>'+label+'</span>':'')+'</button>';
  const elem=(tag,cls)=>Object.assign(document.createElement(tag),{className:cls||''});
  const pad=n=>String(n).padStart(2,'0');
  const artStyle='*{box-sizing:border-box}.pk-sheet{position:relative;overflow:hidden;width:100%;height:100%;background:white;color:#111;font:16px/1.25 system-ui,sans-serif}.pk-sheet img,.pk-sheet svg{display:block}';
  function mount({title=document.title,width=1600,height=900,pages,duration=650,hold=2000}){
    const root=elem('div'); root.id='pk';
    root.innerHTML='<header><div class="pk-brand"><div class="pk-logo">'+icon('stack')+'</div><h1></h1></div>'+
      '<div class="pk-tools">'+button('grid','grid','总览')+button('compare','swap','对比')+
      button('full','full','放大')+button('save','save','导出')+
      '<div id="pk-menu" hidden><button id="pk-png">当前关键帧 · PNG</button><button id="pk-json">全稿图层参数 · JSON</button></div></div></header>'+
      '<aside><div class="pk-list-title">全部页面<span>'+pages.length+' 页</span></div></aside>'+
      '<main><div class="pk-panel" id="pk-old" hidden><strong>修改前</strong><div class="pk-frame"></div></div>'+
      '<div class="pk-panel" id="pk-live"><strong hidden>修改后</strong><div class="pk-frame"></div></div></main>'+
      '<footer><div class="pk-actions">'+button('prev','prev','上一步',false)+button('play','play','连续播放')+
      button('next','next','下一步',false)+button('replay','again','重播本页',false)+'</div><div id="pk-steps"></div>'+
      '<div id="pk-status" aria-live="polite"></div></footer>'+button('exit','close','退出放大',false)+'<div id="pk-toast" hidden role="status"></div>';
    document.body.append(root);
    root.querySelector('h1').textContent=title;
    const ui=id=>root.querySelector('#pk-'+id);
    ui('play').className='pk-primary';
    let p=0,s=0,live,old,active=[],paused=false,auto=false,serial=0,toastId;
    const tips=msg=>{ui('toast').hidden=false;ui('toast').textContent=msg;clearTimeout(toastId);toastId=setTimeout(()=>ui('toast').hidden=true,4100)};
    pages.forEach(page=>{
      if(!page.steps?.length)page.steps=[{label:'全页'}];
      if(!document.getElementById(page.id)?.content)throw Error('缺少页面模板 '+page.id);
    });
    function scene(id,step={}){
      const host=elem('div','pk-art');
      host.style.width=width+'px'; host.style.height=height+'px';
      const shadow=host.attachShadow({mode:'open'});
      const sheet=elem('div','pk-sheet');
      shadow.append(Object.assign(elem('style'),{textContent:artStyle}),sheet);
      sheet.append(document.getElementById(id).content.cloneNode(true));
      const layers=new Map();
      for(const node of sheet.querySelectorAll('[data-layer]')){
        const key=node.dataset.layer;
        if(layers.has(key))throw Error('图层名重复 '+id+'/'+key);
        layers.set(key,node);
      }
      for(const [key,css] of Object.entries(step.layers||{})){
        if(!layers.has(key))throw Error('未找到图层 '+id+'/'+key);
        Object.assign(layers.get(key).style,css);
      }
      return {host,sheet,layers};
    }
    function fit(slot){
      const parent=slot.parentElement, framed=parent.classList.contains('pk-frame');
      const w=framed?Math.min(parent.clientWidth,parent.clientHeight*width/height):parent.clientWidth;
      slot.style.width=w+'px';slot.style.height=w*height/width+'px';
      slot.firstElementChild.style.transform='scale('+w/width+')';
    }
    const sizeAll=()=>root.querySelectorAll('.pk-slot').forEach(fit);
    const resize=new ResizeObserver(sizeAll);
    function attach(parent,art){
      const slot=elem('div','pk-slot');slot.append(art.host);parent.replaceChildren(slot);fit(slot);resize.observe(parent);
    }
    const frame=id=>ui(id).querySelector('.pk-frame');
    const thumbs=pages.map((page,i)=>{
      const b=elem('button','pk-thumb'), wrap=elem('div'), label=elem('label');
      b.append(wrap,label);label.innerHTML='<span>'+pad(i+1)+'</span>';label.append(page.title);
      root.querySelector('aside').append(b);
      attach(wrap,scene(page.id,page.steps[page.thumbnail??page.steps.length-1]));
      b.onclick=()=>{gallery(false);go(i,0,false)};
      return b;
    });
    const reference=()=>pages[p].steps[s].before??pages[p].before;
    function sync(){
      const page=pages[p], first=p===0&&s===0, last=p===pages.length-1&&s===page.steps.length-1;
      ui('prev').disabled=first;ui('next').disabled=last;
      const running=active.length&&!paused;
      const label=running?'暂停':paused?'继续':'连续播放';
      ui('play').innerHTML=icon(running?'pause':'play')+'<span>'+label+'</span>';
      ui('play').setAttribute('aria-label',label);ui('play').title=label+' · P';
      ui('play').disabled=first&&last;
      ui('compare').disabled=!reference()||root.classList.contains('gallery');
      ui('compare').setAttribute('aria-pressed',!ui('old').hidden);
      ui('status').textContent='第 '+(p+1)+' / '+pages.length+' 页　·　'+(s+1)+' / '+page.steps.length+' 步';
      thumbs.forEach((b,i)=>b.setAttribute('aria-current',i===p));
      [...ui('steps').children].forEach((b,i)=>b.setAttribute('aria-current',i===s));
    }
    function compare(on){
      const ref=reference();
      ui('old').hidden=ui('live').querySelector('strong').hidden=!(on&&ref);
      if(on&&ref){
        old=scene(ref);attach(frame('old'),old);
      }else{frame('old').replaceChildren();old=null}
      sizeAll();sync();
    }
    function cancel(){
      ++serial;active.forEach(a=>a.cancel());active=[];paused=auto=false;
    }
    function afterAnimations(animations,done){
      const generation=serial;
      active=animations;sync();
      Promise.all(active.map(a=>a.finished)).then(()=>{
        if(generation!==serial)return;
        active.forEach(a=>a.cancel());active=[];paused=false;sync();done();
      },()=>{});
    }
    function schedule(){
      const step=pages[p].steps[s];
      const endOfReplay=auto==='page'&&s===pages[p].steps.length-1;
      // Page replay respects manual stops. Only continuous playback supplies holds.
      if(ui('next').disabled||endOfReplay||(auto!==true&&step.after==null)){
        auto=false;sync();return;
      }
      const wait=live.host.animate([{},{}],{duration:step.after??step.hold??hold});
      afterAnimations([wait],()=>advance(1,auto));
    }
    function go(i,j=0,animate=false,playAll=false,runAfter=false){
      const page=pages[i], step=page?.steps[j];
      if(!step)throw RangeError('页或状态越界');
      const same=live&&i===p, prev=pages[p].steps[s],previousRef=reference();
      cancel();auto=playAll;p=i;s=j;
      const animations=[];
      if(!same){
        live=scene(page.id,step);attach(frame('live'),live);
        ui('steps').replaceChildren(...page.steps.map((st,k)=>{
          const b=elem('button');b.textContent=st.label||String(k+1);b.onclick=()=>go(i,k,true);return b;
        }));
        compare(!ui('old').hidden);
        thumbs[p].scrollIntoView({block:'nearest'});
        if(animate&&page.transition)animations.push(live.host.animate([{opacity:0},{opacity:1}],page.transition));
      }else{
        if(!ui('old').hidden&&previousRef!==reference())compare(true);
        const base=scene(page.id,step);
        for(const [key,node] of live.layers){
          const props=new Set([...Object.keys(prev.layers?.[key]||{}),...Object.keys(step.layers?.[key]||{})]);
          if(!props.size)continue;
          const target=base.layers.get(key), from={},to={};
          const style=getComputedStyle(node);
          for(const prop of props)from[prop]=style[prop];
          for(const prop of props)node.style[prop]=target.style[prop];
          for(const prop of props)to[prop]=style[prop];
          if(animate&&[...props].some(k=>from[k]!==to[k])){
            animations.push(node.animate([from,to],{duration:step.duration??duration,
              delay:step.delays?.[key]??0,easing:step.easing||'cubic-bezier(.22,.68,.18,1)',fill:'backwards'}));
          }
        }
      }
      location.hash!==('#'+(p+1)+'-'+(s+1))&&history.replaceState(null,'','#'+(p+1)+'-'+(s+1));
      sync();ui('steps').children[s].scrollIntoView({inline:'nearest',block:'nearest'});
      if(animations.length)afterAnimations(animations,()=>{if(playAll||runAfter)schedule()});
      else if(playAll||runAfter)schedule();
    }
    function advance(dir,playAll=false){
      const step=s+dir;
      if(pages[p].steps[step])go(p,step,true,playAll,dir>0);
      else if(pages[p+dir])go(p+dir,dir>0?0:pages[p+dir].steps.length-1,true,playAll,dir>0);
    }
    function play(){
      if(active.length){
        paused=!paused;active.forEach(a=>paused?a.pause():a.play());sync();
      }else if(ui('next').disabled)go(0,0,false,true);
      else {auto=true;advance(1,true)}
    }
    function gallery(on){
      cancel();root.classList.toggle('gallery',on);ui('grid').setAttribute('aria-pressed',on);
      ui('full').disabled=on;sizeAll();sync();
    }
    function zoom(on){
      root.classList.toggle('zoom',on);sizeAll();
      if(on)root.requestFullscreen?.().catch(()=>{});
      else if(document.fullscreenElement===root)document.exitFullscreen();
    }
    document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)zoom(false)});
    ui('exit').onclick=()=>zoom(false);ui('full').onclick=()=>zoom(true);
    ui('grid').onclick=()=>gallery(!root.classList.contains('gallery'));
    ui('compare').onclick=()=>compare(ui('old').hidden);
    ui('prev').onclick=()=>advance(-1);ui('next').onclick=()=>advance(1);
    ui('play').onclick=play;ui('replay').onclick=()=>go(p,0,false,'page');
    frame('live').onclick=()=>advance(1);
    ui('save').onclick=()=>ui('menu').hidden=!ui('menu').hidden;
    document.addEventListener('click',e=>{if(!ui('save').contains(e.target))ui('menu').hidden=true});
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(e.key==='Escape'){ui('menu').hidden=true;if(root.classList.contains('gallery'))gallery(false);zoom(false);return}
      if(root.classList.contains('gallery'))return;
      const actions={ArrowLeft:()=>advance(-1),PageUp:()=>advance(-1),ArrowRight:()=>advance(1),
        PageDown:()=>advance(1),' ':()=>advance(1),p:play,r:ui('replay').onclick,
        f:()=>zoom(!root.classList.contains('zoom')),Home:()=>go(0),End:()=>go(pages.length-1,pages.at(-1).steps.length-1)};
      if(actions[e.key]){e.preventDefault();actions[e.key]()}
    });
    const ready=async art=>{
      const tasks=[...art.sheet.querySelectorAll('img')].map(img=>img.decode());
      const urls=new Set();
      for(const node of [art.sheet,...art.sheet.querySelectorAll('*')]){
        for(const m of getComputedStyle(node).backgroundImage.matchAll(/url\("([^"]+)"\)/g))urls.add(m[1]);
        if(node.localName==='image'&&node.href?.baseVal)urls.add(node.href.baseVal);
      }
      for(const url of urls){
        if(url.startsWith('#'))continue;
        const image=new Image();image.src=url;tasks.push(image.decode());
      }
      art.sheet.getBoundingClientRect(); // Trigger layout before waiting for fonts.
      await Promise.all([...tasks,document.fonts.ready]);
      await new Promise(requestAnimationFrame);
    };
    // Only the closest named layer owns a text run. Preserve rendered line breaks
    // on simple text layers, and keep mixed typography in source order.
    function layerText(node){
      const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),runs=[];
      for(let t=walker.nextNode();t;t=walker.nextNode()){
        const el=t.parentElement;
        if(el.closest('[data-layer]')!==node||el.closest('style,script,title,desc'))continue;
        const range=document.createRange();range.selectNodeContents(t);
        if(!range.getClientRects().length)continue;
        const {fontFamily,fontSize,fontWeight,fontStyle,color,lineHeight,letterSpacing}=getComputedStyle(el);
        runs.push({text:t.data,fontFamily,fontSize,fontWeight,fontStyle,color,lineHeight,letterSpacing});
      }
      if(!runs.length)return {};
      const raw=runs.map(r=>r.text).join('');
      const text=(node.querySelector('[data-layer]')?raw:node.innerText??raw).trim();
      return text?{text,runs}:{};
    }
    const api={width,height,pages,go,advance:()=>advance(1),previous:()=>advance(-1),play,
      get state(){return {page:p,step:s,paused,playing:!!active.length&&!paused}},
      get art(){return live},ready:()=>ready(live)};
    const initial=location.hash.slice(1).split('-').map(n=>Number(n)-1);
    if(pages[initial[0]]?.steps[initial[1]])go(...initial.slice(0,2));else go(0,0,false,false,true);
    function download(blob,file){
      const a=elem('a');a.href=URL.createObjectURL(blob);a.download=file;a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),30000);
    }
    async function manifest(){
      const out={title,width,height,units:'design px',duration,hold,pages:[]};
      const work=elem('div');work.style.cssText='position:fixed;left:-100000px;top:0;opacity:0;pointer-events:none';document.body.append(work);
      try{
        for(const page of pages){
          const record={...page,steps:[]};out.pages.push(record);
          for(const step of page.steps){
            const art=scene(page.id,step);work.replaceChildren(art.host);await ready(art);
            const box=art.sheet.getBoundingClientRect(), objects=[];
            for(const [id,node] of art.layers){
              const r=node.getBoundingClientRect(), css=getComputedStyle(node);
              const geometry=[r.x-box.x,r.y-box.y,r.width,r.height].map(v=>Math.round(v*100)/100);
              const styles={};
              for(const k of ['fontFamily','fontSize','fontWeight','lineHeight','textAlign','color','backgroundColor',
                'backgroundImage','opacity','zIndex','transform','transformOrigin','objectFit','objectPosition','backgroundPosition','backgroundSize','clipPath','border','borderRadius','boxShadow']){
                styles[k]=css[k].replace(/url\(["']?data:[^)]*\)/g,'url(embedded)');
              }
              const src=node.getAttribute('src')||node.href?.baseVal;
              const imageSize=node.localName==='img'?[node.naturalWidth,node.naturalHeight]:undefined;
              objects.push({id,tag:node.localName,rect:geometry,parent:node.parentElement.closest('[data-layer]')?.dataset.layer,
                ...layerText(node),imageSize,src:src?.startsWith('data:')?'embedded':src,styles});
            }
            record.steps.push({...step,objects});
          }
        }
      }finally{work.remove()}
      return out;
    }
    api.manifest=manifest;
    ui('json').onclick=async()=>{
      try{download(new Blob([JSON.stringify(await manifest(),null,2)],{type:'application/json'}),'layout.json')}
      catch(err){tips('检查图片是否缺失，未导出完整参数。');console.error(err)}
    };
    ui('png').onclick=async()=>{
      const art=live,name='page-'+pad(p+1)+'-step-'+pad(s+1)+'.png';
      cancel();sync();
      try{
        await ready(art);
        const sheet=art.sheet.cloneNode(true);
        for(const img of sheet.querySelectorAll('img')){
          if(img.src.startsWith('data:'))continue;
          const file=await (await fetch(img.src)).blob();
          img.src=await new Promise((ok,no)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(file)});
        }
        const css=[...sheet.querySelectorAll('style')].map(el=>el.textContent).join('');
        if(/url\(\s*["']?(?!data:|#)[^"')]/i.test(css)||sheet.querySelector('image[href]:not([href^="data:"])'))throw Error('需浏览器截图');
        sheet.prepend(Object.assign(elem('style'),{textContent:artStyle}));
        const xml=new XMLSerializer().serializeToString(sheet);
        const image=new Image();
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><foreignObject width="100%" height="100%">'+xml+'</foreignObject></svg>');
        await image.decode();
        const canvas=elem('canvas');canvas.width=width;canvas.height=height;
        canvas.getContext('2d').drawImage(image,0,0);
        const blob=await new Promise(resolve=>canvas.toBlob(resolve));if(!blob)throw Error('PNG unavailable');
        download(blob,name);
      }catch(err){tips('此页引用外部资源或浏览器限制了截图，请用随附的 export.cjs 导出。');console.error(err)}
    };
    window.preview=api;return api;
  }
  return {mount,move,fade,wipe,focus};
})();
