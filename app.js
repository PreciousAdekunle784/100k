/* =============================================================
   100K Sales System — sales page + fit check
   -------------------------------------------------------------
   CONFIG — set these three and the whole funnel is live.
   LEAD_ENDPOINT accepts a JSON POST. Works with:
     ConvertKit  https://api.convertkit.com/v3/forms/FORM_ID/subscribe
     Formspree   https://formspree.io/f/YOUR_ID
     Zapier      https://hooks.zapier.com/hooks/catch/ID/KEY/
     Make.com    your custom webhook
   Leave it empty and the funnel still runs end to end; leads are
   kept in window.__leads so you can test before wiring anything.
   ============================================================= */
var LEAD_ENDPOINT = "";
var CHECKOUT_URL  = "checkout.html";

(function () {
  "use strict";
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var eur = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  window.__leads = [];

  /* ---------- lead capture ---------- */
  function context() {
    var p = new URLSearchParams(location.search), o = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) {
      if (p.get(k)) o[k] = p.get(k);
    });
    o.referrer = document.referrer || "direct";
    o.page = location.pathname;
    o.submitted_at = new Date().toISOString();
    return o;
  }
  function sendLead(data, done) {
    var body = Object.assign({}, data, context());
    window.__leads.push(body);
    try { sessionStorage.setItem("lead", JSON.stringify(body)); } catch (e) {}
    if (window.dataLayer) window.dataLayer.push({ event: "lead_captured", lead_type: data.type });
    if (!LEAD_ENDPOINT) { console.info("[lead captured — no endpoint set]", body); if (done) done(true); return; }
    fetch(LEAD_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { if (done) done(r.ok); })
      .catch(function (e) { console.warn("Lead post failed", e); if (done) done(false); });
  }
  function validEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim()); }

  /* ---------- reading progress ---------- */
  var prog = document.getElementById("prog"), tick = false;
  var scrollHint = document.querySelector(".scroll-hint");
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    prog.style.width = (h > 0 ? (scrollY / h) * 100 : 0) + "%";
    /* hide scroll indicator after scrolling */
    if (scrollHint) scrollHint.classList.toggle("hidden", scrollY > 100);
    tick = false;
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- hero canvas background ---------- */
  var cvs = document.getElementById("hero-bg");
  if (cvs && !reduce) {
    var ctx = cvs.getContext("2d");
    var dpr = Math.min(devicePixelRatio || 1, 2);
    var W, H, lines = [], lineCount = 28;

    /* subtle colour palette matching the prospectus direction */
    var palette = [
      "rgba(122,46,48,.06)",   /* wine faint */
      "rgba(122,46,48,.04)",
      "rgba(176,131,58,.05)",  /* brass faint */
      "rgba(22,23,26,.04)",    /* ink faint */
      "rgba(22,23,26,.03)",
      "rgba(156,65,67,.04)",   /* wine-hi faint */
    ];

    function seed() {
      W = cvs.clientWidth;
      H = cvs.clientHeight;
      cvs.width = W * dpr;
      cvs.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      lines = [];
      for (var i = 0; i < lineCount; i++) {
        lines.push({
          x: Math.random() * W,
          y: Math.random() * H,
          len: 80 + Math.random() * 220,
          angle: Math.random() * Math.PI * 2,
          speed: 0.08 + Math.random() * 0.18,
          drift: (Math.random() - 0.5) * 0.003,
          width: 0.5 + Math.random() * 1.5,
          color: palette[Math.floor(Math.random() * palette.length)],
          /* control points for gentle curve */
          curve: (Math.random() - 0.5) * 40
        });
      }
    }
    seed();

    var resizeTimer;
    addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(seed, 200);
    });

    function draw() {
      ctx.clearRect(0, 0, W, H);

      /* subtle radial gradient base */
      var grd = ctx.createRadialGradient(W * 0.5, H * 0.35, 0, W * 0.5, H * 0.35, W * 0.7);
      grd.addColorStop(0, "rgba(122,46,48,.025)");
      grd.addColorStop(1, "transparent");
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H);

      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];

        /* move */
        l.x += Math.cos(l.angle) * l.speed;
        l.y += Math.sin(l.angle) * l.speed;
        l.angle += l.drift;

        /* wrap around */
        if (l.x < -l.len) l.x = W + l.len;
        if (l.x > W + l.len) l.x = -l.len;
        if (l.y < -l.len) l.y = H + l.len;
        if (l.y > H + l.len) l.y = -l.len;

        /* draw curved line */
        var x2 = l.x + Math.cos(l.angle) * l.len;
        var y2 = l.y + Math.sin(l.angle) * l.len;
        var cx = (l.x + x2) / 2 + Math.cos(l.angle + Math.PI / 2) * l.curve;
        var cy = (l.y + y2) / 2 + Math.sin(l.angle + Math.PI / 2) * l.curve;

        ctx.beginPath();
        ctx.moveTo(l.x, l.y);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.width;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      /* floating dots / nodes */
      for (var j = 0; j < lines.length; j += 3) {
        var d = lines[j];
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.5 + Math.sin(Date.now() * 0.001 + j) * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(122,46,48,.07)";
        ctx.fill();
      }

      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }

  /* ---------- reveal on scroll ---------- */
  var targets = document.querySelectorAll(".band > .wrap, .band > .narrow");
  targets.forEach(function (el) { el.classList.add("rv"); });
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    targets.forEach(function (el) { io.observe(el); });

    /* stagger children: quotes, levers, modules, footer */
    var staggerItems = document.querySelectorAll(".quotes figure, .levers li, .mods article");
    var ioStagger = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          /* stagger delay based on sibling position */
          var siblings = e.target.parentNode.children;
          var idx = Array.prototype.indexOf.call(siblings, e.target);
          e.target.style.transitionDelay = (idx * .1) + "s";
          e.target.classList.add("in");
          ioStagger.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    staggerItems.forEach(function (el) { ioStagger.observe(el); });

    /* footer entrance */
    var footer = document.querySelector("footer");
    if (footer) {
      var ioFoot = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { footer.classList.add("in"); ioFoot.unobserve(footer); }
      }, { threshold: 0.1 });
      ioFoot.observe(footer);
    }
  } else {
    targets.forEach(function (el) { el.classList.add("in"); });
    document.querySelectorAll(".quotes figure, .levers li, .mods article").forEach(function (el) { el.classList.add("in"); });
    var footer = document.querySelector("footer");
    if (footer) footer.classList.add("in");
  }

  /* ---------- sticky bar ---------- */
  var sticky = document.getElementById("sticky"), fit = document.getElementById("fit");
  if ("IntersectionObserver" in window) {
    var past = false, atFit = false;
    function sync() { sticky.classList.toggle("show", past && !atFit); }
    new IntersectionObserver(function (e) { past = !e[0].isIntersecting; sync(); }, { threshold: 0 })
      .observe(document.querySelector(".band"));
    new IntersectionObserver(function (e) { atFit = e[0].isIntersecting; sync(); }, { threshold: 0.1 })
      .observe(fit);
  }

  /* ---------- video modal ---------- */
  var vm = document.getElementById("vmodal"), lastFocus = null;
  function openVideo() { lastFocus = document.activeElement; vm.classList.add("open"); document.getElementById("vclose").focus(); document.body.style.overflow = "hidden"; }
  function closeVideo() { vm.classList.remove("open"); document.body.style.overflow = ""; if (lastFocus) lastFocus.focus(); }
  document.querySelectorAll("[data-video]").forEach(function (el) {
    el.addEventListener("click", openVideo);
    el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openVideo(); } });
  });
  document.getElementById("vclose").addEventListener("click", closeVideo);
  vm.addEventListener("click", function (e) { if (e.target === vm) closeVideo(); });

  /* =============================================================
     FIT CHECK
     ============================================================= */
  var quiz = document.getElementById("quiz");
  var answers = {}, order = ["1", "2", "3", "4", "5", "6"], trail = [];
  var steps = quiz.querySelectorAll(".step"), qbar = document.getElementById("qbar");
  var qPrice = document.getElementById("q-price"), qClients = document.getElementById("q-clients");

  function show(key) {
    steps.forEach(function (s) { s.classList.toggle("on", s.dataset.step === key); });
    var pos = order.indexOf(key);
    var pct = pos === -1 ? 100 : (pos / order.length) * 100;
    qbar.style.width = pct + "%";
    quiz.querySelector(".qtrack").setAttribute("aria-valuenow", Math.round(pct));
    quiz.scrollTop = 0;
  }
  function go(key) { trail.push(quiz.querySelector(".step.on").dataset.step); show(key); }
  function openQuiz() {
    quiz.classList.add("open"); document.body.style.overflow = "hidden";
    trail = []; show("1");
    if (window.dataLayer) window.dataLayer.push({ event: "fit_check_started" });
  }
  function closeQuiz() { quiz.classList.remove("open"); document.body.style.overflow = ""; }

  document.querySelectorAll("[data-quiz]").forEach(function (b) { b.addEventListener("click", openQuiz); });
  document.getElementById("qclose").addEventListener("click", closeQuiz);
  addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (quiz.classList.contains("open")) closeQuiz();
    else if (vm.classList.contains("open")) closeVideo();
  });
  quiz.querySelectorAll("[data-back]").forEach(function (b) {
    b.addEventListener("click", function () { var p = trail.pop(); if (p) show(p); });
  });

  quiz.querySelectorAll(".opt").forEach(function (o) {
    o.addEventListener("click", function () {
      answers[o.dataset.q] = o.dataset.v;
      o.parentNode.querySelectorAll(".opt").forEach(function (x) { x.classList.remove("sel"); });
      o.classList.add("sel");
      var cur = quiz.querySelector(".step.on").dataset.step;
      setTimeout(function () {
        var noOffer = answers.offer_type === "none", noRevenue = answers.stage === "prerevenue";
        if ((noOffer && cur === "1") || (noRevenue && cur === "2")) {
          document.getElementById("dq-reason").textContent = noOffer
            ? "This system repositions an offer that already exists. You've told us you don't have one yet, so there's nothing for it to work on — it would sit in your account making you feel behind."
            : "Everything here assumes at least one person has already paid you for this work. Until that has happened you'd be learning to reprice something the market hasn't priced once.";
          go("dq");
        } else {
          go(order[order.indexOf(cur) + 1] || "6");
        }
      }, 140);
    });
  });

  function syncSliders() {
    document.getElementById("q-price-o").textContent = eur.format(+qPrice.value);
    document.getElementById("q-clients-o").textContent = qClients.value;
    answers.price = +qPrice.value;
    answers.clients = +qClients.value;
  }
  [qPrice, qClients].forEach(function (i) { i.addEventListener("input", syncSliders); });
  syncSliders();
  quiz.querySelector("[data-next]").addEventListener("click", function () { syncSliders(); go("4"); });

  var qform = document.getElementById("qform");
  qform.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = document.getElementById("q-name"), email = document.getElementById("q-email");
    var badName = !name.value.trim(), badMail = !validEmail(email.value);
    name.classList.toggle("bad", badName);
    email.classList.toggle("bad", badMail);
    document.getElementById("q-err").classList.toggle("on", badName || badMail);
    if (badName || badMail) return;

    var mult = answers.stage === "over3k" ? 3 : answers.stage === "1to3k" ? 4 : 5;
    var now = (answers.price || 500) * (answers.clients || 4) * 12;
    var gap = now * mult - now;
    Object.assign(answers, {
      name: name.value.trim(), email: email.value.trim(),
      consent: document.getElementById("q-consent").checked,
      annual_now: now, gap: gap, multiple: mult, type: "fit_check"
    });

    var btn = document.getElementById("q-submit");
    btn.disabled = true; btn.textContent = "Working it out…";
    sendLead(answers, function () {
      btn.disabled = false; btn.textContent = "Show me the result →";
      renderResult(gap, mult);
      go("result");
      if (window.dataLayer) window.dataLayer.push({ event: "fit_check_completed", gap: gap });
    });
  });

  function renderResult(gap, mult) {
    document.getElementById("r-gap").textContent = eur.format(gap);
    document.getElementById("r-note").textContent =
      "Per year, at a " + mult + "× reposition — with the same number of conversations you're already having.";
    document.getElementById("r-email").textContent = answers.email;
    document.getElementById("r-head").textContent = answers.name ? answers.name + ", here's your number." : "Here's your number.";

    var start = { volume: "Module two — The Room Before The Room",
                  silence: "Module three — The Quiet Close",
                  underprice: "Module one — The Worth Frame",
                  avoid: "Module one, then module five" }[answers.bottleneck] || "Module one — The Worth Frame";
    document.getElementById("r-module").textContent = start;

    if (answers.timing === "later") {
      document.getElementById("r-verdict").innerHTML =
        "This fits your business — but you've told us you can't get in front of anyone for a month or more, " +
        "so buy it when you can use it. Nothing here works from reading alone. If you'd rather start now, " +
        "begin with <b>" + start + "</b> and treat the next four weeks as preparation.";
    }
    setCheckoutLink();
  }

  function setCheckoutLink() {
    var plan = quiz.querySelector('input[name="rplan"]:checked').value;
    var q = new URLSearchParams({ plan: plan, email: answers.email || "", name: answers.name || "" });
    document.getElementById("r-checkout").href = CHECKOUT_URL + "?" + q.toString();
  }

  quiz.querySelectorAll(".plan").forEach(function (p) {
    p.addEventListener("click", function () {
      quiz.querySelectorAll(".plan").forEach(function (x) { x.classList.remove("sel"); });
      p.classList.add("sel");
      p.querySelector("input").checked = true;
      var split = p.querySelector("input").value === "split";
      document.getElementById("r-price").textContent = split ? "3 × €149" : "€399";
      setCheckoutLink();
    });
  });

  var dqform = document.getElementById("dqform");
  dqform.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = document.getElementById("dq-email");
    if (!validEmail(v.value)) { v.classList.add("bad"); document.getElementById("dq-err").classList.add("on"); return; }
    v.classList.remove("bad"); document.getElementById("dq-err").classList.remove("on");
    sendLead(Object.assign({}, answers, { email: v.value.trim(), type: "worksheet" }), function () {
      dqform.style.display = "none";
      document.getElementById("dq-ok").classList.add("on");
    });
  });

  document.getElementById("yr").textContent = new Date().getFullYear();
})();
