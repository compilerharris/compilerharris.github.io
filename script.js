(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.__hsBooted = true;

  var loader = document.querySelector("[data-loader]");
  var loaderCount = document.querySelector("[data-loader-count]");

  function finishLoader() {
    try {
      sessionStorage.setItem("hs-loader", "1");
    } catch (err) {
      /* storage can be blocked; the page still works */
    }
    root.classList.remove("is-loading");
    if (loader) loader.setAttribute("hidden", "");
    document.querySelectorAll(".hero [data-letters]").forEach(function (node) {
      node.classList.add("is-in");
    });
  }

  function runLoader() {
    if (!root.classList.contains("is-loading") || !loader) {
      finishLoader();
      return;
    }

    var start = performance.now();
    var duration = 1100;

    function tick(now) {
      var progress = Math.min(1, (now - start) / duration);
      var value = Math.round(progress * 100);
      if (loaderCount) {
        loaderCount.textContent = String(value).padStart(3, "0");
      }
      if (progress < 1) {
        requestAnimationFrame(tick);
        return;
      }
      loader.classList.add("is-leaving");
      window.setTimeout(finishLoader, 700);
    }

    requestAnimationFrame(tick);
  }

  function splitLetters(root) {
    var label = (root.getAttribute("aria-label") || root.textContent || "").replace(/\s+/g, " ").trim();
    if (label) root.setAttribute("aria-label", label);
    var index = 0;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.textContent;
      if (!text || !/\S/.test(text)) return;
      var frag = document.createDocumentFragment();
      text.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var word = document.createElement("span");
        word.className = "word";
        word.setAttribute("aria-hidden", "true");
        for (var i = 0; i < part.length; i++) {
          var letter = document.createElement("span");
          letter.className = "letter";
          letter.style.setProperty("--i", String(index));
          letter.textContent = part.charAt(i);
          index += 1;
          word.appendChild(letter);
        }
        frag.appendChild(word);
      });
      node.parentNode.replaceChild(frag, node);
    });
  }

  if (!reduceMotion) {
    document.querySelectorAll("[data-letters]").forEach(splitLetters);
  }

  document.querySelectorAll(".clients li, .work-card").forEach(function (card) {
    var group = card.classList.contains("work-card") ? ".work-card" : ".clients li";
    var siblings = card.parentNode.querySelectorAll(group);
    var place = Array.prototype.indexOf.call(siblings, card);
    card.style.setProperty("--card", String(place));
    card.addEventListener("animationend", function (event) {
      if (event.target === card) card.classList.add("is-settled");
    });
  });

  if (reduceMotion) finishLoader();
  else runLoader();

  var header = document.querySelector("[data-header]");
  var progress = document.querySelector("[data-progress]");
  var toggle = document.querySelector("[data-menu-toggle]");
  var menu = document.querySelector("[data-menu]");
  var menuLinks = menu ? menu.querySelectorAll("a") : [];
  var portrait = document.querySelector("[data-portrait]");
  var sections = document.querySelectorAll("[data-chapter]");
  var navLinks = document.querySelectorAll("[data-nav]");
  var railLinks = document.querySelectorAll("[data-rail]");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    if (progress) progress.style.transform = "scaleX(" + ratio + ")";
    if (header) header.classList.toggle("is-scrolled", y > 12);

    if (portrait && !reduceMotion && window.innerWidth > 960) {
      var shift = Math.min(y, 700) * 0.08;
      portrait.style.transform = "translateY(" + shift + "px)";
    }
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  function setMenu(open) {
    if (!menu || !toggle) return;
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (open) {
      menu.removeAttribute("hidden");
      document.body.classList.add("is-locked");
      var first = menu.querySelector("a");
      if (first) first.focus();
    } else {
      menu.setAttribute("hidden", "");
      document.body.classList.remove("is-locked");
    }
  }

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menuLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setMenu(false);
      });
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 980) setMenu(false);
    });
  }

  function markCurrent(id) {
    navLinks.forEach(function (link) {
      var on = link.getAttribute("href") === "#" + id;
      link.classList.toggle("is-current", on);
      if (on) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
    railLinks.forEach(function (link) {
      link.classList.toggle("is-current", link.getAttribute("href") === "#" + id);
    });
  }

  if ("IntersectionObserver" in window && sections.length) {
    var chapterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) markCurrent(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach(function (section) {
      chapterObserver.observe(section);
    });

    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 }
    );
    document.querySelectorAll("[data-reveal]").forEach(function (node) {
      revealObserver.observe(node);
    });
  } else {
    document.querySelectorAll("[data-reveal]").forEach(function (node) {
      node.classList.add("is-in");
    });
  }

  function animateCount(node) {
    var target = Number(node.getAttribute("data-count"));
    var suffix = node.getAttribute("data-suffix") || "";
    if (!target && target !== 0) return;
    if (reduceMotion) {
      node.textContent = target + suffix;
      return;
    }
    var start = performance.now();
    var duration = 1100;
    function frame(now) {
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      node.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  document.querySelectorAll("[data-count]").forEach(function (node) {
    if (!("IntersectionObserver" in window) || reduceMotion) {
      animateCount(node);
      return;
    }
    var counterObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          animateCount(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );
    counterObserver.observe(node);
  });

  document.querySelectorAll("[data-copy]").forEach(function (button) {
    var label = button.textContent;
    button.addEventListener("click", function () {
      var value = button.getAttribute("data-copy");
      function done() {
        button.textContent = "Copied";
        button.classList.add("is-copied");
        window.setTimeout(function () {
          button.textContent = label;
          button.classList.remove("is-copied");
        }, 1600);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(function () {
          window.prompt("Copy this:", value);
        });
        return;
      }
      window.prompt("Copy this:", value);
    });
  });

  document.querySelectorAll("[data-open]").forEach(function (button) {
    button.addEventListener("click", function () {
      var dialog = document.getElementById(button.getAttribute("data-open"));
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
    });
  });

  document.querySelectorAll("dialog").forEach(function (dialog) {
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) dialog.close();
    });
    dialog.querySelectorAll("[data-close]").forEach(function (button) {
      button.addEventListener("click", function () {
        dialog.close();
      });
    });
  });

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
