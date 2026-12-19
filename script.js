/* =============================================================
   Moro Dental Clinic — script.js
   Modules: config · services · header · mobileMenu · reveal ·
   counters · faq · compareSlider · carousel · lightbox ·
   bookingForm · hours/openNow · floatingCTA · misc
   ============================================================= */
(function () {
  "use strict";

  /* ---------- 0. helpers ---------- */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var smooth = reduceMotion ? "auto" : "smooth";
  var C = window.CLINIC || {};
  /* accept both naming styles used in config.js (UPPER_SNAKE or camelCase) */
  if (!C.whatsapp && C.WHATSAPP_NUMBER) C.whatsapp = C.WHATSAPP_NUMBER;
  if (C.sheetsEndpoint === undefined && C.SHEETS_ENDPOINT !== undefined) C.sheetsEndpoint = C.SHEETS_ENDPOINT;
  if (!C.nameAr && C.CLINIC_NAME) C.nameAr = C.CLINIC_NAME;
  if (!C.defaultWaMessage && C.DEFAULT_WA_MESSAGE) C.defaultWaMessage = C.DEFAULT_WA_MESSAGE;
  var WA = C.whatsapp || "201226761815";

  function waLink(text) {
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent(text || C.defaultWaMessage || "");
  }
  function scrollToEl(el) {
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.pageYOffset - 84;
    window.scrollTo({ top: top, behavior: smooth });
  }

  /* ---------- 1. services (from config.js) ---------- */
  function renderServices() {
    var grid = $("#svcGrid");
    var select = $("#f-service");
    if (grid && Array.isArray(C.services)) {
      grid.innerHTML = C.services.map(function (s, i) {
        return '' +
          '<article class="card" data-reveal style="--d:' + Math.min(i, 5) * 80 + 'ms">' +
            '<span class="card__icon"><svg aria-hidden="true" focusable="false"><use href="#i-' + s.icon + '"/></svg></span>' +
            '<h3>' + s.title + '</h3>' +
            '<p>' + s.desc + '</p>' +
            '<a class="link-arrow" href="#contact" data-service="' + s.id + '">احجز الخدمة' +
              '<svg aria-hidden="true" focusable="false"><use href="#i-arrow"/></svg></a>' +
          '</article>';
      }).join("");
    }
    if (select && Array.isArray(C.services)) {
      var opts = C.services.map(function (s) {
        return '<option value="' + s.title + '">' + s.title + "</option>";
      }).join("");
      var other = '<option value="أخرى / استشارة عامة">أخرى / استشارة عامة</option>';
      select.innerHTML = opts + other;
    }
    var extra = $("#extraServices");
    if (extra && C.extraServices) extra.textContent = C.extraServices;

    // "احجز الخدمة" → pre-select the service then scroll to the form
    document.addEventListener("click", function (e) {
      var link = e.target.closest ? e.target.closest("[data-service]") : null;
      if (!link) return;
      var svc = (C.services || []).filter(function (s) { return s.id === link.getAttribute("data-service"); })[0];
      var sel = $("#f-service");
      if (svc && sel) {
        sel.value = svc.title;
        sel.setAttribute("aria-invalid", "false");
      }
      // native anchor scroll handles the rest; nudge focus for keyboard users
      setTimeout(function () {
        var name = $("#f-name");
        if (name) { try { name.focus({ preventScroll: true }); } catch (err) { name.focus(); } }
      }, reduceMotion ? 0 : 650);
    });
  }

  /* ---------- 2. header ---------- */
  function initHeader() {
    var header = $("#siteHeader");
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.pageYOffset > 10);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 3. active nav section ---------- */
  function initActiveNav() {
    if (!("IntersectionObserver" in window)) return;
    var links = $$(".nav__link, .menu__link");
    if (!links.length) return;
    var map = {};
    links.forEach(function (a) {
      var id = (a.getAttribute("href") || "").replace("#", "");
      if (id && !map[id]) map[id] = [];
      if (id) map[id].push(a);
    });
    var sections = Object.keys(map).map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!sections.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        links.forEach(function (a) { a.classList.remove("is-active"); });
        (map[id] || []).forEach(function (a) { a.classList.add("is-active"); });
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---------- 4. mobile menu ---------- */
  function initMobileMenu() {
    var burger = $("#burger"), menu = $("#mobileMenu"), closeBtn = $("#menuClose");
    if (!burger || !menu) return;
    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      menu.hidden = false;
      void menu.offsetHeight; // reflow so the transition runs
      menu.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      var first = $(".menu__link", menu);
      if (first) first.focus();
    }
    function close() {
      menu.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      window.setTimeout(function () { menu.hidden = true; }, reduceMotion ? 0 : 320);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    burger.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", close);
    menu.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest("a") : null;
      if (a) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && menu.classList.contains("is-open")) close();
    });
    // simple focus containment while open
    menu.addEventListener("keydown", function (e) {
      if (e.key !== "Tab" || !menu.classList.contains("is-open")) return;
      var f = $$('a[href], button:not([disabled])', menu).filter(function (el) { return el.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth >= 1024 && menu.classList.contains("is-open")) close();
    });
  }

  /* ---------- 5. reveal on scroll ---------- */
  var revealApi = { observe: function () {} };
  function initReveal() {
    var els = $$("[data-reveal]");
    if (!els.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
    revealApi.observe = function (el) { if (el) io.observe(el); };
  }

  /* ---------- 6. animated counters (kept ready — no numeric claims yet) ---------- */
  function initCounters() {
    var els = $$("[data-count]");
    if (!els.length || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        io.unobserve(el);
        var target = parseFloat(el.getAttribute("data-count")) || 0;
        var suffix = el.getAttribute("data-suffix") || "";
        if (reduceMotion) { el.textContent = target + suffix; return; }
        var start = null, dur = 1600;
        function step(ts) {
          if (start === null) start = ts;
          var p = Math.min((ts - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
          el.textContent = Math.round(target * eased) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 7. FAQ accordion ---------- */
  function initFaq() {
    $$(".faq__q").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var item = btn.closest(".faq__item");
        var open = btn.getAttribute("aria-expanded") === "true";
        // close others
        $$(".faq__item.is-open").forEach(function (other) {
          if (other !== item) {
            other.classList.remove("is-open");
            var b = $(".faq__q", other);
            if (b) b.setAttribute("aria-expanded", "false");
          }
        });
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        if (item) item.classList.toggle("is-open", !open);
      });
    });
  }

  /* ---------- 8. before / after comparison ---------- */
  function initCompare() {
    $$(".ba").forEach(function (ba) {
      var handle = $(".ba__handle", ba);
      if (!handle) return;
      var pos = 50;

      function set(p) {
        pos = Math.max(0, Math.min(100, p));
        ba.style.setProperty("--pos", pos + "%");
        handle.setAttribute("aria-valuenow", Math.round(pos));
        handle.setAttribute("aria-valuetext", Math.round(pos) + "%");
      }
      function fromEvent(e) {
        var r = ba.getBoundingClientRect();
        var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
        set((x / r.width) * 100);
      }
      var dragging = false;
      function down(e) {
        dragging = true;
        fromEvent(e);
        // suppress defaults for the mouse only — native vertical scrolling stays intact on touch
        if (e.type === "mousedown" && e.cancelable) e.preventDefault();
      }
      function move(e) { if (dragging) fromEvent(e); }
      function up() { dragging = false; }

      ba.addEventListener("mousedown", down);
      ba.addEventListener("touchstart", down, { passive: false });
      window.addEventListener("mousemove", move);
      window.addEventListener("touchmove", move, { passive: true });
      window.addEventListener("mouseup", up);
      window.addEventListener("touchend", up);

      handle.addEventListener("keydown", function (e) {
        var step = e.shiftKey ? 10 : 5, handled = true;
        switch (e.key) {
          case "ArrowLeft":  set(pos - step); break;   // physical left = smaller %
          case "ArrowRight": set(pos + step); break;   // physical right = larger %
          case "ArrowUp":    set(pos - step); break;
          case "ArrowDown":  set(pos + step); break;
          case "Home":       set(0); break;
          case "End":        set(100); break;
          default: handled = false;
        }
        if (handled) e.preventDefault();
      });

      set(50);
    });

    // tabs
    var tabs = $$(".ba-tab");
    if (!tabs.length) return;
    function select(tab) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { select(t); });
      t.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowLeft") next = tabs[(i + 1) % tabs.length];   // RTL: left = next
        if (e.key === "ArrowRight") next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next); }
      });
    });
  }

  /* ---------- 9. testimonials carousel (scroll-snap) ---------- */
  function initCarousel() {
    var track = $("#tstTrack");
    if (!track) return;
    var cards = $$(".tst__card", track);
    var dotsWrap = $("#tstDots");
    var prev = $("#tstPrev"), next = $("#tstNext");
    if (cards.length < 2) { if (dotsWrap) dotsWrap.hidden = true; if (prev) prev.hidden = true; if (next) next.hidden = true; return; }

    var dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = cards.map(function (c, i) {
        return '<button class="tst__dot' + (i === 0 ? " is-active" : "") + '" type="button" role="tab" ' +
               'aria-label="الرأي رقم ' + (i + 1) + '" aria-selected="' + (i === 0) + '"></button>';
      }).join("");
      dots = $$(".tst__dot", dotsWrap);
      dots.forEach(function (d, i) { d.addEventListener("click", function () { goTo(i); }); });
    }

    function currentIndex() {
      var r = track.getBoundingClientRect();
      var center = r.left + r.width / 2, best = 0, bestD = Infinity;
      cards.forEach(function (c, i) {
        var cr = c.getBoundingClientRect();
        var d = Math.abs(cr.left + cr.width / 2 - center);
        if (d < bestD) { bestD = d; best = i; }
      });
      return best;
    }
    function goTo(i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      var c = cards[i];
      var left = c.offsetLeft - track.offsetLeft - (track.clientWidth - c.clientWidth) / 2;
      try { track.scrollTo({ left: left, behavior: smooth }); }
      catch (err) { track.scrollLeft = left; }
      sync(i);
    }
    function sync(i) {
      dots.forEach(function (d, k) {
        d.classList.toggle("is-active", k === i);
        d.setAttribute("aria-selected", k === i ? "true" : "false");
      });
    }
    var raf = null;
    track.addEventListener("scroll", function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = null; sync(currentIndex()); });
    }, { passive: true });

    if (next) next.addEventListener("click", function () { goTo(currentIndex() + 1); });
    if (prev) prev.addEventListener("click", function () { goTo(currentIndex() - 1); });
    track.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { e.preventDefault(); goTo(currentIndex() + 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); goTo(currentIndex() - 1); }
    });
  }

  /* ---------- 10. gallery lightbox ---------- */
  function initLightbox() {
    var lb = $("#lightbox"), img = $("#lbImg"), caption = $("#lbCaption"), closeBtn = $("#lbClose");
    var items = $$(".gal__item");
    if (!lb || !img || !items.length) return;
    var idx = 0, lastFocus = null;

    function srcFor(item) {
      var s = item.querySelector("img");
      return s ? s.getAttribute("src").replace("w=700", "w=1400") : "";
    }
    function altFor(item) {
      var s = item.querySelector("img");
      return s ? s.getAttribute("alt") : "";
    }
    function show(i) {
      idx = (i + items.length) % items.length;
      img.src = srcFor(items[idx]);
      img.alt = altFor(items[idx]);
      if (caption) caption.textContent = altFor(items[idx]);
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.hidden = false;
      void lb.offsetHeight;
      lb.classList.add("is-open");
      document.body.style.overflow = "hidden";
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      lb.classList.remove("is-open");
      document.body.style.overflow = "";
      window.setTimeout(function () { lb.hidden = true; img.src = ""; }, reduceMotion ? 0 : 300);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    items.forEach(function (item, i) {
      item.addEventListener("click", function () { open(i); });
    });
    if (closeBtn) closeBtn.addEventListener("click", close);
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx + 1);
      if (e.key === "ArrowRight") show(idx - 1);
      if (e.key === "Tab") { e.preventDefault(); if (closeBtn) closeBtn.focus(); } // focus trap
    });
  }

  /* ---------- 11. booking form ---------- */
  function initBookingForm() {
    var form = $("#bookingForm");
    if (!form) return;
    var btn = $("#submitBtn"), body = $("#formBody"), success = $("#formSuccess"), successWa = $("#successWa");
    var sending = false;

    function setError(input, msgId, msg) {
      var el = $(msgId);
      if (msg) {
        input.setAttribute("aria-invalid", "true");
        if (el) { el.textContent = msg; el.classList.add("is-shown"); }
      } else {
        input.removeAttribute("aria-invalid");
        if (el) { el.textContent = ""; el.classList.remove("is-shown"); }
      }
      return !msg;
    }
    function normalizePhone(v) {
      var s = String(v).replace(/[^\d+]/g, "");
      if (s.indexOf("+20") === 0) s = "0" + s.slice(3);
      else if (s.indexOf("0020") === 0) s = "0" + s.slice(4);
      else if (s.indexOf("20") === 0 && s.length === 12) s = "0" + s.slice(2);
      return s;
    }
    function validate() {
      var name = $("#f-name"), phone = $("#f-phone");
      var ok = true;
      var n = name.value.trim();
      if (!n) ok = setError(name, "#e-name", "من فضلك اكتب اسمك.") && ok;
      else if (n.length < 2) ok = setError(name, "#e-name", "الاسم قصير جدًا، اكتب اسمك بالكامل.") && ok;
      else ok = setError(name, "#e-name", "") && ok;

      var raw = phone.value.trim();
      if (!raw) ok = setError(phone, "#e-phone", "من فضلك اكتب رقم الموبايل.") && ok;
      else if (!/^01[0125][0-9]{8}$/.test(normalizePhone(raw))) {
        ok = setError(phone, "#e-phone", "رقم الموبايل غير صحيح — مثال: 01226761815") && ok;
      } else ok = setError(phone, "#e-phone", "") && ok;

      return ok;
    }

    ["#f-name", "#f-phone"].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener("input", function () {
        if (el.getAttribute("aria-invalid") === "true") validate();
      });
    });

    function postToSheet(payload) {
      var url = C.sheetsEndpoint;
      if (!url) return Promise.resolve();
      var bodyStr = JSON.stringify(payload);
      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyStr
      }).catch(function () {
        return fetch(url, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=UTF-8" },
          body: bodyStr
        }).catch(function () { /* fail silently — WhatsApp still works */ });
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return; // prevent double submit

      var honey = $("#f-honey");
      if (honey && honey.value) return; // honeypot → silently ignore

      if (!validate()) {
        var bad = $('[aria-invalid="true"]', form);
        if (bad) bad.focus();
        return;
      }

      var name = $("#f-name").value.trim();
      var phone = normalizePhone($("#f-phone").value.trim());
      var service = $("#f-service") ? $("#f-service").value : "";
      var date = $("#f-date") ? $("#f-date").value : "";
      var notes = $("#f-notes") ? $("#f-notes").value.trim() : "";

      sending = true;
      btn.disabled = true;
      btn.classList.add("is-submitting");
      btn.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>جارٍ الإرسال…</span>';

      var payload = {
        clinic: C.nameAr || "",
        name: name,
        phone: phone,
        service: service,
        date: date,
        notes: notes,
        page: location.href,
        submittedAt: new Date().toISOString()
      };

      var message =
        "مرحباً " + (C.nameAr || "") + "، أحب أحجز موعد.\n" +
        "الاسم: " + name + "\n" +
        "الموبايل: " + phone + "\n" +
        "الخدمة: " + service +
        (date ? "\nالتاريخ المفضل: " + date : "") +
        (notes ? "\nملاحظات: " + notes : "");

      var url = waLink(message);
      // open a window inside the user-gesture window, fill it after the POST
      var popup = null;
      try { popup = window.open("about:blank", "_blank"); } catch (err) { popup = null; }

      postToSheet(payload).then(function () {
        if (popup && !popup.closed) {
          try { popup.location.href = url; popup.focus(); }
          catch (err2) { popup = null; }
        }
        if (!popup) {
          var a = document.createElement("a");
          a.href = url; a.target = "_blank"; a.rel = "noopener";
          document.body.appendChild(a); a.click(); a.remove();
        }
        if (successWa) successWa.href = url;
        if (body) body.style.display = "none";
        if (success) success.classList.add("is-shown");
        if (success) {
          success.setAttribute("tabindex", "-1");
          try { success.focus({ preventScroll: true }); } catch (err3) { success.focus(); }
        }
      });
    });
  }

  /* ---------- 12. working hours + open-now (Africa/Cairo) ---------- */
  function cairoNow() {
    var fallback = { dow: new Date().getDay(), min: new Date().getHours() * 60 + new Date().getMinutes() };
    try {
      var parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit", weekday: "short", hour12: false
      }).formatToParts(new Date());
      var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      var h = 0, m = 0, d = fallback.dow;
      parts.forEach(function (p) {
        if (p.type === "hour") h = parseInt(p.value, 10) % 24;
        if (p.type === "minute") m = parseInt(p.value, 10);
        if (p.type === "weekday" && map[p.value] !== undefined) d = map[p.value];
      });
      return { dow: d, min: h * 60 + m };
    } catch (err) {
      return fallback;
    }
  }

  function initHours() {
    var list = $("#hoursList");
    var badge = $("#openBadge"), text = $("#openText");
    var hours = C.hours || [];
    var now = cairoNow();

    if (list && hours.length) {
      list.innerHTML = hours.map(function (h) {
        var today = h.dow === now.dow;
        var value = h.closed ? "مغلق" : h.label;
        return '<div class="hours__row' + (today ? " is-today" : "") + (h.closed ? " is-closed" : "") + '">' +
                 '<span>' + h.day + (today ? ' <span class="visually-hidden">(اليوم)</span>' : "") + "</span>" +
                 '<span class="h">' + value + "</span>" +
               "</div>";
      }).join("");
    }

    if (!badge || !text || !hours.length) return;
    var today = hours.filter(function (h) { return h.dow === now.dow; })[0];
    var open = false;
    if (today && !today.closed && typeof today.open === "number") {
      open = now.min >= today.open * 60 && now.min < today.close * 60;
    }
    badge.classList.toggle("status--open", open);
    badge.classList.toggle("status--closed", !open);
    text.textContent = open ? "مفتوح الآن" : "مغلق الآن";
    badge.setAttribute("aria-label", open ? "العيادة مفتوحة الآن" : "العيادة مغلقة الآن");
    // refresh every minute so the badge stays truthful
    window.setInterval(function () {
      var n = cairoNow();
      var t = hours.filter(function (h) { return h.dow === n.dow; })[0];
      var isOpen = !!(t && !t.closed && n.min >= t.open * 60 && n.min < t.close * 60);
      badge.classList.toggle("status--open", isOpen);
      badge.classList.toggle("status--closed", !isOpen);
      text.textContent = isOpen ? "مفتوح الآن" : "مغلق الآن";
    }, 60000);
  }

  /* ---------- 13. floating WhatsApp + tooltip ---------- */
  function initFloatingCTA() {
    var tip = $("#fabTip"), close = $("#fabTipClose");
    if (!tip) return;
    var dismissed = false;
    try { dismissed = sessionStorage.getItem("moroWaTip") === "1"; } catch (e) {}
    if (dismissed) return;
    var timer = window.setTimeout(function () { tip.classList.add("is-shown"); }, 6000);
    if (close) close.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      window.clearTimeout(timer);
      tip.classList.remove("is-shown");
      try { sessionStorage.setItem("moroWaTip", "1"); } catch (err) {}
    });
  }

  /* ---------- 14. scroll to top + misc ---------- */
  function initMisc() {
    var top = $("#toTop");
    if (top) {
      var onScroll = function () { top.classList.toggle("is-shown", window.pageYOffset > 600); };
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      top.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: smooth });
        var logo = $(".header .logo");
        if (logo) logo.focus && logo.focus();
      });
    }

    var year = $("#year");
    if (year) year.textContent = String(new Date().getFullYear());

    var credit = $("#devCredit");
    if (credit && C.developer) { credit.textContent = "تصميم وتطوير: " + C.developer; credit.hidden = false; }

    // smooth in-page navigation with sticky-header offset (for browsers w/o scroll-padding)
    document.addEventListener("click", function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      if (a.classList.contains("skip-link")) return; // let the browser move focus natively
      var target = document.getElementById(id.slice(1));
      if (!target) return;
      e.preventDefault();
      scrollToEl(target);
      try { history.replaceState(null, "", id); } catch (err) { /* file:// safety */ }
    });
  }

  /* ---------- boot (every module fails independently & gracefully) ---------- */
  function safe(fn, fallback) {
    try { fn(); } catch (err) {
      if (fallback) { try { fallback(); } catch (e2) {} }
      if (window.console && console.warn) console.warn("[Moro]", fn.name, err);
    }
  }
  function revealAll() {
    $$("[data-reveal]").forEach(function (el) { el.classList.add("is-visible"); });
  }
  function init() {
    safe(renderServices);
    safe(initHeader);
    safe(initMobileMenu);
    safe(initReveal, revealAll);          // never leave content invisible
    safe(initCounters);
    safe(initFaq);
    safe(initCompare);
    safe(initCarousel);
    safe(initLightbox);
    safe(initBookingForm);
    safe(initHours);
    safe(initFloatingCTA);
    safe(initMisc);
    safe(initActiveNav);
    // safety net: anything still hidden but already on screen gets shown
    window.setTimeout(function () {
      $$("[data-reveal]:not(.is-visible)").forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-visible");
      });
    }, 1800);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
