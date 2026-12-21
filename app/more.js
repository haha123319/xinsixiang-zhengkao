/* 新思想政考通 · 练习全家桶（more.js）：每日一练、自定义组卷、背题模式、学习计划、考点速记、学习报告 */
'use strict';

function memberLockHtml(title, desc) {
  var html = topbar(title, '#/practice', '');
  html += '<div class="page"><div class="lockpg">'
    + '<div class="lock-ic">' + SV.lockBig + '</div>'
    + '<h2>' + esc(title) + '</h2>'
    + '<div class="ch-sub">' + esc(desc) + '</div>'
    + '<div class="lockcopy">' + LOCK_COPY + '</div>'
    + '<div style="margin-top:20px"><a class="btn btn-red btn-block" href="#/pay">开通会员</a></div>'
    + '<div style="margin-top:10px"><a class="btn btn-ghost btn-block" href="#/practice">返回练习</a></div>'
    + '<p class="small mut" style="margin-top:16px;line-height:1.8">永久免费版可练导论 + 第一章 58 题、模考 2 次；开通会员解锁全部 497 题与全部学习工具。</p>'
    + '</div></div>';
  return html;
}

/* ================= 每日一练 ================= */
function dailyEnsure() {
  var t = dateStr();
  if (ST.dailyTrain && ST.dailyTrain.date === t && (ST.dailyTrain.ids || []).length) return ST.dailyTrain;
  function pick(type, n) {
    var arr = QS.filter(function (q) { return q.type === type; });
    var scored = arr.map(function (q) {
      var a = ST.answers[q.id];
      var undone = !(a && a.n > 0);
      var inW = !!ST.wrong[q.id];
      return { id: q.id, s: (undone ? 2 : 0) + (inW ? 1 : 0) + Math.random() * 1.4 };
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored.slice(0, n).map(function (x) { return x.id; });
  }
  var ids = pick('single', 5).concat(pick('multi', 2), pick('judge', 2), pick('essay', 1));
  ST.dailyTrain = { date: t, ids: ids, done: false, objTotal: 0, objOk: 0, know: 5 };
  persist();
  return ST.dailyTrain;
}
function dailyStart() {
  if (!isMember()) { go('#/pay'); return; }
  var dt = dailyEnsure();
  if (dt.done) { toast('今日一练已完成，明天再来'); render(false); return; }
  snd('start');
  SESS = makeSession({ title: '每日一练 · ' + dt.date, mode: 'daily', ids: dt.ids, back: '#/daily' });
  go('#/quiz');
}
function onDailyFinish(s) {
  var dt = ST.dailyTrain || dailyEnsure();
  var total = 0, ok = 0;
  s.items.forEach(function (it) {
    var q = QMAP[it.id]; if (!q || q.type === 'essay') return;
    total++; if (s.results[it.id]) ok++;
  });
  dt.done = true; dt.objTotal = total; dt.objOk = ok; dt.results = s.results || {};
  var first = !(dt.knowGiven);
  if (first) { addKnow(ST, 5); dt.knowGiven = true; }
  var d = ensureToday(ST);
  var cm = '';
  if (!d.checkin) cm = (window.Shu && Shu.checkin) ? Shu.checkin('daily') : '';
  else if (window.Shu && Shu.afterKnow) cm = Shu.afterKnow();
  persist();
  toast('每日一练完成 · 学识 +5' + (cm ? ' · ' + cm : ' · 今日已打卡'));
}
function renderDaily() {
  if (!isMember()) return memberLockHtml('每日一练', '每天 10 题：单选 5 · 多选 2 · 判断 2 · 简答 1（必含 1 道简答）；完成自动打卡，学识 +5');
  var dt = dailyEnsure();
  var d = ensureToday(ST);
  var html = topbar('每日一练', '#/practice', '<span class="small mut">' + esc(dt.date) + '</span>');
  html += '<div class="page">';
  if (dt.done) {
    html += '<div class="card" style="text-align:center;padding:22px 16px 18px">'
      + '<div style="width:62px;height:62px;margin:0 auto 12px;border-radius:50%;background:linear-gradient(160deg,#C2483A,#8E2A23);color:#FCEFD9;display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-size:26px;font-weight:800;box-shadow:inset 0 0 0 2px rgba(240,209,150,.55)">毕</div>'
      + '<h2 class="serif" style="font-size:20px;font-weight:800">今日一练已完成</h2>'
      + '<p class="small mut" style="margin-top:6px">10 题：单选 5 · 多选 2 · 判断 2 · 简答 1　·　已自动打卡，学识 +5</p>'
      + '<div class="stat-grid" style="margin-top:14px;text-align:left">'
      + '<div class="stat"><div class="v green">' + dt.objOk + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> / ' + dt.objTotal + '</span></div><div class="l">客观题答对（不显示分数）</div></div>'
      + '<div class="stat"><div class="v gold">' + fmtKnow(ST.knowledge) + '</div><div class="l">当前学识 · ' + esc(titleName(ST.knowledge)) + '</div></div>'
      + '</div><p class="small mut" style="margin-top:12px;line-height:1.7">做完的题已计入统计；答错的客观题已进错题本，简答按你的自评处理。</p></div>';
    html += '<div class="sec-title"><h2>今日题目回顾</h2><span class="small mut">点一行看解析</span></div><div class="card">';
    dt.ids.forEach(function (id, i) {
      var q = QMAP[id]; if (!q) return;
      var st = q.type === 'essay' ? '<span class="rs ok" style="color:var(--green)">已看要点</span>' : (dt.results && dt.results[id] ? '<span class="rs ok">✓ 对</span>' : '<span class="rs bad">✗ 错</span>');
      if (q.type === 'essay') st = '<span class="rs" style="color:var(--gold-2)">自评</span>';
      html += '<a class="review-row" href="#/q/' + id + '" style="color:inherit"><span class="rn">' + (i + 1) + '</span><div class="rt"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span> ' + esc(q.stem.slice(0, 26)) + '… <span class="small mut">看解析 ›</span></div>' + st + '</a>';
    });
    html += '</div>';
    html += '<div style="margin-top:14px"><a class="btn btn-ghost btn-block" href="#/practice">返回练习</a></div>';
  } else {
    html += '<div class="card">'
      + '<div class="row between"><span class="badge t-essay">今日</span><span class="small mut">' + esc(dt.date) + ' · ' + (d.checkin ? '今日已打卡' : '完成即自动打卡') + '</span></div>'
      + '<h2 class="serif" style="font-size:19px;font-weight:800;margin-top:10px">今日一练 · 10 题</h2>'
      + '<div class="rule-grid" style="margin-top:10px">'
      + '<div class="rule"><div class="rv">5</div><div class="rl">单选</div></div>'
      + '<div class="rule"><div class="rv">2</div><div class="rl">多选</div></div>'
      + '<div class="rule"><div class="rv">2</div><div class="rl">判断</div></div>'
      + '<div class="rule"><div class="rv">1</div><div class="rl">简答</div></div>'
      + '</div>'
      + '<p class="small mut" style="margin-top:12px;line-height:1.75">随机组题，优先抽你没做过的和错题本里的；必含 1 道简答。练习模式不显示分数与分值，只给对错反馈与解析；完成自动打卡并 +5 学识。</p>'
      + '<div class="step" style="margin-top:10px"><span class="small mut">今日已做 ' + d.count + ' 题' + (d.checkin ? ' · 已打卡' : '') + '</span></div>'
      + '</div>';
    html += '<div class="actbar" style="position:static;margin:16px 0 0;background:transparent;border:none;padding:0"><button class="btn btn-red btn-block" data-act="daily-start">开始今日一练（10 题）</button></div>';
    html += '<p class="small mut" style="margin-top:10px;line-height:1.7">中途退出不计，回来重新开始即可；做完自动打卡。</p>';
  }
  html += '</div>';
  return html;
}

/* ================= 自定义组卷 ================= */
function paperCfg() {
  if (!ST.paperCfg) ST.paperCfg = { single: 10, multi: 4, judge: 4, essay: 0, chs: [] };
  return ST.paperCfg;
}
function paperPool() {
  var cfg = paperCfg();
  if (!cfg.chs || !cfg.chs.length) return QS.slice();
  return QS.filter(function (q) { return cfg.chs.indexOf(q.ch) >= 0; });
}
function renderPaper() {
  if (!isMember()) return memberLockHtml('自定义组卷', '自选题型、章节、题量，生成一份专属练习；不显示分数');
  var cfg = paperCfg();
  var pool = paperPool();
  var avail = { single: 0, multi: 0, judge: 0, essay: 0 };
  pool.forEach(function (q) { avail[q.type]++; });
  var total = 0, real = 0;
  TYPE_ORDER.forEach(function (t) { total += cfg[t]; real += Math.min(cfg[t], avail[t]); });
  var html = topbar('自定义组卷', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="card" style="padding:12px 14px"><div class="small" style="color:var(--ink-2);line-height:1.7">自选题型和章节，生成一份专属练习；组卷练习不显示分数与分值，答错自动进错题本，简答按自评处理。</div></div>';

  html += '<div class="sec-title"><h2>各题型数量</h2><span class="small mut">当前章节池共 ' + pool.length + ' 题</span></div>';
  html += '<div class="card" style="padding:6px 14px">';
  TYPE_ORDER.forEach(function (t) {
    html += '<div class="row between" style="padding:10px 0;border-bottom:1px dashed var(--line)">'
      + '<div><span class="badge t-' + t + '">' + TYPE_NAME[t] + '</span> <span class="small mut">可选 ' + avail[t] + ' 题</span></div>'
      + '<div class="step"><button data-act="paper-n" data-t="' + t + '" data-d="-1" aria-label="减">−</button><span class="num">' + cfg[t] + '</span><button data-act="paper-n" data-t="' + t + '" data-d="1" aria-label="加">＋</button></div>'
      + '</div>';
  });
  html += '<div class="row between" style="padding:10px 0"><span class="small mut">实际出题合计</span><b class="serif" style="font-size:17px">' + real + ' 题</b></div>';
  html += '</div>';

  html += '<div class="sec-title"><h2>章节范围</h2><span class="small mut">' + (cfg.chs.length ? '已选 ' + cfg.chs.length + ' 章' : '默认全部 18 章') + '</span></div>';
  html += '<div class="card"><div class="chips">';
  CHS.forEach(function (c) {
    var on = cfg.chs.indexOf(c.id) >= 0;
    html += '<button class="chip' + (on ? ' on' : '') + '" data-act="paper-ch" data-ch="' + c.id + '">' + esc(chShort(c.id)) + '</button>';
  });
  html += '</div><div class="row between" style="margin-top:10px"><button class="chip" data-act="paper-all">清空所选 · 回到全部 18 章</button></div></div>';

  html += '<div class="actbar" style="position:static;margin:16px 0 0;background:transparent;border:none;padding:0"><button class="btn btn-red btn-block' + (real ? '' : ' disabled') + '" data-act="paper-start">生成练习（' + real + ' 题）</button></div>';
  html += '</div>';
  return html;
}
function paperStep(t, d) {
  var cfg = paperCfg();
  var pool = paperPool();
  var avail = pool.filter(function (q) { return q.type === t; }).length;
  cfg[t] = Math.max(0, Math.min(avail, (cfg[t] || 0) + d));
  persist(); snd('tap'); render(true);
}
function paperToggleCh(ch) {
  var cfg = paperCfg();
  var i = cfg.chs.indexOf(ch);
  if (i >= 0) cfg.chs.splice(i, 1); else cfg.chs.push(ch);
  /* 选多了把数量压回可选上限 */
  var pool = paperPool();
  TYPE_ORDER.forEach(function (t) {
    var avail = pool.filter(function (q) { return q.type === t; }).length;
    if (cfg[t] > avail) cfg[t] = avail;
  });
  persist(); snd('tap'); render(true);
}
function paperClearCh() { paperCfg().chs = []; persist(); snd('tap'); render(true); }
function paperStart() {
  var cfg = paperCfg(), pool = paperPool(), ids = [];
  TYPE_ORDER.forEach(function (t) {
    var arr = pool.filter(function (q) { return q.type === t; });
    shuffle(arr).slice(0, Math.min(cfg[t], arr.length)).forEach(function (q) { ids.push(q.id); });
  });
  if (!ids.length) { toast('先加几道题再生成'); return; }
  snd('start');
  SESS = makeSession({ title: '自定义组卷（' + ids.length + ' 题）', mode: 'single', ids: ids, back: '#/paper' });
  go('#/quiz');
}

/* ================= 背题模式 ================= */
function renderRecite(chId) {
  if (!isMember()) return memberLockHtml('背题模式', '直接看题 + 答案 + 解析，不答题、不记分；考前过得快');
  if (!chId) {
    var html = topbar('背题模式', '#/practice', '');
    html += '<div class="page"><div class="card" style="padding:12px 14px;margin-bottom:12px"><div class="small" style="color:var(--ink-2);line-height:1.7">直接看题、答案与解析，不答题、不记分；适合考前快速过一遍。选一章开始：</div></div><div class="list">';
    CHS.forEach(function (c, i) {
      var label = c.id === 'c00' ? '导' : String(i);
      html += '<a class="ch-item" href="#/recite/' + c.id + '"><div class="ch-no">' + label + '</div><div class="grow"><div class="ch-t">' + esc(c.title) + '</div><div class="ch-s">共 ' + (CH_QS[c.id] || []).length + ' 题</div></div><span class="li-r">›</span></a>';
    });
    html += '</div></div>';
    return html;
  }
  if (!CHMAP[chId]) return '<div class="page"><div class="empty"><p>章节不存在</p></div></div>';
  var qs = CH_QS[chId] || [];
  var html2 = topbar('背题 · ' + chShort(chId), '#/recite', '<span class="small mut">' + qs.length + ' 题</span>');
  html2 += '<div class="page">';
  qs.forEach(function (q, i) {
    html2 += '<div class="recite-card">';
    html2 += '<div class="rc-h"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span></div>';
    html2 += '<div class="stem" style="font-size:16px">' + (i + 1) + '. ' + esc(q.stem) + '</div>';
    if (q.type === 'essay') {
      html2 += essayPointsHtml(q);
      html2 += '<div class="blk gold"><h4>解析</h4>' + essayAnalysisHtml(q) + '</div>';
      if (q.refs && q.refs.length) {
        html2 += '<details style="margin-top:10px"><summary class="small" style="color:var(--gold-2);font-weight:600">展开参考答案要点（' + q.refs.length + ' 段）</summary>' + essayRefsHtml(q) + '</details>';
      }
    } else {
      html2 += '<div class="opts" style="margin-top:10px">';
      var ans = q.type === 'judge' ? [!!q.answer] : (q.answer || []);
      displayOpts(q, { id: q.id, ord: null }).forEach(function (o) {
        var ok = q.type === 'judge' ? (o.key === !!q.answer) : (ans.indexOf(o.key) >= 0);
        html2 += '<div class="opt dis' + (ok ? ' ok' : '') + '"><span class="k">' + o.k + '</span><span class="tx">' + esc(o.label) + '</span>' + (ok ? '<span class="mark">正确答案</span>' : '') + '</div>';
      });
      html2 += '</div>';
      html2 += '<div class="fb ok" style="background:var(--paper-2);border-color:var(--line)"><div class="fb-t" style="color:var(--ink)"><span class="ic" style="background:var(--green)">✓</span>正确答案：' + esc(answerPlain(q)) + '</div><div class="ex">' + esc(q.explain || '暂无解析') + '</div></div>';
    }
    html2 += '</div>';
  });
  html2 += '<p class="note">' + FOOT_NOTE + '</p></div>';
  return html2;
}

/* ================= 学习计划 ================= */
function planInfo() {
  var ex = nextExam();
  var o = overallStat();
  var remainQ = Math.max(0, o.total - o.done);
  var perDay = 20;
  var daysNeed = Math.ceil(remainQ / perDay);
  return { exam: ex, done: o.done, total: o.total, remain: remainQ, perDay: perDay, daysNeed: daysNeed };
}
function renderPlan() {
  if (!isMember()) return memberLockHtml('学习计划', '按最近一场考试倒排：每天 20 题，剩余题量与今日进度一目了然');
  var p = planInfo();
  var d = ensureToday(ST);
  var todayDone = d.count;
  var todayTarget = Math.min(p.perDay, Math.max(1, p.remain || p.perDay));
  var todayPct = Math.min(100, Math.round(todayDone / todayTarget * 100));
  var allPct = p.total ? Math.round(p.done / p.total * 100) : 0;
  var html = topbar('学习计划', '#/practice', '');
  html += '<div class="page">';
  if (p.exam) {
    html += '<div class="card" style="text-align:center;padding:18px 16px">'
      + '<div class="small mut">最近一场考试 · ' + p.exam.year + ' 年 ' + p.exam.label + '（' + p.exam.month + ' 月 ' + p.exam.day + ' 日）</div>'
      + '<div class="serif" style="font-size:44px;font-weight:900;color:var(--red);line-height:1.25;margin-top:4px">' + p.exam.days + '<span style="font-size:16px;color:var(--ink-3);font-weight:500;font-family:var(--sans)"> 天后</span></div>'
      + '<div class="small mut">考试日期以官方发布为准</div></div>';
  }
  html += '<div class="card" style="margin-top:12px">'
    + '<div class="sec-title" style="margin:0 0 8px"><h2>今日目标</h2><span class="small mut">每天 ' + p.perDay + ' 题</span></div>'
    + '<div class="row between"><div><div class="serif" style="font-size:26px;font-weight:800">' + todayDone + '<span style="font-size:13px;color:var(--ink-3);font-weight:500;font-family:var(--sans)"> / ' + todayTarget + ' 题</span></div><div class="small mut">今日已做（含章节、专项、每日一练、模考）</div></div>'
    + '<span class="pill ' + (todayPct >= 100 ? 'ok' : 'free') + '">' + (todayPct >= 100 ? '今日达标 ✓' : '还差 ' + Math.max(0, todayTarget - todayDone) + ' 题') + '</span></div>'
    + '<div class="prog" style="margin-top:10px"><i style="width:' + todayPct + '%"></i></div>'
    + '<div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><a class="btn btn-red btn-sm" href="#/daily">每日一练</a><a class="btn btn-ghost btn-sm" href="#/chapters">刷章节</a><a class="btn btn-ghost btn-sm" href="#/wrong">清错题（' + wrongList().length + '）</a></div>'
    + '</div>';
  html += '<div class="card" style="margin-top:12px">'
    + '<div class="sec-title" style="margin:0 0 8px"><h2>全库进度</h2><span class="small mut">' + allPct + '%</span></div>'
    + '<div class="prog green"><i style="width:' + allPct + '%"></i></div>'
    + '<div class="row between small" style="margin-top:8px;color:var(--ink-2)"><span>已刷 <b>' + p.done + '</b> / ' + p.total + ' 题</span><span>还剩 <b>' + p.remain + '</b> 题</span></div>'
    + '<div class="divider"></div>'
    + '<div class="small" style="color:var(--ink-2);line-height:1.85">' + (p.remain > 0 ? ('按每天 ' + p.perDay + ' 题：约 <b>' + p.daysNeed + '</b> 天可把剩余 ' + p.remain + ' 题过完一遍' + (p.exam ? '；离最近考试还有 <b>' + p.exam.days + '</b> 天' + (p.exam.days >= p.daysNeed ? '，时间够。' : '，要加把劲，建议每天再多做 10 题。') : '。')) : '全库已刷完一遍，接下来以错题重练与整卷模考为主。') + '</div>'
    + '</div>';
  html += '</div>';
  return html;
}

/* ================= 考点速记 ================= */
function renderQuick() {
  if (!isMember()) return memberLockHtml('考点速记', '33 道简答的记忆锚点 + 串背口诀，考前过一遍');
  var essays = QS.filter(function (q) { return q.type === 'essay'; });
  var html = topbar('考点速记', '#/practice', '<span class="small mut">' + essays.length + ' 道简答</span>');
  html += '<div class="page"><div class="card" style="padding:12px 14px;margin-bottom:12px"><div class="small" style="color:var(--ink-2);line-height:1.7">每道简答的<b>串背口诀 + 记忆锚点</b>，先背口诀再回要点；点「展开评分要点」看完整条。</div></div>';
  essays.forEach(function (q) {
    html += '<div class="recite-card">'
      + '<div class="rc-h"><span class="badge t-essay">简答</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span></div>'
      + '<div class="stem" style="font-size:15.5px">' + esc(q.stem) + '</div>';
    if (q.mnemonic) html += '<div class="hook" style="margin-top:10px"><b>口诀：</b>' + esc(q.mnemonic) + '</div>';
    if (q.anchors && q.anchors.length) {
      html += '<ul class="pt-list" style="margin-top:10px">';
      q.anchors.forEach(function (a, i) { html += '<li><span class="n">' + (i + 1) + '</span><span>' + esc(a) + '</span></li>'; });
      html += '</ul>';
    }
    html += '<details style="margin-top:8px"><summary class="small" style="color:var(--gold-2);font-weight:600">展开评分要点（' + (q.points || []).length + ' 条）</summary><ul class="pt-list" style="margin-top:8px">';
    (q.points || []).forEach(function (p, i) { html += '<li><span class="n">' + (i + 1) + '</span><span>' + esc(p) + '</span></li>'; });
    html += '</ul></details></div>';
  });
  html += '<p class="note">' + FOOT_NOTE + '</p></div>';
  return html;
}

/* ================= 学习报告 ================= */
function renderReport() {
  if (!isMember()) return memberLockHtml('学习报告', '累计题数与正确率、模考均分与趋势、薄弱章节与复习建议');
  var o = overallStat(), ti = titleOf(ST.knowledge);
  var accPct = o.done ? Math.round(o.acc * 100) : 0;
  var h = ST.examHistory || [];
  var html = topbar('学习报告', '#/practice', '');
  html += '<div class="page">';
  html += '<div class="card" style="text-align:center;padding:16px 14px;background:linear-gradient(170deg,#FFFCF5,#FBF3E3)">'
    + '<div class="kicker" style="font-size:11px;letter-spacing:.2em;color:var(--gold-2);font-weight:700">STUDY REPORT</div>'
    + '<h2 class="serif" style="font-size:20px;font-weight:800;margin-top:4px">' + esc(ti.cur.name) + ' · 学识 ' + fmtKnow(ST.knowledge) + '</h2>'
    + '<p class="small mut" style="margin-top:4px">' + esc(nowStr().slice(0, 10)) + ' 生成 · 数据只存本机</p></div>';
  html += '<div class="stat-grid" style="margin-top:12px">'
    + '<div class="stat"><div class="v red">' + o.done + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> / ' + o.total + '</span></div><div class="l">已练题数（去重）</div></div>'
    + '<div class="stat"><div class="v green">' + accPct + '<span style="font-size:14px">%</span></div><div class="l">累计正确率（每题首答）</div></div>'
    + '<div class="stat"><div class="v">' + o.attempts + '</div><div class="l">累计作答次数</div></div>'
    + '<div class="stat"><div class="v gold">' + wrongList().length + '</div><div class="l">错题本待重练</div></div>'
    + '</div>';

  html += '<div class="sec-title"><h2>模考成绩</h2><span class="small mut">' + h.length + ' 次记录</span></div>';
  html += '<div class="card">';
  if (!h.length) {
    html += '<p class="small mut" style="line-height:1.7">还没有模考记录。建议先做一次完整模考，报告里会出现均分、最高分与趋势。</p>';
  } else {
    html += '<div class="row between" style="text-align:center">'
      + '<div class="grow"><div class="serif" style="font-size:24px;font-weight:800;color:var(--red)">' + fmtScore(Math.round(examAvg() * 100) / 100) + '</div><div class="small mut">模考均分</div></div>'
      + '<div class="grow"><div class="serif" style="font-size:24px;font-weight:800">' + fmtScore(examMax()) + '</div><div class="small mut">最高分</div></div>'
      + '<div class="grow"><div class="serif" style="font-size:24px;font-weight:800;color:var(--green)">' + examPassCount() + '</div><div class="small mut">及格次数</div></div>'
      + '<div class="grow"><div class="serif" style="font-size:24px;font-weight:800">' + h[h.length - 1].score + '</div><div class="small mut">最近一次</div></div>'
      + '</div><div class="divider"></div>';
    html += trendHtml();
  }
  html += '</div>';

  /* 薄弱章节 */
  var weak = [];
  CHS.forEach(function (c) {
    var s = chapStat(c.id);
    if (s.done >= 2) weak.push({ id: c.id, name: chShort(c.id), acc: s.acc, done: s.done, total: s.total });
  });
  weak.sort(function (a, b) { return a.acc - b.acc; });
  html += '<div class="sec-title"><h2>薄弱章节</h2><span class="small mut">至少做过 2 题才计入</span></div>';
  html += '<div class="card">';
  if (!weak.length) html += '<p class="small mut" style="line-height:1.7">各章做得还少，多刷几题后这里会按正确率排出薄弱章节。</p>';
  else {
    weak.slice(0, 3).forEach(function (w, i) {
      html += '<div class="bar-row" style="margin-bottom:10px"><div class="br-t"><span>' + (i + 1) + '. ' + esc(w.name) + ' <span class="mut">· 已做 ' + w.done + '/' + w.total + '</span></span><b style="color:' + (w.acc < 0.6 ? 'var(--red)' : (w.acc < 0.8 ? 'var(--gold-2)' : 'var(--green)')) + '">' + Math.round(w.acc * 100) + '%</b></div><div class="ch-bar"><i style="width:' + Math.round(w.acc * 100) + '%;background:' + (w.acc < 0.6 ? 'var(--red)' : (w.acc < 0.8 ? 'var(--gold)' : 'var(--green)')) + '"></i></div></div>';
    });
  }
  html += '</div>';

  /* 建议 */
  var tips = [];
  var wn = wrongList().length;
  if (wn > 0) tips.push('错题本还有 <b>' + wn + '</b> 道待重练，先清一轮（连续答对 2 次自动移出）。');
  if (weak.length && weak[0].acc < 0.6) tips.push('「' + esc(weak[0].name) + '」正确率 ' + Math.round(weak[0].acc * 100) + '%，建议回章节按顺序重刷一遍。');
  if (!h.length) tips.push('还没做过模考，建议先完整做一次 90 分钟模考，摸清节奏。');
  else if (examAvg() < 60) tips.push('模考均分还没到 60，优先补多选和简答：多选全对才得分，简答按要点分点作答。');
  else tips.push('模考均分已过线，保持节奏：错题回炉 + 每周 1～2 套整卷。');
  if (o.done / o.total < 0.3) tips.push('全库只过了 ' + Math.round(o.done / o.total * 100) + '%，先按章节把题量铺开。');
  html += '<div class="sec-title"><h2>复习建议</h2></div><div class="card"><div class="small" style="color:var(--ink-2);line-height:1.95">';
  tips.forEach(function (t) { html += '· ' + t + '<br>'; });
  html += '</div></div>';
  html += '<p class="note">' + FOOT_NOTE + '</p></div>';
  return html;
}
