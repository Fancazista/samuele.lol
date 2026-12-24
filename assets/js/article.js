(function () {
  var article = document.querySelector('.article');
  if (!article) {
    return;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function initReadingProgress() {
    var topFill = document.querySelector('[data-reading-progress]');
    var tocFill = document.querySelector('[data-toc-meter]');
    var tocStatus = document.querySelector('[data-toc-status]');
    var tocRemaining = document.querySelector('[data-toc-remaining]');
    var cssOwnsBars =
      window.CSS &&
      typeof window.CSS.supports === 'function' &&
      window.CSS.supports('animation-timeline', 'scroll()') &&
      !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function updateProgress() {
      var scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var progress = clamp(window.scrollY / scrollable, 0, 1);
      var pct = Math.round(progress * 100);

      if (!cssOwnsBars) {
        var scale = 'scaleX(' + progress.toFixed(4) + ')';
        if (topFill) {
          topFill.style.transform = scale;
        }
        if (tocFill) {
          tocFill.style.transform = scale;
        }
      }

      if (tocStatus) {
        tocStatus.textContent = pct + '%';
      }
      if (tocRemaining) {
        tocRemaining.textContent = pct >= 100 ? 'done' : 100 - pct + '% left';
      }
    }

    var ticking = false;
    function schedule() {
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        updateProgress();
      });
    }

    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    updateProgress();
  }

  function initScrollspy() {
    var tocLinks = Array.prototype.slice.call(
      document.querySelectorAll('.toc-nav #TableOfContents a[href^="#"]')
    );
    if (tocLinks.length === 0) {
      return;
    }

    var supportsScrollTargetGroup =
      window.CSS &&
      typeof window.CSS.supports === 'function' &&
      window.CSS.supports('scroll-target-group: auto');

    if (supportsScrollTargetGroup) {
      var syncAria = function () {
        var current = document.querySelector('.toc-nav #TableOfContents a:target-current');
        tocLinks.forEach(function (link) {
          if (link === current) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };
      syncAria();
      document.addEventListener('scrollend', syncAria, { passive: true });
      return;
    }

    var headingMap = new Map();
    var targets = [];
    tocLinks.forEach(function (link) {
      var id = decodeURIComponent(link.getAttribute('href').slice(1));
      var el = id ? document.getElementById(id) : null;
      if (el) {
        headingMap.set(el, link);
        targets.push(el);
      }
    });

    if (targets.length === 0) {
      return;
    }

    var activeLink = null;
    function setActive(link) {
      if (activeLink === link) {
        return;
      }
      if (activeLink) {
        activeLink.classList.remove('target-current');
        activeLink.removeAttribute('aria-current');
      }
      activeLink = link;
      if (activeLink) {
        activeLink.classList.add('target-current');
        activeLink.setAttribute('aria-current', 'location');
      }
    }

    setActive(headingMap.get(targets[0]));

    if (typeof window.IntersectionObserver === 'function') {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var link = headingMap.get(entry.target);
              if (link) {
                setActive(link);
              }
            }
          });
        },
        { rootMargin: '-15% 0px -65% 0px', threshold: 0 }
      );
      targets.forEach(function (el) {
        observer.observe(el);
      });
    }
  }

  var supportsDisplayTransition;
  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) {
      return supportsDisplayTransition;
    }
    if (
      !window.CSS ||
      typeof window.CSS.supports !== 'function' ||
      !window.CSS.supports('transition-behavior', 'allow-discrete') ||
      !document.body
    ) {
      return false;
    }
    var probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    window.getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = window.getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return (
      window.CSS &&
      typeof window.CSS.supports === 'function' &&
      window.CSS.supports('overlay', 'auto') &&
      canTransitionDisplay()
    );
  }

  function initLightbox() {
    var dialog = document.getElementById('lightbox');
    var stage = dialog ? dialog.querySelector('[data-lightbox-stage]') : null;
    var img = dialog ? dialog.querySelector('[data-lightbox-img]') : null;
    var caption = dialog ? dialog.querySelector('[data-lightbox-caption]') : null;
    var closeBtn = dialog ? dialog.querySelector('[data-lightbox-close]') : null;
    var zoomInBtn = dialog ? dialog.querySelector('[data-lightbox-zoom-in]') : null;
    var zoomOutBtn = dialog ? dialog.querySelector('[data-lightbox-zoom-out]') : null;
    var zoomResetBtn = dialog ? dialog.querySelector('[data-lightbox-zoom-reset]') : null;

    if (!dialog || !stage || !img || typeof dialog.showModal !== 'function') {
      return;
    }

    var MIN_ZOOM = 1;
    var MAX_ZOOM = 4;
    var ZOOM_STEP = 0.5;
    var DISMISS_THRESHOLD = 90;

    var state = {
      scale: 1,
      tx: 0,
      ty: 0,
      dismissY: 0,
      interacting: false,
      closing: false,
    };
    var activePointers = new Map();
    var pinchStart = null;
    var dragStart = null;
    var lastTap = { time: 0, x: 0, y: 0 };
    var lastTrigger = null;

    function clampPan() {
      if (state.scale <= 1) {
        state.tx = 0;
        state.ty = 0;
        return;
      }
      var maxTx = Math.max(0, (img.offsetWidth * (state.scale - 1)) / 2 + 48);
      var maxTy = Math.max(0, (img.offsetHeight * (state.scale - 1)) / 2 + 48);
      state.tx = clamp(state.tx, -maxTx, maxTx);
      state.ty = clamp(state.ty, -maxTy, maxTy);
    }

    function render() {
      clampPan();
      var ty = state.scale <= 1 ? state.dismissY : state.ty;
      var opacity =
        state.scale <= 1 && state.dismissY > 0
          ? clamp(1 - state.dismissY / 280, 0.35, 1)
          : 1;

      img.style.transform =
        'translate3d(' +
        state.tx.toFixed(1) +
        'px, ' +
        ty.toFixed(1) +
        'px, 0) scale(' +
        state.scale.toFixed(3) +
        ')';
      img.style.opacity = opacity.toFixed(2);
      img.classList.toggle('is-zoomed', state.scale > 1);
      img.classList.toggle('is-dragging', state.interacting && state.scale > 1);
      img.classList.toggle('is-interacting', state.interacting);

      if (zoomResetBtn) {
        zoomResetBtn.textContent = Math.round(state.scale * 100) + '%';
      }
      if (zoomOutBtn) {
        zoomOutBtn.disabled = state.scale <= MIN_ZOOM;
      }
      if (zoomInBtn) {
        zoomInBtn.disabled = state.scale >= MAX_ZOOM;
      }
    }

    function zoomAround(nextScale, clientX, clientY) {
      var targetScale = clamp(nextScale, MIN_ZOOM, MAX_ZOOM);
      if (targetScale === state.scale) {
        return;
      }
      if (typeof clientX === 'number' && typeof clientY === 'number' && targetScale > 1) {
        var stageRect = stage.getBoundingClientRect();
        var originX = stageRect.left + stageRect.width / 2;
        var originY = stageRect.top + stageRect.height / 2;
        var ratio = targetScale / state.scale;
        state.tx = (clientX - originX) - (clientX - originX - state.tx) * ratio;
        state.ty = (clientY - originY) - (clientY - originY - state.ty) * ratio;
      }
      state.scale = targetScale;
      state.dismissY = 0;
      render();
    }

    function resetView() {
      state.scale = 1;
      state.tx = 0;
      state.ty = 0;
      state.dismissY = 0;
      state.interacting = false;
      activePointers.clear();
      pinchStart = null;
      dragStart = null;
      render();
    }

    function closeLightbox() {
      if (!dialog.open || state.closing) {
        return;
      }
      if (supportsTopLayerExit()) {
        dialog.close();
        return;
      }
      state.closing = true;
      dialog.setAttribute('data-closing', '');
      var animations = dialog.getAnimations ? dialog.getAnimations({ subtree: true }) : [];
      var finish = function () {
        if (!state.closing) {
          return;
        }
        state.closing = false;
        dialog.removeAttribute('data-closing');
        if (dialog.open) {
          dialog.close();
        }
      };
      if (animations.length === 0) {
        finish();
        return;
      }
      Promise.race([
        Promise.allSettled(animations.map(function (a) { return a.finished; })),
        new Promise(function (resolve) { window.setTimeout(resolve, 400); }),
      ]).then(finish);
    }

    function openLightbox(triggerImg) {
      lastTrigger = triggerImg;
      var src = triggerImg.getAttribute('data-full-src') || triggerImg.currentSrc || triggerImg.getAttribute('src') || '';
      if (!src) {
        return;
      }
      dialog.removeAttribute('data-closing');
      state.closing = false;
      img.setAttribute('src', src);
      img.setAttribute('alt', triggerImg.getAttribute('alt') || '');

      var figure = triggerImg.closest('figure');
      var figcaption = figure ? figure.querySelector('figcaption') : null;
      var captionText = (figcaption ? figcaption.textContent : triggerImg.getAttribute('alt') || '').trim();
      if (caption) {
        if (captionText) {
          caption.textContent = captionText;
          caption.hidden = false;
        } else {
          caption.textContent = '';
          caption.hidden = true;
        }
      }

      resetView();
      dialog.showModal();
    }

    var zoomables = Array.prototype.slice.call(article.querySelectorAll('.article-content img[data-zoomable]'));
    zoomables.forEach(function (el) {
      if (el.closest('a')) {
        el.removeAttribute('data-zoomable');
        return;
      }
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
      if (!el.getAttribute('aria-label')) {
        el.setAttribute('aria-label', 'Open full screen: ' + ((el.getAttribute('alt') || 'image').trim()));
      }
      el.addEventListener('click', function () {
        openLightbox(el);
      });
      el.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openLightbox(el);
        }
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeLightbox);
    }
    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', function () {
        zoomAround(state.scale + ZOOM_STEP);
      });
    }
    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', function () {
        zoomAround(state.scale - ZOOM_STEP);
      });
    }
    if (zoomResetBtn) {
      zoomResetBtn.addEventListener('click', function () {
        resetView();
      });
    }

    dialog.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeLightbox();
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', function (event) {
        if (event.target !== dialog) {
          return;
        }
        var rect = dialog.getBoundingClientRect();
        var inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) {
          closeLightbox();
        }
      });
    }

    stage.addEventListener('click', function (event) {
      if (event.target === stage) {
        closeLightbox();
      }
    });

    stage.addEventListener(
      'wheel',
      function (event) {
        event.preventDefault();
        var delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
        zoomAround(state.scale + delta, event.clientX, event.clientY);
      },
      { passive: false }
    );

    dialog.addEventListener('keydown', function (event) {
      if (!dialog.open) {
        return;
      }
      if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        zoomAround(state.scale + ZOOM_STEP);
      } else if (event.key === '-') {
        event.preventDefault();
        zoomAround(state.scale - ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        resetView();
      }
    });

    function getPinchMetrics() {
      var pts = Array.from(activePointers.values());
      var dx = pts[1].x - pts[0].x;
      var dy = pts[1].y - pts[0].y;
      return {
        dist: Math.hypot(dx, dy) || 1,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
    }

    img.addEventListener('pointerdown', function (event) {
      if (event.button && event.button !== 0) {
        return;
      }
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (img.setPointerCapture) {
        img.setPointerCapture(event.pointerId);
      }
      state.interacting = true;

      if (activePointers.size === 2) {
        var metrics = getPinchMetrics();
        pinchStart = {
          dist: metrics.dist,
          midX: metrics.midX,
          midY: metrics.midY,
          scale: state.scale,
          tx: state.tx,
          ty: state.ty,
        };
        dragStart = null;
      } else if (activePointers.size === 1) {
        dragStart = {
          x: event.clientX,
          y: event.clientY,
          tx: state.tx,
          ty: state.ty,
          moved: false,
        };
      }
      render();
    });

    img.addEventListener('pointermove', function (event) {
      if (!activePointers.has(event.pointerId)) {
        return;
      }
      activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (activePointers.size === 2 && pinchStart) {
        var metrics = getPinchMetrics();
        var nextScale = clamp(pinchStart.scale * (metrics.dist / pinchStart.dist), MIN_ZOOM, MAX_ZOOM);
        var stageRect = stage.getBoundingClientRect();
        var originX = stageRect.left + stageRect.width / 2;
        var originY = stageRect.top + stageRect.height / 2;
        var ratio = nextScale / pinchStart.scale;
        state.scale = nextScale;
        state.tx =
          (metrics.midX - originX) -
          (pinchStart.midX - originX - pinchStart.tx) * ratio;
        state.ty =
          (metrics.midY - originY) -
          (pinchStart.midY - originY - pinchStart.ty) * ratio;
        state.dismissY = 0;
        render();
        return;
      }

      if (activePointers.size === 1 && dragStart) {
        var dx = event.clientX - dragStart.x;
        var dy = event.clientY - dragStart.y;
        if (Math.hypot(dx, dy) > 6) {
          dragStart.moved = true;
        }
        if (state.scale > 1) {
          state.tx = dragStart.tx + dx;
          state.ty = dragStart.ty + dy;
        } else {
          state.dismissY = Math.max(0, dy);
        }
        render();
      }
    });

    function handlePointerEnd(event) {
      if (!activePointers.has(event.pointerId)) {
        return;
      }
      var wasSingle = activePointers.size === 1 && dragStart;
      activePointers.delete(event.pointerId);

      if (activePointers.size < 2) {
        pinchStart = null;
      }

      if (wasSingle) {
        var dx = Math.abs(event.clientX - dragStart.x);
        var dy = Math.abs(event.clientY - dragStart.y);
        var now = Date.now();

        if (!dragStart.moved && dx < 12 && dy < 12) {
          var isDoubleTap =
            now - lastTap.time < 300 &&
            Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 28;
          if (isDoubleTap) {
            lastTap.time = 0;
            if (state.scale > 1) {
              resetView();
            } else {
              zoomAround(2, event.clientX, event.clientY);
            }
          } else {
            lastTap = { time: now, x: event.clientX, y: event.clientY };
          }
        } else if (state.scale <= 1 && state.dismissY > DISMISS_THRESHOLD) {
          state.interacting = false;
          dragStart = null;
          closeLightbox();
          return;
        }
        dragStart = null;
      }

      if (activePointers.size === 0) {
        state.interacting = false;
        state.dismissY = 0;
      }
      render();
    }

    img.addEventListener('pointerup', handlePointerEnd);
    img.addEventListener('pointercancel', handlePointerEnd);

    dialog.addEventListener('close', function () {
      resetView();
      img.removeAttribute('src');
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
    });
  }

  initReadingProgress();
  initScrollspy();
  initLightbox();
})();
