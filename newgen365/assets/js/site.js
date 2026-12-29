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

  /* ================= Product data (본사 13종 + Work 365) ================= */
  var SITE_PRODUCTS = (window.NEWZEN_PRODUCTS || []).slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  var PRODUCTS = {};
  SITE_PRODUCTS.forEach(function (p) { PRODUCTS[p.id] = p; });
  var PRODUCT_ORDER = SITE_PRODUCTS.map(function (p) { return p.id; });

  function productIdFromUrl() {
    try {
      var q = new URLSearchParams(location.search).get("product");
      if (q && PRODUCTS[q]) return q;
    } catch (err) {}
    var m = /[#&?]product=([^&]+)/.exec(location.hash || "");
    if (m) {
      var id = decodeURIComponent(m[1]);
      if (PRODUCTS[id]) return id;
    }
    return "";
  }
  function stripProductFromUrl() {
    try {
      var u = new URL(location.href);
      u.searchParams.delete("product");
      u.hash = u.hash.replace(/([#&?])product=[^&]*/, "").replace(/^#$/, "");
      history.replaceState(null, "", u.pathname + u.search + u.hash);
    } catch (err) {}
  }
  var AUTO_PRODUCT_ID = productIdFromUrl();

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

  var currentModal = "";       /* "product" | "inquiry" | "" */
  var currentProductId = "";
  var productPushed = false;   /* opened via history.pushState in this page session */

  function openModal(html, opts) {
    opts = opts || {};
    modalBody.classList.toggle("pm-has-img", !!opts.productImage);
    modalBody.classList.toggle("pd-modal-card", !!opts.detail);
    modalBody.innerHTML = html;
    modalBody.scrollTop = 0;
    modalOverlay.classList.add("open");
    modalOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    currentModal = opts.type || "inquiry";
    var focusTarget = modalBody.querySelector(".modal-close-x");
    if (focusTarget) focusTarget.focus();
  }
  function closeModal(opts) {
    opts = opts || {};
    if (!modalOverlay.classList.contains("open")) return;
    var wasProduct = currentModal === "product";
    modalOverlay.classList.remove("open");
    modalOverlay.setAttribute("aria-hidden", "true");
    currentModal = "";
    currentProductId = "";
    /* 모바일에서 카드 탭 후 포커스가 남아 마퀴가 멈추는 일이 없도록 포커스 해제 (v1229hero2) */
    var ae = document.activeElement;
    if (ae && ae.closest && ae.closest("#products")) { try { ae.blur(); } catch (err) {} }
    if (!document.querySelector(".popup.open, .talk.open")) document.body.classList.remove("no-scroll");
    if (wasProduct && !opts.skipHistory) {
      if (productPushed) {
        productPushed = false;
        try { history.back(); } catch (err) { stripProductFromUrl(); }
      } else if (productIdFromUrl()) {
        stripProductFromUrl();
      }
    }
  }

  function detailList(items, cls) {
    if (!items || !items.length) return "";
    return '<ul class="' + (cls || "pd-list") + '">' + items.map(function (t) { return '<li>' + escHtml(t) + '</li>'; }).join("") + '</ul>';
  }

  function openProductModal(id, opts) {
    opts = opts || {};
    var p = PRODUCTS[id];
    if (!p) return;
    currentProductId = id;
    var hasCover = !!p.cover;
    var heroMedia = hasCover
      ? '<div class="pd-hero-media"><img src="' + escHtml(p.cover) + '" alt="' + escHtml(p.name) + ' 대표 화면" width="720" height="450" decoding="async" /></div>'
      : '<div class="pd-hero-media pd-hero-type"><span class="pd-type-ico"><svg class="ico"><use href="#' + escHtml(p.icon || "i-grid") + '"></use></svg></span><span class="pd-type-name">' + escHtml(p.name) + '</span><span class="pd-type-short">' + escHtml(p.short || p.category || "") + '</span></div>';

    var html = '';
    html += '<div class="pd-topbar">' +
        '<button type="button" class="pd-back-btn" data-close-modal><svg class="ico pd-back-ico"><use href="#i-arrow"></use></svg>제품 목록으로</button>' +
        '<span class="pd-topbar-name">' + escHtml(p.name) + '</span>' +
        '<button type="button" class="modal-close-x pd-close-x" aria-label="닫기" data-close-modal><svg class="ico"><use href="#i-close"></use></svg></button>' +
      '</div>';
    html += '<div class="pd-hero">' + heroMedia +
      '<div class="pd-hero-copy">' +
        '<span class="pd-pill">' + escHtml(p.category || "") + '</span>' +
        '<h3 class="pd-title" id="modalTitle">' + escHtml(p.name) + '</h3>' +
        (p.name_ko ? '<div class="pd-alias">' + escHtml(p.name_ko) + '</div>' : '') +
        '<p class="pd-sub">' + escHtml(p.subtitle || "") + '</p>' +
        '<p class="pd-desc">' + escHtml(p.description || "") + '</p>' +
        '<div class="pd-hero-actions">' +
          '<button type="button" class="btn btn-primary btn-lg pd-consult-btn">무료 상담·도입 문의 <svg class="ico"><use href="#i-arrow"></use></svg></button>' +
          '<a href="tel:1661-4632" class="btn btn-outline btn-lg"><svg class="ico"><use href="#i-phone"></use></svg>1661-4632</a>' +
        '</div>' +
      '</div>' +
    '</div>';

    html += '<div class="pd-body">';

    if (p.highlights && p.highlights.length) {
      html += '<section class="pd-sec"><h4 class="pd-sec-title">주요 특징</h4><ul class="pd-checks">' +
        p.highlights.map(function (h) { return '<li>' + escHtml(h) + '</li>'; }).join("") + '</ul></section>';
    }

    if (p.features && p.features.length) {
      html += '<section class="pd-sec"><h4 class="pd-sec-title">기능 · 모듈 구성</h4><div class="pd-groups">' +
        p.features.map(function (f) {
          return '<div class="pd-group"><h5>' + escHtml(f.group) + '</h5>' + detailList(f.items, "pd-list pd-list-tight") + '</div>';
        }).join("") + '</div></section>';
    }

    if (p.sections && p.sections.length) {
      html += '<section class="pd-sec"><h4 class="pd-sec-title">상세 내용</h4><div class="pd-sections">' +
        p.sections.map(function (sc) {
          return '<article class="pd-block"><h5>' + escHtml(sc.title) + '</h5>' +
            (sc.text ? '<p>' + escHtml(sc.text) + '</p>' : '') +
            (sc.items && sc.items.length ? detailList(sc.items, "pd-list") : '') + '</article>';
        }).join("") + '</div></section>';
    }

    if (p.specs && p.specs.length) {
      html += '<section class="pd-sec"><h4 class="pd-sec-title">요금 · 도입 정보</h4><dl class="pd-specs">' +
        p.specs.map(function (sp) { return '<div><dt>' + escHtml(sp.label) + '</dt><dd>' + escHtml(sp.value) + '</dd></div>'; }).join("") + '</dl></section>';
    }

    if (p.gallery && p.gallery.length) {
      html += '<section class="pd-sec"><h4 class="pd-sec-title">제품 화면</h4><div class="pd-gallery">' +
        p.gallery.map(function (g, i) {
          return '<button type="button" class="pd-shot" data-pd-zoom="' + escHtml(g.src) + '" aria-label="' + escHtml(g.alt || "화면 확대") + '"><img src="' + escHtml(g.src) + '" alt="' + escHtml(g.alt || p.name + " 화면 " + (i + 1)) + '" loading="lazy" decoding="async" /></button>';
        }).join("") + '</div></section>';
    }

    html += '<div class="pd-foot">' +
        '<div class="pd-foot-tel"><span>도입·견적 문의</span><a href="tel:1661-4632">1661-4632</a><small>대표번호 1661-4631 · 내선 1 사용문의 / 내선 2 뉴젠멤버십 / 내선 3 구입문의</small></div>' +
        '<div class="pd-foot-actions">' +
          '<button type="button" class="btn btn-primary pd-consult-btn">무료 상담·도입 문의</button>' +
          '<button type="button" class="btn btn-outline" data-close-modal>← 제품 목록으로</button>' +
        '</div>' +
      '</div>';
    if (p.official_url) {
      html += '<p class="pd-official"><a href="' + escHtml(p.official_url) + '" target="_blank" rel="noopener">공식 안내 페이지에서 원문 보기 ↗</a></p>';
    }
    html += '</div>';

    openModal(html, { detail: true, type: "product", productImage: hasCover });

    /* 무료 상담 버튼 → 상담 모달 (관심 솔루션 자동 선택) */
    $$(".pd-consult-btn", modalBody).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var consultValue = p.consult || p.name;
        currentModal = "inquiry";
        if (productPushed) {
          productPushed = false;
          try { history.back(); } catch (err) {}
        } else if (productIdFromUrl()) {
          stripProductFromUrl();
        }
        closeModal({ skipHistory: true });
        openInquiryModal("consult", consultValue);
      });
    });

    /* 화면 확대(라이트박스) */
    $$("[data-pd-zoom]", modalBody).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var src = btn.getAttribute("data-pd-zoom");
        if (!src) return;
        var lb = modalBody.querySelector(".pd-lightbox");
        if (!lb) {
          lb = document.createElement("div");
          lb.className = "pd-lightbox";
          lb.innerHTML = '<button type="button" class="pd-lightbox-x" aria-label="확대 닫기"><svg class="ico"><use href="#i-close"></use></svg></button><img alt="확대 화면" />';
          modalBody.appendChild(lb);
          lb.addEventListener("click", function (e) { if (e.target === lb || e.target.closest(".pd-lightbox-x")) lb.remove(); });
        }
        lb.querySelector("img").src = src;
        lb.classList.add("open");
        modalBody.scrollTop = modalBody.scrollTop; /* no-op; lightbox is fixed */
      });
    });

    if (opts.history !== false) {
      if (productIdFromUrl() !== id) {
        try {
          history.pushState({ product: id }, "", location.pathname + location.search + "#product=" + encodeURIComponent(id));
          productPushed = true;
        } catch (err) {}
      }
    } else if (!productPushed) {
      /* opened from ?product= or #product= link on load: keep URL, close strips it */
    }
  }

  /* 브라우저 뒤로 가기 / 해시 변경 → 상세 모달 동기화 */
  function syncModalFromUrl() {
    var id = productIdFromUrl();
    if (id) {
      if (currentModal !== "product" || currentProductId !== id) {
        productPushed = false;
        openProductModal(id, { history: false });
      }
    } else if (currentModal === "product") {
      productPushed = false;
      closeModal({ skipHistory: true });
    }
  }
  window.addEventListener("popstate", syncModalFromUrl);
  window.addEventListener("hashchange", syncModalFromUrl);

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
    "뉴젠 CMS (자금관리 CMS)",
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
      setTimeout(function () { openProductModal(AUTO_PRODUCT_ID, { history: false }); }, 420);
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

  /* ================= Hero product marquee (v1229hero2) =================
     히어로 버튼 아래 컴팩트 제품 롤링 스트립 — 우→좌 선형 무한 흐름(60px/s).
     · prefers-reduced-motion: reduce 여부와 무관하게 항상 흐른다(모바일 '애니메이션 제거'
       설정·인앱 브라우저에서 멈추지 않도록).
     · 호버 일시정지는 마우스(pointerType === "mouse")에서만.
     · 포커스 일시정지는 키보드 포커스(:focus-visible)에서만 — 모바일 탭 후 포커스가
       남아 멈추는 문제 방지.
     · pointercancel / touchend / touchcancel / blur / visibilitychange에서 드래그·정지 플래그 해제.
     추가로 좌우 버튼(카드 1장씩 이징 이동)과 마우스·터치 드래그를 지원한다. */
  (function () {
    var viewport = document.getElementById("hmViewport");
    var track = document.getElementById("hmTrack");
    var prevBtn = document.getElementById("hmPrev");
    var nextBtn = document.getElementById("hmNext");
    if (!viewport || !track) return;

    var SPEED = 60;          /* px/s */
    var HOLD_MS = 2400;      /* 버튼·드래그 조작 후 자동 흐름 재개까지 */
    var group = track.querySelector(".hm-group");
    var cards = track.querySelectorAll(".hm-card");

    var offset = 0;          /* 0 .. -half (음수 = 왼쪽으로 흐름) */
    var half = 0;
    var pitch = 186;
    var lastTs = 0;
    var rafId = 0;
    var hovered = false;
    var focused = false;
    var dragging = false;
    var dragStartX = 0, dragStartOffset = 0, dragMoved = false, lastDragAt = 0;
    var holdUntil = 0;
    var tween = null;
    var suppressClick = false;

    function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
    function isKeyboardFocus(el) {
      if (!el || !el.matches) return false;
      try { return el.matches(":focus-visible"); } catch (err) { return false; }
    }
    function normalize() {
      if (!half) return;
      while (offset <= -half) offset += half;
      while (offset > 0) offset -= half;
    }
    function apply() {
      track.style.transform = "translate3d(" + offset.toFixed(2) + "px,0,0)";
    }
    function measure() {
      half = group ? group.getBoundingClientRect().width : 0;
      if (cards.length > 1) {
        pitch = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      }
      if (!pitch) pitch = 186;
      normalize();
      apply();
    }
    function tick(ts) {
      rafId = requestAnimationFrame(tick);
      if (!lastTs) { lastTs = ts; return; }
      var dt = Math.min(ts - lastTs, 80);
      lastTs = ts;
      if (dragging && now() - lastDragAt > 1500) endDrag(); /* pointerup 유실 대비 안전 해제 */
      if (tween) {
        var p = Math.min(1, (ts - tween.start) / tween.dur);
        var e = 1 - Math.pow(1 - p, 3);
        offset = tween.from + (tween.to - tween.from) * e;
        if (p >= 1) tween = null;
        normalize();
        apply();
        return;
      }
      if (dragging || hovered || focused) return;
      if (ts < holdUntil) return;
      offset -= SPEED * dt / 1000;
      normalize();
      apply();
    }
    function nudge(dir) {    /* dir: -1 = 다음(왼쪽으로), +1 = 이전(오른쪽으로) */
      tween = { from: offset, to: offset + dir * pitch, start: now(), dur: 420 };
      holdUntil = now() + 420 + HOLD_MS;
    }

    if (prevBtn) prevBtn.addEventListener("click", function () { nudge(1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { nudge(-1); });

    /* 호버 일시정지 — 마우스에서만 (터치·인앱 브라우저의 sticky hover 무시) */
    viewport.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "mouse") return;
      hovered = true;
    });
    viewport.addEventListener("pointerleave", function () { hovered = false; });
    viewport.addEventListener("pointercancel", function () { hovered = false; });

    /* 포커스 일시정지 — 키보드 탐색(:focus-visible)에서만. 탭/클릭 포커스는 멈추지 않는다 */
    track.addEventListener("focusin", function (e) {
      focused = isKeyboardFocus(e.target);
    });
    track.addEventListener("focusout", function () {
      setTimeout(function () {
        var ae = document.activeElement;
        focused = track.contains(ae) && isKeyboardFocus(ae);
      }, 0);
    });

    /* 마우스·터치 드래그 스크롤 */
    viewport.addEventListener("dragstart", function (e) { e.preventDefault(); });
    viewport.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      focused = false;               /* 포인터 조작은 키보드 포커스가 아니다 */
      dragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartOffset = offset;
      lastDragAt = now();
      tween = null;
      viewport.classList.add("is-dragging");
    });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      lastDragAt = now();
      var dx = e.clientX - dragStartX;
      if (!dragMoved && Math.abs(dx) > 6) dragMoved = true;
      if (!dragMoved) return;
      offset = dragStartOffset + dx;
      normalize();
      apply();
    }, { passive: true });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      if (dragMoved) {
        suppressClick = true;
        holdUntil = now() + HOLD_MS;
        setTimeout(function () { suppressClick = false; }, 80);
      }
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    window.addEventListener("touchend", endDrag);
    window.addEventListener("touchcancel", endDrag);
    window.addEventListener("blur", function () { endDrag(); hovered = false; });
    window.addEventListener("pagehide", endDrag);
    /* 드래그로 카드가 넘어간 경우에는 제품 상세 열림(click)을 막는다 */
    viewport.addEventListener("click", function (e) {
      if (!suppressClick) return;
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
    }, true);

    document.addEventListener("visibilitychange", function () {
      lastTs = 0;
      if (document.hidden) { endDrag(); hovered = false; focused = false; }
    });
    window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure).catch(function () {});
    }

    measure();
    rafId = requestAnimationFrame(tick);
  })();

})();
