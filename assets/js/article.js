(function () {
  var article = document.querySelector('.article');
  if (!article) {
    return;
  }

  var topFill = document.querySelector('[data-reading-progress]');
  var tocFill = document.querySelector('[data-toc-meter]');
  var tocStatus = document.querySelector('[data-toc-status]');
  var tocRemaining = document.querySelector('[data-toc-remaining]');
  var totalMinutes = Math.max(1, parseInt(article.getAttribute('data-reading-time') || '1', 10));

  var tocLinks = Array.prototype.slice.call(
    document.querySelectorAll('.toc-nav #TableOfContents a[href^="#"]')
  );
  var headingTargets = [];
  tocLinks.forEach(function (link) {
    var id = decodeURIComponent(link.getAttribute('href').slice(1));
    var el = id ? document.getElementById(id) : null;
    if (el) {
      headingTargets.push({ el: el, link: link });
    }
  });

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function formatRemaining(progress) {
    if (progress >= 0.995) {
      return 'done';
    }
    var left = Math.ceil(totalMinutes * (1 - progress));
    return left <= 0 ? 'done' : left + ' min left';
  }

  var activeLink = null;
  function setActiveLink(link) {
    if (activeLink === link) {
      return;
    }
    if (activeLink) {
      activeLink.removeAttribute('aria-current');
    }
    activeLink = link;
    if (activeLink) {
      activeLink.setAttribute('aria-current', 'location');
    }
  }

  function updateReadingState() {
    var rect = article.getBoundingClientRect();
    var viewH = window.innerHeight || document.documentElement.clientHeight || 1;
    var scrollable = rect.height - viewH;
    var progress = 0;

    if (scrollable <= 0) {
      progress = rect.bottom <= viewH ? 1 : clamp((viewH - rect.top) / Math.max(1, rect.height), 0, 1);
    } else if (rect.bottom <= viewH + 2) {
      progress = 1;
    } else if (rect.top < 0) {
      progress = clamp(-rect.top / scrollable, 0, 1);
    }

    var scaleValue = 'scaleX(' + progress.toFixed(4) + ')';
    if (topFill) {
      topFill.style.transform = scaleValue;
    }
    if (tocFill) {
      tocFill.style.transform = scaleValue;
    }
    if (tocStatus) {
      tocStatus.textContent = Math.round(progress * 100) + '%';
    }
    if (tocRemaining) {
      tocRemaining.textContent = formatRemaining(progress);
    }

    if (headingTargets.length > 0) {
      var threshold = Math.min(140, viewH * 0.25);
      var current = headingTargets[0].link;
      for (var i = 0; i < headingTargets.length; i += 1) {
        if (headingTargets[i].el.getBoundingClientRect().top <= threshold) {
          current = headingTargets[i].link;
        } else {
          break;
        }
      }
      if (progress >= 0.995) {
        current = headingTargets[headingTargets.length - 1].link;
      }
      setActiveLink(current);
    }
  }

  var ticking = false;
  function scheduleUpdate() {
    if (ticking) {
      return;
    }
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      updateReadingState();
    });
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  updateReadingState();

  var dialog = document.getElementById('lightbox');
  var lbStage = dialog ? dialog.querySelector('[data-lightbox-stage]') : null;
  var lbImg = dialog ? dialog.querySelector('[data-lightbox-img]') : null;
  var lbCaption = dialog ? dialog.querySelector('[data-lightbox-caption]') : null;
  var lbClose = dialog ? dialog.querySelector('[data-lightbox-close]') : null;
  var lbZoomIn = dialog ? dialog.querySelector('[data-lightbox-zoom-in]') : null;
  var lbZoomOut = dialog ? dialog.querySelector('[data-lightbox-zoom-out]') : null;
  var lbZoomReset = dialog ? dialog.querySelector('[data-lightbox-zoom-reset]') : null;

  if (!dialog || !lbStage || !lbImg || typeof dialog.showModal !== 'function') {
    return;
  }

  var MIN_ZOOM = 1;
  var MAX_ZOOM = 4;
  var ZOOM_STEP = 0.5;
  var state = { scale: 1, tx: 0, ty: 0, dragging: false, startX: 0, startY: 0, originTx: 0, originTy: 0 };
  var lastTrigger = null;

  function applyTransform() {
    if (state.scale <= 1) {
      state.tx = 0;
      state.ty = 0;
    }
    lbImg.style.transform =
      'translate3d(' + state.tx.toFixed(1) + 'px, ' + state.ty.toFixed(1) + 'px, 0) scale(' + state.scale.toFixed(2) + ')';
    lbImg.classList.toggle('is-zoomed', state.scale > 1);
    lbImg.classList.toggle('is-dragging', state.dragging);
    if (lbZoomReset) {
      lbZoomReset.textContent = Math.round(state.scale * 100) + '%';
    }
    if (lbZoomOut) {
      lbZoomOut.disabled = state.scale <= MIN_ZOOM;
    }
    if (lbZoomIn) {
      lbZoomIn.disabled = state.scale >= MAX_ZOOM;
    }
  }

  function setZoom(next) {
    state.scale = clamp(next, MIN_ZOOM, MAX_ZOOM);
    applyTransform();
  }

  function openLightbox(img) {
    lastTrigger = img;
    var src = img.getAttribute('data-full-src') || img.currentSrc || img.getAttribute('src') || '';
    if (!src) {
      return;
    }
    lbImg.setAttribute('src', src);
    lbImg.setAttribute('alt', img.getAttribute('alt') || '');

    var figure = img.closest('figure');
    var figcaption = figure ? figure.querySelector('figcaption') : null;
    var captionText = (figcaption ? figcaption.textContent : img.getAttribute('alt') || '').trim();
    if (lbCaption) {
      if (captionText) {
        lbCaption.textContent = captionText;
        lbCaption.hidden = false;
      } else {
        lbCaption.textContent = '';
        lbCaption.hidden = true;
      }
    }

    state.scale = 1;
    state.tx = 0;
    state.ty = 0;
    state.dragging = false;
    applyTransform();
    dialog.showModal();
  }

  var zoomables = Array.prototype.slice.call(article.querySelectorAll('.article-content img[data-zoomable]'));
  zoomables.forEach(function (img) {
    if (img.closest('a')) {
      img.removeAttribute('data-zoomable');
      return;
    }
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    if (!img.getAttribute('aria-label')) {
      var alt = (img.getAttribute('alt') || 'image').trim();
      img.setAttribute('aria-label', 'Open full screen: ' + alt);
    }
    img.addEventListener('click', function () {
      openLightbox(img);
    });
    img.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openLightbox(img);
      }
    });
  });

  if (lbClose) {
    lbClose.addEventListener('click', function () {
      dialog.close();
    });
  }
  if (lbZoomIn) {
    lbZoomIn.addEventListener('click', function () {
      setZoom(state.scale + ZOOM_STEP);
    });
  }
  if (lbZoomOut) {
    lbZoomOut.addEventListener('click', function () {
      setZoom(state.scale - ZOOM_STEP);
    });
  }
  if (lbZoomReset) {
    lbZoomReset.addEventListener('click', function () {
      setZoom(1);
    });
  }

  lbImg.addEventListener('dblclick', function () {
    setZoom(state.scale > 1 ? 1 : 2);
  });

  lbStage.addEventListener(
    'wheel',
    function (event) {
      event.preventDefault();
      var delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setZoom(state.scale + delta);
    },
    { passive: false }
  );

  lbImg.addEventListener('pointerdown', function (event) {
    if (state.scale <= 1) {
      return;
    }
    state.dragging = true;
    state.startX = event.clientX;
    state.startY = event.clientY;
    state.originTx = state.tx;
    state.originTy = state.ty;
    if (lbImg.setPointerCapture) {
      lbImg.setPointerCapture(event.pointerId);
    }
    applyTransform();
  });

  lbImg.addEventListener('pointermove', function (event) {
    if (!state.dragging) {
      return;
    }
    state.tx = state.originTx + (event.clientX - state.startX);
    state.ty = state.originTy + (event.clientY - state.startY);
    applyTransform();
  });

  function endDrag() {
    if (!state.dragging) {
      return;
    }
    state.dragging = false;
    applyTransform();
  }

  lbImg.addEventListener('pointerup', endDrag);
  lbImg.addEventListener('pointercancel', endDrag);

  lbStage.addEventListener('click', function (event) {
    if (event.target === lbStage) {
      dialog.close();
    }
  });

  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', function () {
    state.scale = 1;
    state.tx = 0;
    state.ty = 0;
    state.dragging = false;
    lbImg.removeAttribute('src');
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  });
})();
