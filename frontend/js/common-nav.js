(function(){
  var links=[{label:"Home",href:"/index.html"},{label:"Destinations",href:"/destinations.html"},{label:"Packages",href:"/packages.html"},{label:"AI Planner",href:"/ai-planner.html"},{label:"Budget Calculator",href:"/budget-calculator.html"},{label:"AI Assistant",href:"/chatbot.html"},{label:"Dashboard",href:"/dashboard.html"}];
  var isLoggedIn=false;
  try{ isLoggedIn=!!localStorage.getItem("token"); }catch(e){}
  var path=location.pathname.split("/").pop()||"index.html";
  var isHome=path===""||path==="index.html";
  var activeMap={"destination.html":"destinations.html","package-detail.html":"packages.html","state.html":"destinations.html"};
  var active=activeMap[path]||path;
  document.querySelectorAll("nav,header nav,.navbar,.tm-navbar").forEach(function(n){n.remove();});
  /* Remove the now-empty static header shell too, otherwise it leaves a
     blank 72px bar between this navbar and the page hero/content. */
  document.querySelectorAll("header.tm-header").forEach(function(h){ if(!h.querySelector("nav")) h.remove(); });
  var nav=document.createElement("nav");
  nav.className="tm-common-nav";
  nav.style.cssText="display:flex;align-items:center;";
  var brand=document.createElement("a");
  brand.href="/index.html"; brand.className="tm-common-nav__brand";
  brand.innerHTML='<span class="tm-common-nav__logo"><i class="fas fa-compass"></i></span><span>TravelMind AI</span>';
  brand.style.cssText="font-weight:800;color:#ffffff;margin-right:auto;text-decoration:none;font-size:1.15rem;letter-spacing:-0.01em;";
  nav.appendChild(brand);
  links.forEach(function(l){
    var a=document.createElement("a");
    a.href=l.href; a.textContent=l.label;
    a.className="tm-common-nav__link"+(l.href==="/"+active?" tm-common-nav__link--active":"");
    nav.appendChild(a);
  });
  if(isLoggedIn){
    var profileLink=document.createElement("a");
    profileLink.href="/profile.html";
    profileLink.innerHTML='<i class="fas fa-user" style="margin-right:6px;"></i>Profile';
    profileLink.className="tm-common-nav__link"+(active==="profile.html"?" tm-common-nav__link--active":"");
    nav.appendChild(profileLink);
  } else {
    ["Login","Register"].forEach(function(lbl){
      var a=document.createElement("a");
      a.href="/"+lbl.toLowerCase()+".html"; a.textContent=lbl;
      a.className="tm-common-nav__link "+(lbl==="Register"?"tm-common-nav__link--cta":"tm-common-nav__link--ghost")+(("/"+active)==="/"+lbl.toLowerCase()+".html"?" tm-common-nav__link--active":"");
      nav.appendChild(a);
    });
  }
  document.body.insertBefore(nav,document.body.firstChild);
})();

/* Unified site footer — identical on every page: brand centred on top,
 * quick links on the left, contact details on the right. */
(function(){
  if(!document.querySelector('link[href*="Plus+Jakarta+Sans"]')){
    var fl=document.createElement('link');
    fl.rel='stylesheet';
    fl.href='https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap';
    document.head.appendChild(fl);
  }
  var existing=document.querySelector('footer.tm-footer');
  if(existing) existing.remove();
  var footer=document.createElement('footer');
  footer.className='tm-footer tm-site-footer';
  footer.innerHTML=
    '<div class="tm-footer-main tm-footer-main--centered">'+
      '<nav class="tm-footer-nav--left" aria-label="Footer">'+
        '<h6 class="tm-footer-heading">Explore</h6>'+
        '<ul class="tm-footer-links">'+
          '<li><a href="/destinations.html"><i class="fas fa-map-marker-alt"></i>Destinations</a></li>'+
          '<li><a href="/packages.html"><i class="fas fa-box"></i>Packages</a></li>'+
          '<li><a href="/ai-planner.html"><i class="fas fa-brain"></i>AI Planner</a></li>'+
          '<li><a href="/budget-calculator.html"><i class="fas fa-calculator"></i>Budget Calculator</a></li>'+
        '</ul>'+
      '</nav>'+
      '<div class="tm-footer-brand-block">'+
        '<a class="tm-footer-brand" href="/index.html"><i class="fas fa-compass"></i> TravelMind AI</a>'+
        '<p class="tm-footer-text">Plan smarter. Travel better. AI-powered itineraries, smart budgets and handpicked destinations for every kind of traveler.</p>'+
        '<div class="tm-social-links tm-footer-social">'+
          '<a href="#" aria-label="Twitter"><i class="fab fa-twitter"></i></a>'+
          '<a href="#" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>'+
          '<a href="#" aria-label="Instagram"><i class="fab fa-instagram"></i></a>'+
          '<a href="#" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>'+
        '</div>'+
      '</div>'+
      '<div class="tm-footer-contact--right">'+
        '<h6 class="tm-footer-heading">Contact Us</h6>'+
        '<div class="tm-footer-contact-row">'+
          '<a href="mailto:support@travelmind.ai"><i class="fas fa-envelope"></i>support@travelmind.ai</a>'+
          '<a href="tel:+919876543210"><i class="fas fa-phone"></i>+91 98765 43210</a>'+
          '<span><i class="fas fa-map-marker-alt"></i>Bengaluru, India</span>'+
        '</div>'+
      '</div>'+
    '</div>'+
    '<hr class="tm-footer-divider">'+
    '<div class="tm-footer-bottom">'+
      '<p class="tm-footer-copy">&copy; 2026 TravelMind AI. All rights reserved.</p>'+
      '<p class="tm-footer-copy">Plan Smarter. Travel Better.</p>'+
    '</div>';
  document.body.appendChild(footer);
})();
