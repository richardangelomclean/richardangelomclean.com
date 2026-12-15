/* ==========================================================================
   richardangelomclean.com, v2.0 (Dec 2026)
   One script for the whole page:
   - nav (phone menu, scrolled state)
   - paged lists (Select Projects, How I Think): pages of 6 / 4 on larger
     screens, one-card swipe rows on phones
   - project clips that play silently on hover (desktop, fine pointer only)
   - video case studies, one at a time
   - the full-screen view that projects, case studies, books and the reel share
   Content comes from data/projects.json and data/influences.json; the three
   case studies are listed below, as they were in the old js/case-studies.js.
   ========================================================================== */
(function () {
  "use strict";

  var phone = window.matchMedia("(max-width: 767px)");
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  // *text* in the data files becomes italic, as on the old site
  function inline(s) { return esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>"); }
  function paras(text) {
    return String(text || "").split("\n\n").map(function (p) { return "<p>" + inline(p.trim()) + "</p>"; }).join("");
  }
  function firstPara(text) { return String(text || "").split("\n\n")[0]; }

  var ICON_LEFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- Previous / Next control (one look everywhere) ----------
  // Sits in the section header: Previous, the counter, Next (desktop shows the counter first).
  function Pager(el, label, onStep) {
    el.insertAdjacentHTML("afterbegin", '<button class="btn" type="button" data-dir="-1" aria-label="Previous ' + label + '">' + ICON_LEFT + "<span>Previous</span></button>");
    el.insertAdjacentHTML("beforeend", '<button class="btn" type="button" data-dir="1" aria-label="Next ' + label + '"><span>Next</span>' + ICON_RIGHT + "</button>");
    var prev = el.querySelector('[data-dir="-1"]'), next = el.querySelector('[data-dir="1"]');
    var atEnd = null;
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-dir]");
      if (!b || b.disabled) return;
      // On the last page, Next becomes "Back to the start" instead of going dark.
      if (b === next && atEnd) onStep(0, true); else onStep(Number(b.getAttribute("data-dir")));
    });
    return function update(current, total) {
      prev.disabled = current <= 0;
      next.disabled = total < 2;
      var end = total > 1 && current >= total - 1;
      if (end === atEnd) return;
      atEnd = end;
      next.innerHTML = end ? ICON_BACK + "<span>Back to the start</span>" : "<span>Next</span>" + ICON_RIGHT;
      next.setAttribute("aria-label", end ? "Back to the first " + label : "Next " + label);
      next.classList.toggle("btn--restart", end);
    };
  }

  // ---------- paged list: pages on larger screens, swipe row on phones ----------
  function PagedList(opts) {
    var list = opts.list, perPage = opts.perPage, items = opts.items, counter = opts.counter;
    var page = 0, index = 0;
    list.innerHTML = items.map(function (it, i) { return "<li>" + opts.renderItem(it, i) + "</li>"; }).join("");
    var lis = Array.prototype.slice.call(list.children);
    var pages = Math.ceil(items.length / perPage);

    // When the last page has an open slot, that slot offers a way back to the first page.
    var endSlot = null;
    if (opts.endCard && items.length % perPage !== 0) {
      endSlot = document.createElement("li");
      endSlot.className = "end-slot";
      endSlot.innerHTML = '<button class="endcard" type="button">' + ICON_BACK + "<span>Back to the start</span></button>";
      list.appendChild(endSlot);
      endSlot.querySelector("button").addEventListener("click", function () {
        page = 0; render();
        var first = list.querySelector("li:not([hidden]) button");
        if (first) first.focus({ preventScroll: true });
        var top = opts.section.getBoundingClientRect().top;
        if (top < 0) opts.section.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
      });
    }

    var update = Pager(opts.pager, opts.noun, function (dir, toStart) {
      if (phone.matches) {
        index = toStart ? 0 : Math.max(0, Math.min(items.length - 1, index + dir));
        var target = lis[index];
        list.scrollTo({ left: target.offsetLeft - list.offsetLeft, behavior: calm.matches ? "auto" : "smooth" });
      } else {
        page = toStart ? 0 : Math.max(0, Math.min(pages - 1, page + dir));
        render();
        var top = opts.section.getBoundingClientRect().top;
        if (top < 0) opts.section.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" });
      }
    });

    function render() {
      if (phone.matches) {
        lis.forEach(function (li) { li.hidden = false; });
        if (endSlot) endSlot.hidden = true;
        counter.textContent = (index + 1) + " of " + items.length;
        update(index, items.length);
      } else {
        var start = page * perPage, end = Math.min(items.length, start + perPage);
        lis.forEach(function (li, i) { li.hidden = i < start || i >= end; });
        if (endSlot) endSlot.hidden = page !== pages - 1;
        counter.textContent = (start + 1) + "–" + end + " of " + items.length;
        update(page, pages);
      }
    }

    var ticking = false;
    list.addEventListener("scroll", function () {
      if (!phone.matches || ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var step = lis.length > 1 ? lis[1].offsetLeft - lis[0].offsetLeft : 1;
        var i = Math.round(list.scrollLeft / step);
        if (list.scrollLeft + list.clientWidth >= list.scrollWidth - 4) i = items.length - 1;
        if (i !== index) { index = i; render(); }
      });
    }, { passive: true });

    // Keep the section the same height on every page (even the last, shorter one),
    // so nothing below it moves when you page through.
    function lockHeight() {
      list.style.minHeight = "";
      if (phone.matches) return;
      var keep = page, tallest = 0;
      for (var p = 0; p < pages; p++) {
        lis.forEach(function (li, i) { li.hidden = i < p * perPage || i >= (p + 1) * perPage; });
        tallest = Math.max(tallest, list.offsetHeight);
      }
      page = keep; render();
      list.style.minHeight = tallest + "px";
    }
    var resizeTimer;
    window.addEventListener("resize", function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(lockHeight, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(lockHeight);

    phone.addEventListener("change", function () { index = 0; list.scrollLeft = 0; render(); lockHeight(); });
    render();
    lockHeight();
  }

  // ---------- full-screen view ----------
  var viewer = document.getElementById("viewer");
  var vMedia = document.getElementById("viewer-media");
  var vDetails = document.getElementById("viewer-details");
  var vCounter = document.getElementById("viewer-counter");
  var vSet = null, vIndex = 0, vReturn = null;

  function viewerShow() {
    var item = vSet.items[vIndex];
    var out = vSet.render(item);
    vMedia.className = "viewer__media" + (out.mediaClass ? " " + out.mediaClass : "");
    vMedia.innerHTML = out.media;
    vDetails.innerHTML = out.details;
    vCounter.textContent = vSet.items.length > 1 ? vSet.noun + " " + (vIndex + 1) + " of " + vSet.items.length : vSet.noun;
    viewer.querySelectorAll("[data-step]").forEach(function (b) {
      var dir = Number(b.getAttribute("data-step"));
      b.disabled = vSet.items.length < 2 || (dir < 0 ? vIndex === 0 : vIndex === vSet.items.length - 1);
      b.hidden = vSet.items.length < 2;
    });
    if (out.after) out.after(vMedia);
    viewer.scrollTop = 0;
  }
  function viewerOpen(set, index, opener) {
    vSet = set; vIndex = index; vReturn = opener || document.activeElement;
    viewerShow();
    if (!viewer.open) {
      viewer.showModal();
      document.documentElement.style.overflow = "hidden";
    }
  }
  function viewerStep(dir) {
    if (!vSet) return;
    var n = vIndex + dir;
    if (n < 0 || n >= vSet.items.length) return;
    vIndex = n; viewerShow();
  }
  viewer.addEventListener("click", function (e) {
    var b = e.target.closest("[data-step]");
    if (b) viewerStep(Number(b.getAttribute("data-step")));
  });
  document.getElementById("viewer-close").addEventListener("click", function () { viewer.close(); });
  viewer.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") viewerStep(-1);
    if (e.key === "ArrowRight") viewerStep(1);
  });
  viewer.addEventListener("close", function () {
    vMedia.innerHTML = "";           // stops any playing video
    document.documentElement.style.overflow = "";
    if (vReturn && vReturn.focus) vReturn.focus();
  });

  function detailsHtml(role, title, sub, body) {
    return '<div><p class="label label--role">' + esc(role || "") + '</p>' +
      '<h2 class="viewer__title" id="viewer-title">' + esc(title) + "</h2>" +
      (sub ? '<p class="small">' + inline(sub) + "</p>" : "") + "</div>" +
      '<div class="viewer__body">' + body + "</div>";
  }

  // ---------- nav ----------
  var nav = document.getElementById("top-nav");
  var toggle = nav.querySelector(".nav__toggle");
  toggle.addEventListener("click", function () {
    var open = !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  nav.querySelector(".nav__links").addEventListener("click", function (e) {
    if (e.target.closest("a")) { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Open menu"); }
  });
  window.addEventListener("scroll", function () { nav.classList.toggle("is-scrolled", window.scrollY > 8); }, { passive: true });

  // ---------- reel ----------
  document.getElementById("reel-button").addEventListener("click", function (e) {
    viewerOpen({
      noun: "Reel",
      items: [{}],
      render: function () {
        return {
          media: '<iframe src="https://player.vimeo.com/video/1181382845?autoplay=1&title=0&byline=0&portrait=0" title="Richard Angelo McLean reel" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>',
          details: detailsHtml("Reel", "Live Multi-Camera Production", "", "<p>I help production teams engineer and execute multi-camera live streams.</p>")
        };
      }
    }, 0, e.currentTarget);
  });

  // ---------- Select Projects ----------
  function posterFor(p) {
    if (!p.media) return "";
    if (p.media.type !== "video") return p.media.src;
    var file = p.media.src.split("/").pop().replace(/\.[^.]+$/, "");
    return "assets/projects/posters/" + file + ".jpg";
  }
  function initProjects(data) {
    var projects = (data && data.projects) || [];
    if (!projects.length) return;
    var list = document.getElementById("projects-list");
    var projectSet = {
      noun: "Project",
      items: projects,
      render: function (p) {
        var m = p.media || {};
        var media = m.type === "video"
          ? '<video src="' + esc(m.src) + '" poster="' + esc(posterFor(p)) + '" muted autoplay loop playsinline disablepictureinpicture aria-label="' + esc(m.alt || "") + '"></video>'
          : '<img src="' + esc(m.src) + '" alt="' + esc(m.alt || "") + '" />';
        return { media: media, details: detailsHtml(p.role, p.brand, p.subtitle, paras(p.description)) };
      }
    };
    PagedList({
      list: list, items: projects, perPage: 6, noun: "projects", endCard: true,
      counter: document.getElementById("projects-counter"),
      pager: document.getElementById("projects-pager"),
      section: document.getElementById("work"),
      renderItem: function (p, i) {
        return '<button class="card" type="button" data-i="' + i + '">' +
          '<span class="card__media"><img src="' + esc(posterFor(p)) + '" alt="' + esc((p.media && p.media.alt) || "") + '" loading="lazy" /></span>' +
          '<span class="card__meta"><span class="label card__role">' + esc(p.role) + "</span>" +
          '<span class="item-title">' + esc(p.brand) + "</span>" +
          (p.subtitle ? '<span class="small">' + inline(p.subtitle) + "</span>" : "") + "</span></button>";
      }
    });
    list.addEventListener("click", function (e) {
      var c = e.target.closest(".card");
      if (c) viewerOpen(projectSet, Number(c.getAttribute("data-i")), c);
    });
    // The clips are silent loops, picked for how they look. They play muted,
    // with no player controls: on hover (desktop), or when a card is in view (phone swipe row).
    function startClip(c) {
      var p = projects[Number(c.getAttribute("data-i"))];
      if (!p.media || p.media.type !== "video" || calm.matches) return;
      var box = c.querySelector(".card__media"), v = box.querySelector("video");
      if (!v) {
        v = document.createElement("video");
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = "none"; v.src = p.media.src;
        v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
        v.addEventListener("playing", function () { v.classList.add("is-playing"); });
        box.appendChild(v);
      }
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    function stopClip(c) {
      var v = c.querySelector("video"); if (v) { v.pause(); v.classList.remove("is-playing"); }
    }
    list.addEventListener("mouseover", function (e) {
      if (!canHover.matches) return;
      var c = e.target.closest(".card"); if (c) startClip(c);
    });
    list.addEventListener("mouseout", function (e) {
      var c = e.target.closest(".card"); if (!c || c.contains(e.relatedTarget)) return;
      stopClip(c);
    });
    // phone: the card that's mostly in view loops, the rest pause
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var c = en.target;
          if (phone.matches && en.intersectionRatio >= 0.6) startClip(c); else if (phone.matches) stopClip(c);
        });
      }, { threshold: [0, 0.6] });
      list.querySelectorAll(".card").forEach(function (c) { io.observe(c); });
      phone.addEventListener("change", function () { if (!phone.matches) list.querySelectorAll(".card").forEach(stopClip); });
    }
  }
  fetch("data/projects.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(initProjects)
    .catch(function () {
      window.__loadProjects = initProjects;  // file:// fallback
      var s = document.createElement("script"); s.src = "data/projects.js"; document.head.appendChild(s);
    });

  // ---------- Video Case Studies ----------
  var caseStudies = [
    {
      brand: "ChefSteps", subtitle: "ChefSteps Live!", role: "Director & Technical Producer", wistiaId: "el33xa3vk4",
      description: "I directed and produced six live cooking classes for ChefSteps, a YouTube channel with over a million subscribers, designed to encourage viewers of their free content to sign up for the exclusive Studio Pass membership.\n\nWe highlighted the benefits of membership by inviting select Studio Pass members to appear on camera, adding exclusivity and sparking curiosity. Each class, covering everything from Thanksgiving turkey to Valentine's chocolate steak, featured interactive polls and responses to questions via live chat, allowing viewers to influence the sessions."
    },
    {
      brand: "Crate & Barrel", subtitle: "Live from CrateKitchen", role: "Director & Technical Producer", wistiaId: "ieeupkf6mj",
      description: "At CrateKitchen in Northbrook, IL, I directed and produced nine live sessions: three cooking classes and six espresso classes.\n\nWe collaborated with renowned chefs and baristas, including Carolina Gellen, Top Chef's Nini Nguyen, and 2020 US Barista Champion Andrea Allen. These experts shared invaluable tips and tricks while showcasing Crate & Barrel's most popular products.\n\nWhile most of the audience watched on YouTube, we offered a VIP exclusive experience in Zoom for select community members. These Zoom attendees could interact directly with the chefs and baristas and get feedback as they followed along at home. At the end of each class, we held a product giveaway specifically for the Zoom audience."
    },
    {
      brand: "Williams-Sonoma", subtitle: "Coffee Classes", role: "Director & Technical Producer", wistiaId: "budrolpwia",
      description: "I directed and produced 12 interactive coffee classes for Williams-Sonoma, designed for new espresso machine owners, turning their kitchens into a collaborative learning experience.\n\nLed by 2019 US Barista Champion Sam Spillman, the classes covered everything from grinding beans to latte art. Participants didn't just get a lecture about coffee techniques; they actively shared their creations and received live feedback from Sam in real time through a custom Zoom integration, fostering an interactive and supportive environment."
    }
  ];
  function wistia(id) {
    if (!document.querySelector('script[src*="' + id + '"]')) {
      var s = document.createElement("script"); s.src = "https://fast.wistia.com/embed/" + id + ".js"; s.async = true; s.type = "module";
      document.head.appendChild(s);
    }
    return '<wistia-player media-id="' + esc(id) + '" aspect="1.7777777777777777"></wistia-player>';
  }
  (function initCases() {
    var current = 0;
    var el = {
      video: document.getElementById("case-video"), role: document.getElementById("case-role"),
      brand: document.getElementById("case-brand"), show: document.getElementById("case-show"),
      preview: document.getElementById("case-preview"), counter: document.getElementById("case-counter")
    };
    var caseSet = {
      noun: "Case study", items: caseStudies,
      render: function (c) { return { media: wistia(c.wistiaId), details: detailsHtml(c.role, c.brand, c.subtitle, paras(c.description)) }; }
    };
    var update = Pager(document.getElementById("case-pager"), "case study", function (dir, toStart) {
      current = toStart ? 0 : Math.max(0, Math.min(caseStudies.length - 1, current + dir)); render();
    });
    function render() {
      var c = caseStudies[current];
      el.video.innerHTML = wistia(c.wistiaId);
      el.role.textContent = c.role; el.brand.textContent = c.brand; el.show.textContent = c.subtitle;
      el.preview.textContent = firstPara(c.description);
      el.counter.textContent = (current + 1) + " of " + caseStudies.length;
      update(current, caseStudies.length);
    }
    document.getElementById("case-more").addEventListener("click", function (e) { viewerOpen(caseSet, current, e.currentTarget); });
    render();
  })();

  // ---------- How I Think ----------
  fetch("data/influences.json", { cache: "no-cache" })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      var books = (data && data.books) || [];
      if (!books.length) return;
      var list = document.getElementById("books-list");
      var bookSet = {
        noun: "Book", items: books,
        render: function (b) {
          return {
            mediaClass: "viewer__media--book",
            media: '<img src="' + esc(b.cover) + '" alt="Cover of ' + esc(b.title) + '" />',
            details: detailsHtml(b.author, b.title, "", paras(b.description))
          };
        }
      };
      PagedList({
        list: list, items: books, perPage: 4, noun: "books",
        counter: document.getElementById("books-counter"),
        pager: document.getElementById("books-pager"),
        section: document.getElementById("influences"),
        renderItem: function (b, i) {
          return '<button class="book" type="button" data-i="' + i + '">' +
            '<span class="book__well" style="--cover:url(&quot;' + esc(encodeURI("/" + b.cover.replace(/^\//, ""))) + '&quot;)"><img src="' + esc(b.cover) + '" alt="Cover of ' + esc(b.title) + '" loading="lazy" /></span>' +
            '<span class="book__text"><span class="book__title">' + esc(b.title) + '</span><span class="small">' + esc(b.author) + "</span>" +
            '<span class="text-link book__link">What I learned' + ICON_OPEN + "</span></span></button>";
        }
      });
      list.addEventListener("click", function (e) {
        var b = e.target.closest(".book");
        if (b) viewerOpen(bookSet, Number(b.getAttribute("data-i")), b);
      });
    })
    .catch(function () {});
})();
