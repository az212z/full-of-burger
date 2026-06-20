/* ============================================================
   FULL OF BURGER — main.js (vanilla, guarded)
   ============================================================ */
(function () {
  "use strict";

  var prefersReduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  /* ---------- current year ---------- */
  var yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- sticky nav shrink ---------- */
  var nav = $("#nav");
  function onScroll() {
    if (!nav) return;
    if (window.scrollY > 24) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- full-screen mobile menu ---------- */
  var burger = $("#burger");
  var menu = $("#mobileMenu");
  var menuClose = $("#menuClose");

  function openMenu() {
    if (!menu) return;
    menu.classList.add("open");
    if (burger) burger.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    var first = $("nav a", menu);
    if (first) first.focus();
  }
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("open");
    if (burger) burger.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
    if (burger) burger.focus();
  }
  if (burger) burger.addEventListener("click", openMenu);
  if (menuClose) menuClose.addEventListener("click", closeMenu);
  if (menu) {
    $all("nav a", menu).forEach(function (a) {
      a.addEventListener("click", closeMenu);
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu && menu.classList.contains("open")) closeMenu();
  });

  /* ---------- scroll-reveal (IntersectionObserver + fallback) ---------- */
  var reveals = $all(".reveal");
  if ("IntersectionObserver" in window && !prefersReduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    // fallback: show everything
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- SIGNATURE: burger-stack assembly ---------- */
  var stage = $("#stackStage");
  function buildBurger() { if (stage) stage.classList.add("is-built"); }
  function resetBurger() { if (stage) stage.classList.remove("is-built"); }

  if (stage) {
    if (prefersReduced) {
      // CSS reduced-motion already forces final state; mark built for consistency
      buildBurger();
    } else {
      // initial build shortly after load
      window.setTimeout(buildBurger, 320);

      // replay subtly when hero re-enters view
      if ("IntersectionObserver" in window) {
        var heroIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) {
              // re-trigger only if it was reset (left view earlier)
              if (!stage.classList.contains("is-built")) {
                window.setTimeout(buildBurger, 120);
              }
            } else {
              // fully out of view -> reset so it can replay on return
              if (en.intersectionRatio === 0) resetBurger();
            }
          });
        }, { threshold: [0, 0.4] });
        heroIO.observe(stage);
      }
    }
  }

  /* ---------- gallery lightbox (lightbox-lite) ---------- */
  var grid = $("#gallery-grid");
  var lb = null;
  function ensureLightbox() {
    if (lb) return lb;
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "عرض الصورة");
    lb.innerHTML =
      '<button class="lightbox__close" aria-label="إغلاق الصورة">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>' +
      '</button><img alt="" />';
    document.body.appendChild(lb);
    lb.addEventListener("click", function (e) {
      if (e.target === lb || e.target.closest(".lightbox__close")) closeLightbox();
    });
    return lb;
  }
  function openLightbox(src, alt) {
    var box = ensureLightbox();
    var img = $("img", box);
    img.src = src; img.alt = alt || "";
    box.classList.add("open");
    document.body.style.overflow = "hidden";
    $(".lightbox__close", box).focus();
  }
  function closeLightbox() {
    if (!lb) return;
    lb.classList.remove("open");
    document.body.style.overflow = "";
  }
  if (grid) {
    grid.addEventListener("click", function (e) {
      var btn = e.target.closest(".gallery__item");
      if (!btn) return;
      var full = btn.getAttribute("data-full");
      var inner = $("img", btn);
      openLightbox(full, inner ? inner.alt : "");
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lb && lb.classList.contains("open")) closeLightbox();
  });

  /* ---------- reservation / order form (demo) ---------- */
  var form = $("#reserveForm");
  var toast = $("#toast");
  var toastMsg = $("#toastMsg");
  var toastTitle = $("#toastTitle");

  function setErr(id, msg) {
    var el = document.getElementById("err-" + id);
    if (el) el.textContent = msg || "";
    var field = document.getElementById(id);
    if (field) field.setAttribute("aria-invalid", msg ? "true" : "false");
  }

  function validPhone(v) {
    var digits = (v || "").replace(/[^\d]/g, "");
    return digits.length >= 9 && digits.length <= 13;
  }

  function showToast(title, msg) {
    if (!toast) return;
    if (toastTitle && title) toastTitle.textContent = title;
    if (toastMsg) toastMsg.textContent = msg || "";
    toast.classList.add("show");
    window.setTimeout(function () { toast.classList.remove("show"); }, 5000);
  }

  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true;
      var data = {};

      var name = $("#name").value.trim();
      if (name.length < 2) { setErr("name", "اكتب الاسم من فضلك"); ok = false; }
      else { setErr("name", ""); data.name = name; }

      var phone = $("#phone").value.trim();
      if (!validPhone(phone)) { setErr("phone", "أدخل رقم جوال صحيح"); ok = false; }
      else { setErr("phone", ""); data.phone = phone; }

      var guests = $("#guests").value;
      if (!guests) { setErr("guests", "اختر العدد"); ok = false; }
      else { setErr("guests", ""); data.guests = guests; }

      var date = $("#date").value;
      if (!date) { setErr("date", "حدّد التاريخ والوقت"); ok = false; }
      else { setErr("date", ""); data.date = date; }

      if (!ok) {
        var firstErr = $("[aria-invalid='true']", form);
        if (firstErr) firstErr.focus();
        return;
      }

      var kindEl = $("input[name='kind']:checked", form);
      data.kind = kindEl ? kindEl.value : "حجز طاولة";
      data.notes = $("#notes").value.trim();
      data.ts = new Date().toISOString();

      // build a human summary
      var summary =
        data.kind + " — " + data.name +
        " · " + data.guests +
        " · " + data.date.replace("T", " ");

      // localStorage demo
      try {
        var key = "fob_requests";
        var list = JSON.parse(window.localStorage.getItem(key) || "[]");
        list.push(data);
        window.localStorage.setItem(key, JSON.stringify(list));
      } catch (err) { /* storage may be blocked; ignore */ }

      // loading state then success
      var btn = $("#submitBtn");
      if (btn) { btn.disabled = true; btn.style.opacity = "0.7"; }
      window.setTimeout(function () {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        showToast("تم استلام طلبك (عرض تجريبي)", summary);
        form.reset();
      }, 600);
    });
  }

  /* ---------- back to top ---------- */
  var toTop = $("#toTop");
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    });
  }
})();
