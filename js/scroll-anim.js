(function () {
  function initScrollAnim() {
    var elements = document.querySelectorAll(".scroll-anim");
    if (!elements.length) return;

    function reveal(el) {
      if (el.dataset.saDone === "1") return;
      el.dataset.saDone = "1";
      el.classList.remove("sa-pending");
      var animClass = el.getAttribute("data-anim") || "animate__fadeInUp";
      var delay = el.getAttribute("data-delay");
      if (delay) {
        el.style.animationDelay = delay;
      }
      el.classList.add("animate__animated", animClass);
      el.style.opacity = "1";
    }

    if (!("IntersectionObserver" in window)) {
      elements.forEach(function (el) {
        el.classList.remove("sa-pending");
        el.style.opacity = "1";
      });
      initStatCounters();
      return;
    }

    var vh = window.innerHeight || document.documentElement.clientHeight || 800;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          reveal(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px 80px 0px" });

    elements.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top < vh + 60) {
        // 已在首屏可視範圍內：直接播放進場動畫，不先隱藏
        reveal(el);
      } else {
        // 尚在畫面下方：標記待觸發並交由 IntersectionObserver 偵測
        el.classList.add("sa-pending");
        observer.observe(el);
      }
    });

    // 捲動時補漏檢查（避免超高區塊或部分行動瀏覽器未觸發 IntersectionObserver）
    var scrollCheckTimer = null;
    function checkVisibleOnScroll() {
      var curVh = window.innerHeight || document.documentElement.clientHeight || 800;
      var remaining = 0;
      elements.forEach(function (el) {
        if (el.dataset.saDone === "1") return;
        var rect = el.getBoundingClientRect();
        if (rect.top < curVh + 100) {
          reveal(el);
          observer.unobserve(el);
        } else {
          remaining++;
        }
      });
      if (remaining === 0) {
        window.removeEventListener("scroll", onScroll);
      }
    }

    function onScroll() {
      if (scrollCheckTimer) return;
      scrollCheckTimer = setTimeout(function () {
        scrollCheckTimer = null;
        checkVisibleOnScroll();
      }, 120);
    }

    window.addEventListener("scroll", onScroll, { passive: true });

    // 安全備援：1.5 秒後確保任何未被觸發的元素皆恢復可見，絕不殘留空白
    setTimeout(function () {
      elements.forEach(function (el) {
        if (el.dataset.saDone !== "1") {
          el.classList.remove("sa-pending");
          el.style.opacity = "1";
          el.dataset.saDone = "1";
          observer.unobserve(el);
        }
      });
      window.removeEventListener("scroll", onScroll);
    }, 1500);

    initStatCounters();
  }

  function initStatCounters() {
    var statsWrap = document.querySelector(".ph-stats");
    var countEls = document.querySelectorAll("[data-count-to]");
    var charSeqEls = document.querySelectorAll("[data-char-seq]");
    if (!countEls.length && !charSeqEls.length) return;

    function runCounter(el, delayMs) {
      var target = parseInt(el.getAttribute("data-count-to"), 10) || 0;
      var suffix = el.getAttribute("data-count-suffix") || "";
      var item = el.closest(".ph-stat-item");
      var stepInterval = target > 8 ? 115 : 150;

      setTimeout(function () {
        var current = 1;
        el.textContent = current + suffix;

        var timer = setInterval(function () {
          current += 1;
          if (current <= target) {
            el.textContent = current + suffix;
            el.classList.remove("stat-tick");
            void el.offsetWidth;
            el.classList.add("stat-tick");
          }
          if (current >= target) {
            clearInterval(timer);
            el.textContent = target + suffix;
            if (item) item.classList.add("stat-done");
          }
        }, stepInterval);
      }, delayMs);
    }

    function runCharSeq(el, delayMs) {
      var chars = el.querySelectorAll(".stat-ch");
      var item = el.closest(".ph-stat-item");
      setTimeout(function () {
        chars.forEach(function (ch, idx) {
          setTimeout(function () {
            ch.classList.add("show");
            if (idx === chars.length - 1 && item) {
              item.classList.add("stat-done");
            }
          }, idx * 260);
        });
      }, delayMs);
    }

    var started = false;
    function startAllStats() {
      if (started) return;
      started = true;

      countEls.forEach(function (el, idx) {
        runCounter(el, 80 + idx * 140);
      });

      charSeqEls.forEach(function (el) {
        runCharSeq(el, 280);
      });
    }

    // 等整個 .ph-stats 區塊由下往上進場動畫結束、完全就定位後，再開始跑數字動畫
    if (statsWrap) {
      statsWrap.addEventListener("animationend", function onEnd(e) {
        if (e.target === statsWrap) {
          statsWrap.removeEventListener("animationend", onEnd);
          startAllStats();
        }
      });
      // 安全備援：若瀏覽器未觸發 animationend，於進場動畫預計結束時間後啟動
      setTimeout(startAllStats, 1450);
    } else {
      startAllStats();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initScrollAnim);
  } else {
    initScrollAnim();
  }
})();
