(function () {
  "use strict";

  const storageKey = "xlyneve-mini-notepad";
  const windowSizeKey = "xlyneve-notepad-window-size";
  const readWindowSize = () => {
    try {
      const size = JSON.parse(localStorage.getItem(windowSizeKey));
      if (size && Number.isFinite(size.width) && Number.isFinite(size.height) && size.width >= 180 && size.height >= 160) return size;
    } catch {}
    return null;
  };
  const windowView = document.documentElement.classList.contains("notepad-window");
  const picker = document.getElementById("notePicker");
  const status = document.getElementById("saveStatus");
  if (windowView) {
    picker.hidden = false;
    status.hidden = false;
    picker.addEventListener("change", () => {
      const field = notesElement.querySelectorAll(".notepad")[picker.selectedIndex];
      field?.focus();
      field?.closest(".note-card").scrollIntoView({ block: "start" });
    });
    let sizeTimer;
    const rememberWindowSize = () => {
      if (innerWidth < 180 || innerHeight < 160) return;
      try { localStorage.setItem(windowSizeKey, JSON.stringify({width:innerWidth,height:innerHeight})); } catch {}
    };
    window.addEventListener("resize", () => { clearTimeout(sizeTimer); sizeTimer = setTimeout(rememberWindowSize,150); });
    window.addEventListener("pagehide", rememberWindowSize);
  }

  const notesElement = document.getElementById("notes");
  const addButton = document.getElementById("addNote");
  let saveTimer = 0;
  let notes = loadNotes();

  function createId() {
    return window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function newNote(value) {
    return { id: createId(), value: value || "", createdAt: new Date().toISOString() };
  }

  function loadNotes() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return [newNote("")];

      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length) {
          const restored = parsed.map((item) => ({
            id: item.id || createId(),
            value: typeof item.value === "string" ? item.value : "",
            createdAt: item.createdAt || new Date().toISOString()
          })).filter((item) => item.value.trim());
          return restored.length ? restored : [newNote("")];
        }
      } catch {
        // Older versions stored one plain-text note; preserve it as the first pad.
      }

      return [newNote(saved)];
    } catch {
      return [newNote("")];
    }
  }

  function save() {
    window.clearTimeout(saveTimer);
    try {
      localStorage.setItem(storageKey, JSON.stringify(notes));
      if (windowView) status.textContent = "Saved";
      return true;
    } catch {
      if (windowView) status.textContent = "Not saved";
      // Keep every pad usable when storage is unavailable.
      return false;
    }
  }

  function formatStamp(value) {
    return CEPNoteDates.format(value);
  }

  function resizeNote(textarea) {
    const scrollTop = notesElement.scrollTop;
    textarea.style.height = "0px";
    textarea.style.height = Math.max(90, textarea.scrollHeight) + "px";
    notesElement.scrollTop = scrollTop;
  }

  const fontKey = "xlyneve-notepad-font-size";
  const smaller = document.getElementById("smallerText");
  const larger = document.getElementById("largerText");
  const minSize = 6;
  const maxSize = 24;
  let fontSize = windowView ? 16 : 10;
  try {
    const saved = Number(localStorage.getItem(fontKey));
    if (Number.isInteger(saved) && saved >= minSize && saved <= maxSize) fontSize = saved;
  } catch {}

  function applyFontSize(textarea) {
    textarea.style.setProperty("font-size", fontSize + "px", "important");
  }

  if (windowView) {
    smaller.textContent = "A−";
    larger.textContent = "A+";
    status.textContent = "Saved";
  }

  function updateFontButtons() {
    smaller.disabled = fontSize === minSize;
    larger.disabled = fontSize === maxSize;
    smaller.title = "Smaller text (currently " + fontSize + "px)";
    larger.title = "Larger text (currently " + fontSize + "px)";
  }

  function changeFontSize(step) {
    hideOpenMenu();
    fontSize = Math.max(minSize, Math.min(maxSize, fontSize + step));
    updateFontButtons();
    notesElement.querySelectorAll(".notepad").forEach(textarea => {
      applyFontSize(textarea);
      resizeNote(textarea);
    });
    try { localStorage.setItem(fontKey, String(fontSize)); } catch {}
  }

  smaller.addEventListener("click", () => changeFontSize(-1));
  larger.addEventListener("click", () => changeFontSize(1));
  updateFontButtons();

  function noteTitle(note) {
    return note.value.trim().split("\n")[0].slice(0, 32) || "Untitled";
  }

  function render(focusLast) {
    if (windowView) picker.replaceChildren();
    notesElement.replaceChildren();

    notes.forEach((note, index) => {
      const card = document.createElement("section");
      card.className = "note-card";

      const textarea = document.createElement("textarea");
      textarea.className = "notepad";
      applyFontSize(textarea);
      textarea.value = note.value;
      textarea.placeholder = windowView ? "Start typing…" : "freely type anything...";
      let option;
      if (windowView) {
        option = new Option(noteTitle(note), note.id);
        picker.add(option);
        textarea.addEventListener("focus", () => { picker.value = note.id; });
      }
      textarea.setAttribute("aria-label", `Note ${index + 1}`);
      textarea.addEventListener("input", () => {
        note.value = textarea.value;
        if (windowView) {
          option.text = noteTitle(note);
          status.textContent = "Saving…";
        }
        resizeNote(textarea);
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(save, 180);
      });
      textarea.addEventListener("blur", () => {
        window.setTimeout(() => {
          if (note.value.trim() || notes.length === 1 || (windowView && !card.isConnected)) return;
          notes = notes.filter((item) => item.id !== note.id);
          card.remove();
          option?.remove();
          save();
        }, 80);
      });

      const stamp = document.createElement("time");
      stamp.className = "timestamp";
      stamp.dateTime = note.createdAt;
      stamp.textContent = formatStamp(note.createdAt);

      if (windowView) card.append(stamp, textarea);
      else card.append(textarea, stamp);
      notesElement.append(card);
      resizeNote(textarea);
    });

    const target = focusLast
      ? notesElement.querySelector(".note-card:last-child .notepad")
      : notesElement.querySelector(".notepad");
    target?.focus();
    if (windowView && !focusLast) notesElement.scrollTop = 0;
    if (focusLast) target?.closest(".note-card")?.scrollIntoView({ behavior: "smooth", block: "end" });
  }

  addButton.addEventListener("click", () => {
    notes.unshift(newNote(""));
    save();
    render(false);
  });

  const openOptions = document.getElementById("openOptions");
  const openMenu = document.getElementById("openOptionsMenu");
  function hideOpenMenu() {
    openMenu.hidden = true;
    openOptions.setAttribute("aria-expanded", "false");
  }
  openOptions.addEventListener("click", () => {
    openMenu.hidden = !openMenu.hidden;
    openOptions.setAttribute("aria-expanded", String(!openMenu.hidden));
    if (!openMenu.hidden) openMenu.querySelector("button").focus();
  });
  document.addEventListener("pointerdown", event => {
    if (!event.target.closest(".pad-open-options")) hideOpenMenu();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !openMenu.hidden) { hideOpenMenu(); openOptions.focus(); }
  });
  async function moveToHomepage() {
    hideOpenMenu();
    const status = document.getElementById("openStatus");
    status.hidden = true;
    if (!save()) {
      status.textContent = "Your browser could not save these notes. Please copy them before returning to the homepage.";
      status.hidden = false;
      return;
    }
    const requestKey = "xlyneve-notepad-open-home-request";
    const acknowledgementKey = "xlyneve-notepad-open-home-ack";
    const requestId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const acknowledged = new Promise(resolve => {
      const onStorage = event => {
        if (event.key !== acknowledgementKey || event.newValue !== requestId) return;
        window.removeEventListener("storage", onStorage);
        resolve(true);
      };
      window.addEventListener("storage", onStorage);
      window.setTimeout(() => {
        window.removeEventListener("storage", onStorage);
        resolve(false);
      }, 450);
    });
    try { localStorage.setItem(requestKey, requestId); } catch {}
    if (await acknowledged) {
      window.opener?.focus();
      window.close();
      status.textContent = "Opened on the homepage. You can close this tab.";
      status.hidden = false;
      return;
    }
    location.href = `home.html?openNotepad=1`;
  }
  function moveNotepad(newWindow) {
    hideOpenMenu();
    const status = document.getElementById("openStatus");
    status.hidden = true;
    // Flush the typing debounce before the destination reads the saved notes.
    if (!save()) {
      status.textContent = "Your browser could not save these notes. Please copy them before opening another view.";
      status.hidden = false;
      return;
    }
    const destination = new URL(location.href);
    destination.searchParams.set("v", "20261012-1");
    if (newWindow) destination.searchParams.set("view","window");
    else destination.searchParams.delete("view");
    const windowSize = readWindowSize() || {width:900,height:760};
    const opened = newWindow
      ? window.open(destination.href, "_blank", `popup=yes,width=${Math.round(windowSize.width)},height=${Math.round(windowSize.height)},resizable=yes,scrollbars=yes`)
      : window.open(destination.href, "_blank");
    if (!opened) {
      status.textContent = "The browser blocked the new view. Allow popups for this site and try again.";
      status.hidden = false;
      return;
    }
    if (newWindow && window.parent !== window) {
      window.parent.postMessage({type:"cep-notepad-moved-to-window"},location.origin);
    }
    opened.focus();
    // Script-opened notepads can close themselves; a directly visited page stays open.
    if (window.opener) window.close();
  }
  document.getElementById("openOnHomepage").addEventListener("click", moveToHomepage);
  document.getElementById("openNewTab").addEventListener("click", () => moveNotepad(false));
  document.getElementById("openNewWindow").addEventListener("click", () => moveNotepad(true));

  let previousWidth = 0;
  let resizeFrame = 0;
  const resizeNotes = () => {
    const width = notesElement.clientWidth;
    if (width === previousWidth) return;
    previousWidth = width;
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      notesElement.querySelectorAll(".notepad").forEach(resizeNote);
    });
  };
  if (window.ResizeObserver) new ResizeObserver(resizeNotes).observe(notesElement);
  else window.addEventListener("resize", resizeNotes);

  window.addEventListener("pagehide", () => {
    if (!windowView || status.textContent !== "Saved") save();
  });
  render(false);
})();
