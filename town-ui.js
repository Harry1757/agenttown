'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const storage = () => window.townDemoStorage || localStorage;
  const read = (key, fallback) => { try { return JSON.parse(storage().getItem(key)) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { storage().setItem(key, JSON.stringify(value)); } catch {} };
  const savedFavorites = read('codextown.favorites', []);
  const favorites = new Set(Array.isArray(savedFavorites) ? savedFavorites : []);
  const storedDismissed = read('codextown.dismissed', {});
  const dismissed = new Map(Object.entries(storedDismissed && typeof storedDismissed==='object' ? storedDismissed : {}).filter(([,at])=>Number.isFinite(at)));
  const saveDismissed = () => save('codextown.dismissed',Object.fromEntries(dismissed));
  const savedWins=read('codextown.duelWins',{});
  const duelWins=new Map(Object.entries(savedWins&&typeof savedWins==='object'?savedWins:{}).filter(([,n])=>Number.isSafeInteger(n)&&n>0));
  // Browsing pauses new encounters, never a fight already in progress.
  let combatResumeAt = 0, rosterHovered = false;
  function combatPaused() {
    const roster = $('roster');
    const browsing = Boolean(document.querySelector('dialog[open]')) ||
      $('workspace').classList.contains('roster-open') ||
      (window.innerWidth > 1100 && (roster.classList.contains('show-detail') || rosterHovered || roster.contains(document.activeElement)));
    if (browsing) combatResumeAt = performance.now() + 3000;
    return browsing || performance.now() < combatResumeAt;
  }
  $('roster').addEventListener('pointerenter', () => { rosterHovered = true; combatPaused(); });
  $('roster').addEventListener('pointerleave', () => { combatPaused(); rosterHovered = false; });
  document.addEventListener('focusin', combatPaused);
  const browsingObserver = new MutationObserver(combatPaused);
  browsingObserver.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
  for (const node of [$('workspace'), $('roster')])
    browsingObserver.observe(node, {attributes: true, attributeFilter: ['class']});
  const ui = window.townUI = {
    combatPaused,
    sessionKey(key) { const a=avatars[key];return state.sessionInfo[key]?key:a?`${a.proj}|${a.sid}`:key; },
    actorKey(key) { return avatars[key]?key:avatars[key+':sub']?key+':sub':key; },
    isSelected(a) { return ui.selectedKey===ui.sessionKey(a.key); },
    winCount(a) {return duelWins.get(`${a.proj}|${a.sid}`)||0;},
    recordWin(a) {
      const key=`${a.proj}|${a.sid}`;
      duelWins.set(key,Math.min(Number.MAX_SAFE_INTEGER,(duelWins.get(key)||0)+1));
      save('codextown.duelWins',Object.fromEntries(duelWins));
      renderLeaders();
    },
    isDismissed(key, at) {
      if(!dismissed.has(key))return false;
      if(Number(at)>dismissed.get(key)){dismissed.delete(key);saveDismissed();return false;}
      return true;
    },
    roomView: read('codextown.roomView', 'focus'), selectedKey: null, filter: 'all', project: '', query: '', favoritesOnly: false, connected: false,
    battleExpanded: read('codextown.battleExpanded',true)!==false,
    motionReduced: read('codextown.reducedMotion', window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    matches(key) {
      const row = state.sessionInfo[key];
      if (!row) return true;
      return matching({ ...row, key, proj: key.slice(0, key.lastIndexOf('|')) });
    },
    select(key) {
      ui.selectedKey = ui.sessionKey(key);
      render();
      if (window.innerWidth <= 1100) setRoster(true);
    },
  };
  const statusOf = row => row.needsInput ? 'input' : row.state;
  const statusText = row => ({ input: '내 응답 필요', working: '작업 중', waiting: '답변 완료', done: '쉬는 중' })[statusOf(row)] || '확인 중';
  function rows() {
    return Object.entries(state.sessionInfo).map(([key, row]) => ({...row, key, proj:key.slice(0,key.lastIndexOf('|')), sid:key.slice(key.lastIndexOf('|')+1)}));
  }
  function matching(row) {
    if (ui.project && ui.project !== row.proj) return false;
    if (ui.favoritesOnly && !favorites.has(row.key)) return false;
    if (ui.filter === 'input' && !row.needsInput) return false;
    if (ui.filter === 'working' && (row.state !== 'working' || row.needsInput)) return false;
    if (ui.filter === 'resting' && (row.needsInput || row.state === 'working')) return false;
    const text = `${row.title} ${shortLabel(row.proj)} ${row.model || ''}`.toLocaleLowerCase();
    return !ui.query || text.includes(ui.query);
  }
  function drawPortrait(canvas, key, sub) {
    if (!canvas || !SHEETS.dungeon.img) return;
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.clearRect(0,0,32,32);
    drawTile(c, 'dungeon', charFor(key), 0, 0, 2);
  }
  let lastList = '', lastDetail = '', lastProjects = '', lastDetailKey = '';
  let lastLeaders='';
  function renderLeaders() {
    const leaders=rows().filter(r=>duelWins.has(r.key)).sort((a,b)=>duelWins.get(b.key)-duelWins.get(a.key)||a.key.localeCompare(b.key)).slice(0,3);
    const el=$('duel-leaders'),mini=$('duel-mini-leaders');el.hidden=false;mini.hidden=false;
    const signature=JSON.stringify(leaders.map(r=>[r.key,r.title,r.sub,duelWins.get(r.key)]));
    if(signature===lastLeaders)return;
    lastLeaders=signature;el.replaceChildren();mini.replaceChildren();
    const label=document.createElement('span');label.className='duel-leader-label';label.textContent='동네 챔피언';el.append(label);
    const list=document.createElement('div');list.className='duel-leader-faces';
    leaders.forEach((row,i)=>{
      const wins=duelWins.get(row.key),button=document.createElement('button');
      button.title=`${i+1}위 · ${row.title} · ${wins}승`;
      button.setAttribute('aria-label',button.title);button.onclick=()=>ui.select(row.key);
      const canvas=document.createElement('canvas');canvas.width=32;canvas.height=32;canvas.setAttribute('aria-hidden','true');
      const count=document.createElement('span');count.textContent=`${i===0?'♛ ':''}${wins}`;
      button.append(canvas,count);list.append(button);drawPortrait(canvas,row.key,row.sub);
    });el.append(list);
    const miniLabel=document.createElement('span');miniLabel.className='duel-leader-label';miniLabel.textContent='♛';miniLabel.setAttribute('aria-hidden','true');mini.append(miniLabel);
    if(!leaders.length){const empty=document.createElement('span');empty.className='duel-leader-empty';empty.textContent='첫 승을 기다려요';mini.append(empty);el.append(empty.cloneNode(true));}
    else{
      const compact=list.cloneNode(true);
      compact.querySelectorAll('button').forEach((button,i)=>{
        button.onclick=()=>ui.select(leaders[i].key);
        drawPortrait(button.querySelector('canvas'),leaders[i].key,leaders[i].sub);
      });mini.append(compact);
    }
  }
  function render() {
    renderLeaders();
    const all = rows();
    const counts = {
      all:all.length, input:all.filter(r=>r.needsInput).length,
      working:all.filter(r=>r.state==='working'&&!r.needsInput).length,
      resting:all.filter(r=>r.state!=='working'&&!r.needsInput).length,
    };
    for (const [key,value] of Object.entries(counts)) $('count-'+key).textContent = value;
    $('roster-total').textContent = `${all.length}개`;
    $('office-summary').textContent = counts.input ? `${counts.working}개 작업 중 · ${counts.input}개 작업이 답을 기다려요` : counts.working ? `${counts.working}개 작업이 진행 중이에요` : all.length ? '작업을 마치고 잠시 쉬는 중이에요' : ui.connected ? '새 작업을 시작하면 마을에 나타납니다' : 'Codex의 작업을 불러오고 있어요';
    $('map-empty').hidden = all.length > 0 || !ui.connected;
    const today = all.reduce((n,r)=>n+(r.tokensToday||0),0);
    $('today-value').innerHTML = `${formatTokens(today)} <span>토큰</span>`;
    const projects = [...new Set(all.map(r=>r.proj))].sort((a,b)=>shortLabel(a).localeCompare(shortLabel(b)));
    const projectSignature = JSON.stringify(projects.map(key=>[key,shortLabel(key)]));
    if (projectSignature !== lastProjects) {
      $('project-filter').replaceChildren(new Option('모든 프로젝트',''), ...projects.map(key=>new Option(shortLabel(key),key)));
      if (projects.includes(ui.project)) $('project-filter').value = ui.project;
      else ui.project = '';
      lastProjects = projectSignature;
    }
    const rank = r => r.needsInput ? 0 : r.state === 'working' ? 1 : r.state === 'waiting' ? 2 : 3;
    const visible = all.filter(matching).sort((a,b)=>Number(favorites.has(b.key))-Number(favorites.has(a.key)) || rank(a)-rank(b) || b.mtime-a.mtime);
    const signature = JSON.stringify(visible.map(r=>[r.key,r.title,statusOf(r),favorites.has(r.key)])) + ui.selectedKey;
    if (signature !== lastList) {
      const focused = document.activeElement?.closest('.task-button')?.dataset.key;
      const scrollTop = $('task-list').scrollTop;
      const fragments = document.createDocumentFragment();
      for (const row of visible) {
        const item = document.createElement('li'); item.className='task-row';
        const button = document.createElement('button');
        button.className='task-button'+(row.needsInput?' needs-input':'');
        button.dataset.key=row.key;
        button.setAttribute('aria-pressed',String(ui.selectedKey===row.key));
        button.innerHTML=`<canvas width="32" height="32" class="mini-avatar" aria-hidden="true"></canvas><span class="task-copy"><span class="task-title">${escapeHtml(row.title||shortLabel(row.proj))}</span><span class="task-meta"><span class="task-project">${escapeHtml(shortLabel(row.proj))}</span><span>·</span><span class="task-state ${statusOf(row)}">${statusText(row)}</span></span></span>${favorites.has(row.key)?'<span class="favorite-marker" aria-label="즐겨찾기">★</span>':`<i class="dot ${statusOf(row)}" aria-hidden="true"></i>`}`;
        button.addEventListener('click',()=>ui.select(row.key));
        button.addEventListener('dblclick',()=>openTask(row));
        item.append(button);fragments.append(item);
        drawPortrait(button.querySelector('canvas'),row.key,row.sub);
      }
      if (!visible.length) {
        const empty=document.createElement('li');empty.className='empty-list';
        empty.innerHTML=all.length?'<strong>해당하는 작업이 없어요</strong>검색어나 필터를 바꿔 보세요.':'<strong>아직 도착한 작업이 없어요</strong>Codex에서 작업을 시작해 보세요.';
        fragments.append(empty);
      }
      $('task-list').replaceChildren(fragments);
      $('task-list').scrollTop=scrollTop;
      if (focused) [...$('task-list').querySelectorAll('button')].find(b=>b.dataset.key===focused)?.focus({preventScroll:true});
      lastList=signature;
    }
    const selected=all.find(r=>r.key===ui.selectedKey);
    if (!selected && ui.selectedKey) { ui.selectedKey=null; lastDetail=''; }
    $('roster').classList.toggle('show-detail',Boolean(selected));
    $('task-detail').hidden=!selected;
    $('detail-placeholder').hidden=Boolean(selected);
    if (selected) renderDetail(selected);
    $('view-focus').setAttribute('aria-pressed',String(ui.roomView!=='all'));
    $('view-all').setAttribute('aria-pressed',String(ui.roomView==='all'));
    $('zoom-label').textContent=Math.round(cam.scale/cam.fitScale*100)+'%';
    $('local-clock').textContent=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false});
    $('motion-toggle').setAttribute('aria-pressed',String(ui.motionReduced));
    $('battle-view-toggle').setAttribute('aria-pressed',String(ui.battleExpanded));
    $('battle-view-toggle').textContent='전투 확대 '+(ui.battleExpanded?'켬':'끔');
  }
  function renderDetail(row) {
    const signature=JSON.stringify([row,favorites.has(row.key)]);
    if (signature===lastDetail) return;
    const focusId=$('task-detail').contains(document.activeElement)?document.activeElement.id:null;
    const el=$('task-detail');
    const detailScroll = lastDetailKey === row.key ? el.scrollTop : 0;
    el.innerHTML=`<div class="detail-navigation"><button id="back-to-list" class="back-to-list">← 작업 목록으로</button><button id="close-detail" class="detail-close" aria-label="세션 상세 닫기">×</button></div><div class="detail-eyebrow"><i class="dot ${statusOf(row)}"></i>${statusText(row)}${row.sub?' · 보조 에이전트':''}</div><h3 class="detail-title">${escapeHtml(row.title)}</h3><dl class="detail-info"><dt>프로젝트</dt><dd>${escapeHtml(shortLabel(row.proj))}</dd><dt>모델</dt><dd>${escapeHtml(row.model||'기록 없음')}</dd><dt>최근 도구</dt><dd>${escapeHtml(row.lastTool||'아직 없음')}</dd><dt>오늘 토큰</dt><dd>${formatTokens(row.tokensToday||0)} <span style="color:var(--muted)">/ 누적 ${formatTokens(row.tokens||0)}</span></dd></dl><div class="detail-actions"><button id="open-selected" class="open-task">Codex에서 열기</button><button id="equipment-selected">장비 · 상점</button><button id="locate-selected" class="locate">지도에서 찾기</button><button id="star-selected" class="star-button" aria-label="즐겨찾기" aria-pressed="${favorites.has(row.key)}">${favorites.has(row.key)?'★':'☆'}</button></div>`;
    $('close-detail').onclick=()=>{ui.selectedKey=null;setRoster(false);render();$(window.innerWidth<=1100?'mobile-roster':'task-search').focus({preventScroll:true});};
    $('back-to-list').onclick=()=>{ui.selectedKey=null;render();$('task-search').focus({preventScroll:true});};
    $('equipment-selected').onclick=()=>window.townAdventure?.openEquipment(ui.actorKey(row.key));
    if (demoMode) $('open-selected').remove();
    else $('open-selected').onclick=()=>openTask(row);
    $('locate-selected').onclick=()=>{
      const a=avatars[ui.actorKey(row.key)];if (!a) return;
      if(a.role==='done' && ui.roomView!=='all'){ui.roomView='all';save('codextown.roomView','all');refit();render();}
      ui.selectedKey=row.key;
      cam.zoomSteps=cam.fitScale*.65;cam.userAdjusted=true;cam.animTo=null;
      const scale=cam.fitScale+cam.zoomSteps;
      const off=clampOffset(scale,cv.width/2-(a.x+.5)*TILE*scale,cv.height/2-(a.y+.5)*TILE*scale);
      cam.offX=off.x;cam.offY=off.y;
      if (window.innerWidth<=1100) setRoster(false);
    };
    $('star-selected').onclick=()=>{ if(favorites.has(row.key)) favorites.delete(row.key); else favorites.add(row.key);save('codextown.favorites',[...favorites]);render(); };
    const remove=document.createElement('button');
    remove.id='dismiss-selected';remove.textContent='마을에서 삭제';
    remove.style.cssText='margin-top:14px;padding:8px 12px;color:var(--muted);font-size:12px';
    remove.title='대화 기록은 보존하며 새 활동이 생기면 다시 나타납니다';
    remove.onclick=()=>{
      dismissed.set(row.key,Math.max(Date.now()/1000,row.mtime||0));saveDismissed();
      const saved=state.sessionInfo[row.key];
      delete state.sessionInfo[row.key];
      for(const [key,a] of Object.entries(avatars))if(`${a.proj}|${a.sid}`===row.key){spawnPuff(a.x,a.y);delete avatars[key];layoutRoomOccupants(a.role);}
      ui.selectedKey=null;hideTooltip();hoveredWorker=null;render();refit();
      $('task-search').focus({preventScroll:true});
      toast('마을에서 삭제했어요. 새 활동이 생기면 돌아옵니다.',()=>{
        dismissed.delete(row.key);saveDismissed();
        if(saved)state.sessionInfo[row.key]=saved;
        render();toast('삭제를 취소했어요. 곧 다시 나타납니다.');
      });
    };
    if (!demoMode) el.append(remove);
    el.scrollTop=detailScroll;
    if(focusId) $(focusId)?.focus({preventScroll:true});
    lastDetailKey=row.key;lastDetail=signature;
  }
  async function openTask(row) {
    if (demoMode) return;
    if (desktopAPI?.focusSession) {
      const result=await desktopAPI.focusSession([],row.title,row.entry,row.sid);
      if (!result?.ok) toast(result?.reason||'Codex 앱을 열지 못했습니다');
    } else if (/^[a-f0-9-]{36}$/i.test(row.sid)) {
      window.location.href=`codex://threads/${row.sid}`;
    }
  }
  function setRoster(open) {
    $('workspace').classList.toggle('roster-open',open);
    $('mobile-roster').setAttribute('aria-expanded',String(open));
    if (!open && $('roster').contains(document.activeElement) && window.innerWidth<=1100) $('mobile-roster').focus({preventScroll:true});
  }
  document.querySelector('.office').addEventListener('click',e=>{
    if(e.target.closest('button,dialog'))return;
    if(window.innerWidth<=1100 && $('workspace').classList.contains('roster-open')) {e.stopPropagation();setRoster(false);}
  },true);
  window.matchMedia('(max-width:1100px)').addEventListener('change',()=>setRoster(false));
  $('task-search').addEventListener('input',e=>{ui.query=e.target.value.trim().toLocaleLowerCase();render();});
  $('project-filter').addEventListener('change',e=>{ui.project=e.target.value;render();});
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    ui.filter=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));render();
  }));
  $('favorites-filter').onclick=()=>{ui.favoritesOnly=!ui.favoritesOnly;$('favorites-filter').setAttribute('aria-pressed',String(ui.favoritesOnly));$('favorites-filter').textContent=ui.favoritesOnly?'★':'☆';render();};
  for (const [id,view] of [['view-focus','focus'],['view-all','all']]) $(id).onclick=()=>{ui.roomView=view;save('codextown.roomView',view);refit();render();};
  $('zoom-in').onclick=()=>zoomStep(1,cv.width/2,cv.height/2);
  $('zoom-out').onclick=()=>zoomStep(-1,cv.width/2,cv.height/2);
  $('map-reset').onclick=()=>{resetCamera();ui.selectedKey=null;render();};
  $('battle-view-toggle').onclick=()=>{ui.battleExpanded=!ui.battleExpanded;save('codextown.battleExpanded',ui.battleExpanded);render();drawBattleForeground();};
  $('motion-toggle').onclick=()=>{ui.motionReduced=!ui.motionReduced;setGesture(null);save('codextown.reducedMotion',ui.motionReduced);render();};
  $('mobile-roster').onclick=()=>setRoster(!$('workspace').classList.contains('roster-open'));
  $('close-roster').onclick=()=>setRoster(false);
  const statusbar=document.querySelector('.statusbar');
  const usageToggle=document.createElement('button');
  usageToggle.id='usage-toggle';usageToggle.type='button';
  usageToggle.setAttribute('aria-controls','usage usage-freshness');
  const setUsageExpanded=expanded=>{
    statusbar.classList.toggle('usage-expanded',expanded);
    usageToggle.setAttribute('aria-expanded',String(expanded));
    usageToggle.setAttribute('aria-label',expanded?'사용량 상세 접기':'사용량 상세 펼치기');
    usageToggle.textContent=expanded?'접기 ▾':'상세 ▴';
    refit();
  };
  usageToggle.onclick=()=>setUsageExpanded(!statusbar.classList.contains('usage-expanded'));
  statusbar.append(usageToggle);setUsageExpanded(false);
  window.matchMedia('(max-width:1100px), (max-height:700px)').addEventListener('change',()=>setUsageExpanded(false));
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]'))return;
    if ((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k') { e.preventDefault();setRoster(true);$('task-search').focus(); }
    if (e.key==='Escape'&&!gesture) { if (document.activeElement===$('task-search')) {$('task-search').value='';ui.query='';render();}else{ui.selectedKey=null;setRoster(false);render();} }
  });
  let notificationsEnabled=true;
  function notificationState(enabled) {notificationsEnabled=enabled;$('notification-toggle').setAttribute('aria-pressed',String(enabled));$('notification-toggle').querySelector('span').textContent=enabled?'무음 배너':'알림 꺼짐';}
  if(desktopAPI?.getNotifications) desktopAPI.getNotifications().then(notificationState);
  else {$('notification-toggle').disabled=true;$('notification-toggle').title='데스크톱 앱에서 배너 알림을 사용할 수 있습니다';$('notification-test').disabled=true;}
  $('notification-toggle').onclick=async()=>{try{notificationState(await desktopAPI.setNotifications(!notificationsEnabled));}catch{toast('알림 설정을 저장하지 못했습니다');}};
  $('notification-test').onclick=()=>desktopAPI?.testNotification();
  window.addEventListener('town:sessions',()=>{setConnection(true);render();});
  window.addEventListener('town:disconnected',()=>setConnection(false));
  window.addEventListener('town:usage',e=>{
    const usage=e.detail;
    $('usage-freshness').textContent=usage.stale?'이전 기록 표시 중':usage.at?'최근 확인 '+new Date(usage.at).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}):'사용량 확인 중';
  });
  function setConnection(connected) {
    ui.connected=connected;
    if (demoMode) return;
    $('connection-state').classList.toggle('offline',!connected);
    $('connection-state').querySelector('span').textContent=connected?'실시간 연결':'다시 연결 중';
  }
  if(desktopAPI?.onVisibility) desktopAPI.onVisibility(visible=>{
    const wasHidden=window.townHidden;window.townHidden=!visible;
    if(!visible){cancelAnimationFrame(frameRequest);frameRequest=0;}
    if(visible&&wasHidden){refit();if(!frameRequest)frameRequest=requestAnimationFrame(tick);render();}
  });
  $('demo-start').onclick=()=>location.replace('/?demo=1');
  if (demoMode) {
    document.querySelector('.brand small').textContent='예시 마을';
    document.querySelector('.map-help').textContent='캐릭터를 눌러 예시 작업 보기';
    $('connection-state').querySelector('span').textContent='데모 · 저장 안 함';
    $('demo-guide').hidden=false;
    $('demo-exit').hidden=false;
    $('demo-exit').onclick=()=>location.replace('/');
    const steps = [
      ['작업 중', '메뉴 색상을 바꾸는 캐릭터를 찾아보세요.', '응답 요청 보기'],
      ['응답 대기', '“메뉴를 초록색으로 바꿀까요?”', '예시 답변 보내기'],
      ['작업 재개', '“네”라는 답을 받고 메뉴 작업을 이어갑니다.', '다시 보기'],
    ];
    let step = 0;
    function showStep() {
      const waiting = step === 1;
      const [label, message, action] = steps[step];
      $('demo-stage').textContent=`예시 ${step+1}/${steps.length} · ${label}`;
      $('demo-message').textContent=message;
      $('demo-next').textContent=action;
      const now = Date.now()/1000;
      applySessions({'예시 프로젝트':[
        {sid:'menu',title:'메뉴 색상 바꾸기',role:'frontend',state:waiting?'waiting':'working',
          needsInput:waiting,active:!waiting,lastTool:waiting?'request_user_input':'apply_patch',mtime:now},
        {sid:'test',title:'검색 기능 테스트',role:'qa',state:'working',active:true,lastTool:'exec_command',mtime:now-1},
      ]});
    }
    $('demo-next').onclick=()=>{step=(step+1)%steps.length;showStep();};
    showStep();
  }
  setInterval(()=>{if(!window.townHidden)render();},1000);
  render();
  const portraits=setInterval(()=>{if(!SHEETS.dungeon.img)return;drawPortrait($('brand-avatar'),'codextown-brand',false);lastList='';lastLeaders='';render();clearInterval(portraits);},150);
})();
