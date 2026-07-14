/* ============================================================
   ULLEMAAA — firebase.js
   Loads Firebase compat SDKs dynamically (non-blocking).
   Provides: _saveOrderToFirebase, _saveSubscriber,
             _getFirebaseOrders, _updateOrderStatus,
             _firebaseReady, _firebaseQueue
   ============================================================ */
window._firebaseReady = false;
window._firebaseQueue = [];

(function () {
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyA7L4DE1B8WRBp3freBHhNWUS7kssIOWfI",
    authDomain: "ullemaaa-72a08.firebaseapp.com",
    projectId: "ullemaaa-72a08",
    storageBucket: "ullemaaa-72a08.firebasestorage.app",
    messagingSenderId: "1041692592438",
    appId: "1:1041692592438:web:6c32db21261669a8690b97"
  };

  var BASE = 'https://www.gstatic.com/firebasejs/9.23.0/';

  function loadScript(src, cb) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onerror = function () {
      console.warn('Firebase script failed to load:', src);
      if (typeof cb === 'function') cb(new Error('script_load_failed'));
    };
    s.onload = function () { if (typeof cb === 'function') cb(null); };
    document.head.appendChild(s);
  }

  function initFirebase() {
    try {
      var app;
      if (!window.firebase.apps || !window.firebase.apps.length) {
        app = window.firebase.initializeApp(FIREBASE_CONFIG);
      } else {
        app = window.firebase.apps[0];
      }
      var db = window.firebase.firestore();

      /* ── Orders ── */
      window._saveOrderToFirebase = function (order) {
        // Build clean order object for Firestore (remove any undefined values)
        var orderData = {};
        Object.keys(order).forEach(function(k){
          if(order[k] !== undefined) orderData[k] = order[k];
        });
        Object.assign(orderData, {
          status: order.pay === 'cod' ? 'pending_cod' : 'confirmed',
          trackingNumber: '',
          createdAt: new Date().toISOString(),
          createdAtMs: Date.now() // numeric fallback for sorting
        });
        return db.collection('orders').add(orderData)
          .then(function (ref) {
            console.log('✓ Order saved to Firebase:', ref.id, '| Status:', orderData.status);
            return ref.id;
          }).catch(function (err) {
            console.error('✗ Firebase order save error:', err.code, err.message);
            // Log to help debug Firestore permission/index issues
            if(err.code === 'permission-denied'){
              console.error('FIRESTORE RULES: orders collection write not allowed. Check Firebase console.');
            }
            throw err;
          });
      };

      window._getFirebaseOrders = function () {
        // Sort in JS to avoid requiring Firestore composite index
        return db.collection('orders')
          .get()
          .then(function (snap) {
            var orders = snap.docs.map(function (d) {
              return Object.assign({ firebaseId: d.id }, d.data());
            });
            // Sort by createdAt descending (newest first)
            orders.sort(function(a, b){
              return (b.createdAtMs || 0) - (a.createdAtMs || 0) ||
                     (b.createdAt || '').localeCompare(a.createdAt || '');
            });
            return orders;
          }).catch(function (err) {
            console.error('Get orders error:', err);
            return [];
          });
      };

      window._updateOrderStatus = function (firebaseId, status, trackingNumber) {
        return db.collection('orders').doc(firebaseId).update({
          status: status,
          trackingNumber: trackingNumber || '',
          updatedAt: new Date().toISOString()
        }).catch(function (err) {
          console.error('Update order status error:', err);
          throw err;
        });
      };

      /* ── Subscribers ── */
      window._saveSubscriber = function (email) {
        return db.collection('subscribers').add({
          email: email,
          subscribedAt: new Date().toISOString()
        }).catch(function (err) {
          console.warn('Subscriber save error:', err);
        });
      };

      /* ── Reviews ── */
      window._saveReview = function (review) {
        return db.collection('reviews').add(
          Object.assign({}, review, { createdAt: new Date().toISOString() })
        ).catch(function (err) {
          console.error('Review save error:', err);
          throw err;
        });
      };

      window._saveSiteReview = function (review) {
        return db.collection('siteReviews').add(
          Object.assign({}, review, { createdAt: new Date().toISOString(), reviewType: 'site' })
        ).catch(function (err) {
          console.error('Site review save error:', err);
          throw err;
        });
      };

      /* ── Auth helpers ── */
      window._getCurrentUser = function () {
        try {
          return window.firebase.auth ? window.firebase.auth().currentUser : null;
        } catch (e) { return null; }
      };

      /* ── Track order by ID ── */
      window._getOrderById = function (orderId) {
        return db.collection('orders')
          .where('id', '==', orderId)
          .limit(1)
          .get()
          .then(function (snap) {
            if (snap.empty) return null;
            return Object.assign({ firebaseId: snap.docs[0].id }, snap.docs[0].data());
          }).catch(function () { return null; });
      };

      /* ── Mark ready, drain queue ── */
      window._firebaseReady = true;
      var q = window._firebaseQueue || [];
      window._firebaseQueue = [];
      q.forEach(function (fn) {
        try { fn(); } catch (e) { console.warn('Firebase queue fn error:', e); }
      });

      window.dispatchEvent(new Event('firebaseReady'));
      console.log('Firebase ready ✓');

    } catch (err) {
      console.error('Firebase init error:', err);
      /* Drain queue with no-op so callers unblock */
      (window._firebaseQueue || []).forEach(function (fn) {
        try { fn(); } catch (e) {}
      });
      window._firebaseQueue = [];
    }
  }

  /* Load chain: app → firestore → (auth) → init */
  loadScript(BASE + 'firebase-app-compat.js', function (err) {
    if (err) return;
    loadScript(BASE + 'firebase-firestore-compat.js', function (err2) {
      if (err2) return;
      /* Auth is optional — load in background, don't block */
      loadScript(BASE + 'firebase-auth-compat.js', function () {
        initFirebase();
      });
    });
  });
})();
