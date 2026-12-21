/* 新思想政考通 · 练习会话（session.js）：组题、答题、客观题判分（仅对错，不显示分值） */
'use strict';

var SESS = null;

/* 按章节池 + 当前排序设置生成题号列表 */
function orderIds(ids, mode) {
  if (mode === 'wrong' || mode === 'single' || mode === 'daily') return ids.slice();
  var key = ST.settings.order;
  if (key === 'rand') return shuffle(ids);
  if (key === 'undone') {
    var u = [], d = [];
    ids.forEach(function (id) {
      var a = ST.answers[id];
      (a && a.n > 0 ? d : u).push(id);
    });
    return shuffle(u).concat(d);
  }
  if (key === 'wrong') {
    var w = [], o = [];
    ids.forEach(function (id) { (ST.wrong[id] ? w : o).push(id); });
    return w.concat(o);
  }
  return ids.slice();
}

function makeSession(o) {
  var ids = orderIds(o.ids || [], o.mode).filter(function (id) { return !!QMAP[id]; });
  var s = {
    title: o.title || '练习',
    mode: o.mode || 'chapter',
    ch: o.ch || null,
    type: o.type || null,
    ids0: (o.ids || []).slice(),
    items: ids.map(function (id) { return { id: id, ord: null, picked: [] }; }),
    idx: 0,
    revealed: false,
    results: {},
    draft: {},
    back: o.back || '#/practice',
    finished: false,
    restart: o.restart || null,
    ts: Date.now()
  };
  return s;
}

function startChapter(chId) {
  if (!isMember() && !isFreeCh(chId)) { go('#/lock/' + chId); return; }
  var ids = (CH_QS[chId] || []).map(function (q) { return q.id; });
  if (!ids.length) { toast('本章暂无题目'); return; }
  snd('start');
  SESS = makeSession({
    title: chShort(chId) + ' · 章节练习', mode: 'chapter', ch: chId, ids: ids, back: '#/ch/' + chId,
    restart: { kind: 'chapter', ch: chId }
  });
  go('#/quiz');
}

function startType(type) {
  var pool = searchPool().filter(function (q) { return q.type === type; });
  if (!pool.length) { toast('当前范围没有' + TYPE_NAME[type] + '题'); return; }
  var ids = pool.map(function (q) { return q.id; });
  snd('start');
  SESS = makeSession({
    title: TYPE_NAME[type] + ' · 专项练习', mode: 'type', type: type, ids: ids, back: '#/special',
    restart: { kind: 'type', type: type }
  });
  go('#/quiz');
}

function startWrong(id) {
  if (!QMAP[id]) return;
  snd('start');
  SESS = makeSession({ title: '错题重练', mode: 'wrong', ids: [id], back: '#/wrong' });
  go('#/quiz');
}

function restartSession() {
  if (!SESS || !SESS.restart) return;
  var r = SESS.restart;
  if (r.kind === 'chapter') startChapter(r.ch);
  else if (r.kind === 'type') startType(r.type);
}

/* ---------- 选项显示顺序 ---------- */
function optOrder(item) {
  if (item.ord) return item.ord;
  var q = QMAP[item.id || item.qid];
  var n = (q.options || []).length;
  var arr = [];
  for (var i = 0; i < n; i++) arr.push(i);
  if (ST.settings.shuffleOpts && (q.type === 'single' || q.type === 'multi') && n > 1) arr = shuffle(arr);
  item.ord = arr;
  return arr;
}
function displayOpts(q, item) {
  if (q.type === 'judge') {
    return [{ key: true, label: '正确', k: '√' }, { key: false, label: '错误', k: '×' }];
  }
  return optOrder(item).map(function (oi, di) {
    return { key: oi, label: (q.options || [])[oi], k: letter(di) };
  });
}
function judgeObjective(q, picked) {
  if (q.type === 'judge') return picked.length === 1 && picked[0] === !!q.answer;
  var ans = q.answer || [];
  if (picked.length !== ans.length) return false;
  for (var i = 0; i < ans.length; i++) if (picked.indexOf(ans[i]) < 0) return false;
  return true;
}
function answerTextOf(q, item) {
  if (q.type === 'judge') return q.answer ? '正确' : '错误';
  var ans = q.answer || [];
  var d = displayOpts(q, item);
  var s = '';
  d.forEach(function (o) { if (ans.indexOf(o.key) >= 0) s += o.k; });
  return s;
}
/* 选项乱序后，解析里引用的选项字母（A/B/C/D）要跟着换算成显示位置的字母 */
function mapExplain(q, item) {
  var ex = q.explain || '';
  if (q.type !== 'single' && q.type !== 'multi') return ex;
  var ord = item.ord;
  if (!ord || !ST.settings.shuffleOpts) return ex;
  var map = {};
  for (var di = 0; di < ord.length; di++) map[letter(ord[di])] = letter(di);
  return ex.replace(/(^|[^A-Za-z0-9])([A-H])(?![A-Za-z0-9])/g, function (m, pre, ch) {
    return pre + (map[ch] || ch);
  });
}
function answerPlain(q) {
  /* 原始顺序下的答案文本（错题本 / 详情页用）：A、AB、正确 */
  if (q.type === 'judge') return q.answer ? '正确' : '错误';
  return (q.answer || []).map(function (i) { return letter(i); }).join('');
}

/* ---------- 简答解析块 ---------- */
function essayAnalysisHtml(q) {
  var html = '';
  if (q.mnemonic) html += '<p><b>串背口诀：</b>' + esc(q.mnemonic) + '</p>';
  if (q.anchors && q.anchors.length) html += '<p><b>记忆锚点：</b>' + esc(q.anchors.join(' ')) + '</p>';
  if (q.analysis) html += '<p>' + esc(q.analysis) + '</p>';
  if (!html) html = '<p class="mut">本题以要点与参考答案要点为准。</p>';
  return html;
}
function essayPointsHtml(q) {
  var list = q.points || [];
  var html = '<div class="blk yellow"><h4>要点（共 ' + list.length + ' 条）</h4><ul class="pt-list">';
  list.forEach(function (p, i) {
    html += '<li><span class="n">' + (i + 1) + '</span><span>' + esc(p) + '</span></li>';
  });
  html += '</ul></div>';
  return html;
}
function essayRefsHtml(q) {
  var refs = q.refs || [];
  if (!refs.length) return '';
  var html = '<div class="blk"><h4>参考答案要点</h4>';
  refs.forEach(function (r) { html += '<p>' + esc(r) + '</p>'; });
  html += '</div>';
  return html;
}

/* ---------- 渲染练习答题页 ---------- */
var ICON_STAR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/></svg>';
var ICON_STAR_ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/></svg>';

function renderQuiz() {
  if (!SESS) return '<div class="page"><div class="empty"><p>没有进行中的练习</p><a class="btn btn-red" href="#/practice">去练习</a></div></div>';
  if (SESS.finished) return renderQuizFinish();
  var s = SESS, n = s.items.length, item = s.items[s.idx], q = QMAP[item.id];
  if (!q) return '<div class="page"><div class="empty"><p>题目不存在</p></div></div>';
  var isLast = s.idx === n - 1;
  var html = '';
  html += '<header class="topbar"><a class="back" href="' + s.back + '" data-act="exit-quiz" data-snd="back">‹</a><h1>' + esc(s.title) + '</h1><div class="tb-r"><span class="small mut">' + (s.idx + 1) + ' / ' + n + '</span></div></header>';
  html += '<div class="page">';
  html += '<div class="pg"><i style="width:' + Math.round((s.idx + (s.revealed ? 1 : 0)) / n * 100) + '%"></i></div>';
  html += '<div class="card qcard">';
  html += '<div class="qhead"><div class="qmeta"><span class="badge t-' + q.type + '">' + TYPE_NAME[q.type] + '</span><span class="small mut">' + esc(chShort(q.ch)) + ' · 第 ' + q.no + ' 题</span></div>';
  html += '<button class="fav-btn ' + (isFav(q.id) ? 'on' : '') + '" data-act="fav" data-id="' + q.id + '" aria-label="收藏">' + (isFav(q.id) ? ICON_STAR_ON : ICON_STAR) + '</button></div>';
  html += '<div class="stem">' + esc(q.stem) + '</div>';

  if (q.type === 'essay') {
    html += renderEssayBody(q, item, s);
  } else {
    html += renderObjectiveBody(q, item, s);
  }
  html += '</div>';

  /* 底部操作条 */
  html += '<div class="actbar">';
  if (!s.revealed) {
    var dis = (q.type === 'essay' || item.picked.length) ? '' : ' disabled';
    html += '<button class="btn btn-red btn-block" data-act="submit"' + dis + '>' + (q.type === 'essay' ? '提交，查看要点与解析' : '提交答案') + '</button>';
  } else {
    html += '<button class="btn btn-red btn-block" data-act="next">' + (isLast ? '完成练习' : '下一题') + ' <span class="arr">›</span></button>';
  }
  html += '</div></div>';
  return html;
}

function renderObjectiveBody(q, item, s) {
  var opts = displayOpts(q, item);
  var picked = item.picked;
  var revealed = s.revealed;
  var ok = revealed ? judgeObjective(q, picked) : false;
  var ansKeys = q.type === 'judge' ? [!!q.answer] : (q.answer || []);
  var html = '<div class="opts">';
  opts.forEach(function (o) {
    var sel = picked.indexOf(o.key) >= 0;
    var cls = 'opt';
    var mark = '';
    if (revealed) {
      cls += ' dis';
      var isAns = ansKeys.indexOf(o.key) >= 0;
      if (isAns) { cls += ' ok'; mark = '<span class="mark">正确答案</span>'; }
      else if (sel) { cls += ' bad'; mark = '<span class="mark">你的选择</span>'; }
    } else if (sel) cls += ' sel';
    html += '<button class="' + cls + '" data-act="pick" data-key="' + esc(String(o.key)) + '">'
      + '<span class="k">' + o.k + '</span><span class="tx">' + esc(o.label) + '</span>' + mark + '</button>';
  });
  html += '</div>';
  if (revealed) {
    html += '<div class="fb ' + (ok ? 'ok' : 'bad') + ' pop">'
      + '<div class="fb-t"><span class="ic">' + (ok ? '✓' : '✕') + '</span>' + (ok ? '回答正确' : '回答错误')
      + '<span class="ans">正确答案 ' + answerTextOf(q, item) + '</span></div>'
      + '<div class="ex">' + (q.explain ? esc(mapExplain(q, item)) : '暂无解析') + '</div></div>'
      + '<div class="note">' + FOOT_NOTE + '</div>';
  }
  return html;
}

function renderEssayBody(q, item, s) {
  var html = '';
  if (!s.revealed) {
    html += '<textarea class="ta" data-role="draft" data-id="' + q.id + '" placeholder="在这里写下你的答案（选填，帮你理清思路）">' + esc(s.draft[q.id] || '') + '</textarea>';
    html += '<p class="small mut" style="margin-top:9px;line-height:1.7">练习模式简答题不判分、不打分：提交后直接展示要点、解析与参考答案要点，供你对照自评。</p>';
    return html;
  }
  html += essayPointsHtml(q);
  html += '<div class="blk gold"><h4>解析</h4>' + essayAnalysisHtml(q) + '</div>';
  html += essayRefsHtml(q);
  html += '<div class="note">' + FOOT_NOTE + '</div>';
  /* 自评 + 错题本开关 */
  var lv = ST.essaySelf[q.id] || '';
  var inW = !!ST.wrong[q.id];
  html += '<div class="card" style="margin-top:12px;box-shadow:none">'
    + '<div class="row between"><b style="font-size:14px">对照要点，你会不会？</b><span class="small mut">仅记录，不计分</span></div>'
    + '<div class="selfbox"><div class="q">按自评自动预选错题本开关：会＝不加，模糊 / 不会＝加入（可随时改）</div>'
    + '<div class="self-btns">'
    + '<button class="' + (lv === 'know' ? 'on' : '') + '" data-act="self-eval" data-lv="know" data-id="' + q.id + '">会</button>'
    + '<button class="' + (lv === 'fuzzy' ? 'on' : '') + '" data-act="self-eval" data-lv="fuzzy" data-id="' + q.id + '">模糊</button>'
    + '<button class="' + (lv === 'no' ? 'on' : '') + '" data-act="self-eval" data-lv="no" data-id="' + q.id + '">不会</button>'
    + '</div></div>'
    + '<div class="row between" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">'
    + '<div><div style="font-size:13.5px;font-weight:600">加入错题本</div><div class="small mut">简答不自动收集，由你自己决定</div></div>'
    + '<button class="switch ' + (inW ? 'on' : '') + '" data-act="toggle-wrong" data-id="' + q.id + '" aria-label="加入错题本"></button>'
    + '</div></div>';
  return html;
}

function renderQuizFinish() {
  var s = SESS;
  var objTotal = 0, objOk = 0, ess = 0;
  s.items.forEach(function (it) {
    var q = QMAP[it.id];
    if (!q) return;
    if (q.type === 'essay') { ess++; return; }
    objTotal++;
    if (s.results[it.id]) objOk++;
  });
  var html = '';
  html += '<header class="topbar"><a class="back" href="' + s.back + '" data-snd="back">‹</a><h1>练习完成</h1><div class="tb-r"></div></header>';
  html += '<div class="page">';
  html += '<div class="card pop" style="text-align:center;padding:26px 16px 22px">'
    + '<div style="width:66px;height:66px;margin:0 auto 14px;border-radius:50%;background:linear-gradient(160deg,#C2483A,#8E2A23);color:#FCEFD9;display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-size:28px;font-weight:800;box-shadow:inset 0 0 0 2px rgba(240,209,150,.55)">毕</div>'
    + '<h2 class="serif" style="font-size:21px;font-weight:800;letter-spacing:.04em">' + esc(s.title) + ' · 已完成</h2>'
    + '<p class="mut" style="font-size:13px;margin-top:6px">共 ' + s.items.length + ' 题' + (ess ? '（含简答 ' + ess + ' 道）' : '') + '</p>';
  html += '<div class="stat-grid" style="margin-top:18px;text-align:left">';
  if (objTotal) {
    var acc = objTotal ? Math.round(objOk / objTotal * 100) : 0;
    html += '<div class="stat"><div class="v green">' + objOk + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> / ' + objTotal + '</span></div><div class="l">客观题答对</div></div>';
    html += '<div class="stat"><div class="v">' + acc + '<span style="font-size:14px">%</span></div><div class="l">本次正确率</div></div>';
  }
  if (ess) {
    html += '<div class="stat" style="grid-column:span ' + (objTotal ? 1 : 2) + '"><div class="v red">' + ess + '<span style="font-size:13px;color:var(--ink-3);font-weight:500"> 道</span></div><div class="l">简答已看要点与解析</div></div>';
  } else if (objTotal) {
    html += '<div class="stat"><div class="v gold">' + fmtKnow(ST.knowledge) + '</div><div class="l">当前学识</div></div>';
  }
  html += '</div>';
  html += '<p class="small mut" style="margin-top:12px;line-height:1.7">练习不显示分数与分值；答错的客观题已自动收进错题本，简答题由你自评决定。</p>';
  html += '</div>';
  if (s.restart) {
    html += '<div class="row" style="margin-top:16px;gap:10px"><button class="btn btn-red grow" data-act="restart">再练一组</button><a class="btn btn-ghost grow" href="' + s.back + '">返回</a></div>';
  } else {
    html += '<div style="margin-top:16px"><a class="btn btn-red btn-block" href="' + s.back + '">返回</a></div>';
  }
  html += '</div>';
  return html;
}

/* ---------- 答题操作（由 ui.js 的事件分发调用） ---------- */
function quizPick(keyStr) {
  var s = SESS;
  if (!s || s.revealed) return;
  var item = s.items[s.idx], q = QMAP[item.id];
  var key = q.type === 'judge' ? (keyStr === 'true') : parseInt(keyStr, 10);
  if (q.type === 'multi') {
    var i = item.picked.indexOf(key);
    if (i >= 0) item.picked.splice(i, 1); else item.picked.push(key);
  } else {
    item.picked = [key];
  }
  snd('select');
  render(true);
}

function quizSubmit() {
  var s = SESS;
  if (!s || s.revealed) return;
  var item = s.items[s.idx], q = QMAP[item.id];
  if (q.type === 'essay') {
    s.revealed = true;
    snd('tap');
    render(true);
    var first = document.querySelector('.blk.yellow');
    if (first && first.scrollIntoView) { try { first.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {} }
    return;
  }
  if (!item.picked.length) return;
  var ok = judgeObjective(q, item.picked);
  s.results[q.id] = ok;
  var msg = recordObjective(q, ok);
  s.revealed = true;
  snd(ok ? 'correct' : 'wrong');
  render(true);
  var fb = document.querySelector('.fb');
  if (fb && fb.scrollIntoView) { try { fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }
  if (msg) setTimeout(function () { toast(msg); }, 260);
}

function quizNext() {
  var s = SESS;
  if (!s) return;
  if (s.idx < s.items.length - 1) {
    s.idx += 1;
    s.revealed = false;
    render(false);
  } else {
    s.finished = true;
    if (s.mode === 'daily' && typeof onDailyFinish === 'function') onDailyFinish(s);
    snd('finish');
    render(false);
  }
}

function quizExit() {
  snd('back');
  SESS = null;
}
