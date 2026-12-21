/* 新思想政考通 · 书院修行（shu.js）
 * 学识：答对 +1 · 答错 +0.2 · 每日一练 +5 · 每日首次打卡 +3 · 交卷 +10 · 及格再 +10
 * 称号：童生 0 · 秀才 100 · 举人 300 · 贡生 700 · 进士 1500 · 状元 3000（只升不降不扣分）
 * 灯墙：18 章各 1 盏，整章做过一遍亮灯，正确率 ≥80% 转金；9 盏「半壁灯火」、18 盏「金榜题名」
 * 打卡：当日做题满 10 题或完成每日一练；累计 3/7/15/30 天得 笔/墨/纸/砚（断签不清零、宝物不收回）
 * 集章册：模考 ≥60 盖「及第」朱印、<60 盖「待及第」灰印；连续 3 次及格「连中三元」
 * 徽章 5 枚：首考及第 · 连中三元 · 错题清零 · 千题达成 · 七日打卡
 * 可在「我的 → 偏好设置 → 书院养成」一键关闭（关闭后不再弹晋级/徽章提示，已得称号与宝物保留）
 */
(function () {
  'use strict';
  var TREASURES = [
    { key: 'bi', name: '笔', day: 3, desc: '累计打卡 3 天' },
    { key: 'mo', name: '墨', day: 7, desc: '累计打卡 7 天' },
    { key: 'zhi', name: '纸', day: 15, desc: '累计打卡 15 天' },
    { key: 'yan', name: '砚', day: 30, desc: '累计打卡 30 天' }
  ];
  var BADGES = [
    { key: 'firstPass', name: '首考及第', ch: '第', desc: '模考首次达到 60 分' },
    { key: 'triple', name: '连中三元', ch: '元', desc: '连续 3 次模考及格' },
    { key: 'wrongClear', name: '错题清零', ch: '清', desc: '把错题本全部清空一次' },
    { key: 'thousand', name: '千题达成', ch: '千', desc: '累计作答满 1000 题次' },
    { key: 'sevenDay', name: '七日打卡', ch: '七', desc: '累计打卡满 7 天' }
  ];
  var _lvTimer = null;

  function shuEnabled() { return !(ST.settings && ST.settings.cultivate === false); }
  function play(name) {
    if (ST.settings && ST.settings.sound === false) return;
    if (window.ShuSound && ShuSound.play) { try { ShuSound.setEnabled(true); ShuSound.play(name); } catch (e) {} }
  }
  function ensureShu() {
    if (!ST.shu) ST.shu = { titleSeen: '', days: 0, lastDay: '', treasures: {}, badges: {}, stamps: [], everWrong: false };
    if (!ST.shu.treasures) ST.shu.treasures = {};
    if (!ST.shu.badges) ST.shu.badges = {};
    if (!ST.shu.stamps) ST.shu.stamps = [];
    return ST.shu;
  }
  function badgeName(k) { for (var i = 0; i < BADGES.length; i++) if (BADGES[i].key === k) return BADGES[i].name; return k; }

  /* 评估并颁发徽章，返回本次新得徽章名数组 */
  function checkBadges() {
    var sh = ensureShu(), got = [];
    function give(k) { if (!sh.badges[k]) { sh.badges[k] = Date.now(); got.push(badgeName(k)); } }
    var h = ST.examHistory || [];
    var anyPass = false; h.forEach(function (r) { if (r.passed) anyPass = true; });
    if (anyPass) give('firstPass');
    if (h.length >= 3) {
      var last3 = h.slice(-3), allPass = true;
      last3.forEach(function (r) { if (!r.passed) allPass = false; });
      if (allPass) give('triple');
    }
    if (sh.everWrong && wrongList().length === 0) give('wrongClear');
    if ((ST.totalAnswered || 0) >= 1000) give('thousand');
    if ((sh.days || 0) >= 7) give('sevenDay');
    if (got.length) {
      persist();
      if (shuEnabled()) { play('badge'); if (window.toast) toast('获得徽章：' + got.join('、')); }
    }
    return got;
  }

  /* 晋级检测：称号变化 → 卷轴贺卡 + 返回提示文字 */
  function afterKnow() {
    var sh = ensureShu(), cur = titleName(ST.knowledge);
    if (!sh.titleSeen) { sh.titleSeen = cur; return ''; }
    if (cur === sh.titleSeen) return '';
    sh.titleSeen = cur;
    if (shuEnabled()) { showLevelUp(cur); return '晋身「' + cur + '」'; }
    return '';
  }

  /* 每日打卡（当日只记一次）：+3 学识，累计天数 +1，3/7/15/30 天送文房四宝 */
  function checkin(via) {
    var sh = ensureShu(), d = ensureToday(ST);
    if (d.checkin) return '';
    d.checkin = true;
    addKnow(ST, 3);
    sh.days = (sh.days || 0) + 1;
    sh.lastDay = dateStr();
    var notes = ['今日打卡完成 +3 学识'];
    TREASURES.forEach(function (t) {
      if (sh.days >= t.day && !sh.treasures[t.key]) {
        sh.treasures[t.key] = Date.now();
        notes.push('获文房「' + t.name + '」');
        play('treasure');
      }
    });
    var lv = afterKnow();
    if (lv) notes.push(lv);
    persist();
    var nb = checkBadges();
    if (nb.length) notes.push('徽章「' + nb.join('、') + '」');
    return notes.join(' · ');
  }

  /* 交卷后：记一枚印章 */
  function afterExam(res) {
    var sh = ensureShu();
    sh.stamps.push({ no: res.no, ts: res.ts || Date.now(), passed: !!res.passed, score: res.score });
    if (sh.stamps.length > 60) sh.stamps = sh.stamps.slice(-60);
    persist();
    checkBadges();
    return afterKnow();
  }
  function afterAnswer() { checkBadges(); }
  function afterWrongChange() { checkBadges(); }
  function afterBuy() { afterKnow(); checkBadges(); }

  function showLevelUp(name) {
    var old = document.getElementById('lvMask');
    if (old) old.remove();
    var info = titleOf(ST.knowledge);
    var mask = document.createElement('div');
    mask.id = 'lvMask'; mask.className = 'lv-mask';
    mask.innerHTML = '<div class="lv-card" role="dialog" aria-label="晋级">'
      + '<div class="lv-rod"></div>'
      + '<div class="lv-paper"><div class="lv-k">恭 喜 晋 级</div>'
      + '<div class="lv-name">' + esc(name) + '</div>'
      + '<div class="lv-q">腹有诗书气自华</div>'
      + '<div class="lv-kw">当前学识 ' + fmtKnow(ST.knowledge) + (info.next ? ' · 距「' + esc(info.next.name) + '」还差 ' + fmtKnow(Math.max(0, info.next.min - ST.knowledge)) : ' · 已至最高等级') + '</div>'
      + '<div class="lv-seal">' + (name.charAt(0)) + '</div>'
      + '</div><div class="lv-rod"></div>'
      + '<div class="lv-tip">轻点任意处关闭</div></div>';
    mask.addEventListener('click', function () { mask.remove(); });
    document.body.appendChild(mask);
    play('levelup');
    clearTimeout(_lvTimer);
    _lvTimer = setTimeout(function () { var m = document.getElementById('lvMask'); if (m) m.remove(); }, 4200);
  }

  /* ---------- 视觉元件（内联 SVG，无外链） ---------- */
  function lanternSvg(state) {
    var cls = 'lantern' + (state === 'lit' ? ' lit' : (state === 'gold' ? ' lit gold' : ' off'));
    return '<svg viewBox="0 0 46 72" class="' + cls + '" aria-hidden="true"><g class="l-swing">'
      + '<circle class="l-glow" cx="23" cy="27" r="23"/>'
      + '<circle class="l-halo" cx="23" cy="27" r="25"/>'
      + '<line x1="23" y1="2" x2="23" y2="8" class="l-cap-s" stroke-width="1.8" stroke-linecap="round"/>'
      + '<rect x="15" y="7" width="16" height="5" rx="2.5" class="l-cap"/>'
      + '<path class="l-body" d="M23 12 C37 12 43 18 43 27 C43 36 37 42 23 42 C9 42 3 36 3 27 C3 18 9 12 23 12 Z" stroke-width="1.4"/>'
      + '<path class="l-shade" d="M23 12 C30 12 33 18 33 27 C33 36 30 42 23 42 Z" opacity=".5"/>'
      + '<ellipse cx="15" cy="20" rx="3.6" ry="5.4" fill="#fff" opacity=".3"/>'
      + '<rect x="15" y="42" width="16" height="5" rx="2.5" class="l-cap"/>'
      + '<line x1="23" y1="47" x2="23" y2="54" class="l-tas" stroke-width="2" stroke-linecap="round"/>'
      + '<path d="M23 54 L19.5 61 M23 54 L23 62 M23 54 L26.5 61" class="l-tas" stroke-width="1.7" stroke-linecap="round" fill="none"/>'
      + '</g></svg>';
  }
  function treasureSvg(key) {
    if (key === 'bi') return '<svg viewBox="0 0 96 96"><g transform="rotate(24 48 48)"><rect x="41" y="10" width="14" height="52" rx="7" fill="#eab55f"/><rect x="44" y="11" width="4" height="50" rx="2" fill="#f7d79c" opacity=".8"/><rect x="40" y="58" width="16" height="9" rx="3" fill="#b23a2e"/><path d="M40.5 66 H55.5 L52 82 Q48 92 44 82 Z" fill="#fffaf0" stroke="#e2d3b8" stroke-width="1.2"/><path d="M43 79 Q48 92 53 79 Q48 84 43 79 Z" fill="#2b231c"/><path d="M48 7 v5" stroke="#b23a2e" stroke-width="2" stroke-linecap="round"/><circle cx="48" cy="5.6" r="2.6" fill="#e2604a"/></g></svg>';
    if (key === 'mo') return '<svg viewBox="0 0 96 96"><rect x="28" y="14" width="40" height="68" rx="9" fill="#2c251e"/><rect x="33" y="19" width="30" height="58" rx="6" fill="none" stroke="#d9b277" stroke-width="1.6" opacity=".7"/><rect x="31" y="17" width="6" height="62" rx="3" fill="#44372b" opacity=".7"/><text x="49" y="57" text-anchor="middle" font-family="Songti SC,STSong,SimSun,serif" font-size="24" font-weight="700" fill="#f0cf94">墨</text></svg>';
    if (key === 'zhi') return '<svg viewBox="0 0 96 96"><rect x="20" y="22" width="52" height="56" rx="5" fill="#f6e3bd" transform="rotate(-6 46 50)"/><rect x="24" y="18" width="52" height="56" rx="5" fill="#fffaf0" stroke="#eddbb9" stroke-width="1.5"/><path d="M37 28 V62 M48 28 V62 M59 28 V62" stroke="#e0705a" stroke-width="1.6" opacity=".55"/><rect x="62" y="60" width="10" height="10" rx="2" fill="#c0453a"/><path d="M64.5 63 h5 M64.5 65.5 h5 M64.5 68 h5" stroke="#fff3e2" stroke-width=".8"/></svg>';
    return '<svg viewBox="0 0 96 96"><ellipse cx="48" cy="74" rx="28" ry="5" fill="#d9c39c" opacity=".55"/><rect x="14" y="32" width="68" height="40" rx="15" fill="#3a3128"/><rect x="19" y="36" width="58" height="32" rx="12" fill="none" stroke="#8a6a44" stroke-width="1.2" opacity=".5"/><ellipse cx="48" cy="53" rx="20" ry="10" fill="#12100d"/><path d="M33 48 q15 -6 30 0" stroke="#ffffff" stroke-width="1.6" fill="none" opacity=".22" stroke-linecap="round"/><circle cx="41" cy="49" r="5" fill="#4a3d2f" opacity=".75"/></svg>';
  }
  function badgeSvg(b, on) {
    return '<div class="bd' + (on ? ' on' : ' locked') + '" title="' + esc(b.name + '：' + b.desc) + '">'
      + '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="bdg' + b.key + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + (on ? '#E7C27A' : '#D8CDBA') + '"/><stop offset="1" stop-color="' + (on ? '#B08A4A' : '#BFB29B') + '"/></linearGradient></defs>'
      + '<circle cx="32" cy="32" r="27" fill="' + (on ? '#FFF7E4' : '#F3EEE3') + '" stroke="url(#bdg' + b.key + ')" stroke-width="4"/>'
      + '<circle cx="32" cy="32" r="21" fill="' + (on ? '#B23A2E' : '#D9D1C3') + '"/>'
      + '<text x="32" y="40" text-anchor="middle" font-family="Songti SC,STSong,SimSun,serif" font-size="22" font-weight="900" fill="' + (on ? '#FCEFD9' : '#F7F2E8') + '">' + b.ch + '</text></svg>'
      + '<b>' + esc(b.name) + '</b><span>' + (on ? '已获得' : esc(b.desc)) + '</span></div>';
  }
  function stampMini(s) {
    return '<div class="seal-mini ' + (s.passed ? 'red' : 'gray') + '">'
      + '<svg viewBox="0 0 100 100"><use href="#seal-' + (s.passed ? 'jidi' : 'dai') + '"/></svg>'
      + '<b>' + fmtScore(s.score) + '</b><span>第' + s.no + '次 · ' + (s.passed ? '及第' : '待及第') + '</span></div>';
  }

  /* ---------- 书院修行总览页 ---------- */
  function renderShu() {
    var sh = ensureShu();
    var ti = titleOf(ST.knowledge);
    var o = overallStat();
    var d = ensureToday(ST);
    var html = topbar('书院修行', '#/home', '');
    if (!shuEnabled()) {
      html += '<div class="page"><div class="card" style="text-align:center;padding:24px 16px">'
        + '<div class="kicker">书院养成已关闭</div>'
        + '<p class="small mut" style="margin-top:8px;line-height:1.8">你已在「我的 → 偏好设置」关闭书院养成，称号与宝物仍会保留。<br>想重新开启，去「我的」打开「书院养成」开关即可。</p>'
        + '<div style="margin-top:14px"><a class="btn btn-ghost btn-block" href="#/me">去设置</a></div></div></div>';
      return html;
    }
    var lit = 0, gold = 0;
    CHS.forEach(function (c) { var l = lampOf(c.id); if (l === 'gold') { gold++; lit++; } else if (l === 'lit') lit++; });
    var pct = ti.next ? Math.max(0, Math.min(100, Math.round((ST.knowledge - ti.cur.min) / (ti.next.min - ti.cur.min) * 100))) : 100;

    html += '<div class="page">';
    /* 1 书院总览 */
    html += '<div class="card shu-hero">' + heroSvg()
      + '<div class="shu-hero-ft"><div class="row between" style="align-items:flex-end">'
      + '<div><div class="kicker" style="font-size:10px;letter-spacing:.2em;color:var(--ink-3);font-weight:700">当 前 称 号</div>'
      + '<div class="serif" style="font-size:30px;font-weight:900;letter-spacing:.1em;line-height:1.25">' + esc(ti.cur.name) + '</div></div>'
      + '<div class="small mut" style="font-weight:600">Lv.' + (titleOf(ST.knowledge).cur === TITLES[0] ? 1 : TITLES.indexOf(ti.cur) + 1) + ' / ' + TITLES.length + '</div></div>'
      + '<div class="prog" style="margin-top:10px"><i style="width:' + pct + '%"></i></div>'
      + '<div class="row between small mut" style="margin-top:6px"><span>学识 <b style="color:var(--ink)">' + fmtKnow(ST.knowledge) + '</b>' + (ti.next ? ' / ' + ti.next.min : '') + '</span>'
      + '<span>' + (ti.next ? '距「' + esc(ti.next.name) + '」还差 ' + fmtKnow(Math.max(0, ti.next.min - ST.knowledge)) : '已至最高等级') + '</span></div>'
      + '<div class="shu-quote">腹有诗书气自华</div></div>'
      + '</div>';

    /* 2 等级阶梯 */
    html += '<div class="sec-title"><h2>等级阶梯</h2><span class="small mut">只升不降 · 不扣分</span></div>';
    html += '<div class="card"><div class="ladder">';
    TITLES.forEach(function (t, i) {
      var cur = t.name === ti.cur.name;
      var done = ST.knowledge >= t.min;
      html += '<div class="lad' + (cur ? ' cur' : (done ? ' done' : '')) + '"><i>' + t.name.charAt(0) + '</i><div><b>' + t.name + '</b><span>' + (t.min === 0 ? '起步' : '学识 ' + t.min + '+') + '</span></div></div>';
    });
    html += '</div><div class="small mut" style="margin-top:10px;line-height:1.7">学识来源：答对 +1 · 答错 +0.2 · 每日一练 +5 · 每日首次打卡 +3 · 交卷 +10 · 及格再 +10</div></div>';

    /* 3 书院点灯 */
    html += '<div class="sec-title"><h2>书院点灯</h2><span class="small mut">亮灯 ' + lit + ' · 金灯 ' + gold + ' / 18</span></div>';
    html += '<div class="card"><div class="lan-grid">';
    CHS.forEach(function (c, i) {
      var st = lampOf(c.id);
      var label = c.id === 'c00' ? '导' : String(i);
      var title = c.title + ' · ' + (st === 'gold' ? '金灯（整章做完且正确率 ≥80%）' : (st === 'lit' ? '已亮（整章做完）' : '未点'));
      html += '<div class="lan-cell" title="' + esc(title) + '">' + lanternSvg(st) + '<span>' + label + '</span></div>';
    });
    html += '</div><div class="lan-mile"><span class="' + (lit >= 9 ? 'on' : '') + '">9 盏 · 半壁灯火</span><span class="' + (gold >= 18 ? 'on' : '') + '">18 盏 · 金榜题名</span></div>'
      + '<div class="small mut" style="margin-top:8px;line-height:1.7">每章题目全部做过一遍点亮灯笼；该章正确率 ≥80% 转金灯并带旋转光环。</div></div>';

    /* 4 打卡 · 文房四宝 */
    html += '<div class="sec-title"><h2>打卡 · 文房四宝</h2><span class="small mut">累计 ' + (sh.days || 0) + ' 天</span></div>';
    html += '<div class="card"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">' + (d.checkin ? '今日已打卡' : '今日还未打卡') + '</div>'
      + '<div class="small mut" style="margin-top:3px">' + (d.checkin ? '明天继续，断签不清零' : '做满 10 题或完成每日一练即自动打卡') + '</div></div>'
      + '<span class="pill ' + (d.checkin ? 'ok' : 'free') + '">' + (d.checkin ? '✓ 已打卡' : '今日 ' + d.count + ' / 10 题') + '</span></div>'
      + '<div class="tre-row" style="margin-top:12px">';
    TREASURES.forEach(function (t) {
      var got = !!sh.treasures[t.key];
      html += '<div class="tre-box ' + (got ? 'got' : 'locked') + '">' + (got ? '<em>已得</em>' : '') + treasureSvg(t.key) + '<span>' + t.name + '</span><small>' + esc(got ? '已获得' : t.desc) + '</small></div>';
    });
    html += '</div><div class="small mut" style="margin-top:8px;line-height:1.7">按累计打卡天数赠送：3 天得笔 · 7 天得墨 · 15 天得纸 · 30 天得砚。断签不清零，宝物不收回。</div></div>';

    /* 5 集章册 */
    html += '<div class="sec-title"><h2>集章册</h2><span class="small mut">' + (sh.stamps.length ? '已盖 ' + sh.stamps.length + ' 枚' : '还没有印章') + '</span></div>';
    html += '<div class="card">';
    if (!sh.stamps.length) {
      html += '<p class="small mut" style="line-height:1.8">交一次模考就盖一枚印：≥60 分盖朱砂「及第」，<60 分盖灰印「待及第」。</p>';
    } else {
      html += '<div class="album-row">';
      sh.stamps.slice(-8).reverse().forEach(function (s) { html += stampMini(s); });
      html += '</div>';
      var passStreak = 0, last3 = sh.stamps.slice(-3);
      if (last3.length === 3 && last3.every(function (x) { return x.passed; })) passStreak = 3;
      html += '<div class="small mut" style="margin-top:10px;line-height:1.7">' + (passStreak === 3 ? '最近 3 次连续及格，已获「连中三元」。' : '连续 3 次模考及格可得徽章「连中三元」。') + '</div>';
    }
    html += '</div>';

    /* 6 徽章墙 */
    var bn = 0; BADGES.forEach(function (b) { if (sh.badges[b.key]) bn++; });
    html += '<div class="sec-title"><h2>徽章墙</h2><span class="small mut">已获 ' + bn + ' / 5</span></div>';
    html += '<div class="card"><div class="bd-row">';
    BADGES.forEach(function (b) { html += badgeSvg(b, !!sh.badges[b.key]); });
    html += '</div><div class="small mut" style="margin-top:10px;line-height:1.7">千题进度：累计作答 ' + (ST.totalAnswered || 0) + ' / 1000 题次。</div></div>';

    html += '<p class="small mut" style="text-align:center;margin-top:14px;line-height:1.8">养成只升不降、不扣分，也不影响刷题与模考成绩。<br>可在「我的 → 偏好设置 → 书院养成」一键关闭。</p>';
    html += '</div>';
    return html;
  }

  window.Shu = {
    TREASURES: TREASURES, BADGES: BADGES,
    enabled: shuEnabled, checkBadges: checkBadges, checkin: checkin, afterKnow: afterKnow,
    afterExam: afterExam, afterAnswer: afterAnswer, afterWrongChange: afterWrongChange, afterBuy: afterBuy,
    showLevelUp: showLevelUp, lanternSvg: lanternSvg, treasureSvg: treasureSvg, badgeSvg: badgeSvg,
    renderShu: renderShu
  };
})();
