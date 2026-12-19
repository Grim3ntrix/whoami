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

    if (themeLabel) themeLabel.textContent = light ? 'Dark mode' : 'Light mode';

    themeMeta?.setAttribute('content', light ? '#F2F3ED' : '#0B0D0C');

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

  // Keep in-page navigation native. The browser handles scrolling;
  // this listener only closes the mobile menu after a section is selected.
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', () => {
      if (anchor !== backToTop) closeNav();
    });
  });

  // Cache section positions outside the scroll handler. Reading every section's
  // layout on every wheel event can cause repeated synchronous layout work.
  const sectionLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const navSections = sectionLinks
    .map(link => ({
      link,
      section: document.getElementById(link.hash.slice(1)),
      top: 0
    }))
    .filter(item => item.section);

  let headerHeight = 0;

  function refreshSectionPositions() {
    headerHeight = document.querySelector('.top')?.getBoundingClientRect().height ?? 0;

    navSections.forEach(item => {
      item.top = item.section.getBoundingClientRect().top + window.scrollY;
    });

    updateActiveSection();
  }

  function updateActiveSection() {
    const marker = window.scrollY + headerHeight + Math.min(window.innerHeight * 0.32, 260);
    let activeLink = null;

    for (const item of navSections) {
      if (item.top <= marker) activeLink = item.link;
      else break;
    }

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

  // Coalesce scroll work to at most one update per animation frame.
  let scrollUpdateQueued = false;

  window.addEventListener('scroll', () => {
    if (scrollUpdateQueued) return;

    scrollUpdateQueued = true;
    window.requestAnimationFrame(() => {
      const scrollPosition = window.scrollY;
      updateScrollControls(scrollPosition);
      updateActiveSection();
      scrollUpdateQueued = false;
    });
  }, { passive: true });

  window.addEventListener('resize', refreshSectionPositions, { passive: true });
  window.addEventListener('load', refreshSectionPositions, { once: true });

  updateScrollControls();
  refreshSectionPositions();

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
