(function () {
  "use strict";

  var TOTAL_FRAMES = 186;
  var FRAME_PATH = function (i) {
    return "images/frame_" + String(i).padStart(3, "0") + ".jpg";
  };

  var canvas = document.getElementById("canvas");
  var ctx = canvas.getContext("2d");
  var loader = document.getElementById("loader");
  var loaderBar = document.getElementById("loaderBar");
  var loaderPct = document.getElementById("loaderPct");
  var scrubber = document.getElementById("scrubber");
  var stageNum = document.getElementById("stageNum");
  var stageFill = document.getElementById("stageFill");
  var annotations = Array.prototype.slice.call(document.querySelectorAll(".annotation"));
  var replayBtn = document.getElementById("replayBtn");

  var images = new Array(TOTAL_FRAMES);
  var loadedCount = 0;
  var currentFrame = -1;

  // Frame ranges for each of the 5 narrative stages (1-indexed, inclusive)
  var bands = [
    { from: 1, to: 25 },
    { from: 26, to: 75 },
    { from: 76, to: 115 },
    { from: 116, to: 150 },
    { from: 151, to: 186 }
  ];

  function setCanvasSize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(index) {
    var img = images[index - 1];
    if (!img || !img.complete || img.naturalWidth === 0) return;
    var vw = window.innerWidth, vh = window.innerHeight;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    var scale = Math.max(vw / iw, vh / ih);
    var dw = iw * scale, dh = ih * scale;
    var dx = (vw - dw) / 2, dy = (vh - dh) / 2;
    ctx.clearRect(0, 0, vw, vh);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function preload() {
    for (var i = 1; i <= TOTAL_FRAMES; i++) {
      (function (idx) {
        var img = new Image();
        img.onload = img.onerror = function () {
          loadedCount++;
          var pct = Math.round((loadedCount / TOTAL_FRAMES) * 100);
          loaderBar.style.width = pct + "%";
          loaderPct.textContent = pct + "%";
          if (loadedCount === TOTAL_FRAMES) onAllLoaded();
        };
        img.src = FRAME_PATH(idx);
        images[idx - 1] = img;
      })(i);
    }
  }

  function onAllLoaded() {
    loader.classList.add("hidden");
    setCanvasSize();
    drawFrame(1);
    currentFrame = 1;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    onScroll();
  }

  function currentBandIndex(frame) {
    for (var b = 0; b < bands.length; b++) {
      if (frame >= bands[b].from && frame <= bands[b].to) return b;
    }
    return bands.length - 1;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  function onResize() {
    setCanvasSize();
    drawFrame(currentFrame);
  }

  function update() {
    ticking = false;
    var rect = scrubber.getBoundingClientRect();
    var total = scrubber.offsetHeight - window.innerHeight;
    var scrolled = -rect.top;
    var progress = total > 0 ? scrolled / total : 0;
    progress = Math.max(0, Math.min(1, progress));

    var frame = 1 + Math.round(progress * (TOTAL_FRAMES - 1));
    if (frame !== currentFrame) {
      currentFrame = frame;
      drawFrame(frame);
    }

    // Stage indicator
    var bandIdx = currentBandIndex(frame);
    stageNum.textContent = String(bandIdx + 1).padStart(2, "0");
    var band = bands[bandIdx];
    var bandProgress = (frame - band.from) / Math.max(1, band.to - band.from);
    var overallFill = ((bandIdx + Math.max(0, Math.min(1, bandProgress))) / bands.length) * 100;
    stageFill.style.width = overallFill + "%";

    // Annotations
    annotations.forEach(function (el) {
      var b = parseInt(el.getAttribute("data-band"), 10);
      el.classList.toggle("visible", b === bandIdx);
    });

    // Only render sticky canvas while scrubber is in view (perf)
    var inView = rect.top < window.innerHeight && rect.bottom > 0;
    canvas.style.visibility = inView ? "visible" : "hidden";
  }

  replayBtn.addEventListener("click", function () {
    scrubber.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  preload();
})();
