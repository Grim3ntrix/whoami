(() => {
  'use strict';

  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = document.querySelector('#primary-nav');
  const navToggle = document.querySelector('.nav-toggle');
  const themeToggle = document.querySelector('.theme-toggle');
  const themeIcon = document.querySelector('.theme-toggle-icon');
  const themeLabel = document.querySelector('.theme-toggle-label');
  const themeMeta = document.querySelector('#theme-color-meta');
  const backToTop = document.querySelector('.back-to-top-floating');
  const siteFavicon = document.querySelector('#site-favicon');
  const brandLogos = document.querySelectorAll('.who img, .wordmark img');
  const siteHeaders = document.querySelectorAll('.site-header, .top');
  let lenis = null;

  // Initialize Lenis smooth scrolling when reduced motion is not requested.
  if (!REDUCED_MOTION && window.Lenis) {
    lenis = new Lenis({ lerp: .09 });

    (function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    })();
  }

  // Mobile navigation.
  function closeNav() {
    if (!nav || !navToggle) return;

    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open navigation');
    document.body.classList.remove('nav-open');
  }

  navToggle?.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') === 'true';

    navToggle.setAttribute('aria-expanded', String(!open));
    navToggle.setAttribute('aria-label', open ? 'Open navigation' : 'Close navigation');
    nav.classList.toggle('is-open', !open);
    document.body.classList.toggle('nav-open', !open);
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeNav();
  });

  // Theme handling.
  const getSavedTheme = () => {
    try {
      return localStorage.getItem('portfolio-theme');
    } catch (_) {
      return null;
    }
  };

  function applyTheme(theme, persist = false) {
    const light = theme === 'light';

    document.documentElement.dataset.theme = light ? 'light' : 'dark';

    themeToggle?.setAttribute('aria-pressed', String(light));
    themeToggle?.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');

    if (themeIcon) themeIcon.textContent = light ? '☾' : '☼';
    if (themeLabel) themeLabel.textContent = light ? 'Dark mode' : 'Light mode';

    themeMeta?.setAttribute('content', light ? '#F4F4F0' : '#0A0B09');

    // Update favicon and header/footer logos.
    const logoPath = light
      ? 'assets/logo-light.svg'
      : 'assets/logo-dark.svg';

    brandLogos.forEach(logo => {
      logo.src = logoPath;
    });

    if (persist) {
      try {
        localStorage.setItem('portfolio-theme', light ? 'light' : 'dark');
      } catch (_) {}
    }
  }

  applyTheme(getSavedTheme() === 'dark' ? 'dark' : 'light');

  themeToggle?.addEventListener('click', () => {
    applyTheme(
      document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark',
      true
    );
  });

  function getAnchorScrollOffset() {
    const scrollPadding = Number.parseFloat(
      getComputedStyle(document.documentElement).scrollPaddingTop
    );

    if (Number.isFinite(scrollPadding)) return -scrollPadding;

    const headerHeight = document.querySelector('.top')?.getBoundingClientRect().height ?? 0;
    return -(headerHeight + 24);
  }

  // Same-page anchor navigation.
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    if (anchor === backToTop) return;

    anchor.addEventListener('click', event => {
      const hash = anchor.getAttribute('href');

      if (!hash || hash === '#') return;

      const target = document.getElementById(decodeURIComponent(hash.slice(1)));

      if (!target) return;

      event.preventDefault();
      closeNav();

      if (lenis && !REDUCED_MOTION) {
        lenis.scrollTo(target, { offset: getAnchorScrollOffset() });
      } else {
        target.scrollIntoView({
          behavior: REDUCED_MOTION ? 'auto' : 'smooth',
          block: 'start'
        });
      }

      if (history.replaceState) {
        history.replaceState(null, '', hash);
      }
    });
  });

  // Active navigation section, measured against the same sticky-header offset
  // used by anchor scrolling. This avoids competing IntersectionObserver callbacks.
  const sectionLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const navSections = sectionLinks
    .map(link => ({
      link,
      section: document.getElementById(link.hash.slice(1))
    }))
    .filter(item => item.section);

  function updateActiveSection() {
    const headerHeight = document.querySelector('.top')?.getBoundingClientRect().height ?? 0;
    const marker = window.scrollY + headerHeight + Math.min(window.innerHeight * 0.32, 260);
    let activeLink = null;

    navSections.forEach(({ link, section }) => {
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      if (sectionTop <= marker) activeLink = link;
    });

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      activeLink = navSections.at(-1)?.link ?? activeLink;
    }

    sectionLinks.forEach(link => {
      const active = link === activeLink;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  // Scroll reveal animations.
  if (!REDUCED_MOTION && 'IntersectionObserver' in window) {
    const revealElements = document.querySelectorAll(
      '.project-card, ' +
      '.placeholder-card, ' +
      '.skill-card, ' +
      '.certification-card, ' +
      '.game-card, ' +
      '.timeline-item, ' +
      '.education-entry'
    );

    revealElements.forEach(element => {
      element.classList.add('reveal-on-scroll');

      const siblings = [...element.parentElement.children]
        .filter(sibling =>
          sibling.matches(
            '.project-card, .placeholder-card, .skill-card, ' +
            '.certification-card, .game-card, .timeline-item, ' +
            '.education-entry'
          )
        );

      const index = siblings.indexOf(element);

      element.style.setProperty(
        '--reveal-delay',
        `${index * 100}ms`
      );
    });

    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('is-revealed');
        revealObserver.unobserve(entry.target);
      });
    }, {
      threshold: 0.1,
      rootMargin: '0px 0px -40px 0px'
    });

    revealElements.forEach(element => {
      revealObserver.observe(element);
    });
  }

  // Header border and back-to-top visibility.
  function updateScrollControls(scrollPosition = window.scrollY) {
    const isScrolled = scrollPosition > 0;

    siteHeaders.forEach(header => {
      header.classList.toggle('is-scrolled', isScrolled);
    });

    backToTop?.classList.toggle('is-visible', scrollPosition > 420);
  }

  window.addEventListener(
    'scroll',
    () => {\n      updateScrollControls(window.scrollY);\n      updateActiveSection();\n    },
    { passive: true }
  );

  lenis?.on('scroll', ({ scroll }) => {\n    updateScrollControls(scroll);\n    updateActiveSection();\n  });

  updateScrollControls();\n  updateActiveSection();

  // Back-to-top control.
  backToTop?.addEventListener('click', event => {
    event.preventDefault();
    closeNav();

    if (lenis && !REDUCED_MOTION) {
      lenis.scrollTo(0, { immediate: false });
    } else {
      window.scrollTo({
        top: 0,
        behavior: REDUCED_MOTION ? 'auto' : 'smooth'
      });
    }

    if (history.replaceState) {
      history.replaceState(null, '', '#top');
    }
  });

  // Reset mobile navigation when switching to desktop.
  const desktopQuery = window.matchMedia('(min-width: 821px)');

  desktopQuery.addEventListener?.('change', event => {
    if (event.matches) closeNav();
  });

  // Certificate image viewer
  const certificateDialog = document.querySelector('#certificate-lightbox');
  const certificateImage = document.querySelector('#certificate-lightbox-image');
  const certificateTitle = document.querySelector('#certificate-lightbox-title');
  const certificateClose = document.querySelector('.certificate-lightbox-close');

  document.querySelectorAll('.certificate-preview').forEach((button) => {
    button.addEventListener('click', () => {
      if (!certificateDialog || !certificateImage || !certificateTitle) return;

      certificateImage.src = button.dataset.certificateImage;
      certificateImage.alt = button.dataset.certificateTitle;
      certificateTitle.textContent = button.dataset.certificateTitle;

      certificateDialog.showModal();
    });
  });

  certificateClose?.addEventListener('click', () => {
    certificateDialog?.close();
  });

  certificateDialog?.addEventListener('click', (event) => {
    if (event.target === certificateDialog) {
      certificateDialog.close();
    }
  });

  certificateDialog?.addEventListener('close', () => {
    if (certificateImage) {
      certificateImage.src = '';
    }
  });
})();
