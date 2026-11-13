(function () {
  'use strict';

  const PAGE_EFFECTS = {
    'destinations.html': {
      image: '/images/2.1.jpg',
      title: 'Find Your Next Escape',
      subtitle: 'Explore handpicked destinations across India and beyond.'
    },
    'packages.html': {
      image: '/images/8.1.jpg',
      title: 'Curated Journeys',
      subtitle: 'Thoughtfully designed travel packages for every kind of traveler.'
    },
    'ai-planner.html': {
      image: '/images/11.1.jpg',
      title: 'Plan Smarter with AI',
      subtitle: 'Personalized itineraries tailored to your interests, pace and budget.'
    },
    'itinerary.html': {
      image: '/images/3.1.jpg',
      title: 'Your Travel Plans',
      subtitle: 'All your saved itineraries and day-by-day plans in one place.'
    },
    'booking.html': {
      image: '/images/9.1.jpg',
      title: 'Book Your Trip',
      subtitle: 'Reserve your package and get ready for an unforgettable journey.'
    },
    'my-bookings.html': {
      image: '/images/5.1.jpg',
      title: 'Your Adventures',
      subtitle: 'Manage, review and track all of your travel bookings.'
    },
    'dashboard.html': {
      image: '/images/10.1.jpg',
      title: 'Your Travel HQ',
      subtitle: 'Welcome back — plan, book and explore with AI-powered recommendations.'
    },
    'chatbot.html': {
      image: '/images/12.1.jpg',
      title: 'Travel, Simplified',
      subtitle: 'Chat with our AI assistant about destinations, budgets and itineraries.'
    },
    'destination.html': {
      image: '/images/1.1.jpg',
      title: 'Destination Details',
      subtitle: 'Discover what makes this place special and plan your visit.'
    },
    'payments.html': {
      image: '/images/8.1.jpg',
      title: 'Secure Checkout',
      subtitle: 'Choose a payment method and complete your booking in seconds.'
    },
    'profile.html': {
      image: '/images/11.1.jpg',
      banner: false
    },
    'login.html': {
      image: '/images/8.1.jpg',
      auth: true
    },
    'register.html': {
      image: '/images/8.1.jpg',
      auth: true
    }
  };

  const getPageFile = function () {
    const path = window.location.pathname;
    const file = path.substring(path.lastIndexOf('/') + 1);
    return file || 'index.html';
  };

  const pageFile = getPageFile();
  const config = PAGE_EFFECTS[pageFile];

  function addBackground(image) {
    if (!image) return;
    const bg = document.createElement('div');
    bg.className = 'tm-page-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.style.backgroundImage = "url('" + image + "')";
    document.body.prepend(bg);
  }

  function addBanner(cfg) {
    const main = document.querySelector('main');
    if (!main) return;

    const banner = document.createElement('section');
    banner.className = 'tm-page-banner';
    banner.setAttribute('aria-label', cfg.title || 'Page banner');
    banner.style.backgroundImage = "url('" + cfg.image + "')";
    banner.innerHTML =
      '<div class="container tm-page-banner-content">' +
        '<p class="tm-page-banner-eyebrow">TravelMind AI</p>' +
        '<div class="tm-page-banner-title">' + (cfg.title || '') + '</div>' +
        '<p class="tm-page-banner-subtitle">' + (cfg.subtitle || '') + '</p>' +
      '</div>';

    main.prepend(banner);
  }

  const REVEAL_SELECTOR = [
    '.card',
    '.tm-card',
    '.stat-card',
    '.action-card',
    '.destination-card',
    '.package-card',
    '.review-card',
    '.itinerary-card',
    '.profile-card',
    '.payment-card',
    '.tm-section',
    '.tm-dest-card',
    '.hero-dest-card'
  ].join(',');

  let observer = null;

  function revealElement(el) {
    if (!el || el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    if (observer) observer.observe(el);
  }

  function setupRevealObserver() {
    const elements = document.querySelectorAll(REVEAL_SELECTOR);

    if (!('IntersectionObserver' in window)) {
      elements.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    elements.forEach(function (el, i) {
      revealElement(el);
      if (i % 4 !== 0) {
        el.style.transitionDelay = ((i % 4) * 70) + 'ms';
      }
    });

    const mutation = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.matches && node.matches(REVEAL_SELECTOR)) revealElement(node);
          if (node.querySelectorAll) {
            node.querySelectorAll(REVEAL_SELECTOR).forEach(revealElement);
          }
        });
      });
    });
    mutation.observe(document.body, { childList: true, subtree: true });
  }

  function setupFooter() {
    const existing = document.querySelector('body > footer');
    if (existing) existing.remove();

    const footer = document.createElement('footer');
    footer.className = 'tm-footer tm-footer-enhanced';
    footer.innerHTML = `
      <div class="container">
        <div class="tm-footer-main">
          <a class="tm-footer-brand" href="index.html"><i class="fas fa-compass"></i> TravelMind AI</a>
          <p class="tm-footer-text">Plan smarter. Travel better. AI-powered itineraries, smart budgets and handpicked destinations for every kind of traveler.</p>
          <div class="tm-social-links tm-footer-social">
            <a href="#" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
            <a href="#" aria-label="Twitter"><i class="fab fa-twitter"></i></a>
            <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
          </div>
          <div class="tm-footer-contact-row">
            <span><i class="fas fa-envelope"></i> support@travelmind.ai</span>
            <span><i class="fas fa-phone"></i> +91 98765 43210</span>
            <span><i class="fas fa-map-marker-alt"></i> Bengaluru, India</span>
          </div>
        </div>
        <hr class="tm-footer-divider">
        <div class="tm-footer-bottom">
          <p class="tm-footer-copy">&copy; 2026 TravelMind AI. All rights reserved.</p>
          <p class="tm-footer-copy">Plan Smarter. Travel Better.</p>
        </div>
      </div>`;
    document.body.appendChild(footer);
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.body.classList.add('page-ready');

    if (config) {
      if (config.auth) document.body.classList.add('tm-auth-page');
      addBackground(config.image);
      if (!config.auth && config.banner !== false) addBanner(config);
    }

    setupRevealObserver();
    setupFooter();
  });
})();