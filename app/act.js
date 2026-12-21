/* 新思想政考通 · 本机码与激活内核（act.js）
 * 本机码：16 位 Crockford Base32（形如 XXXX-XXXX-XXXX-XXXX），由设备标识派生，多处冗余存储。
 * 激活码：ZSK1.<payload>.<signature>，ES256 卖家私钥签名，App 内置公钥验签，完全离线。
 * 规则：内测 3 天码 = 发码时刻起满 72 小时；未过期再输 3 天码 → 原到期 + 72h 叠加；
 *       过期后再输 3 天码 → 到新码到期时刻；正式会员有效期内输 3 天码不生效；
 *       正式码在试用期内输入 → 立即转为正式有效期；正式续期 → 原到期日顺延 / 已过期从激活时起算；
 *       同一张码只能使用一次；系统时间回拨 → 暂停会员权益直至时间恢复。
 */
(function () {
  'use strict';
  var DEV_KEY = 'zskt_dev_id', CK_NAME = 'zskt_dev_id', DAY = 86400000;
  var TYPE_NAME = { trial: '内测体验', h6: '半年包', perm: '永久版', custom: '会员' };
  var _code = '', _fp = '', _initP = null, _pub = null;
  var _subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;

  function enc(s) { return new TextEncoder().encode(s); }
  function b64uToBuf(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function bufToHex(buf) {
    var u = new Uint8Array(buf), s = '';
    for (var i = 0; i < u.length; i++) s += (u[i] < 16 ? '0' : '') + u[i].toString(16);
    return s;
  }
  function getCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : '';
  }
  function setCookie(name, val) {
    try { document.cookie = name + '=' + encodeURIComponent(val) + '; max-age=315360000; path=/; SameSite=Lax'; } catch (e) {}
  }
  function idbGet(key) {
    return new Promise(function (res) {
      try {
        var rq = indexedDB.open('zskt', 1);
        rq.onupgradeneeded = function () { try { rq.result.createObjectStore('kv'); } catch (e) {} };
        rq.onsuccess = function () {
          var db = rq.result;
          try {
            var g = db.transaction('kv', 'readonly').objectStore('kv').get(key);
            g.onsuccess = function () { res(g.result || ''); };
            g.onerror = function () { res(''); };
          } catch (e) { res(''); }
        };
        rq.onerror = function () { res(''); };
      } catch (e) { res(''); }
    });
  }
  function idbSet(key, val) {
    try {
      var rq = indexedDB.open('zskt', 1);
      rq.onupgradeneeded = function () { try { rq.result.createObjectStore('kv'); } catch (e) {} };
      rq.onsuccess = function () {
        try { rq.result.transaction('kv', 'readwrite').objectStore('kv').put(val, key); } catch (e) {}
      };
    } catch (e) {}
  }
  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    var s = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
    return s;
  }
  function nativeAndroidId() {
    /* 原生层（第⑤步 Capacitor 插件 ZskNative）提供 ANDROID_ID；浏览器预览无此对象，退回本机持久 UUID */
    try {
      if (window.ZskNative && typeof window.ZskNative.getAndroidId === 'function') return String(window.ZskNative.getAndroidId() || '');
    } catch (e) {}
    return '';
  }
  var B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  function fmtCode(raw) { return raw.slice(0, 4) + '-' + raw.slice(4, 8) + '-' + raw.slice(8, 12) + '-' + raw.slice(12, 16); }
  function normalizeDev(s) { return String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); }

  function deriveCode(seed) {
    if (!_subtle) return Promise.reject(new Error('当前环境不支持安全校验（WebCrypto 不可用）'));
    return _subtle.digest('SHA-256', enc('zsk-dev|' + seed)).then(function (buf) {
      var u = new Uint8Array(buf), bits = 0, acc = 0, out = '';
      for (var i = 0; i < u.length && out.length < 16; i++) {
        acc = (acc << 8) | u[i]; bits += 8;
        while (bits >= 5 && out.length < 16) { bits -= 5; out += B32[(acc >>> bits) & 31]; }
      }
      return fmtCode(out);
    });
  }
  function ensureSeed() {
    var nat = nativeAndroidId();
    if (nat) return Promise.resolve('a:' + nat);
    var ls = '';
    try { ls = localStorage.getItem(DEV_KEY) || ''; } catch (e) {}
    var ck = getCookie(CK_NAME);
    if (ls) { if (ck !== ls) setCookie(CK_NAME, ls); idbSet(DEV_KEY, ls); return Promise.resolve('u:' + ls); }
    if (ck) { try { localStorage.setItem(DEV_KEY, ck); } catch (e) {} idbSet(DEV_KEY, ck); return Promise.resolve('u:' + ck); }
    return idbGet(DEV_KEY).then(function (v) {
      var id = v || uuid();
      try { localStorage.setItem(DEV_KEY, id); } catch (e) {}
      setCookie(CK_NAME, id); idbSet(DEV_KEY, id);
      return 'u:' + id;
    });
  }
  function getPub() {
    if (_pub) return Promise.resolve(_pub);
    var cfg = window.APP_CFG || {};
    if (!cfg.sellerPubJwk) return Promise.reject(new Error('缺少内置公钥'));
    return _subtle.importKey('jwk', cfg.sellerPubJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      .then(function (k) { _pub = k; return k; });
  }

  var Act = {
    ready: false,
    types: TYPE_NAME,
    /* 初始化：生成本机码 */
    init: function () {
      if (_initP) return _initP;
      var self = this;
      _initP = ensureSeed().then(function (seed) { return deriveCode(seed); }).then(function (code) {
        _code = code; _fp = normalizeDev(code).slice(0, 4); self.ready = true;
        return code;
      }).catch(function (e) { _code = ''; _fp = ''; self.ready = false; throw e; });
      return _initP;
    },
    devCode: function () { return _code; },
    fp: function () { return _fp; },
    normalizeDev: normalizeDev,
    /* 有效“现在”：取系统时间与历史最大时间较晚者，回拨时不会让时间倒流 */
    now: function () { return Math.max(Date.now(), (ST.act && ST.act.maxSeen) || 0); },
    /* 时钟巡检：记录历史最大时间；检测回拨 */
    tick: function () {
      if (!ST.act) ST.act = { ent: null, maxSeen: 0, used: {}, rollback: false };
      var real = Date.now();
      if (real > (ST.act.maxSeen || 0)) ST.act.maxSeen = real;
      ST.act.rollback = real < (ST.act.maxSeen || 0) - 300000;
      return ST.act.rollback;
    },
    rollback: function () { return !!(ST.act && ST.act.rollback) && Date.now() < (ST.act.maxSeen || 0) - 300000; },
    /* 当前有效权益（过期 / 回拨 → null） */
    ent: function () {
      if (this.rollback()) return null;
      var e = ST.act && ST.act.ent;
      if (!e) return null;
      if (e.type === 'perm') return e;
      if (e.exp && e.exp > this.now()) return e;
      return null;
    },
    /* 已过期但曾激活过的权益（用于显示“已到期”） */
    expiredEnt: function () {
      var e = ST.act && ST.act.ent;
      if (!e) return null;
      if (e.type !== 'perm' && e.exp && e.exp <= this.now()) return e;
      return null;
    },
    isMember: function () { return !!this.ent(); },
    untilText: function (ent) {
      if (!ent) return '';
      if (ent.type === 'perm') return '永久有效';
      return fmtDate(ent.exp);
    },
    leftText: function (ent) {
      if (!ent) return '';
      if (ent.type === 'perm') return '永久有效';
      var ms = ent.exp - this.now();
      if (ms <= 0) return '已到期';
      var h = Math.floor(ms / 3600000), d = Math.floor(h / 24);
      if (d >= 1) return '剩余 ' + d + ' 天 ' + (h % 24) + ' 小时';
      var m = Math.floor((ms % 3600000) / 60000);
      return '剩余 ' + h + ' 小时 ' + m + ' 分';
    },
    /* 会员标签：{text, vip} */
    planLabel: function () {
      if (this.rollback()) return { text: '时间异常 · 已暂停', vip: false };
      var e = this.ent();
      if (e) {
        var nm = TYPE_NAME[e.type] || '会员';
        if (e.type === 'trial') return { text: nm + '（' + this.leftText(e) + '）', vip: true };
        if (e.type === 'perm') return { text: nm, vip: true };
        return { text: nm + '（' + this.leftText(e) + '）', vip: true };
      }
      var x = this.expiredEnt();
      if (x) return { text: '已到期 · 免费版', vip: false };
      return { text: '永久免费版', vip: false };
    },
    /* 核销激活码（离线验签 + 规则） */
    applyCode: function (input) {
      var self = this, raw = String(input || '').replace(/\s+/g, '');
      if (!raw) return Promise.resolve({ ok: false, msg: '请粘贴或输入激活码' });
      if (!_subtle) return Promise.resolve({ ok: false, msg: '当前环境不支持安全校验' });
      var seg = raw.split('.');
      if (seg.length !== 3 || seg[0] !== 'ZSK1') return Promise.resolve({ ok: false, msg: '激活码格式不正确（应以 ZSK1. 开头）' });
      var p;
      try { p = JSON.parse(new TextDecoder().decode(b64uToBuf(seg[1]))); } catch (e) { return Promise.resolve({ ok: false, msg: '激活码内容无法识别' }); }
      if (!p || p.v !== 1 || ['tr', 'h6', 'pm', 'cu'].indexOf(p.t) < 0 || typeof p.iat !== 'number' || typeof p.exp !== 'number' || typeof p.fp !== 'string') {
        return Promise.resolve({ ok: false, msg: '激活码内容不完整或格式已过期' });
      }
      var sigBuf;
      try { sigBuf = b64uToBuf(seg[2]); } catch (e) { return Promise.resolve({ ok: false, msg: '激活码签名无法识别' }); }
      var payloadBuf = enc(seg[1]);
      return Promise.all([getPub(), _subtle.digest('SHA-256', sigBuf)]).then(function (r) {
        return _subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, r[0], sigBuf, payloadBuf).then(function (ok) {
          if (!ok) return { ok: false, msg: '激活码无效（签名校验未通过，可能输入有误或被改动）' };
          return self._grant(p, bufToHex(r[1]).slice(0, 16));
        });
      }).catch(function (e) { return { ok: false, msg: '校验失败：' + (e.message || e) }; });
    },
    _grant: function (p, hash) {
      if (!ST.act) ST.act = { ent: null, maxSeen: 0, used: {}, rollback: false };
      if (!ST.act.used) ST.act.used = {};
      if (ST.act.used[hash]) return { ok: false, msg: '这张激活码已在本机使用过，不能重复使用' };
      if (p.fp !== _fp) return { ok: false, msg: '此激活码不是给本机的（本机码前 4 位 ' + _fp + '，激活码对应 ' + p.fp + '）' };
      var now = this.now();
      var type = p.t === 'tr' ? 'trial' : (p.t === 'pm' ? 'perm' : (p.t === 'h6' ? 'h6' : 'custom'));
      var d = Math.max(1, parseInt(p.d, 10) || 0);
      if (type !== 'perm' && p.exp <= now) return { ok: false, msg: '该激活码已过期（有效期至 ' + fmtDate(p.exp) + '），请向卖家重新获取' };
      var cur = this.ent();
      var newExp, since = now, msg;
      if (type === 'trial') {
        if (cur && cur.type !== 'trial') return { ok: false, msg: '当前已有正式会员有效期，内测 3 天码不生效' };
        if (cur) { newExp = cur.exp + d * DAY; since = cur.since || now; msg = '内测体验已叠加 +' + d + ' 天，有效期至 ' + fmtDate(newExp); }
        else { newExp = p.exp; msg = '内测体验已激活，有效期至 ' + fmtDate(newExp); }
      } else if (type === 'perm') {
        newExp = null; msg = '永久版已激活，感谢支持！';
      } else {
        var base = (cur && cur.type !== 'trial') ? Math.max(cur.exp, now) : now;
        if (cur && cur.type !== 'trial') since = cur.since || now;
        newExp = base + d * DAY;
        msg = (cur && cur.type !== 'trial' ? '续期成功，' : (TYPE_NAME[type] + '已激活，')) + '有效期至 ' + fmtDate(newExp);
      }
      ST.act.ent = { type: type, days: d, exp: newExp, since: since, lastAt: now, codeHash: hash };
      ST.act.used[hash] = { t: type, at: now };
      persist();
      return { ok: true, msg: msg, ent: ST.act.ent };
    },
    remainDays: function () {
      var e = this.ent(); if (!e) return 0;
      if (e.type === 'perm') return Infinity;
      return Math.max(0, Math.ceil((e.exp - this.now()) / DAY));
    }
  };
  function fmtDate(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  Act.fmtDate = fmtDate;
  window.Act = Act;
})();
