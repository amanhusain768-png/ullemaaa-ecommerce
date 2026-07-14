/* ============================================================
   ULLEMAAA — coupon-service.js
   Influencer Coupon & Commission — business logic layer.
   No UI code here. Works on any page regardless of how/when that page
   bootstraps Firebase (checkout.html uses firebase.js's window._firebaseReady;
   the admin panel loads Firebase itself, lazily, after login) — so this
   just polls for `firebase.apps.length` directly instead of assuming either.
   Exposes: window.CouponService
   ============================================================ */
window.CouponService = (function () {

  function db() {
    return (window.firebase && window.firebase.apps && window.firebase.apps.length)
      ? window.firebase.apps[0].firestore()
      : null;
  }

  function whenReady(fn) {
    return new Promise(function (resolve, reject) {
      var tries = 0;
      function attempt() {
        var d = db();
        if (d) { fn(d).then(resolve).catch(reject); return; }
        tries++;
        if (tries > 150) { reject(new Error('Firebase not connected')); return; } // ~30s
        setTimeout(attempt, 200);
      }
      attempt();
    });
  }

  function normEmail(email) { return (email || '').trim().toLowerCase(); }

  function isExpired(coupon, now) {
    if (coupon.expiryDate && new Date(coupon.expiryDate) < now) return true;
    return false;
  }
  function notStartedYet(coupon, now) {
    if (coupon.startDate && new Date(coupon.startDate) > now) return true;
    return false;
  }

  /* Discount / commission math — kept pure so admin UI can preview them too. */
  function calcAmount(type, value, base) {
    value = +value || 0;
    if (type === 'fixed') return Math.min(value, base);
    return Math.round(base * value / 100);
  }

  /* ── Lookup a coupon by code (case-insensitive). Also bumps attemptCount
     so Analytics can report a conversion rate (uses / attempts). ── */
  function findCouponByCode(d, code) {
    var upper = (code || '').trim().toUpperCase();
    return d.collection('coupons').where('code', '==', upper).limit(1).get()
      .then(function (snap) {
        if (snap.empty) return null;
        var doc = snap.docs[0];
        return Object.assign({ id: doc.id, ref: doc.ref }, doc.data());
      });
  }

  /* ── Validate only (used by checkout "Apply" button, before placing order).
     Does NOT reserve/increment anything — final re-check happens atomically
     inside redeemCoupon() at order time to avoid race conditions. ── */
  function validateCoupon(code, customerEmail) {
    return whenReady(function (d) {
      return findCouponByCode(d, code).then(function (coupon) {
        if (!coupon) return { ok: false, reason: 'invalid', message: 'Invalid coupon code' };

        // Fire-and-forget attempt counter for conversion-rate analytics.
        coupon.ref.update({ attemptCount: firebase.firestore.FieldValue.increment(1) }).catch(function () {});

        var now = new Date();
        if (coupon.status === 'paused') return { ok: false, reason: 'paused', message: 'This coupon is currently paused' };
        if (coupon.status === 'expired') return { ok: false, reason: 'expired', message: 'This coupon has expired' };
        if (notStartedYet(coupon, now)) return { ok: false, reason: 'not_started', message: 'This coupon is not active yet' };
        if (isExpired(coupon, now)) return { ok: false, reason: 'expired', message: 'This coupon has expired' };
        if (coupon.totalLimit && (coupon.usageCount || 0) >= coupon.totalLimit) {
          return { ok: false, reason: 'usage_exceeded', message: 'This coupon has reached its usage limit' };
        }
        if (coupon.perCustomerLimit && customerEmail) {
          return d.collection('couponUsage')
            .where('couponId', '==', coupon.id)
            .where('customerEmail', '==', normEmail(customerEmail))
            .get()
            .then(function (usnap) {
              if (usnap.size >= coupon.perCustomerLimit) {
                return { ok: false, reason: 'customer_limit_exceeded', message: 'You have already used this coupon the maximum number of times' };
              }
              return { ok: true, coupon: coupon };
            });
        }
        return { ok: true, coupon: coupon };
      });
    });
  }

  /* ── Atomic redemption + order write.
     Pre-generates the order doc ref, then in ONE transaction:
       re-validates the coupon (fresh read),
       writes the order,
       increments coupon.usageCount,
       writes a couponUsage record.
     Returns { orderId, discountAmount, commission } so the caller (checkout)
     can redirect / show confirmation. Throws with a { reason, message } style
     error on failure — caller should show error.message to the user. ── */
  function redeemCouponAndPlaceOrder(orderData, couponCode, customer) {
    return whenReady(function (d) {
      return findCouponByCode(d, couponCode).then(function (coupon) {
        if (!coupon) { var e = new Error('Invalid coupon code'); e.reason = 'invalid'; throw e; }

        var orderRef = d.collection('orders').doc();
        var usageRef = d.collection('couponUsage').doc();
        var customerEmail = normEmail(customer && customer.email);

        return d.runTransaction(function (tx) {
          return tx.get(coupon.ref).then(function (freshSnap) {
            if (!freshSnap.exists) { var e1 = new Error('Coupon no longer exists'); e1.reason = 'invalid'; throw e1; }
            var fresh = freshSnap.data();
            var now = new Date();

            if (fresh.status === 'paused') { var e2 = new Error('This coupon is currently paused'); e2.reason = 'paused'; throw e2; }
            if (fresh.status === 'expired' || isExpired(fresh, now)) { var e3 = new Error('This coupon has expired'); e3.reason = 'expired'; throw e3; }
            if (notStartedYet(fresh, now)) { var e4 = new Error('This coupon is not active yet'); e4.reason = 'not_started'; throw e4; }
            if (fresh.totalLimit && (fresh.usageCount || 0) >= fresh.totalLimit) {
              var e5 = new Error('This coupon has reached its usage limit'); e5.reason = 'usage_exceeded'; throw e5;
            }

            // Per-customer limit needs a query — Firestore transactions can't run
            // queries, so this was already checked in validateCoupon(). We accept
            // the small race window here (same trade-off as most client-only setups);
            // the total/status/expiry checks above are the ones that matter under load
            // and ARE fully atomic.

            var subtotal = orderData.subtotal != null ? orderData.subtotal : orderData.total;
            var discountAmount = calcAmount(fresh.discountType, fresh.discountValue, subtotal);
            var commission = calcAmount(fresh.commissionType, fresh.commissionValue, subtotal - discountAmount);
            var usageNumber = (fresh.usageCount || 0) + 1;

            var finalOrder = Object.assign({}, orderData, {
              status: orderData.pay === 'cod' ? 'pending_cod' : 'confirmed',
              trackingNumber: '',
              createdAt: new Date().toISOString(),
              createdAtMs: Date.now(),
              coupon: fresh.code,
              couponId: coupon.id,
              influencerName: fresh.influencerName || '',
              discount: discountAmount,
              commission: commission
            });
            Object.keys(finalOrder).forEach(function (k) { if (finalOrder[k] === undefined) delete finalOrder[k]; });

            tx.set(orderRef, finalOrder);
            tx.update(coupon.ref, {
              usageCount: firebase.firestore.FieldValue.increment(1),
              updatedAt: new Date().toISOString()
            });
            tx.set(usageRef, {
              couponId: coupon.id,
              couponCode: fresh.code,
              customerId: customerEmail,
              customerName: customer && customer.name || '',
              customerEmail: customerEmail,
              orderId: orderData.id,
              orderAmount: subtotal,
              discountAmount: discountAmount,
              commission: commission,
              usageNumber: usageNumber,
              date: new Date().toISOString()
            });

            return { orderId: orderRef.id, discountAmount: discountAmount, commission: commission };
          });
        });
      });
    });
  }

  /* ── Admin CRUD ── */
  function listCoupons() {
    return whenReady(function (d) {
      return d.collection('coupons').get().then(function (snap) {
        return snap.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); });
      });
    });
  }

  function subscribeCoupons(cb) {
    whenReady(function (d) {
      d.collection('coupons').onSnapshot(function (snap) {
        cb(snap.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); }));
      });
      return Promise.resolve();
    }).catch(function (e) { console.error('subscribeCoupons:', e); });
  }

  function createCoupon(data) {
    return whenReady(function (d) {
      var now = new Date().toISOString();
      var payload = Object.assign({
        usageCount: 0,
        attemptCount: 0,
        status: 'active'
      }, data, { code: (data.code || '').trim().toUpperCase(), createdAt: now, updatedAt: now });
      return d.collection('coupons').add(payload).then(function (ref) { return ref.id; });
    });
  }

  function updateCoupon(id, data) {
    return whenReady(function (d) {
      var payload = Object.assign({}, data, { updatedAt: new Date().toISOString() });
      if (payload.code) payload.code = payload.code.trim().toUpperCase();
      return d.collection('coupons').doc(id).update(payload);
    });
  }

  function setCouponStatus(id, status) {
    return updateCoupon(id, { status: status });
  }

  function deleteCoupon(id) {
    return whenReady(function (d) { return d.collection('coupons').doc(id).delete(); });
  }

  function getCouponUsage(couponId) {
    return whenReady(function (d) {
      return d.collection('couponUsage').where('couponId', '==', couponId).get().then(function (snap) {
        return snap.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); })
          .sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
      });
    });
  }

  function getAllUsage() {
    return whenReady(function (d) {
      return d.collection('couponUsage').get().then(function (snap) {
        return snap.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); });
      });
    });
  }

  /* ── Analytics for a single coupon, given its usage rows ── */
  function computeAnalytics(coupon, usageRows) {
    var uses = usageRows.length;
    var revenue = usageRows.reduce(function (s, u) { return s + (u.orderAmount || 0); }, 0);
    var totalDiscount = usageRows.reduce(function (s, u) { return s + (u.discountAmount || 0); }, 0);
    var totalCommission = usageRows.reduce(function (s, u) { return s + (u.commission || 0); }, 0);
    var remaining = coupon.totalLimit ? Math.max(0, coupon.totalLimit - (coupon.usageCount || 0)) : null;
    var conversionRate = coupon.attemptCount ? Math.round((coupon.usageCount || 0) / coupon.attemptCount * 1000) / 10 : null;
    return {
      totalUses: uses,
      remainingUses: remaining,
      revenue: revenue,
      totalDiscount: totalDiscount,
      totalCommission: totalCommission,
      conversionRate: conversionRate,
      avgOrderValue: uses ? Math.round(revenue / uses) : 0
    };
  }

  /* ── One-time migration from the old config/coupons {list:[{code,percent}]} doc.
     Idempotent: skips codes that already exist in the new `coupons` collection. ── */
  function migrateOldCoupons() {
    return whenReady(function (d) {
      return d.collection('config').doc('coupons').get().then(function (doc) {
        var list = (doc.exists && doc.data().list) || [];
        if (!list.length) return { migrated: 0, skipped: 0 };
        return d.collection('coupons').get().then(function (existingSnap) {
          var existingCodes = new Set(existingSnap.docs.map(function (dd) { return (dd.data().code || '').toUpperCase(); }));
          var toCreate = list.filter(function (c) { return c.code && !existingCodes.has(c.code.toUpperCase()); });
          var now = new Date().toISOString();
          var batch = d.batch();
          toCreate.forEach(function (c) {
            var ref = d.collection('coupons').doc();
            batch.set(ref, {
              code: c.code.toUpperCase(),
              discountType: 'percentage',
              discountValue: +c.percent || 0,
              status: c.active === false ? 'paused' : 'active',
              startDate: '',
              expiryDate: c.expiry || '',
              influencerName: '',
              notes: 'Migrated from legacy config/coupons',
              perCustomerLimit: 0,
              totalLimit: 0,
              usageCount: 0,
              attemptCount: 0,
              commissionType: 'percentage',
              commissionValue: 0,
              createdAt: now,
              updatedAt: now
            });
          });
          return batch.commit().then(function () {
            return { migrated: toCreate.length, skipped: list.length - toCreate.length };
          });
        });
      });
    });
  }

  return {
    validateCoupon: validateCoupon,
    redeemCouponAndPlaceOrder: redeemCouponAndPlaceOrder,
    listCoupons: listCoupons,
    subscribeCoupons: subscribeCoupons,
    createCoupon: createCoupon,
    updateCoupon: updateCoupon,
    setCouponStatus: setCouponStatus,
    deleteCoupon: deleteCoupon,
    getCouponUsage: getCouponUsage,
    getAllUsage: getAllUsage,
    computeAnalytics: computeAnalytics,
    migrateOldCoupons: migrateOldCoupons,
    calcAmount: calcAmount
  };
})();
