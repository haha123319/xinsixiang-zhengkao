/* 新思想政考通 · 题库安全层（secure.js）
 * 职责：校验内置/外部题库包签名（ES256 卖家公钥）→ 用内置分片派生密钥（PBKDF2-SHA256 → AES-256-GCM）
 *       逐包解密 meta 与 18 章题目 → 只在内存里组装 window.__BANK__，不落盘、不写缓存。
 * 说明：APK 内只含密文包（bank.pack.js）与卖家公钥（config.js）；明文题库只存在于卖家电脑。
 */
(function () {
  'use strict';
  var CFG = window.APP_CFG || { keyFp: '', sellerPubJwk: null };
  var LS_PACK = 'zskt_pack_v1';

  /* 密钥分片（混淆存放；四段运行时拼装） */
  var _K = [
    ["cFNGcmE=", "dDdNY08=", "ZjEwMkc=", "eg=="],
    ["WXFFd3g=", "eEc2WXY=", "clNPbUQ=", "WA=="],
    ["d0l3azU=", "RjF1SW8=", "MHlma0E=", "Zw=="],
    ["VGU3UGY=", "VDNsbGk=", "Z2Y2Mlg=", "NQ=="]
  ];
  var SALT_B64 = 'JPS+fdi5AUFnWdqdYF2/PA==';
  var ITER = 60000;

  function b64ToBuf(b64) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  function bufToHex(buf) {
    var u = new Uint8Array(buf), s = '';
    for (var i = 0; i < u.length; i++) s += (u[i] < 16 ? '0' : '') + u[i].toString(16);
    return s;
  }
  function enc(s) { return new TextEncoder().encode(s); }
  function _shardSecret() {
    var out = '';
    for (var i = 0; i < _K.length; i++) {
      var parts = _K[i], s = '';
      for (var j = 0; j < parts.length; j++) s += atob(parts[j]);
      out += s.split('').reverse().join('');
    }
    return out;
  }
  var _subtle = (window.crypto && window.crypto.subtle) ? window.crypto.subtle : null;
  var _pubKey = null, _aesKey = null, _aesSalt = '';

  function sha256Hex(str) {
    if (!_subtle) return Promise.resolve('');
    return _subtle.digest('SHA-256', enc(str)).then(function (b) { return bufToHex(b); });
  }
  function getPub() {
    if (_pubKey) return Promise.resolve(_pubKey);
    if (!CFG.sellerPubJwk) return Promise.reject(new Error('缺少内置公钥'));
    return _subtle.importKey('jwk', CFG.sellerPubJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
      .then(function (k) { _pubKey = k; return k; });
  }
  /* 校验题库包：magic / 公钥指纹 / ES256 签名 / 密文整包指纹 / 字段一致性 */
  function verifyPack(pack) {
    if (!_subtle) return Promise.reject(new Error('当前环境不支持 WebCrypto 安全解密'));
    if (!pack || pack.magic !== 'ZSKPACK' || pack.fmt !== 1) return Promise.reject(new Error('不是有效的题库包'));
    if (CFG.keyFp && pack.keyFp && pack.keyFp !== CFG.keyFp) return Promise.reject(new Error('题库包与当前软件不匹配（公钥指纹不同）'));
    if (!pack.sigPayload || !pack.sig || !pack.blobs || !pack.blobs.meta) return Promise.reject(new Error('题库包结构不完整'));
    var bits = String(pack.sigPayload).split('|');
    if (bits.length !== 6 || bits[0] !== 'ZSKPACK1') return Promise.reject(new Error('题库包签名载荷格式错误'));
    var fp = bits[1], rev = parseInt(bits[2], 10), builtAt = bits[3], count = parseInt(bits[4], 10), ctHash = bits[5];
    if (fp !== pack.version || rev !== pack.rev || builtAt !== pack.builtAt || count !== pack.count) return Promise.reject(new Error('题库包字段与签名不一致'));
    var h = _subtle.digest('SHA-256', (function () {
      var keys = Object.keys(pack.blobs).sort(), all = [];
      keys.forEach(function (k) { all.push(b64ToBuf(pack.blobs[k].iv)); all.push(b64ToBuf(pack.blobs[k].ct)); });
      var n = 0; all.forEach(function (b) { n += b.byteLength; });
      var out = new Uint8Array(n), off = 0;
      all.forEach(function (b) { out.set(new Uint8Array(b), off); off += b.byteLength; });
      return out;
    })());
    return Promise.all([h, getPub()]).then(function (r) {
      if (bufToHex(r[0]) !== ctHash) throw new Error('题库包内容校验失败（密文指纹不符）');
      return _subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, r[1], b64ToBuf(pack.sig), enc(pack.sigPayload));
    }).then(function (ok) {
      if (!ok) throw new Error('题库包签名无效（非卖家发布或已被篡改）');
      return { version: fp, rev: rev, builtAt: builtAt, count: count, ctHash: ctHash };
    });
  }
  function getAesKey(saltB64, iter) {
    var id = saltB64 + '|' + iter;
    if (_aesKey && _aesSalt === id) return Promise.resolve(_aesKey);
    return _subtle.importKey('raw', enc(_shardSecret()), 'PBKDF2', false, ['deriveKey']).then(function (km) {
      return _subtle.deriveKey(
        { name: 'PBKDF2', salt: b64ToBuf(saltB64), iterations: iter, hash: 'SHA-256' }, km,
        { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    }).then(function (k) { _aesKey = k; _aesSalt = id; return k; });
  }
  function decBlob(key, name, blob) {
    return _subtle.decrypt(
      { name: 'AES-GCM', iv: b64ToBuf(blob.iv), additionalData: enc('zsk:' + name) }, key, b64ToBuf(blob.ct)
    ).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }
  /* 解密整个题库包并组装 window.__BANK__（仅内存） */
  function openPack(pack) {
    var kdf = pack.kdf || {};
    return getAesKey(kdf.salt || SALT_B64, kdf.iter || ITER).then(function (key) {
      return decBlob(key, 'meta', pack.blobs.meta).then(function (head) {
        var names = Object.keys(pack.blobs).filter(function (k) { return k !== 'meta'; });
        return Promise.all(names.map(function (n) { return decBlob(key, n, pack.blobs[n]); })).then(function (arrs) {
          var questions = [], byCh = {};
          names.forEach(function (n, i) { byCh[n] = arrs[i] || []; });
          (head.chapters || []).forEach(function (c) { (byCh[c.id] || []).forEach(function (q) { questions.push(q); }); });
          names.forEach(function (n) { if (!(head.chapters || []).some(function (c) { return c.id === n; })) (byCh[n] || []).forEach(function (q) { questions.push(q); }); });
          return { meta: head.meta || {}, chapters: head.chapters || [], questions: questions };
        });
      });
    });
  }

  var Secure = {
    info: null,
    fromStored: false,
    _p: null,
    ready: false,
    sha256Hex: sha256Hex,
    verifyPack: verifyPack,
    /* 启动：在 内置包 / 本地已更新包 中选签名有效且 rev 最高者 */
    init: function () {
      if (this._p) return this._p;
      var self = this;
      this._p = Promise.resolve().then(function () {
        if (!_subtle) throw new Error('当前环境不支持安全解密（WebCrypto 不可用）');
        var cands = [];
        var builtin = window.__BANK_PACK__;
        var storedRaw = null;
        try { storedRaw = localStorage.getItem(LS_PACK); } catch (e) {}
        if (builtin) cands.push({ pack: builtin, stored: false });
        if (storedRaw) {
          try {
            var sp = JSON.parse(storedRaw);
            if (sp && sp.rev > (builtin ? builtin.rev : 0)) cands.push({ pack: sp, stored: true });
            else { try { localStorage.removeItem(LS_PACK); } catch (e2) {} }
          } catch (e3) { try { localStorage.removeItem(LS_PACK); } catch (e4) {} }
        }
        var errs = [];
        function tryNext(i, best) {
          if (i >= cands.length) {
            if (!best) throw new Error('题库校验失败：' + (errs[0] || '未找到有效题库包'));
            return openPack(best.pack).then(function (bank) {
              bank.meta._packVersion = best.info.version;
              bank.meta._packRev = best.info.rev;
              bank.meta._packBuiltAt = best.info.builtAt;
              window.__BANK__ = bank;
              self.info = best.info;
              self.fromStored = best.stored;
              self.ready = true;
              return best.info;
            });
          }
          return verifyPack(cands[i].pack).then(function (info) {
            if (!best || info.rev > best.info.rev) best = { pack: cands[i].pack, info: info, stored: cands[i].stored };
            return tryNext(i + 1, best);
          }).catch(function (e) {
            errs.push(e.message || String(e));
            if (cands[i].stored) { try { localStorage.removeItem(LS_PACK); } catch (e2) {} }
            return tryNext(i + 1, best);
          });
        }
        return tryNext(0, null);
      });
      return this._p;
    },
    /* 当前题库包（用于导出/比较） */
    currentRev: function () { return (this.info && this.info.rev) || 0; },
    /* 校验并保存外部题库包（在线更新 / 离线导入共用）。rev 必须高于当前 */
    installPack: function (pack, opts) {
      opts = opts || {};
      var self = this;
      return verifyPack(pack).then(function (info) {
        if (!opts.force && info.rev <= self.currentRev()) {
          throw new Error(info.rev === self.currentRev() ? '已是最新题库（rev ' + info.rev + '）' : '此题库包版本较旧（rev ' + info.rev + '），已忽略');
        }
        try { localStorage.setItem(LS_PACK, JSON.stringify(pack)); }
        catch (e) { throw new Error('本机存储空间不足，无法保存题库更新'); }
        return info;
      });
    },
    clearStored: function () { try { localStorage.removeItem(LS_PACK); } catch (e) {} },
    /* 当前水印浓度（0–0.12，默认 0.05 = 5%） */
    wmAlpha: function () {
      var m = (window.__BANK__ && window.__BANK__.meta) || {};
      var v = parseFloat(m.watermark);
      if (isNaN(v)) v = 0.05;
      return Math.max(0, Math.min(0.12, v));
    }
  };
  window.Secure = Secure;
})();
