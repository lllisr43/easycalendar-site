/* 이지캘린더 홈 — 앱과 같은 모양의 위젯을 그리고, 연동 장면을 보여 줘요 (외부 스크립트 없음) */
(function () {
  "use strict";
  var KO = (document.documentElement.lang || "ko").indexOf("ko") === 0;
  // 앱 Ui.kt / CalendarView.cs 와 같은 색
  var P = {
    white:   ["#FFFFFF","#191F28","#8B95A1","#C5CBD3","#F2F4F6","#F04452","#F7B6BC","#3182F6","#A9CBFB","#3182F6","#F2F4F6","#4E5968","#00A661","#E5E8EB"],
    dark:    ["#17171C","#E5E8EB","#8B95A1","#4E5968","#26262D","#FF6B76","#6B3238","#4D94F8","#2E4C7A","#3D86F5","#2A2A32","#B0B8C1","#2BC07E","#333D4B"],
    warm:    ["#EDD5B0","#33271B","#7A6249","#AE9677","#DABF97","#B83A33","#D58F78","#2F5E99","#989FA6","#B35F28","#E2C79F","#4F3E2C","#4A7536","#CDB38D"],
    sage:    ["#C6DDCB","#1A251F","#587063","#8AA192","#AFCCB6","#C0393F","#C3938C","#275F9C","#7EA4B6","#25704A","#B7D3BE","#33463B","#25704A","#A3BFAA"],
    lavender:["#DFD5F5","#221D38","#675F86","#9D94B8","#CABDEB","#C73A55","#D48FAD","#3F5FCC","#97A0E3","#5E43C2","#D3C6F1","#3F3860","#1F7A4F","#BDB0DD"],
    midnight:["#121A2E","#E6EAF2","#8792A8","#4A5570","#1E2740","#FF7A85","#6A3444","#6FA8FF","#2E4A7A","#4D8EF5","#1E2740","#B4BED3","#3CCB8A","#2B3654"]
  };
  var KEYS = ["card","ink","sub","faint","line","sun","sunFaint","sat","satFaint","blue","chip","chipInk","green","border"];
  function pal(id) { var o = {}; P[id].forEach(function (v, i) { o[KEYS[i]] = v; }); return o; }
  function applyVars(host, id) { var p = pal(id); for (var k in p) host.style.setProperty("--" + k, p[k]); }

  var WD = KO ? ["일","월","화","수","목","금","토"] : ["S","M","T","W","T","F","S"];
  var now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function key(d) { return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  // 예시 문구의 날짜 — 결과로 보이는 날짜와 항상 같게 (오늘 + n일)
  function md(n) { var d = addDays(today, n); return (d.getMonth() + 1) + "/" + d.getDate(); }
  var first = new Date(today.getFullYear(), today.getMonth(), 1);
  var start = addDays(first, -first.getDay());
  var rows = Math.ceil((first.getDay() + new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()) / 7);

  // 이미 있는 일정 (오늘 기준 며칠 뒤, 시간, 제목) — 시간 있는 일정은 "15:00 제목"으로 보여요 (앱과 같게)
  var BASE = KO
    ? [[-12,"11:00","보리 미용"],[-6,"16:00","PT"],[0,"15:00","팀 미팅"],[0,"19:30","영어 수업"],[1,"7:00","아침 러닝"],[2,null,"김장"],[3,"14:00","마케팅 회의"],[7,null,"운동"]]
    : [[-12,"11:00","Grooming"],[-6,"16:00","Gym"],[0,"15:00","Team sync"],[0,"19:30","English"],[1,"7:00","Morning run"],[2,null,"Errands"],[3,"14:00","Marketing"],[7,null,"Workout"]];
  // 연동 장면에서 새로 들어오는 일정 (쓴 곳, 며칠 뒤, 시간, 제목, 입력한 문장)
  var RELAY = KO
    ? [["phone",5,"19:00","보리 산책","7시 보리 산책"],["mac",4,null,"저녁식사",md(4) + " 저녁식사"],["pc",9,"15:00","치과",md(9) + " 3시 치과"],["ai",10,"19:00","동창 모임",md(10) + " 저녁 7시 동창 모임 넣어줘"]]
    : [["phone",5,"19:00","Walk Bori","7pm walk Bori"],["mac",4,null,"Dinner","Dinner " + md(4)],["pc",9,"15:00","Dentist","Dentist " + md(9) + " 3pm"],["ai",10,"19:00","Reunion","Add reunion " + md(10) + " 7pm"]];
  var HERO_TYPED = KO ? md(9) + " 3시 치과" : "Dentist " + md(9) + " 3pm";
  var HERO_EV = [9, "15:00", KO ? "치과" : "Dentist"];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function label(t, n) { return (t ? t + " " : "") + n; }
  function eventsFor(d, extra) {
    var l = [];
    BASE.concat(extra || []).forEach(function (e) { if (key(addDays(today, e[0])) === key(d)) l.push({ t: e[1], n: e[2], fresh: !!e[3] }); });
    l.sort(function (a, b) { if ((a.t === null) !== (b.t === null)) return a.t === null ? -1 : 1; return (a.t || "").padStart(5, "0") < (b.t || "").padStart(5, "0") ? -1 : 1; });
    return l;
  }

  /* 폰 위젯 (Widgets.kt) */
  function phone(host, theme, extra, scale) {
    host.className = "pw"; host.innerHTML = ""; applyVars(host, theme);
    if (scale) host.style.setProperty("--u", scale + "px");
    var h = el("div", "pw-h");
    h.appendChild(el("span", "pw-y", today.getFullYear() + " / ")); h.appendChild(el("span", "pw-m", String(today.getMonth() + 1)));
    h.appendChild(el("span", "pw-t", "7:40")); h.appendChild(el("span", "pw-b pw-r", "↻")); h.appendChild(el("span", "pw-b pw-a", "+"));
    host.appendChild(h);
    var wd = el("div", "pw-wd"); WD.forEach(function (w, i) { var s = el("span", "", w); if (i === 0) s.style.color = "var(--sun)"; if (i === 6) s.style.color = "var(--sat)"; wd.appendChild(s); }); host.appendChild(wd);
    var g = el("div", "pw-g"); g.style.gridTemplateRows = "repeat(" + rows + ",1fr)";
    for (var i = 0; i < rows * 7; i++) {
      var d = addDays(start, i), inM = d.getMonth() === today.getMonth(), c = el("div", "pw-c"), wdx = d.getDay();
      var n = el("span", "pw-n", String(d.getDate()));
      if (key(d) === key(today)) { n.style.background = "var(--blue)"; n.style.color = "#fff"; n.style.fontWeight = "700"; }
      else n.style.color = wdx === 0 ? (inM ? "var(--sun)" : "var(--sunFaint)") : wdx === 6 ? (inM ? "var(--sat)" : "var(--satFaint)") : (inM ? "var(--ink)" : "var(--faint)");
      c.appendChild(n);
      eventsFor(d, extra).slice(0, 2).forEach(function (e) { var ch = el("span", "pw-chip" + (e.fresh ? " new" : ""), label(e.t, e.n)); if (!inM) ch.style.color = "var(--faint)"; c.appendChild(ch); });
      g.appendChild(c);
    }
    host.appendChild(g);
  }

  /* 바탕화면 위젯 (CalendarView.cs + 아래 입력칸) */
  function desk(host, theme, extra, scale, opts) {
    opts = opts || {};
    host.className = "dw"; host.innerHTML = ""; applyVars(host, theme);
    if (scale) host.style.setProperty("--s", scale + "px");
    host.appendChild(el("div", "dw-h", today.getFullYear() + " / " + (today.getMonth() + 1)));
    var st = el("div", "dw-st", opts.status || ""); host.appendChild(st);
    var ctl = el("div", "dw-ctl"); ctl.appendChild(el("span", "", "‹")); ctl.appendChild(el("span", "today", KO ? "오늘" : "Today")); ctl.appendChild(el("span", "", "›")); ctl.appendChild(el("span", "", "⋯")); host.appendChild(ctl);
    var wd = el("div", "dw-wd"); WD.forEach(function (w, i) { var s = el("span", "", w); if (i === 0) s.style.color = "var(--sun)"; if (i === 6) s.style.color = "var(--sat)"; wd.appendChild(s); }); host.appendChild(wd);
    var g = el("div", "dw-g"); g.style.gridTemplateRows = "repeat(" + rows + ",1fr)";
    for (var i = 0; i < rows * 7; i++) {
      var d = addDays(start, i), inM = d.getMonth() === today.getMonth(), c = el("div", "dw-c"), wdx = d.getDay();
      var n = el("span", "dw-n" + (key(d) === key(today) ? " today" : ""), String(d.getDate()));
      if (key(d) !== key(today)) n.style.color = wdx === 0 ? (inM ? "var(--sun)" : "var(--sunFaint)") : wdx === 6 ? (inM ? "var(--sat)" : "var(--satFaint)") : (inM ? "var(--ink)" : "var(--faint)");
      c.appendChild(n);
      var evs = el("div", "dw-ev");
      eventsFor(d, extra).slice(0, 3).forEach(function (e) { var ch = el("div", "dw-chip" + (e.fresh ? " new" : ""), label(e.t, e.n)); if (!inM) ch.style.color = "var(--faint)"; evs.appendChild(ch); });
      c.appendChild(evs); g.appendChild(c);
    }
    host.appendChild(g);
    var q = el("div", "dw-q"), qt = el("div", "dw-qt");
    if (opts.typed) { qt.appendChild(document.createTextNode(opts.typed)); qt.appendChild(el("span", "dw-caret")); }
    else qt.appendChild(el("span", "dw-ph", KO ? "+ 일정 입력 · 예) 내일 3시 미팅, 12/20 김장" : "+ Add event · e.g. meeting tomorrow 3pm"));
    q.appendChild(qt); q.appendChild(el("span", "dw-save", KO ? "저장" : "Save")); host.appendChild(q);
  }

  var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function base() { return darkMQ && darkMQ.matches ? "dark" : "white"; }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

  /* 히어로: PC 바탕화면 위젯 아래 칸에 한 줄 → 저장 */
  var heroDesk = document.getElementById("hero-desk");
  var heroScale = function () { return +(heroDesk.getAttribute("data-scale")) || .8; };
  function wd2(d) { return (KO ? ["일","월","화","수","목","금","토"] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"])[d.getDay()]; }
  function heroLoop() {
    if (!heroDesk) return;
    var ev = addDays(today, HERO_EV[0]);
    var done = KO ? "✓ " + (ev.getMonth() + 1) + "/" + ev.getDate() + "(" + wd2(ev) + ") " + HERO_EV[1] + " " + HERO_EV[2] + " 저장했어요"
                  : "✓ Saved " + HERO_EV[2] + " " + (ev.getMonth() + 1) + "/" + ev.getDate() + " " + HERO_EV[1];
    if (reduce) { desk(heroDesk, base(), [[HERO_EV[0], HERO_EV[1], HERO_EV[2]]], heroScale(), { status: done }); return; }
    desk(heroDesk, base(), [], heroScale());
    for (var i = 1; i <= HERO_TYPED.length; i++) (function (i) { later(function () { desk(heroDesk, base(), [], heroScale(), { typed: HERO_TYPED.slice(0, i) }); }, 1200 + i * 160); })(i);
    var tEnd = 1200 + HERO_TYPED.length * 160 + 700;
    later(function () { desk(heroDesk, base(), [[HERO_EV[0], HERO_EV[1], HERO_EV[2], 1]], heroScale(), { status: done }); }, tEnd);
    later(heroLoop, tEnd + 5200);
  }

  /* 연동 릴레이: 한 곳에서 쓰면 세 기기에 모두 */
  var relaySteps = document.querySelectorAll("#relay-steps button");
  var devs = { phone: document.querySelector('[data-dev="phone"]'), mac: document.querySelector('[data-dev="mac"]'), pc: document.querySelector('[data-dev="pc"]') };
  var hubLine = document.getElementById("hub-line");
  var stepIdx = 0, auto = true, relayTimer = null;
  function showStep(k, fresh) {
    stepIdx = k;
    Array.prototype.forEach.call(relaySteps, function (b, i) { b.setAttribute("aria-current", i === k ? "true" : "false"); });
    var extra = RELAY.slice(0, k + 1).map(function (r, i) { return [r[1], r[2], r[3], fresh && i === k ? 1 : 0]; });
    var src = RELAY[k][0];
    for (var d in devs) {
      if (!devs[d]) continue;
      devs[d].classList.toggle("src", d === src);
      var host = devs[d].querySelector("[data-phone],[data-desk]");
      if (host.hasAttribute("data-phone")) phone(host, base(), extra, +host.getAttribute("data-scale"));
      else desk(host, base(), extra, +host.getAttribute("data-scale"), d === src ? { typed: RELAY[k][4] } : {});
    }
    var r = RELAY[k];
    if (hubLine) hubLine.textContent = KO ? "방금 들어온 일정: " + label(r[2], r[3]) : "Just added: " + label(r[2], r[3]);
  }
  function relayLoop() { showStep((stepIdx + 1) % RELAY.length, true); }
  if (relaySteps.length) {
    Array.prototype.forEach.call(relaySteps, function (b, i) {
      var s = b.querySelector("span"), r = RELAY[i];
      if (s && r && r[0] !== "phone") s.textContent = (r[0] === "ai" ? "" : KO ? "아래 칸에 " : "Bottom bar: ") + "“" + r[4] + "”";
    });
    Array.prototype.forEach.call(relaySteps, function (b) {
      b.addEventListener("click", function () { auto = false; clearInterval(relayTimer); showStep(+b.getAttribute("data-step"), !reduce); });
    });
    showStep(0, false);
    if (!reduce) relayTimer = setInterval(function () { if (auto && document.visibilityState === "visible") relayLoop(); }, 3600);
  }

  /* 폰 홈 화면 위젯 */
  document.querySelectorAll(".phone-home [data-phone]").forEach(function (h) { phone(h, "white", RELAY.map(function (r) { return [r[1], r[2], r[3]]; }), +h.getAttribute("data-scale")); });

  /* 테마 */
  var picker = document.getElementById("theme-picker"), big = document.getElementById("theme-big");
  if (picker && big) {
    var names = ["white","dark","warm","sage","lavender","midnight"], idx = 0, tAuto = true;
    var allEv = RELAY.map(function (r) { return [r[1], r[2], r[3]]; });
    function bigScale() { var st = big.parentNode, cs = getComputedStyle(st); return Math.min(1, (st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / 385); }
    function pick(n) {
      idx = names.indexOf(n); phone(big, n, allEv, bigScale());
      var p = pal(n); document.getElementById("theme-stage").style.background = p.line;
      Array.prototype.forEach.call(picker.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-t") === n ? "true" : "false"); });
    }
    Array.prototype.forEach.call(picker.querySelectorAll("button"), function (b) {
      var p = pal(b.getAttribute("data-t")); b.querySelector("i").style.background = "linear-gradient(135deg," + p.card + " 0 50%," + p.blue + " 50% 100%)";
      b.addEventListener("click", function () { tAuto = false; pick(b.getAttribute("data-t")); });
    });
    pick("white");
    window.addEventListener("resize", function () { pick(names[idx]); });
    if (!reduce) setInterval(function () { if (tAuto && document.visibilityState === "visible") pick(names[(idx + 1) % names.length]); }, 2800);
  }

  /* 화면 폭에 맞게 바탕화면 위젯 크기 */
  function fitHero() {
    if (!heroDesk) return;
    var wall = heroDesk.parentNode, w = wall.clientWidth - 56;
    heroDesk.setAttribute("data-scale", String(Math.max(.36, Math.min(.82, w / 760))));
  }
  function fitRelay() {
    for (var d in devs) {
      if (!devs[d]) continue;
      var host = devs[d].querySelector("[data-phone],[data-desk]"), w = devs[d].clientWidth;
      host.setAttribute("data-scale", String(host.hasAttribute("data-phone") ? Math.min(.9, w / 385) : Math.min(.62, w / 760)));
    }
    showStep(stepIdx, false);
  }
  fitHero(); fitRelay(); heroLoop();
  window.addEventListener("resize", function () { fitHero(); fitRelay(); });
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", function () { timers.forEach(clearTimeout); timers = []; heroLoop(); showStep(stepIdx, false); });

  var hdr = document.querySelector(".top");
  function onScroll() { if (hdr) hdr.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
