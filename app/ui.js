/* 新思想政考通 · 页面与路由（ui.js） */
'use strict';

/* ---------- 小工具 ---------- */
var _toastT = null;
function toast(msg) {
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastT);
  _toastT = setTimeout(function () { el.classList.remove('show'); }, 2300);
}
function snd(name) {
  if (!ST.settings.sound) return;
  if (window.ShuSound && ShuSound.play) {
    try { ShuSound.setEnabled(true); ShuSound.play(name); } catch (e) {}
  }
}
function applySound() {
  if (window.ShuSound && ShuSound.setEnabled) {
    try { ShuSound.setEnabled(!!ST.settings.sound); ShuSound.setVolume(0.85); } catch (e) {}
  }
}
function $(sel, root) { return (root || document).querySelector(sel); }
function fmtKnow(k) {
  k = Math.round((k || 0) * 10) / 10;
  return (k % 1 === 0) ? String(k) : k.toFixed(1);
}
function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

/* ---------- 图标 ---------- */
var SV = {
  home: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10.5V19a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1v-8.5"/></svg>',
  brush: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.2L16.8 4.2a1.8 1.8 0 0 1 2.6 2.6L7.8 18.4 4 20z"/><path d="M14.5 6.5l3 3"/><path d="M4 20h6"/></svg>',
  target: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>',
  user: '<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.6"/><path d="M4.5 20c.8-3.6 3.8-5.6 7.5-5.6s6.7 2 7.5 5.6"/></svg>',
  lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.2" r="1.1" fill="currentColor"/></svg>',
  lockBig: '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.2" r="1.2" fill="currentColor"/></svg>',
  search: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  book: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/></svg>',
  layers: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/><path d="M3 17.5l9 5 9-5"/></svg>',
  wrong: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14a1 1 0 0 1 1 1v15l-3.2-2-3.2 2-3.2-2L7.2 20 4 18V5a1 1 0 0 1 1-1z"/><path d="M9 9l6 6M15 9l-6 6"/></svg>',
  star: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/></svg>',
  chart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V11M10 20V5M15 20v-7M20 20V8"/></svg>',
  pen: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.2-4.2L16.8 4.2a1.8 1.8 0 0 1 2.6 2.6L7.8 18.4 4 20z"/><path d="M4 20h6"/></svg>',
  cal: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3.5v4M16 3.5v4"/><path d="M8.5 14h2M13.5 14h2M8.5 17.2h2"/></svg>',
  scroll: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8.5 8.5h7M8.5 12h7M8.5 15.5h4.5"/></svg>',
  file: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  gear: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};

/* ---------- 顶部栏 ---------- */
function topbar(title, back, right) {
  return '<header class="topbar">'
    + (back ? '<a class="back" href="' + back + '" aria-label="返回">‹</a>' : '')
    + '<h1>' + esc(title) + '</h1>'
    + '<div class="tb-r">' + (right || '') + '</div></header>';
}

/* ---------- 首页插画：书院山景（方案 C 轻快扁平 · 日光呼吸 / 云漂 / 飞鸟 / 檐灯 / 暖光微粒） ---------- */
function heroSvg() {
  return '<svg class="hero-scene" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice" aria-label="书院山景">'
    + '<defs>'
    + '<linearGradient id="hgSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d9"/><stop offset="1" stop-color="#ffe6bf"/></linearGradient>'
    + '<linearGradient id="hgFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0" stop-opacity="0"/><stop offset="1" stop-color="#fffaf0" stop-opacity="1"/></linearGradient>'
    + '<radialGradient id="hgSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe08a" stop-opacity=".95"/><stop offset=".6" stop-color="#ffd27a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>'
    + '</defs>'
    + '<rect width="360" height="190" fill="url(#hgSky)"/>'
    + '<circle class="sun-halo" cx="290" cy="46" r="46" fill="url(#hgSun)"/>'
    + '<circle class="sun-core" cx="290" cy="46" r="26" fill="#ffc766"/>'
    + '<g class="cloud1" fill="#fffaf0" opacity=".96"><rect x="34" y="30" width="52" height="14" rx="7"/><rect x="54" y="21" width="34" height="14" rx="7"/></g>'
    + '<g class="cloud2" fill="#fffaf0" opacity=".92"><rect x="196" y="26" width="44" height="12" rx="6"/><rect x="212" y="17" width="28" height="12" rx="6"/></g>'
    + '<g class="birds" fill="none" stroke="#a67c4f" stroke-width="2.4" stroke-linecap="round"><path d="M124 46 q8 -8 15 0 M141 46 q7 -8 14 0 M104 62 q6 -6 11 0 M117 62 q6 -6 11 0"/></g>'
    + '<g class="birds b2" fill="none" stroke="#b0895a" stroke-width="2" stroke-linecap="round" opacity=".85"><path d="M200 44 q7 -7 13 0 M214 44 q6 -7 12 0"/></g>'
    + '<path d="M0 118 Q 40 92 86 106 Q 122 116 156 100 Q 196 82 234 102 Q 270 118 300 104 Q 332 92 360 106 L360 190 L0 190 Z" fill="#eedcb8"/>'
    + '<path d="M0 134 Q 40 116 86 126 Q 124 134 162 122 Q 200 112 238 126 Q 280 140 316 126 Q 340 118 360 126 L360 190 L0 190 Z" fill="#dcc190"/>'
    + '<path d="M0 152 Q 70 136 150 148 L360 148 L360 190 L0 190 Z" fill="#c9a876"/>'
    + '<g transform="translate(0,0)">'
    + '<rect x="118" y="148" width="124" height="10" rx="5" fill="#b98f5e"/><rect x="156" y="156" width="48" height="6" rx="3" fill="#a67c4f"/>'
    + '<rect x="140" y="112" width="80" height="38" rx="4" fill="#fff8ea"/>'
    + '<path d="M168 150 V130 Q168 121 180 121 Q192 121 192 130 V150 Z" fill="#c0453a"/><circle cx="180" cy="137" r="1.8" fill="#f6d08e"/>'
    + '<g class="win-glow" fill="#ffd27a" stroke="#e3ac57" stroke-width="1.6"><rect x="148" y="120" width="14" height="14" rx="3.5"/><rect x="198" y="120" width="14" height="14" rx="3.5"/></g>'
    + '<path d="M155 120 V134 M148 127 H162 M205 120 V134 M198 127 H212" stroke="#e3ac57" stroke-width="1.4"/>'
    + '<rect x="128" y="102" width="104" height="10" rx="5" fill="#8e2a21"/>'
    + '<path d="M140 104 C 150 94 162 86 180 82 C 198 86 210 94 220 104 Z" fill="#b23a2e"/>'
    + '<rect x="162" y="70" width="36" height="16" rx="2" fill="#fff8ea"/><circle cx="180" cy="78" r="6" fill="#ffd27a"/>'
    + '<rect x="150" y="64" width="60" height="8" rx="4" fill="#8e2a21"/>'
    + '<path d="M160 66 C 168 58 174 52 180 50 C 186 52 192 58 200 66 Z" fill="#b23a2e"/><circle cx="180" cy="48" r="2.6" fill="#f0b64f"/>'
    + '<g class="lampL"><line x1="132" y1="108" x2="132" y2="114" stroke="#8e2a21" stroke-width="1.4"/><rect x="126" y="113" width="12" height="14" rx="6" fill="#e0533f"/><rect x="129" y="111.4" width="6" height="2.4" rx="1.2" fill="#f0b64f"/><line x1="132" y1="127" x2="132" y2="132" stroke="#f0b64f" stroke-width="1.8" stroke-linecap="round"/><circle cx="132" cy="127.8" r="1.6" fill="#f0b64f"/></g>'
    + '<g class="lampR"><line x1="228" y1="108" x2="228" y2="114" stroke="#8e2a21" stroke-width="1.4"/><rect x="222" y="113" width="12" height="14" rx="6" fill="#e0533f"/><rect x="225" y="111.4" width="6" height="2.4" rx="1.2" fill="#f0b64f"/><line x1="228" y1="127" x2="228" y2="132" stroke="#f0b64f" stroke-width="1.8" stroke-linecap="round"/><circle cx="228" cy="127.8" r="1.6" fill="#f0b64f"/></g>'
    + '</g>'
    + '<ellipse cx="64" cy="154" rx="24" ry="4" fill="#8a6a44" opacity=".18"/><rect x="60" y="126" width="6" height="28" rx="3" fill="#96714a"/>'
    + '<circle cx="63" cy="114" r="24" fill="#8fae8b"/><circle cx="46" cy="124" r="15" fill="#7c9f7d"/><circle cx="80" cy="122" r="14" fill="#a6c09e"/>'
    + '<circle cx="54" cy="106" r="4" fill="#e2704e"/><circle cx="72" cy="116" r="3.4" fill="#e2704e"/><circle cx="66" cy="100" r="3" fill="#e2704e"/>'
    + '<ellipse cx="308" cy="154" rx="17" ry="3.4" fill="#8a6a44" opacity=".18"/><rect x="306" y="132" width="5" height="22" rx="2.5" fill="#96714a"/>'
    + '<circle cx="308" cy="124" r="17" fill="#8fae8b"/><circle cx="298" cy="130" r="10" fill="#7c9f7d"/><circle cx="322" cy="128" r="10" fill="#a6c09e"/><circle cx="312" cy="118" r="3" fill="#e2704e"/>'
    + '<g fill="#ffdf94"><circle class="mote" cx="112" cy="134" r="2"/><circle class="mote m2" cx="232" cy="130" r="1.9"/><circle class="mote m3" cx="256" cy="138" r="1.7"/><circle class="mote m3" cx="96" cy="126" r="1.5" style="animation-delay:-1.2s"/><circle class="mote m2" cx="272" cy="132" r="1.6" style="animation-delay:-5s"/></g>'
    + '<path d="M0 160 Q 90 148 180 156 Q 270 164 360 150 L360 190 L0 190 Z" fill="#be9d6c"/>'
    + '<rect y="166" width="360" height="24" fill="url(#hgFade)"/>'
    + '</svg>';
}

/* ---------- 首页 · 书院 ---------- */
function renderHome() {
  var exam = nextExam();
  var o = overallStat();
  var ti = titleOf(ST.knowledge);
  var d = ensureToday(ST);
  var lit = 0, gold = 0;
  CHS.forEach(function (c) {
    var l = lampOf(c.id);
    if (l === 'gold') { gold++; lit++; } else if (l === 'lit') lit++;
  });
  var pct = ti.next ? Math.max(0, Math.min(100, Math.round((ST.knowledge - ti.cur.min) / (ti.next.min - ti.cur.min) * 100))) : 100;
  var accPct = o.done ? Math.round(o.acc * 100) : 0;
  var cu = !(ST.settings && ST.settings.cultivate === false);

  var html = '<div class="page">';
  /* hero */
  html += '<div class="hero">' + heroSvg()
    + (exam ? '<div class="exam-pill">距 ' + exam.year + ' ' + exam.label + '考试 <b>' + exam.days + '</b> 天</div>' : '')
    + '<div class="hero-txt"><div class="kicker">学 · 位 · 政 · 治</div><h1>新思想政考通</h1><p>把考点刷熟，把思路理清，沉着备考。</p></div>'
    + '</div>';
  if (Act.rollback()) {
    html += '<div class="card" style="margin-top:12px;border-color:#E3B7A8;background:#FFF6F2;padding:12px 14px"><div class="small" style="color:var(--red);line-height:1.7;font-weight:600">检测到系统时间被调早，会员权益已暂停；把手机时间校准后自动恢复。</div></div>';
  }

  /* 书院卡 */
  if (cu) {
  html += '<div class="card shu-card" style="margin-top:14px">'
    + '<div class="shu-top"><div class="seal-wlv">' + esc(ti.cur.name.charAt(0)) + '</div>'
    + '<div class="grow"><div class="shu-name">' + esc(ti.cur.name) + '<small>书院等级</small></div>'
    + '<div class="shu-kw">学识 <b>' + fmtKnow(ST.knowledge) + '</b>'
    + (ti.next ? ' · 距「' + ti.next.name + '」还差 ' + fmtKnow(Math.max(0, ti.next.min - ST.knowledge)) : ' · 已至最高等级')
    + '</div></div>'
    + '<div style="text-align:right;flex-shrink:0;white-space:nowrap"><div class="small mut">已点亮</div><div class="serif" style="font-weight:800;font-size:18px;line-height:1.3">' + lit + '<span class="mut" style="font-size:12px;font-weight:500"> / 18 盏</span></div></div>'
    + '</div>'
    + '<div class="prog"><i style="width:' + pct + '%"></i></div>'
    + '<div class="prog-txt"><span>' + (ti.next ? '下一级「' + ti.next.name + '」' : '书院最高等级') + '</span><span>' + pct + '%</span></div>'
    + '<div class="divider"></div>'
    + '<div class="row" style="gap:0">'
    + '<div class="grow"><div class="small mut">已刷题数</div><div class="serif" style="font-size:19px;font-weight:800">' + o.done + '<span class="mut" style="font-size:12px;font-weight:500;font-family:var(--sans)"> / ' + o.total + '</span></div></div>'
    + '<div class="grow"><div class="small mut">累计正确率</div><div class="serif" style="font-size:19px;font-weight:800;color:var(--green)">' + accPct + '<span style="font-size:12px">%</span></div></div>'
    + '<div class="grow"><div class="small mut">错题本</div><div class="serif" style="font-size:19px;font-weight:800;color:var(--red)">' + wrongList().length + '<span class="mut" style="font-size:12px;font-weight:500;font-family:var(--sans)"> 道</span></div></div>'
    + '</div>'
    + '<a class="shu-more" href="#/shu">进入书院 · 点灯 / 打卡 / 集章册 <span>›</span></a>'
    + '</div>';
  } else {
    html += '<div class="card" style="margin-top:14px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">共已刷 ' + o.done + ' / ' + o.total + ' 题 · 累计正确率 ' + accPct + '%</div><div class="small mut" style="margin-top:3px">错题本 ' + wrongList().length + ' 道待重练</div></div><a class="chip on" href="#/stats">统计 ›</a></div></div>';
  }

  /* 今日 */
  html += '<div class="card" style="margin-top:12px">'
    + '<div class="row between"><div class="today"><div><div class="t-num">' + d.count + '</div><div class="t-lab">今日已做（题）</div></div></div>'
    + '<span class="pill ' + (d.checkin ? 'ok' : 'free') + '">' + (d.checkin ? '今日已打卡 ✓' : '做满 10 题打卡 · 还差 ' + Math.max(0, 10 - d.count) + ' 题') + '</span></div>'
    + '<div class="quick">'
    + '<a href="#/chapters"><span class="qi">' + SV.book + '</span>刷题</a>'
    + '<a href="#/wrong"><span class="qi">' + SV.wrong + '</span>错题本</a>'
    + '<a href="#/search"><span class="qi">' + SV.search + '</span>搜题</a>'
    + '<a href="#/exam"><span class="qi">' + SV.target + '</span>模考</a>'
    + '</div></div>';

  /* 灯墙 */
  if (cu) {
  html += '<div class="card" style="margin-top:12px">'
    + '<div class="row between" style="margin-bottom:10px"><b class="serif" style="font-size:15px;letter-spacing:.03em">书院点灯</b><span class="small mut">亮灯 ' + lit + ' · 金灯 ' + gold + ' / 18</span></div>'
    + '<div class="lamps">';
  CHS.forEach(function (c, i) {
    var st = lampOf(c.id);
    var free = isFreeCh(c.id);
    var open = free || isMember();
    var href = open ? '#/ch/' + c.id : '#/lock/' + c.id;
    var label = c.id === 'c00' ? '导' : String(i);
    var cls = 'lamp ' + c.id + (st === 'lit' ? ' lit' : (st === 'gold' ? ' lit gold' : '')) + (free ? ' cur' : '');
    var title = c.title + ' · ' + (st === 'off' ? (open ? '未点' : '未开通') : (st === 'gold' ? '金灯' : '已亮'));
    html += '<a class="' + cls + '" href="' + href + '" title="' + esc(title) + '"><i></i><span>' + label + '</span></a>';
  });
  html += '</div>'
    + '<div class="legend"><span><i class="l1"></i>未点</span><span><i class="l2"></i>已亮（整章做完）</span><span><i class="l3"></i>金灯（正确率 ≥80%）</span></div>'
    + '<div class="small mut" style="margin-top:8px;line-height:1.7">点一盏灯进入对应章节。免费版开放导论 + 第一章，其余 16 章需开通会员。</div>'
    + '</div>';
  }

  html += '<p style="font-size:11.5px;color:var(--ink-3);text-align:center;line-height:1.8;margin-top:18px">题库为根据考纲整理的复习题库 · 解析为参考要点，以教材为准</p>';
  html += '<div style="height:6px"></div></div>';
  return html;
}

/* ---------- 练习 Tab ---------- */
function renderPractice() {
  var o = overallStat(), w = wrongList().length;
  var html = topbar('练习', null, '');
  html += '<div class="page">';
  html += '<div class="list">'
    + '<a class="li" href="#/chapters"><span class="li-ic">' + SV.book + '</span><div class="grow"><div class="li-t">章节练习</div><div class="li-d">18 章 · ' + QS.length + ' 题　免费开放导论 + 第一章</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/special"><span class="li-ic">' + SV.layers + '</span><div class="grow"><div class="li-t">专项练习</div><div class="li-d">按题型跨章：单选 / 多选 / 判断 / 简答</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/wrong"><span class="li-ic">' + SV.wrong + '</span><div class="grow"><div class="li-t">错题本</div><div class="li-d">答错自动收集 · 当前 ' + w + ' 道</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/search"><span class="li-ic">' + SV.search + '</span><div class="grow"><div class="li-t">搜题</div><div class="li-d">关键词搜题干、选项、解析</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/fav"><span class="li-ic">' + SV.star + '</span><div class="grow"><div class="li-t">收藏夹</div><div class="li-d">已收藏 ' + ST.fav.length + ' 题</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/stats"><span class="li-ic">' + SV.chart + '</span><div class="grow"><div class="li-t">学习统计</div><div class="li-d">已练 ' + o.done + ' 题 · 正确率 ' + (o.done ? Math.round(o.acc * 100) : 0) + '%</div></div><span class="li-r">›</span></a>'
    + '</div>';

  var lk = isMember() ? '' : '<span class="li-lock on">会员</span>';
  html += '<div class="sec-title"><h2>更多学习工具</h2><span class="small mut">' + (isMember() ? '全部可用' : '开通会员解锁') + '</span></div>';
  html += '<div class="list">'
    + '<a class="li" href="#/daily"><span class="li-ic">' + SV.cal + '</span><div class="grow"><div class="li-t">每日一练' + lk + '</div><div class="li-d">每天 10 题：单选 5 · 多选 2 · 判断 2 · 简答 1 · 完成自动打卡</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/paper"><span class="li-ic">' + SV.file + '</span><div class="grow"><div class="li-t">自定义组卷' + lk + '</div><div class="li-d">自选题型、章节、题量，生成一份专属练习</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/recite"><span class="li-ic">' + SV.book + '</span><div class="grow"><div class="li-t">背题模式' + lk + '</div><div class="li-d">直接看答案与解析，不答题、不记分</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/plan"><span class="li-ic">' + SV.target + '</span><div class="grow"><div class="li-t">学习计划' + lk + '</div><div class="li-d">按最近一场考试倒排，每天 20 题</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/quick"><span class="li-ic">' + SV.pen + '</span><div class="grow"><div class="li-t">考点速记' + lk + '</div><div class="li-d">记忆锚点 + 串背口诀，考前过一遍</div></div><span class="li-r">›</span></a>'
    + '<a class="li" href="#/report"><span class="li-ic">' + SV.chart + '</span><div class="grow"><div class="li-t">学习报告' + lk + '</div><div class="li-d">薄弱章节、模考均分与趋势、复习建议</div></div><span class="li-r">›</span></a>'
    + '</div>';

  html += '<div class="sec-title"><h2>当前练习设置</h2><a class="more" href="#/me">去修改 ›</a></div>';
  html += '<div class="card" style="padding:12px 14px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">出题顺序 · 选项乱序</div><div class="small mut" style="margin-top:3px">选项乱序开启后，单选的「A」不再总对答案</div></div>'
    + '<div class="chips"><span class="chip on">' + orderName(ST.settings.order) + '</span><span class="chip' + (ST.settings.shuffleOpts ? ' on' : '') + '">' + (ST.settings.shuffleOpts ? '选项乱序' : '选项原序') + '</span></div></div></div>';
  html += '</div>';
  return html;
}

/* ---------- 章节列表 ---------- */
function renderChapters() {
  var mem = isMember();
  var html = topbar('章节练习', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="card" style="padding:12px 14px;margin-bottom:12px"><div class="row between"><div class="small" style="color:var(--ink-2);line-height:1.65"><b>18 章 ' + QS.length + ' 题</b>　免费版开放导论 + 第一章（58 题）' + (mem ? '<br><span class="green">会员已开通：全部章节解锁</span>' : '') + '</div></div></div>';
  html += '<div class="list">';
  CHS.forEach(function (c, i) {
    var open = mem || isFreeCh(c.id);
    var s = chapStat(c.id);
    var label = c.id === 'c00' ? '导' : String(i);
    var sub;
    if (!open) {
      var wc = wrongCount(c.id);
      sub = '<span class="li-lock">锁定 · 开通解锁</span>' + (wc ? ' <span class="red">你已错 ' + wc + ' 道</span>' : '');
      html += '<a class="ch-item lk" href="#/lock/' + c.id + '"><div class="ch-no">' + SV.lock + '</div><div class="grow"><div class="ch-t">' + esc(c.title) + '</div><div class="ch-s">共 ' + s.total + ' 题 · ' + sub + '</div></div><span class="li-r">›</span></a>';
      return;
    }
    var pctW = s.total ? Math.round(s.done / s.total * 100) : 0;
    html += '<a class="ch-item" href="#/ch/' + c.id + '"><div class="ch-no">' + label + '</div><div class="grow"><div class="ch-t">' + esc(c.title) + '</div>'
      + '<div class="ch-s">共 ' + s.total + ' 题 · 已做 ' + s.done + (s.done ? ' · 正确率 ' + Math.round(s.acc * 100) + '%' : '') + '</div>'
      + '<div class="ch-bar"><i style="width:' + pctW + '%"></i></div></div><span class="li-r">›</span></a>';
  });
  html += '</div></div>';
  return html;
}

/* ---------- 章节详情 ---------- */
function renderChapter(chId) {
  if (!CHMAP[chId]) return '<div class="page"><div class="empty"><p>章节不存在</p></div></div>';
  var mem = isMember();
  if (!mem && !isFreeCh(chId)) { location.replace('#/lock/' + chId); return ''; }
  var c = CHMAP[chId];
  var s = chapStat(chId);
  var qs = CH_QS[chId] || [];
  var cnt = { single: 0, multi: 0, judge: 0, essay: 0 };
  qs.forEach(function (q) { cnt[q.type]++; });
  var pctW = s.total ? Math.round(s.done / s.total * 100) : 0;
  var html = topbar(chShort(chId) + ' · 章节练习', '#/chapters', '');
  html += '<div class="page">';
  html += '<div class="card">'
    + '<div class="row between"><span class="badge ' + (isFreeCh(chId) ? 't-essay' : 't-multi') + '">' + (isFreeCh(chId) ? '免费章节' : '会员章节') + '</span><span class="small mut">共 ' + s.total + ' 题</span></div>'
    + '<h2 class="serif" style="font-size:20px;font-weight:800;line-height:1.45;margin-top:10px">' + esc(c.title) + '</h2>'
    + '<div class="row" style="margin-top:12px;gap:6px;flex-wrap:wrap">'
    + '<span class="chip">单选 ' + cnt.single + '</span><span class="chip">多选 ' + cnt.multi + '</span><span class="chip">判断 ' + cnt.judge + '</span><span class="chip">简答 ' + cnt.essay + '</span>'
    + '</div>'
    + '<div class="divider"></div>'
    + '<div class="row between small" style="color:var(--ink-2)"><span>已做 <b>' + s.done + '</b> / ' + s.total + '</span><span>' + (s.done ? '正确率 <b>' + Math.round(s.acc * 100) + '%</b>' : '还没开始') + '</span></div>'
    + '<div class="ch-bar" style="height:6px"><i style="width:' + pctW + '%"></i></div>'
    + '</div>';

  html += '<div class="sec-title"><h2>练习设置</h2><span class="small mut">对章节练习、专项练习生效</span></div>';
  html += '<div class="card"><div style="font-size:13px;color:var(--ink-2);font-weight:600;margin-bottom:8px">出题顺序</div><div class="chips">';
  ORDERS.forEach(function (o) {
    html += '<button class="chip' + (ST.settings.order === o.key ? ' on' : '') + '" data-act="set-order" data-o="' + o.key + '">' + o.name + '</button>';
  });
  html += '</div>'
    + '<div class="row between" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><div><div style="font-size:13.5px;font-weight:600">选项乱序</div><div class="small mut" style="margin-top:2px">打乱单选、多选题的选项顺序</div></div>'
    + '<button class="switch ' + (ST.settings.shuffleOpts ? 'on' : '') + '" data-act="toggle-shuffle" aria-label="选项乱序"></button></div>'
    + '</div>';

  html += '<p class="small mut" style="margin-top:14px;line-height:1.8">章节练习不显示分数与分值：客观题提交后立刻告诉你对错并给解析，答错自动收进错题本；简答题提交后展示要点、解析与参考答案要点，由你自己对照。</p>';
  html += '<div class="actbar" style="margin-top:18px"><button class="btn btn-red btn-block" data-act="start-ch" data-ch="' + chId + '">开始练习（' + s.total + ' 题）</button></div>';
  html += '</div>';
  return html;
}

/* ---------- 专项练习 ---------- */
function renderSpecial() {
  var mem = isMember();
  var pool = searchPool();
  var html = topbar('专项练习', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="card" style="padding:12px 14px"><div class="small" style="color:var(--ink-2);line-height:1.7">'
    + (mem ? '当前范围：<b>全部 18 章</b>（' + QS.length + ' 题）' : '当前范围：<b>导论 + 第一章</b>（' + pool.length + ' 题）　开通会员后可跨全部 18 章练')
    + '<br>专项练习按题型抽题，不显示分数；每次练习整好一组，答完即止。</div></div>';

  html += '<div class="list" style="margin-top:12px">';
  /* 4 类题型 */
  var desc = {
    single: '单项选择 · 4 选 1',
    multi: '多项选择 · 全对算对',
    judge: '判断正误 · 对 / 错',
    essay: '简答：提交即出要点、解析与参考答案要点'
  };
  TYPE_ORDER.forEach(function (t) {
    var arr = pool.filter(function (q) { return q.type === t; });
    if (!arr.length) {
      html += '<div class="li"><span class="li-ic">' + SV.layers + '</span><div class="grow"><div class="li-t">' + TYPE_NAME[t] + '专项</div><div class="li-d">' + desc[t] + '（当前范围暂无）</div></div></div>';
      return;
    }
    html += '<div class="li"><span class="li-ic" style="color:var(--red)">' + SV.layers + '</span>'
      + '<div class="grow"><div class="li-t"><span class="badge t-' + t + '" style="margin-right:6px">' + TYPE_NAME[t] + '</span>' + arr.length + ' 题</div><div class="li-d">' + desc[t] + '</div></div>'
      + '<button class="btn btn-red btn-sm" data-act="start-type" data-type="' + t + '">开始</button></div>';
  });
  html += '</div>';

  html += '<p class="small mut" style="margin-top:14px;line-height:1.8">简答专项不判分、不打分：提交后直接展示要点、解析与参考答案要点，供你对照自评；是否加入错题本由你自己决定。</p>';
  html += '</div>';
  return html;
}

/* ---------- 锁定页 ---------- */
function renderLock(chId) {
  var c = CHMAP[chId] || { title: chId };
  var total = (CH_QS[chId] || []).length;
  var wc = wrongCount(chId);
  var html = topbar('章节锁定', '#' + (isFreeCh(chId) ? '/home' : '/chapters'), '');
  html += '<div class="page"><div class="lockpg">'
    + '<div class="lock-ic">' + SV.lockBig + '</div>'
    + '<h2>' + esc(c.title) + '</h2>'
    + '<div class="ch-sub">本章共 ' + total + ' 题 · 会员解锁</div>'
    + (wc ? '<div class="lock-loss">' + SV.lock + ' 本章你已错 <b>&nbsp;' + wc + '&nbsp;</b> 道题</div>' : '')
    + '<div class="lockcopy">' + LOCK_COPY + '</div>'
    + '<div style="margin-top:20px"><a class="btn btn-red btn-block" href="#/pay">开通会员</a></div>'
    + '<div style="margin-top:10px"><a class="btn btn-ghost btn-block" href="#/chapters">看看其他章节</a></div>'
    + '<p class="small mut" style="margin-top:16px;line-height:1.8">会员：' + QS.length + ' 题全部可用，含全部解析、错题重练、无限模考。</p>'
    + '</div></div>';
  return html;
}

/* ---------- 开通页：本机码 / 激活码 / 套餐 / 收款码 ---------- */
function payCfg() {
  var p = (META && META.pay) || {};
  var defPlans = [
    { id: 'h6', name: '半年包', sub: '180 天', price: '58', desc: '全部 18 章 555 题、无限次模考、错题重练 + 解析、每日一练 / 组卷 / 背题 / 速记 / 报告。', t: 'h6', days: 180 },
    { id: 'perm', name: '永久版', sub: '永久有效', price: '98', desc: '全部功能 + 后续题库更新，一次开通长期使用。', hot: true, t: 'pm', days: 0 },
    { id: 'vip', name: '尊享 VIP 版', sub: '永久 + 专属服务', price: '168', desc: '永久版全部 + 专属小群 + 问题优先答（参考要点，以教材为准，不承诺标准答案）+ 题库更新优先看。', t: 'cu', days: 0 }
  ];
  var plans = (p.plans && p.plans.length) ? p.plans : defPlans;
  var promo = p.promo || { title: '首发福利倒计时', days: 15, text: '倒计时内开通任意正式套餐，送《简答题答题模板》+《速记口诀包》，开通后联系卖家领取' };
  var cnt = p.count;
  var count = 0;
  if (cnt !== false && (!cnt || cnt.on !== false)) count = (cnt && cnt.base) || 0;
  var qrW = p.qrWechat || (!p.qrAlipay && p.qr) || '';
  var qrA = p.qrAlipay || '';
  return { plans: plans, promo: promo, qrW: qrW, qrA: qrA, wechat: p.wechat || '', count: count, note: p.note || '' };
}
var _payCdTimer = null;
function stopPayCd() { if (_payCdTimer) { clearInterval(_payCdTimer); _payCdTimer = null; } }
function fmtCd(ms) {
  var s = Math.max(0, Math.floor(ms / 1000));
  var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return d + ' 天 ' + pad2(h) + ':' + pad2(m) + ':' + pad2(ss);
}
function startPayCd() {
  stopPayCd();
  var el = document.getElementById('payCd');
  if (!el) return;
  var cfg = payCfg();
  var days = parseFloat((cfg.promo && cfg.promo.days) || 0);
  if (!(days > 0)) return;
  var end = (ST.promoStart || Date.now()) + days * 86400000;
  function tick() {
    var e = document.getElementById('payCd');
    if (!e) { stopPayCd(); return; }
    e.textContent = fmtCd(end - Date.now());
  }
  tick();
  _payCdTimer = setInterval(tick, 1000);
}
function planKey(p, i) { return (p && p.id != null && p.id !== '') ? String(p.id) : ('i' + i); }
function pickPlanIndex(cfg) {
  var want = '', plans = (cfg && cfg.plans) || [], i;
  try { want = localStorage.getItem('zsk_pay_pick') || ''; } catch (e) {}
  for (i = 0; i < plans.length; i++) if (want && planKey(plans[i], i) === want) return i;
  for (i = 0; i < plans.length; i++) if (plans[i].hot) return i;
  return plans.length ? 0 : -1;
}
function setPickPlan(k) { try { localStorage.setItem('zsk_pay_pick', k || ''); } catch (e) {} }
function planAmtText(p) {
  var pr = p && p.price != null ? String(p.price).trim() : '';
  if (pr === '') return (p && p.sub) || '价格咨询卖家';
  if (pr === '0' || pr === '免费' || pr === 'free') return '免费';
  return '¥' + pr;
}
function scrollToEl(id) {
  var el = document.getElementById(id);
  if (!el) return;
  try { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
}
function renderPay() {
  var cfg = payCfg();
  var pi = pickPlanIndex(cfg);
  var pick = pi >= 0 ? cfg.plans[pi] : null;
  var pickAmt = pick ? planAmtText(pick) : '';
  var pl = planLabel();
  var ent = Act.ent();
  var expd = Act.expiredEnt();
  var dev = Act.ready ? Act.devCode() : '加载中…';
  var html = topbar('开通会员', '#/me', '');
  html += '<div class="page">';
  /* 福利倒计时（由题库编辑页配置；默认 15 天，自首次打开起算） */
  var pdays = parseFloat((cfg.promo && cfg.promo.days) || 0);
  var pEnd = (ST.promoStart || Date.now()) + pdays * 86400000;
  if (pdays > 0 && pEnd > Date.now()) {
    html += '<div class="strip"><span>🎁 <b>' + esc(cfg.promo.title || '首发福利倒计时') + '</b> · 距结束</span><span class="cd" id="payCd">' + fmtCd(pEnd - Date.now()) + '</span><span class="fl">' + esc(cfg.promo.text || '') + '</span></div>';
  }

  /* 当前状态 + 本机码 */
  html += '<div class="card pay-status">'
    + '<div class="row between"><div><div class="small mut">当前身份</div><div class="serif" style="font-size:19px;font-weight:800;margin-top:2px">' + esc(pl.text) + '</div></div>'
    + '<span class="pill ' + (pl.vip ? 'vip' : 'free') + '">' + (pl.vip ? '已开通' : '免费版') + '</span></div>';
  if (ent && ent.type !== 'perm') {
    html += '<div class="small mut" style="margin-top:6px">到期时间：<b style="color:var(--ink-2)">' + Act.untilText(ent) + '</b>（' + Act.leftText(ent) + '）</div>';
  } else if (ent && ent.type === 'perm') {
    html += '<div class="small mut" style="margin-top:6px">永久有效 · 无需续费</div>';
  } else if (expd) {
    html += '<div class="small" style="margin-top:6px;color:var(--red)">会员已于 ' + Act.untilText(expd) + ' 到期，已回到免费版；学习记录保留，续期后立即恢复。</div>';
  } else {
    html += '<div class="small mut" style="margin-top:6px">免费版可练导论 + 第一章 58 题，终身 2 次免费模考。</div>';
  }
  html += '<div class="dev-box"><div class="small mut">本机码（一机一码，发给卖家生成激活码）</div>'
    + '<div class="dev-code" id="devCode">' + esc(dev) + '</div>'
    + '<div class="row" style="gap:8px;margin-top:8px"><button class="btn btn-gold btn-sm grow" data-act="copy-dev">复制本机码</button>'
    + '<a class="btn btn-ghost btn-sm grow" href="#/update">题库更新 / 导入</a></div></div>';
  html += '</div>';

  /* 激活码入口 */
  html += '<div class="card" style="margin-top:12px">'
    + '<div class="row between"><b class="serif" style="font-size:15px">输入激活码</b><span class="small mut">离线校验 · 不联网</span></div>'
    + '<textarea id="actInput" class="act-in" rows="2" placeholder="把卖家发来的激活码粘贴到这里（ZSK1. 开头）" autocomplete="off" spellcheck="false"></textarea>'
    + '<div class="row" style="margin-top:10px;gap:8px"><button class="btn btn-ghost btn-sm" data-act="paste-act">粘贴</button><button class="btn btn-red grow" data-act="do-activate">立即激活</button></div>'
    + '<div id="actMsg" class="act-msg" style="display:none"></div>'
    + '</div>';

  /* 套餐：点卡片即展开付款面板（收款码就在卡片内，不再另设重复的金额栏） */
  html += '<div class="sec-title" id="plansTop"><h2>套餐说明</h2><span class="small mut">' + (cfg.plans.length ? '点套餐卡片，直接在卡片内扫码付款' : '价格由卖家告知') + '</span></div>';
  var hasW = !!cfg.qrW, hasA = !!cfg.qrA;
  cfg.plans.forEach(function (p, i) {
    var pr = p.price == null ? '' : String(p.price).trim();
    var sub = p.sub ? String(p.sub) : '';
    var priceHtml, noSub = false, on = (i === pi);
    var key = planKey(p, i);
    if (pr === '') { priceHtml = '<span class="p-ask">' + esc(p.sub || '价格咨询卖家') + '</span>'; noSub = true; }
    else {
      var amt = (pr === '0' || pr === '免费' || pr === 'free') ? '免费' : '¥' + esc(pr);
      priceHtml = '<span class="amt">' + amt + '</span>' + (sub ? '<small>/ ' + esc(sub) + '</small>' : '');
      if (!sub) noSub = true;
    }
    html += '<div class="price' + (p.hot ? ' hot' : '') + (on ? ' sel' : '') + '" id="plan-' + esc(key) + '" data-act="pick-plan" data-k="' + esc(key) + '" role="button" aria-pressed="' + (on ? 'true' : 'false') + '">' + (p.hot ? '<div class="hotflag">多数人选这个</div>' : '')
      + '<div class="p-top"><div class="p-name">' + esc(p.name) + '</div><div class="p-price' + (noSub ? ' nosub' : '') + '">' + priceHtml + '</div></div>'
      + (p.tag ? '<div class="p-tag">' + esc(p.tag) + '</div>' : '')
      + (p.desc ? '<div class="p-desc">' + esc(p.desc) + '</div>' : '')
      + '<div class="p-pick">' + (on ? '<span class="pp-on">✓ 已选此套餐，在下方扫码付款</span>' : '<span class="pp-off">点我选择此套餐，去付款 ›</span>') + '</div>';
    if (on) {
      html += '<div class="p-pay" data-act="pay-inner" role="region">';
      if (hasW || hasA) {
        var bothQr = hasW && hasA, firstQr = hasW ? 'w' : 'a';
        if (bothQr) {
          html += '<div class="qr-tabs" role="tablist">'
            + '<button type="button" class="qr-tab' + (firstQr === 'w' ? ' on' : '') + '" data-act="qr-tab" data-k="w">微信支付</button>'
            + '<button type="button" class="qr-tab' + (firstQr === 'a' ? ' on' : '') + '" data-act="qr-tab" data-k="a">支付宝</button>'
            + '</div>';
        } else {
          html += '<div class="qr-single-lab">' + (hasW ? '微信支付' : '支付宝') + '</div>';
        }
        html += '<div class="qr-panes">'
          + (hasW ? '<div class="qr-pane' + (firstQr === 'w' ? ' on' : '') + '" data-k="w"><img class="qr-img qr-big" src="' + cfg.qrW + '" alt="微信收款码"></div>' : '')
          + (hasA ? '<div class="qr-pane' + (firstQr === 'a' ? ' on' : '') + '" data-k="a"><img class="qr-img qr-big" src="' + cfg.qrA + '" alt="支付宝收款码"></div>' : '')
          + '</div>'
          + '<div class="qr-hint">请用微信 / 支付宝「扫一扫」扫码，付款金额自己输入 <b class="qh-amt" data-act="copy-amt" role="button" title="点击复制金额">' + esc(pickAmt) + '</b>（' + esc(pick.name) + '）；<b class="qh-copy">点金额可一键复制</b>，扫码后粘贴即可，建议备注本机码后四位；付完把本机码或付款截图发给卖家，确认后回发激活码。</div>';
      }
      else html += '<div class="qr-ph"><b>收款码位</b><span>卖家在题库编辑页上传微信 / 支付宝收款码并导出题库包后，这里自动显示收款码</span></div>';
      html += '<div class="small p-steps">'
        + '<b>开通三步：</b><br>① 点「复制本机码」，把本机码发给卖家' + (cfg.wechat ? '<span class="wx-copy" data-act="copy-wechat" role="button" title="点击复制微信号">微信 ' + esc(cfg.wechat) + '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg></span>' : '') + '<br>'
        + '② 扫上方收款码付款（金额填 <b style="color:var(--red)">' + esc(pickAmt) + '</b>），付完把本机码发给卖家<br>'
        + '③ 把卖家回你的激活码粘贴到上方，点「立即激活」'
        + '</div>';
      if (cfg.note) html += '<div class="small mut p-note">' + esc(cfg.note) + '</div>';
      html += '</div>';
    }
    html += '</div>';
  });

  if (cfg.count > 0) {
    html += '<p class="small mut" style="text-align:center;margin-top:12px">已有 <b style="color:var(--ink-2)">' + cfg.count + '</b> 位同学开通使用</p>';
  }
  html += '<p class="disclaim" style="text-align:center">题库为本人根据考纲整理的复习题库，帮你把考点刷熟、提高备考效率；解析为参考要点，一切以教材为准。<br>激活码一机一码，仅限本机使用；到期后自动回免费版，学习数据保留。</p>';
  html += '</div>';
  return html;
}

/* ---------- 错题本 ---------- */
function renderWrong() {
  var mem = isMember();
  var ids = wrongList();
  var freeObj = [], freeEss = [], lockMap = {};
  if (!mem) {
    ids.forEach(function (id) {
      var q = QMAP[id];
      if (!isFreeCh(q.ch)) { (lockMap[q.ch] = lockMap[q.ch] || []).push(id); return; }
      (q.type === 'essay' ? freeEss : freeObj).push(id);
    });
  } else {
    ids.forEach(function (id) {
      var q = QMAP[id];
      (q.type === 'essay' ? freeEss : freeObj).push(id);
    });
    /* 会员：按章节归组展示更清爽：直接全部放 freeObj/freeEss */
  }
  freeObj.sort(function (a, b) { return (ST.wrong[b].since || 0) - (ST.wrong[a].since || 0); });
  freeEss.sort(function (a, b) { return (ST.wrong[b].since || 0) - (ST.wrong[a].since || 0); });
  var lockChs = Object.keys(lockMap).sort(function (a, b) { return lockMap[b].length - lockMap[a].length; });
  var lockedTotal = 0;
  lockChs.forEach(function (ch) { lockedTotal += lockMap[ch].length; });

  var html = topbar('错题本', '#/practice', '<span class="small mut">共 ' + ids.length + ' 道</span>');
  html += '<div class="page">';
  html += '<div class="card" style="padding:11px 14px;margin-bottom:12px"><div class="small" style="color:var(--ink-2);line-height:1.7">客观题答错自动收进来，连续答对 2 次自动移出；简答题由你自己加入 / 移出（「已掌握」即移出）。</div></div>';

  if (!ids.length) {
    html += '<div class="empty"><div class="ei">' + SV.wrong + '</div><p>还没有错题<br>去刷题吧，答错的题会自动收进来</p><a class="btn btn-red" href="#/chapters">去刷题</a></div></div>';
    return html;
  }

  /* 锁定章节（免费版）：只给动态数字 + 锁文案，不给题干 / 答案 / 解析 */
  if (lockChs.length) {
    html += '<div class="sec-title"><h2>锁定章节的错题</h2><span class="small mut">共 ' + lockedTotal + ' 道 · 已为你记录</span></div>';
    lockChs.forEach(function (ch) {
      html += '<a class="wlock" href="#/pay" style="display:block">'
        + '<div class="wl-t"><span class="lk">' + SV.lock + '</span><span>' + esc(chShort(ch)) + '　你错了 <b>' + lockMap[ch].length + '</b> 道题</span></div>'
        + '<div class="wl-c">' + LOCK_COPY + '</div></a>';
    });
    html += '<p class="small mut" style="margin:-2px 2px 14px;line-height:1.7">后台已记录这 ' + lockedTotal + ' 道错题，开通后即可查看题干、正确答案与解析并重练。</p>';
  }

  if (freeObj.length || freeEss.length) {
    if (lockChs.length || mem) html += '<div class="sec-title"><h2>' + (mem ? '全部错题' : '导论 + 第一章的错题') + '</h2><span class="small mut">' + (freeObj.length + freeEss.length) + ' 道</span></div>';
    freeObj.forEach(function (id) {
      var q = QMAP[id];
      var w = ST.wrong[id] || {};
      html += '<div class="wcard">'
        + '<div class="row between"><div class="qmeta"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span></div>'
        + (w.right ? '<span class="small green">已答对 ' + w.right + ' 次</span>' : '') + '</div>'
        + '<div class="ws clamp2">' + esc(q.stem) + '</div>'
        + '<div class="wa">正确答案：' + esc(answerPlain(q)) + '</div>'
        + '<div class="wex clamp2">' + esc(q.explain || '') + '</div>'
        + '<div class="wact"><button class="btn btn-red btn-sm" data-act="redo" data-id="' + id + '">重练</button>'
        + '<a class="btn btn-ghost btn-sm" href="#/q/' + id + '">看解析</a>'
        + '<button class="btn btn-ghost btn-sm" data-act="unwrong" data-id="' + id + '">移出</button></div></div>';
    });
    freeEss.forEach(function (id) {
      var q = QMAP[id];
      var lv = ST.essaySelf[id];
      var lvTxt = lv === 'know' ? '自评：会' : (lv === 'fuzzy' ? '自评：模糊' : (lv === 'no' ? '自评：不会' : '自评加入'));
      html += '<div class="wcard">'
        + '<div class="row between"><div class="qmeta"><span class="badge t-essay">简答</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span><span class="pill lock">' + lvTxt + ' · 自评加入</span></div></div>'
        + '<div class="ws clamp2">' + esc(q.stem) + '</div>'
        + '<div class="wact"><button class="btn btn-red btn-sm" data-act="redo" data-id="' + id + '">遮答案重做</button>'
        + '<a class="btn btn-ghost btn-sm" href="#/q/' + id + '">看要点</a>'
        + '<button class="btn btn-ghost btn-sm" data-act="master-essay" data-id="' + id + '">已掌握</button></div></div>';
    });
    if (lockedTotal) {
      html += '<div class="note" style="margin-top:14px">锁定章节你已错 ' + lockedTotal + ' 道题</div>';
    }
  }
  html += '<div style="height:10px"></div></div>';
  return html;
}

/* ---------- 收藏夹 ---------- */
function renderFav() {
  var html = topbar('收藏夹', '#/practice', '<span class="small mut">' + ST.fav.length + ' 题</span>');
  html += '<div class="page">';
  if (!ST.fav.length) {
    html += '<div class="empty"><div class="ei">' + SV.star + '</div><p>还没有收藏<br>答题时点右上角的星标即可收藏</p><a class="btn btn-red" href="#/chapters">去刷题</a></div></div>';
    return html;
  }
  html += '<div class="list">';
  ST.fav.forEach(function (id) {
    var q = QMAP[id];
    if (!q) return;
    html += '<a class="res" href="#/q/' + id + '"><div class="res-t clamp2">' + esc(q.stem) + '</div><div class="res-m"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span>' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</div></a>';
  });
  html += '</div></div>';
  return html;
}

/* ---------- 搜题 ---------- */
function normText(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, '');
}
function searchHay(q) {
  var parts = [q.stem, q.explain || '', q.analysis || '', q.mnemonic || ''];
  if (q.options) parts = parts.concat(q.options);
  if (q.points) parts = parts.concat(q.points);
  if (q.refs) parts = parts.concat(q.refs);
  if (q.anchors) parts = parts.concat(q.anchors);
  return normText(parts.join('\u0001'));
}
function hlText(text, kw) {
  var safe = esc(text);
  var toks = String(kw || '').trim().split(/\s+/).filter(Boolean);
  toks.forEach(function (t) {
    var re = new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
    safe = safe.replace(re, function (m) { return '<mark>' + m + '</mark>'; });
  });
  return safe;
}
function searchInitialHtml() {
  var mem = isMember();
  var pool = searchPool();
  return '<div class="card" style="padding:14px"><div class="small" style="color:var(--ink-2);line-height:1.8"><b>搜什么：</b>题干、选项、解析、要点、口诀都能搜。<br>'
    + (mem ? '会员版：可搜 <b>全部 18 章 ' + QS.length + ' 题</b>。' : '免费版：仅可搜 <b>导论 + 第一章</b>（' + pool.length + ' 题）；开通后可搜全部 ' + QS.length + ' 题。')
    + '</div></div>';
}
function searchRun(kw) {
  var box = document.getElementById('sres');
  if (!box) return;
  var k = normText(kw);
  if (!k) { box.innerHTML = searchInitialHtml(); return; }
  var pool = searchPool();
  var hits = [];
  pool.forEach(function (q) { if (searchHay(q).indexOf(k) >= 0) hits.push(q); });
  if (!hits.length) {
    box.innerHTML = '<div class="empty"><div class="ei">' + SV.search + '</div><p>免费范围（导论 + 第一章）里没搜到「' + esc(kw.trim()) + '」<br>' + (isMember() ? '换个更短的关键词试试' : '该内容可能在后续 16 章，开通会员后可全库搜索') + '</p></div>';
    return;
  }
  var max = 60;
  var html = '<div class="small mut" style="margin:2px 2px 8px">在' + (isMember() ? '全部 18 章' : '导论 + 第一章') + '找到 <b style="color:var(--ink-2)">' + hits.length + '</b> 条' + (hits.length > max ? '（先显示前 ' + max + ' 条，可补充关键词缩小范围）' : '') + '</div><div class="list">';
  hits.slice(0, max).forEach(function (q) {
    html += '<a class="res" href="#/q/' + q.id + '"><div class="res-t">' + hlText(q.stem, kw) + '</div><div class="res-m"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span>' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</div></a>';
  });
  html += '</div>';
  box.innerHTML = html;
}
function renderSearch() {
  var html = topbar('搜题', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="searchbox"><span class="s-ic">' + SV.search + '</span><input id="sq" type="search" placeholder="输入关键词，如：两个结合、中国式现代化" autocomplete="off" enterkeyhint="search"></div>';
  html += '<div id="sres" style="margin-top:12px">' + searchInitialHtml() + '</div>';
  html += '</div>';
  return html;
}

/* ---------- 题目详情（搜索结果 / 收藏 / 错题「看解析」） ---------- */
function renderDetail(id) {
  var q = QMAP[id];
  if (!q) return '<div class="page"><div class="empty"><p>题目不存在</p></div></div>';
  if (!isMember() && !isFreeCh(q.ch)) { location.replace('#/lock/' + q.ch); return ''; }
  var from = '#/search';
  var html = topbar('题目详情', from, '');
  html += '<div class="page"><div class="card qcard">';
  html += '<div class="qhead"><div class="qmeta"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span></div>'
    + '<button class="fav-btn ' + (isFav(q.id) ? 'on' : '') + '" data-act="fav" data-id="' + q.id + '" aria-label="收藏">' + (isFav(q.id) ? ICON_STAR_ON : ICON_STAR) + '</button></div>';
  html += '<div class="stem">' + esc(q.stem) + '</div>';
  if (q.type === 'essay') {
    html += essayPointsHtml(q);
    html += '<div class="blk gold"><h4>解析</h4>' + essayAnalysisHtml(q) + '</div>';
    html += essayRefsHtml(q);
  } else {
    html += '<div class="opts">';
    if (q.type === 'judge') {
      html += '<div class="opt ' + (q.answer ? 'ok' : '') + ' dis"><span class="k">√</span><span class="tx">正确</span>' + (q.answer ? '<span class="mark">正确答案</span>' : '') + '</div>';
      html += '<div class="opt ' + (!q.answer ? 'ok' : '') + ' dis"><span class="k">×</span><span class="tx">错误</span>' + (!q.answer ? '<span class="mark">正确答案</span>' : '') + '</div>';
    } else {
      (q.options || []).forEach(function (op, i) {
        var isAns = (q.answer || []).indexOf(i) >= 0;
        html += '<div class="opt ' + (isAns ? 'ok' : '') + ' dis"><span class="k">' + letter(i) + '</span><span class="tx">' + esc(op) + '</span>' + (isAns ? '<span class="mark">正确答案</span>' : '') + '</div>';
      });
    }
    html += '</div>';
    html += '<div class="fb ok" style="background:var(--paper-2);border-color:var(--line)"><div class="fb-t" style="color:var(--ink)"><span class="ic" style="background:var(--green)">✓</span>正确答案：' + esc(answerPlain(q)) + '</div>'
      + '<div class="ex">' + esc(q.explain || '暂无解析') + '</div></div>';
  }
  html += '<div class="note">' + FOOT_NOTE + '</div>';
  html += '</div></div></div>';
  return html;
}

/* ---------- 学习统计 ---------- */
function renderStats() {
  var o = overallStat();
  var ti = titleOf(ST.knowledge);
  var accPct = o.done ? Math.round(o.acc * 100) : 0;
  var html = topbar('学习统计', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="stat-grid">'
    + '<div class="stat"><div class="v red">' + o.done + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> / ' + o.total + '</span></div><div class="l">已练题数（去重）</div></div>'
    + '<div class="stat"><div class="v green">' + accPct + '<span style="font-size:14px">%</span></div><div class="l">累计正确率（按每题首答）</div></div>'
    + '<div class="stat"><div class="v">' + o.attempts + '</div><div class="l">累计作答次数</div></div>'
    + '<div class="stat"><div class="v gold">' + wrongList().length + '</div><div class="l">错题本待重练</div></div>'
    + '<div class="stat"><div class="v">' + ST.fav.length + '</div><div class="l">收藏题数</div></div>'
    + '<div class="stat"><div class="v">' + fmtKnow(ST.knowledge) + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> · ' + esc(ti.cur.name) + '</span></div><div class="l">书院学识 / 等级</div></div>'
    + '</div>';

  html += '<div class="sec-title"><h2>各章正确率</h2><span class="small mut">按首次作答统计</span></div>';
  html += '<div class="card"><div class="bars">';
  CHS.forEach(function (c) {
    var s = chapStat(c.id);
    if (!s.done) {
      html += '<div class="bar-row"><div class="br-t"><span>' + esc(chShort(c.id)) + '</span><span class="mut">' + ((!isMember() && !isFreeCh(c.id)) ? '锁定 · 开通后解锁' : '未作答') + '</span></div><div class="ch-bar"><i style="width:0%"></i></div></div>';
      return;
    }
    var a = Math.round(s.acc * 100);
    var col = a >= 80 ? 'var(--green)' : (a >= 60 ? 'var(--gold)' : 'var(--red)');
    html += '<div class="bar-row"><div class="br-t"><span>' + esc(chShort(c.id)) + ' <span class="mut">· 已做 ' + s.done + '/' + s.total + '</span></span><b style="color:' + col + '">' + a + '%</b></div><div class="ch-bar"><i style="width:' + Math.round(s.done / s.total * 100) + '%;background:' + col + '"></i></div></div>';
  });
  html += '</div></div>';
  html += '<div class="card" style="margin-top:12px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">学习报告</div><div class="small mut">薄弱章节 · 模考均分与趋势 · 复习建议' + (isMember() ? '' : '（会员）') + '</div></div><a class="chip on" href="#/report">查看 ›</a></div></div>';
  html += '<p class="small mut" style="margin-top:14px;line-height:1.8">练习模式不显示分数与分值，只统计题数与正确率。</p>';
  html += '</div>';
  return html;
}

/* ---------- 模考 Tab ---------- */
function renderExam() {
  var mem = isMember();
  var left = examQuotaLeft();
  var html = topbar('模拟考试', null, '');
  html += '<div class="page">';
  if (ST.exam && ST.exam.items) {
    var rem = examRemain(), ansN = examAnsweredCount(ST.exam);
    html += '<div class="card" style="text-align:center;padding:16px 14px;border-color:var(--red);background:linear-gradient(170deg,#FFF9F2,#FDF1E6)">'
      + '<div class="small" style="color:var(--red);font-weight:700;letter-spacing:.08em">考试进行中</div>'
      + '<div class="serif" style="font-size:38px;font-weight:900;color:var(--red);line-height:1.25;margin-top:2px"><span id="exClock">' + fmtClock(rem) + '</span></div>'
      + '<div class="small mut">剩余时间 · 已答 ' + ansN + ' / ' + ST.exam.items.length + ' 题 · 中途退出计时不停</div>'
      + '<div style="margin-top:12px"><button class="btn btn-red btn-block" data-act="exam-resume">回到考场继续作答</button></div>'
      + '</div>';
  }
  html += '<div class="card" style="text-align:center;padding:20px 16px 18px;background:linear-gradient(170deg,#FFFCF5,#FBF3E3)">'
    + '<div class="kicker" style="font-size:11px;letter-spacing:.2em;color:var(--gold-2);font-weight:700">全真模拟 · 随机组卷</div>'
    + '<h2 class="serif" style="font-size:24px;font-weight:800;margin-top:6px;letter-spacing:.04em">学位政治模拟考试</h2>'
    + '<p class="small mut" style="margin-top:6px">从全题库随机抽题 · 每次都不一样</p>'
    + '<div class="try-box" style="text-align:left"><div><div class="tn">' + (mem ? '会员 · 不限次数' : '免费版剩余模考次数') + '</div><div class="ts">' + (mem ? '开通后无限次模拟，全部给答案与解析' : '终身 2 次，不按天 / 月 / 年重置，卸载重装不恢复') + '</div></div>'
    + (mem ? '<div class="avail">∞</div>' : '<div class="avail">' + left + '<small> / 2</small></div>')
    + '</div></div>';

  html += '<div class="card" style="margin-top:12px">'
    + '<div class="sec-title" style="margin:0 0 10px"><h2>卷面结构</h2><span class="small mut">共 52 题 · 满分 100 · 90 分钟</span></div>'
    + '<div class="rule-grid">'
    + '<div class="rule"><div class="rv">30</div><div class="rl">单选</div><div class="rs">× 1 分</div></div>'
    + '<div class="rule"><div class="rv">10</div><div class="rl">多选</div><div class="rs">× 2 分</div></div>'
    + '<div class="rule"><div class="rv">10</div><div class="rl">判断</div><div class="rs">× 2 分</div></div>'
    + '<div class="rule"><div class="rv">2</div><div class="rl">简答</div><div class="rs">× 15 分</div></div>'
    + '</div>'
    + '<div class="rule-note"><b>及格 60 分。</b>多选全对得 2 分，少选、多选、错选均 0 分；简答按要点自评（每条要点 15 ÷ 要点数），提交后先出要点卡 → 对照勾选「答到了」→ 确认得分 → 才展开参考答案要点与解析 → 要点核对卡看落差 → 自己决定是否进错题本。<br>'
    + '<span class="mut">免费版模考：客观 50 题中 30 题来自导论 + 第一章（给答案与解析）、20 题来自全库（只标对错、答案锁住）；简答 2 道从导论 + 第一章 4 道里轮换、两场不重样。开通会员后全部给答案与解析。</span></div>'
    + '</div>';

  if (ST.examResult && ST.examResult.done) {
    html += '<div class="card" style="margin-top:12px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">最近一次成绩</div><div class="small mut">第 ' + ST.examResult.no + ' 次模考 · ' + fmtScore(ST.examResult.score) + ' 分 · ' + (ST.examResult.passed ? '已及第' : '待及第') + '</div></div><a class="chip on" href="#/exam-result">看成绩单 ›</a></div></div>';
  }
  if (!(ST.exam && ST.exam.items)) {
    html += '<div class="actbar" style="position:static;margin:16px 0 0;background:transparent;border:none;padding:0"><button class="btn btn-red btn-block" data-act="start-exam">' + (mem ? '开始考试' : (left > 0 ? '开始考试（剩余 ' + left + ' 次免费）' : '开通会员无限次模考')) + '</button></div>';
  }
  html += '<p class="small mut" style="text-align:center;margin-top:10px;line-height:1.7">点「开始考试」即占用 1 次机会，中途退出计时继续；90 分钟到自动交卷。</p>';
  html += '</div>';
  return html;
}

/* ---------- 我的 ---------- */
function renderMe() {
  var o = overallStat(), pl = planLabel(), ti = titleOf(ST.knowledge);
  var html = topbar('我的', null, '');
  html += '<div class="page">';
  html += '<div class="card me-card">'
    + '<div class="me-ava">学</div>'
    + '<div class="grow"><div class="me-name">书友<span class="pill ' + (pl.vip ? 'vip' : 'free') + '" style="margin-left:8px">' + esc(pl.text) + '</span></div>'
    + '<div class="me-sub">' + esc(ti.cur.name) + ' · 学识 ' + fmtKnow(ST.knowledge) + ' · 已刷 ' + o.done + ' / ' + o.total + ' 题</div></div>'
    + '</div>';
  if (!pl.vip) {
    html += '<div style="margin-top:12px"><a class="btn btn-gold btn-block" href="#/pay">开通会员 · 解锁全部章节与解析</a></div>';
  } else {
    html += '<div style="margin-top:12px"><a class="btn btn-ghost btn-block" href="#/pay">查看套餐 / 续费</a></div>';
  }

  html += '<div class="sec-title"><h2>偏好设置</h2></div>';
  html += '<div class="list set-rows">'
    + '<div class="li"><span class="li-ic">' + SV.pen + '</span><div class="grow"><div class="li-t">音效</div><div class="li-d">书院钟磬 / 筝 / 木鱼，全部实时合成</div></div><button class="switch ' + (ST.settings.sound ? 'on' : '') + '" data-act="toggle-sound" aria-label="音效"></button></div>'
    + '<div class="li"><span class="li-ic">' + SV.layers + '</span><div class="grow"><div class="li-t">动效</div><div class="li-d">山景日光 / 云 / 灯笼微动、晋级卷轴与落印</div></div><button class="switch ' + (ST.settings.motion !== false ? 'on' : '') + '" data-act="toggle-motion" aria-label="动效"></button></div>'
    + '<div class="li"><span class="li-ic">' + SV.book + '</span><div class="grow"><div class="li-t">书院养成</div><div class="li-d">称号 / 点灯 / 打卡文房四宝 / 集章册 / 徽章</div></div><button class="switch ' + (ST.settings.cultivate !== false ? 'on' : '') + '" data-act="toggle-cultivate" aria-label="书院养成"></button></div>'
    + '<div class="li"><span class="li-ic">' + SV.layers + '</span><div class="grow"><div class="li-t">选项乱序</div><div class="li-d">单选、多选题打乱选项顺序</div></div><button class="switch ' + (ST.settings.shuffleOpts ? 'on' : '') + '" data-act="toggle-shuffle" aria-label="选项乱序"></button></div>'
    + '<button class="li" style="width:100%;text-align:left" data-act="cycle-order"><span class="li-ic">' + SV.file + '</span><div class="grow"><div class="li-t">默认出题顺序</div><div class="li-d">顺序 / 随机 / 未做优先 / 错题优先（点一下切换）</div></div><span class="chip on">' + orderName(ST.settings.order) + '</span></button>'
    + '</div>';

  html += '<div class="sec-title"><h2>题库与版本</h2></div>';
  html += '<div class="list set-rows">'
    + '<div class="li"><span class="li-ic">' + SV.book + '</span><div class="grow"><div class="li-t">学位政治题库</div><div class="li-d">v' + esc(String(META._packVersion || META.version || '5.0.0')) + ' · rev ' + (META._packRev || 0) + ' · ' + QS.length + ' 题 · 18 章 · 更新 ' + esc(META.updatedAt || '') + '</div></div><span class="pill ok">' + (Secure.fromStored ? '已更新' : '密文已验签') + '</span></div>'
    + '<a class="li" href="#/update"><span class="li-ic">' + SV.scroll + '</span><div class="grow"><div class="li-t">检查题库更新</div><div class="li-d">联网检查 / 导入题库文件（.zsk）</div></div><span class="li-r">›</span></a>'
    + '</div>';

  html += '<div class="sec-title"><h2>激活信息</h2></div>';
  html += '<div class="list set-rows">'
    + '<div class="li"><span class="li-ic">' + SV.gear + '</span><div class="grow"><div class="li-t">本机码</div><div class="li-d" style="font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em">' + esc(Act.ready ? Act.devCode() : '加载中…') + ' · 当前：' + esc(pl.text) + '</div></div><a class="chip on" href="#/pay">开通 / 续费</a></div>'
    + '</div>';

  html += '<div class="list set-rows" style="margin-top:12px"><button class="li" style="width:100%;text-align:left" data-act="reset-data"><span class="li-ic" style="color:var(--red)">' + SV.wrong + '</span><div class="grow"><div class="li-t red">清空学习数据</div><div class="li-d">答题记录、错题本、收藏、学识全部清零（不影响激活状态）</div></div><span class="li-r">›</span></button></div>';

  html += '<p class="disclaim">题库为本人根据考纲整理的复习题库，帮你把考点刷熟、提高备考效率；解析为参考要点，一切以教材为准。<br>售后 / 联系开通 / 领取激活码：加微信 ' + esc(payCfg().wechat || '') + '（备注「本机码」）。</p>';
  html += '<div class="dateline"><span>新思想政考通 · 离线版 v' + esc(String(META.version || '5.0.0')) + '</span><span>' + nowStr() + '</span></div>';
  html += '<div style="height:8px"></div></div>';
  return html;
}

/* ---------- 底部导航 ---------- */
var TABS = [
  { key: 'home', label: '书院', href: '#/home', icon: 'home' },
  { key: 'practice', label: '练习', href: '#/practice', icon: 'brush' },
  { key: 'exam', label: '模考', href: '#/exam', icon: 'target' },
  { key: 'me', label: '我的', href: '#/me', icon: 'user' }
];
function renderTab(active) {
  var el = document.getElementById('tabbar');
  if (!el) return;
  el.innerHTML = TABS.map(function (t) {
    return '<a href="' + t.href + '" class="' + (t.key === active ? 'on' : '') + '"><span class="ti">' + SV[t.icon] + '</span><span>' + t.label + '</span></a>';
  }).join('');
}

/* ---------- 路由 ---------- */
function parseRoute() {
  var raw = (location.hash || '#/home').replace(/^#\/?/, '');
  var seg = raw.split('?')[0].split('/').filter(Boolean);
  var name = seg[0] || 'home';
  if (name === 'home' || name === '') return { name: 'home', tab: 'home' };
  if (name === 'practice') return { name: 'practice', tab: 'practice' };
  if (name === 'exam') return { name: 'exam', tab: 'exam' };
  if (name === 'me') return { name: 'me', tab: 'me' };
  if (name === 'pay') return { name: 'pay', tab: 'me' };
  if (name === 'chapters') return { name: 'chapters', tab: 'practice' };
  if (name === 'special') return { name: 'special', tab: 'practice' };
  if (name === 'wrong') return { name: 'wrong', tab: 'practice' };
  if (name === 'fav') return { name: 'fav', tab: 'practice' };
  if (name === 'search') return { name: 'search', tab: 'practice' };
  if (name === 'stats') return { name: 'stats', tab: 'practice' };
  if (name === 'ch') return { name: 'ch', tab: 'practice', id: seg[1] };
  if (name === 'lock') return { name: 'lock', tab: 'practice', id: seg[1] };
  if (name === 'q') return { name: 'q', tab: 'practice', id: seg[1] };
  if (name === 'quiz') return { name: 'quiz', tab: null, noTab: true };
  if (name === 'daily') return { name: 'daily', tab: 'practice' };
  if (name === 'paper') return { name: 'paper', tab: 'practice' };
  if (name === 'recite') return { name: 'recite', tab: 'practice', id: seg[1] || null };
  if (name === 'plan') return { name: 'plan', tab: 'practice' };
  if (name === 'quick') return { name: 'quick', tab: 'practice' };
  if (name === 'report') return { name: 'report', tab: 'practice' };
  if (name === 'exam-room') return { name: 'exam-room', tab: null, noTab: true };
  if (name === 'exam-result') return { name: 'exam-result', tab: 'exam' };
  if (name === 'shu') return { name: 'shu', tab: 'home' };
  if (name === 'update') return { name: 'update', tab: 'me' };
  return { name: 'home', tab: 'home' };
}

function render(keepScroll) {
  var y = window.scrollY || 0;
  var r = parseRoute();
  var html = '';
  stopExamTimer();
  stopPayCd();
  if (typeof closePoster === 'function') closePoster();
  Act.tick();
  switch (r.name) {
    case 'home': html = renderHome(); break;
    case 'practice': html = renderPractice(); break;
    case 'exam': html = renderExam(); break;
    case 'me': html = renderMe(); break;
    case 'pay': html = renderPay(); break;
    case 'chapters': html = renderChapters(); break;
    case 'special': html = renderSpecial(); break;
    case 'wrong': html = renderWrong(); break;
    case 'fav': html = renderFav(); break;
    case 'search': html = renderSearch(); break;
    case 'stats': html = renderStats(); break;
    case 'ch': html = renderChapter(r.id); break;
    case 'lock': html = renderLock(r.id); break;
    case 'q': html = renderDetail(r.id); break;
    case 'quiz':
      if (!SESS) { location.replace('#/practice'); return; }
      html = renderQuiz(); break;
    case 'daily': html = renderDaily(); break;
    case 'paper': html = renderPaper(); break;
    case 'recite': html = renderRecite(r.id); break;
    case 'plan': html = renderPlan(); break;
    case 'quick': html = renderQuick(); break;
    case 'report': html = renderReport(); break;
    case 'exam-room': html = renderExamRoom(); break;
    case 'exam-result': html = renderExamResult(); break;
    case 'shu': html = (window.Shu && isCultivateOn()) ? Shu.renderShu() : renderShuOff(); break;
    case 'update': html = Upd.renderUpdate(); break;
    default: html = renderHome();
  }
  document.body.classList.toggle('no-tab', !!r.noTab);
  var view = document.getElementById('view');
  if (!view) return;
  view.innerHTML = html;
  renderTab(r.tab);
  document.body.classList.toggle('no-motion', ST.settings.motion === false);
  if (r.name === 'pay') startPayCd();
  applyWatermark(r.name);
  if ((r.name === 'exam-room' || r.name === 'exam') && ST.exam) startExamTimer();
  if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
}

/* ---------- 书院养成开关 ---------- */
function isCultivateOn() { return !(ST.settings && ST.settings.cultivate === false); }
function renderShuOff() {
  return topbar('书院修行', '#/home', '') + '<div class="page"><div class="card" style="text-align:center;padding:24px 16px">'
    + '<div class="kicker">书院养成已关闭</div>'
    + '<p class="small mut" style="margin-top:8px;line-height:1.8">你已在「我的 → 偏好设置」关闭书院养成。想重新开启，去「我的」打开「书院养成」开关即可。</p>'
    + '<div style="margin-top:14px"><a class="btn btn-ghost btn-block" href="#/me">去设置</a></div></div></div>';
}

/* ---------- 题目页水印（本机码尾 4 位，浓度取自题库 meta.watermark，默认 5%） ---------- */
var WM_ROUTES = { quiz: 1, 'exam-room': 1, q: 1, recite: 1, wrong: 1, 'exam-result': 1, daily: 1 };
function wmTail() {
  var c = (window.Act && Act.ready) ? Act.devCode().replace(/-/g, '') : '';
  return c ? c.slice(-4) : 'ZSKT';
}
function applyWatermark(routeName) {
  var v = document.getElementById('view');
  if (!v) return;
  var old = document.getElementById('wmL');
  if (old) old.remove();
  if (!WM_ROUTES[routeName]) return;
  var a = (window.Secure && Secure.wmAlpha) ? Secure.wmAlpha() : 0.05;
  if (!(a > 0)) return;
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="190" height="128">'
    + '<text x="95" y="70" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="13" font-weight="600" letter-spacing="1.5" fill="rgba(31,28,24,' + a + ')" transform="rotate(-28 95 70)">' + wmTail() + '</text></svg>';
  var d = document.createElement('div');
  d.id = 'wmL'; d.className = 'wm-layer'; d.setAttribute('aria-hidden', 'true');
  d.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  document.body.appendChild(d);
}

/* ---------- 事件分发 ---------- */
function handleAct(act, el) {
  var id = el.getAttribute('data-id');
  switch (act) {
    case 'pick': quizPick(el.getAttribute('data-key')); break;
    case 'submit': quizSubmit(); break;
    case 'next': quizNext(); break;
    case 'exit-quiz': quizExit(); break;
    case 'fav': {
      var on = toggleFav(id);
      snd(on ? 'select' : 'tap');
      render(true);
      toast(on ? '已收藏' : '已取消收藏');
      break;
    }
    case 'self-eval': {
      setEssaySelf(id, el.getAttribute('data-lv'));
      snd('tap');
      render(true);
      var lv = el.getAttribute('data-lv');
      toast(lv === 'know' ? '已记：会（不加错题本）' : (lv === 'fuzzy' ? '已记：模糊（已加入错题本）' : '已记：不会（已加入错题本）'));
      break;
    }
    case 'toggle-wrong': {
      var on2 = !ST.wrong[id];
      setWrong(id, on2);
      snd('tap');
      render(true);
      toast(on2 ? '已加入错题本' : '已移出错题本');
      break;
    }
    case 'start-ch': startChapter(el.getAttribute('data-ch')); break;
    case 'start-type': startType(el.getAttribute('data-type')); break;
    case 'redo': startWrong(id); break;
    case 'unwrong': delete ST.wrong[id]; persist(); if (window.Shu && Shu.afterWrongChange) Shu.afterWrongChange(); snd('tap'); render(true); toast('已移出错题本'); break;
    case 'master-essay': delete ST.wrong[id]; persist(); if (window.Shu && Shu.afterWrongChange) Shu.afterWrongChange(); snd('mastered'); render(true); toast('已标记掌握，移出错题本'); break;
    case 'set-order': ST.settings.order = el.getAttribute('data-o'); persist(); snd('tap'); render(true); toast('出题顺序：' + orderName(ST.settings.order)); break;
    case 'cycle-order': {
      var cur = 0;
      ORDERS.forEach(function (o, i) { if (o.key === ST.settings.order) cur = i; });
      ST.settings.order = ORDERS[(cur + 1) % ORDERS.length].key;
      persist(); snd('tap'); render(true); toast('默认出题顺序：' + orderName(ST.settings.order));
      break;
    }
    case 'toggle-shuffle': ST.settings.shuffleOpts = !ST.settings.shuffleOpts; persist(); snd('tap'); render(true); toast(ST.settings.shuffleOpts ? '选项乱序：开' : '选项乱序：关'); break;
    case 'toggle-sound': {
      ST.settings.sound = !ST.settings.sound;
      persist(); applySound();
      if (ST.settings.sound) snd('toggleOn'); else snd('toggleOff');
      render(true);
      toast(ST.settings.sound ? '音效已开启' : '音效已关闭');
      break;
    }
    case 'toggle-motion': {
      ST.settings.motion = ST.settings.motion === false;
      persist(); snd(ST.settings.motion ? 'toggleOn' : 'toggleOff');
      render(true);
      toast(ST.settings.motion ? '动效已开启' : '动效已关闭');
      break;
    }
    case 'toggle-cultivate': {
      ST.settings.cultivate = ST.settings.cultivate === false;
      if (ST.settings.cultivate && ST.shu) ST.shu.titleSeen = titleName(ST.knowledge);
      persist(); snd('tap');
      render();
      toast(ST.settings.cultivate ? '书院养成已开启' : '书院养成已关闭（称号与宝物保留）');
      break;
    }
    case 'pay-inner': break;
    case 'qr-tab': {
      var qk = el.getAttribute('data-k'), qcard = el.closest('.price') || el.closest('.qr-card');
      if (qcard) {
        Array.prototype.forEach.call(qcard.querySelectorAll('.qr-tab'), function (b) { b.classList.toggle('on', b.getAttribute('data-k') === qk); });
        Array.prototype.forEach.call(qcard.querySelectorAll('.qr-pane'), function (pane) { pane.classList.toggle('on', pane.getAttribute('data-k') === qk); });
      }
      snd('tap');
      break;
    }
    case 'copy-dev': copyText(Act.devCode(), '已复制本机码'); break;
    case 'copy-wechat': { var wx0 = payCfg().wechat; if (wx0) copyText(wx0, '已复制微信号'); break; }
    case 'copy-amt': {
      var cf0 = payCfg(), pi0 = pickPlanIndex(cf0), pp0 = pi0 >= 0 ? cf0.plans[pi0] : null;
      var num0 = pp0 && pp0.price != null ? String(pp0.price).trim().replace(/^[¥￥]\s*/, '') : '';
      if (num0) copyText(num0, '已复制金额');
      break;
    }
    case 'pick-plan': {
      var pk = el.getAttribute('data-k') || '';
      setPickPlan(pk);
      snd('select');
      render(true);
      setTimeout(function () { scrollToEl('plan-' + pk); }, 60);
      break;
    }
    case 'to-plans': {
      snd('tap');
      scrollToEl('plansTop');
      break;
    }
    case 'paste-act': pasteAct(); break;
    case 'do-activate': doActivate(); break;
    case 'upd-check': {
      var um = document.getElementById('updMsg');
      if (um) { um.style.color = 'var(--ink-2)'; um.textContent = '正在检查更新…'; }
      snd('tap');
      Upd.check(false).then(function (r) {
        var el2 = document.getElementById('updMsg');
        if (el2) { el2.style.color = r.ok ? 'var(--green)' : 'var(--red)'; el2.textContent = r.msg; }
        if (r.ok) { snd('check'); toast(r.msg); setTimeout(function () { location.reload(); }, 1100); }
      });
      break;
    }
    case 'restart': restartSession(); break;
    case 'start-exam': startExam(); break;
    case 'exam-resume': snd('tap'); go('#/exam-room'); break;
    case 'exam-pick': examPick(el.getAttribute('data-key')); break;
    case 'exam-prev': examNav(-1); break;
    case 'exam-next': examNav(1); break;
    case 'exam-card': examToggleCard(); break;
    case 'exam-card-close': EXAM_CARD_OPEN = false; snd('back'); render(true); break;
    case 'exam-jump': examJump(parseInt(el.getAttribute('data-i'), 10)); break;
    case 'exam-submit': snd('tap'); examAskSubmit(); break;
    case 'ex-pt': examEssayToggle(parseInt(el.getAttribute('data-i'), 10)); break;
    case 'ex-confirm': examEssayConfirm(); break;
    case 'ex-next': examEssayNext(); break;
    case 'ex-wrong': {
      var _r = ST.examResult, _e = _r && _r.essays[_r.essayStep];
      if (_e) examEssayWrong(!_e.inWrong);
      break;
    }
    case 'poster': showPoster(); break;
    case 'poster-close': closePoster(); break;
    case 'exam-review-toggle': EXAM_REVIEW_OPEN = !EXAM_REVIEW_OPEN; snd('tap'); render(true); break;
    case 'daily-start': dailyStart(); break;
    case 'paper-n': paperStep(el.getAttribute('data-t'), parseInt(el.getAttribute('data-d'), 10)); break;
    case 'paper-ch': paperToggleCh(el.getAttribute('data-ch')); break;
    case 'paper-all': paperClearCh(); break;
    case 'paper-start': paperStart(); break;
    case 'noop': break;
    case 'soon': snd('tap'); toast(el.getAttribute('data-msg') || '后续步骤接入'); break;
    case 'reset-data': {
      zskConfirm('确定清空全部学习记录（答题、错题、收藏、学识）？此操作不可恢复，激活状态保留。', '清空', function () {
        var _act0 = ST.act, _set0 = ST.settings;
        resetState();
        ST.act = _act0; ST.settings = _set0;
        ST.shu.titleSeen = titleName(ST.knowledge);
        persist();
        applySound();
        toast('已清空学习数据');
        go('#/home');
      }, '清空学习数据');
      break;
    }
  }
}

/* ---------- 页内确认弹窗（替代 window.confirm：预览 iframe / 部分 WebView 会拦截原生对话框） ---------- */
var _cfCb = null;
function zskConfirm(msg, okText, onOk, title) {
  var m = document.getElementById('cfMask');
  if (!m) { if (window.confirm(msg) && onOk) onOk(); return; }
  document.getElementById('cfTitle').textContent = title || '请确认';
  document.getElementById('cfMsg').textContent = msg;
  document.getElementById('cfOk').textContent = okText || '确定';
  _cfCb = onOk || null;
  m.classList.add('show');
  m.setAttribute('aria-hidden', 'false');
}
function closeConfirm(ok) {
  var m = document.getElementById('cfMask');
  if (m) { m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); }
  var cb = _cfCb; _cfCb = null;
  if (ok && cb) { try { cb(); } catch (err) { toast(String(err && err.message || err)); } }
}

function bindEvents() {
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#cfOk')) { closeConfirm(true); return; }
    if (t.closest('#cfCancel') || t.id === 'cfMask') { closeConfirm(false); return; }
    var el = t.closest('[data-act]');
    if (el) {
      var act = el.getAttribute('data-act');
      /* 带 data-act 的 <a> 默认也会跳转，除非显式阻止 */
      handleAct(act, el);
      if (el.tagName === 'A' && (act === 'fav')) e.preventDefault();
      return;
    }
    var a = t.closest('a,button');
    if (a && !a.hasAttribute('data-snd')) snd('tap');
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-role') === 'draft') {
      if (SESS) SESS.draft[t.getAttribute('data-id')] = t.value;
      return;
    }
    if (t.getAttribute('data-role') === 'exam-draft') {
      if (ST.exam && ST.exam.items[ST.exam.idx]) { ST.exam.items[ST.exam.idx].text = t.value; persist(); }
      return;
    }
    if (t.id === 'sq') searchRun(t.value);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'sq') { e.target.blur(); }
    if (e.key === 'Escape' && _cfCb) closeConfirm(false);
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || t.id !== 'updFile' || !t.files || !t.files[0]) return;
    var f = t.files[0], mb = document.getElementById('updMsg');
    if (mb) { mb.style.color = 'var(--ink-2)'; mb.textContent = '正在校验并导入「' + f.name + '」…'; }
    var rd = new FileReader();
    rd.onload = function () {
      Upd.importText(String(rd.result || ''), f.name).then(function (r) {
        if (mb) { mb.style.color = r.ok ? 'var(--green)' : 'var(--red)'; mb.textContent = r.msg; }
        if (r.ok) { snd('check'); toast(r.msg); setTimeout(function () { location.reload(); }, 1100); }
        else snd('wrong');
      });
    };
    rd.onerror = function () { if (mb) { mb.style.color = 'var(--red)'; mb.textContent = '读取文件失败'; } };
    rd.readAsText(f);
  });
  window.addEventListener('hashchange', function () { render(false); });
}

/* ---------- 激活 / 开通页动作 ---------- */
function fallbackCopy(text) {
  try {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.focus(); ta.select();
    document.execCommand('copy'); ta.remove();
  } catch (e) {}
}
function copyText(text, okMsg) {
  function done() { snd('tap'); toast((okMsg || '已复制') + '：' + text); }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
  } else { fallbackCopy(text); done(); }
}
function pasteAct() {
  var i = document.getElementById('actInput');
  if (navigator.clipboard && navigator.clipboard.readText) {
    navigator.clipboard.readText().then(function (t) {
      if (i && t && String(t).trim()) { i.value = String(t).trim(); snd('tap'); toast('已粘贴激活码'); }
      else toast('剪贴板为空，请手动粘贴');
    }).catch(function () { toast('请长按输入框粘贴激活码'); });
  } else toast('请长按输入框粘贴激活码');
}
var _actRenderT = null;
function doActivate() {
  var inp = document.getElementById('actInput');
  var msg = document.getElementById('actMsg');
  var val = inp ? inp.value : '';
  if (_actRenderT) { clearTimeout(_actRenderT); _actRenderT = null; }
  if (msg) { msg.style.display = 'block'; msg.className = 'act-msg'; msg.textContent = '正在离线校验激活码…'; }
  Act.applyCode(val).then(function (r) {
    if (msg) { msg.style.display = 'block'; msg.className = 'act-msg ' + (r.ok ? 'ok' : 'bad'); msg.textContent = r.msg; }
    if (r.ok) {
      snd('activate');
      toast(r.msg);
      if (window.Shu && Shu.afterBuy) Shu.afterBuy();
      _actRenderT = setTimeout(function () { _actRenderT = null; if (location.hash.indexOf('#/pay') === 0 && document.getElementById('actMsg')) render(true); }, 900);
    } else snd('wrong');
  });
}

/* ---------- 启动 ---------- */
function boot() {
  applySound();
  bindEvents();
  document.body.classList.toggle('no-motion', ST.settings.motion === false);
  Secure.init().then(function () {
    initStore();
    return Act.init();
  }).then(function () {
    if (!ST.shu.titleSeen) { ST.shu.titleSeen = titleName(ST.knowledge); persist(); }
    Act.tick(); persist();
    if (!location.hash) location.replace('#/home');
    render(false);
    window.__APP_READY__ = true;
    Upd.autoCheck();
    setInterval(function () { Act.tick(); }, 30000);
  }).catch(function (e) {
    var v = document.getElementById('view');
    var m = (e && e.message) || String(e);
    window.__APP_ERROR__ = m;
    if (v) v.innerHTML = '<div class="page"><div class="card" style="margin-top:24px;text-align:center;padding:22px 16px">'
      + '<div class="serif" style="font-size:19px;font-weight:800">题库加载失败</div>'
      + '<p class="small mut" style="margin-top:8px;line-height:1.8">' + esc(m) + '<br>请确认安装包完整；如仍无法打开，请联系卖家重新获取安装包。</p></div></div>';
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
