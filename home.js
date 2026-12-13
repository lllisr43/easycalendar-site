/* 이지캘린더 홈 — 위젯 목업과 움직임 (외부 스크립트 없음) */
(function () {
  "use strict";
  var KO = (document.documentElement.lang || "ko").indexOf("ko") === 0;
  var P = {
    white:    {ink:"#191F28",sub:"#8B95A1",faint:"#C5CBD3",line:"#F2F4F6",border:"#E5E8EB",sun:"#F04452",sat:"#3182F6",blue:"#3182F6",chip:"#F2F4F6",chipInk:"#4E5968",card:"#FFFFFF",page:"#F9FAFB"},
    dark:     {ink:"#E5E8EB",sub:"#8B95A1",faint:"#4E5968",line:"#26262D",border:"#333D4B",sun:"#FF6B76",sat:"#4D94F8",blue:"#3D86F5",chip:"#2A2A32",chipInk:"#B0B8C1",card:"#17171C",page:"#0F0F12"},
    warm:     {ink:"#3A2E22",sub:"#9C8A76",faint:"#CDBFAE",line:"#F1E8DC",border:"#E6DACB",sun:"#D9534F",sat:"#4A7BB7",blue:"#C4703A",chip:"#F3EADF",chipInk:"#6B5A48",card:"#FFFAF2",page:"#FBF4E9"},
    sage:     {ink:"#1F2A24",sub:"#7F8F85",faint:"#C2CCC5",line:"#EEF3EF",border:"#DDE6DF",sun:"#E0565B",sat:"#3F7FBF",blue:"#3E8E63",chip:"#ECF2ED",chipInk:"#4A5C51",card:"#F9FBF9",page:"#F3F7F4"},
    lavender: {ink:"#25213A",sub:"#8A85A0",faint:"#C9C5DA",line:"#F1EFF8",border:"#E2DEF0",sun:"#E5566A",sat:"#5B7CE6",blue:"#7B61D9",chip:"#F0EDFA",chipInk:"#544D72",card:"#FFFFFF",page:"#F7F5FC"},
    midnight: {ink:"#E6EAF2",sub:"#8792A8",faint:"#4A5570",line:"#1E2740",border:"#2B3654",sun:"#FF7A85",sat:"#6FA8FF",blue:"#4D8EF5",chip:"#1E2740",chipInk:"#B4BED3",card:"#121A2E",page:"#0B1122"}
  };
  var WD = KO ? ["일","월","화","수","목","금","토"] : ["S","M","T","W","T","F","S"];
  var SAMPLE = KO
    ? [[-9,"독서 모임"],[-6,"기획 회의"],[-2,"PT"],[0,"팀 미팅"],[0,"헬스"],[2,"PT"],[4,"치과 10시"],[6,"점심 약속"],[8,"보고서 마감"],[11,"가족 저녁"],[13,"운동"],[16,"출장"],[16,"KTX 8시"]]
    : [[-9,"Book club"],[-6,"Planning"],[-2,"Gym"],[0,"Team sync"],[0,"Workout"],[2,"Gym"],[4,"Dentist 10am"],[6,"Lunch"],[8,"Report due"],[11,"Family dinner"],[13,"Run"],[16,"Trip"],[16,"Train 8am"]];
  var TYPED = KO ? "내일 3시 미팅" : "Meeting tomorrow 3pm";
  var NEWCHIP = KO ? "3:00 미팅" : "3pm Meeting";

  var now = new Date();
  var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function key(d) { return d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate(); }
  var events = {};
  SAMPLE.forEach(function (s) { var k = key(addDays(today, s[0])); (events[k] = events[k] || []).push(s[1]); });
  var newKey = key(addDays(today, 1));

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  /* 위젯 한 장: 앱의 MonthGrid와 같은 구성 (헤더, 요일, 날짜, 일정 칩) */
  function widget(host, opts) {
    var p = P[opts.theme] || P.white, maxChips = opts.chips || 2;
    host.innerHTML = "";
    host.classList.add("wg");
    host.style.setProperty("--ink", p.ink); host.style.setProperty("--sub", p.sub); host.style.setProperty("--faint", p.faint);
    host.style.setProperty("--line", p.line); host.style.setProperty("--sun", p.sun); host.style.setProperty("--sat", p.sat);
    host.style.setProperty("--blue", p.blue); host.style.setProperty("--chip", p.chip); host.style.setProperty("--chipInk", p.chipInk);
    host.style.setProperty("--card", p.card);
    var head = el("div", "wg-head");
    head.appendChild(el("b", "wg-title", today.getFullYear() + " / " + (today.getMonth() + 1)));
    var btns = el("span", "wg-btns"); btns.appendChild(el("i", "wg-btn wg-re")); btns.appendChild(el("i", "wg-btn wg-add"));
    head.appendChild(btns); host.appendChild(head);
    if (opts.input) {
      var bar = el("div", "wg-input"); var t = el("span", "wg-typed"); var ph = el("span", "wg-ph", KO ? "한 줄로 입력…" : "Type in one line…");
      bar.appendChild(ph); bar.appendChild(t); bar.appendChild(el("span", "wg-caret")); host.appendChild(bar);
    }
    var wd = el("div", "wg-wd");
    WD.forEach(function (w, i) { wd.appendChild(el("span", i === 0 ? "sun" : i === 6 ? "sat" : "", w)); });
    host.appendChild(wd);
    var first = new Date(today.getFullYear(), today.getMonth(), 1);
    var start = addDays(first, -first.getDay());
    var last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    var rows = Math.ceil((first.getDay() + last.getDate()) / 7);
    var grid = el("div", "wg-grid"); grid.style.gridTemplateRows = "repeat(" + rows + ",1fr)";
    for (var i = 0; i < rows * 7; i++) {
      var d = addDays(start, i), inMonth = d.getMonth() === today.getMonth();
      var c = el("div", "wg-cell" + (inMonth ? "" : " out"));
      var n = el("span", "wg-n" + (d.getDay() === 0 ? " sun" : d.getDay() === 6 ? " sat" : "") + (key(d) === key(today) ? " today" : ""), String(d.getDate()));
      c.appendChild(n);
      var list = (events[key(d)] || []);
      list.slice(0, maxChips).forEach(function (t) { c.appendChild(el("span", "wg-chip", t)); });
      if (list.length > maxChips) c.appendChild(el("span", "wg-more", "+" + (list.length - maxChips)));
      if (key(d) === newKey) { c.setAttribute("data-new", "1"); }
      grid.appendChild(c);
    }
    host.appendChild(grid);
    return host;
  }
  function addNewChip(host) {
    var c = host.querySelector('[data-new="1"]'); if (!c || c.querySelector(".wg-chip.new")) return;
    var chip = el("span", "wg-chip new", NEWCHIP);
    var n = c.querySelector(".wg-n"); n.parentNode.insertBefore(chip, n.nextSibling);
    var chips = c.querySelectorAll(".wg-chip:not(.new)"); if (chips.length >= 2) chips[chips.length - 1].style.display = "none";
  }
  function clearNewChip(host) {
    var c = host.querySelector('[data-new="1"]'); if (!c) return;
    var x = c.querySelector(".wg-chip.new"); if (x) x.remove();
    Array.prototype.forEach.call(c.querySelectorAll(".wg-chip"), function (e) { e.style.display = ""; });
  }

  var darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  function base() { return darkMQ && darkMQ.matches ? "dark" : "white"; }
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function drawAll() {
    document.querySelectorAll("[data-widget]").forEach(function (h) {
      var th = h.getAttribute("data-theme") || base();
      widget(h, { theme: th, chips: +(h.getAttribute("data-chips") || 2), input: h.hasAttribute("data-input") });
    });
  }
  drawAll();
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", function () { drawAll(); });

  /* 히어로: 입력 → 칩 생성 → 다른 기기로 동기화, 반복 */
  var timers = [];
  function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
  function loop() {
    timers.forEach(clearTimeout); timers = [];
    var phone = document.querySelector("#hero-phone [data-widget]");
    var others = document.querySelectorAll("[data-sync] [data-widget]");
    var toast = document.getElementById("hero-toast");
    if (!phone) return;
    var typed = phone.querySelector(".wg-typed"), ph = phone.querySelector(".wg-ph"), bar = phone.querySelector(".wg-input");
    clearNewChip(phone); others.forEach(clearNewChip);
    if (typed) typed.textContent = ""; if (ph) ph.style.display = ""; if (bar) bar.classList.remove("on");
    if (toast) toast.classList.remove("show");
    document.querySelectorAll(".sync-dot").forEach(function (d) { d.classList.remove("go"); });
    if (reduce) { addNewChip(phone); others.forEach(addNewChip); if (typed) { ph.style.display = "none"; typed.textContent = TYPED; } return; }
    later(function () { if (bar) bar.classList.add("on"); if (ph) ph.style.display = "none"; }, 700);
    var t0 = 1000;
    for (var i = 1; i <= TYPED.length; i++) (function (i) { later(function () { typed.textContent = TYPED.slice(0, i); }, t0 + i * 110); })(i);
    var tDone = t0 + TYPED.length * 110 + 450;
    later(function () { addNewChip(phone); if (bar) bar.classList.remove("on"); typed.textContent = ""; ph.style.display = ""; }, tDone);
    later(function () { if (toast) toast.classList.add("show"); document.querySelectorAll(".sync-dot").forEach(function (d) { d.classList.add("go"); }); }, tDone + 400);
    others.forEach(function (o, k) { later(function () { addNewChip(o); }, tDone + 1300 + k * 350); });
    later(function () { if (toast) toast.classList.remove("show"); }, tDone + 3600);
    later(loop, tDone + 5600);
  }
  loop();
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", loop);

  /* 테마 보기 */
  var picker = document.getElementById("theme-picker"), big = document.getElementById("theme-big");
  if (picker && big) {
    var names = ["white","dark","warm","sage","lavender","midnight"], idx = 0, auto = true;
    function pick(n) {
      idx = names.indexOf(n);
      big.setAttribute("data-theme", n); widget(big, { theme: n, chips: 2 });
      var p = P[n]; var stage = document.getElementById("theme-stage");
      if (stage) stage.style.background = "linear-gradient(135deg," + p.page + "," + p.line + ")";
      Array.prototype.forEach.call(picker.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-t") === n ? "true" : "false"); });
    }
    Array.prototype.forEach.call(picker.querySelectorAll("button"), function (b) {
      var p = P[b.getAttribute("data-t")]; var sw = b.querySelector("i");
      if (sw) sw.style.background = "linear-gradient(135deg," + p.card + " 0 50%," + p.blue + " 50% 100%)";
      b.addEventListener("click", function () { auto = false; pick(b.getAttribute("data-t")); });
    });
    pick("white");
    if (!reduce) setInterval(function () { if (auto && document.visibilityState === "visible") pick(names[(idx + 1) % names.length]); }, 2600);
  }

  /* 스크롤하면 부드럽게 나타나기 */
  var items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) { items.forEach(function (e) { e.classList.add("in"); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.15 });
    items.forEach(function (e) { io.observe(e); });
  }
  /* 헤더 그림자 */
  var hdr = document.querySelector(".top");
  function onScroll() { if (hdr) hdr.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
