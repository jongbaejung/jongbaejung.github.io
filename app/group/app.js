/* 뉴젠 그룹웨어 복사본 — app.js (?v=0101init)
   클라이언트 측 CRUD + localStorage 영구 저장. 실제 원본(newgen365)과는 통신하지 않는다. */
(function () {
  "use strict";

  var LS = "ngw-clone-state-v1";
  var SEED = window.NGW_SEED;
  var state = null;
  var modalDepth = 0;
  var suppressPop = false;
  var drawerOpen = false;
  var toastTimer = null;

  /* ── 아이콘 ─────────────────────────────────────────────── */
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  var SVG = {
    home: svg('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>'),
    doc: svg('<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4"/><path d="M9.5 11h6M9.5 14.5h6M9.5 18h3.5"/>'),
    mail: svg('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.8 7 8.2 6 8.2-6"/>'),
    chat: svg('<path d="M4 5.5h16v11H9l-4.5 3.5v-3.5H4z"/><path d="M8 10h8M8 13h5"/>'),
    work: svg('<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V5.5h6v2"/><path d="M3.5 12.5h17"/>'),
    archive: svg('<path d="M4 5h16v4H4z"/><path d="M5.5 9v10h13V9"/><path d="M9.5 13h5"/>'),
    notice: svg('<path d="M4 10v4l11 5V5z"/><path d="M15 8.5a4.5 4.5 0 0 1 0 7"/><path d="M6.5 14.5 7.5 19h2.5l-.8-3.6"/>'),
    addr: svg('<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><circle cx="12" cy="10" r="2.6"/><path d="M7.8 17.5c.7-2 2.3-3 4.2-3s3.5 1 4.2 3"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
    search: svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>'),
    drive: svg('<path d="M9 4h6l6 10.5-3 5.5H6l-3-5.5z"/><path d="M9 4 6 10h12l3-5.5M6 10l3 10M18 10l-3 10"/>'),
    addon: svg('<path d="M10 4h4v2.2a2 2 0 1 0 3.8 1.2V10H20v4h-2.2a2 2 0 1 0-1.2 3.8V20h-4v-2.2A2 2 0 1 0 8.8 16.6V20h-4v-4H7a2 2 0 1 0-1.2-3.8H4v-4h2.2A2 2 0 1 0 10 6.2z"/>'),
    list: svg('<path d="M8 6.5h12M8 12h12M8 17.5h12"/><circle cx="4.3" cy="6.5" r="1"/><circle cx="4.3" cy="12" r="1"/><circle cx="4.3" cy="17.5" r="1"/>'),
    download: svg('<path d="M12 4v11"/><path d="m7.5 11 4.5 4.5L16.5 11"/><path d="M4.5 19.5h15"/>'),
    messenger: svg('<circle cx="9" cy="9" r="3.2"/><circle cx="17" cy="10" r="2.6"/><path d="M3.5 19c.6-3 2.8-4.6 5.5-4.6s4.9 1.6 5.5 4.6"/><path d="M15 14.6c2.8-.4 4.9 1 5.5 3.9"/>'),
    bell: svg('<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
    help: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.6a2.6 2.6 0 1 1 4 2.2c-.9.6-1.6 1.1-1.6 2.2"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M18.4 5.6l-1.7 1.7M7.3 16.7l-1.7 1.7"/>'),
    mic: svg('<rect x="9" y="3.5" width="6" height="10" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0"/><path d="M12 17.5v3M9 20.5h6"/>'),
    refresh: svg('<path d="M19 12a7 7 0 0 1-12.3 4.6"/><path d="M5 12a7 7 0 0 1 12.3-4.6"/><path d="M17.5 3.5v4h-4M6.5 20.5v-4h4"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    close: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    ext: svg('<path d="M13 5h6v6"/><path d="M19 5l-8 8"/><path d="M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5"/>'),
    chevL: svg('<path d="m14.5 6-6 6 6 6"/>'),
    chevR: svg('<path d="m9.5 6 6 6-6 6"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    sparkle: svg('<path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18l-1.8-5.4L4.5 10.8 10.2 9z"/>'),
    trash: svg('<path d="M5 7h14"/><path d="M9 7V4.8h6V7"/><path d="M6.8 7 7.7 20h8.6l.9-13"/><path d="M10.3 10.5v6M13.7 10.5v6"/>'),
    arrowL: svg('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>')
  };

  /* ── 유틸 ──────────────────────────────────────────────── */
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function isoOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function todayISO() { return isoOf(new Date()); }
  function parseISO(s) { var p = String(s || "").split("-"); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  function addDays(iso, n) { var d = parseISO(iso); d.setDate(d.getDate() + n); return isoOf(d); }
  function dow(iso) { return parseISO(iso).getDay(); }
  function nowHM() { var d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); }
  function nowStamp() { return todayISO() + " " + nowHM(); }
  function dot(iso) { return iso ? String(iso).replace(/-/g, ".") : ""; }
  var DOW = ["일", "월", "화", "수", "목", "금", "토"];
  function koDate(iso) { var d = parseISO(iso); return d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate()) + " (" + DOW[d.getDay()] + ")"; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { state.seq = (state.seq || 1000) + 1; return p + "-" + state.seq; }
  function toMin(t) { var p = String(t || "0:0").split(":"); return (+p[0]) * 60 + (+p[1] || 0); }
  function weekDates(iso) { var s = addDays(iso, -dow(iso)); var a = []; for (var i = 0; i < 7; i++) a.push(addDays(s, i)); return a; }
  function hm(mins) { mins = Math.max(0, Math.round(mins)); return Math.floor(mins / 60) + "h " + (mins % 60) + "m"; }
  var CHO = "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ";
  function chosung(s) { var c = String(s || "").charCodeAt(0); if (isNaN(c) || c < 0xac00 || c > 0xd7a3) return ""; return CHO[Math.floor((c - 0xac00) / 588)]; }

  /* ── 상태 ─────────────────────────────────────────────── */
  function buildState() {
    var s = {
      v: 1,
      profile: clone(SEED.profile),
      docs: clone(SEED.docs),
      events: clone(SEED.events),
      emails: clone(SEED.emails),
      notes: clone(SEED.notes),
      tasks: clone(SEED.tasks),
      resources: clone(SEED.resources),
      notices: clone(SEED.notices),
      employees: clone(SEED.employees),
      schedule: clone(SEED.schedule),
      anniversaries: clone(SEED.anniversaries),
      leaveEvents: SEED.buildLeaveEvents(),
      attendance: { records: {}, leaveTotal: 15, leaveUsed: 0, leaves: [] },
      ui: {},
      seq: 1000
    };
    var t = new Date();
    s.ui = {
      view: "home",
      approvalFilter: "recent", docSearch: "",
      mailBox: "in", mailFilter: "all", mailSearch: "",
      noteBox: "in", noteFilter: "all", noteSearch: "",
      taskMode: "list", taskFolder: "전체", taskFilter: "전체",
      resBox: "최근자료", resSearch: "",
      noticeBox: "최근공지", noticeSearch: "",
      addrDept: "전체", addrQuery: "",
      attYM: t.getFullYear() + "-" + pad(t.getMonth() + 1),
      calYM: t.getFullYear() + "-" + pad(t.getMonth() + 1),
      weekSel: todayISO()
    };
    return s;
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS);
      if (raw) {
        var s = JSON.parse(raw);
        if (s && s.v === 1 && s.docs && s.ui) { state = s; ensureUI(); return; }
      }
    } catch (e) { }
    state = buildState(); save();
  }
  function ensureUI() {
    var d = buildState().ui, k;
    for (k in d) if (!(k in state.ui)) state.ui[k] = d[k];
    if (!state.leaveEvents) state.leaveEvents = SEED.buildLeaveEvents();
    if (!state.attendance) state.attendance = { records: {}, leaveTotal: 15, leaveUsed: 0, leaves: [] };
  }
  function save() { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) { } }

  function hubUser() {
    try {
      var raw = localStorage.getItem("jung-hub-user") || localStorage.getItem("golf-scorebook-user");
      var u = raw ? JSON.parse(raw) : null;
      return (u && u.id) ? u : null;
    } catch (e) { return null; }
  }

  /* ── 개수 계산(원본 표기 기준 + 실제 변경 반영) ─────────────── */
  function countNotices(board) {
    var t = SEED.totals, sc = SEED.seedCounts, n = state.notices;
    if (board === "공지") return t.allNotice - sc.allNotice + n.filter(function (x) { return x.board === "공지"; }).length;
    if (board === "공유") return t.shareNotice - sc.shareNotice + n.filter(function (x) { return x.board === "공유"; }).length;
    if (board === "자유") return t.freeNotice - sc.freeNotice + n.filter(function (x) { return x.board === "자유"; }).length;
    return t.recentNotice - sc.recentNotice + n.length;
  }
  function countRes(box) {
    var t = SEED.totals, sc = SEED.seedCounts, r = state.resources;
    if (box === "최근자료") return t.recentRes - sc.recentRes + r.length;
    if (box === "디자인") return t.designRes - sc.designRes + r.filter(function (x) { return x.box === "디자인"; }).length;
    if (box === "회사규정") return t.ruleRes;
    if (box === "회의록") return t.minutesRes;
    if (box === "영업정책") return t.policyRes;
    if (box === "영업서식") return t.formRes;
    if (box === "상담자료") return t.consultRes;
    if (box === "영업자료") return t.salesRes;
    return r.length;
  }
  function docCounts() {
    var d = state.docs;
    var my = d.filter(function (x) { return x.drafter === "정종배"; });
    return {
      mine: my.length,
      minePending: my.filter(function (x) { return x.status !== "완료" && x.status !== "반려"; }).length,
      pending: d.filter(function (x) { return x.box === "미결" && x.status !== "완료" && x.status !== "반려"; }).length,
      pre: 0,
      post: d.filter(function (x) { return x.box === "후결"; }).length,
      reject: d.filter(function (x) { return x.status === "반려"; }).length,
      progress: d.filter(function (x) { return x.status === "진행" && (x.box === "미결" || x.box === "상신"); }).length,
      done: d.filter(function (x) { return x.box === "완료"; }).length,
      inProgress: d.filter(function (x) { return x.box === "수신진행"; }).length,
      inDone: SEED.totals.jsEnd - SEED.seedCounts.jsEnd + d.filter(function (x) { return x.box === "수신종결"; }).length,
      all: d.length
    };
  }
  function notifCounts() {
    var created = state.docs.filter(function (x) { return x.created; }).length;
    var mail = state.emails.filter(function (m) { return m.box === "in" && !m.read; }).length;
    var note = state.notes.filter(function (n) { return n.box === "in" && !n.read; }).length;
    return { approval: 713 + created, mail: mail, note: note };
  }
  function attToday() { return state.attendance.records[todayISO()] || null; }
  function recMin(rec, iso) {
    if (!rec || !rec.in) return 0;
    var end = rec.out ? toMin(rec.out) : (iso === todayISO() ? toMin(nowHM()) : 0);
    return Math.max(0, end - toMin(rec.in));
  }
  function weekMinutes(iso) {
    return weekDates(iso).reduce(function (a, d) { return a + recMin(state.attendance.records[d], d); }, 0);
  }
  function monthMinutes(ym) {
    var m = 0; for (var d in state.attendance.records) if (d.indexOf(ym) === 0) m += recMin(state.attendance.records[d], d); return m;
  }
  function leaveRemain() { return Math.max(0, state.attendance.leaveTotal - state.attendance.leaveUsed); }
  function attStatusText() { var r = attToday(); if (!r || !r.in) return "미등록"; return r.out ? "퇴근완료" : "근무중"; }
  function nickname() { var u = hubUser(); return (u && u.name) ? u.name : state.profile.name; }

  /* ── 토스트 ────────────────────────────────────────────── */
  function toast(msg) {
    var el = document.getElementById("toast");
    if (el) el.remove();
    el = document.createElement("div");
    el.id = "toast"; el.className = "toast"; el.textContent = msg;
    document.body.appendChild(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (el && el.parentNode) el.remove(); }, 2200);
  }

  /* ── 모달 ──────────────────────────────────────────────── */
  function openModal(html, wide) {
    var root = document.getElementById("modalRoot");
    root.innerHTML = '<div class="modal-ov" id="modalOv"><div class="modal' + (wide ? " wide" : "") + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    if (modalDepth === 0) {
      try { history.pushState({ __ngwGuard: true, __ngwModal: true }, ""); } catch (e) { }
    }
    modalDepth = 1;
  }
  function hideModalOnly() {
    var root = document.getElementById("modalRoot");
    root.innerHTML = "";
    modalDepth = Math.max(0, modalDepth - 1);
  }
  function closeModal() {
    if (modalDepth <= 0) { hideModalOnly(); return; }
    hideModalOnly();
    suppressPop = true;
    try { history.back(); } catch (e) { suppressPop = false; }
  }
  function modalHead(title) {
    return '<div class="modal-h"><h3>' + esc(title) + '</h3><button class="icon-btn" type="button" data-act="modal-close" aria-label="닫기">' + SVG.close + '</button></div>';
  }

  /* ── 뒤로 가기 가드 ────────────────────────────────────── */
  function armGuard() {
    try { if (!history.state || !history.state.__ngwGuard) history.pushState({ __ngwGuard: true }, ""); } catch (e) { }
  }
  window.addEventListener("popstate", function (ev) {
    if (suppressPop) { suppressPop = false; return; }
    if (modalDepth > 0) { hideModalOnly(); modalDepth = 0; return; }
    if (drawerOpen) { setDrawer(false); armGuard(); return; }
    if (state && state.ui && state.ui.view !== "home") { state.ui.view = "home"; save(); render(); armGuard(); return; }
    if (ev.state && ev.state.__ngwGuard && !ev.state.__ngwModal) return;
    armGuard();
    showExitConfirm();
  });
  function showExitConfirm() {
    if (document.getElementById("exitRoot").innerHTML) return;
    document.getElementById("exitRoot").innerHTML =
      '<div class="exit-ov"><div class="exit-box"><div class="et">정말 나가시겠습니까?</div><div class="ed">뒤로 가기를 눌러 그룹웨어 복사본을 나가려고 해요.</div>' +
      '<div class="btns"><button type="button" class="btn primary" data-act="exit-stay">계속 있기</button><button type="button" class="btn danger" data-act="exit-leave">나가기</button></div></div></div>';
  }
  function hideExit() { var r = document.getElementById("exitRoot"); if (r) r.innerHTML = ""; }

  /* ── 로그인 가드 ───────────────────────────────────────── */
  function gateHTML() {
    return '<div class="gate"><div class="card"><div class="logo-row">' + logoSVG(46) + '</div>' +
      '<h1>개인 허브에서 로그인 후 이용해 주세요</h1>' +
      '<p>이 페이지는 정종배 님의 개인 허브 안에 있는 <b>뉴젠 그룹웨어 복사본</b>입니다.<br>허브에 로그인한 브라우저에서만 열립니다.</p>' +
      '<a class="btn primary" href="../../index.html">← 개인 허브로 가기</a>' +
      '<p style="margin-top:12px;font-size:12px;color:#6b7a8c">허브에서 로그인한 뒤 이 페이지를 다시 열어 주세요.</p></div></div>';
  }
  function logoSVG(size) {
    return '<span class="logo-mark" style="width:' + size + 'px;height:' + size + 'px;flex-basis:' + size + 'px">' +
      '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><rect x="2" y="6" width="9" height="28" rx="2" fill="#1c7fd6"/><rect x="13" y="6" width="9" height="28" rx="2" fill="#2fa3e8"/><path d="M25 34V6l11 28V6" fill="none" stroke="#163f66" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/></svg></span>';
  }

  /* ── 사이드바/상단바 ────────────────────────────────────── */
  var MENUS = [
    { view: "approval", label: "전자결재", icon: "doc" },
    { view: "mail", label: "전자메일", icon: "mail" },
    { view: "note", label: "사내통신", icon: "chat" },
    { view: "task", label: "업무관리", icon: "work" },
    { view: "resource", label: "자료실", icon: "archive" },
    { view: "notice", label: "공지게시", icon: "notice" },
    { view: "addr", label: "주소록", icon: "addr" },
    { view: "attendance", label: "근태관리", icon: "clock" }
  ];
  function sideHTML(v) {
    var h = '<aside class="sidebar" aria-label="주메뉴">';
    h += '<button type="button" class="side-home' + (v === "home" ? " on" : "") + '" data-act="nav" data-view="home" aria-label="홈" title="홈">' + SVG.home + '</button>';
    MENUS.forEach(function (m) {
      h += '<button type="button" class="side-item' + (v === m.view ? " on" : "") + '" data-act="nav" data-view="' + m.view + '">' + SVG[m.icon] + '<span>' + m.label + '</span></button>';
    });
    return h + '</aside>';
  }
  function drawerHTML(v) {
    var h = '<div class="drawer-ov' + (drawerOpen ? " open" : "") + '" id="drawerOv" data-act="drawer-close"></div>' +
      '<nav id="drawer" class="drawer' + (drawerOpen ? " open" : "") + '" aria-label="모바일 메뉴">' +
      '<div class="drawer-h"><span>뉴젠 그룹웨어 <small style="font-weight:600;opacity:.8">복사본</small></span><button type="button" class="icon-btn" data-act="drawer-close" aria-label="닫기">' + SVG.close + '</button></div>' +
      '<button type="button" class="drawer-item' + (v === "home" ? " on" : "") + '" data-act="nav" data-view="home">' + SVG.home + '홈</button>';
    MENUS.forEach(function (m) {
      h += '<button type="button" class="drawer-item' + (v === m.view ? " on" : "") + '" data-act="nav" data-view="' + m.view + '">' + SVG[m.icon] + m.label + '</button>';
    });
    h += '<a class="drawer-item" href="../../index.html" style="text-decoration:none">' + SVG.arrowL + '개인 허브로</a>' +
      '<div class="drawer-foot">모든 입력은 이 브라우저에만 저장됩니다 · 원본 그룹웨어와 통신하지 않습니다.</div></nav>';
    return h;
  }
  function setDrawer(open) {
    drawerOpen = !!open;
    var ov = document.getElementById("drawerOv"), dr = document.getElementById("drawer");
    if (ov) ov.classList.toggle("open", drawerOpen);
    if (dr) dr.classList.toggle("open", drawerOpen);
    if (drawerOpen) { try { if (!history.state || !history.state.__ngwGuard) history.pushState({ __ngwGuard: true }, ""); } catch (e) { } }
  }
  function topbarHTML(v) {
    var nm = nickname();
    return '<header class="topbar">' +
      '<button type="button" class="hamburger" data-act="drawer-open" aria-label="메뉴 열기">' + SVG.menu + '</button>' +
      '<a class="logo" href="../../index.html" title="개인 허브로"><span class="logo-mark">' +
      '<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><rect x="2" y="6" width="9" height="28" rx="2" fill="#1c7fd6"/><rect x="13" y="6" width="9" height="28" rx="2" fill="#2fa3e8"/><path d="M25 34V6l11 28V6" fill="none" stroke="#163f66" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"/></svg></span>' +
      '<span class="logo-txt"><b>newzen경인</b><small>Tax Accounting ERP software</small></span></a>' +
      '<a class="btn sm hub-back" href="../../index.html" style="margin-left:6px;text-decoration:none">' + SVG.arrowL + '<span>개인 허브</span></a>' +
      '<div class="top-spacer"></div>' +
      '<div class="top-actions">' +
      '<button type="button" class="icon-btn opt2" data-act="top-search" aria-label="검색">' + SVG.search + '</button>' +
      '<button type="button" class="coreai-btn" data-act="top-etc" data-name="CoreAi">' + SVG.sparkle + '<span>CoreAi</span></button>' +
      '<button type="button" class="icon-btn opt2" data-act="top-etc" data-name="드라이브" aria-label="드라이브">' + SVG.drive + '</button>' +
      '<button type="button" class="icon-btn opt2" data-act="top-etc" data-name="Add-on" aria-label="Add-on">' + SVG.addon + '</button>' +
      '<button type="button" class="icon-btn opt2" data-act="top-etc" data-name="목록" aria-label="목록">' + SVG.list + '</button>' +
      '<button type="button" class="icon-btn opt2" data-act="top-etc" data-name="다운로드" aria-label="다운로드">' + SVG.download + '</button>' +
      '<button type="button" class="icon-btn opt2" data-act="top-etc" data-name="메신저" aria-label="메신저">' + SVG.messenger + '</button>' +
      '<button type="button" class="icon-btn" data-act="notif-open" aria-label="알림">' + SVG.bell + '<i class="dot"></i></button>' +
      '<button type="button" class="user-chip" data-act="top-etc" data-name="내 정보">' + '<span class="user-ava">' + esc(nm.slice(0, 1)) + '</span><span class="hide-md">' + esc(nm) + ' ▾</span></button>' +
      '<button type="button" class="icon-btn" data-act="top-etc" data-name="사용자가이드" aria-label="도움말">' + SVG.help + '</button>' +
      '<button type="button" class="icon-btn" data-act="settings" aria-label="설정">' + SVG.gear + '</button>' +
      '</div></header>';
  }

  /* ── 공통 조각 ─────────────────────────────────────────── */
  function micBtn(id) { return '<button type="button" class="mic-btn" data-act="voice" data-target="' + id + '" title="음성 입력" aria-label="음성 입력">' + SVG.mic + '</button>'; }
  function searchBox(id, ph, val) {
    return '<div class="search-wrap"><input id="' + id + '" type="search" placeholder="' + esc(ph) + '" value="' + esc(val || "") + '" data-input="search" autocomplete="off">' + micBtn(id) + '</div>';
  }
  function emptyRow(cols, text) { return '<tr><td class="tb-empty" colspan="' + cols + '">' + esc(text || "자료가 없습니다.") + '</td></tr>'; }
  function readChip(read) { return read ? '<span class="chip gray">열람</span>' : '<span class="chip">미열람</span>'; }

  /* ══════════════ 홈 대시보드 ══════════════ */
  function homeHTML() {
    var h = new Date().getHours();
    var greet = h < 12 ? "좋은 아침이에요" : (h < 18 ? "좋은 오후예요" : "좋은 저녁이에요");
    var nc = notifCounts(), cnt = docCounts(), nm = nickname();
    var d = new Date();

    // 업무 알림 rows
    var inbox = state.docs.filter(function (x) { return x.box === "수신종결" || x.box === "수신진행"; }).slice(0, 30);
    var notifRows = inbox.map(function (x) {
      return '<div class="notif-row" data-act="open-doc" data-id="' + x.id + '"><span class="chip">수신</span><span class="notif-title">' + esc(x.title) + '</span><span class="notif-who">' + esc(x.drafter) + '</span><span class="notif-date">' + esc(dot(x.date)) + '</span></div>';
    }).join("") || '<div class="sched-empty">받은 문서가 없습니다.</div>';

    // 주간 스트립
    var sel = state.ui.weekSel || todayISO();
    var wd = weekDates(sel), today = todayISO();
    var strip = '<button type="button" class="nav" data-act="week-move" data-n="-7" aria-label="이전 주">‹</button>';
    wd.forEach(function (day) {
      var k = dow(day);
      strip += '<button type="button" class="wk' + (day === sel ? " sel" : "") + '" data-act="week-sel" data-date="' + day + '"><small class="' + (k === 0 ? "sun" : k === 6 ? "sat" : "") + '">' + DOW[k] + '</small><b>' + parseISO(day).getDate() + '</b></button>';
    });
    strip += '<button type="button" class="nav" data-act="week-move" data-n="7" aria-label="다음 주">›</button>';

    var dayEvents = state.schedule.filter(function (e) { return e.date === sel; });
    var schedBody;
    if (!dayEvents.length) {
      schedBody = '<div class="sched-empty">선택한 날짜에 등록된 일정이 없습니다.</div>';
    } else {
      schedBody = dayEvents.map(function (e) {
        return '<div class="sched-item"><div><div class="t">' + esc(e.title) + '</div>' + (e.memo ? '<div class="m">' + esc(e.memo) + '</div>' : '') + '</div>' + (e.time ? '<span class="time">' + esc(e.time) + '</span>' : '') + '<button type="button" class="del" data-act="sched-del" data-id="' + e.id + '" aria-label="일정 삭제">✕</button></div>';
      }).join("");
    }

    // 기념일 (이번 달)
    var ym = today.slice(0, 7);
    var annis = state.anniversaries.filter(function (a) { return a.date && a.date.slice(0, 7) === ym; });
    var anniBody = annis.length ? ('<table class="plain-table"><thead><tr><th>일자</th><th>부서</th><th>대상자</th><th>구분</th></tr></thead><tbody>' +
      annis.map(function (a) { return '<tr><td>' + esc(dot(a.date)) + '</td><td>' + esc(a.dept || "—") + '</td><td>' + esc(a.name) + '</td><td>' + esc(a.kind || "—") + '</td></tr>'; }).join("") +
      '</tbody></table>') : '<div class="anni-empty">오늘 등록된 기념일이 없습니다.</div>';

    // 근태
    var rec = attToday();
    var st = attStatusText();
    var wkMin = weekMinutes(today), pct = Math.min(100, Math.round(wkMin / (40 * 60) * 100));

    // 공지 탭
    var tab = state.ui.noticeTab || "최근공지";
    var tabs = [["최근공지", "최근공지"], ["공지", "전체공지사항"], ["공유", "★공유업무"], ["자유", "자유게시판"]];
    var nlist = noticeFilter(tab).slice(0, 4);
    var tabHtml = tabs.map(function (t) { return '<button type="button" class="linkish" data-act="home-notice-tab" data-tab="' + t[0] + '" style="' + (tab === t[0] ? 'color:#0b6fb8;border-bottom:2px solid #1a6fc4;border-radius:0;padding-bottom:3px' : 'color:#6b7a8c') + '">' + t[1] + '</button>'; }).join('<span style="color:#c5ced9"> | </span>');
    var nrows = nlist.map(function (n) {
      return '<div class="top-notice-row" data-act="open-notice" data-id="' + n.id + '"><span class="ttl">[' + boardLabel(n.board) + '] ' + esc(n.title) + '</span><span class="dt">' + esc(dot(n.date)) + '</span></div>';
    }).join("") || '<div class="sched-empty">게시글이 없습니다.</div>';

    return '<div class="greet"><div class="greet-ava">' + esc(nm.slice(0, 1)) + '</div><div><h2>' + greet + ', ' + esc(nm) + '님</h2>' +
      '<div class="sub">' + koDate(today) + ' &nbsp;|&nbsp; 오늘도 멋진 하루 보내세요.</div></div></div>' +
      '<div class="dash">' +
      // 1열: 업무알림 + 근태
      '<div class="dcol c1">' +
      '<section class="card"><div class="card-h"><h3>업무 알림</h3><div class="card-tools"><button type="button" class="icon-btn" data-act="re-render" aria-label="새로고침">' + SVG.refresh + '</button><button type="button" class="icon-btn" data-act="nav" data-view="approval" aria-label="전자결재 열기">' + SVG.ext + '</button></div></div>' +
      '<div class="card-b"><div class="stat-row">' +
      '<button type="button" class="stat-box" data-act="nav" data-view="approval">' + SVG.doc + '<span class="lab">전자결재</span><b>' + nc.approval + '</b></button>' +
      '<button type="button" class="stat-box" data-act="nav" data-view="mail">' + SVG.mail + '<span class="lab">전자메일</span><b>' + nc.mail + '</b></button>' +
      '<button type="button" class="stat-box" data-act="nav" data-view="note">' + SVG.chat + '<span class="lab">사내통신</span><b>' + nc.note + '</b></button>' +
      '</div><div class="notif-list">' + notifRows + '</div></div></section>' +

      '<section class="card"><div class="card-h"><h3>근태 현황</h3><div class="card-tools"><button type="button" class="icon-btn" data-act="nav" data-view="attendance" aria-label="근태관리 열기">' + SVG.ext + '</button></div></div>' +
      '<div class="card-b"><div class="att-row">' +
      '<div class="att-cell"><div class="lab">상태</div><div class="val">' + st + '</div></div>' +
      '<div class="att-cell"><div class="lab">출근</div><div class="val small">' + (rec && rec.in ? esc(rec.in) : "--:--") + '</div></div>' +
      '<div class="att-cell"><div class="lab">퇴근</div><div class="val small">' + (rec && rec.out ? esc(rec.out) : "--:--") + '</div></div>' +
      '</div>' +
      '<div class="att-btns">' +
      '<button type="button" class="btn primary sm" data-act="clock-in"' + (rec && rec.in ? ' disabled' : '') + '>출근 처리</button>' +
      '<button type="button" class="btn sm" data-act="clock-out"' + (!rec || !rec.in || rec.out ? ' disabled' : '') + '>퇴근 처리</button>' +
      '</div>' +
      '<div class="att-week"><div class="row"><span>이번 주 근무 <b style="color:#1b2735">' + hm(wkMin) + '</b></span><b>' + pct + '%</b></div><div class="progress"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="att-foot"><div><div class="lab">잔여 연차</div><div class="val">' + leaveRemain() + '</div></div><div><div class="lab">사용 연차</div><div class="val">' + state.attendance.leaveUsed + '</div></div><div><div class="lab">월 근무</div><div class="val">' + hm(monthMinutes(today.slice(0, 7))) + '</div></div></div>' +
      '</div></section></div>' +

      // 2열: 오늘의 일정 + 공지사항
      '<div class="dcol c2">' +
      '<section class="card"><div class="card-h"><h3>오늘의 일정</h3><div class="card-tools"><button type="button" class="icon-btn" data-act="re-render" aria-label="새로고침">' + SVG.refresh + '</button><button type="button" class="icon-btn" data-act="sched-add" data-date="' + sel + '" aria-label="일정 추가">' + SVG.plus + '</button></div></div>' +
      '<div class="card-b"><div class="week-strip">' + strip + '</div><div style="font-size:12px;color:#6b7a8c;padding:6px 2px 0">' + koDate(sel) + (dayEvents.length ? ' · ' + dayEvents.length + '건' : '') + '</div><div class="sched-body">' + schedBody + '</div></div></section>' +

      '<section class="card"><div class="card-h"><h3>공지사항</h3><div class="card-tools"><button type="button" class="icon-btn" data-act="home-notice-refresh" aria-label="새로고침">' + SVG.refresh + '</button><button type="button" class="icon-btn" data-act="nav" data-view="notice" aria-label="공지게시 열기">' + SVG.ext + '</button></div></div>' +
      '<div class="card-b"><div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:12.5px;font-weight:700;padding-bottom:4px">' + tabHtml + '</div><div>' + nrows + '</div></div></section></div>' +

      // 3열: 기념일
      '<div class="dcol c3"><section class="card"><div class="card-h"><h3>이번 달 기념일</h3><div class="card-tools"><button type="button" class="icon-btn" data-act="anniv-add" aria-label="기념일 추가">' + SVG.plus + '</button></div></div>' +
      '<div class="card-b">' + anniBody + '</div></section></div>' +
      '</div>';
  }

  function boardLabel(b) { return b === "공지" ? "전체공지사항" : b === "공유" ? "★공유업무" : "자유게시판"; }
  function noticeFilter(tab) {
    var list;
    if (tab === "공지" || tab === "전체공지사항") list = state.notices.filter(function (n) { return n.board === "공지"; });
    else if (tab === "공유" || tab === "★공유업무") list = state.notices.filter(function (n) { return n.board === "공유"; });
    else if (tab === "자유" || tab === "자유게시판") list = state.notices.filter(function (n) { return n.board === "자유"; });
    else list = state.notices.slice();
    return list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }

  /* ══════════════ 전자결재 ══════════════ */
  var AP_TITLES = {
    recent: "최근 결재문서", pending: "미결문서", pre: "선결문서", post: "후결문서", reject: "반려문서", progress: "진행문서",
    done: "완료문서", "in-progress": "수신문서(진행)", "in-done": "수신문서(종결)", all: "전체문서함", dept: "부서문서함", mine: "상신함"
  };
  function docsFor(f) {
    var d = state.docs;
    switch (f) {
      case "pending": return d.filter(function (x) { return x.box === "미결" && x.status !== "완료" && x.status !== "반려"; });
      case "pre": return [];
      case "post": return d.filter(function (x) { return x.box === "후결"; });
      case "reject": return d.filter(function (x) { return x.status === "반려"; });
      case "progress": return d.filter(function (x) { return x.status === "진행" && (x.box === "미결" || x.box === "상신"); });
      case "done": return d.filter(function (x) { return x.box === "완료"; });
      case "in-progress": return d.filter(function (x) { return x.box === "수신진행"; });
      case "in-done": return d.filter(function (x) { return x.box === "수신종결"; });
      case "all": return d.slice();
      case "dept": return [];
      case "mine": return d.filter(function (x) { return x.drafter === "정종배"; });
    }
    return d;
  }
  function statusChip(s) {
    if (s === "완료") return '<span class="chip green">완료</span>';
    if (s === "반려") return '<span class="chip red">반려</span>';
    if (s === "임시저장") return '<span class="chip gray">임시저장</span>';
    if (s === "상신") return '<span class="chip amber">상신</span>';
    return '<span class="chip amber">' + esc(s || "진행") + '</span>';
  }
  function approvalSubHTML(ui) {
    var c = docCounts(), f = ui.approvalFilter;
    function lnk(label, filter, cnt, cls) {
      return '<button type="button" class="sub-link ' + (cls || "") + (f === filter ? " on" : "") + '" data-act="ap-sub" data-sub="' + filter + '"><span>' + label + '</span>' + (cnt != null ? '<span class="cnt">- (' + cnt + ')</span>' : '') + '</button>';
    }
    function stat(label) { return '<div class="sub-static">' + label + '</div>'; }
    return '<nav class="subnav" aria-label="전자결재 메뉴">' +
      '<button type="button" class="sub-link' + (f === "mine" ? " on" : "") + '" data-act="ap-sub" data-sub="mine"><span>상신함</span><span class="cnt">- (' + c.minePending + ' / ' + c.mine + ')</span></button>' +
      stat("보관함") +
      '<div class="grp">결재함</div>' +
      '<div class="sub-static" style="padding:4px 9px;color:#3a4a5d;font-weight:700">결재대기함</div>' +
      lnk("미결문서", "pending", c.pending, "indent") + lnk("선결문서", "pre", c.pre, "indent") + lnk("후결문서", "post", c.post, "indent") + lnk("반려문서", "reject", c.reject, "indent") + lnk("진행문서", "progress", c.progress, "indent") + lnk("완료문서", "done", c.done, "indent") +
      '<div class="sub-static" style="padding:4px 9px;color:#3a4a5d;font-weight:700">수신문서함</div>' +
      lnk("수신문서(진행)", "in-progress", c.inProgress, "indent") + lnk("수신문서(종결)", "in-done", c.inDone, "indent") +
      lnk("전체문서함", "all", c.all) + lnk("부서문서함", "dept", 0) +
      '<div class="grp">공문발송함</div>' + stat("전체공문함") + stat("개인공문함") +
      '<div class="grp">설정</div>' + stat("결재환경설정") + stat("개인문서함설정") +
      '<div class="grp">이관문서함</div>' + stat("이관대기함") + stat("이관문서권한승인") + stat("이관문서함설정") +
      '<div class="grp">인수인계함</div>' + stat("인수인계설정") + stat("인수인계문서") +
      '</nav>';
  }
  function approvalHTML() {
    var ui = state.ui, f = ui.approvalFilter || "recent", c = docCounts();
    var body;
    if (f === "recent") {
      var recent = docsFor("done").slice(0, 6);
      var ev = state.events.slice(0, 14);
      var myPending = state.docs.filter(function (x) { return x.drafter === "정종배" && x.status !== "완료" && x.status !== "반려"; });
      body = '<div class="kpi-row" style="margin-bottom:14px">' +
        '<button type="button" class="kpi" data-act="ap-sub" data-sub="progress"><span>상신 진행</span><b>' + c.minePending + '</b></button>' +
        '<button type="button" class="kpi" data-act="ap-sub" data-sub="progress"><span>진행 문서</span><b>' + c.progress + '</b></button>' +
        '<button type="button" class="kpi" data-act="ap-sub" data-sub="in-done"><span>수신 참조</span><b>30</b></button></div>' +
        '<div class="two-col">' +
        '<div><div class="section-t">최근 결재문서</div><div class="mini-list">' + (recent.map(function (x) {
          return '<div class="mini-row" data-act="open-doc" data-id="' + x.id + '"><span class="chip green">종결</span><span class="ttl">' + esc(x.title) + '</span><span class="dt">' + esc(x.drafter) + ' · ' + esc(dot(x.closed || x.date)) + '</span></div>';
        }).join("") || '<div class="tb-empty">자료가 없습니다.</div>') + '</div></div>' +
        '<div><div class="section-t">최근 결재 이벤트</div><div class="mini-list">' + (ev.map(function (e) {
          return '<div class="mini-row" style="grid-template-columns:46px minmax(0,1fr) auto" data-act="noop"><span class="chip gray">' + esc(e.status) + '</span><span class="ttl">' + esc(e.kind) + ' · ' + esc(e.who) + ' — ' + esc(e.title) + '</span><span class="dt">' + esc(e.at) + '</span></div>';
        }).join("") || '<div class="tb-empty">이벤트가 없습니다.</div>') + '</div></div></div>' +
        '<div class="section-t">상신 진행 문서 <span style="font-weight:600;color:#6b7a8c;font-size:12px">' + myPending.length + '건</span></div>' +
        '<div class="tblwrap"><table class="tb"><thead><tr><th>기안 양식</th><th>제목</th><th>기안자</th><th>기안일</th><th>상태</th><th>결재 진행</th></tr></thead><tbody>' +
        (myPending.map(function (x) {
          return '<tr class="clickable" data-act="open-doc" data-id="' + x.id + '"><td class="nowrap">' + esc(x.form) + '</td><td class="title">' + esc(x.title) + '</td><td class="nowrap">' + esc(x.drafter) + '</td><td class="nowrap">' + esc(x.date) + '</td><td class="nowrap">' + statusChip(x.status) + '</td><td class="nowrap">0 / 1</td></tr>';
        }).join("") || emptyRow(6, "상신 진행 문서가 없습니다.")) + '</tbody></table></div>';
    } else {
      var q = (ui.docSearch || "").trim().toLowerCase();
      var list = docsFor(f).filter(function (x) { return !q || (x.title + x.docNo + x.drafter + x.form).toLowerCase().indexOf(q) >= 0; });
      var chips = [["pending", "결재대기"], ["progress", "진행"], ["done", "완료"], ["in-done", "수신함"], ["all", "전체"]];
      body = '<div class="toolbar"><div class="filter-chips">' + chips.map(function (ch) {
        return '<button type="button" class="fchip' + (f === ch[0] ? " on" : "") + '" data-act="ap-sub" data-sub="' + ch[0] + '">' + ch[1] + '</button>';
      }).join("") + '</div>' + searchBox("docSearch", "제목, 내용, 문서번호, 기안자", ui.docSearch) + '</div>' +
        '<div class="tblwrap"><table class="tb"><thead><tr><th>양식</th><th>문서번호</th><th>제목</th><th>기안자</th><th>기안일</th><th>상태</th><th>종결일</th><th>최종결재</th><th>열람여부</th></tr></thead><tbody>' +
        (list.map(function (x) {
          return '<tr class="clickable" data-act="open-doc" data-id="' + x.id + '"><td class="nowrap">' + esc(x.form) + '</td><td class="nowrap" style="color:#5d6e82">' + esc(x.docNo) + '</td><td class="title">' + (x.unread ? '<i class="unread-dot"></i>' : '') + esc(x.title) + '</td><td class="nowrap">' + esc(x.drafter) + '</td><td class="nowrap">' + esc(x.date) + '</td><td class="nowrap">' + statusChip(x.status) + '</td><td class="nowrap">' + esc(x.closed || "") + '</td><td class="nowrap">' + esc(x.approver || "") + '</td><td class="nowrap">' + readChip(!x.unread) + '</td></tr>';
        }).join("") || emptyRow(9)) + '</tbody></table></div>' +
        '<div class="tb-foot"><span>리스트 개수 <b>' + list.length + '</b>건</span><span>표시 ' + list.length + ' / 원본 기준 ' + (f === "in-done" ? c.inDone : list.length) + '</span></div>';
    }
    return '<div class="page-head"><div><h2>전자결재</h2><div class="sub">기안·결재·수신 문서함 (복사본 — 승인/반려는 이 브라우저에만 반영)</div></div><div><button type="button" class="btn primary" data-act="doc-new">✎ 결재작성</button></div></div>' +
      '<div class="view-grid">' + approvalSubHTML(ui) +
      '<section class="panel"><div class="panel-h"><h3>' + esc(AP_TITLES[f] || "") + '</h3>' + (f !== "recent" ? '<button type="button" class="btn sm primary" data-act="doc-new">+ 새 기안</button>' : '') + '</div><div class="panel-b">' + body + '</div></section></div>';
  }

  function openDocModal(id) {
    var d = state.docs.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    if (d.unread) { d.unread = false; save(); render(); }
    var canAct = (d.status !== "완료" && d.status !== "반려");
    var line = '<div class="node done">기안<small>' + esc(d.drafter) + '</small></div><span class="arrow">→</span>' +
      '<div class="node ' + (d.status === "완료" ? "done" : d.status === "반려" ? "wait" : "wait") + '">' + (d.status === "완료" ? "승인" : d.status === "반려" ? "반려" : "결재 대기") + '<small>' + esc(d.approver || "결재자") + '</small></div>';
    var body = modalHead("문서 상세 — " + d.title) +
      '<div class="modal-b"><dl class="kv"><dt>양식</dt><dd>' + esc(d.form) + '</dd><dt>문서번호</dt><dd>' + esc(d.docNo) + '</dd><dt>기안자</dt><dd>' + esc(d.drafter) + '</dd>' +
      '<dt>기안일</dt><dd>' + esc(d.date) + '</dd><dt>상태</dt><dd>' + statusChip(d.status) + '</dd><dt>종결일</dt><dd>' + esc(d.closed || "—") + '</dd><dt>최종결재</dt><dd>' + esc(d.approver || "—") + '</dd>' +
      (d.comments ? '<dt>결재 코멘트</dt><dd>' + d.comments + '건</dd>' : '') + '</dl>' +
      '<div style="font-size:12px;font-weight:700;color:#3a4a5d;margin-bottom:2px">결재선</div><div class="approve-line">' + line + '</div>' +
      '<div class="doc-body">' + esc(d.content || "복사본용 문서입니다. 원문 본문은 사내 그룹웨어에서 확인해 주세요.") + '</div></div>' +
      '<div class="modal-f">' +
      (canAct ? '<button type="button" class="btn danger" data-act="doc-reject" data-id="' + d.id + '">반려</button><button type="button" class="btn primary" data-act="doc-approve" data-id="' + d.id + '">승인</button>' : '') +
      '<button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(body);
  }
  function docNewModal() {
    var opts = SEED.docForms.map(function (f) { return '<option>' + esc(f) + '</option>'; }).join("");
    var appr = ["배정민", "정종배"].map(function (n) { return '<option>' + n + '</option>'; }).join("");
    var body = modalHead("새 결재 기안") +
      '<form id="docForm"><div class="modal-b">' +
      '<div class="field"><label>기안 양식</label><select name="form" id="dfForm">' + opts + '</select></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="dfTitle" required autocomplete="off" placeholder="제목을 입력하세요">' + micBtn("dfTitle") + '</div></div>' +
      '<div class="field"><label>내용</label><div class="with-mic"><textarea name="content" id="dfContent" placeholder="내용을 입력하세요 (음성 입력 가능)"></textarea>' + micBtn("dfContent") + '</div></div>' +
      '<div class="field"><label>결재자</label><select name="approver" id="dfApprover">' + appr + '</select></div>' +
      '<div style="font-size:12px;color:#6b7a8c">기안자: 정종배 · 이 복사본에서는 상신/승인/반려가 이 브라우저에만 저장됩니다.</div>' +
      '</div><div class="modal-f"><button type="button" class="btn" data-act="doc-save-temp">임시저장</button><button type="submit" class="btn primary">상신</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(body);
    setTimeout(function () { var el = document.getElementById("dfTitle"); if (el) el.focus(); }, 30);
  }
  function saveDraft(temp) {
    var f = document.getElementById("docForm");
    if (!f) return;
    var els = f.elements; var form = els.form.value, title = els.title.value.trim(), content = els.content.value.trim(), approver = els.approver.value;
    if (!title) { toast("제목을 입력해 주세요."); return; }
    var t = todayISO();
    var seqNo = state.docs.filter(function (d) { return String(d.docNo || "").indexOf("NEWZEN-" + t.slice(0, 7)) === 0; }).length + 1;
    var d = {
      id: uid("d-u"), form: form, docNo: "NEWZEN-" + t.slice(0, 7) + "-" + pad(seqNo).padStart(4, "0"), title: title, drafter: "정종배",
      date: t, status: temp ? "임시저장" : "진행", closed: "", approver: approver, unread: false, comments: 0,
      box: "상신", content: content || "복사본용 문서입니다.", created: true
    };
    state.docs.unshift(d);
    state.events.unshift({ status: "완료", kind: temp ? "임시저장" : "문서상신", who: "대표/정종배", title: title, at: nowStamp() });
    save(); closeModal(); state.ui.approvalFilter = "mine"; save(); render();
    toast(temp ? "임시저장했습니다." : "기안을 상신했습니다.");
  }
  function docDecision(id, approve) {
    var d = state.docs.filter(function (x) { return x.id === id; })[0];
    if (!d) return;
    if (approve) { d.status = "완료"; d.closed = todayISO(); d.approver = "정종배"; if (d.box === "미결" || d.box === "수신진행") d.box = "수신종결"; }
    else { d.status = "반려"; d.closed = todayISO(); d.approver = "정종배"; if (d.box === "미결" || d.box === "수신진행") d.box = "수신진행"; }
    d.unread = false;
    state.events.unshift({ status: "완료", kind: approve ? "승인" : "반려", who: "대표/정종배", title: d.title, at: nowStamp() });
    save(); closeModal(); render();
    toast(approve ? "승인했습니다." : "반려했습니다.");
  }

  /* ══════════════ 전자메일 ══════════════ */
  function mailHTML() {
    var ui = state.ui, box = ui.mailBox;
    var all = state.emails.filter(function (m) { return m.box === box; });
    var q = (ui.mailSearch || "").trim().toLowerCase();
    var list = all.filter(function (m) {
      if (ui.mailFilter === "unread" && m.read) return false;
      return !q || (m.title + m.to + m.from + m.body).toLowerCase().indexOf(q) >= 0;
    });
    var unreadIn = state.emails.filter(function (m) { return m.box === "in" && !m.read; }).length;
    var counts = { in: state.emails.filter(function (m) { return m.box === "in"; }).length, out: state.emails.filter(function (m) { return m.box === "out"; }).length, draft: state.emails.filter(function (m) { return m.box === "draft"; }).length, spam: 0, trash: state.emails.filter(function (m) { return m.box === "trash"; }).length };
    var folderNames = { in: "받은메일함", out: "보낸메일함", draft: "임시보관함", spam: "스팸메일함", trash: "휴지통" };
    function fl(boxId, label, cnt, extra) {
      return '<button type="button" class="sub-link' + (box === boxId ? " on" : "") + '" data-act="mail-box" data-box="' + boxId + '"><span>' + label + '</span><span class="cnt">(' + cnt + ')</span></button>' + (extra || "");
    }
    var rows = list.map(function (m) {
      var who = box === "out" || box === "draft" ? "받는사람: " + m.to : m.from;
      return '<tr class="clickable" data-act="open-mail" data-id="' + m.id + '"><td class="nowrap">' + (m.read ? "" : '<i class="unread-dot"></i>') + (box === "draft" ? "임시" : box === "out" ? "보냄" : "받음") + '</td><td class="title">' + esc(m.title) + '</td><td class="nowrap">' + esc(who) + '</td><td class="nowrap">' + esc(m.at) + '</td><td class="nowrap">' + (m.read ? "읽음" : "안읽음") + '</td></tr>';
    }).join("") || emptyRow(5);
    return '<div class="page-head"><div><h2>전자메일</h2><div class="sub">사내 메일함 UI (복사본 — 메일은 이 브라우저에만 저장)</div></div></div>' +
      '<div class="panel"><div class="panel-b"><div class="mail-layout">' +
      '<div class="mail-side"><div class="acct">"정종배" &lt;' + esc(state.profile.email) + '&gt;</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px"><button type="button" class="btn primary sm" style="flex:1" data-act="mail-compose">메일쓰기</button><button type="button" class="btn sm" data-act="mail-compose" data-self="1">내게쓰기</button></div>' +
      '<div class="filter-chips" style="margin-bottom:8px"><button type="button" class="fchip' + (ui.mailFilter !== "unread" ? " on" : "") + '" data-act="mail-filter" data-f="all">전체</button><button type="button" class="fchip' + (ui.mailFilter === "unread" ? " on" : "") + '" data-act="mail-filter" data-f="unread">안읽음 ' + unreadIn + '</button></div>' +
      fl("in", "받은메일함", counts.in) + fl("out", "보낸메일함", counts.out) + fl("draft", "임시보관함", counts.draft) +
      '<div class="sub-static">내 메일함</div><div class="sub-static">태그</div>' + fl("spam", "스팸메일함", counts.spam) + fl("trash", "휴지통", counts.trash) +
      '<div class="sub-static">환경설정</div><div class="quota">메일사용현황<b>0MB / 1024MB</b></div><div class="quota">대용량 메일<b>0MB / 1024MB</b></div></div>' +
      '<div><div class="panel-h" style="padding:0 0 10px;border-bottom:0"><h3>' + folderNames[box] + ' <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + list.length + ' / ' + all.length + '</small></h3><div class="row-actions">' +
      '<button type="button" class="btn sm" data-act="mail-compose">✎ 메일쓰기</button></div></div>' +
      '<div class="toolbar">' + searchBox("mailSearch", "메일검색", ui.mailSearch) + '<button type="button" class="btn sm" data-act="mail-markall">전체 읽음</button></div>' +
      '<div class="tblwrap"><table class="tb" style="min-width:560px"><thead><tr><th>구분</th><th>제목</th><th>보낸사람 / 받는사람</th><th>날짜</th><th>읽음</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tb-foot"><span>리스트 개수 ' + list.length + '</span></div></div>' +
      '</div></div></div>';
  }
  function openMailModal(id) {
    var m = state.emails.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    if (m.box === "in" && !m.read) { m.read = true; save(); render(); }
    var body = modalHead(m.title) + '<div class="modal-b"><dl class="kv"><dt>보낸사람</dt><dd>' + esc(m.from) + '</dd><dt>받는사람</dt><dd>' + esc(m.to) + '</dd><dt>날짜</dt><dd>' + esc(m.at) + '</dd></dl><div class="doc-body">' + esc(m.body || "복사본용 메일입니다.") + '</div></div>' +
      '<div class="modal-f"><button type="button" class="btn danger" data-act="mail-delete" data-id="' + m.id + '">삭제</button><button type="button" class="btn" data-act="mail-reply" data-id="' + m.id + '">답장</button><button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(body);
  }
  function mailComposeModal(pre, replace) {
    pre = pre || {};
    var to = pre.to || "", title = pre.title || "", bodyTxt = pre.body || "";
    var html = modalHead("메일 쓰기") + '<form id="mailForm"><div class="modal-b">' +
      '<div class="field"><label>받는사람</label><input name="to" id="mfTo" value="' + esc(to) + '" placeholder="이름 또는 메일주소" required autocomplete="off"></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="mfTitle" value="' + esc(title) + '" required autocomplete="off">' + micBtn("mfTitle") + '</div></div>' +
      '<div class="field"><label>내용</label><div class="with-mic"><textarea name="body" id="mfBody" placeholder="내용을 입력하세요">' + esc(bodyTxt) + '</textarea>' + micBtn("mfBody") + '</div></div>' +
      '<div style="font-size:12px;color:#6b7a8c">복사본이므로 실제 메일은 발송되지 않고 이 브라우저 보낸메일함/임시보관함에만 저장됩니다.</div></div>' +
      '<div class="modal-f"><button type="button" class="btn" data-act="mail-save-draft">임시저장</button><button type="submit" class="btn primary">보내기</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    if (replace && modalDepth > 0) { document.getElementById("modalRoot").innerHTML = '<div class="modal-ov" id="modalOv"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>'; }
    else openModal(html);
  }
  function mailSave(draft) {
    var f = document.getElementById("mailForm"); if (!f) return;
    var els = f.elements; var to = els.to.value.trim(), title = els.title.value.trim(), body = els.body.value.trim();
    if (!to || !title) { toast("받는사람과 제목을 입력해 주세요."); return; }
    state.emails.unshift({ id: uid("m"), box: draft ? "draft" : "out", from: "정종배", to: to, title: title, body: body, at: nowStamp(), read: true });
    save(); closeModal(); state.ui.mailBox = draft ? "draft" : "out"; save(); render();
    toast(draft ? "임시보관함에 저장했습니다." : "보낸메일함에 저장했습니다. (복사본 — 실제 발송 없음)");
  }

  /* ══════════════ 사내통신 ══════════════ */
  function noteHTML() {
    var ui = state.ui, box = ui.noteBox;
    var all = state.notes.filter(function (m) { return m.box === box; });
    var q = (ui.noteSearch || "").trim().toLowerCase();
    var list = all.filter(function (m) {
      if (ui.noteFilter === "unread" && m.read) return false;
      return !q || (m.title + m.from + m.to + m.body).toLowerCase().indexOf(q) >= 0;
    });
    var counts = { in: state.notes.filter(function (m) { return m.box === "in"; }).length, out: state.notes.filter(function (m) { return m.box === "out"; }).length, draft: 0, trash: state.notes.filter(function (m) { return m.box === "trash"; }).length };
    var unreadIn = state.notes.filter(function (m) { return m.box === "in" && !m.read; }).length;
    var names = { in: "받은문서함", out: "보낸문서함", draft: "임시보관함", trash: "삭제문서함" };
    function fl(boxId, label, cnt) { return '<button type="button" class="sub-link' + (box === boxId ? " on" : "") + '" data-act="note-box" data-box="' + boxId + '"><span>' + label + '</span><span class="cnt">(' + cnt + ')</span></button>'; }
    var rows = list.map(function (m) {
      var who = box === "out" ? "받는사람: " + m.to : m.from;
      return '<tr class="clickable" data-act="open-note" data-id="' + m.id + '"><td class="nowrap">' + (m.read ? "" : '<i class="unread-dot"></i>') + (box === "out" ? "보냄" : "받음") + '</td><td class="title">' + esc(m.title) + '</td><td class="nowrap">' + esc(who) + '</td><td class="nowrap">' + esc(m.at) + '</td><td class="nowrap">' + (m.read ? "읽음" : "안읽음") + '</td></tr>';
    }).join("") || emptyRow(5);
    return '<div class="page-head"><div><h2>사내통신</h2><div class="sub">쪽지함 UI (복사본 — 쪽지는 이 브라우저에만 저장)</div></div></div>' +
      '<div class="panel"><div class="panel-b"><div class="mail-layout">' +
      '<div class="mail-side"><div class="acct">' + esc(nickname()) + ' 님의 쪽지함</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:8px"><button type="button" class="btn primary sm" style="flex:1" data-act="note-compose">문서작성</button><button type="button" class="btn sm" data-act="note-compose" data-self="1">내게쓰기</button></div>' +
      '<div class="filter-chips" style="margin-bottom:8px"><button type="button" class="fchip' + (ui.noteFilter !== "unread" ? " on" : "") + '" data-act="note-filter" data-f="all">전체</button><button type="button" class="fchip' + (ui.noteFilter === "unread" ? " on" : "") + '" data-act="note-filter" data-f="unread">안읽음 ' + unreadIn + '</button></div>' +
      fl("in", "받은문서함", counts.in) + fl("out", "보낸문서함", counts.out) + fl("draft", "임시보관함", counts.draft) + fl("trash", "삭제문서함", counts.trash) +
      '<div class="sub-static">받은문서함관리</div><div class="sub-static">환경설정</div></div>' +
      '<div><div class="panel-h" style="padding:0 0 10px;border-bottom:0"><h3>' + names[box] + ' <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + list.length + ' / ' + all.length + '</small></h3><div class="row-actions"><button type="button" class="btn sm" data-act="note-compose">✎ 문서작성</button></div></div>' +
      '<div class="toolbar">' + searchBox("noteSearch", "제목+내용", ui.noteSearch) + '<button type="button" class="btn sm" data-act="note-markall">전체 읽음</button></div>' +
      '<div class="tblwrap"><table class="tb" style="min-width:560px"><thead><tr><th>구분</th><th>제목</th><th>보낸사람 / 받는사람</th><th>날짜</th><th>읽음</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tb-foot"><span>리스트 개수 ' + list.length + '</span></div></div></div></div></div>';
  }
  function openNoteModal(id) {
    var m = state.notes.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    if (m.box === "in" && !m.read) { m.read = true; save(); render(); }
    var body = modalHead(m.title) + '<div class="modal-b"><dl class="kv"><dt>보낸사람</dt><dd>' + esc(m.from) + '</dd><dt>받는사람</dt><dd>' + esc(m.to) + '</dd><dt>날짜</dt><dd>' + esc(m.at) + '</dd></dl><div class="doc-body">' + esc(m.body || "복사본용 쪽지입니다.") + '</div></div>' +
      '<div class="modal-f"><button type="button" class="btn danger" data-act="note-delete" data-id="' + m.id + '">삭제</button><button type="button" class="btn" data-act="note-reply" data-id="' + m.id + '">답장</button><button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(body);
  }
  function noteComposeModal(pre, replace) {
    pre = pre || {};
    var opts = state.employees.map(function (e) { return '<option value="' + esc(e.name) + '"' + (pre.to === e.name ? " selected" : "") + '>' + esc(e.name) + (e.dept && e.dept !== "—" ? " · " + esc(e.dept) : "") + '</option>'; }).join("");
    var html = modalHead("쪽지 보내기") + '<form id="noteForm"><div class="modal-b">' +
      '<div class="field"><label>받는사람</label><select name="to" id="nfTo">' + opts + '</select></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="nfTitle" value="' + esc(pre.title || "") + '" required autocomplete="off">' + micBtn("nfTitle") + '</div></div>' +
      '<div class="field"><label>내용</label><div class="with-mic"><textarea name="body" id="nfBody" placeholder="내용을 입력하세요">' + esc(pre.body || "") + '</textarea>' + micBtn("nfBody") + '</div></div>' +
      '<div style="font-size:12px;color:#6b7a8c">복사본이므로 실제 쪽지는 전송되지 않고 보낸문서함에만 저장됩니다.</div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">보내기</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    if (replace && modalDepth > 0) { document.getElementById("modalRoot").innerHTML = '<div class="modal-ov" id="modalOv"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>'; }
    else openModal(html);
  }
  function noteSave() {
    var f = document.getElementById("noteForm"); if (!f) return;
    var els = f.elements; var to = els.to.value, title = els.title.value.trim(), body = els.body.value.trim();
    if (!title) { toast("제목을 입력해 주세요."); return; }
    state.notes.unshift({ id: uid("n"), box: "out", from: "정종배", to: to, title: title, body: body, at: nowStamp(), read: true });
    save(); closeModal(); state.ui.noteBox = "out"; save(); render(); toast("보낸문서함에 저장했습니다.");
  }

  /* ══════════════ 업무관리 ══════════════ */
  function ddayOf(due) {
    var t = parseISO(todayISO()), d = parseISO(due); var diff = Math.round((d - t) / 86400000);
    return diff === 0 ? "D-DAY" : diff > 0 ? "D-" + diff : "D+" + Math.abs(diff);
  }
  function taskStatusChip(s) {
    if (s === "완료") return '<span class="chip green">완료</span>';
    if (s === "진행중") return '<span class="chip">진행중</span>';
    return '<span class="chip gray">진행전</span>';
  }
  function taskHTML() {
    var ui = state.ui, mode = ui.taskMode || "list";
    var sub = '<nav class="subnav" aria-label="업무관리 메뉴">' +
      '<button type="button" class="sub-link' + (mode === "list" && ui.taskFolder === "회사공유업무" ? " on" : "") + '" data-act="task-folder" data-folder="회사공유업무"><span>회사공유업무</span></button>' +
      '<button type="button" class="sub-link' + (mode === "list" && ui.taskFolder === "영업지원팀" ? " on" : "") + '" data-act="task-folder" data-folder="영업지원팀"><span>영업지원팀</span></button>' +
      '<div class="grp">일정관리</div>' +
      '<button type="button" class="sub-link indent' + (mode === "cal" ? " on" : "") + '" data-act="task-cal"><span>내 캘린더</span></button>' +
      '<button type="button" class="sub-link' + (mode === "list" && ui.taskFolder === "전체" ? " on" : "") + '" data-act="task-folder" data-folder="전체"><span>내 업무목록</span></button>' +
      '<div class="grp">설정</div><div class="sub-static">업무관리설정</div>' +
      '<div class="grp">자원예약</div><div class="sub-static">자원관리</div><div class="sub-static">자원예약</div><div class="sub-static">자원예약승인</div></nav>';
    var body;
    if (mode === "cal") {
      body = '<div class="panel-h"><h3>일정관리 · 내 캘린더</h3><div style="font-size:12px;color:#6b7a8c">팀 휴가(원본 달력 표기) · 내 일정 · 업무 기한일</div></div><div class="panel-b">' + calHTML() + '</div>';
    } else {
      var list = state.tasks.filter(function (t) {
        if (ui.taskFolder !== "전체" && ui.taskFolder && t.folder !== ui.taskFolder) return false;
        if (ui.taskFilter && ui.taskFilter !== "전체" && t.status !== ui.taskFilter) return false;
        return true;
      });
      var chips = ["전체", "진행전", "진행중", "완료"];
      body = '<div class="panel-h"><h3>내 업무목록 <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + (ui.taskFolder || "전체") + '</small></h3><button type="button" class="btn sm primary" data-act="task-add">+ 업무 추가</button></div><div class="panel-b">' +
        '<div class="toolbar"><div class="filter-chips">' + chips.map(function (c) { return '<button type="button" class="fchip' + ((ui.taskFilter || "전체") === c ? " on" : "") + '" data-act="task-filter" data-f="' + c + '">' + c + '</button>'; }).join("") + '</div><span style="font-size:12px;color:#6b7a8c">[샘플] 표시는 복사본 동작 확인용 예시 할 일입니다.</span></div>' +
        '<div class="tblwrap"><table class="tb" style="min-width:900px"><thead><tr><th>번호</th><th>업무관리폴더명</th><th>시작일</th><th>기한일</th><th>D-day</th><th>완료일</th><th>상태</th><th>제목</th><th>등록자</th><th>담당자</th><th>지시자</th><th>참여자</th></tr></thead><tbody>' +
        (list.map(function (t) {
          return '<tr class="clickable" data-act="task-edit" data-id="' + t.id + '"><td class="nowrap">' + t.no + '</td><td class="nowrap">' + esc(t.folder) + '</td><td class="nowrap">' + esc(t.start || "") + '</td><td class="nowrap">' + esc(t.due || "") + '</td><td class="nowrap"><b>' + ddayOf(t.due || todayISO()) + '</b></td><td class="nowrap">' + esc(t.done || "") + '</td><td class="nowrap">' + taskStatusChip(t.status) + '</td><td class="title">' + esc(t.title) + '</td><td class="nowrap">' + esc(t.reg) + '</td><td class="nowrap">' + esc(t.owner) + '</td><td class="nowrap">' + esc(t.boss) + '</td><td class="nowrap">' + esc(t.members) + '</td></tr>';
        }).join("") || emptyRow(12)) + '</tbody></table></div>' +
        '<div class="tb-foot"><span>리스트 개수 ' + list.length + '</span></div></div>';
    }
    return '<div class="page-head"><div><h2>업무관리</h2><div class="sub">할 일·프로젝트 목록과 일정 (복사본 — 이 브라우저에만 저장)</div></div></div><div class="view-grid">' + sub + '<section class="panel">' + body + '</section></div>';
  }
  function calHTML() {
    var ym = state.ui.calYM || todayISO().slice(0, 7);
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var first = isoOf(new Date(y, m - 1, 1));
    var start = addDays(first, -dow(first));
    var t = todayISO();
    var h = '<div class="cal-head"><button type="button" class="btn sm" data-act="cal-move" data-n="-1">‹</button><span class="ym">' + y + '년 ' + pad(m) + '월</span><button type="button" class="btn sm" data-act="cal-move" data-n="1">›</button><button type="button" class="btn sm" data-act="cal-today">오늘</button></div>';
    h += '<div class="cal-grid">' + DOW.map(function (d, i) { return '<div class="cal-dow' + (i === 0 ? " sun" : i === 6 ? " sat" : "") + '">' + d + '</div>'; }).join("");
    for (var i = 0; i < 42; i++) {
      var day = addDays(start, i), out = day.slice(0, 7) !== ym;
      var leaves = state.leaveEvents.filter(function (l) { return l.date === day; });
      var tasks = state.tasks.filter(function (x) { return x.due === day; });
      var mine = state.schedule.filter(function (e) { return e.date === day; });
      var items = "";
      mine.forEach(function (e) { items += '<button type="button" class="ev mine" data-act="cal-day" data-date="' + day + '">' + esc(e.title) + '</button>'; });
      tasks.forEach(function (x) { items += '<button type="button" class="ev task" data-act="task-edit" data-id="' + x.id + '">' + esc(x.title.replace("[샘플] ", "")) + '</button>'; });
      leaves.slice(0, 2).forEach(function (l) { items += '<span class="ev leave">[' + esc(l.who) + '] ' + esc(l.label) + '</span>'; });
      if (leaves.length > 2) items += '<button type="button" class="ev more" data-act="cal-day" data-date="' + day + '">+' + (leaves.length - 2) + '건 더</button>';
      h += '<div class="cal-cell' + (out ? " out" : "") + (day === t ? " today" : "") + '"><button type="button" class="dnum" style="border:0;background:transparent;padding:1px 3px" data-act="cal-day" data-date="' + day + '">' + parseISO(day).getDate() + '</button>' + items + '</div>';
    }
    h += '</div><div style="font-size:12px;color:#6b7a8c;margin-top:8px">파란색 = 팀 휴가(원본 1월 달력 패턴) · 초록색 = 업무 기한일 · 노란색 = 내 일정. 날짜를 누르면 일정을 추가할 수 있습니다.</div>';
    return h;
  }
  function taskEditModal(id) {
    var t = id ? state.tasks.filter(function (x) { return x.id === id; })[0] : null;
    var isNew = !t;
    t = t || { id: "", no: (state.tasks.reduce(function (a, x) { return Math.max(a, x.no || 0); }, 0) + 1), folder: "회사공유업무", title: "", start: todayISO(), due: addDays(todayISO(), 3), done: "", status: "진행전", reg: "정종배", owner: "정종배", boss: "배정민", members: "" };
    var folders = ["회사공유업무", "영업지원팀", "경영지원", "고객지원"];
    var stats = ["진행전", "진행중", "완료"];
    var html = modalHead(isNew ? "업무 추가" : "업무 수정") + '<form id="taskForm"><div class="modal-b">' +
      '<div class="field"><label>업무관리폴더명</label><select name="folder">' + folders.map(function (f) { return '<option' + (t.folder === f ? " selected" : "") + '>' + f + '</option>'; }).join("") + '</select></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="tfTitle" value="' + esc(t.title) + '" required autocomplete="off">' + micBtn("tfTitle") + '</div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>시작일</label><input type="date" name="start" value="' + esc(t.start) + '"></div><div class="field"><label>기한일</label><input type="date" name="due" value="' + esc(t.due) + '"></div></div>' +
      '<div class="field"><label>상태</label><div class="filter-chips">' + stats.map(function (s) { return '<button type="button" class="fchip' + (t.status === s ? " on" : "") + '" data-act="task-set-status" data-s="' + s + '">' + s + '</button>'; }).join("") + '</div><input type="hidden" name="status" id="tfStatus" value="' + esc(t.status) + '"></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>등록자</label><input name="reg" value="' + esc(t.reg) + '"></div><div class="field"><label>담당자</label><input name="owner" value="' + esc(t.owner) + '"></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>지시자</label><input name="boss" value="' + esc(t.boss) + '"></div><div class="field"><label>참여자</label><input name="members" value="' + esc(t.members) + '"></div></div>' +
      '</div><div class="modal-f">' + (isNew ? '' : '<button type="button" class="btn danger" data-act="task-delete" data-id="' + t.id + '">삭제</button>') + '<button type="submit" class="btn primary">저장</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    html = html.replace('<form id="taskForm">', '<form id="taskForm" data-id="' + (isNew ? '' : esc(t.id)) + '">');
    openModal(html);
    setTimeout(function () { var el = document.getElementById("tfTitle"); if (el && isNew) el.focus(); }, 30);
  }
  function taskSave() {
    var f = document.getElementById("taskForm"); if (!f) return;
    var els = f.elements; var title = els.title.value.trim(); if (!title) { toast("제목을 입력해 주세요."); return; }
    var data = { folder: els.folder.value, title: title, start: els.start.value, due: els.due.value, status: els.status.value, reg: els.reg.value.trim(), owner: els.owner.value.trim(), boss: els.boss.value.trim(), members: els.members.value.trim() };
    if (data.status === "완료") data.done = todayISO(); else data.done = "";
    var editingId = document.getElementById("taskForm").getAttribute("data-id");
    if (editingId) {
      var t = state.tasks.filter(function (x) { return x.id === editingId; })[0];
      if (t) { for (var k in data) t[k] = data[k]; }
      toast("업무를 수정했습니다.");
    } else {
      state.tasks.unshift({ id: uid("t"), no: state.tasks.reduce(function (a, x) { return Math.max(a, x.no || 0); }, 0) + 1, done: data.done, folder: data.folder, title: data.title, start: data.start, due: data.due, status: data.status, reg: data.reg, owner: data.owner, boss: data.boss, members: data.members });
      toast("업무를 추가했습니다.");
    }
    save(); closeModal(); render();
  }

  /* ══════════════ 자료실 ══════════════ */
  function resourceHTML() {
    var ui = state.ui, box = ui.resBox || "최근자료";
    var all = state.resources.filter(function (r) { return box === "최근자료" || r.box === box; });
    var q = (ui.resSearch || "").trim().toLowerCase();
    var list = all.filter(function (r) { return !q || (r.title + r.author + r.box).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (b.no || 0) - (a.no || 0); });
    function sl(label, boxName, cnt, cls) { return '<button type="button" class="sub-link ' + (cls || "") + (box === boxName ? " on" : "") + '" data-act="res-box" data-box="' + boxName + '"><span>' + label + '</span><span class="cnt">- (' + cnt + ')</span></button>'; }
    var sub = '<nav class="subnav" aria-label="자료실 메뉴">' +
      sl("최근자료", "최근자료", countRes("최근자료")) + sl("회사규정", "회사규정", countRes("회사규정")) + sl("회의록", "회의록", countRes("회의록")) +
      '<div class="grp">영업자료</div>' + sl("영업정책", "영업정책", countRes("영업정책"), "indent") + sl("디자인", "디자인", countRes("디자인"), "indent") +
      sl("영업서식", "영업서식", countRes("영업서식")) + sl("상담자료", "상담자료", countRes("상담자료")) +
      '<div class="grp">환경설정</div><div class="sub-static">자료함관리</div><div class="sub-static">삭제자료</div><div class="sub-static">자료함통계</div></nav>';
    var rows = list.map(function (r) {
      return '<tr class="clickable" data-act="open-res" data-id="' + r.id + '"><td class="nowrap">' + r.no + '</td><td class="nowrap">' + esc(r.box) + '</td><td class="title">' + esc(r.title) + '</td><td class="nowrap">' + esc(r.author) + '</td><td class="nowrap">' + esc(r.date) + '</td><td class="nowrap">' + esc(r.mod || "") + '</td><td class="num">' + r.views + '</td><td class="nowrap">' + readChip(r.read) + '</td></tr>';
    }).join("") || emptyRow(8);
    return '<div class="page-head"><div><h2>자료실</h2><div class="sub">자료 목록·메타 등록 (복사본 — 실제 파일 업로드는 없고 목록만 저장)</div></div></div><div class="view-grid">' + sub +
      '<section class="panel"><div class="panel-h"><h3>' + esc(box) + ' <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + list.length + '건</small></h3><button type="button" class="btn sm primary" data-act="res-add">+ 자료 등록</button></div><div class="panel-b">' +
      '<div class="toolbar">' + searchBox("resSearch", "제목+내용", ui.resSearch) + '</div>' +
      '<div class="tblwrap"><table class="tb" style="min-width:720px"><thead><tr><th>번호</th><th>자료함</th><th>제목</th><th>작성자</th><th>작성일</th><th>수정일</th><th class="num">조회</th><th>열람여부</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tb-foot"><span>리스트 개수 ' + list.length + '</span></div></div></section></div>';
  }
  function openResModal(id) {
    var r = state.resources.filter(function (x) { return x.id === id; })[0]; if (!r) return;
    r.views = (r.views || 0) + 1; r.read = true; save(); render();
    var body = modalHead(r.title) + '<div class="modal-b"><dl class="kv"><dt>자료함</dt><dd>' + esc(r.box) + '</dd><dt>번호</dt><dd>' + r.no + '</dd><dt>작성자</dt><dd>' + esc(r.author) + '</dd><dt>작성일</dt><dd>' + esc(r.date) + '</dd><dt>수정일</dt><dd>' + esc(r.mod || "—") + '</dd><dt>조회</dt><dd>' + r.views + '</dd><dt>첨부파일</dt><dd>' + esc(r.file || "첨부 메타 없음 (복사본)") + '</dd></dl><div class="doc-body">' + esc(r.desc || "복사본용 자료입니다. 실제 첨부파일 원본은 공개 저장소에 담지 않았습니다.") + '</div></div>' +
      '<div class="modal-f"><button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(body);
  }
  function resAddModal() {
    var boxes = ["디자인", "영업정책", "회사규정", "회의록", "영업서식", "상담자료"];
    var html = modalHead("자료 등록") + '<form id="resForm"><div class="modal-b">' +
      '<div class="field"><label>자료함</label><select name="box">' + boxes.map(function (b) { return '<option' + (state.ui.resBox === b ? " selected" : "") + '>' + b + '</option>'; }).join("") + '</select></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="rfTitle" required autocomplete="off">' + micBtn("rfTitle") + '</div></div>' +
      '<div class="field"><label>첨부파일명 (메타만 — 실제 파일은 저장되지 않음)</label><input name="file" placeholder="예: 2027-1월 프로모션.pdf"></div>' +
      '<div class="field"><label>설명</label><textarea name="desc" placeholder="자료 설명"></textarea></div>' +
      '<div style="font-size:12px;color:#6b7a8c">공개 저장소 복사본이므로 실제 파일 내용은 업로드하지 않고 제목·파일명 같은 목록 정보만 이 브라우저에 저장합니다.</div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">등록</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(html);
  }
  function resSave() {
    var f = document.getElementById("resForm"); if (!f) return;
    var els = f.elements; var title = els.title.value.trim(); if (!title) { toast("제목을 입력해 주세요."); return; }
    var no = state.resources.reduce(function (a, x) { return Math.max(a, x.no || 0); }, 0) + 1;
    state.resources.unshift({ id: uid("r"), no: no, box: els.box.value, title: title, author: "정종배", date: todayISO(), mod: todayISO(), views: 0, read: true, file: els.file.value.trim(), desc: els.desc.value.trim() });
    save(); closeModal(); state.ui.resBox = "최근자료"; save(); render(); toast("자료를 등록했습니다.");
  }

  /* ══════════════ 공지게시 ══════════════ */
  function noticeHTML() {
    var ui = state.ui, box = ui.noticeBox || "최근공지";
    var q = (ui.noticeSearch || "").trim().toLowerCase();
    var list = noticeFilter(box).filter(function (n) { return !q || (n.title + n.author).toLowerCase().indexOf(q) >= 0; });
    function sl(label, key, cnt, cls) { return '<button type="button" class="sub-link ' + (cls || "") + (box === key ? " on" : "") + '" data-act="notice-box" data-box="' + key + '"><span>' + label + '</span><span class="cnt">- (' + cnt + ')</span></button>'; }
    var sub = '<nav class="subnav" aria-label="공지게시 메뉴">' +
      sl("최근공지", "최근공지", countNotices("all")) +
      '<div class="grp">공지</div>' + sl("전체공지사항", "전체공지사항", countNotices("공지"), "indent") + sl("★공유업무", "★공유업무", countNotices("공유"), "indent") +
      '<div class="grp">게시</div>' + sl("자유게시판", "자유게시판", countNotices("자유"), "indent") +
      '<div class="grp">환경설정</div><div class="sub-static">공지게시함관리</div><div class="sub-static">삭제게시글</div><div class="sub-static">게시판통계</div></nav>';
    var rows = list.map(function (n) {
      return '<tr class="clickable" data-act="open-notice" data-id="' + n.id + '"><td class="nowrap">' + n.no + '</td><td class="nowrap">' + esc(boardLabel(n.board)) + '</td><td class="title">' + (n.read ? "" : '<i class="unread-dot"></i>') + esc(n.title) + (n.attach ? ' <span class="chip gray">첨부</span>' : '') + (n.comments ? ' <span class="chip gray">댓글 ' + n.comments + '</span>' : '') + '</td><td class="nowrap">' + esc(n.author) + '</td><td class="nowrap">' + esc(n.date) + '</td><td class="num">' + (n.views || 0) + '</td><td class="nowrap">' + readChip(n.read) + '</td></tr>';
    }).join("") || emptyRow(7);
    return '<div class="page-head"><div><h2>공지게시</h2><div class="sub">공지·공유업무·자유게시판 (복사본 — 글쓰기·삭제는 이 브라우저에만 저장)</div></div></div><div class="view-grid">' + sub +
      '<section class="panel"><div class="panel-h"><h3>' + esc(boxLabel(box)) + ' <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + list.length + '건</small></h3><button type="button" class="btn sm primary" data-act="notice-new">+ 신규</button></div><div class="panel-b">' +
      '<div class="toolbar">' + searchBox("noticeSearch", "제목+내용", ui.noticeSearch) + '</div>' +
      '<div class="tblwrap"><table class="tb" style="min-width:700px"><thead><tr><th>번호</th><th>게시함</th><th>제목</th><th>작성자</th><th>작성일</th><th class="num">조회</th><th>열람여부</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="tb-foot"><span>리스트 개수 ' + list.length + '</span></div></div></section></div>';
  }
  function boxLabel(b) { return b === "전체공지사항" ? "전체공지사항" : b; }
  function openNoticeModal(id) {
    var n = state.notices.filter(function (x) { return x.id === id; })[0]; if (!n) return;
    n.views = (n.views || 0) + 1; n.read = true; save(); render();
    var body = modalHead("[" + boardLabel(n.board) + "] " + n.title) + '<div class="modal-b"><dl class="kv"><dt>게시함</dt><dd>' + esc(boardLabel(n.board)) + '</dd><dt>작성자</dt><dd>' + esc(n.author) + '</dd><dt>작성일</dt><dd>' + esc(n.date) + '</dd>' + (n.mod ? '<dt>수정일</dt><dd>' + esc(n.mod) + '</dd>' : '') + '<dt>조회</dt><dd>' + n.views + '</dd>' + (n.attach ? '<dt>첨부</dt><dd>첨부파일 메타 1건 (원본 미포함)</dd>' : '') + (n.comments ? '<dt>댓글</dt><dd>' + n.comments + '건</dd>' : '') + '</dl>' +
      '<div class="doc-body">' + esc(n.content || "복사본용 게시글입니다. 원문 본문은 사내 그룹웨어에서 확인해 주세요.") + '</div></div>' +
      '<div class="modal-f">' + (n.author === "정종배" ? '<button type="button" class="btn danger" data-act="notice-delete" data-id="' + n.id + '">삭제</button>' : '') + '<button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(body);
  }
  function noticeNewModal() {
    var boards = [["공지", "전체공지사항"], ["공유", "★공유업무"], ["자유", "자유게시판"]];
    var cur = state.ui.noticeBox;
    var curBoard = cur === "전체공지사항" ? "공지" : cur === "★공유업무" ? "공유" : cur === "자유게시판" ? "자유" : "공지";
    var html = modalHead("게시글 작성") + '<form id="noticeForm"><div class="modal-b">' +
      '<div class="field"><label>게시판</label><select name="board">' + boards.map(function (b) { return '<option value="' + b[0] + '"' + (curBoard === b[0] ? " selected" : "") + '>' + b[1] + '</option>'; }).join("") + '</select></div>' +
      '<div class="field"><label>제목</label><div class="with-mic"><input name="title" id="ntTitle" required autocomplete="off">' + micBtn("ntTitle") + '</div></div>' +
      '<div class="field"><label>내용</label><div class="with-mic"><textarea name="content" id="ntContent" placeholder="내용을 입력하세요"></textarea>' + micBtn("ntContent") + '</div></div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">등록</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(html);
  }
  function noticeSave() {
    var f = document.getElementById("noticeForm"); if (!f) return;
    var els = f.elements; var title = els.title.value.trim(); if (!title) { toast("제목을 입력해 주세요."); return; }
    var no = state.notices.reduce(function (a, x) { return Math.max(a, x.no || 0); }, 0) + 1;
    var board = els.board.value;
    state.notices.unshift({ id: uid("nt"), no: no, board: board, title: title, author: "정종배", date: todayISO(), mod: "", views: 0, read: true, comments: 0, attach: false, content: els.content.value.trim() });
    save(); closeModal();
    state.ui.noticeBox = board === "공지" ? "전체공지사항" : board === "공유" ? "★공유업무" : "자유게시판"; save(); render(); toast("게시글을 등록했습니다.");
  }

  /* ══════════════ 주소록 ══════════════ */
  function addrHTML() {
    var ui = state.ui, dept = ui.addrDept || "전체", q = (ui.addrQuery || "").trim().toLowerCase();
    var emps = state.employees.filter(function (e) {
      if (dept !== "전체" && e.dept !== dept) return false;
      if (!q) return true;
      return (e.name + e.dept + e.rank).toLowerCase().indexOf(q) >= 0 || chosung(e.name) === q;
    });
    var depts = ["전체"].concat(SEED.depts);
    var sub = '<nav class="subnav" aria-label="주소록 메뉴">' +
      '<div class="grp">내 주소록</div><button type="button" class="sub-link indent on"><span>기본그룹</span><span class="cnt">(' + state.employees.length + ')</span></button>' +
      '<div class="grp">공유주소록</div><div class="sub-static">공유 주소록 없음</div>' +
      '<div class="grp">부서</div>' +
      depts.map(function (d) {
        var cnt = d === "전체" ? state.employees.length : state.employees.filter(function (e) { return e.dept === d; }).length;
        return '<button type="button" class="sub-link' + (dept === d ? " on" : "") + '" data-act="addr-dept" data-d="' + esc(d) + '"><span>' + esc(d) + '</span><span class="cnt">(' + cnt + ')</span></button>';
      }).join("") + '</nav>';
    var cho = ["전체"].concat(CHO.split(""));
    var alpha = '<div class="alpha">' + cho.map(function (c) { return '<button type="button" class="' + (c !== "전체" && q === c ? "on" : "") + '" data-act="addr-cho" data-c="' + c + '">' + c + '</button>'; }).join("") + '</div>';
    var cards = emps.map(function (e) {
      return '<div class="emp-card" data-act="addr-edit" data-id="' + e.id + '"><div class="emp-ava">' + esc(e.name.slice(0, 1)) + '</div><div class="emp-info"><b>' + esc(e.name) + ' <small style="display:inline;font-weight:600;color:#6b7a8c">' + esc(e.rank || "") + '</small></b><small>' + esc(e.dept || "—") + ' · 내선 ' + esc(e.ext || "—") + '</small><small>' + esc(e.email || "—") + '</small></div></div>';
    }).join("") || '<div class="tb-empty" style="grid-column:1/-1">검색 결과가 없습니다.</div>';
    return '<div class="page-head"><div><h2>주소록</h2><div class="sub">부서별 직원 카드 (내선·핸드폰은 플레이스홀더 — 실제 번호는 넣지 않습니다)</div></div></div><div class="view-grid">' + sub +
      '<section class="panel"><div class="panel-h"><h3>연락처 <small style="font-weight:600;color:#6b7a8c;font-size:12px">' + emps.length + '명</small></h3><button type="button" class="btn sm primary" data-act="addr-add">+ 연락처추가</button></div><div class="panel-b">' +
      '<div class="toolbar">' + searchBox("addrQuery", "검색어 (이름·부서·초성)", ui.addrQuery) + '</div>' + alpha +
      '<div class="emp-grid">' + cards + '</div>' +
      '<div style="font-size:12px;color:#6b7a8c;margin-top:10px">※ 이 복사본은 공개 저장소에 배포되므로 실제 휴대폰 번호·개인 이메일은 저장하지 않습니다. 내선/핸드폰 자리에 실제 번호를 입력하지 마세요.</div>' +
      '</div></section></div>';
  }
  function addrEditModal(id) {
    var e = id ? state.employees.filter(function (x) { return x.id === id; })[0] : null;
    var isNew = !e;
    e = e || { id: "", name: "", dept: "경영지원", rank: "", ext: "—", phone: "—", email: "—", group: "기본그룹" };
    var depts = SEED.depts.concat(["—"]);
    var html = modalHead(isNew ? "연락처 추가" : "연락처 수정") + '<form id="addrForm"><div class="modal-b">' +
      '<div class="field"><label>이름</label><input name="name" value="' + esc(e.name) + '" required></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>부서</label><select name="dept">' + depts.map(function (d) { return '<option' + (e.dept === d ? " selected" : "") + '>' + d + '</option>'; }).join("") + '</select></div><div class="field"><label>직급</label><input name="rank" value="' + esc(e.rank) + '"></div></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>내선 (플레이스홀더)</label><input name="ext" value="' + esc(e.ext) + '"></div><div class="field"><label>핸드폰 (플레이스홀더)</label><input name="phone" value="' + esc(e.phone) + '"></div></div>' +
      '<div class="field"><label>이메일</label><input name="email" value="' + esc(e.email) + '"></div>' +
      '<div style="font-size:12px;color:#6b7a8c">공개 저장소이므로 실제 개인 휴대폰·개인 이메일은 입력하지 마세요.</div></div>' +
      '<div class="modal-f">' + (isNew ? '' : '<button type="button" class="btn danger" data-act="addr-delete" data-id="' + e.id + '">삭제</button>') + '<button type="submit" class="btn primary">저장</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    html = html.replace('<form id="addrForm">', '<form id="addrForm" data-id="' + (isNew ? '' : esc(e.id)) + '">');
    openModal(html);
  }
  function addrSave() {
    var f = document.getElementById("addrForm"); if (!f) return;
    var els = f.elements; var name = els.name.value.trim(); if (!name) { toast("이름을 입력해 주세요."); return; }
    var data = { name: name, dept: els.dept.value, rank: els.rank.value.trim(), ext: els.ext.value.trim() || "—", phone: els.phone.value.trim() || "—", email: els.email.value.trim() || "—", group: "기본그룹" };
    var eid = f.getAttribute("data-id");
    if (eid) { var e = state.employees.filter(function (x) { return x.id === eid; })[0]; if (e) for (var k in data) e[k] = data[k]; toast("연락처를 수정했습니다."); }
    else { data.id = uid("e"); state.employees.push(data); toast("연락처를 추가했습니다."); }
    save(); closeModal(); render();
  }

  /* ══════════════ 근태관리 ══════════════ */
  function attHTML() {
    var ui = state.ui, ym = ui.attYM || todayISO().slice(0, 7);
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7);
    var rec = attToday();
    var sub = '<nav class="subnav" aria-label="근태관리 메뉴">' +
      '<div class="grp">근태설정</div><div class="sub-static">공휴일관리</div><div class="sub-static">휴가코드관리</div><div class="sub-static">근태코드관리</div><div class="sub-static">관리휴가일수등록</div><div class="sub-static">근무조관리</div><div class="sub-static">출퇴근기준설정</div>' +
      '<div class="grp">연차관리</div><div class="sub-static">연차테이블</div><div class="sub-static">연차현황</div>' +
      '<div class="grp">근태현황</div><button type="button" class="sub-link indent on"><span>개인근태현황</span></button><div class="sub-static">일일근태현황</div><div class="sub-static">주간근태현황</div><div class="sub-static">월별근태현황</div><div class="sub-static">근태코드별현황</div>' +
      '<div class="grp">근태/연차현황그룹조회</div><div class="sub-static">연차현황</div><div class="sub-static">일일근태현황</div><div class="sub-static">주간근태현황</div><div class="sub-static">월별근태현황</div></nav>';

    // 표: 그 달의 주별 (일~토) 행 + 주간합계
    var first = isoOf(new Date(y, m - 1, 1));
    var lastDay = new Date(y, m, 0).getDate();
    var start = addDays(first, -dow(first));
    var t = todayISO();
    var rowsHtml = "";
    var weekMin = 0;
    for (var w = 0; w < 6; w++) {
      var any = false;
      var cells = "";
      for (var i = 0; i < 7; i++) {
        var day = addDays(start, w * 7 + i);
        if (day.slice(0, 7) !== ym) continue;
        any = true;
        var r = state.attendance.records[day];
        var k = dow(day);
        var leave = state.attendance.leaves.filter(function (l) { return l.start <= day && day <= l.end; })[0];
        var kind, mins = recMin(r, day);
        if (leave) kind = leave.kind;
        else if (k === 0 || k === 6) kind = "휴일";
        else if (r && r.in) kind = "출근";
        else if (day < t) kind = "결근";
        else kind = "미등록";
        weekMin += mins;
        cells += '<tr><td class="nowrap">' + day.slice(5) + ' (' + DOW[k] + ')</td><td class="nowrap">' + (r && r.in ? r.in : "") + '</td><td class="nowrap">' + (r && r.out ? r.out : "") + '</td><td class="nowrap">' + kind + '</td><td class="nowrap">' + (r && r.in ? hm(mins) : "") + '</td></tr>';
      }
      if (!any) continue;
      rowsHtml += cells + '<tr style="background:#f6f9fc;font-weight:800"><td colspan="4">주간합계</td><td class="nowrap">' + hm(weekMin) + '</td></tr>';
      weekMin = 0;
    }
    var wmin = weekMinutes(todayISO()), pct = Math.min(100, Math.round(wmin / (40 * 60) * 100));
    return '<div class="page-head"><div><h2>근태관리</h2><div class="sub">출근·퇴근 기록과 휴가 신청 (복사본 — 이 브라우저에만 저장)</div></div></div><div class="view-grid">' + sub +
      '<section class="panel"><div class="panel-h"><h3>개인근태현황</h3><div style="font-size:12px;color:#6b7a8c">근무제: 내근직 · 연차 ' + state.attendance.leaveTotal + '일 중 ' + state.attendance.leaveUsed + '일 사용</div></div><div class="panel-b">' +
      '<div class="cal-head"><button type="button" class="btn sm" data-act="att-move" data-n="-1">‹</button><span class="ym">' + y + ' / ' + pad(m) + '</span><button type="button" class="btn sm" data-act="att-move" data-n="1">›</button>' +
      '<button type="button" class="btn sm primary" data-act="clock-in"' + (rec && rec.in ? ' disabled' : '') + '>출근 처리</button>' +
      '<button type="button" class="btn sm" data-act="clock-out"' + (!rec || !rec.in || rec.out ? ' disabled' : '') + '>퇴근 처리</button>' +
      '<button type="button" class="btn sm" data-act="leave-new">휴가 신청</button></div>' +
      '<div class="att-row" style="margin-bottom:12px"><div class="att-cell"><div class="lab">오늘 상태</div><div class="val">' + attStatusText() + '</div></div><div class="att-cell"><div class="lab">오늘 출근</div><div class="val small">' + (rec && rec.in ? rec.in : "--:--") + '</div></div><div class="att-cell"><div class="lab">오늘 퇴근</div><div class="val small">' + (rec && rec.out ? rec.out : "--:--") + '</div></div></div>' +
      '<div class="att-week" style="margin-bottom:12px"><div class="row"><span>이번 주 근무 <b style="color:#1b2735">' + hm(wmin) + '</b></span><b>' + pct + '%</b></div><div class="progress"><i style="width:' + pct + '%"></i></div></div>' +
      '<div class="tblwrap"><table class="tb" style="min-width:560px"><thead><tr><th>날짜</th><th>출근</th><th>퇴근</th><th>근태</th><th>근로시간</th></tr></thead><tbody>' + (rowsHtml || emptyRow(5)) + '</tbody></table></div>' +
      '<div class="tb-foot"><span>잔여 연차 <b>' + leaveRemain() + '</b>일 · 사용 연차 <b>' + state.attendance.leaveUsed + '</b>일</span><span>월 근무 ' + hm(monthMinutes(ym)) + '</span></div>' +
      (state.attendance.leaves.length ? '<div class="section-t">휴가 신청 내역</div><div class="tblwrap"><table class="tb" style="min-width:480px"><thead><tr><th>종류</th><th>기간</th><th>일수</th><th>사유</th></tr></thead><tbody>' + state.attendance.leaves.slice().reverse().map(function (l) { return '<tr><td class="nowrap">' + esc(l.kind) + '</td><td class="nowrap">' + esc(l.start) + (l.end && l.end !== l.start ? ' ~ ' + esc(l.end) : '') + '</td><td class="nowrap">' + l.days + '일</td><td>' + esc(l.reason || "") + '</td></tr>'; }).join("") + '</tbody></table></div>' : '') +
      '</div></section></div>';
  }
  function leaveNewModal() {
    var kinds = [["연차", "연차 (1일)"], ["반차(오전)", "반차 - 오전 (0.5일)"], ["반차(오후)", "반차 - 오후 (0.5일)"], ["유연근무", "유연근무 (0일)"]];
    var html = modalHead("휴가 신청") + '<form id="leaveForm"><div class="modal-b">' +
      '<div class="field"><label>종류</label><select name="kind">' + kinds.map(function (k) { return '<option value="' + k[0] + '">' + k[1] + '</option>'; }).join("") + '</select></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div class="field"><label>시작일</label><input type="date" name="start" value="' + todayISO() + '" required></div><div class="field"><label>종료일</label><input type="date" name="end" value="' + todayISO() + '" required></div></div>' +
      '<div class="field"><label>사유</label><div class="with-mic"><input name="reason" id="lfReason" placeholder="사유를 입력하세요">' + micBtn("lfReason") + '</div></div>' +
      '<div style="font-size:12px;color:#6b7a8c">잔여 연차 ' + leaveRemain() + '일 · 연차 차감이 이 복사본에 반영됩니다.</div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">신청</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(html);
  }
  function leaveSave() {
    var f = document.getElementById("leaveForm"); if (!f) return;
    var els = f.elements; var kind = els.kind.value, s = els.start.value, e = els.end.value || s, reason = els.reason.value.trim();
    if (e < s) { toast("종료일이 시작일보다 빠릅니다."); return; }
    var days = 0;
    if (kind === "연차") { var a = parseISO(s), b = parseISO(e); days = Math.round((b - a) / 86400000) + 1; }
    else if (kind.indexOf("반차") === 0) days = 0.5;
    if (days > leaveRemain()) { toast("잔여 연차(" + leaveRemain() + "일)가 부족합니다."); return; }
    state.attendance.leaves.push({ id: uid("lv"), kind: kind, start: s, end: e, days: days, reason: reason, at: nowStamp() });
    state.attendance.leaveUsed = Math.round((state.attendance.leaveUsed + days) * 10) / 10;
    save(); closeModal(); render(); toast(kind + " 신청 완료 — 연차 " + days + "일 차감");
  }
  function clockIn() {
    var t = todayISO();
    if (state.attendance.records[t] && state.attendance.records[t].in) { toast("이미 출근 처리되었습니다."); return; }
    state.attendance.records[t] = { in: nowHM(), out: "" };
    save(); render(); toast("출근 처리되었습니다 (" + state.attendance.records[t].in + ")");
  }
  function clockOut() {
    var t = todayISO(), r = state.attendance.records[t];
    if (!r || !r.in) { toast("먼저 출근 처리를 해 주세요."); return; }
    if (r.out) { toast("이미 퇴근 처리되었습니다."); return; }
    r.out = nowHM(); save(); render(); toast("퇴근 처리되었습니다 (" + r.out + ")");
  }

  /* ══════════════ 일정/기념일 모달 ══════════════ */
  function schedModal(date) {
    var html = modalHead("일정 등록") + '<form id="schedForm"><div class="modal-b">' +
      '<div class="field"><label>날짜</label><input type="date" name="date" value="' + esc(date || todayISO()) + '" required></div>' +
      '<div class="field"><label>일정명</label><div class="with-mic"><input name="title" id="sfTitle" required autocomplete="off" placeholder="예: 거래처 미팅">' + micBtn("sfTitle") + '</div></div>' +
      '<div class="field"><label>시간 (선택)</label><input type="time" name="time"></div>' +
      '<div class="field"><label>메모 (선택)</label><input name="memo" autocomplete="off"></div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">등록</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(html);
    setTimeout(function () { var el = document.getElementById("sfTitle"); if (el) el.focus(); }, 30);
  }
  function schedSave() {
    var f = document.getElementById("schedForm"); if (!f) return;
    var els = f.elements; var title = els.title.value.trim(); if (!title) { toast("일정명을 입력해 주세요."); return; }
    var d = els.date.value;
    state.schedule.push({ id: uid("s"), date: d, title: title, time: els.time.value, memo: els.memo.value.trim() });
    save(); closeModal(); state.ui.weekSel = d; save(); render(); toast("일정을 등록했습니다 (" + dot(d) + ")");
  }
  function annivModal() {
    var html = modalHead("기념일 추가") + '<form id="annivForm"><div class="modal-b">' +
      '<div class="field"><label>일자</label><input type="date" name="date" value="' + todayISO() + '" required></div>' +
      '<div class="field"><label>부서</label><input name="dept" placeholder="예: 경영지원"></div>' +
      '<div class="field"><label>대상자</label><div class="with-mic"><input name="name" id="afName" required placeholder="이름">' + micBtn("afName") + '</div></div>' +
      '<div class="field"><label>구분</label><select name="kind"><option>생일</option><option>입사기념일</option><option>근속</option><option>기타</option></select></div></div>' +
      '<div class="modal-f"><button type="submit" class="btn primary">등록</button><button type="button" class="btn" data-act="modal-close">취소</button></div></form>';
    openModal(html);
  }
  function annivSave() {
    var f = document.getElementById("annivForm"); if (!f) return;
    var els = f.elements;
    if (!els.name.value.trim()) { toast("대상자를 입력해 주세요."); return; }
    state.anniversaries.push({ id: uid("a"), date: els.date.value, dept: els.dept.value.trim(), name: els.name.value.trim(), kind: els.kind.value });
    save(); closeModal(); render(); toast("기념일을 추가했습니다.");
  }

  /* ══════════════ 설정 / 알림 ══════════════ */
  function settingsModal(step) {
    if (step === "reset-confirm") {
      openModal(modalHead("샘플 데이터 초기화") + '<div class="modal-b"><p style="font-size:14px;margin:4px 0 0">입력한 일정·결재·메일·쪽지·할 일·공지·자료·근태 기록이 모두 지워지고 <b>처음 샘플 상태</b>로 돌아갑니다.<br>계속할까요?</p></div>' +
        '<div class="modal-f"><button type="button" class="btn" data-act="settings">취소</button><button type="button" class="btn danger" data-act="reset-confirm">초기화 진행</button></div>');
      return;
    }
    var html = modalHead("설정") + '<div class="modal-b"><div class="settings-list">' +
      '<div class="set-row"><div><div class="t">계정</div><div class="d">' + esc(nickname()) + ' · 개인 허브 로그인 세션 공유</div></div><span class="chip green">로그인됨</span></div>' +
      '<div class="set-row"><div><div class="t">샘플 데이터 초기화</div><div class="d">모든 입력을 지우고 처음 샘플 상태로 되돌립니다</div></div><button type="button" class="btn danger sm" data-act="reset-confirm">초기화</button></div>' +
      '<div class="set-row"><div><div class="t">개인 허브로 돌아가기</div><div class="d">jongbaejung.github.io/index.html</div></div><a class="btn sm" href="../../index.html" style="text-decoration:none">← 개인 허브</a></div>' +
      '<div class="set-row"><div><div class="t">보안 안내</div><div class="d">이 페이지는 공개 GitHub Pages 저장소에 있습니다. 실제 휴대폰·개인 이메일·주소·비밀번호·문서 원문은 담지 않았고, 원본 그룹웨어(newgen365)와는 어떤 통신도 하지 않습니다.</div></div></div>' +
      '<div class="set-row"><div><div class="t">저장 위치</div><div class="d">이 브라우저 localStorage (키: ' + LS + ')</div></div></div>' +
      '</div></div><div class="modal-f"><button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(html);
  }
  function notifModal() {
    var nc = notifCounts();
    var unreadDocs = state.docs.filter(function (d) { return d.unread && (d.box === "수신종결" || d.box === "수신진행" || d.box === "미결"); }).slice(0, 6);
    var unreadNotes = state.notes.filter(function (n) { return n.box === "in" && !n.read; });
    var html = modalHead("알림") + '<div class="modal-b">' +
      '<div class="kpi-row" style="margin-bottom:10px"><button type="button" class="kpi" data-act="nav" data-view="approval"><span>전자결재</span><b>' + nc.approval + '</b></button><button type="button" class="kpi" data-act="nav" data-view="mail"><span>전자메일</span><b>' + nc.mail + '</b></button><button type="button" class="kpi" data-act="nav" data-view="note"><span>사내통신</span><b>' + nc.note + '</b></button></div>' +
      '<div class="section-t">미열람 결재문서</div><div class="mini-list">' + (unreadDocs.map(function (d) { return '<div class="mini-row" data-act="open-doc" data-id="' + d.id + '"><span class="chip">수신</span><span class="ttl">' + esc(d.title) + '</span><span class="dt">' + esc(d.drafter) + '</span></div>'; }).join("") || '<div class="tb-empty">새 알림이 없습니다.</div>') + '</div>' +
      '<div class="section-t">안읽은 쪽지</div><div class="mini-list">' + (unreadNotes.map(function (n) { return '<div class="mini-row" data-act="open-note" data-id="' + n.id + '"><span class="chip">쪽지</span><span class="ttl">' + esc(n.title) + '</span><span class="dt">' + esc(n.from) + '</span></div>'; }).join("") || '<div class="tb-empty">안읽은 쪽지가 없습니다.</div>') + '</div>' +
      '</div><div class="modal-f"><button type="button" class="btn" data-act="modal-close">닫기</button></div>';
    openModal(html);
  }

  /* ══════════════ 음성 입력 ══════════════ */
  var recog = null;
  function startVoice(targetId) {
    var el = document.getElementById(targetId);
    if (!el) return;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast("이 브라우저에서는 음성 입력을 사용할 수 없습니다."); return; }
    try {
      if (recog) { recog.stop(); recog = null; }
      recog = new SR();
      recog.lang = "ko-KR"; recog.interimResults = false; recog.maxAlternatives = 1;
      var btn = document.querySelector('[data-act="voice"][data-target="' + targetId + '"]');
      if (btn) btn.classList.add("listening");
      recog.onresult = function (ev) {
        var txt = ev.results[0][0].transcript;
        el.value = (el.value ? el.value + " " : "") + txt;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      };
      recog.onerror = function () { toast("음성을 듣지 못했습니다. 다시 시도해 주세요."); };
      recog.onend = function () { if (btn) btn.classList.remove("listening"); recog = null; };
      recog.start();
      toast("음성 입력을 듣고 있어요…");
    } catch (e) { toast("음성 입력을 시작하지 못했습니다."); }
  }

  /* ══════════════ 렌더 ══════════════ */
  function viewHTML(v) {
    switch (v) {
      case "approval": return approvalHTML();
      case "mail": return mailHTML();
      case "note": return noteHTML();
      case "task": return taskHTML();
      case "resource": return resourceHTML();
      case "notice": return noticeHTML();
      case "addr": return addrHTML();
      case "attendance": return attHTML();
      default: return homeHTML();
    }
  }
  function render(focusId) {
    var app = document.getElementById("app");
    if (!hubUser()) { app.innerHTML = gateHTML(); document.getElementById("modalRoot").innerHTML = ""; return; }
    var ae = document.activeElement;
    var fid = focusId || (ae && ae.id ? ae.id : null);
    var selPos = null;
    if (fid) { var cur = document.getElementById(fid); if (cur) { try { selPos = cur.selectionStart; } catch (e) { } } }
    var v = state.ui.view || "home";
    app.innerHTML = '<div class="layout">' + sideHTML(v) + '<div class="mainwrap">' + topbarHTML(v) + '<main class="content" id="content">' + viewHTML(v) + '</main></div></div>' + drawerHTML(v);
    if (fid) {
      var el = document.getElementById(fid);
      if (el) { try { el.focus(); if (selPos != null && el.setSelectionRange) el.setSelectionRange(selPos, selPos); } catch (e) { } }
    }
  }
  function rerenderKeep() {
    var ae = document.activeElement;
    render(ae && ae.id ? ae.id : null);
  }
  function go(view) {
    state.ui.view = view; save();
    if (modalDepth > 0) { hideModalOnly(); modalDepth = 0; suppressPop = true; try { history.back(); } catch (e) { suppressPop = false; } }
    hideExit();
    if (drawerOpen) setDrawer(false);
    render();
    window.scrollTo(0, 0);
  }
  function closeModalSilently() { if (modalDepth > 0) { var root = document.getElementById("modalRoot"); root.innerHTML = ""; modalDepth = 0; } }

  /* ══════════════ 클릭 처리 ══════════════ */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-act]");
    if (!t) return;
    var act = t.getAttribute("data-act");
    var id = t.getAttribute("data-id");
    switch (act) {
      case "noop": break;
      case "nav": go(t.getAttribute("data-view")); break;
      case "re-render": rerenderKeep(); toast("새로고침했습니다."); break;
      case "drawer-open": setDrawer(true); break;
      case "drawer-close": if (ev.target === t && t.id === "drawerOv") setDrawer(false); else setDrawer(false); break;
      case "top-etc": toast((t.getAttribute("data-name") || "") + " 메뉴는 복사본에서 안내만 표시됩니다."); break;
      case "top-search": toast("상단 검색은 복사본에서 안내만 표시됩니다. 각 화면의 검색창을 이용해 주세요."); break;
      case "notif-open": notifModal(); break;
      case "settings": settingsModal(); break;
      case "reset-confirm": settingsModal("reset-confirm"); break;
      case "reset-yes": break;
      case "modal-close": closeModal(); break;
      case "exit-stay": hideExit(); break;
      case "exit-leave": hideExit(); try { location.href = "../../index.html"; } catch (e) { } break;

      /* 홈 */
      case "home-notice-tab": state.ui.noticeTab = t.getAttribute("data-tab"); save(); render(); break;
      case "home-notice-refresh": rerenderKeep(); toast("공지사항을 새로고침했습니다."); break;
      case "week-sel": state.ui.weekSel = t.getAttribute("data-date"); save(); render(); break;
      case "week-move": state.ui.weekSel = addDays(state.ui.weekSel || todayISO(), +t.getAttribute("data-n")); save(); render(); break;
      case "sched-add": schedModal(t.getAttribute("data-date") || state.ui.weekSel); break;
      case "sched-del": state.schedule = state.schedule.filter(function (e) { return e.id !== id; }); save(); render(); toast("일정을 삭제했습니다."); break;
      case "anniv-add": annivModal(); break;
      case "clock-in": clockIn(); break;
      case "clock-out": clockOut(); break;

      /* 전자결재 */
      case "ap-sub": state.ui.approvalFilter = t.getAttribute("data-sub"); save(); render(); break;
      case "doc-new": docNewModal(); break;
      case "doc-save-temp": saveDraft(true); break;
      case "open-doc": openDocModal(id); break;
      case "doc-approve": docDecision(id, true); break;
      case "doc-reject": docDecision(id, false); break;

      /* 메일 */
      case "mail-box": state.ui.mailBox = t.getAttribute("data-box"); save(); render(); break;
      case "mail-filter": state.ui.mailFilter = t.getAttribute("data-f"); save(); render(); break;
      case "mail-compose": mailComposeModal(t.getAttribute("data-self") ? { to: "정종배" } : null); break;
      case "mail-save-draft": mailSave(true); break;
      case "open-mail": openMailModal(id); break;
      case "mail-delete": (function () { var m = state.emails.filter(function (x) { return x.id === id; })[0]; if (m) { m.box = "trash"; save(); closeModal(); render(); toast("휴지통으로 이동했습니다."); } })(); break;
      case "mail-reply": (function () { var m = state.emails.filter(function (x) { return x.id === id; })[0]; if (m) mailComposeModal({ to: m.from, title: "Re: " + m.title }, true); })(); break;
      case "mail-markall": state.emails.forEach(function (m) { if (m.box === state.ui.mailBox) m.read = true; }); save(); render(); toast("모두 읽음 처리했습니다."); break;

      /* 쪽지 */
      case "note-box": state.ui.noteBox = t.getAttribute("data-box"); save(); render(); break;
      case "note-filter": state.ui.noteFilter = t.getAttribute("data-f"); save(); render(); break;
      case "note-compose": noteComposeModal(t.getAttribute("data-self") ? { to: "정종배" } : null); break;
      case "open-note": openNoteModal(id); break;
      case "note-delete": (function () { var m = state.notes.filter(function (x) { return x.id === id; })[0]; if (m) { m.box = "trash"; save(); closeModal(); render(); toast("삭제문서함으로 이동했습니다."); } })(); break;
      case "note-reply": (function () { var m = state.notes.filter(function (x) { return x.id === id; })[0]; if (m) noteComposeModal({ to: m.from, title: "Re: " + m.title }, true); })(); break;
      case "note-markall": state.notes.forEach(function (m) { if (m.box === state.ui.noteBox) m.read = true; }); save(); render(); toast("모두 읽음 처리했습니다."); break;

      /* 업무관리 */
      case "task-folder": state.ui.taskMode = "list"; state.ui.taskFolder = t.getAttribute("data-folder"); save(); render(); break;
      case "task-cal": state.ui.taskMode = "cal"; save(); render(); break;
      case "task-filter": state.ui.taskFilter = t.getAttribute("data-f"); save(); render(); break;
      case "task-add": state.ui.taskMode = "list"; taskEditModal(null); break;
      case "task-edit": taskEditModal(id); break;
      case "task-delete": state.tasks = state.tasks.filter(function (x) { return x.id !== id; }); save(); closeModal(); render(); toast("업무를 삭제했습니다."); break;
      case "task-set-status": (function () { var h = document.getElementById("tfStatus"); if (h) h.value = t.getAttribute("data-s"); var btns = t.parentNode.querySelectorAll(".fchip"); btns.forEach(function (b) { b.classList.toggle("on", b === t); }); })(); break;
      case "cal-move": (function () { var d = parseISO((state.ui.calYM || todayISO().slice(0, 7)) + "-01"); d.setMonth(d.getMonth() + (+t.getAttribute("data-n"))); state.ui.calYM = isoOf(d).slice(0, 7); save(); render(); })(); break;
      case "cal-today": state.ui.calYM = todayISO().slice(0, 7); save(); render(); break;
      case "cal-day": schedModal(t.getAttribute("data-date")); break;

      /* 자료실 */
      case "res-box": state.ui.resBox = t.getAttribute("data-box"); save(); render(); break;
      case "res-add": resAddModal(); break;
      case "open-res": openResModal(id); break;

      /* 공지게시 */
      case "notice-box": state.ui.noticeBox = t.getAttribute("data-box"); save(); render(); break;
      case "notice-new": noticeNewModal(); break;
      case "open-notice": openNoticeModal(id); break;
      case "notice-delete": state.notices = state.notices.filter(function (x) { return x.id !== id; }); save(); closeModal(); render(); toast("게시글을 삭제했습니다."); break;

      /* 주소록 */
      case "addr-dept": state.ui.addrDept = t.getAttribute("data-d"); save(); render(); break;
      case "addr-cho": (function () { var c = t.getAttribute("data-c"); state.ui.addrQuery = c === "전체" ? "" : c; save(); render(); })(); break;
      case "addr-add": addrEditModal(null); break;
      case "addr-edit": addrEditModal(id); break;
      case "addr-delete": state.employees = state.employees.filter(function (x) { return x.id !== id; }); save(); closeModal(); render(); toast("연락처를 삭제했습니다."); break;

      /* 근태 */
      case "att-move": (function () { var d = parseISO((state.ui.attYM || todayISO().slice(0, 7)) + "-01"); d.setMonth(d.getMonth() + (+t.getAttribute("data-n"))); state.ui.attYM = isoOf(d).slice(0, 7); save(); render(); })(); break;
      case "leave-new": leaveNewModal(); break;

      /* 음성 */
      case "voice": ev.preventDefault(); startVoice(t.getAttribute("data-target")); break;
    }
  });

  /* 폼 제출 */
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (!f || !f.id) return;
    if (f.id === "docForm") { ev.preventDefault(); saveDraft(false); }
    else if (f.id === "mailForm") { ev.preventDefault(); mailSave(false); }
    else if (f.id === "noteForm") { ev.preventDefault(); noteSave(); }
    else if (f.id === "taskForm") { ev.preventDefault(); taskSave(); }
    else if (f.id === "resForm") { ev.preventDefault(); resSave(); }
    else if (f.id === "noticeForm") { ev.preventDefault(); noticeSave(); }
    else if (f.id === "addrForm") { ev.preventDefault(); addrSave(); }
    else if (f.id === "leaveForm") { ev.preventDefault(); leaveSave(); }
    else if (f.id === "schedForm") { ev.preventDefault(); schedSave(); }
    else if (f.id === "annivForm") { ev.preventDefault(); annivSave(); }
  });

  /* 입력(검색) — 포커스 유지하며 다시 그림 */
  document.addEventListener("input", function (ev) {
    var t = ev.target;
    if (!t || !t.id || !t.getAttribute("data-input")) return;
    var map = { docSearch: "docSearch", mailSearch: "mailSearch", noteSearch: "noteSearch", resSearch: "resSearch", noticeSearch: "noticeSearch", addrQuery: "addrQuery" };
    var key = map[t.id]; if (!key) return;
    state.ui[key] = t.value; save();
    render(t.id);
  });

  /* 초기화 버튼(설정) 전용 — 클릭 위임 목록에 없으면 여기서 처리 */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest('[data-act="reset-confirm"]');
    if (!t) return;
    // 설정 모달의 '초기화' 버튼만 확인 단계로, 확인 모달의 '초기화 진행'은 실제 초기화
    if (t.textContent.indexOf("진행") >= 0) {
      ev.stopPropagation();
      try { localStorage.removeItem(LS); } catch (e) { }
      state = buildState(); save(); modalDepth = 0; document.getElementById("modalRoot").innerHTML = "";
      state.ui.view = "home"; save(); render();
      toast("샘플 데이터로 초기화했습니다.");
    }
  }, true);

  /* 시작 */
  load();
  try { history.replaceState({ ...(history.state || {}), __ngwGuard: true }, ""); } catch (e) { }
  armGuard();
  render();
})();
