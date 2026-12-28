/* ==========================================================================
   (주)뉴젠경인 · (주)뉴젠리더스 — 뉴젠솔루션 전국총판점  (newgen365)
   site behaviour: navigation, product modals, consultation form,
   notice & promo popup, 상담톡, font switch
   ========================================================================== */
(function () {
  "use strict";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function escHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c];
    });
  }
  function plainLabel(s) {
    return String(s == null ? "" : s)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
      .replace(/\s+/g, " ").trim();
  }
  /* 원본 사이트(newzen-home.web.app) 기준 루트 상대경로 → 절대 URL */
  var LEGACY_ORIGIN = "https://newzen-home.web.app";
  function resolveLegacyUrl(u) {
    var s = String(u || "");
    if (!s) return "";
    if (/^https?:\/\//i.test(s) || /^data:/i.test(s) || /^\/\//.test(s)) return s;
    if (s.charAt(0) === "/") return LEGACY_ORIGIN + s;
    return s;
  }

  /* ================= Toast ================= */
  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 3400);
  }

  /* ================= Product data (12종) ================= */
  var PRODUCT_ORDER = [
    "nooguna", "kclep365a", "semusarang", "zenithx", "yerp", "kerp",
    "smartbackup", "nowlink", "egongdan", "kclep", "taxbizbookpro", "bizbooks"
  ];
  var PRODUCTS = {
    nooguna: {
      name: "NOOGUNA", alias: "누구나 · 클라우드 회계", major: true,
      official: "https://nooguna.kr/",
      category: "클라우드 회계·업무 솔루션",
      summary: "회계·세무·자금 업무를 설치 없이 브라우저에서, 언제 어디서나.",
      features: [
        "웹 기반 클라우드 — 설치 없이 브라우저로 접속",
        "회계·자금·증빙 관리",
        "세무사랑Pro2.0과 데이터 연동"
      ],
      target: "클라우드로 회계 업무를 바꾸려는 세무회계사무소·기업",
      select: "NOOGUNA (클라우드)"
    },
    zenithx: {
      name: "Zenith X", alias: "제닉스X · ERP & 그룹웨어", major: true,
      official: "https://www.newzensolution.co.kr/productintro/zenith.jsp",
      category: "ERP · 그룹웨어 통합",
      summary: "재무·회계, 인사·급여부터 전자결재·메신저까지 하나의 통합 플랫폼으로.",
      features: [
        "재무·회계, 인사·급여, 물류 관리",
        "전자결재·메신저 그룹웨어 통합",
        "웹 기반으로 언제 어디서나 협업",
        "중견·대기업 규모에 맞춘 확장성"
      ],
      target: "중견·대기업, 부서 간 협업과 통합 경영 인프라가 필요한 기업",
      select: "Zenith X (ERP·그룹웨어)"
    },
    work365: {
      name: "Work 365", alias: "WORK 365 · 근태·연차 관리 서비스", major: false,
      official: "https://work365.newzensolution.co.kr/",
      category: "클라우드 근태·연차 관리",
      summary: "GPS·WiFi 출퇴근부터 연차·외근·출장 기록, 급여명세서 조회까지 웹과 모바일 앱 하나로 처리하는 클라우드 근태 솔루션입니다.",
      features: [
        "GPS·WiFi 기반 출퇴근 기록(위치 조작 자동 차단)",
        "연차·반차·외근·출장 간편 기록과 실시간 현황",
        "정시·시차 근무유형 등 회사 근무 정책 반영",
        "케이렙A·K-ERP 급여 전송 연동 급여명세서·연말정산 조회"
      ],
      target: "복잡한 설치 없이 근태·연차와 급여명세서를 함께 관리하려는 기업",
      select: "Work 365 (근태·연차)"
    },
    bizbooks: {
      name: "bizbooks", alias: "비즈북스 · 경리장부", major: true,
      category: "경리장부 · 세무 비즈니스",
      summary: "홈택스·은행·카드 거래내역 자동수집으로 경영정보를 쉽고 간편하게.",
      features: [
        "홈택스·은행·신용카드 거래내역 자동수집",
        "월별 경영정보·장부 실시간 확인",
        "별도 자료 제출 없는 비대면 세무 서비스",
        "언제 어디서나 사업 관리"
      ],
      target: "세무대리를 받는 사업자·소규모 기업",
      select: "bizbooks (경리장부)"
    },
    taxbizbookpro: {
      name: "택스비즈북PRO", alias: "세무사 비즈니스 성장 솔루션", major: true,
      official: "https://tax.bizbooks.kr/",
      category: "세무사 전용 업무 솔루션",
      summary: "자료수집부터 신고·검증까지 원스톱으로 처리하는 세무·회계사무소 전용 솔루션.",
      features: [
        "국세청·금융기관 자료 자동수집",
        "AI 분석 리포트·신고검증",
        "실시간 수임처 관리(스마트세무서비스)",
        "민원증명 자동발급·월결산 보고서"
      ],
      target: "수임처 관리와 업무 효율을 높이고 싶은 세무회계사무소·세무법인",
      select: "택스비즈북PRO (세무사 비즈니스)"
    },
    kclep365a: {
      name: "뉴젠 케이렙365A", alias: "월 구독형 한국형 회계장부", major: true,
      official: "https://newzensolution.co.kr/k365a/#s1_anchor",
      category: "월 구독 회계·인사급여",
      summary: "중소기업 회계·인사급여·영업·재고관리를 한 번에 쓰는 월 구독형 솔루션.",
      features: [
        "월 구독형으로 초기 도입 부담 최소화",
        "회계·인사급여·영업·재고관리 통합",
        "세무사랑Pro2.0과 데이터 연동",
        "세무사 100% 연결 서비스"
      ],
      target: "초기 비용 부담 없이 회계 프로그램을 시작하려는 중소기업",
      select: "뉴젠 케이렙365A (월 구독)"
    },
    semusarang: {
      name: "세무사랑Pro2.0", alias: "세무회계사무소용", major: true,
      official: "https://www.newzensolution.co.kr/productintro/semusarangPro.jsp",
      category: "세무회계사무소용",
      summary: "부가세·원천세·법인세·소득세 국세청 전자신고를 지원하는 검증된 프로그램.",
      features: [
        "국세청 전자신고(부가세·원천세·법인세·소득세)",
        "결산·재무제표·법인조정",
        "자료 자동수집·전표 처리",
        "정기 신고교육·원격 A/S"
      ],
      target: "세무회계사무소",
      select: "세무사랑Pro2.0 (세무회계사무소)"
    },
    kclep: {
      name: "뉴젠 케이렙", alias: "기장대리 회계 프로그램", major: false,
      category: "기장대리 회계 프로그램",
      summary: "세무사랑Pro2.0과 완벽하게 연동되는 기업 자체 세무신고용 회계 프로그램.",
      features: [
        "세무사랑Pro2.0과 완벽 연동",
        "부가세·원천세·법인세·소득세 자체 신고",
        "재무회계·인사급여·고정자산",
        "영업·생산·재고관리 연계"
      ],
      target: "기장 대리를 받으면서 자체 장부 관리가 필요한 기업",
      select: "뉴젠 케이렙 (기장대리 회계)"
    },
    kerp: {
      name: "뉴젠 K-ERP", alias: "중견기업용", major: false,
      official: "https://www.newzensolution.co.kr/productintro/krp.jsp",
      category: "중견기업용 ERP",
      summary: "권한관리·사업장별 통합관리·관리회계에 특화된 한국형 표준 ERP.",
      features: [
        "사용자별·메뉴별 권한관리",
        "멀티사업장 통합관리",
        "회계·영업·구매자재·인사급여",
        "자금계획·발생전표 반제관리"
      ],
      target: "업무 분업화와 사업장이 늘어난 중견·대기업",
      select: "뉴젠 K-ERP (중견기업)"
    },
    yerp: {
      name: "Y-ERP", alias: "한국형 프리미엄 ERP", major: true,
      official: "https://www.newzensolution.co.kr/productintro/yerp.jsp",
      category: "생산관리 중심 ERP",
      summary: "MES 연동부터 영업·구매·자재·외주·무역·원가·회계·인사급여까지 하나로.",
      features: [
        "MES 연동·생산관리",
        "영업·구매·자재·외주·무역",
        "원가관리·회계",
        "인사급여 통합 관리"
      ],
      target: "생산·제조 중심의 중견·대기업",
      select: "Y-ERP (생산·제조)"
    },
    nowlink: {
      name: "Now Link (외부접속)", alias: "NOW LINK · 외부접속 서비스", major: false,
      category: "외부접속 서비스",
      summary: "고정 IP 없이 언제 어디서나 사무실과 동일하게 접속하는 원격접속 프로그램.",
      features: [
        "사설 IP 세팅 없이 원격 접속",
        "세무사랑Pro2.0·케이렙 데이터 그대로 사용",
        "재택·외근·출장 업무 지원",
        "사무실과 동일한 업무 환경"
      ],
      target: "재택·외근으로 사무실 프로그램을 써야 하는 사무소·기업",
      select: "Now Link (외부접속)"
    },
    egongdan: {
      name: "e공단", alias: "4대보험 관리 프로그램", major: true,
      official: "https://www.newzensolution.co.kr/productintro/eGongdan.jsp",
      category: "4대보험 관리 프로그램",
      summary: "고용보험·산재보험 신고를 쉽고 빠르게, 세무사랑Pro2.0과 데이터를 공유합니다.",
      features: [
        "고용보험·산재보험 신고 간소화",
        "세무사랑Pro2.0 데이터 공유",
        "같은 플랫폼의 직관적 화면",
        "4대보험 관리 업무 지원"
      ],
      target: "4대보험 신고 업무를 처리하는 세무회계사무소",
      select: "e공단 (4대보험)"
    },
    smartbackup: {
      name: "스마트백업", alias: "SMART BACKUP · 기업 데이터 보관", major: true,
      official: "https://www.newzensolution.co.kr/productintro/service_tab2.jsp",
      category: "기업 데이터 백업",
      summary: "대용량 데이터 백업과 암호화 압축 보안을 한 번에, 최대 90% 압축으로 400GB까지.",
      features: [
        "7z 압축으로 최대 90% 압축(실용량 400GB)",
        "매일 자동 백업",
        "클릭 한 번으로 간편 복구",
        "Microsoft Cloud 보안·10년 이상 보관"
      ],
      target: "소중한 회계 데이터를 안전하게 보관하려는 사무소·기업",
      select: "스마트백업 (데이터 백업)"
    }
  };
  Object.keys(PRODUCTS).forEach(function (id) { PRODUCTS[id].id = id; });

  /* /newgen365/?product=제품ID 로 들어오면 해당 제품 모달을 바로 연다 */
  var AUTO_PRODUCT_ID = (function () {
    try {
      var pid = new URLSearchParams(location.search).get("product");
      if (pid && PRODUCTS[pid]) return pid;
    } catch (err) {}
    return "";
  })();

  /* 6개 제품 상세 모달 — 실제 프로그램 화면 */
  var PRODUCT_SHOWCASE = {
    nooguna: {
      pill: "클라우드 회계·업무 솔루션",
      name: "NOOGUNA",
      desc: "회계·세무·자금 업무를 설치 없이 브라우저에서, 언제 어디서나.",
      tags: ["웹 기반 클라우드", "회계·자금·증빙 관리", "세무사랑Pro2.0 연동"],
      screen: "assets/img/modal/nooguna-screen.jpg", w: 526, h: 337,
      alt: "NOOGUNA 클라우드 회계 시작 화면"
    },
    kclep365a: {
      pill: "월 구독 회계·인사급여",
      name: "뉴젠 케이렙365A",
      desc: "중소기업 회계·인사급여·영업·재고관리를 한 번에 쓰는 월 구독형 솔루션.",
      tags: ["월 구독형", "회계·인사급여", "영업·재고관리"],
      screen: "assets/img/modal/kclep365a-screen.jpg", w: 526, h: 328,
      alt: "뉴젠 케이렙365A 로그인 화면"
    },
    semusarang: {
      pill: "세무회계사무소용",
      name: "세무사랑Pro2.0",
      desc: "부가세·원천세·법인세·소득세 국세청 전자신고를 지원하는 검증된 프로그램.",
      tags: ["국세청 전자신고", "법인세·소득세", "세무회계사무소"],
      screen: "assets/img/modal/semusarang-screen.jpg", w: 526, h: 328,
      alt: "세무사랑Pro2.0 로그인 화면"
    },
    kerp: {
      pill: "중견기업용 ERP",
      name: "뉴젠 K-ERP",
      desc: "권한관리·사업장별 통합관리·관리회계에 특화된 한국형 표준 ERP.",
      tags: ["사업장별 통합관리", "반제·자금관리", "사용자별 권한관리"],
      screen: "assets/img/modal/kerp-screen.jpg", w: 526, h: 328,
      alt: "뉴젠 K-ERP 로그인 화면"
    },
    yerp: {
      pill: "생산관리 중심 ERP",
      name: "Y-ERP",
      desc: "MES 연동부터 영업·구매·자재·외주·무역·원가·회계·인사급여까지 하나로.",
      tags: ["생산·MES 연동", "원가관리", "무역·외주관리"],
      screen: "assets/img/modal/yerp-screen.jpg", w: 526, h: 328,
      alt: "Y-ERP 로그인 화면"
    },
    zenithx: {
      pill: "ERP · 그룹웨어 통합",
      name: "제닉스X (Zenith X)",
      desc: "재무·회계, 인사·급여부터 전자결재·메신저까지 하나의 통합 플랫폼으로.",
      tags: ["ERP·그룹웨어 통합", "전자결재·메신저", "중견·대기업 확장"],
      screen: "assets/img/modal/zenithx-screen.jpg", w: 526, h: 329,
      alt: "Zenith X 로그인 화면"
    }
  };

  /* ================= Header / navigation ================= */
  var siteHeader = document.getElementById("siteHeader");
  var primaryNav = document.getElementById("primaryNav");
  var navBackdrop = document.getElementById("navBackdrop");
  var menuBtn = document.getElementById("menuBtn");
  var navClose = document.getElementById("navClose");
  var navItems = $$(".nav-item", primaryNav);
  var isDesktopNav = function () { return window.matchMedia("(min-width: 961px)").matches; };

  function closeAllDrops(except) {
    navItems.forEach(function (it) {
      if (it === except) return;
      it.classList.remove("is-open");
      var b = $(".nav-link", it);
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  function openDrawer() {
    primaryNav.classList.add("open");
    navBackdrop.classList.add("open");
    menuBtn.setAttribute("aria-expanded", "true");
    menuBtn.setAttribute("aria-label", "메뉴 닫기");
    document.body.classList.add("no-scroll");
  }
  function closeDrawer() {
    if (!primaryNav.classList.contains("open")) return;
    primaryNav.classList.remove("open");
    navBackdrop.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "메뉴 열기");
    if (!document.querySelector(".modal-overlay.open, .popup.open, .talk.open")) {
      document.body.classList.remove("no-scroll");
    }
    closeAllDrops();
  }

  navItems.forEach(function (item) {
    var btn = $(".nav-link", item);
    if (!btn) return;
    var hoverTimer = null;
    item.addEventListener("mouseenter", function () {
      if (!isDesktopNav()) return;
      clearTimeout(hoverTimer);
      closeAllDrops(item);
      item.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
    });
    item.addEventListener("mouseleave", function () {
      if (!isDesktopNav()) return;
      hoverTimer = setTimeout(function () {
        item.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
      }, 90);
    });
    btn.addEventListener("click", function () {
      var willOpen = !item.classList.contains("is-open");
      if (isDesktopNav()) {
        /* 데스크톱: 호버로 열린 상태에서 클릭해도 닫히지 않게 항상 열린 상태 유지 */
        closeAllDrops(item);
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      } else {
        closeAllDrops(item);
        item.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", String(willOpen));
      }
    });
  });

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      if (primaryNav.classList.contains("open")) closeDrawer();
      else openDrawer();
    });
  }
  if (navClose) navClose.addEventListener("click", closeDrawer);
  if (navBackdrop) navBackdrop.addEventListener("click", closeDrawer);

  document.addEventListener("click", function (e) {
    if (!isDesktopNav()) return;
    if (!e.target.closest || !e.target.closest(".nav-item")) closeAllDrops();
  });

  var heroMegaBtn = document.getElementById("heroMegaBtn");
  if (heroMegaBtn) {
    heroMegaBtn.addEventListener("click", function (e) {
      if (e) e.stopPropagation();
      var prodItem = $('.nav-item[data-group="products"]', primaryNav);
      var prodBtn = prodItem ? $(".nav-link", prodItem) : null;
      if (!prodItem) return;
      if (isDesktopNav()) {
        closeAllDrops(prodItem);
        prodItem.classList.add("is-open");
        if (prodBtn) { prodBtn.setAttribute("aria-expanded", "true"); prodBtn.focus(); }
      } else {
        if (!primaryNav.classList.contains("open")) openDrawer();
        closeAllDrops(prodItem);
        prodItem.classList.add("is-open");
        if (prodBtn) prodBtn.setAttribute("aria-expanded", "true");
        prodItem.scrollIntoView({ block: "start" });
      }
    });
  }

  window.addEventListener("resize", function () {
    if (isDesktopNav() && primaryNav.classList.contains("open")) closeDrawer();
  });

  window.addEventListener("scroll", function () {
    if (!siteHeader) return;
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 6);
  }, { passive: true });

  /* ================= Modal ================= */
  var modalOverlay = document.getElementById("detailModal");
  var modalBody = document.getElementById("modalBody");

  function openModal(html, opts) {
    opts = opts || {};
    modalBody.classList.toggle("pm-has-img", !!opts.productImage);
    modalBody.innerHTML = html;
    modalBody.scrollTop = 0;
    modalOverlay.classList.add("open");
    modalOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    var focusTarget = modalBody.querySelector(".modal-close-x");
    if (focusTarget) focusTarget.focus();
  }
  function closeModal() {
    if (!modalOverlay.classList.contains("open")) return;
    modalOverlay.classList.remove("open");
    modalOverlay.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".popup.open, .talk.open")) document.body.classList.remove("no-scroll");
  }

  function productModalFooterHtml(p) {
    return '<div class="modal-tel-box">' +
        '<div><div class="mtb-lbl">도입·견적 문의</div><a href="tel:1661-4632" class="mtb-num">1661-4632</a></div>' +
        '<a href="tel:1661-4632" class="btn btn-white btn-sm">전화 상담</a>' +
        '<div class="mtb-rep">대표번호 1661-4631 · 내선 1 사용문의 / 내선 2 뉴젠멤버십 / 내선 3 구입문의</div>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-primary" id="modalConsultBtn">이 제품으로 무료 상담 신청</button>' +
        (p.official ? '<a href="' + escHtml(p.official) + '" target="_blank" rel="noopener" class="btn btn-outline modal-official-link">공식 서비스 소개 보기 ↗</a>' : '') +
        '<button type="button" class="btn btn-outline" data-close-modal>닫기</button>' +
      '</div>';
  }

  function openProductModal(id) {
    var p = PRODUCTS[id];
    if (!p) return;
    var sc = PRODUCT_SHOWCASE[id];
    var html;
    if (sc) {
      html =
        '<button type="button" class="modal-close-x" aria-label="닫기" data-close-modal><svg class="ico"><use href="#i-close"></use></svg></button>' +
        '<div class="pm-showcase">' +
          '<div class="pm-info">' +
            '<span class="pm-pill">' + escHtml(sc.pill) + '</span>' +
            '<h3 class="pm-name" id="modalTitle">' + escHtml(sc.name) + '</h3>' +
            '<p class="pm-desc">' + escHtml(sc.desc) + '</p>' +
            '<ul class="pm-tags">' + sc.tags.map(function (t) { return '<li>' + escHtml(t) + '</li>'; }).join('') + '</ul>' +
          '</div>' +
          '<div class="pm-screen">' +
            '<img src="' + escHtml(sc.screen) + '" alt="' + escHtml(sc.alt) + '" width="' + sc.w + '" height="' + sc.h + '" loading="eager" decoding="async">' +
          '</div>' +
        '</div>' +
        productModalFooterHtml(p);
      openModal(html, { productImage: true });
    } else {
      var features = p.features.map(function (f) { return '<li>' + escHtml(f) + '</li>'; }).join('');
      html =
        '<button type="button" class="modal-close-x" aria-label="닫기" data-close-modal><svg class="ico"><use href="#i-close"></use></svg></button>' +
        '<div class="modal-badges">' +
          '<span class="modal-badge">' + escHtml(p.category) + '</span>' +
          (p.major ? '<span class="modal-badge star">★ 주요 제품</span>' : '') +
        '</div>' +
        '<h3 class="modal-title" id="modalTitle">' + escHtml(p.name) + '</h3>' +
        '<div class="modal-alias">' + escHtml(p.alias) + '</div>' +
        '<p class="modal-summary">' + escHtml(p.summary) + '</p>' +
        '<div class="modal-sec-title">주요 기능</div>' +
        '<ul class="modal-features">' + features + '</ul>' +
        '<div class="modal-target"><strong>추천 대상</strong> · ' + escHtml(p.target) + '</div>' +
        productModalFooterHtml(p);
      openModal(html);
    }
    var consultBtn = document.getElementById("modalConsultBtn");
    if (consultBtn) consultBtn.addEventListener("click", function () {
      closeModal();
      openInquiryModal("consult", p.select);
    });
  }

  /* ================= 상담 접수 (Firestore inquiries) ================= */
  var HOME_FIREBASE_CONFIG = {
    apiKey: "AIzaSyCLzWJS6uOgp_MgTrZl2f7D4V5oqnSSGlo",
    authDomain: "newzenki-cf311.firebaseapp.com",
    projectId: "newzenki-cf311",
    storageBucket: "newzenki-cf311.firebasestorage.app",
    messagingSenderId: "335898131382",
    appId: "1:335898131382:web:3d9c753386bdf8abe4df17",
    measurementId: "G-KTSBXLJFHM"
  };
  var INQUIRY_PRODUCTS = [
    "NOOGUNA (클라우드)",
    "뉴젠 케이렙365A (월 구독)",
    "세무사랑Pro2.0 (세무회계사무소)",
    "Zenith X (ERP·그룹웨어)",
    "Y-ERP (생산·제조)",
    "뉴젠 K-ERP (중견기업)",
    "스마트백업 (데이터 백업)",
    "Now Link (외부접속)",
    "e공단 (4대보험)",
    "뉴젠 케이렙 (기장대리 회계)",
    "택스비즈북PRO (세무사 비즈니스)",
    "bizbooks (경리장부)",
    "Work 365 (근태·연차)",
    "기타 · 상담 후 결정"
  ];
  var inquiryFsPromise = null;
  function getInquiryFs() {
    if (!inquiryFsPromise) {
      inquiryFsPromise = Promise.all([
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js")
      ]).then(function (mods) {
        var appMod = mods[0], fs = mods[1];
        var app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(HOME_FIREBASE_CONFIG);
        return { db: fs.getFirestore(app), fs: fs };
      }).catch(function (err) { inquiryFsPromise = null; throw err; });
    }
    return inquiryFsPromise;
  }
  async function saveInquiry(p) {
    var handle = await getInquiryFs();
    var fs = handle.fs;
    var docRef = await fs.addDoc(fs.collection(handle.db, "inquiries"), {
      name: String(p.name || "").trim().slice(0, 60) || "(이름 없음)",
      phone: String(p.phone || "").trim().slice(0, 40),
      branch: String(p.branch || "").trim().slice(0, 80) || "미입력",
      product: String(p.product || "").slice(0, 120),
      message: (String(p.message || "").trim().slice(0, 2000)) || "(문의 내용 없음)",
      source: String(p.source || "홈페이지").slice(0, 120),
      status: "new",
      memo: "",
      createdAt: fs.serverTimestamp()
    });
    return docRef.id;
  }
  async function submitInquiry(payload, btn, onSuccess) {
    if (btn && btn.disabled) return;
    var orig = btn ? btn.textContent : "";
    if (btn) { btn.disabled = true; btn.textContent = "접수 중…"; }
    try {
      await saveInquiry(payload);
      if (onSuccess) onSuccess();
      showToast("접수되었습니다! 담당자가 빠르게 연락드리겠습니다.");
    } catch (err) {
      console.warn("상담 접수 저장 실패", err);
      showToast("접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }
  function bindConsultForm(cfg) {
    var form = document.getElementById(cfg.formId);
    if (!form) return;
    var consent = document.getElementById(cfg.consentId);
    var consentMsg = document.getElementById(cfg.consentMsgId);
    if (consent && consentMsg) {
      consent.addEventListener("change", function () {
        if (consent.checked) consentMsg.classList.remove("show");
      });
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (consent && !consent.checked) {
        if (consentMsg) consentMsg.classList.add("show");
        consent.focus();
        showToast("개인정보 수집·이용에 동의해 주세요.");
        return;
      }
      if (consentMsg) consentMsg.classList.remove("show");
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var nameEl = document.getElementById(cfg.nameId);
      var phoneEl = document.getElementById(cfg.phoneId);
      var productEl = cfg.productId ? document.getElementById(cfg.productId) : null;
      var branchEl = cfg.branchId ? document.getElementById(cfg.branchId) : null;
      var msgEl = cfg.msgId ? document.getElementById(cfg.msgId) : null;
      var product = productEl ? (productEl.value || (productEl.options[productEl.selectedIndex] ? productEl.options[productEl.selectedIndex].text : "")) : "";
      var message = (msgEl ? msgEl.value.trim() : "") || "(문의 내용 없음)";
      submitInquiry({
        name: nameEl ? nameEl.value.trim() : "",
        phone: phoneEl ? phoneEl.value.trim() : "",
        branch: branchEl ? branchEl.value.trim() : "",
        product: product,
        message: message,
        source: cfg.source
      }, form.querySelector('button[type="submit"]'), function () { form.reset(); });
    });
  }
  bindConsultForm({ formId: "consultForm", nameId: "cName", phoneId: "cPhone", branchId: "cBranch", productId: "cProduct", msgId: "cMsg", consentId: "cConsent", consentMsgId: "cConsentMsg", source: "메인 하단 상담 신청 폼" });

  function openInquiryModal(mode, presetProduct) {
    var isQuote = mode === "quote";
    var curProduct = presetProduct && INQUIRY_PRODUCTS.indexOf(presetProduct) !== -1 ? presetProduct : "기타 · 상담 후 결정";
    var productOpts = INQUIRY_PRODUCTS.map(function (p) {
      return '<option value="' + escHtml(p) + '"' + (p === curProduct ? " selected" : "") + '>' + escHtml(p) + '</option>';
    }).join("");
    var html =
      '<button type="button" class="modal-close-x" aria-label="닫기" data-close-modal><svg class="ico"><use href="#i-close"></use></svg></button>' +
      '<div class="modal-badges"><span class="modal-badge">FREE CONSULTATION</span>' +
        (isQuote ? '<span class="modal-badge soft">온라인 견적</span>' : '<span class="modal-badge soft">데모 신청</span>') +
      '</div>' +
      '<h3 class="modal-title" id="modalTitle">온라인 무료 상담 · 데모 신청</h3>' +
      '<p class="modal-summary">아래 정보를 남겨주시면 담당자가 빠르게 연락드립니다. 상담·데모·맞춤 견적 모두 무료입니다.</p>' +
      '<form id="inquiryModalForm" novalidate>' +
        '<div class="form-row">' +
          '<div class="field"><label for="iqName">업체명 / 성함 <span class="req">*</span></label><input id="iqName" type="text" required maxlength="60" placeholder="예: OO세무회계 / 홍길동" autocomplete="name" /></div>' +
          '<div class="field"><label for="iqPhone">연락처 <span class="req">*</span></label><input id="iqPhone" type="tel" required maxlength="30" placeholder="010-0000-0000" autocomplete="tel" inputmode="tel" /></div>' +
        '</div>' +
        '<div class="form-row">' +
          '<div class="field"><label for="iqBranch">지역</label><input id="iqBranch" type="text" maxlength="80" placeholder="예: 인천 부평구 갈산동 / 서울 구로구 구로동" /></div>' +
          '<div class="field"><label for="iqProduct">관심 솔루션</label><select id="iqProduct">' + productOpts + '</select></div>' +
        '</div>' +
        '<div class="field"><label for="iqMsg">문의 내용</label><textarea id="iqMsg" rows="4" maxlength="2000" placeholder="현재 사용 중인 프로그램, 사용자 수, 궁금한 점을 편하게 남겨 주세요.">' + (isQuote ? "[견적 요청] " : "") + '</textarea></div>' +
        '<label class="consent-row" for="iqConsent"><input id="iqConsent" type="checkbox" required /><span>개인정보 수집·이용에 동의합니다.</span></label>' +
        '<p class="consent-msg" id="iqConsentMsg" role="alert">개인정보 수집·이용에 동의해 주세요.</p>' +
        '<div class="modal-actions">' +
          '<button type="submit" class="btn btn-primary" id="iqSubmit">무료 상담 신청하기</button>' +
          '<button type="button" class="btn btn-outline" data-close-modal>닫기</button>' +
        '</div>' +
      '</form>';
    openModal(html);
    var modalForm = document.getElementById("inquiryModalForm");
    var consent = document.getElementById("iqConsent");
    var consentMsg = document.getElementById("iqConsentMsg");
    consent.addEventListener("change", function () { if (consent.checked) consentMsg.classList.remove("show"); });
    if (isQuote) {
      setTimeout(function () {
        var m = document.getElementById("iqMsg");
        if (m) { m.focus(); m.setSelectionRange(m.value.length, m.value.length); }
      }, 80);
    }
    modalForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!consent.checked) {
        consentMsg.classList.add("show");
        consent.focus();
        showToast("개인정보 수집·이용에 동의해 주세요.");
        return;
      }
      consentMsg.classList.remove("show");
      if (!modalForm.checkValidity()) { modalForm.reportValidity(); return; }
      var msgEl = document.getElementById("iqMsg");
      submitInquiry({
        name: document.getElementById("iqName").value.trim(),
        phone: document.getElementById("iqPhone").value.trim(),
        branch: document.getElementById("iqBranch").value.trim(),
        product: document.getElementById("iqProduct").value,
        message: (msgEl ? msgEl.value.trim() : "") || "(문의 내용 없음)",
        source: isQuote ? "무료상담·데모 팝업 (온라인 견적)" : "무료상담·데모 팝업"
      }, document.getElementById("iqSubmit"), function () {
        modalForm.reset();
        closeModal();
      });
    });
  }

  /* ================= Delegated clicks ================= */
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    /* modal close */
    if (t === modalOverlay || t.closest("[data-close-modal]")) {
      closeModal();
      return;
    }
    /* 구입안내: 도입 상담·데모 신청 */
    var contactActionEl = t.closest("[data-contact-action]");
    if (contactActionEl) {
      e.preventDefault();
      closeAllDrops();
      if (!isDesktopNav()) closeDrawer();
      openInquiryModal(contactActionEl.getAttribute("data-contact-action"));
      return;
    }
    /* 상담·데모 CTA → 무료 상담 팝업 */
    var inquiryOpenEl = t.closest("[data-open-inquiry]");
    if (inquiryOpenEl) {
      e.preventDefault();
      closeAllDrops();
      if (!isDesktopNav()) closeDrawer();
      openInquiryModal(inquiryOpenEl.getAttribute("data-open-inquiry"));
      return;
    }
    /* 프로모션 다시 보기 */
    var promoOpenEl = t.closest("[data-open-promo]");
    if (promoOpenEl) {
      e.preventDefault();
      closeAllDrops();
      if (!isDesktopNav()) closeDrawer();
      openPromo("promo");
      return;
    }
    /* product (nav / chips / cards) */
    var prodEl = t.closest("[data-product]");
    if (prodEl) {
      e.preventDefault();
      closeAllDrops();
      if (!isDesktopNav()) closeDrawer();
      openProductModal(prodEl.getAttribute("data-product"));
      return;
    }
    /* nav anchor link → close menus */
    var navLink = t.closest(".nav-drop a[href], .nav-drop button");
    if (navLink && !navLink.hasAttribute("data-product")) {
      closeAllDrops();
      if (!isDesktopNav()) closeDrawer();
    }
  });

  /* keyboard: ESC closes */
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (promoPopup && promoPopup.classList.contains("open")) { closePromo(); return; }
    if (talkOverlay && talkOverlay.classList.contains("open")) { closeTalkPopup(); return; }
    if (modalOverlay.classList.contains("open")) { closeModal(); return; }
    if (primaryNav.classList.contains("open")) { closeDrawer(); return; }
    closeAllDrops();
  });

  /* ================= Notice · promo popup ================= */
  var PROMO_KEY = "newzen_home_promo_hide_date";
  var TOP_NOTICE_HIDE_PREFIX = "newzen_home_top_notice_hide_";
  var HOME_NOTICES_API = "https://firestore.googleapis.com/v1/projects/newzenki-cf311/databases/(default)/documents/siteConfig/homeNotices?key=AIzaSyCLzWJS6uOgp_MgTrZl2f7D4V5oqnSSGlo";
  var HOME_PROMO_API = "https://firestore.googleapis.com/v1/projects/newzenki-cf311/databases/(default)/documents/siteConfig/homePromo?key=AIzaSyCLzWJS6uOgp_MgTrZl2f7D4V5oqnSSGlo";
  var PROMO_FALLBACK = {
    tabLabel: "12월 프로모션",
    badge: "2026 연말 · 신년 특별 혜택",
    title: "회계·ERP 도입 프로모션",
    subtitle: "도입부터 교육·원격지원까지 한 번에 준비하세요",
    phone: "1661-4632",
    phoneLabel: "빠른 도입·견적 문의",
    ctaLabel: "무료 상담 신청하기 →",
    cards: [
      { label: "NOOGUNA", value: "가입비 면제", desc: "초기 도입 부담 Zero", tags: "#연 120만원 · #회계 2·인사 1유저" },
      { label: "케이렙365A", value: "월 79,000원", desc: "특가 공급 · VAT 별도", tags: "#신규 · #클라우드 전환 · #자격증" },
      { label: "타사 전환", value: "보상 지원", desc: "데이터 이관·전환 상담", tags: "#가입비 면제 · #구독료 할인" },
      { label: "K-ERP / Y-ERP", value: "최대 60%↓", desc: "라이선스 특별 할인", tags: "#제닉스X · #K-ERP · #Y-ERP" }
    ]
  };
  var homePromoEnabled = true;
  var promoPopup = document.getElementById("promoPopup");
  var promoCard = document.getElementById("promoCard");
  var popupTabs = document.getElementById("popupTabs");
  var popupPanePromo = document.getElementById("popupPanePromo");
  var popupPaneNotice = document.getElementById("popupPaneNotice");
  var popupTabNotice = document.getElementById("popupTabNotice");
  var popupTabPromo = document.getElementById("popupTabPromo");
  var promoTabLabelEl = document.getElementById("promoTabLabel");
  var fabPromoEl = document.getElementById("fabPromo");
  var fabPromoLabelEl = document.getElementById("fabPromoLabel");
  var topNotice = null;

  function todayStr() {
    var d = new Date();
    var p = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function promoHiddenToday() {
    try { return localStorage.getItem(PROMO_KEY) === todayStr(); } catch (err) { return false; }
  }
  function fsRestValue(v) {
    if (!v || typeof v !== "object") return null;
    if ("stringValue" in v) return v.stringValue;
    if ("booleanValue" in v) return !!v.booleanValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return Number(v.doubleValue);
    if ("nullValue" in v) return null;
    if ("timestampValue" in v) return v.timestampValue;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(fsRestValue);
    if ("mapValue" in v) {
      var out = {};
      var f = v.mapValue.fields || {};
      Object.keys(f).forEach(function (k) { out[k] = fsRestValue(f[k]); });
      return out;
    }
    return null;
  }
  function loadHomePromo() {
    return fetch(HOME_PROMO_API, { cache: "no-store" }).then(function (res) {
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (doc) {
      if (!doc || !doc.fields) return null;
      return fsRestValue({ mapValue: { fields: doc.fields } });
    }).catch(function (err) {
      console.warn("메인 프로모션 설정을 불러오지 못했습니다.", err);
      return null;
    });
  }
  function promoField(v, fallback) {
    var s = (v == null ? "" : String(v)).trim();
    return s || fallback;
  }
  function applyHomePromo(cfg) {
    if (!cfg || typeof cfg !== "object") { homePromoEnabled = true; return; }
    homePromoEnabled = cfg.enabled !== false;
    if (!homePromoEnabled) {
      if (fabPromoEl) fabPromoEl.hidden = true;
      if (popupTabPromo) popupTabPromo.hidden = true;
      return;
    }
    var tabLabel = plainLabel(promoField(cfg.tabLabel, PROMO_FALLBACK.tabLabel)) || PROMO_FALLBACK.tabLabel;
    if (promoTabLabelEl) promoTabLabelEl.textContent = tabLabel;
    if (fabPromoLabelEl) fabPromoLabelEl.textContent = tabLabel;
    if (fabPromoEl) fabPromoEl.hidden = false;
    var pane = popupPanePromo;
    if (!pane) return;
    var chip = pane.querySelector(".promo-hero-chip");
    if (chip) chip.textContent = promoField(cfg.badge, PROMO_FALLBACK.badge);
    var titleEl = pane.querySelector("#promoTitle");
    if (titleEl) titleEl.textContent = promoField(cfg.title, PROMO_FALLBACK.title);
    var subEl = pane.querySelector(".promo-sub");
    if (subEl) subEl.textContent = promoField(cfg.subtitle, PROMO_FALLBACK.subtitle);
    var cards = Array.isArray(cfg.cards) ? cfg.cards : [];
    var cardEls = pane.querySelectorAll(".promo-benefit");
    for (var i = 0; i < cardEls.length; i++) {
      var el = cardEls[i];
      var c = (cards[i] && typeof cards[i] === "object") ? cards[i] : {};
      var d = PROMO_FALLBACK.cards[i] || { label: "", value: "", desc: "", tags: "" };
      var tagEl = el.querySelector(".pb-tag");
      var valEl = el.querySelector(".pb-val");
      var descEl = el.querySelector(".pb-sub");
      var tagsEl = el.querySelector(".pb-tags");
      if (tagEl) tagEl.textContent = promoField(c.label, d.label);
      if (valEl) valEl.textContent = promoField(c.value, d.value);
      if (descEl) descEl.textContent = promoField(c.desc, d.desc);
      if (tagsEl) tagsEl.textContent = promoField(c.tags, d.tags);
    }
    var kicker = pane.querySelector(".pc-kicker");
    if (kicker) kicker.textContent = promoField(cfg.phoneLabel, PROMO_FALLBACK.phoneLabel);
    var tel = pane.querySelector(".pc-tel");
    if (tel) {
      var phone = promoField(cfg.phone, PROMO_FALLBACK.phone);
      tel.textContent = phone;
      tel.setAttribute("href", "tel:" + phone.replace(/[^0-9+]/g, ""));
    }
    var cta = document.getElementById("promoConsultBtn");
    if (cta) cta.textContent = promoField(cfg.ctaLabel, PROMO_FALLBACK.ctaLabel);
  }
  function loadTopNotice() {
    return fetch(HOME_NOTICES_API, { cache: "no-store" }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (doc) {
      var rawItems = doc && doc.fields && doc.fields.items && doc.fields.items.arrayValue
        ? (doc.fields.items.arrayValue.values || []) : [];
      var items = rawItems.map(fsRestValue).filter(function (x) { return x && typeof x === "object"; });
      var pinned = items.filter(function (x) { return x.pinned === true || x.isTopNotice === true; });
      pinned.sort(function (a, b) { return String(b.createdAt || "").localeCompare(String(a.createdAt || "")); });
      return pinned[0] || null;
    }).catch(function (err) {
      console.warn("상단 공지사항을 불러오지 못했습니다.", err);
      return null;
    });
  }
  function noticePopupImageSrc(it) {
    if (!it) return "";
    if (it.fileData) return String(it.fileType || "").indexOf("image/") === 0 ? it.fileData : "";
    if (it.fileUrl && /\.(png|jpe?g|gif|webp|bmp|svg)(\?[^#]*)?(#.*)?$/i.test(String(it.fileUrl))) {
      return resolveLegacyUrl(it.fileUrl);
    }
    return "";
  }
  function noticeDateText(v) {
    if (!v) return "";
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replace(/-/g, ".");
    var d = new Date(s);
    if (isNaN(d.getTime())) return s;
    return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
  }
  function noticeHideKey(it) { return TOP_NOTICE_HIDE_PREFIX + String((it && it.id) || "default"); }
  function noticeHiddenToday(it) {
    try { return localStorage.getItem(noticeHideKey(it)) === todayStr(); } catch (err) { return false; }
  }
  function renderTopNotice(it) {
    var body = document.getElementById("noticePopupBody");
    if (!body) return;
    if (!it) { body.innerHTML = ""; return; }
    var img = noticePopupImageSrc(it);
    body.innerHTML =
      '<div class="notice-popup-top">' +
        '<span class="notice-popup-badge"><svg class="ico"><use href="#i-notice"></use></svg>상단 공지</span>' +
        (it.category ? '<span class="notice-popup-cat">' + escHtml(it.category) + '</span>' : '') +
        '<span class="notice-popup-date">' + escHtml(noticeDateText(it.createdAt)) + '</span>' +
      '</div>' +
      '<h2 class="notice-popup-title" id="noticePopupTitle">' + escHtml(it.title || "") + '</h2>' +
      (img ? '<div class="notice-popup-img-wrap"><img class="notice-popup-img" src="' + escHtml(img) + '" alt="' + escHtml(it.fileName || it.title || "공지 이미지") + '" /></div>' : '') +
      (it.content ? '<div class="notice-popup-content">' + escHtml(it.content) + '</div>' : '');
  }
  function setPopupTab(tab) {
    var canNotice = !!topNotice;
    var canPromo = homePromoEnabled;
    var active = "promo";
    if (tab === "notice" && canNotice) active = "notice";
    else if (tab === "promo" && canPromo) active = "promo";
    else if (canNotice) active = "notice";
    var showTabs = canNotice && canPromo;
    if (promoCard) promoCard.classList.toggle("has-tabs", showTabs);
    if (popupTabs) popupTabs.hidden = !showTabs;
    if (popupPanePromo) popupPanePromo.hidden = active !== "promo";
    if (popupPaneNotice) popupPaneNotice.hidden = active !== "notice";
    if (popupTabNotice) { popupTabNotice.hidden = !showTabs; popupTabNotice.classList.toggle("is-active", active === "notice"); popupTabNotice.setAttribute("aria-selected", String(active === "notice")); }
    if (popupTabPromo) { popupTabPromo.hidden = !showTabs; popupTabPromo.classList.toggle("is-active", active === "promo"); popupTabPromo.setAttribute("aria-selected", String(active === "promo")); }
    if (promoPopup) {
      if (active === "notice") {
        promoPopup.removeAttribute("aria-labelledby");
        promoPopup.setAttribute("aria-label", "상단 공지사항 팝업");
      } else {
        promoPopup.removeAttribute("aria-label");
        promoPopup.setAttribute("aria-labelledby", "promoTitle");
      }
    }
    if (promoCard) promoCard.scrollTop = 0;
  }
  var promoLastFocus = null;
  function openPromo(tab) {
    if (!promoPopup || promoPopup.classList.contains("open")) return;
    if (!homePromoEnabled && !topNotice) return;
    setPopupTab(tab || (homePromoEnabled ? "promo" : "notice"));
    promoLastFocus = document.activeElement;
    promoPopup.classList.add("open");
    promoPopup.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    if (promoCard) promoCard.focus();
  }
  function closePromo() {
    if (!promoPopup || !promoPopup.classList.contains("open")) return;
    promoPopup.classList.remove("open");
    promoPopup.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal-overlay.open, .talk.open")) document.body.classList.remove("no-scroll");
    if (promoLastFocus && promoLastFocus.focus) {
      try { promoLastFocus.focus({ preventScroll: true }); } catch (err) {}
    }
    promoLastFocus = null;
  }
  document.getElementById("promoHideToday").addEventListener("click", function () {
    try { localStorage.setItem(PROMO_KEY, todayStr()); } catch (err) {}
    closePromo();
    showToast("오늘 하루 프로모션 팝업을 다시 띄우지 않습니다.");
  });
  document.getElementById("promoClose").addEventListener("click", function () { closePromo(); });
  document.getElementById("promoConsultBtn").addEventListener("click", function () {
    closePromo();
    setTimeout(function () { openInquiryModal("consult"); }, 120);
  });
  document.getElementById("noticeHideToday").addEventListener("click", function () {
    if (topNotice) { try { localStorage.setItem(noticeHideKey(topNotice), todayStr()); } catch (err) {} }
    closePromo();
    showToast("오늘 하루 공지 팝업을 다시 띄우지 않습니다.");
  });
  document.getElementById("noticeClose").addEventListener("click", function () { closePromo(); });
  if (popupTabNotice) popupTabNotice.addEventListener("click", function () { setPopupTab("notice"); });
  if (popupTabPromo) popupTabPromo.addEventListener("click", function () { setPopupTab("promo"); });
  promoPopup.addEventListener("click", function (e) {
    if (e.target === promoPopup) closePromo();
  });
  if (fabPromoEl) fabPromoEl.addEventListener("click", function () { openPromo("promo"); });
  var fabConsult = document.getElementById("fabConsult");
  if (fabConsult) fabConsult.addEventListener("click", function () { openInquiryModal("consult"); });

  Promise.all([loadTopNotice(), loadHomePromo()]).then(function (results) {
    var notice = results[0];
    var promo = results[1];
    topNotice = notice;
    if (notice) renderTopNotice(notice);
    applyHomePromo(promo);
    var showTabs = !!notice && homePromoEnabled;
    if (popupTabs) popupTabs.hidden = !showTabs;
    if (promoCard) promoCard.classList.toggle("has-tabs", showTabs);
    if (AUTO_PRODUCT_ID) {
      setTimeout(function () { openProductModal(AUTO_PRODUCT_ID); }, 420);
      return;
    }
    if (notice && !noticeHiddenToday(notice)) {
      setTimeout(function () {
        if (!modalOverlay.classList.contains("open")) openPromo("notice");
      }, 350);
      return;
    }
    if (homePromoEnabled && !promoHiddenToday()) {
      setTimeout(function () {
        if (!modalOverlay.classList.contains("open")) openPromo("promo");
      }, 350);
    }
  });

  /* ================= Font switch (SUIT / 서울남산체 / 해옹산스) ================= */
  var FONT_KEY = "newzen_home_font_mode";
  var fontBtns = $$(".fs-btn");
  function markFontBtns(mode) {
    fontBtns.forEach(function (b) {
      var on = b.getAttribute("data-font-mode") === mode;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }
  function applyFontMode(mode, persist) {
    var normalized = (mode === "namsan" || mode === "haeyong") ? mode : "suit";
    document.body.classList.toggle("font-namsan", normalized === "namsan");
    document.body.classList.toggle("font-haeyong", normalized === "haeyong");
    markFontBtns(normalized);
    if (persist) {
      try { localStorage.setItem(FONT_KEY, normalized); } catch (err) {}
    }
  }
  fontBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      var mode = b.getAttribute("data-font-mode");
      applyFontMode(mode, true);
      if (mode === "namsan" && document.fonts && document.fonts.load) {
        document.fonts.load('16px "SeoulNamsanM"');
      }
      if (mode === "haeyong" && document.fonts && document.fonts.load) {
        document.fonts.load('16px "KMU80HaeongSans"');
      }
      showToast(mode === "namsan" ? "폰트를 '서울남산체'로 변경했습니다." : (mode === "haeyong" ? "폰트를 '해옹산스'로 변경했습니다." : "폰트를 'SUIT'로 변경했습니다."));
    });
  });
  (function () {
    var saved = "suit";
    try { saved = localStorage.getItem(FONT_KEY) || "suit"; } catch (err) {}
    if (saved !== "namsan" && saved !== "suit" && saved !== "haeyong") {
      saved = "suit";
      try { localStorage.setItem(FONT_KEY, "suit"); } catch (err) {}
    }
    applyFontMode(saved, false);
  })();

  /* ================= 뉴젠 구매톡 + 뉴젠 상담톡 팝업 ================= */
  var talkFabBtn = document.getElementById("talkFabBtn");
  var talkOverlay = document.getElementById("talkOverlay");
  var closeTalkPopup = function () {};
  (function initTalkWidget() {
    if (!talkFabBtn || !talkOverlay) return;
    var talkStep1 = document.getElementById("talkStep1");
    var talkStep2 = document.getElementById("talkStep2");
    var talkStep3 = document.getElementById("talkStep3");
    var talkStartForm = document.getElementById("talkStartForm");
    var talkAskForm = document.getElementById("talkAskForm");
    var talkNameEl = document.getElementById("talkName");
    var talkPhoneEl = document.getElementById("talkPhone");
    var talkStartErr = document.getElementById("talkStartErr");
    var talkAskErr = document.getElementById("talkAskErr");
    var talkProductEl = document.getElementById("talkProduct");
    var talkMessageEl = document.getElementById("talkMessage");
    var talkUserChip = document.getElementById("talkUserChip");
    var talkDoneChip = document.getElementById("talkDoneChip");
    var talkSendBtn = document.getElementById("talkSendBtn");
    var talkGuestBtn = document.getElementById("talkGuestBtn");
    var talkBackBtn = document.getElementById("talkBackBtn");
    var talkCloseBtn = document.getElementById("talkClose");
    var talkDoneClose = document.getElementById("talkDoneClose");

    var TALK_PRODUCTS = (typeof INQUIRY_PRODUCTS !== "undefined" && Array.isArray(INQUIRY_PRODUCTS)) ? INQUIRY_PRODUCTS : ["기타 · 상담 후 결정"];
    if (talkProductEl && !talkProductEl.options.length) {
      var ph = document.createElement("option");
      ph.value = "";
      ph.textContent = "관심 제품을 선택해 주세요 (선택)";
      talkProductEl.appendChild(ph);
      TALK_PRODUCTS.forEach(function (name) {
        var opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        talkProductEl.appendChild(opt);
      });
    }

    var talkUser = { name: "", phone: "", source: "뉴젠 상담톡", guest: false };

    function showTalkErr(el, msg) {
      if (!el) return;
      if (msg) { el.textContent = msg; el.classList.add("show"); }
      else { el.textContent = ""; el.classList.remove("show"); }
    }
    function showTalkStep(n) {
      if (talkStep1) talkStep1.hidden = n !== 1;
      if (talkStep2) talkStep2.hidden = n !== 2;
      if (talkStep3) talkStep3.hidden = n !== 3;
      var body = talkOverlay.querySelector(".talk-body");
      if (body) body.scrollTop = 0;
    }
    function openTalkPopup() {
      if (promoPopup && promoPopup.classList.contains("open")) closePromo();
      showTalkErr(talkStartErr, "");
      showTalkErr(talkAskErr, "");
      showTalkStep(1);
      talkOverlay.classList.add("open");
      talkOverlay.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");
      setTimeout(function () {
        if (talkNameEl) { try { talkNameEl.focus({ preventScroll: true }); } catch (err) { talkNameEl.focus(); } }
      }, 180);
    }
    function closeTalk() {
      if (!talkOverlay.classList.contains("open")) return;
      talkOverlay.classList.remove("open");
      talkOverlay.setAttribute("aria-hidden", "true");
      var otherOpen = modalOverlay.classList.contains("open") || (promoPopup && promoPopup.classList.contains("open"));
      if (!otherOpen) document.body.classList.remove("no-scroll");
      try { talkFabBtn.focus({ preventScroll: true }); } catch (err) {}
    }
    closeTalkPopup = closeTalk;
    function enterTalkStep2() {
      if (talkUserChip) {
        if (talkUser.guest) {
          talkUserChip.innerHTML = escHtml(talkUser.name) + "<small>연락처 미입력</small>";
        } else {
          talkUserChip.innerHTML = escHtml(talkUser.name) + "님<small>" + escHtml(talkUser.phone) + "</small>";
        }
      }
      showTalkErr(talkAskErr, "");
      showTalkStep(2);
      setTimeout(function () {
        if (talkMessageEl) { try { talkMessageEl.focus({ preventScroll: true }); } catch (err) { talkMessageEl.focus(); } }
      }, 180);
    }

    talkFabBtn.addEventListener("click", openTalkPopup);
    if (talkNameEl) talkNameEl.addEventListener("input", function () { showTalkErr(talkStartErr, ""); });
    if (talkPhoneEl) talkPhoneEl.addEventListener("input", function () { showTalkErr(talkStartErr, ""); });
    if (talkMessageEl) talkMessageEl.addEventListener("input", function () { showTalkErr(talkAskErr, ""); });
    if (talkCloseBtn) talkCloseBtn.addEventListener("click", closeTalk);
    if (talkDoneClose) talkDoneClose.addEventListener("click", closeTalk);
    talkOverlay.addEventListener("click", function (e) { if (e.target === talkOverlay) closeTalk(); });

    if (talkStartForm) talkStartForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = (talkNameEl ? talkNameEl.value : "").trim();
      var phone = (talkPhoneEl ? talkPhoneEl.value : "").trim();
      if (!name) { showTalkErr(talkStartErr, "이름을 입력해 주세요."); if (talkNameEl) talkNameEl.focus(); return; }
      if (!phone) { showTalkErr(talkStartErr, "휴대폰번호를 입력해 주세요."); if (talkPhoneEl) talkPhoneEl.focus(); return; }
      var digits = phone.replace(/[^0-9]/g, "");
      if (digits.length < 8) { showTalkErr(talkStartErr, "휴대폰번호를 정확히 입력해 주세요."); if (talkPhoneEl) talkPhoneEl.focus(); return; }
      showTalkErr(talkStartErr, "");
      talkUser.name = name;
      talkUser.phone = phone;
      talkUser.source = "뉴젠 상담톡";
      talkUser.guest = false;
      enterTalkStep2();
    });

    if (talkGuestBtn) talkGuestBtn.addEventListener("click", function () {
      showTalkErr(talkStartErr, "");
      talkUser.name = "게스트(미입력)";
      talkUser.phone = "미입력";
      talkUser.source = "뉴젠 상담톡(게스트)";
      talkUser.guest = true;
      enterTalkStep2();
    });

    if (talkBackBtn) talkBackBtn.addEventListener("click", function () {
      showTalkErr(talkAskErr, "");
      showTalkStep(1);
    });

    if (talkAskForm) talkAskForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      var message = (talkMessageEl ? talkMessageEl.value : "").trim();
      if (!message) { showTalkErr(talkAskErr, "문의 내용을 입력해 주세요."); if (talkMessageEl) talkMessageEl.focus(); return; }
      showTalkErr(talkAskErr, "");
      if (!talkSendBtn || talkSendBtn.disabled) return;
      var orig = talkSendBtn.textContent;
      talkSendBtn.disabled = true;
      talkSendBtn.textContent = "접수 중…";
      var product = (talkProductEl && talkProductEl.value) ? talkProductEl.value : "기타 · 상담 후 결정";
      try {
        await saveInquiry({
          name: talkUser.name,
          phone: talkUser.phone,
          branch: "미입력",
          product: product,
          message: message,
          source: talkUser.source
        });
        if (talkDoneChip) {
          if (talkUser.guest) {
            talkDoneChip.innerHTML = escHtml(talkUser.name) + "<small>연락처 미입력</small>";
          } else {
            talkDoneChip.innerHTML = escHtml(talkUser.name) + "님<small>" + escHtml(talkUser.phone) + "</small>";
          }
        }
        showToast("상담 접수가 완료되었습니다!");
        showTalkStep(3);
        if (talkStartForm) talkStartForm.reset();
        if (talkAskForm) talkAskForm.reset();
      } catch (err) {
        console.warn("뉴젠 상담톡 접수 저장 실패", err);
        showTalkErr(talkAskErr, "접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      } finally {
        talkSendBtn.disabled = false;
        talkSendBtn.textContent = orig;
      }
    });
  })();
})();
