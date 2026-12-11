(function () {
  'use strict';

  const PAGE_EFFECTS = {
    'destinations.html': {
      image: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1600&q=80',
      title: 'Find Your Next Escape',
      subtitle: 'Explore handpicked destinations across India and beyond.'
    },
    'packages.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
      title: 'Curated Journeys',
      subtitle: 'Thoughtfully designed travel packages for every kind of traveler.'
    },
    'ai-planner.html': {
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&q=80',
      title: 'Plan Smarter with AI',
      subtitle: 'Personalized itineraries tailored to your interests, pace and budget.'
    },
    'itinerary.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
      title: 'Your Travel Plans',
      subtitle: 'All your saved itineraries and day-by-day plans in one place.'
    },
    'booking.html': {
      image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=1600&q=80',
      title: 'Book Your Trip',
      subtitle: 'Reserve your package and get ready for an unforgettable journey.'
    },
    'my-bookings.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
      title: 'Your Adventures',
      subtitle: 'Manage, review and track all of your travel bookings.'
    },
    'dashboard.html': {
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1600&q=80',
      title: 'Your Travel HQ',
      subtitle: 'Welcome back — plan, book and explore with AI-powered recommendations.'
    },
    'chatbot.html': {
      image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&q=80',
      title: 'Travel, Simplified',
      subtitle: 'Chat with our AI assistant about destinations, budgets and itineraries.'
    },
    'destination.html': {
      image: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1600&q=80',
      title: 'Destination Details',
      subtitle: 'Discover what makes this place special and plan your visit.'
    },
    'payments.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
      title: 'Secure Checkout',
      subtitle: 'Choose a payment method and complete your booking in seconds.'
    },
    'profile.html': {
      image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=1600&q=80',
      banner: false
    },
    'login.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
      auth: true
    },
    'register.html': {
      image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80',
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
    footer.className = 'tm-footer tm-footer-enhanced tm-site-footer';
    footer.innerHTML = `
      <div class="tm-footer-main tm-footer-main--centered">
        <nav class="tm-footer-nav--left" aria-label="Footer">
          <h6 class="tm-footer-heading">Explore</h6>
          <ul class="tm-footer-links">
            <li><a href="/destinations.html"><i class="fas fa-map-marker-alt"></i>Destinations</a></li>
            <li><a href="/packages.html"><i class="fas fa-box"></i>Packages</a></li>
            <li><a href="/ai-planner.html"><i class="fas fa-brain"></i>AI Planner</a></li>
            <li><a href="/budget-calculator.html"><i class="fas fa-calculator"></i>Budget Calculator</a></li>
          </ul>
        </nav>
        <div class="tm-footer-brand-block">
          <a class="tm-footer-brand" href="/index.html"><i class="fas fa-compass"></i> TravelMind AI</a>
          <p class="tm-footer-text">Plan smarter. Travel better. AI-powered itineraries, smart budgets and handpicked destinations for every kind of traveler.</p>
          <div class="tm-social-links tm-footer-social">
            <a href="#" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>
            <a href="#" aria-label="Twitter"><i class="fab fa-twitter"></i></a>
            <a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>
            <a href="#" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>
          </div>
        </div>
        <div class="tm-footer-contact--right">
          <h6 class="tm-footer-heading">Contact Us</h6>
          <div class="tm-footer-contact-row">
            <a href="mailto:support@travelmind.ai"><i class="fas fa-envelope"></i>support@travelmind.ai</a>
            <a href="tel:+919876543210"><i class="fas fa-phone"></i>+91 98765 43210</a>
            <span><i class="fas fa-map-marker-alt"></i>Bengaluru, India</span>
          </div>
        </div>
      </div>
      <hr class="tm-footer-divider">
      <div class="tm-footer-bottom">
        <p class="tm-footer-copy">&copy; 2026 TravelMind AI. All rights reserved.</p>
        <p class="tm-footer-copy">Plan Smarter. Travel Better.</p>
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