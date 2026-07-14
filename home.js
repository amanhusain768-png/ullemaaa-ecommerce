/* ============================================================
   ULLEMAAA — home.js  (fixed: error handling, video, newsletter)
   ============================================================ */

/* ══════════ MASTER LIVE UPDATER ══════════ */
function applyLiveConfig(cfg) {
  if (!cfg) return;

  /* ── HERO TEXT ── */
  if (cfg.hero) {
    var h = cfg.hero;
    var hero = document.querySelector('.hero-inner');
    if (hero) {
      var ey = hero.querySelector('.eyebrow');
      if (ey && h.eyebrow) ey.textContent = h.eyebrow;
      var t = hero.querySelector('h1');
      if (t && h.title) t.innerHTML = h.title.replace(/,/, '<br>');
      var p = hero.querySelector('p');
      if (p && h.subtitle) p.textContent = h.subtitle;
      var btns = hero.querySelectorAll('.cta a');
      if (btns[0] && h.btnPrimary) { btns[0].querySelector('span').textContent = h.btnPrimary; btns[0].href = h.btnPrimaryLink || 'shop.html'; }
      if (btns[1] && h.btnSecondary) { btns[1].querySelector('span').textContent = h.btnSecondary; btns[1].href = h.btnSecondaryLink || 'about.html'; }
    }
  }

  /* ── TOPBAR ── */
  if (cfg.topbar && cfg.topbar.length) {
    var track = document.querySelector('.announce .track');
    if (track) {
      var all = cfg.topbar.concat(cfg.topbar);
      track.innerHTML = all.map(function (o) { return '<span>✦ ' + o + '</span>'; }).join('');
    }
  }

  /* ── CATEGORIES ── */
  if (cfg.categories && cfg.categories.items) {
    var sec = document.querySelector('.catcards');
    if (sec) {
      cfg.categories.items.forEach(function (item, i) {
        var card = sec.children[i];
        if (!card) return;
        if (item.image) {
          var inner = card.querySelector('.inner');
          if (inner) inner.style.backgroundImage = "url('" + item.image + "')";
        }
        var nameEl = card.querySelector('b');
        var subEl = card.querySelector('.lbl span');
        if (nameEl && item.name) nameEl.textContent = item.name;
        if (subEl && item.sub) subEl.textContent = item.sub;
        if (item.link) card.href = item.link;
      });
    }
  }

  /* ── PICK OF MONTH ── */
  if (cfg.pickOfMonth) {
    var pm = cfg.pickOfMonth;
    var fsc = document.querySelector('.feature .ftext');
    if (fsc) {
      var ey2 = fsc.querySelector('.eyebrow');
      if (ey2 && pm.eyebrow) ey2.textContent = pm.eyebrow;
      var h2 = fsc.querySelector('h2');
      if (h2) h2.innerHTML = (pm.title || 'Bin Sheikh') + ' <em>' + (pm.titleEm || 'Attar') + '</em>';
      var pp = fsc.querySelector('p');
      if (pp && pm.description) pp.textContent = pm.description;
      var btn = fsc.querySelector('.btn');
      if (btn && pm.price && btn.querySelector('span')) btn.querySelector('span').textContent = 'Shop Now — ₹' + pm.price;
      if (btn && pm.productId) btn.href = 'product.html?id=' + pm.productId;
    }
    var feat = document.querySelector('.feature');
    if (feat && pm.image) {
      var pmUrl = pm.image.indexOf('http') === 0 ? pm.image : encodeURI(pm.image);
      feat.style.setProperty('--feat-bg-img', "url('" + pmUrl + "')");
    }
  }

  /* ── SHIPPING / DISCOUNT (in announce bar) ── */
  if (cfg.shipping) {
    document.querySelectorAll('.announce .track span').forEach(function (sp) {
      if (sp.textContent.indexOf('Free Shipping Above') > -1)
        sp.textContent = '✦ Free Shipping Above ₹' + (cfg.shipping.freeShippingAbove || 999);
      if (sp.textContent.indexOf('Flat') > -1 && sp.textContent.indexOf('Off') > -1)
        sp.textContent = '✦ Flat ' + (cfg.shipping.flatDiscount || 25) + '% Off Sitewide';
    });
  }

  /* ── BRAND ── */
  if (cfg.brand) {
    var bt = document.querySelector('.brand .bt');
    if (bt && cfg.brand.tagline) {
      bt.innerHTML = (cfg.brand.name || 'ULLEMAAA') + '<small>' + cfg.brand.tagline + '</small>';
    }
  }

  /* ── CONTACT (footer) ── */
  if (cfg.contact) {
    var ct = cfg.contact;
    var fc = document.getElementById('footerContact');
    if (fc && (ct.phone || ct.email)) {
      fc.innerHTML = (ct.phone ? '📞 +91 ' + ct.phone : '') +
        (ct.phone && ct.email ? '<br>' : '') +
        (ct.email ? '✉ ' + ct.email : '');
    }
    var ig = document.getElementById('footerIG');
    if (ig && ct.instagramUrl) ig.href = ct.instagramUrl;
    var wa = document.getElementById('footerWA');
    if (wa && ct.whatsapp) wa.href = 'https://wa.me/91' + ct.whatsapp.replace(/\D/g, '');
  }

  /* ── CART DRAWER HEADER ── */
  if (cfg.categoryBanners && cfg.categoryBanners['Cart Drawer']) {
    document.querySelectorAll('[data-cart-header]').forEach(function (el) {
      el.style.backgroundImage = "url('" + cfg.categoryBanners['Cart Drawer'] + "')";
    });
  }

  /* ── DUO — local data only (no Firebase). Cards reference a product by
     id; image/name/price are resolved live from PRODUCTS, so editing a
     product in the admin Products section updates the Duo card too. ── */
  if (window.DUO_DATA) renderDuoSection(window.DUO_DATA);

  /* ── STORY ── */
  if (cfg.story) {
    var sec3 = document.querySelector('.story .wrap');
    if (sec3) {
      var ey3 = sec3.querySelector('.eyebrow');
      var h23 = sec3.querySelector('h2');
      var p3 = sec3.querySelector('p');
      if (ey3 && cfg.story.eyebrow) ey3.textContent = cfg.story.eyebrow;
      if (h23 && cfg.story.title) h23.textContent = cfg.story.title;
      if (p3 && cfg.story.text) p3.textContent = cfg.story.text;
    }
  }

  /* ── VIDEOS (text only — grid renders separately) ── */
  if (cfg.videos) {
    var ey4 = document.querySelector('[data-cfg="videos-eyebrow"]');
    var tv = document.querySelector('[data-cfg="videos-title"]');
    var sv = document.querySelector('[data-cfg="videos-sub"]');
    if (ey4 && cfg.videos.eyebrow) ey4.textContent = cfg.videos.eyebrow;
    if (tv && cfg.videos.title) tv.textContent = cfg.videos.title;
    if (sv && cfg.videos.subtitle) sv.textContent = cfg.videos.subtitle;
    if (cfg.videos.items) renderVideos();
  }
}

/* ══════════ DUO / SIGNATURE COLLECTION ══════════
   Local data only (duo-data.js) — no Firebase, no third-party host.
   Each card stores only {productId, badge, title, desc, sections}; image,
   default name, price and size are resolved live from PRODUCTS so any
   product edit is reflected automatically wherever the card is shown. */
var _duoAllCards = [];
function escDuo(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function resolveDuoCard(card) {
  var p = (window.PRODUCTS || []).find(function (x) { return x.id === card.productId; });
  if (!p) return null;
  var s = (p.sizes && p.sizes[0]) || {};
  return {
    image: (p.images && p.images[0]) || 'logo.webp',
    alt: p.name,
    badge: card.badge || p.badge || '',
    title: card.title || p.name,
    desc: card.desc || p.desc || '',
    price: s.price || 0,
    size: s.label || '',
    link: 'product.html?id=' + p.id,
    sections: card.sections || []
  };
}
function duoRowHTML(c, idx) {
  var imgBox = '<div class="duo-img-box"><img src="' + c.image + '" alt="' + escDuo(c.alt) + '" width="500" height="500" loading="lazy" decoding="async" onerror="this.src=\'logo.webp\'"></div>';
  var infoBox = '<div class="duo-info-box">' +
    (c.badge ? '<div class="duo-tag">' + escDuo(c.badge) + '</div>' : '') +
    '<h3>' + c.title + '</h3>' +
    (c.desc ? '<p>' + escDuo(c.desc) + '</p>' : '') +
    '<a href="' + c.link + '" class="duo-price-link"><div class="duo-price">₹' + c.price + ' <span>' + escDuo(c.size) + '</span></div></a>' +
    '<div class="duo-cta">Tap price to explore →</div>' +
    '</div>';
  var rowClass = (idx % 2 === 0) ? 'duo-row duo-row-a' : 'duo-row duo-row-b';
  var inner = (idx % 2 === 0) ? (imgBox + infoBox) : (infoBox + imgBox);
  return '<div class="' + rowClass + '">' + inner + '</div>';
}
function renderDuoGrid(filterSection) {
  var grid = document.getElementById('duoGrid');
  if (!grid) return;
  var cards = _duoAllCards.filter(function (c) {
    return !filterSection || filterSection === 'All' || (c.sections && c.sections.indexOf(filterSection) !== -1);
  });
  if (!cards.length) cards = _duoAllCards; /* never show an empty section */
  grid.innerHTML = cards.map(duoRowHTML).join('');
}
function renderDuoSection(data) {
  if (!data || !data.cards || !data.cards.length) return;
  var eyEl = document.querySelector('[data-duo="eyebrow"]');
  var titEl = document.querySelector('[data-duo="title"]');
  if (eyEl && data.eyebrow) eyEl.textContent = data.eyebrow;
  if (titEl && data.title) titEl.textContent = data.title;

  _duoAllCards = data.cards.map(resolveDuoCard).filter(Boolean);
  if (!_duoAllCards.length) return;

  /* Build section filter chips only if at least one card actually uses
     Display In Sections tagging — otherwise the homepage looks exactly
     as before (no chips, all cards shown, zero visual change). */
  var usedSections = [];
  _duoAllCards.forEach(function (c) { (c.sections || []).forEach(function (s) { if (usedSections.indexOf(s) === -1) usedSections.push(s); }); });
  var chipsWrap = document.getElementById('duoChips');
  if (chipsWrap && usedSections.length) {
    var allOpts = ['All'].concat(usedSections);
    chipsWrap.style.display = 'flex';
    chipsWrap.innerHTML = allOpts.map(function (s, i) {
      return '<button type="button" class="duo-chip' + (i === 0 ? ' active' : '') + '" data-sec="' + escDuo(s) + '" style="padding:8px 18px;border-radius:99px;border:1px solid var(--line-gold);background:' + (i === 0 ? 'var(--maroon)' : 'transparent') + ';color:' + (i === 0 ? '#fff' : 'var(--text)') + ';font-size:12px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:.2s">' + escDuo(s) + '</button>';
    }).join('');
    chipsWrap.querySelectorAll('.duo-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        chipsWrap.querySelectorAll('.duo-chip').forEach(function (b) { b.classList.remove('active'); b.style.background = 'transparent'; b.style.color = 'var(--text)'; });
        btn.classList.add('active'); btn.style.background = 'var(--maroon)'; btn.style.color = '#fff';
        renderDuoGrid(btn.getAttribute('data-sec'));
      });
    });
  }
  renderDuoGrid('All');
}

/* ══════════ VIDEO GRID ══════════ */
/* ══════════ VIDEO LIGHTBOX ══════════ */
function openVideoLightbox(videoSrc, productUrl) {
  var existing = document.getElementById('vidLightbox');
  if (existing) existing.remove();

  var lb = document.createElement('div');
  lb.id = 'vidLightbox';
  lb.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:9000;display:flex;align-items:center;justify-content:center;padding:20px;animation:vidLbIn .25s ease';
  lb.innerHTML =
    '<style>@keyframes vidLbIn{from{opacity:0;transform:scale(.95)}to{opacity:1;transform:scale(1)}}</style>' +
    '<div style="position:relative;max-width:min(400px,92vw);width:100%">' +
      '<video id="lbVideo" src="' + videoSrc + '" controls autoplay playsinline webkit-playsinline ' +
        'style="width:100%;border-radius:16px;max-height:82vh;background:#000;display:block;box-shadow:0 30px 80px rgba(0,0,0,.8)"></video>' +
      '<button onclick="closeVideoLightbox()" ' +
        'style="position:absolute;top:-14px;right:-14px;width:38px;height:38px;border-radius:50%;background:#fff;border:none;font-size:20px;cursor:pointer;display:grid;place-items:center;box-shadow:0 4px 16px rgba(0,0,0,.4);line-height:1;z-index:1">×</button>' +
    '</div>';

  /* Close on backdrop click */
  lb.addEventListener('click', function(e) { if (e.target === lb) closeVideoLightbox(); });
  document.body.appendChild(lb);
  document.body.style.overflow = 'hidden';

  /* Keyboard Escape */
  lb._keyHandler = function(e) { if (e.key === 'Escape') closeVideoLightbox(); };
  document.addEventListener('keydown', lb._keyHandler);
}

function closeVideoLightbox() {
  var lb = document.getElementById('vidLightbox');
  if (!lb) return;
  var vid = lb.querySelector('video');
  if (vid) { vid.pause(); vid.src = ''; }
  document.removeEventListener('keydown', lb._keyHandler);
  lb.remove();
  document.body.style.overflow = '';
}
window.openVideoLightbox = openVideoLightbox;
window.closeVideoLightbox = closeVideoLightbox;

/* ══════════ RENDER VIDEOS ══════════ */
function renderVideos() {
  var cfg = window.SITE_CONFIG;
  var grid = document.getElementById('videoGrid');
  if (!grid) return;
  var items = (cfg && cfg.videos && cfg.videos.items) ? cfg.videos.items : [];

  if (!items.length) {
    grid.innerHTML = [1,2,3,4].map(function(n){
      return '<div class="video-card placeholder"><div class="vid-wrap" style="aspect-ratio:9/16;background:#1a1e15;border-radius:18px;display:grid;place-items:center"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(167,184,90,.5)" stroke-width="1.5"><polygon points="6 4 20 12 6 20 6 4"/></svg></div><div class="v-info"><div class="meta"><div class="pname">Review ' + n + '</div></div></div></div>';
    }).join('');
    return;
  }

  grid.innerHTML = items.map(function(v, i) {
    var prodImg = v.productImage
      ? '<div class="pthumb"><img src="' + v.productImage + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'pthumb-default\');this.style.display=\'none\'"></div>'
      : '<div class="pthumb pthumb-default"></div>';
    var productUrl = v.productId ? 'product.html?id=' + encodeURIComponent(v.productId) : 'shop.html';
    var linkUrl = v.customCardLink || productUrl;
    var videoSrc = (v.video || '').replace(/'/g, '%27');
    var vidClick = v.customCardLink
      ? "window.location.href='" + v.customCardLink.replace(/'/g, '%27') + "'"
      : "openVideoLightbox('" + videoSrc + "','" + productUrl + "')";

    return [
      '<div class="video-card" data-vidx="' + i + '">',
        /* Video area — custom card link redirects directly; otherwise opens lightbox */
        '<div class="vid-wrap" style="cursor:pointer;position:relative"',
          ' onclick="' + vidClick + '">',
          '<video class="auto-vid" muted loop playsinline preload="none" webkit-playsinline>',
            '<source src="' + (v.video || '') + '" type="video/mp4">',
          '</video>',
          '<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:52px;height:52px;border-radius:50%;background:rgba(255,255,255,.9);display:grid;place-items:center;pointer-events:none;box-shadow:0 6px 20px rgba(0,0,0,.5)">',
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="#1a1e15"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
          '</div>',
        '</div>',
        /* Product bar — links to custom card page if set, else product page */
        '<a href="' + linkUrl + '" class="v-info" onclick="event.stopPropagation()" style="display:flex;align-items:center;gap:12px;text-decoration:none">',
          prodImg,
          '<div class="meta" style="flex:1;min-width:0">',
            '<div class="pname">' + (v.productName || 'Ullemaaa Attar') + '</div>',
            (v.price ? '<div class="pprice">\u20b9' + v.price + '</div>' : ''),
          '</div>',
          '<div class="v-arrow" style="flex-shrink:0">\u2192</div>',
        '</a>',
      '</div>'
    ].join('');
  }).join('');

  /* Muted autoplay on scroll — preview only */
  if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function(entries) {
      entries.forEach(function(e) {
        var vid = e.target.querySelector('video.auto-vid');
        if (!vid) return;
        if (e.isIntersecting) {
          vid.muted = true;
          var p = vid.play();
          if (p && p.catch) p.catch(function(){});
        } else {
          vid.pause();
        }
      });
    }, { threshold: 0.25 });
    document.querySelectorAll('.video-card').forEach(function(c) { io2.observe(c); });
  }
}

/* ══════════ REVIEW MODAL ══════════ */
var _selectedRating = 0;

function openReviewForm() {
  var modal = document.getElementById('reviewModal');
  if (!modal) { modal = buildReviewModal(); document.body.appendChild(modal); }
  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  setRating(5);
}

function closeReviewForm() {
  var modal = document.getElementById('reviewModal');
  if (modal) modal.style.display = 'none';
  document.body.style.overflow = '';
}

function setRating(n) {
  _selectedRating = n;
  document.querySelectorAll('.star-pick').forEach(function (s) {
    s.setAttribute('fill', +s.getAttribute('data-v') <= n ? '#4a5320' : '#ddd');
  });
}

function buildReviewModal() {
  var div = document.createElement('div');
  div.id = 'reviewModal';
  div.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(26,30,21,.7);z-index:400;align-items:center;justify-content:center;padding:20px';
  div.innerHTML =
    '<div style="background:var(--ivory);border-radius:20px;max-width:480px;width:100%;padding:32px;box-shadow:0 30px 80px rgba(0,0,0,.4);position:relative;max-height:90vh;overflow-y:auto">' +
      '<button type="button" onclick="closeReviewForm()" aria-label="Close" style="position:absolute;top:16px;right:18px;background:none;border:none;font-size:24px;color:var(--muted);cursor:pointer">×</button>' +
      '<h3 style="font-family:var(--display);font-size:26px;color:var(--maroon-deep);margin-bottom:4px">Leave a Review</h3>' +
      '<p style="font-size:13px;color:var(--muted);margin-bottom:22px">Share your experience with ULLEMAAA</p>' +
      '<div style="margin-bottom:18px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:8px;font-weight:500">Your Rating</div>' +
        '<div id="starPicker" style="display:flex;gap:6px;cursor:pointer">' +
          [1, 2, 3, 4, 5].map(function (v) { return '<svg class="star-pick" data-v="' + v + '" width="30" height="30" viewBox="0 0 24 24" fill="#ddd" stroke="none" onclick="setRating(' + v + ')"><polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9"/></svg>'; }).join('') +
        '</div></div>' +
      '<div style="margin-bottom:14px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Your Name</div>' +
        '<input id="revName" name="reviewerName" placeholder="" autocomplete="name" style="width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:8px;font-family:var(--body);font-size:14px;outline:none"></div>' +
      '<div style="margin-bottom:14px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Which Product?</div>' +
        '<select id="revProduct" style="width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:8px;font-family:var(--body);font-size:14px;outline:none;background:#fff">' +
          '<option value="General">ULLEMAAA (General)</option><option value="Hurain">Hurain</option><option value="Bin Sheikh">Bin Sheikh</option>' +
          '<option value="Turkish Oud">Turkish Oud</option><option value="Rouge">Rouge</option><option value="Purple Oud">Purple Oud</option>' +
          '<option value="6 Pcs Combo">6 Pcs Combo Gift Set</option><option value="3 Pcs Combo">3 Pcs Combo Gift Set</option>' +
        '</select></div>' +
      '<div style="margin-bottom:22px"><div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:6px">Your Review</div>' +
        '<textarea id="revText" name="reviewText" placeholder="Share your experience..." style="width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:8px;font-family:var(--body);font-size:14px;min-height:100px;resize:vertical"></textarea></div>' +
      '<button id="revSubmitBtn" onclick="submitReview()" style="width:100%;padding:14px;background:var(--maroon);color:#fff;border:none;border-radius:10px;font-family:var(--body);font-size:13px;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;font-weight:500">Submit Review</button>' +
      '<p style="text-align:center;font-size:11px;color:var(--muted);margin-top:10px">Reviews are moderated before publishing</p>' +
    '</div>';
  div.addEventListener('click', function (e) { if (e.target === div) closeReviewForm(); });
  return div;
}

function submitReview() {
  var name = (document.getElementById('revName') || {}).value || '';
  var text = (document.getElementById('revText') || {}).value || '';
  var product = (document.getElementById('revProduct') || {}).value || 'General';
  var btn = document.getElementById('revSubmitBtn');

  name = name.trim();
  text = text.trim();

  if (!_selectedRating) { if (typeof toast === 'function') toast('Please select a rating'); return; }
  if (!name) { if (typeof toast === 'function') toast('Please enter your name'); return; }
  if (text.length < 10) { if (typeof toast === 'function') toast('Please write at least 10 characters'); return; }

  /* Sanitize */
  var esc = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  if (btn) { btn.textContent = 'Submitting…'; btn.disabled = true; }

  var review = {
    name: esc(name), text: esc(text), product: esc(product),
    rating: _selectedRating, status: 'pending',
    date: new Date().toISOString(), createdAt: new Date().toISOString()
  };

  function doSave() {
    var prom;
    if (window._saveReview) {
      prom = window._saveReview(review);
    } else if (window.firebase && window.firebase.apps && window.firebase.apps.length) {
      prom = window.firebase.apps[0].firestore().collection('reviews').add(review);
    } else {
      /* Offline fallback — save to localStorage */
      try {
        var pending = JSON.parse(localStorage.getItem('ulle_pending_reviews') || '[]');
        pending.push(review);
        localStorage.setItem('ulle_pending_reviews', JSON.stringify(pending));
      } catch (e2) {}
      prom = Promise.resolve();
    }
    return (prom || Promise.resolve()).then(function () {
      if (btn) { btn.textContent = 'Submitted! ✓'; }
      setTimeout(function () {
        closeReviewForm();
        if (typeof toast === 'function') toast('Review submitted — Thank you! 🌹');
        if (btn) { btn.textContent = 'Submit Review'; btn.disabled = false; }
      }, 1000);
    }).catch(function (err) {
      console.warn('Review save error:', err);
      /* Still thank the user — save locally */
      try {
        var p2 = JSON.parse(localStorage.getItem('ulle_pending_reviews') || '[]');
        p2.push(review);
        localStorage.setItem('ulle_pending_reviews', JSON.stringify(p2));
      } catch (e3) {}
      if (btn) { btn.textContent = 'Submit Review'; btn.disabled = false; }
      closeReviewForm();
      if (typeof toast === 'function') toast('Review submitted — Thank you! 🌹');
    });
  }

  if (window._firebaseReady) {
    doSave();
  } else {
    window._firebaseQueue = window._firebaseQueue || [];
    window._firebaseQueue.push(function () { doSave(); });
    /* Don't make user wait for Firebase */
    setTimeout(function () {
      if (btn) { btn.textContent = 'Submitted! ✓'; }
      setTimeout(function () {
        closeReviewForm();
        if (typeof toast === 'function') toast('Review submitted — Thank you! 🌹');
        if (btn) { btn.textContent = 'Submit Review'; btn.disabled = false; }
      }, 1000);
    }, 200);
  }
}

function loadReviews() {
  var grid = document.getElementById('reviewsGrid');
  if (!grid) return;

  var retries = 0;
  function tryLoad() {
    try {
      if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) {
        if (retries++ < 15) setTimeout(tryLoad, 500);
        return;
      }
      var db = window.firebase.apps[0].firestore();
      db.collection('reviews').where('status', '==', 'approved')
        .onSnapshot(function (snap) {
          if (snap.empty) return; /* Keep static fallback */
          var stars = function (n) {
            return Array(parseInt(n) || 5).fill('<svg width="15" height="15" viewBox="0 0 24 24" fill="#4a5320" stroke="none"><polygon points="12 2 15 9 22 9 17 14 19 21 12 17 5 21 7 14 2 9 9 9"/></svg>').join('');
          };
          var esc2 = function (s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;'); };
          var docs = snap.docs.map(function (d) { return d.data(); })
            .sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); })
            .slice(0, 6);
          grid.innerHTML = docs.map(function (r) {
            return '<div class="rev"><div class="stars" style="display:flex;gap:3px;margin-bottom:14px">' + stars(r.rating || 5) + '</div>' +
              '<p>"' + esc2(r.text) + '"</p>' +
              '<div class="who"><b>' + esc2(r.name) + '</b> · ' + esc2(r.product || 'ULLEMAAA') + '</div></div>';
          }).join('');
        }, function (err) {
          console.warn('Reviews listener error:', err.code || err.message);
          /* Silently keep static fallback cards */
        });
    } catch (e) {
      console.warn('loadReviews exception:', e);
    }
  }
  tryLoad();
}

/* ══════════ INIT ══════════ */
(function () {
  function waitForFB() {
    if (window.firebase && window.firebase.apps && window.firebase.apps.length) loadReviews();
    else setTimeout(waitForFB, 400);
  }
  if (document.readyState !== 'loading') waitForFB();
  else document.addEventListener('DOMContentLoaded', waitForFB);

  if (document.readyState !== 'loading') renderVideos();
  else document.addEventListener('DOMContentLoaded', renderVideos);

  window.addEventListener('siteConfigLoaded', function () { applyLiveConfig(window.SITE_CONFIG); });

  /* Backup poll every 30s for admin live updates */
  setInterval(function () {
    try {
      if (!window.firebase || !window.firebase.apps || !window.firebase.apps.length) return;
      window.firebase.apps[0].firestore().collection('siteConfig').doc('main').get()
        .then(function (doc) {
          if (doc.exists) {
            window.SITE_CONFIG = Object.assign({}, window.SITE_CONFIG, doc.data());
            applyLiveConfig(window.SITE_CONFIG);
          }
        }).catch(function () {});
    } catch (e) {}
  }, 30000);

  /* Expose for inline onclick handlers */
  window.openReviewForm = openReviewForm;
  window.closeReviewForm = closeReviewForm;
  window.setRating = setRating;
  window.submitReview = submitReview;
  window.applyLiveConfig = applyLiveConfig;
  window.renderVideos = renderVideos;
})();
