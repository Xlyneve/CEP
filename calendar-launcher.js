(function () {
  "use strict";
  const launchers = [...document.querySelectorAll(".home-calendar-launcher")];
  if (!launchers.length) return;

  const fullUrl = "homecal.html";
  const embeddedUrl = "homecal.html?homeEmbed=today&v=11";
  const layoutKey = "xlyneve-calendar-home-layout";
  const openStateKey = "xlyneve-calendar-home-open";
  const todoOpenStateKey = "xlyneve-calendar-home-todo-open";
  let calendarWindow = null;
  let panel = null;
  let choices = null;
  let activeLauncher = launchers[0];
  let collapsedWidth = 380;
  let expandedPanelWidth = 0;
  let hoverTimer = null;
  let closeTimer = null;
  let toolbarTimer = null;
  let inlineContentHeight=0;
  const fontScaleKey="xlyneve-calendar-home-font-scale";
  let fontScale=Math.max(.6,Math.min(1.4,Number(localStorage.getItem(fontScaleKey))||1));

  const style = document.createElement("style");
  style.textContent = `
    .calendar-launch-choices { display:grid; grid-template-columns:1fr; gap:4px; position:fixed; z-index:12040; padding:8px; border:1px solid #cabec8; border-radius:14px; background:#fff9fc; box-shadow:0 8px 30px #39263730; }
    .calendar-launch-choices[hidden] { display:none; }
    .calendar-launch-choices button { display:block; width:100%; padding:10px 14px; border:0; border-radius:8px; background:transparent; color:#493d49; font:14px system-ui; text-align:left; cursor:pointer; }
    .calendar-launch-choices button:hover,.calendar-launch-choices button:focus-visible { background:#eee5ef; }
    .homepage-calendar { position:absolute; z-index:12020; display:flex; flex-direction:column; width:min(380px,calc(100vw - 16px)); height:min(460px,calc(100dvh - 42px)); overflow:hidden; border:1px solid rgba(255,255,255,.72); border-radius:16px; background:#e8e8e8; box-shadow:0 12px 36px #39263730; }
    html:root body #homepage-calendar {
      background:transparent !important; background-image:none !important;
      border:0 !important; box-shadow:none !important;
      backdrop-filter:none !important; -webkit-backdrop-filter:none !important;
    }
    .homepage-calendar-bar { display:flex; flex:0 0 34px; align-items:center; justify-content:space-between; padding:0 7px 0 12px; color:#554951; font:700 11px/1 system-ui; cursor:grab; touch-action:none; user-select:none; }
    .homepage-calendar-bar:active { cursor:grabbing; }
    .homepage-calendar-bar { position:absolute; top:0; left:0; right:0; height:34px; box-sizing:border-box; z-index:3; opacity:0; pointer-events:none; transform:translateY(-100%); transition:opacity 140ms ease,transform 140ms ease; }
    .homepage-calendar:is(.toolbar-visible,.is-minimized) .homepage-calendar-bar { opacity:1; pointer-events:auto; transform:translateY(0); }
    .homepage-calendar.toolbar-visible iframe { margin-top:34px; }
    @media (prefers-reduced-motion:reduce) {
      .homepage-calendar-bar { transition:none; }
    }
    html[data-xlyneve-color-theme] .homepage-calendar-bar {
      background:var(--page-header-solid,#4a3f4b);
      color:var(--page-header-ink,#ffffff);
      -webkit-text-fill-color:var(--page-header-ink,#ffffff);
    }
    html[data-xlyneve-color-theme] .homepage-calendar-bar :is(.homepage-calendar-day-nav,.homepage-calendar-close) {
      color:inherit;
      -webkit-text-fill-color:currentColor;
      background:transparent;
      text-shadow:none;
    }
    html[data-xlyneve-color-theme] .homepage-calendar-todo { -webkit-text-fill-color:currentColor; }

    .homepage-calendar.is-minimized { height:34px !important; background:var(--clinical-panel,#fff)!important; }
    .homepage-calendar.is-minimized :is(iframe,.homepage-calendar-resize) { display:none!important; }
    @media(max-width:600px) {
      html:root body #homepage-calendar.mobile-inline {
        position:relative!important;left:auto!important;top:auto!important;right:auto!important;bottom:auto!important;
        width:100%!important;max-width:100%!important;height:430px;margin:0 0 18px!important;
        box-sizing:border-box;z-index:1;
      }
      html:root body #homepage-calendar.mobile-inline.is-minimized {height:34px!important;}
      #homepage-calendar.mobile-inline .homepage-calendar-resize {display:none!important;}
      #homepage-calendar.mobile-inline .homepage-calendar-bar {cursor:default;touch-action:auto;}
    }
    .homepage-calendar-bar>span {flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .homepage-calendar-font:disabled {opacity:.4;cursor:default;}
    .homepage-calendar-actions { display:flex; align-items:center; gap:4px; }
    .homepage-calendar-day-nav,.homepage-calendar-todo,.homepage-calendar-close { width:25px; height:25px; padding:0; border:0; border-radius:50%; background:rgba(255,255,255,.58); color:#655b60; cursor:pointer; line-height:1; }
    .homepage-calendar-day-nav { width:20px; background:transparent; color:#fff; font:700 15px/1 "Segoe UI Symbol",Arial,sans-serif; text-shadow:0 1px 3px rgba(55,43,50,.38); transition:text-shadow .18s ease; touch-action:manipulation; }
    .homepage-calendar-day-nav:hover,.homepage-calendar-day-nav:focus-visible { background:transparent; text-shadow:0 0 5px var(--dusty-rose,#e5cbcc),0 0 11px var(--terra-cotta,#db9e83); }
    @media (pointer:coarse) { .homepage-calendar-day-nav { width:44px; height:34px; } }
    .homepage-calendar-todo { background:transparent; color:#ffeb3b; font:700 16px/1 "Segoe UI Symbol",Arial,sans-serif; text-shadow:0 0 6px rgba(255,235,59,.95),0 0 12px rgba(255,235,59,.62); }
    .homepage-calendar-close { font-size:17px; }
    .homepage-calendar iframe { display:block; flex:1 1 auto; width:100%; min-height:0; border:0; background:transparent; }
    .homepage-calendar-resize { position:absolute; z-index:2; right:0; bottom:0; width:28px; height:28px; border:0; background:transparent; cursor:nwse-resize; touch-action:none; }
    .homepage-calendar-resize::after { content:""; position:absolute; right:7px; bottom:7px; width:8px; height:8px; border-right:2px solid #aaa; border-bottom:2px solid #aaa; }
    html:root body #homepage-calendar-resize {
      background:transparent !important; background-image:none !important;
      border:0 !important; box-shadow:none !important; outline:none !important;
      backdrop-filter:none !important; -webkit-backdrop-filter:none !important;
    }
    html:root body #homepage-calendar-resize::before,
    html:root body #homepage-calendar-resize::after { content:none !important; }
    html:root body #homepage-calendar-resize:focus-visible { outline:2px solid currentColor !important; outline-offset:-4px; }
  `;
  document.head.appendChild(style);

  function fitInlineCalendar(){
    if(panel&&mobileCalendar()&&inlineContentHeight)panel.style.height=(inlineContentHeight+(panel.classList.contains("toolbar-visible")?34:0))+"px";
  }
  function showToolbar() {
    if (!panel) return;
    clearTimeout(toolbarTimer);
    panel.classList.add("toolbar-visible");
    fitInlineCalendar();
    toolbarTimer = setTimeout(() => {
      if (!panel || panel.classList.contains("is-minimized")) return;
      if (panel.querySelector(".homepage-calendar-bar:active")) { showToolbar(); return; }
      panel.classList.remove("toolbar-visible");
      fitInlineCalendar();
    }, 5000);
  }
  function bindToolbarLongPress(doc, toggle) {
    let timer = null, start = null, activated = false;
    const cancel = () => { clearTimeout(timer); timer = null; start = null; };
    doc.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.target.closest(".day.embedded-selected-day") || event.target.closest("button,a,input,select,.homepage-notepad-drag-handle,.homepage-calendar-bar")) return;
      cancel(); activated = false;
      start = { x:event.clientX, y:event.clientY };
      timer = setTimeout(() => { timer = null; activated = true; toggle(); }, 600);
    }, true);
    doc.addEventListener("pointermove", event => {
      if (start && Math.hypot(event.clientX-start.x,event.clientY-start.y)>8) cancel();
    }, true);
    ["pointerup","pointercancel"].forEach(type => doc.addEventListener(type,cancel,true));
    doc.addEventListener("contextmenu", event => { if (timer || activated) { event.preventDefault(); activated = false; } }, true);
    doc.addEventListener("keydown", event => {
      if (event.altKey && event.key.toLowerCase()==="t") { event.preventDefault(); cancel(); toggle(); }
    });
    doc.addEventListener("scroll",cancel,true);
    doc.defaultView?.addEventListener("blur",cancel);
  }
  const mobileCalendar = () => matchMedia("(max-width:600px)").matches;
  function placeCalendar() {
    if (!panel) return;
    const inline = mobileCalendar();
    const wasInline = panel.classList.contains("mobile-inline");
    panel.classList.toggle("mobile-inline", inline);
    panel.querySelector("iframe")?.contentWindow?.postMessage({type:"homecal-set-mobile-flow",enabled:inline},location.origin);
    if(inline)fitInlineCalendar();
    if (inline) {
      const frequent = document.querySelector(".dashboard-frequent-section,.dashboard-frequent-heading,.top-circles");
      if (frequent && panel.nextElementSibling !== frequent) frequent.before(panel);
    } else if (wasInline) {
      document.body.append(panel);
      const todoOpen = panel.classList.contains("todo-open");
      panel.classList.remove("todo-open");
      restoreLayout();
      setPanelTodoOpen(todoOpen);
    }
  }
  function savedLayout() {
    try {
      const value = JSON.parse(localStorage.getItem(layoutKey));
      if (value && [value.x, value.y, value.width, value.height].every(Number.isFinite)) return value;
    } catch {}
    return null;
  }
  function saveLayout(persistGeometry=false) {
    if (persistGeometry !== true) return;
    if (!panel || mobileCalendar() || panel.classList.contains("is-minimized")) return;
    const todoOpen = panel.classList.contains("todo-open");
    if (todoOpen) expandedPanelWidth = panel.offsetWidth;
    const width = todoOpen ? collapsedWidth : panel.offsetWidth;
    const x = todoOpen ? panel.offsetLeft + panel.offsetWidth - width : panel.offsetLeft;
    try {
      localStorage.setItem(layoutKey, JSON.stringify({
        x, y: panel.offsetTop, width, height: panel.offsetHeight,
        expandedWidth: expandedPanelWidth,
        homeAnchor: window.CEPHomeWidgetLayout?.capture({left:x,top:panel.offsetTop,width})
      }));
    } catch {}
  }
  function movePanel(x, y) {
    if (!panel || mobileCalendar()) return;
    panel.style.left = `${Math.max(0, Math.min(x, (document.documentElement.clientWidth || innerWidth) - panel.offsetWidth))}px`;
    panel.style.top = `${Math.max(0, y)}px`;
  }
  function restoreLayout() {
    const compact = matchMedia("(max-width:600px)").matches;
    const fallbackWidth = Math.min(compact ? 340 : 380, innerWidth - 16);
    const fallbackHeight = Math.min(compact ? 430 : 460, innerHeight - 42);
    const layout = savedLayout() || {
      x: Math.max(8, innerWidth - fallbackWidth - 24), y: compact ? 110 : 90,
      width: fallbackWidth, height: fallbackHeight
    };
    collapsedWidth = Math.min(Math.max(240, layout.width), innerWidth - 16);
    expandedPanelWidth = Number.isFinite(layout.expandedWidth)
      ? Math.min(Math.max(collapsedWidth, layout.expandedWidth), innerWidth - 16)
      : 0;
    panel.style.width = `${collapsedWidth}px`;
    panel.style.height = `${Math.min(Math.max(200, layout.height), innerHeight - 42)}px`;
    const anchor=window.CEPHomeWidgetLayout;
    const position=anchor?.restore(layout.homeAnchor,collapsedWidth)||{left:layout.x,top:layout.y};
    movePanel(position.left,position.top);
    if (!savedLayout()) saveLayout(true);
    else if (!compact && anchor && !layout.homeAnchor) {
      // Upgrade old pixel-only records once; retain their saved dimensions.
      try { localStorage.setItem(layoutKey,JSON.stringify({...layout,homeAnchor:anchor.capture({left:panel.offsetLeft,top:panel.offsetTop,width:collapsedWidth})})); } catch {}
    }
  }
  function closePanel() {
    clearTimeout(toolbarTimer);
    saveLayout();
    panel?.remove();
    endSpotlight?.();
    panel = null;inlineContentHeight=0;
    localStorage.removeItem(openStateKey);
    activeLauncher?.focus();
  }
  function bindPointerHandle(handle, resize) {
    let gesture = null;
    handle.addEventListener("pointerdown", event => {
      if (event.button !== 0 || mobileCalendar()) return;
      gesture = {
        x:event.pageX, y:event.pageY, left:panel.offsetLeft, top:panel.offsetTop,
        width:panel.offsetWidth, height:panel.offsetHeight
      };
      handle.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    handle.addEventListener("pointermove", event => {
      if (!gesture) return;
      const dx = event.pageX - gesture.x, dy = event.pageY - gesture.y;
      if (resize) {
        panel.style.width = `${Math.min(Math.max(240, gesture.width + dx), (document.documentElement.clientWidth || innerWidth) - panel.offsetLeft)}px`;
        panel.style.height = `${Math.min(Math.max(200, gesture.height + dy), innerHeight - 42)}px`;
        if (panel.classList.contains("todo-open")) expandedPanelWidth = panel.offsetWidth;
        else collapsedWidth = panel.offsetWidth;
      } else movePanel(gesture.left + dx, gesture.top + dy);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(name =>
      handle.addEventListener(name, () => { if (gesture) saveLayout(true); gesture = null; })
    );
  }
  function bindContainerDrag(doc) {
    let gesture = null;
    const point = event => {
      const frame = doc.defaultView?.frameElement?.getBoundingClientRect();
      // Convert iframe viewport points to the parent document coordinates.
      return {x:event.clientX+(frame?.left||0)+scrollX, y:event.clientY+(frame?.top||0)+scrollY};
    };
    doc.addEventListener("pointerdown", event => {
      const target = event.target;
      if (!panel || mobileCalendar() || event.button !== 0 || !event.isPrimary ||
          !target.matches("body,.calendar-container,.calendar-scroll-glass,.calendar,.day,.day-header,.todo-container,.todo-list") ||
          target.closest("[contenteditable],button,a,input,textarea,select,.todo-resizer")) return;
      // Leave the scrollbar gutter available for scrolling.
      const bounds = target.getBoundingClientRect();
      if (target.scrollHeight > target.clientHeight && event.clientX >= bounds.left + target.clientLeft + target.clientWidth) return;
      const start = point(event);
      gesture = { target, id:event.pointerId, x:start.x, y:start.y,
        left:panel.offsetLeft, top:panel.offsetTop, moved:false };
      target.setPointerCapture(event.pointerId);
    });
    doc.addEventListener("pointermove", event => {
      if (!gesture || event.pointerId !== gesture.id || !panel) return;
      const current = point(event);
      const dx = current.x - gesture.x, dy = current.y - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 8) return;
      gesture.moved = true;
      event.preventDefault();
      movePanel(gesture.left + dx, gesture.top + dy);
    }, { passive:false });
    const finish = event => {
      if (!gesture || event.pointerId !== gesture.id) return;
      if (gesture.moved) saveLayout(true);
      const { target, id } = gesture;
      gesture = null;
      if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => doc.addEventListener(type, finish));
  }
  function setPanelTodoOpen(open) {
    if (!panel) return;
    const isOpen = panel.classList.contains("todo-open");
    if (open !== isOpen) {
      const rightEdge = panel.offsetLeft + panel.offsetWidth;
      if (mobileCalendar()) {
        panel.classList.toggle("todo-open", open);
      } else if (open) {
        collapsedWidth = panel.offsetWidth;
        panel.classList.add("todo-open");
        const nextExpandedWidth = expandedPanelWidth || Math.max(collapsedWidth + 240, 540);
        expandedPanelWidth = Math.min(Math.max(collapsedWidth, nextExpandedWidth), innerWidth - 16);
        panel.style.width = `${expandedPanelWidth}px`;
        movePanel(rightEdge - expandedPanelWidth, panel.offsetTop);
      } else {
        panel.classList.remove("todo-open");
        const restoredWidth = Math.min(collapsedWidth, innerWidth - 16);
        panel.style.width = `${restoredWidth}px`;
        movePanel(rightEdge - restoredWidth, panel.offsetTop);
      }
    }
    const todoButton = panel.querySelector(".homepage-calendar-todo");
    todoButton.textContent = "●";
    todoButton.setAttribute("aria-expanded", String(open));
    todoButton.setAttribute("aria-label", open ? "Hide to-do list" : "Show to-do list");
  }
  function openOnHome() {
    if (panel) { panel.querySelector("iframe")?.focus(); return; }
    localStorage.setItem(openStateKey, "true");
    panel = document.createElement("section");
    panel.className = "homepage-calendar";
    panel.id = "homepage-calendar";
    panel.setAttribute("aria-label", "Today calendar and to-do");
    const bar = document.createElement("div"); bar.className = "homepage-calendar-bar";
    const label = document.createElement("span"); label.textContent = "Today";
    const actions = document.createElement("div"); actions.className = "homepage-calendar-actions";
    const makeDayButton = (text, offset, labelText) => {
      const button = document.createElement("button"); button.type = "button"; button.className = "homepage-calendar-day-nav";
      button.textContent = text; button.setAttribute("aria-label", labelText); button.title = labelText;
      button.addEventListener("pointerdown", event => event.stopPropagation());
      let lastTouchActivation = 0;
      const shiftDay = () => {
        const calendarFrame = frame.contentWindow;
        try {
          if (typeof calendarFrame?.shiftEmbeddedCalendarDay === "function") {
            calendarFrame.shiftEmbeddedCalendarDay(offset);
            return;
          }
        } catch {}
        calendarFrame?.postMessage({ type:"homecal-shift-day", offset }, location.origin);
      };
      button.addEventListener("touchstart", event => {
        event.preventDefault();
        event.stopPropagation();
        lastTouchActivation = Date.now();
        shiftDay();
      }, { passive:false });
      button.addEventListener("click", () => {
        if (Date.now() - lastTouchActivation < 700) return;
        shiftDay();
      });
      return button;
    };
    const previousDay = makeDayButton("◀", -1, "Previous day");
    const nextDay = makeDayButton("▶︎", 1, "Next day");
    const todo = document.createElement("button"); todo.type = "button"; todo.className = "homepage-calendar-todo";
    todo.textContent = "●"; todo.setAttribute("aria-label", "Show to-do list"); todo.setAttribute("aria-expanded", "false");
    todo.addEventListener("pointerdown", event => event.stopPropagation());
    todo.addEventListener("click", () => {
      const open = !panel.classList.contains("todo-open");
      localStorage.setItem(todoOpenStateKey, String(open));
      setPanelTodoOpen(open);
      panel?.querySelector("iframe")?.contentWindow?.postMessage({ type: "homecal-set-todo", open }, location.origin);
    });
    const close = document.createElement("button"); close.type = "button"; close.className = "homepage-calendar-close";
    close.addEventListener("pointerdown", event => event.stopPropagation());
    close.textContent = "×"; close.setAttribute("aria-label", "Close homepage calendar"); close.addEventListener("click", closePanel);
    const addTask = document.createElement("button"); addTask.type = "button"; addTask.className = "homepage-calendar-close homepage-calendar-add";
    addTask.textContent = "+"; addTask.setAttribute("aria-label", "Add to-do task"); addTask.title = "Add to-do task";
    addTask.addEventListener("pointerdown", event => event.stopPropagation());
    addTask.addEventListener("click", () => {
      localStorage.setItem(todoOpenStateKey, "true"); setPanelTodoOpen(true);
      const calendarFrame = panel?.querySelector("iframe")?.contentWindow;
      calendarFrame?.postMessage({ type:"homecal-set-todo", open:true }, location.origin);
      calendarFrame?.postMessage({ type:"homecal-add-task" }, location.origin);
    });
    const minimise = document.createElement("button"); minimise.type = "button"; minimise.className = "homepage-calendar-close";
    minimise.textContent = "−"; minimise.setAttribute("aria-label", "Minimise calendar");
    minimise.addEventListener("pointerdown", event => event.stopPropagation());
    minimise.addEventListener("click", () => {
      const minimized = panel.classList.toggle("is-minimized");
      showToolbar();
      minimise.textContent = minimized ? "□" : "−";
      minimise.setAttribute("aria-label", minimized ? "Restore calendar" : "Minimise calendar");
    });
    const sendFontScale=()=>frame.contentWindow?.postMessage({type:"homecal-set-font-scale",scale:fontScale},location.origin);
    const fontButton=(text,step,label)=>{
      const button=document.createElement("button");button.type="button";button.className="homepage-calendar-close homepage-calendar-font";button.textContent=text;button.setAttribute("aria-label",label);
      button.style.fontSize="11px";button.style.width="28px";
      button.addEventListener("pointerdown",event=>event.stopPropagation());
      button.addEventListener("click",()=>{
        fontScale=Math.max(.6,Math.min(1.4,Math.round((fontScale+step)*10)/10));
        localStorage.setItem(fontScaleKey,String(fontScale));sendFontScale();updateFontButtons();showToolbar();
      });return button;
    };
    const smaller=fontButton("A−",-.1,"Smaller calendar text"),larger=fontButton("A+",.1,"Larger calendar text");
    const updateFontButtons=()=>{smaller.disabled=fontScale<=.6;larger.disabled=fontScale>=1.4;for(const button of [smaller,larger])button.title=button.getAttribute("aria-label")+" ("+Math.round(fontScale*100)+"%)";};
    updateFontButtons();
    actions.append(previousDay, nextDay, todo, addTask, smaller, larger, minimise, close); bar.append(label, actions);
    const restoreTodoOpen = localStorage.getItem(todoOpenStateKey) === "true";
    const frame = document.createElement("iframe"); frame.title = "Today calendar and to-do";
    frame.src = `${embeddedUrl}&todoOpen=${restoreTodoOpen ? "1" : "0"}`;
    const toggleToolbar = showToolbar;
    bar.addEventListener("pointerdown", showToolbar, true);
    bar.addEventListener("focusin", showToolbar);
    bar.addEventListener("click", showToolbar);
    frame.addEventListener("load", () => {
      if (frame.contentDocument) {
        bindToolbarLongPress(frame.contentDocument, toggleToolbar);
        bindContainerDrag(frame.contentDocument);
      }
      sendFontScale();
      frame.contentWindow?.postMessage({type:"homecal-set-mobile-flow",enabled:mobileCalendar()},location.origin);
      const open = localStorage.getItem(todoOpenStateKey) === "true";
      frame.contentWindow?.postMessage({ type: "homecal-set-todo", open }, location.origin);
    });
    const resize = document.createElement("button"); resize.type = "button"; resize.className = "homepage-calendar-resize";
    resize.setAttribute("aria-label", "Resize homepage calendar");
    resize.id = "homepage-calendar-resize";
    panel.append(bar, frame, resize); document.body.appendChild(panel);
    restoreLayout();
    placeCalendar();
    setPanelTodoOpen(restoreTodoOpen);
    bindPointerHandle(bar, false); bindPointerHandle(resize, true);
  }
  let endSpotlight;
  const spotlightIntervalMs = 2 * 60 * 60 * 1000;
  let lastSpotlightAt = 0;
  let refreshSpotlightPending = performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';
  function spotlightToday() {
    if (!panel || document.hidden || panel.classList.contains('is-minimized')) return;
    const frame = panel.querySelector('iframe');
    const day = frame?.contentDocument?.querySelector('.embedded-selected-day.today');
    if (!day) {
      endSpotlight?.();
      return;
    }
    if (!day.classList.contains('has-note')) return;
    const key = 'cep-home-day-note-last-shown';
    function show() {
      if (endSpotlight) return;
      if (!panel || !frame.isConnected || document.hidden || !day.isConnected || !day.classList.contains('has-note') ||
          !day.classList.contains('today') || panel.classList.contains('is-minimized')) return;
      try {
        lastSpotlightAt = Math.max(lastSpotlightAt,Number(localStorage.getItem(key)) || 0);
      } catch {}
      if (!refreshSpotlightPending && lastSpotlightAt && Date.now() - lastSpotlightAt < spotlightIntervalMs) return;
      function visibleDayRect() {
        const frameRect = frame.getBoundingClientRect();
        const dayRect = day.getBoundingClientRect();
        if (!frame.clientWidth || !frame.clientHeight) return null;
        const scaleX = frameRect.width / frame.clientWidth;
        const scaleY = frameRect.height / frame.clientHeight;
        const left = Math.max(0,frameRect.left,frameRect.left + dayRect.left * scaleX);
        const top = Math.max(0,frameRect.top,frameRect.top + dayRect.top * scaleY);
        const right = Math.min(innerWidth,frameRect.right,frameRect.left + dayRect.right * scaleX);
        const bottom = Math.min(innerHeight,frameRect.bottom,frameRect.top + dayRect.bottom * scaleY);
        return right > left && bottom > top ? {left,top,width:right-left,height:bottom-top} : null;
      }
      const rect = visibleDayRect();
      if (!rect) return;
      const ring = document.createElement('div');
      ring.className = 'cep-day-spotlight';
      ring.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483600;border-radius:16px;box-shadow:0 0 0 5px #fff,0 0 25px 6px #ffffffaa,0 0 0 100vmax #20152955';
      Object.assign(ring.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
      const hint = document.createElement('span');
      hint.textContent = '👀 Don’t forget to check today’s notes!';
      hint.setAttribute('role','status');
      hint.style.cssText = 'position:fixed;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 36px);padding:7px 12px;border-radius:18px;background:#fff5d8;color:#442d21;font:600 13px/1.35 system-ui;text-align:center;box-shadow:0 3px 12px #20152925';
      hint.style.top = Math.max(6,rect.top-42)+'px';
      ring.append(hint);
      document.body.append(ring);
      const half = hint.offsetWidth/2+5;
      hint.style.left = Math.max(half,Math.min(innerWidth-half,rect.left+rect.width/2))+'px';
      let positionTimer;
      const followDay = () => {
        const current = visibleDayRect();
        if (!current || !day.isConnected) { endSpotlight?.(); return; }
        Object.assign(ring.style,{left:current.left+'px',top:current.top+'px',width:current.width+'px',height:current.height+'px'});
        hint.style.top = Math.max(6,current.top-42)+'px';
        hint.style.left = Math.max(half,Math.min(innerWidth-half,current.left+current.width/2))+'px';
      };
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fade = ring.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{opacity:0}],3000);
      const zoom = !reduced && panel.animate([{scale:'1'},{scale:'1.012',offset:.2},{scale:'1'}],{duration:3000,easing:'ease-in-out'});
      const events = new AbortController();
      endSpotlight = () => {
        events.abort();
        clearInterval(positionTimer);
        fade.cancel();
        if (zoom) zoom.cancel();
        ring.remove();
        endSpotlight = null;
      };
      fade.onfinish = endSpotlight;
      positionTimer = setInterval(followDay,100);
      for (const target of [window,frame.contentWindow]) {
        for (const type of ['pointerdown','keydown']) {
          target.addEventListener(type,endSpotlight,{capture:true,passive:true,signal:events.signal});
        }
      }
      lastSpotlightAt = Date.now();
      refreshSpotlightPending = false;
      try { localStorage.setItem(key,String(lastSpotlightAt)); } catch {}
    }
    requestAnimationFrame(show);
  }
  setInterval(spotlightToday, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) spotlightToday(); });
  window.addEventListener("message", event => {
    if (!panel || event.origin !== location.origin || event.source !== panel.querySelector("iframe")?.contentWindow) return;
    if(event.data?.type==="homecal-content-height"){
      const height=event.data.height;
      if(Number.isFinite(height)&&height>0){inlineContentHeight=height;fitInlineCalendar();}
      return;
    }
    if (event.data?.type === "homecal-embedded-day") {
      spotlightToday();
      panel.querySelector(".homepage-calendar-bar > span").textContent = String(event.data.label || "Today");
      return;
    }
    if (event.data?.type !== "homecal-embedded-todo") return;
    const open = Boolean(event.data.open);
    localStorage.setItem(todoOpenStateKey, String(open));
    setPanelTodoOpen(open);
  });

  choices = document.createElement("div"); choices.className = "calendar-launch-choices"; choices.hidden = true;
  choices.setAttribute("role", "group"); choices.setAttribute("aria-label", "Open calendar and to-do"); document.body.appendChild(choices);
  const closeChoices = () => { choices.hidden = true; activeLauncher?.setAttribute("aria-expanded", "false"); };
  const modes = [
    ["home", "Open on homepage", openOnHome],
    ["window", "Open in new window", () => {
      if (!calendarWindow || calendarWindow.closed) calendarWindow = window.open(fullUrl, "xlyneveCalendar", "popup=yes,width=1050,height=760,resizable=yes,scrollbars=yes,location=no,toolbar=no,menubar=no,status=no");
      calendarWindow?.focus();
    }]
  ];
  modes.forEach(([mode, text, action]) => {
    const choice = document.createElement("button"); choice.type = "button"; choice.dataset.mode = mode;
    choice.setAttribute("aria-label", text); choice.title = text;
    choice.textContent = text;
    choice.addEventListener("click", () => {
      closeChoices(); action();
    });
    choices.appendChild(choice);
  });
  function showChoices(launcher) {
    activeLauncher = launcher;
    clearTimeout(closeTimer);
    if (!choices.hidden) return;
    choices.hidden = false; launcher.setAttribute("aria-expanded", "true");
    const rect = launcher.getBoundingClientRect();
    choices.style.left = `${Math.max(8, Math.min(rect.left, innerWidth - choices.offsetWidth - 8))}px`;
    choices.style.top = `${Math.max(8, Math.min(rect.bottom + 8, innerHeight - choices.offsetHeight - 8))}px`;
    choices.querySelector("button")?.focus();
  }
  function toggleChoices(launcher) {
    if (!choices.hidden) { closeChoices(); return; }
    showChoices(launcher);
  }
  function scheduleCloseChoices() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(closeChoices, 250);
  }
  const prepareLauncher = launcher => {
    launcher.setAttribute("aria-haspopup", "true"); launcher.setAttribute("aria-expanded", "false");
    launcher.title = "Open calendar in a new tab · Hover briefly for more options";
  };
  launchers.forEach(prepareLauncher);
  const launcherFromEvent = event => event.target.closest?.(".home-calendar-launcher");
  document.addEventListener("click", event => {
    const launcher = launcherFromEvent(event);
    if (!launcher) return;
    event.preventDefault(); activeLauncher = launcher;
    clearTimeout(hoverTimer); closeChoices(); window.open(fullUrl, "_blank", "noopener");
  }, { capture:true });
  document.addEventListener("mouseover", event => {
    const launcher = launcherFromEvent(event);
    if (!launcher || launcher.contains(event.relatedTarget)) return;
    prepareLauncher(launcher);
    clearTimeout(hoverTimer); clearTimeout(closeTimer);
    hoverTimer = setTimeout(() => {
      if (launcher.isConnected && launcher.matches(":hover")) showChoices(launcher);
    }, 1250);
  });
  document.addEventListener("mouseout", event => {
    const launcher = launcherFromEvent(event);
    if (!launcher || launcher.contains(event.relatedTarget)) return;
    clearTimeout(hoverTimer);
    if (!choices.hidden) scheduleCloseChoices();
  });
  document.addEventListener("contextmenu", event => {
    const launcher = launcherFromEvent(event);
    if (!launcher) return;
    event.preventDefault(); prepareLauncher(launcher); toggleChoices(launcher);
  });
  choices.addEventListener("mouseenter", () => clearTimeout(closeTimer));
  choices.addEventListener("mouseleave", scheduleCloseChoices);
  document.addEventListener("pointerdown", event => {
    if (!choices.contains(event.target) && !launcherFromEvent(event)) closeChoices();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !choices.hidden) closeChoices(); });
  window.addEventListener("resize", () => {
    clearTimeout(hoverTimer); closeChoices();
    if (!panel) return;
    placeCalendar();
    if (!mobileCalendar()) {
      const todoOpen=panel.classList.contains("todo-open");
      panel.classList.remove("todo-open");
      restoreLayout();
      setPanelTodoOpen(todoOpen);
    }
  });
  window.addEventListener("pagehide", saveLayout);
  if (localStorage.getItem(openStateKey) === "true") requestAnimationFrame(openOnHome);
})();
