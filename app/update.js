/* 新思想政考通 · 题库热更新与离线导入（update.js）
 * 更新包与安装包内置题库为同一密文格式（AES-256-GCM + 卖家 ES256 签名），只换题库与规则：
 * 不重装、不重新激活、不影响学习记录。离线时继续用本地旧版。
 */
(function () {
  'use strict';
  var UPD = { busy: false, lastMsg: '', lastOk: null };

  function urls() {
    var cfg = window.APP_CFG || {}, m = (window.__BANK__ && window.__BANK__.meta) || {};
    var a = (cfg.updateUrls || []).slice();
    if (m.update && Array.isArray(m.update.urls)) a = a.concat(m.update.urls);
    var out = [];
    a.forEach(function (u) { u = String(u || '').trim(); if (u && out.indexOf(u) < 0) out.push(u); });
    return out;
  }
  function packSummary() {
    var m = (window.__BANK__ && window.__BANK__.meta) || {};
    return {
      version: m._packVersion || m.version || '?',
      rev: m._packRev || 0,
      builtAt: m._packBuiltAt || '',
      count: (window.__BANK__ && window.__BANK__.questions || []).length,
      fromStored: !!(window.Secure && Secure.fromStored)
    };
  }
  function parsePackText(text) {
    var s = String(text || '').trim();
    if (s.indexOf('window.__BANK_PACK__') === 0) {
      var eq = s.indexOf('=');
      s = s.slice(eq + 1).replace(/;\s*$/, '');
    }
    var p = JSON.parse(s);
    return p;
  }
  function fetchOne(url) {
    var sep = url.indexOf('?') >= 0 ? '&' : '?';
    return fetch(url + sep + '_t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    });
  }
  function apply(pack, sourceName) {
    return Secure.installPack(pack).then(function (info) {
      UPD.lastOk = info;
      var msg = '题库已更新至 v' + info.version + '（rev ' + info.rev + '，' + info.count + ' 题）· ' + sourceName + '，即将重新载入…';
      return msg;
    });
  }
  /* 检查更新：silent=true 为启动静默检查，不打扰离线/失败 */
  function check(silent) {
    if (UPD.busy) return Promise.resolve({ ok: false, msg: '正在检查，请稍候' });
    var list = urls();
    if (!list.length) return Promise.resolve({ ok: false, msg: '尚未配置更新源：请在题库编辑页「热更新地址」填写后导出新包，或让卖家重新打包 APK。' });
    UPD.busy = true;
    var errs = [];
    function step(i) {
      if (i >= list.length) { UPD.busy = false; return { ok: false, msg: '检查失败：' + (errs[0] || '网络不可用或更新源地址无效') + '（离线时继续使用本地题库，不受影响）' }; }
      var u = list[i];
      return fetchOne(u).then(function (txt) {
        var pack = parsePackText(txt);
        return apply(pack, '在线更新');
      }).then(function (msg) {
        UPD.busy = false; UPD.lastMsg = msg;
        return { ok: true, msg: msg, info: UPD.lastOk };
      }).catch(function (e) {
        errs.push((e && e.message) || String(e));
        return step(i + 1);
      });
    }
    return Promise.resolve(step(0));
  }
  function importText(txt, name) {
    UPD.lastMsg = '';
    return Promise.resolve().then(function () {
      var pack = parsePackText(txt);
      return apply(pack, '离线导入 ' + (name || '题库包'));
    }).then(function (msg) { UPD.lastMsg = msg; return { ok: true, msg: msg }; })
      .catch(function (e) { var m = '导入失败：' + ((e && e.message) || e); UPD.lastMsg = m; return { ok: false, msg: m }; });
  }
  function autoCheck() {
    var cfg = window.APP_CFG || {};
    if (cfg.autoCheckDaily === false) return;
    if (!urls().length) return;
    var t = dateStr();
    if (ST.updateCheckDay === t) return;
    if (navigator.onLine === false) return;
    ST.updateCheckDay = t; persist();
    check(true).then(function (r) { if (r.ok) setTimeout(function () { location.reload(); }, 900); });
  }

  function renderUpdate() {
    var s = packSummary();
    var html = topbar('题库更新', '#/me', '');
    html += '<div class="page">';
    html += '<div class="card" style="padding:14px"><div class="row between"><div><div class="small mut">当前题库</div><div class="serif" style="font-size:20px;font-weight:800;margin-top:2px">v' + esc(String(s.version)) + ' <span class="small mut" style="font-weight:500">· rev ' + s.rev + '</span></div>'
      + '<div class="small mut" style="margin-top:4px">共 ' + s.count + ' 题 · 18 章 · ' + (s.fromStored ? '来自本地更新的题库包' : '安装包内置题库') + '</div></div>'
      + '<span class="pill ok">密文 · 已验签</span></div></div>';
    html += '<div class="card" style="margin-top:12px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">检查题库更新（联网）</div><div class="small mut" style="margin-top:2px">每天首次打开自动检查一次，也可手动点</div></div>'
      + '<button class="btn btn-red btn-sm" data-act="upd-check">检查更新</button></div>'
      + '<div class="divider"></div>'
      + '<div class="row between"><div><div style="font-size:13.5px;font-weight:600">导入题库文件（离线）</div><div class="small mut" style="margin-top:2px">选择卖家发来的 .zsk 或 .json 题库包</div></div>'
      + '<label class="btn btn-gold btn-sm" for="updFile">选择文件</label>'
      + '<input id="updFile" type="file" accept=".zsk,.json,application/json,text/plain" style="display:none"></div>'
      + '</div>';
    html += '<div id="updMsg" class="card" style="margin-top:12px;padding:12px 14px;font-size:13px;line-height:1.75;' + (UPD.lastOk ? 'color:var(--green)' : '') + '">'
      + (UPD.lastMsg ? esc(UPD.lastMsg) : '更新只替换题库与规则（改题、改答案、改分值、水印浓度等），<b>不需要重新安装、不需要重新激活</b>，学习记录与错题本保留。更新包由卖家私钥签名，App 验签通过才会启用。') + '</div>';
    html += '<div class="card" style="margin-top:12px;padding:12px 14px"><div class="small mut" style="line-height:1.8"><b>没有网络也能更新：</b>让卖家把题库包（.zsk）通过微信发给你，点上面「选择文件」导入即可。<br><b>离线使用不受影响：</b>没网时继续用本地已有题库，不会弹窗打扰。</div></div>';
    html += '<p class="small mut" style="margin-top:12px;line-height:1.8">当前更新源：' + (urls().length ? urls().map(function (u) { return esc(u); }).join('<br>') : '未配置（可由卖家在题库编辑页填写后随更新包生效）') + '</p>';
    html += '</div>';
    return html;
  }

  window.Upd = { check: check, importText: importText, autoCheck: autoCheck, renderUpdate: renderUpdate, packSummary: packSummary, urls: urls, state: function () { return { msg: UPD.lastMsg, ok: !!UPD.lastOk, busy: UPD.busy }; } };
})();
