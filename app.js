/* ===================== ULLEMAAA — App Engine ===================== */

/* ---------- storage shim (works hosted + in preview) ---------- */
var Store = (function () {
  var mem = {};
  var ok = true;
  try { var k = '__t'; localStorage.setItem(k, '1'); localStorage.removeItem(k); } catch (e) { ok = false; }
  return {
    get: function (key) { try { return ok ? localStorage.getItem(key) : (mem[key] !== undefined ? mem[key] : null); } catch (e) { return mem[key] !== undefined ? mem[key] : null; } },
    set: function (key, val) { try { ok ? localStorage.setItem(key, val) : (mem[key] = val); } catch (e) { mem[key] = val; } }
  };
})();

/* ---------- analytics: GA4 + Meta Pixel + Firestore counter ---------- */
var ANALYTICS_FB_EVENT_MAP = { add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout', purchase: 'Purchase', view_item: 'ViewContent' };
function trackAnalyticsEvent(eventName, params) {
  params = params || {};
  try { if (window.gtag) window.gtag('event', eventName, params); } catch (e) {}
  try { if (window.fbq) window.fbq('track', ANALYTICS_FB_EVENT_MAP[eventName] || eventName, params); } catch (e) {}
  try {
    if (window._firebaseReady && window.firebase && window.firebase.apps && window.firebase.apps.length) {
      var db = window.firebase.apps[0].firestore();
      var inc = window.firebase.firestore.FieldValue.increment(1);
      var field = eventName === 'add_to_cart' ? 'addToCart' : eventName === 'begin_checkout' ? 'checkouts' : eventName === 'purchase' ? 'purchases' : null;
      if (field) {
        var update = {}; update[field] = inc;
        db.collection('analytics_summary').doc('main').set(update, { merge: true }).catch(function () {});
      }
    }
  } catch (e) {}
}

/* ---------- product catalogue ---------- */
var PRODUCTS = window.PRODUCTS || [];

/* Initialize shipping config */
(function () {
  var cfg = window.SITE_CONFIG || {};
  var s = cfg.shipping || {};
  window._freeAbove = s.freeShippingAbove || 999;
  window._shipFee = s.shippingFee || 60;
  window._flatDisc = s.flatDiscount || 25;
})();

/* ── Firebase live config reload ── */
window.addEventListener('siteConfigLoaded', function () {
  if (window.SITE_CONFIG && window.SITE_CONFIG.topbar) {
    var track = document.querySelector('.announce .track');
    if (track) {
      var offers = window.SITE_CONFIG.topbar.concat(window.SITE_CONFIG.topbar);
      track.innerHTML = offers.map(function (o) { return '<span>✦ ' + o + '</span>'; }).join('');
    }
  }
  // Trust bar live update
  var cfg2 = window.SITE_CONFIG;
  if (cfg2 && cfg2.trustBar && cfg2.trustBar.length) {
    cfg2.trustBar.forEach(function(item, i) {
      var t = document.querySelector('[data-trust-title="' + i + '"]');
      var s = document.querySelector('[data-trust-sub="' + i + '"]');
      if (t) t.textContent = item.title;
      if (s) s.textContent = item.sub;
    });
  }
  // Hero overlay darkness
  if (cfg2 && cfg2.heroOverlay != null) {
    var overlayEl = document.querySelector('[data-hero-overlay]');
    if (overlayEl) {
      var op = cfg2.heroOverlay;
      overlayEl.style.background = 'linear-gradient(rgba(32,35,26,' + op + '),rgba(32,35,26,' + op + '))';
    }
  }
  // "From ₹X" on cards — update dynamically rendered cards
  if (cfg2 && cfg2.showFromPrice) {
    document.querySelectorAll('#homeGrid .card-price-row .now, #shopGrid .card-price-row .now').forEach(function(el) {
      if (el.textContent && !el.textContent.startsWith('From')) {
        el.textContent = 'From ' + el.textContent;
      }
    });
  }
  var cfg = window.SITE_CONFIG;
  if (cfg && cfg.shipping) {
    window._freeAbove = cfg.shipping.freeShippingAbove || 999;
    window._shipFee = cfg.shipping.shippingFee || 60;
    window._flatDisc = cfg.shipping.flatDiscount || 25;
  }
  if (cfg && cfg.contact) {
    var ct = cfg.contact;
    if (ct.phone || ct.email) {
      document.querySelectorAll('[data-contact="footer-phone-email"]').forEach(function (el) {
        el.innerHTML = (ct.phone ? '+91 ' + ct.phone : '') + (ct.phone && ct.email ? '<br>' : '') + (ct.email || '');
      });
    }
    if (ct.instagramUrl) {
      document.querySelectorAll('[data-contact="footer-ig"]').forEach(function (el) { el.href = ct.instagramUrl; });
    }
    if (ct.whatsapp) {
      var waUrl = 'https://wa.me/91' + ct.whatsapp.replace(/\D/g, '');
      document.querySelectorAll('[data-contact="footer-wa"]').forEach(function (el) { el.href = waUrl; });
    }
  }
});

window.addEventListener('productsLoaded', function () {
  PRODUCTS = window.PRODUCTS || [];
  if (document.getElementById('shopGrid') && typeof renderShop === 'function') renderShop();
});

var CATEGORIES = ['Attar', 'Perfume Spray', 'Combo Sets', 'Bakhoor'];
var WHATSAPP = '919457844815';

/* ---------- helpers ---------- */
function inr(n) { return '₹' + Number(n).toLocaleString('en-IN'); }
function off(p, m) { return Math.round((1 - p / m) * 100); }
function findP(id) { return PRODUCTS.find(function (p) { return p.id === id; }); }
function qs(k) { return new URLSearchParams(location.search).get(k); }

/* SVG bottle placeholder */
function bottle(color, w) {
  w = w || 120;
  var h = Math.round(w * 1.42);
  return '<svg class="bottle" width="' + w + '" height="' + h + '" viewBox="0 0 120 170" fill="none" xmlns="http://www.w3.org/2000/svg">' +
    '<rect x="48" y="6" width="24" height="16" rx="3" fill="#3a2f1c"/>' +
    '<rect x="44" y="20" width="32" height="12" rx="2" fill="#7a8c2e"/>' +
    '<path d="M34 60c0-2 2-4 5-4h42c3 0 5 2 5 4v90c0 5-4 8-9 8H43c-5 0-9-3-9-8z" fill="' + color + '"/>' +
    '<rect x="42" y="86" width="36" height="44" rx="3" fill="#20231a" opacity=".9"/>' +
    '<text x="60" y="104" text-anchor="middle" fill="#7a8c2e" font-family="Cormorant Garamond,serif" font-size="13" font-weight="600">ULLE</text>' +
    '<text x="60" y="120" text-anchor="middle" fill="#7a8c2e" font-family="Cormorant Garamond,serif" font-size="13" font-weight="600">MAAA</text>' +
    '<ellipse cx="48" cy="70" rx="5" ry="22" fill="#fff" opacity=".22"/>' +
    '</svg>';
}

/* ---------- CART ---------- */
function getCart() { try { return JSON.parse(Store.get('ulle_cart') || '[]'); } catch (e) { return []; } }
function saveCart(c) { Store.set('ulle_cart', JSON.stringify(c)); updateBadges(); syncCartToFirebase(c); }
function cartCount() { return getCart().reduce(function (s, i) { return s + i.qty; }, 0); }
function cartTotal() { return getCart().reduce(function (s, i) { return s + i.price * i.qty; }, 0); }

function addToCart(id, sizeIdx, qty) {
  sizeIdx = sizeIdx || 0;
  qty = qty || 1;
  if (!PRODUCTS.length && window.PRODUCTS && window.PRODUCTS.length) PRODUCTS = window.PRODUCTS;
  var p = findP(id);
  if (!p) { console.warn('Product not found:', id); return; }
  var size = p.sizes[sizeIdx];
  var key = id + '|' + sizeIdx;
  var cart = getCart();
  var ex = cart.find(function (i) { return i.key === key; });
  if (ex) { ex.qty += qty; } else {
    cart.push({ key: key, id: id, name: p.name, size: size.label, price: size.price, liquid: p.liquid, img: p.images && p.images[0], qty: qty });
  }
  saveCart(cart);
  trackAnalyticsEvent('add_to_cart', { item_name: p.name, value: size.price, currency: 'INR' });
  renderCartDrawer();
  openDrawer('cartDrawer');
  toast(p.name + ' added to cart 🛒');
}

function changeQty(key, d) {
  var cart = getCart();
  var it = cart.find(function (i) { return i.key === key; });
  if (!it) return;
  it.qty += d;
  if (it.qty < 1) return removeItem(key);
  saveCart(cart);
  renderCartDrawer();
  renderCartPage();
}

function removeItem(key) {
  saveCart(getCart().filter(function (i) { return i.key !== key; }));
  renderCartDrawer();
  renderCartPage();
  toast('Item removed');
}

/* Sync cart to Firebase for logged-in users */
function syncCartToFirebase(cart) {
  try {
    if (!window._firebaseReady || !window.firebase || !window.firebase.auth) return;
    var user = window.firebase.auth().currentUser;
    if (!user) return;
    var db = window.firebase.apps[0].firestore();
    db.collection('cart').doc(user.uid).set({ items: cart, updatedAt: new Date().toISOString() }, { merge: true }).catch(function (e) {
      console.warn('Cart sync error:', e);
    });
  } catch (e) { /* silent fail */ }
}

/* Load cart from Firebase on login */
window.addEventListener('firebaseReady', function () {
  try {
    if (!window.firebase || !window.firebase.auth) return;
    window.firebase.auth().onAuthStateChanged(function (user) {
      if (!user) return;
      var db = window.firebase.apps[0].firestore();
      db.collection('cart').doc(user.uid).get().then(function (doc) {
        if (doc.exists && doc.data().items && doc.data().items.length) {
          var local = getCart();
          if (!local.length) {
            Store.set('ulle_cart', JSON.stringify(doc.data().items));
            updateBadges();
            renderCartDrawer();
          }
        }
      }).catch(function (e) { console.warn('Cart load error:', e); });
    });
  } catch (e) { /* silent */ }
});

/* ---------- WISHLIST ---------- */
function getWish() { try { return JSON.parse(Store.get('ulle_wish') || '[]'); } catch (e) { return []; } }

function toggleWish(id, el) {
  var w = getWish();
  if (w.indexOf(id) !== -1) {
    w = w.filter(function (x) { return x !== id; });
    toast('Removed from wishlist');
  } else {
    w.push(id);
    toast('Added to wishlist ♥');
  }
  Store.set('ulle_wish', JSON.stringify(w));
  if (el) el.classList.toggle('liked', w.indexOf(id) !== -1);
  updateBadges();
  syncWishToFirebase(w);
}

function isWished(id) { return getWish().indexOf(id) !== -1; }

function syncWishToFirebase(wish) {
  try {
    if (!window._firebaseReady || !window.firebase || !window.firebase.auth) return;
    var user = window.firebase.auth().currentUser;
    if (!user) return;
    var db = window.firebase.apps[0].firestore();
    db.collection('wishlist').doc(user.uid).set({ items: wish, updatedAt: new Date().toISOString() }, { merge: true }).catch(function () {});
  } catch (e) {}
}

/* ---------- badges ---------- */
function updateBadges() {
  document.querySelectorAll('[data-cart-count]').forEach(function (e) {
    var c = cartCount(); e.textContent = c; e.style.display = c ? 'grid' : 'none';
  });
  document.querySelectorAll('[data-wish-count]').forEach(function (e) {
    var c = getWish().length; e.textContent = c; e.style.display = c ? 'grid' : 'none';
  });
}

/* ---------- drawers / overlay ---------- */
function openDrawer(id) {
  var el = document.getElementById(id);
  if (!el) return;
  document.querySelectorAll('.drawer.open').forEach(function (d) {
    if (d.id !== id) d.classList.remove('open');
  });
  el.classList.add('open');
  var ov = document.getElementById('overlay');
  if (ov) ov.classList.add('open');
  if (!document.documentElement.classList.contains('no-scroll')) {
    var sy = Math.round(window.scrollY || pageYOffset || 0);
    document.documentElement.dataset.scrollY = sy;
    document.documentElement.classList.add('no-scroll');
    document.body.style.top = '-' + sy + 'px';
    document.body.style.position = 'fixed';
    document.body.style.width = '100%';
    document.body.style.overflow = 'hidden';
  }
  var db2 = el.querySelector('.dbody');
  if (db2) db2.scrollTop = 0;
}

function closeDrawers() {
  document.querySelectorAll('.drawer').forEach(function (d) { d.classList.remove('open'); });
  var ov = document.getElementById('overlay');
  if (ov) ov.classList.remove('open');
  var sy = parseInt(document.documentElement.dataset.scrollY || '0', 10);
  document.documentElement.classList.remove('no-scroll');
  document.body.style.top = '';
  document.body.style.position = '';
  document.body.style.width = '';
  document.body.style.overflow = '';
  window.scrollTo(0, sy);
}

/* ---------- search ---------- */
function openSearch() {
  var sy = Math.round(window.scrollY || pageYOffset || 0);
  document.documentElement.dataset.scrollY = sy;
  document.documentElement.classList.add('no-scroll');
  document.body.style.top = '-' + sy + 'px';
  document.body.style.position = 'fixed';
  document.body.style.width = '100%';
  document.body.style.overflow = 'hidden';
  var sw = document.getElementById('searchwrap');
  if (sw) sw.classList.add('open');
  setTimeout(function () { var inp = document.getElementById('searchInput'); if (inp) { inp.value = ''; inp.focus(); } }, 200);
}

function closeSearch() {
  var sw = document.getElementById('searchwrap');
  if (sw) sw.classList.remove('open');
  var sy = parseInt(document.documentElement.dataset.scrollY || '0', 10);
  document.documentElement.classList.remove('no-scroll');
  document.body.style.top = '';
  document.body.style.position = '';
  document.body.style.width = '';
  document.body.style.overflow = '';
  window.scrollTo(0, sy);
}

function runSearch(q) {
  var box = document.getElementById('sresults');
  if (!box) return;
  q = q.trim().toLowerCase();
  if (!q) { box.innerHTML = ''; return; }
  var hits = PRODUCTS.filter(function (p) {
    return p.name.toLowerCase().indexOf(q) !== -1 || p.cat.toLowerCase().indexOf(q) !== -1 || p.notes.join(' ').toLowerCase().indexOf(q) !== -1;
  });
  box.innerHTML = hits.length
    ? hits.map(function (p) { return '<a href="product.html?id=' + p.id + '"><span>' + p.name + ' <small style="color:var(--muted)">· ' + p.cat + '</small></span><span class="sp">' + inr(p.sizes[0].price) + '</span></a>'; }).join('')
    : '<div class="empty">No fragrances found for "<b>' + q.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</b>"</div>';
}

/* ---------- cart drawer render ---------- */
function renderCartDrawer() {
  var body = document.getElementById('cartBody');
  var foot = document.getElementById('cartFoot');
  if (!body) return;
  var cart = getCart();
  if (!cart.length) {
    body.innerHTML = '<div class="empty"><svg width="50" height="50" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M6 10h2l2 24h20l4-18H12"/><circle cx="18" cy="40" r="2"/><circle cx="34" cy="40" r="2"/></svg><p>Your cart is empty</p><a href="shop.html" class="btn ghost" style="margin-top:18px">Start Shopping</a></div>';
    if (foot) foot.style.display = 'none';
    return;
  }
  if (foot) foot.style.display = 'block';
  body.innerHTML = cart.map(function (i) {
    return '<div class="citem">' +
      '<div class="ci-img">' + (i.img ? '<img src="' + i.img + '" alt="" style="width:100%;height:100%;object-fit:contain">' : bottle(i.liquid || '#7a8c2e', 46)) + '</div>' +
      '<div><h4>' + i.name + '</h4><div class="ci-meta">' + i.size + '</div>' +
        '<div class="qtybox"><button onclick="changeQty(\'' + i.key + '\',-1)">−</button><span>' + i.qty + '</span><button onclick="changeQty(\'' + i.key + '\',1)">+</button></div>' +
      '</div>' +
      '<div style="text-align:right"><div class="ci-price">' + inr(i.price * i.qty) + '</div><button class="ci-remove" onclick="removeItem(\'' + i.key + '\')">Remove</button></div>' +
      '</div>';
  }).join('');
  if (foot) {
    foot.innerHTML = '<div class="subtotal"><span>Subtotal</span><b>' + inr(cartTotal()) + '</b></div>' +
      '<p class="note">Shipping & taxes at checkout. ' + (cartTotal() >= (window._freeAbove || 999) ? 'You qualify for FREE shipping!' : 'Add ' + inr((window._freeAbove || 999) - cartTotal()) + ' more for free shipping.') + '</p>' +
      '<a href="checkout.html" class="btn block">Checkout</a>' +
      '<a href="cart.html" class="btn ghost block" style="margin-top:10px">View Cart</a>';
  }
}

/* ---------- cart page render ---------- */
function renderCartPage() {
  var box = document.getElementById('cartPage');
  if (!box) return;
  var cart = getCart();
  if (!cart.length) {
    box.innerHTML = '<div class="empty" style="grid-column:1/-1"><svg width="60" height="60" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M8 12h3l2 28h26l5-22H15"/><circle cx="22" cy="46" r="2.5"/><circle cx="40" cy="46" r="2.5"/></svg><h3 style="color:var(--maroon-deep);margin:10px 0">Your cart is empty</h3><p>Looks like you haven\'t added anything yet.</p><a href="shop.html" class="btn" style="margin-top:20px">Explore Fragrances</a></div>';
    return;
  }
  box.innerHTML = '<div class="cart-items">' + cart.map(function (i) {
    return '<div class="citem" style="grid-template-columns:80px 1fr auto">' +
      '<div class="ci-img" style="width:80px;height:92px">' + (i.img ? '<img src="' + i.img + '" alt="" style="width:100%;height:100%;object-fit:contain">' : bottle(i.liquid || '#7a8c2e', 52)) + '</div>' +
      '<div><h4 style="font-size:16px">' + i.name + '</h4><div class="ci-meta">' + i.size + ' · ' + inr(i.price) + '</div>' +
        '<div class="qtybox"><button onclick="changeQty(\'' + i.key + '\',-1)">−</button><span>' + i.qty + '</span><button onclick="changeQty(\'' + i.key + '\',1)">+</button></div>' +
      '</div>' +
      '<div style="text-align:right"><div class="ci-price" style="font-size:19px">' + inr(i.price * i.qty) + '</div><button class="ci-remove" onclick="removeItem(\'' + i.key + '\')">Remove</button></div>' +
      '</div>';
  }).join('') + '</div>' +
    '<div class="summary" style="margin-top:0"><h3>Order Summary</h3>' +
    '<div class="sline"><span>Subtotal (' + cartCount() + ' items)</span><span>' + inr(cartTotal()) + '</span></div>' +
    '<div class="sline"><span>Shipping</span><span>' + (cartTotal() >= (window._freeAbove || 999) ? 'FREE' : inr(window._shipFee || 60)) + '</span></div>' +
    '<div class="sline tot"><span>Total</span><span>' + inr(cartTotal() + (cartTotal() >= (window._freeAbove || 999) ? 0 : (window._shipFee || 60))) + '</span></div>' +
    '<a href="checkout.html" class="btn block" style="margin-top:18px">Proceed to Checkout</a>' +
    '<a href="shop.html" class="btn ghost block" style="margin-top:10px">Continue Shopping</a></div>';
}

/* ---------- newsletter ---------- */
window.subNews = function () {
  var e = document.getElementById('newsEmail');
  var btn = document.querySelector('.footer-subscribe .btn, .news .btn');
  if (!e) return;
  var email = e.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    toast('Please enter a valid email');
    return;
  }
  /* Loading state */
  if (btn) { btn.disabled = true; var oldHtml = btn.innerHTML; btn.innerHTML = '<span>Subscribing…</span>'; }
  var finish = function (msg) {
    if (btn) { btn.disabled = false; btn.innerHTML = oldHtml || '<span>Subscribe</span>'; }
    toast(msg);
    e.value = '';
  };
  /* Save to Firebase */
  if (window._saveSubscriber) {
    window._saveSubscriber(email).then(function () { finish('Thanks for subscribing! 🌹'); }).catch(function () { finish('Thanks for subscribing! 🌹'); });
  } else if (window._firebaseReady === false) {
    /* Firebase not yet ready — queue it */
    window._firebaseQueue = window._firebaseQueue || [];
    window._firebaseQueue.push(function () {
      if (window._saveSubscriber) window._saveSubscriber(email).catch(function () {});
    });
    finish('Thanks for subscribing! 🌹');
  } else {
    finish('Thanks for subscribing! 🌹');
  }
  /* Also save to Google Sheets as fallback */
  try {
    fetch('https://script.google.com/macros/s/AKfycbxrbhxAUUrK_ph9DpKsJdF87jjeuK4NUWauDV8Yxpxk-JiA5yU4rIdkwO10n7D8_mwJdA/exec', {
      method: 'POST', mode: 'no-cors',
      body: JSON.stringify({ type: 'subscriber', email: email }),
      headers: { 'Content-Type': 'text/plain' }
    }).catch(function () {});
  } catch (ex) {}
};

/* ---------- toast ---------- */
var _tt;
function toast(msg) {
  var t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(_tt);
  _tt = setTimeout(function () { t.classList.remove('show'); }, 2300);
}

/* ---------- product card HTML ---------- */
var _cQtys = {};
function getCardQty(id) { return _cQtys[id] || 1; }
function cardQty(id, d) {
  _cQtys[id] = Math.max(1, ((_cQtys[id] || 1) + d));
  var el = document.getElementById('cqty-' + id);
  if (el) el.textContent = _cQtys[id];
}

function cardHTML(p) {
  var s = p.sizes[0];
  var img1 = p.images && p.images[0] ? p.images[0] : '';
  var img2 = p.images && p.images[1] ? p.images[1] : img1;
  var disc = off(s.price, s.mrp);
  var stars = Math.round(p.rating || 5);
  var starsHTML = '<span style="color:#b8860b">' + '★'.repeat(stars) + '</span><span style="color:#ddd">' + '★'.repeat(5 - stars) + '</span>';
  var isBest = p.badge === 'Bestseller';
  var ribbonBadge = isBest
    ? '<div class="bdg-ribbon"><div class="bdg-r1">#1</div><div class="bdg-r2">Best Seller</div></div>'
    : (p.badge && p.badge !== 'New' ? '<span class="bdg-label">' + p.badge + '</span>' : '');

  return '<div class="card">' +
    '<div class="imgbox">' +
      '<a href="product.html?id=' + p.id + '" class="img-lnk">' +
        (img1 ? '<img src="' + img1 + '" alt="' + p.name + '" loading="lazy" decoding="async" width="400" height="400" class="card-img card-img-1">' : bottle(p.liquid || '#7a8c2e')) +
        (img2 && img2 !== img1 ? '<img src="' + img2 + '" alt="' + p.name + ' alternate view" loading="lazy" decoding="async" width="400" height="400" class="card-img card-img-2">' : '') +
      '</a>' +
      ribbonBadge +
      '<button class="wish ' + (isWished(p.id) ? 'liked' : '') + '" aria-label="' + (isWished(p.id) ? 'Remove from wishlist' : 'Add to wishlist') + '" onclick="event.stopPropagation();toggleWish(\'' + p.id + '\',this)"><svg width="16" height="16" fill="' + (isWished(p.id) ? '#7a1a1a' : 'none') + '" stroke="currentColor" stroke-width="1.5"><path d="M8 13.5 2.5 8.3C1.3 7 1.3 5 2.5 3.8 3.7 2.5 5.6 2.5 6.8 3.7l1.2 1.2 1.2-1.2c1.2-1.2 3.1-1.2 4.3 0 1.2 1.2 1.2 3.2 0 4.5z"/></svg></button>' +
    '</div>' +
    '<div class="info">' +
      '<div class="card-cat">' + p.cat + '</div>' +
      '<h3><a href="product.html?id=' + p.id + '">' + p.name + '</a></h3>' +
      '<div class="card-stars">' + starsHTML + ' <span class="s-count">' + (p.rating || 5) + ' (' + (p.reviews || 0) + ')</span></div>' +
      (window.SITE_CONFIG && window.SITE_CONFIG.showDiscBadge && disc > 0 ? '<div class="card-disc">' + disc + '% Off</div>' : '') +
      '<div class="card-price-row"><span class="now">' + (window.SITE_CONFIG && window.SITE_CONFIG.showFromPrice && p.sizes && p.sizes.length > 1 ? 'From ' : '') + inr(s.price) + '</span>' + '</div>' +
      '<button class="card-atc-full" onclick="addToCart(\'' + p.id + '\',0,1)">ADD TO CART</button>' +
    '</div></div>';
}

/* ---------- Quick View Modal ---------- */
function openQuickView(id) {
  var p = PRODUCTS.find(function (x) { return x.id === id; });
  if (!p) return;
  var s = p.sizes[0];
  var existing = document.getElementById('qvModal');
  if (existing) existing.remove();

  var sizeBtns = p.sizes.map(function (sz, i) {
    return '<button class="qv-size' + (i === 0 ? ' active' : '') + '" onclick="qvSize(this,\'' + id + '\',' + i + ')">' + sz.label + '</button>';
  }).join('');
  var initialImgs = (s.images && s.images.length) ? s.images : (p.sizeImages && p.sizeImages[s.label]) ? p.sizeImages[s.label] : (p.images || []);
  var thumbs = initialImgs.length > 1
    ? '<div class="qv-thumbs">' + initialImgs.map(function (img, i) { return '<img src="' + img + '" class="qv-thumb' + (i === 0 ? ' active' : '') + '" onclick="qvThumb(this,\'' + img + '\')">'; }).join('') + '</div>'
    : '';

  var modal = document.createElement('div');
  modal.id = 'qvModal';
  modal.className = 'qv-overlay';
  modal.onclick = function (e) { if (e.target === this) closeQuickView(); };
  modal.innerHTML = '<div class="qv-box"><button class="qv-close" onclick="closeQuickView()">×</button><div class="qv-grid"><div class="qv-img-area"><div class="qv-img"><img src="' + (initialImgs[0] || 'logo.webp') + '" alt="' + p.name + '" id="qvImg"></div>' + thumbs + '</div><div class="qv-info"><div class="cat">' + p.cat + '</div><h2>' + p.name + '</h2><div class="stars">' + '★'.repeat(Math.round(p.rating || 5)) + '<small>(' + (p.reviews || 0) + ' reviews)</small></div><div class="qv-price"><span class="now" id="qvPrice">' + inr(s.price) + '</span><span class="was" id="qvMrp">' + inr(s.mrp) + '</span><span class="off" id="qvOff">' + off(s.price, s.mrp) + '% off</span></div><p class="qv-desc">' + (p.desc || p.description || '<em style="color:var(--muted)">Description coming soon.</em>') + '</p><div class="qv-sizes">' + sizeBtns + '</div><div class="qv-actions"><button class="btn gold" id="qvCartBtn" onclick="addToCart(\'' + id + '\',0,1);closeQuickView()"><span>Add To Cart</span></button><a href="product.html?id=' + id + '" class="btn ghost"><span>View Full Details</span></a></div></div></div></div>';
  document.body.appendChild(modal);
  setTimeout(function () { modal.classList.add('open'); }, 10);
  document.body.style.overflow = 'hidden';
}

function closeQuickView() {
  var m = document.getElementById('qvModal');
  if (m) { m.classList.remove('open'); setTimeout(function () { m.remove(); document.body.style.overflow = ''; }, 300); }
}

function qvSize(btn, id, idx) {
  var p = PRODUCTS.find(function (x) { return x.id === id; }); if (!p) return;
  var s = p.sizes[idx];
  document.getElementById('qvPrice').textContent = inr(s.price);
  document.getElementById('qvMrp').textContent = inr(s.mrp);
  document.getElementById('qvOff').textContent = off(s.price, s.mrp) + '% off';
  document.getElementById('qvCartBtn').setAttribute('onclick', 'addToCart(\'' + id + '\',' + idx + ',1);closeQuickView()');
  btn.parentNode.querySelectorAll('.qv-size').forEach(function (b) { b.classList.remove('active'); });
  btn.classList.add('active');
  /* Resolve images for this size: use the size's own images array if present,
     otherwise gracefully fall back to the product's default images. */
  var newImgs = (s.images && s.images.length)
    ? s.images
    : (p.sizeImages && p.sizeImages[s.label] && p.sizeImages[s.label].length)
      ? p.sizeImages[s.label]
      : (p.images || []);
  if (!newImgs.length) return; /* nothing to show, leave current image as-is */
  var qvImgEl = document.getElementById('qvImg');
  if (qvImgEl) qvImgEl.src = newImgs[0];
  var thumbsHTML = newImgs.map(function (img, i) { return '<img src="' + img + '" class="qv-thumb' + (i === 0 ? ' active' : '') + '" onclick="qvThumb(this,\'' + img + '\')">'; }).join('');
  var thumbsEl = document.querySelector('.qv-thumbs');
  if (newImgs.length > 1) {
    if (thumbsEl) {
      thumbsEl.innerHTML = thumbsHTML;
    } else {
      /* Thumbs strip wasn't rendered initially (first size had ≤1 image) —
         create it now so the gallery updates correctly. */
      var imgArea = document.querySelector('.qv-img-area');
      if (imgArea) {
        var div = document.createElement('div');
        div.className = 'qv-thumbs';
        div.innerHTML = thumbsHTML;
        imgArea.appendChild(div);
      }
    }
  } else if (thumbsEl) {
    /* New size has only one image — remove the now-irrelevant thumb strip */
    thumbsEl.remove();
  }
}

function qvThumb(el, src) {
  document.getElementById('qvImg').src = src;
  el.parentNode.querySelectorAll('.qv-thumb').forEach(function (t) { t.classList.remove('active'); });
  el.classList.add('active');
}

/* ---------- form validation ---------- */
function validateField(f) {
  var inp = f.querySelector('input,select,textarea'); if (!inp) return true;
  var ok = true; var v = inp.value.trim();
  if (inp.hasAttribute('required') && !v) ok = false;
  if (ok && inp.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) ok = false;
  if (ok && inp.dataset.phone && v && !/^[6-9]\d{9}$/.test(v.replace(/\s/g, ''))) ok = false;
  if (ok && inp.dataset.pin && v && !/^\d{6}$/.test(v)) ok = false;
  f.classList.toggle('invalid', !ok);
  return ok;
}

function validateForm(form) {
  var ok = true;
  form.querySelectorAll('.field').forEach(function (f) { if (!validateField(f)) ok = false; });
  return ok;
}

/* ---------- global init ---------- */
function initChrome() {
  updateBadges();
  renderCartDrawer();
  addEventListener('scroll', function () {
    var hdr = document.getElementById('hdr');
    if (hdr) hdr.classList.toggle('shrink', scrollY > 40);
  });
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
    if (img.complete) img.classList.add('loaded');
    else img.addEventListener('load', function () { img.classList.add('loaded'); }, { once: true });
  });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  var si = document.getElementById('searchInput');
  if (si) si.addEventListener('input', function (e) { runSearch(e.target.value); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDrawers(); closeSearch(); } });
}
document.addEventListener('DOMContentLoaded', initChrome);

/* ===== Page-turn animation helper ===== */
function triggerPageTurn(el) {
  if (!el) return;
  el.classList.remove('page-turn');
  void el.offsetWidth;
  el.classList.add('page-turn');
}

/* ══ PAGE TRANSITIONS — lightweight, no blank screen ══ */
(function () {
  /* Add the fade overlay element */
  var fade = document.createElement('div');
  fade.className = 'pg-fade';
  fade.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--ivory,#f7f8f0);opacity:0;pointer-events:none;transition:opacity .18s ease';
  document.body.appendChild(fade);

  var _navigating = false;

  document.addEventListener('click', function (e) {
    if (_navigating) return;
    var a = e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href');
    if (!href) return;
    /* Skip: anchor-only, external, special, download, new-tab */
    if (href.startsWith('#') || href.startsWith('javascript') ||
        href.startsWith('http') || href.startsWith('//') ||
        href.startsWith('mailto') || href.startsWith('tel') ||
        a.target === '_blank' || a.hasAttribute('download')) return;
    /* Skip if only hash change on same page */
    var noHash = href.split('#')[0];
    if (!noHash || noHash === window.location.pathname.split('/').pop()) return;
    e.preventDefault();
    _navigating = true;
    fade.style.opacity = '1';
    /* Navigate after short fade — failsafe at 400ms */
    var go = function () { window.location.href = href; };
    setTimeout(go, 180);
    /* Failsafe: if navigation stalls, reset */
    setTimeout(function () { _navigating = false; fade.style.opacity = '0'; }, 1000);
  }, true);

  window.addEventListener('pageshow', function (e) {
    _navigating = false;
    fade.style.opacity = '0';
  });

  /* Fade body in on load */
  document.documentElement.style.opacity = '0';
  window.addEventListener('DOMContentLoaded', function () {
    document.documentElement.style.transition = 'opacity .2s ease';
    document.documentElement.style.opacity = '1';
  });
})();
