/* ==========================================================================
   SISGRA - CUSTOM MAGNETIC CURSOR (controller/custom-cursor.js)
   Replicado do sistema principal (sisgra-frontend/src/components/custom-cursor)
   ========================================================================== */

(function () {
  const CURSOR_CONFIG = {
    MAGNETIC_STRENGTH_SMALL: 0.1,
    MAGNETIC_STRENGTH_DEFAULT: 0.1,
    SMOOTHNESS_HOVER: 0.99,
    SMOOTHNESS_DEFAULT: 0.8,
  };

  const INTERACTIVE_SELECTORS = [
    'button',
    'a',
    'select',
    '[role="button"]',
    '[role="link"]',
    '[role="tab"]',
    '[role="menuitem"]',
    'input[type="submit"]',
    'input[type="button"]',
    'input[type="checkbox"]',
    'input[type="radio"]',
    '.clickable',
    '[data-cursor="pointer"]',
    '[data-cursor="magnetic"]',
    '[data-tooltip]',
    '[onclick]',
    '[tabindex]:not([tabindex="-1"])',
    '.btn',
    '.nav-link',
    '.mobile-nav-link',
    '.hero-preview-tab',
    '.hero-preview-nav',
    '.hero-preview-dot',
  ].join(',');

  const TEXT_SELECTORS = [
    'input[type="text"]',
    'input[type="password"]',
    'input[type="email"]',
    'input[type="search"]',
    'input[type="number"]',
    'input[type="tel"]',
    'input[type="url"]',
    'textarea',
    '[contenteditable="true"]',
  ].join(',');

  const DISABLED_SELECTORS = [
    '[disabled]',
    ':disabled',
    '.disabled',
    '[aria-disabled="true"]',
    '[data-disabled="true"]',
    '[style*="not-allowed"]',
  ].join(',');

  function checkScrollbar(x, y, element) {
    if (
      document.documentElement &&
      document.documentElement.clientWidth > 0 &&
      window.innerWidth > document.documentElement.clientWidth
    ) {
      if (x >= document.documentElement.clientWidth - 2) {
        return true;
      }
    }

    if (!element) return false;

    let curr = element;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      const style = window.getComputedStyle ? window.getComputedStyle(curr) : null;
      if (style) {
        const hasVerticalScroll =
          (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
          (curr.scrollHeight > curr.clientHeight || style.overflowY === 'scroll');

        if (hasVerticalScroll) {
          const rect = curr.getBoundingClientRect();
          const contentRight = rect.left + curr.clientLeft + curr.clientWidth;
          const scrollbarWidth = rect.right - contentRight;
          if (
            scrollbarWidth > 0 &&
            x >= contentRight - 2 &&
            x <= rect.right + 2 &&
            y >= rect.top &&
            y <= rect.bottom
          ) {
            return true;
          }
        }

        const hasHorizontalScroll =
          (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
          (curr.scrollWidth > curr.clientWidth || style.overflowX === 'scroll');

        if (hasHorizontalScroll) {
          const rect = curr.getBoundingClientRect();
          const contentBottom = rect.top + curr.clientTop + curr.clientHeight;
          const scrollbarHeight = rect.bottom - contentBottom;
          if (
            scrollbarHeight > 0 &&
            y >= contentBottom - 2 &&
            y <= rect.bottom + 2 &&
            x >= rect.left &&
            x <= rect.right
          ) {
            return true;
          }
        }
      }
      curr = curr.parentElement;
    }

    return false;
  }

  function initCustomCursor() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'sisgra-cursor-wrapper';
    wrapper.setAttribute('aria-hidden', 'true');
    wrapper.innerHTML = `
      <svg class="sisgra-cursor-arrow" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="lpCursorArrowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#013268" />
            <stop offset="60%" stop-color="#1157a2" />
            <stop offset="100%" stop-color="#3c8ee5" />
          </linearGradient>
          <linearGradient id="lpCursorArrowGradientHover" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1157a2" />
            <stop offset="50%" stop-color="#2563eb" />
            <stop offset="100%" stop-color="#60a5fa" />
          </linearGradient>
        </defs>
        <path
          d="M0 0 L6.5 19.5 L10.5 11.5 L18.5 7.5 Z"
          fill="url(#lpCursorArrowGradient)"
          stroke="#ffffff"
          stroke-width="1.5"
          stroke-linejoin="round"
          stroke-linecap="round"
        />
      </svg>
    `;

    document.body.appendChild(wrapper);
    document.body.classList.add('custom-cursor-active');

    const arrowPath = wrapper.querySelector('path');

    let isVisible = false;
    let isHovered = false;
    let isClicking = false;
    let isText = false;
    let isDisabled = false;
    let isOverScrollbar = false;
    let isSelectOpen = false;
    let isDraggingScrollbar = false;
    let selectOpenTime = 0;

    const currentPos = { x: -100, y: -100 };
    const targetPos = { x: -100, y: -100 };

    function updateClasses() {
      const shouldShow =
        isVisible && !isText && !isDisabled && !isOverScrollbar && !isSelectOpen;
      wrapper.classList.toggle('is-visible', shouldShow);
      wrapper.classList.toggle('is-hovered', isHovered);
      wrapper.classList.toggle('is-clicking', isClicking);

      if (arrowPath) {
        arrowPath.setAttribute(
          'fill',
          isHovered ? 'url(#lpCursorArrowGradientHover)' : 'url(#lpCursorArrowGradient)'
        );
      }
    }

    function checkElementsUnderPointer(x, y) {
      if (typeof document.elementFromPoint !== 'function') return;
      const element = document.elementFromPoint(x, y);

      const onScrollbar = isDraggingScrollbar || checkScrollbar(x, y, element);
      isOverScrollbar = onScrollbar;
      if (onScrollbar) {
        isHovered = false;
        targetPos.x = x;
        targetPos.y = y;
        updateClasses();
        return;
      }

      if (!element) return;

      const disabledTarget = element.closest(DISABLED_SELECTORS);
      const hasDisabledStyle =
        element instanceof HTMLElement &&
        (element.style.cursor === 'not-allowed' ||
          element.getAttribute('disabled') !== null ||
          element.disabled === true);

      if (disabledTarget || hasDisabledStyle) {
        isDisabled = true;
        isHovered = false;
        isText = false;
        targetPos.x = x;
        targetPos.y = y;
        updateClasses();
        return;
      }
      isDisabled = false;

      const textTarget = element.closest(TEXT_SELECTORS);
      isText = !!textTarget;
      if (isText) {
        isHovered = false;
        targetPos.x = x;
        targetPos.y = y;
        updateClasses();
        return;
      }

      const interactiveTarget = element.closest(INTERACTIVE_SELECTORS);
      isHovered = !!interactiveTarget;

      if (interactiveTarget) {
        const rect = interactiveTarget.getBoundingClientRect();
        if (rect.width <= 360 && rect.height <= 120) {
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          const isSmallControl = rect.width <= 64 && rect.height <= 64;
          const pullStrength = isSmallControl
            ? CURSOR_CONFIG.MAGNETIC_STRENGTH_SMALL
            : CURSOR_CONFIG.MAGNETIC_STRENGTH_DEFAULT;

          targetPos.x = x + (centerX - x) * pullStrength;
          targetPos.y = y + (centerY - y) * pullStrength;
          updateClasses();
          return;
        }
      }

      targetPos.x = x;
      targetPos.y = y;
      updateClasses();
    }

    function animate() {
      const lerpFactor = isHovered
        ? CURSOR_CONFIG.SMOOTHNESS_HOVER
        : CURSOR_CONFIG.SMOOTHNESS_DEFAULT;
      currentPos.x += (targetPos.x - currentPos.x) * lerpFactor;
      currentPos.y += (targetPos.y - currentPos.y) * lerpFactor;

      wrapper.style.transform = `translate3d(${currentPos.x}px, ${currentPos.y}px, 0)`;
      requestAnimationFrame(animate);
    }

    requestAnimationFrame(animate);

    function handleSelectClose() {
      isSelectOpen = false;
      updateClasses();
    }

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!isVisible) isVisible = true;
        checkElementsUnderPointer(e.clientX, e.clientY);

        if (isSelectOpen && !isClicking) {
          if (Date.now() - selectOpenTime > 150) {
            handleSelectClose();
          }
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerdown',
      (e) => {
        isClicking = true;
        const target = e.target instanceof Element ? e.target : null;

        if (checkScrollbar(e.clientX, e.clientY, target)) {
          isDraggingScrollbar = true;
          isOverScrollbar = true;
        }

        if (target && target.closest('select')) {
          isSelectOpen = true;
          selectOpenTime = Date.now();
        } else {
          isSelectOpen = false;
        }
        updateClasses();
      },
      { passive: true }
    );

    window.addEventListener(
      'pointerup',
      () => {
        isClicking = false;
        isDraggingScrollbar = false;
        updateClasses();
      },
      { passive: true }
    );

    window.addEventListener('wheel', handleSelectClose, { passive: true });
    window.addEventListener('blur', handleSelectClose);
    document.addEventListener('change', handleSelectClose, true);
    document.addEventListener('focusout', handleSelectClose, true);
    window.addEventListener('keydown', (e) => {
      if (['Escape', 'Enter', 'Tab'].includes(e.key)) {
        handleSelectClose();
      }
    });

    document.addEventListener('mouseleave', () => {
      isVisible = false;
      isDraggingScrollbar = false;
      updateClasses();
    });

    document.addEventListener('mouseenter', () => {
      isVisible = true;
      updateClasses();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCustomCursor);
  } else {
    initCustomCursor();
  }
})();
