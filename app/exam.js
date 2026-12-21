/* 新思想政考通 · 模拟考试（exam.js）：组卷、90 分钟计时、交卷判分、简答自评、成绩单与海报 */
'use strict';

var EXAM_MIN = 90;
var EXAM_RULE = { single: { n: 30, per: 1 }, multi: { n: 10, per: 2 }, judge: { n: 10, per: 2 }, essay: { n: 2, per: 15 } };
var _exTimer = null;
var EXAM_CARD_OPEN = false;
var EXAM_REVIEW_OPEN = false;

function examQuotaLeft() { return Math.max(0, 2 - (ST.examUsed || 0)); }
function examRemain() { return ST.exam ? Math.max(0, ST.exam.deadline - Date.now()) : 0; }
function fmtClock(ms) {
  var s = Math.max(0, Math.floor(ms / 1000));
  return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
}
function stopExamTimer() { if (_exTimer) { clearInterval(_exTimer); _exTimer = null; } }
function startExamTimer() {
  stopExamTimer();
  if (!ST.exam) return;
  _exTimer = setInterval(function () {
    var el = document.getElementById('exClock');
    var rem = examRemain();
    if (el) { el.textContent = fmtClock(rem); el.classList.toggle('warn', rem <= 600000); }
    if (rem > 0 && rem <= 10000) snd('tickUrgent');
    else if (rem > 0 && rem <= 300000 && rem % 60000 > 59850) snd('tick');
    if (rem <= 0) { stopExamTimer(); submitExam(true); }
  }, 1000);
}

/* ---------- 组卷 ---------- */
function pickExamPaper() {
  var mem = isMember();
  var freeQ = [], lockQ = [];
  QS.forEach(function (q) { (isFreeCh(q.ch) ? freeQ : lockQ).push(q); });
  function byType(arr, t) { return arr.filter(function (q) { return q.type === t; }); }
  var items = [];
  function take(pool, n, src) {
    shuffle(pool).slice(0, n).forEach(function (q) { items.push({ qid: q.id, src: src, picked: [], text: '', ord: null }); });
  }
  if (mem) {
    take(byType(QS, 'single'), 30, 'free');
    take(byType(QS, 'multi'), 10, 'free');
    take(byType(QS, 'judge'), 10, 'free');
    take(byType(QS, 'essay'), 2, 'free');
  } else {
    /* 免费：客观 30 题来自导论 + 第一章（单选 18 / 多选 6 / 判断 6），20 题来自锁定章节（12 / 4 / 4） */
    take(byType(freeQ, 'single'), 18, 'free');
    take(byType(freeQ, 'multi'), 6, 'free');
    take(byType(freeQ, 'judge'), 6, 'free');
    take(byType(lockQ, 'single'), 12, 'lock');
    take(byType(lockQ, 'multi'), 4, 'lock');
    take(byType(lockQ, 'judge'), 4, 'lock');
    /* 简答 2 道从免费 4 道池里轮换，两场不重样 */
    var allEss = byType(freeQ, 'essay').map(function (q) { return q.id; });
    var used = (ST.examFreeEssayUsed || []).slice();
    var remain = allEss.filter(function (id) { return used.indexOf(id) < 0; });
    if (remain.length < 2) { used = []; remain = allEss.slice(); }
    var pickEss = shuffle(remain).slice(0, 2);
    pickEss.forEach(function (id) { items.push({ qid: id, src: 'free', picked: [], text: '', ord: null }); });
    ST.examFreeEssayUsed = used.concat(pickEss);
  }
  var ordT = { single: 0, multi: 1, judge: 2, essay: 3 };
  items.sort(function (a, b) { return ordT[QMAP[a.qid].type] - ordT[QMAP[b.qid].type]; });
  return items;
}

function startExam() {
  if (ST.exam) { go('#/exam-room'); return; }
  var mem = isMember();
  if (!mem && examQuotaLeft() <= 0) {
    toast('免费版 2 次模考已用完，开通会员无限次模考');
    go('#/pay');
    return;
  }
  var msg = mem ? '开始后计时 90 分钟，中途退出计时不停。确定现在开始？'
    : '本次将占用 1 次免费模考机会（终身 2 次，不重置、卸载重装不恢复）。中途退出计时不停。确定现在开始？';
  zskConfirm(msg, '开始考试', beginExam, '开始模拟考试');
}

function beginExam() {
  if (ST.exam) { go('#/exam-room'); return; }
  var mem = isMember();
  if (!mem) {
    if (examQuotaLeft() <= 0) { toast('免费版 2 次模考已用完，开通会员无限次模考'); go('#/pay'); return; }
    ST.examUsed = (ST.examUsed || 0) + 1;
  }
  var now = Date.now();
  ST.exam = { startAt: now, deadline: now + EXAM_MIN * 60000, items: pickExamPaper(), idx: 0 };
  EXAM_CARD_OPEN = false;
  persist();
  snd('start');
  go('#/exam-room');
}

/* ---------- 考试中 ---------- */
function examPick(keyStr) {
  var ex = ST.exam; if (!ex) return;
  var it = ex.items[ex.idx], q = QMAP[it.qid];
  if (q.type === 'essay') return;
  var key = q.type === 'judge' ? (keyStr === 'true') : parseInt(keyStr, 10);
  if (q.type === 'multi') {
    var i = it.picked.indexOf(key);
    if (i >= 0) it.picked.splice(i, 1); else it.picked.push(key);
  } else it.picked = [key];
  persist(); snd('select'); render(true);
}
function examNav(d) {
  var ex = ST.exam; if (!ex) return;
  var n = ex.idx + d;
  if (n >= ex.items.length) { examAskSubmit(); return; }
  if (n < 0) n = 0;
  ex.idx = n; EXAM_CARD_OPEN = false; persist(); render(false);
}
function examJump(i) {
  var ex = ST.exam; if (!ex) return;
  if (i < 0 || i >= ex.items.length) return;
  ex.idx = i; EXAM_CARD_OPEN = false; persist(); render(false);
}
function examToggleCard() { EXAM_CARD_OPEN = !EXAM_CARD_OPEN; render(true); }
function examAnsweredCount(ex) {
  var n = 0;
  ex.items.forEach(function (it) {
    var q = QMAP[it.qid];
    if (q.type === 'essay') { if ((it.text || '').trim()) n++; }
    else if ((it.picked || []).length) n++;
  });
  return n;
}
function examAskSubmit() {
  var ex = ST.exam; if (!ex) return;
  var blank = ex.items.length - examAnsweredCount(ex);
  var msg = blank > 0 ? ('还有 ' + blank + ' 题未作答，交卷后不能再修改。确定交卷？') : '确定交卷？交卷后不能再修改。';
  zskConfirm(msg, '交卷', function () { submitExam(false); }, '确认交卷');
}

function _judgeObj(q, picked) {
  picked = picked || [];
  if (!picked.length) return false;
  if (q.type === 'judge') return picked.length === 1 && picked[0] === !!q.answer;
  var ans = q.answer || [];
  if (picked.length !== ans.length) return false;
  for (var i = 0; i < ans.length; i++) if (picked.indexOf(ans[i]) < 0) return false;
  return true;
}

function submitExam(auto) {
  var ex = ST.exam; if (!ex) return;
  stopExamTimer();
  var used = auto ? EXAM_MIN * 60 : Math.max(1, Math.min(EXAM_MIN * 60, Math.round((Date.now() - ex.startAt) / 1000)));
  var parts = {
    single: { score: 0, full: 30 }, multi: { score: 0, full: 20 },
    judge: { score: 0, full: 20 }, essay: { score: 0, full: 30 }
  };
  var items = ex.items.map(function (it) {
    var q = QMAP[it.qid];
    var r = { qid: it.qid, src: it.src, picked: (it.picked || []).slice(), text: it.text || '', ok: null, got: 0 };
    if (q.type !== 'essay') {
      var ok = _judgeObj(q, it.picked);
      r.ok = ok; r.got = ok ? EXAM_RULE[q.type].per : 0;
      parts[q.type].score += r.got;
      recordObjective(q, ok);
    }
    return r;
  });
  addKnow(ST, 10);
  var essays = items.filter(function (r) { return QMAP[r.qid].type === 'essay'; }).map(function (r) {
    return { qid: r.qid, picked: [], confirmed: false, score: null, inWrong: false };
  });
  var res = {
    id: 'e' + Date.now(), no: (ST.examHistory || []).length + 1, ts: Date.now(),
    startAt: ex.startAt, usedSec: used, items: items, parts: parts,
    essays: essays, essayStep: 0, done: false, score: null, passed: null, auto: !!auto
  };
  ST.exam = null; ST.examResult = res;
  EXAM_CARD_OPEN = false; EXAM_REVIEW_OPEN = false;
  persist(); snd('finish');
  go('#/exam-result');
}

/* ---------- 渲染：考试中 ---------- */
function renderExamRoom() {
  var ex = ST.exam;
  if (!ex) return '<div class="page"><div class="empty"><p>当前没有进行中的考试</p><a class="btn btn-red" href="#/exam">去模考</a></div></div>';
  var n = ex.items.length, it = ex.items[ex.idx], q = QMAP[it.qid];
  var isLast = ex.idx === n - 1;
  var rem = examRemain();
  var html = '<header class="topbar"><a class="back" href="#/exam" data-snd="back" aria-label="返回">‹</a><h1>模拟考试</h1>'
    + '<div class="tb-r"><span class="exclock' + (rem <= 600000 ? ' warn' : '') + '" id="exClock">' + fmtClock(rem) + '</span>'
    + '<button class="chip" data-act="exam-card" style="height:30px">答题卡</button></div></header>';
  html += '<div class="page" style="min-height:calc(100vh - 52px)">';
  html += '<div class="pg"><i style="width:' + Math.round((ex.idx + 1) / n * 100) + '%"></i></div>';
  html += '<div class="card qcard">';
  html += '<div class="qhead"><div class="qmeta"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span>'
    + '<span class="small mut">第 ' + (ex.idx + 1) + ' / ' + n + ' 题</span>'
    + '<span class="qscore">' + (q.type === 'essay' ? '15 分' : (EXAM_RULE[q.type].per + ' 分')) + '</span></div></div>';
  html += '<div class="stem">' + esc(q.stem) + '</div>';
  if (q.type === 'essay') {
    html += '<textarea class="ta" data-role="exam-draft" placeholder="在这里写下你的答案要点（选填，交卷后进入简答自评）">' + esc(it.text || '') + '</textarea>';
    html += '<p class="small mut" style="margin-top:9px;line-height:1.7">本题 15 分：交卷后逐条对照要点勾选「答到了」，按 要点数 ÷ 总要点数 × 15 计分；答完客观题再回来写也不迟。</p>';
  } else {
    var opts = displayOpts(q, it), picked = it.picked || [];
    html += '<div class="opts">';
    opts.forEach(function (o) {
      var sel = picked.indexOf(o.key) >= 0;
      html += '<button class="opt' + (sel ? ' sel' : '') + '" data-act="exam-pick" data-key="' + esc(String(o.key)) + '">'
        + '<span class="k">' + o.k + '</span><span class="tx">' + esc(o.label) + '</span></button>';
    });
    html += '</div>';
    if (q.type === 'multi') html += '<p class="small mut" style="margin-top:10px;line-height:1.7">多选题：全对得 2 分，少选、多选、错选均 0 分。</p>';
  }
  html += '</div>';
  html += '<div class="actbar">'
    + (ex.idx > 0 ? '<button class="btn btn-ghost" data-act="exam-prev">上一题</button>' : '')
    + '<button class="btn btn-red grow" data-act="' + (isLast ? 'exam-submit' : 'exam-next') + '">' + (isLast ? '交卷' : '下一题 <span class="arr">›</span>') + '</button>'
    + '</div>';
  html += '</div>';

  if (EXAM_CARD_OPEN) {
    var ans = examAnsweredCount(ex);
    html += '<div class="exmask" data-act="exam-card-close"><div class="exsheet" data-act="noop">'
      + '<h3><span>答题卡</span><span class="small mut" style="font-weight:500">已答 ' + ans + ' / ' + n + '</span></h3>'
      + '<div class="small mut">点击题号跳转；黄色为已答，红色为当前题。</div><div class="exgrid">';
    ex.items.forEach(function (it2, i) {
      var q2 = QMAP[it2.qid];
      var done = q2.type === 'essay' ? !!(it2.text || '').trim() : (it2.picked || []).length > 0;
      html += '<button class="exno' + (i === ex.idx ? ' cur' : (done ? ' done' : '')) + '" data-act="exam-jump" data-i="' + i + '">' + (i + 1)
        + '<small>' + TYPE_NAME[q2.type].charAt(0) + '</small></button>';
    });
    html += '</div><div class="exbar"><button class="btn btn-ghost grow" data-act="exam-card-close">继续答题</button><button class="btn btn-red grow" data-act="exam-submit">交卷</button></div></div></div>';
  }
  return html;
}

/* ---------- 简答自评 ---------- */
function _essayScore(e, q) {
  var n = (q.points || []).length;
  if (!n) return 0;
  return Math.round(e.picked.length / n * 15 * 100) / 100;
}
function examEssayToggle(pt) {
  var res = ST.examResult; if (!res || res.done) return;
  var e = res.essays[res.essayStep];
  if (!e || e.confirmed) return;
  var j = e.picked.indexOf(pt);
  if (j >= 0) e.picked.splice(j, 1); else e.picked.push(pt);
  e.picked.sort(function (a, b) { return a - b; });
  persist(); snd('tap'); render(true);
}
function examEssayConfirm() {
  var res = ST.examResult; if (!res || res.done) return;
  var e = res.essays[res.essayStep], q = QMAP[e.qid];
  if (e.confirmed) return;
  e.score = _essayScore(e, q);
  e.confirmed = true;
  e.autoWrong = e.score < 9;
  if (e.autoWrong) {
    if (!ST.wrong[q.id]) ST.wrong[q.id] = { since: Date.now(), right: 0, src: 'essay' };
    ST.wrong[q.id].self = e.score < 4 ? 'no' : 'fuzzy';
    ST.wrong[q.id].src = 'essay';
    if (ST.shu) ST.shu.everWrong = true;
    e.inWrong = true;
  }
  persist(); snd('tap'); render(false);
  var first = document.querySelector('.blk.gold') || document.querySelector('.kb-card');
  if (first && first.scrollIntoView) { try { first.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (err) {} }
}
function examEssayWrong(on) {
  var res = ST.examResult; if (!res) return;
  var e = res.essays[res.essayStep], q = QMAP[e.qid];
  if (on) {
    if (!ST.wrong[q.id]) ST.wrong[q.id] = { since: Date.now(), right: 0, src: 'essay' };
  } else { delete ST.wrong[q.id]; if (window.Shu && Shu.afterWrongChange) Shu.afterWrongChange(); }
  e.inWrong = !!on; persist(); snd('tap'); render(true);
}
function examEssayNext() {
  var res = ST.examResult; if (!res) return;
  if (res.essayStep < res.essays.length - 1) { res.essayStep += 1; persist(); render(false); return; }
  /* 收尾：算总分、判及格、记历史 */
  var total = 0;
  ['single', 'multi', 'judge', 'essay'].forEach(function (k) { total += res.parts[k].score; });
  res.essays.forEach(function (e) { res.parts.essay.score += (e.score || 0); });
  total += res.parts.essay.score;
  total = Math.round(total * 100) / 100;
  var passed = total >= 60;
  res.score = total; res.passed = passed; res.done = true;
  if (passed) addKnow(ST, 10);
  var rec = {
    id: res.id, no: res.no, ts: res.ts, score: total, passed: passed, usedSec: res.usedSec, auto: res.auto,
    parts: JSON.parse(JSON.stringify(res.parts)),
    essayScores: res.essays.map(function (e) { return e.score; }),
    day: dateStr()
  };
  ST.examHistory = ST.examHistory || [];
  ST.examHistory.push(rec);
  persist();
  if (window.Shu && Shu.afterExam) Shu.afterExam(res);
  if (passed) { snd('jidi'); snd('high'); } else snd('daiji');
  render(false);
}

/* ---------- 渲染：自评 / 成绩单 ---------- */
function _keyChips(q, i) {
  var arr = null;
  if (q.keys && q.keys[i]) arr = q.keys[i];
  else if (q.anchors && q.anchors[i]) arr = [q.anchors[i]];
  if (!arr) return '';
  var html = '<div class="kc">';
  arr.forEach(function (k) { html += '<span>' + esc(k) + '</span>'; });
  return html + '</div>';
}
function renderExamEssayStep(res) {
  var e = res.essays[res.essayStep], q = QMAP[e.qid];
  var pts = q.points || [];
  var n = pts.length, per = n ? Math.round(15 / n * 100) / 100 : 0;
  var est = _essayScore(e, q);
  var html = '<header class="topbar"><a class="back" href="#/home" data-snd="back" aria-label="返回">‹</a><h1>简答自评</h1>'
    + '<div class="tb-r"><span class="small mut">第 ' + (res.essayStep + 1) + ' / ' + res.essays.length + ' 道</span></div></header>';
  html += '<div class="page">';
  html += '<div class="card" style="padding:11px 14px;margin-bottom:12px"><div class="small" style="color:var(--ink-2);line-height:1.75">已交卷，客观题已判分。简答共 2 道，请<b>逐道对照要点自评</b>：只勾「你确实答到了的要点」，每条 ' + fmtScore(per) + ' 分，满 15 分。</div></div>';
  html += '<div class="card qcard">';
  html += '<div class="qhead"><div class="qmeta"><span class="badge t-essay">简答</span><span class="qscore">15 分</span></div></div>';
  html += '<div class="stem">' + esc(q.stem) + '</div>';
  if (!e.confirmed) {
    html += '<div class="blk yellow" style="margin-top:14px"><h4>要点卡 · 逐条勾选「答到了」</h4>';
    if ((e.text || '').trim()) html += '<div class="small mut" style="margin-bottom:8px;line-height:1.7">你的作答：' + esc(e.text.trim()).slice(0, 260) + '</div>';
    pts.forEach(function (p, i) {
      var on = e.picked.indexOf(i) >= 0;
      html += '<button class="esschk' + (on ? ' on' : '') + '" data-act="ex-pt" data-i="' + i + '">'
        + '<span class="box">' + (on ? '✓' : '') + '</span><span>' + esc(p) + '</span><span class="ps">' + fmtScore(per) + ' 分</span></button>';
    });
    html += '<div class="esssum"><span>已勾 <b style="font-size:15px;color:var(--ink)">' + e.picked.length + '</b> / ' + n + ' 条 · 预计得分</span><span><b>' + fmtScore(est) + '</b> / 15</span></div>';
    html += '<p class="small mut" style="margin-top:10px;line-height:1.7">确认后不可修改，随后展开参考答案要点与解析。</p></div>';
    html += '<div class="actbar" style="position:static;margin:14px 0 0;background:transparent;border:none;padding:0"><button class="btn btn-red btn-block" data-act="ex-confirm">确认得分（' + fmtScore(est) + ' 分）</button></div>';
  } else {
    html += '<div class="blk yellow" style="margin-top:14px"><h4>本题得分</h4><div class="row between"><span class="small" style="color:var(--ink-2)">已勾 ' + e.picked.length + ' / ' + n + ' 条要点</span><b class="serif" style="font-size:20px;color:var(--red)">' + fmtScore(e.score) + ' / 15</b></div>'
      + (e.autoWrong ? '<p class="small" style="color:var(--red);margin-top:6px;line-height:1.7">得分低于 9 分（60%），已自动加入错题本，可手动移出。</p>' : '<p class="small mut" style="margin-top:6px;line-height:1.7">得分 ≥ 9 分，默认不进错题本；想留档可在下面手动打开。</p>')
      + '</div>';
    html += essayRefsHtml(q);
    html += '<div class="blk gold"><h4>解析</h4>' + essayAnalysisHtml(q) + '</div>';
    html += '<div class="blk kb-card"><h4>关键词核对卡</h4>';
    if (q.keys && q.keys.length) {
      html += '<p class="small mut" style="margin-bottom:6px;line-height:1.7">每条给 2～3 个主关键词（/ 后为同义写法）。勾了要点但关键词没写到，说明这条还不算稳。</p>';
    } else {
      html += '<p class="small mut" style="margin-bottom:6px;line-height:1.7">本题关键词待补，先用记忆锚点核对：</p>';
    }
    pts.forEach(function (p, i) {
      var on = e.picked.indexOf(i) >= 0;
      html += '<div class="kc-row ' + (on ? 'got' : 'miss') + '"><div class="kt"><b>' + (on ? '已勾 ' : '未勾 ') + '要点' + (i + 1) + '：</b>' + esc(p.slice(0, 40)) + (p.length > 40 ? '…' : '') + '</div>' + _keyChips(q, i) + '</div>';
    });
    html += '<div class="note" style="text-align:left;margin-top:8px">' + FOOT_NOTE + '</div></div>';
    html += '<div class="card" style="margin-top:12px;padding:12px 14px"><div class="row between"><div><div style="font-size:13.5px;font-weight:600">加入错题本</div><div class="small mut">简答不自动收，自己决定</div></div>'
      + '<button class="switch ' + (e.inWrong ? 'on' : '') + '" data-act="ex-wrong" aria-label="加入错题本"></button></div></div>';
    html += '<div class="actbar"><button class="btn btn-red btn-block" data-act="ex-next">' + (res.essayStep < res.essays.length - 1 ? '下一道简答 <span class="arr">›</span>' : '查看成绩单 <span class="arr">›</span>') + '</button></div>';
  }
  html += '</div></div>';
  return html;
}

function trendHtml() {
  var arr = (ST.examHistory || []).slice(-8);
  if (!arr.length) return '<p class="small mut" style="line-height:1.7">还没有模考记录，交卷后这里会出现成绩趋势。</p>';
  var html = '<div class="trend">';
  arr.forEach(function (r) {
    html += '<div class="tb ' + (r.passed ? '' : 'bad') + '"><b>' + fmtScore(r.score) + '</b><i style="height:' + Math.max(4, Math.min(100, Math.round(r.score))) + '%"></i><span>第' + r.no + '次</span></div>';
  });
  return html + '</div>';
}

function _reviewList(res) {
  var mem = isMember();
  var html = '<div class="card" style="margin-top:12px"><div class="row between" style="margin-bottom:4px"><b class="serif" style="font-size:15px">试卷回顾</b><span class="small mut">共 ' + res.items.length + ' 题</span></div>';
  res.items.forEach(function (r, i) {
    var q = QMAP[r.qid];
    if (q.type === 'essay') {
      var e = null; res.essays.forEach(function (x) { if (x.qid === r.qid) e = x; });
      html += '<div class="review-row"><span class="rn">' + (i + 1) + '</span><div class="rt"><span class="badge t-essay">简答</span> ' + esc(q.stem.slice(0, 26)) + '…<div class="small mut">得分 ' + fmtScore(e ? e.score : 0) + ' / 15 · 见上方式评与要点卡</div></div><span class="rs ' + ((e && e.score >= 9) ? 'ok' : 'bad') + '">' + fmtScore(e ? e.score : 0) + '分</span></div>';
      return;
    }
    var locked = (!mem && r.src === 'lock');
    var st = r.ok ? 'ok' : 'bad';
    var stTxt = r.ok ? '✓ 对' : '✗ 错';
    if (!(r.picked || []).length) stTxt = '✗ 未答';
    if (locked) {
      html += '<div class="review-row"><span class="rn">' + (i + 1) + '</span><div class="rt"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span> <span class="mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题（锁定章节）</span><div class="small mut">答案与解析开通后可见：开通即可查看全部解析 + 重练错题 + 解锁全部章节</div></div><span class="rs ' + st + '">' + stTxt + '</span></div>';
    } else {
      html += '<a class="review-row" href="#/q/' + r.qid + '" style="color:inherit"><span class="rn">' + (i + 1) + '</span><div class="rt"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span> ' + esc(q.stem.slice(0, 26)) + '… <span class="small mut">看解析 ›</span></div><span class="rs ' + st + '">' + stTxt + '</span></a>';
    }
  });
  return html + '</div>';
}

function renderExamResult() {
  var res = ST.examResult;
  if (!res) return '<div class="page"><div class="empty"><p>还没有模考成绩</p><a class="btn btn-red" href="#/exam">去模考</a></div></div>';
  if (!res.done) return renderExamEssayStep(res);
  var mem = isMember();
  var score = res.score, passed = res.passed;
  var p = res.parts;
  var objOk = 0; res.items.forEach(function (r) { if (r.ok === true) objOk++; });
  var mm = Math.floor(res.usedSec / 60), ss = res.usedSec % 60;
  var html = topbar('成绩单', '#/exam', '');
  html += '<div class="page">';
  html += '<div class="card result-hero" style="background:linear-gradient(170deg,#FFFCF5,#FBF3E3)">'
    + '<div class="kicker" style="font-size:11px;letter-spacing:.2em;color:var(--gold-2);font-weight:700">SIMULATION RESULT · 第 ' + res.no + ' 次模考</div>'
    + '<div class="result-score' + (passed ? '' : ' no') + '" style="margin-top:8px">' + fmtScore(score) + '<span style="font-size:22px;color:var(--ink-3);font-weight:500"> / 100</span></div>'
    + '<div style="margin-top:8px"><span class="stamp' + (passed ? '' : ' no') + '">' + (passed ? '已 及 第' : '待 及 第') + '</span></div>'
    + '<p class="small mut" style="margin-top:10px">' + (passed ? '达到及格线 60 分 · 超出 ' + fmtScore(score - 60) + ' 分' : '未到及格线 60 分 · 还差 ' + fmtScore(60 - score) + ' 分') + '</p>'
    + (res.auto ? '<p class="small red" style="margin-top:6px">考试时间到，系统已自动交卷</p>' : '')
    + '<p class="small mut" style="margin-top:4px">用时 ' + mm + ' 分 ' + pad2(ss) + ' 秒 · 客观题答对 ' + objOk + ' / 50 · 简答 ' + fmtScore(p.essay.score) + ' / 30</p>'
    + '</div>';
  html += '<div class="rule-grid" style="margin-top:12px;grid-template-columns:repeat(4,1fr)">'
    + '<div class="rule"><div class="rv">' + fmtScore(p.single.score) + '<small style="font-size:11px;color:var(--ink-3)">/30</small></div><div class="rl">单选</div></div>'
    + '<div class="rule"><div class="rv">' + fmtScore(p.multi.score) + '<small style="font-size:11px;color:var(--ink-3)">/20</small></div><div class="rl">多选</div></div>'
    + '<div class="rule"><div class="rv">' + fmtScore(p.judge.score) + '<small style="font-size:11px;color:var(--ink-3)">/20</small></div><div class="rl">判断</div></div>'
    + '<div class="rule"><div class="rv">' + fmtScore(p.essay.score) + '<small style="font-size:11px;color:var(--ink-3)">/30</small></div><div class="rl">简答</div></div>'
    + '</div>';
  html += '<div class="row" style="margin-top:12px;gap:10px"><button class="btn btn-gold grow" data-act="poster">生成成绩海报</button><button class="btn btn-ghost grow" data-act="exam-review-toggle">' + (EXAM_REVIEW_OPEN ? '收起试卷回顾' : '查看试卷回顾') + '</button></div>';
  if (!mem) html += '<p class="small mut" style="margin-top:8px;line-height:1.7">免费版本场有 20 道客观题来自锁定章节（只判对错、答案与解析锁住）；开通会员后全部给答案与解析、无限次模考。</p>';
  if (EXAM_REVIEW_OPEN) html += _reviewList(res);

  html += '<div class="sec-title"><h2>模考成绩趋势</h2><span class="small mut">最近 ' + Math.min(8, (ST.examHistory || []).length) + ' 次</span></div>';
  html += '<div class="card">' + trendHtml()
    + (ST.examHistory && ST.examHistory.length ? '<div class="divider"></div><div class="row between small" style="color:var(--ink-2)"><span>模考均分 <b>' + fmtScore(Math.round(examAvg() * 100) / 100) + '</b></span><span>最高 <b>' + fmtScore(examMax()) + '</b></span><span>及格 <b>' + examPassCount() + '</b> / ' + ST.examHistory.length + ' 次</span></div>' : '')
    + '</div>';
  html += '<div class="actbar" style="position:static;margin:16px 0 0;background:transparent;border:none;padding:0"><a class="btn btn-red btn-block" href="#/exam">返回模考</a></div>';
  html += '</div>';
  return html;
}

function examAvg() {
  var h = ST.examHistory || []; if (!h.length) return 0;
  var s = 0; h.forEach(function (r) { s += r.score; });
  return s / h.length;
}
function examMax() {
  var h = ST.examHistory || []; var m = 0;
  h.forEach(function (r) { if (r.score > m) m = r.score; });
  return Math.round(m * 100) / 100;
}
function examPassCount() {
  var n = 0; (ST.examHistory || []).forEach(function (r) { if (r.passed) n++; });
  return n;
}

/* ---------- 成绩海报 ---------- */
function showPoster() {
  var res = ST.examResult;
  if (!res || !res.done) return;
  var cv = document.createElement('canvas');
  try { drawPoster(cv, posterData(res)); } catch (e) { toast('海报生成失败：' + e.message); return; }
  var url = cv.toDataURL('image/png');
  closePoster();
  var mask = document.createElement('div');
  mask.className = 'poster-mask'; mask.id = 'posterMask';
  mask.innerHTML = '<img src="' + url + '" alt="成绩海报">'
    + '<div class="pbtns"><a class="btn btn-gold" download="新思想政考通_成绩海报.png" href="' + url + '">保存图片</a><button class="btn btn-ghost" data-act="poster-close">关闭</button></div>'
    + '<p class="small" style="color:#E9DFC9;margin-top:10px;text-align:center;line-height:1.7">长按图片也可保存到相册<br>海报在手机本地生成，不联网、不上传</p>';
  document.body.appendChild(mask);
  snd('stamp');
}
function closePoster() {
  var m = document.getElementById('posterMask');
  if (m) m.remove();
}
