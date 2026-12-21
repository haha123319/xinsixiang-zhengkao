/* 新思想政考通 · 数据与本地状态（store.js）
 * 依赖：config.js / bank.pack.js → secure.js 解密后写入 window.__BANK__（由 initStore 装载）
 *       act.js（window.Act，激活与会员权益）、shu.js（window.Shu，书院修行）
 */
'use strict';

var BANK = { meta: {}, chapters: [], questions: [] };
var META = {};
var QS = [];
var CHS = [];
var QMAP = {};
var CHMAP = {};
var CH_QS = {};
var FREE_CH = { c00: true, c01: true };
var FREE_LIST = ['c00', 'c01'];
var LOCK_COPY = '开通即可查看全部解析 + 重练错题 + 解锁全部章节';
var FOOT_NOTE = '参考要点，以教材为准';
var LS_KEY = 'zskt_state_v1';

var TYPE_NAME = { single: '单选', multi: '多选', judge: '判断', essay: '简答' };
var TYPE_ORDER = ['single', 'multi', 'judge', 'essay'];
var TITLES = [
  { name: '童生', min: 0 },
  { name: '秀才', min: 100 },
  { name: '举人', min: 300 },
  { name: '贡生', min: 700 },
  { name: '进士', min: 1500 },
  { name: '状元', min: 3000 }
];
var ORDERS = [
  { key: 'seq', name: '顺序' },
  { key: 'rand', name: '随机' },
  { key: 'undone', name: '未做优先' },
  { key: 'wrong', name: '错题优先' }
];

/* 题库解密完成后装载索引（由 ui.js 的异步启动流程调用一次） */
function initStore() {
  BANK = window.__BANK__ || { meta: {}, chapters: [], questions: [] };
  META = BANK.meta || {};
  QS = BANK.questions || [];
  CHS = BANK.chapters || [];
  QMAP = {};
  CHMAP = {};
  CH_QS = {};
  QS.forEach(function (q) {
    QMAP[q.id] = q;
    (CH_QS[q.ch] = CH_QS[q.ch] || []).push(q);
  });
  CHS.forEach(function (c, i) {
    CHMAP[c.id] = c;
    c._idx = i;
  });
}
/* 兼容：若页面在同步环境已直接给出 window.__BANK__（仅开发调试）则立即装载 */
if (window.__BANK__) initStore();

/* ---------- 基础工具 ---------- */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function letter(i) { return 'ABCDEFGH'.charAt(i); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
/* 模考分数显示：保留至多两位小数（68.75 / 11.25 / 30） */
function fmtScore(v) { v = Math.round((v || 0) * 100) / 100; return String(v); }
function dateStr(d) {
  d = d || new Date();
  return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
}
function nowStr() {
  var d = new Date();
  return dateStr(d) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
}
function shuffle(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function chName(chId) {
  var c = CHMAP[chId];
  return c ? c.title : chId;
}
/* 短章名：导论 / 第一章 / 第二章 … */
function chShort(chId) {
  if (chId === 'c00') return '导论';
  var c = CHMAP[chId];
  if (!c) return chId;
  var m = c.title.match(/^第[一二三四五六七八九十]+章/);
  return m ? m[0] : c.title;
}
function isFreeCh(chId) { return !!FREE_CH[chId]; }
function isEssay(q) { return q.type === 'essay'; }
function qCount(ids, type) {
  var n = 0;
  for (var i = 0; i < ids.length; i++) if (!type || QMAP[ids[i]].type === type) n++;
  return n;
}

/* ---------- 状态 ---------- */
function freshState() {
  return {
    v: 1,
    answers: {},          /* qid -> {ok: 首次是否正确, n: 作答次数} */
    wrong: {},            /* qid -> {since, right: 连续答对次数, src} */
    fav: [],              /* 收藏 qid 列表 */
    notes: {},            /* qid -> 笔记 */
    essaySelf: {},        /* qid -> know|fuzzy|no */
    favAt: {},
    settings: { sound: true, motion: true, cultivate: true, shuffleOpts: true, order: 'seq' },
    member: { plan: 'free', until: null },
    act: { ent: null, maxSeen: 0, used: {}, rollback: false }, /* 激活权益（act.js） */
    shu: { titleSeen: '', days: 0, lastDay: '', treasures: {}, badges: {}, stamps: [], everWrong: false }, /* 书院修行 */
    totalAnswered: 0,
    daily: { date: '', count: 0, checkin: false },
    knowledge: 0,
    examUsed: 0,
    exam: null,            /* 进行中的模考 */
    examResult: null,      /* 最近一次已交卷成绩（含简答自评进度） */
    examHistory: [],       /* 历次模考成绩摘要 */
    examFreeEssayUsed: [], /* 免费模考简答池已用 */
    dailyTrain: null,      /* 每日一练 */
    paperCfg: null,        /* 自定义组卷配置 */
    promoStart: Date.now(),
    updateCheckDay: '',
    createdAt: Date.now()
  };
}
function loadState() {
  var base = freshState();
  try {
    var raw = localStorage.getItem(LS_KEY);
    if (!raw) return base;
    var o = JSON.parse(raw);
    if (!o || typeof o !== 'object') return base;
    ['answers', 'wrong', 'fav', 'notes', 'essaySelf', 'favAt', 'settings', 'member', 'daily', 'exam', 'examResult', 'examHistory', 'examFreeEssayUsed', 'dailyTrain', 'paperCfg', 'act', 'shu'].forEach(function (k) {
      if (o[k] == null) o[k] = base[k];
    });
    o.settings = Object.assign({}, base.settings, o.settings);
    delete o.settings.devMember; /* 旧版测试开关不再生效 */
    o.member = Object.assign({}, base.member, o.member);
    o.daily = Object.assign({}, base.daily, o.daily);
    o.act = Object.assign({}, base.act, o.act);
    if (!o.act.used || typeof o.act.used !== 'object') o.act.used = {};
    o.shu = Object.assign({}, base.shu, o.shu);
    if (!o.shu.treasures || typeof o.shu.treasures !== 'object') o.shu.treasures = {};
    if (!o.shu.badges || typeof o.shu.badges !== 'object') o.shu.badges = {};
    if (!Array.isArray(o.shu.stamps)) o.shu.stamps = [];
    if (typeof o.knowledge !== 'number') o.knowledge = 0;
    if (typeof o.examUsed !== 'number') o.examUsed = 0;
    if (typeof o.totalAnswered !== 'number') o.totalAnswered = 0;
    if (!o.promoStart) o.promoStart = Date.now();
    if (!Array.isArray(o.fav)) o.fav = [];
    if (!Array.isArray(o.examHistory)) o.examHistory = [];
    if (!Array.isArray(o.examFreeEssayUsed)) o.examFreeEssayUsed = [];
    o.v = 1;
    return o;
  } catch (e) {
    return base;
  }
}
var ST = loadState();

function persist() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(ST)); } catch (e) {}
}
function resetState() {
  ST = freshState();
  persist();
}

function isMember() {
  return !!(window.Act && Act.isMember());
}
function planLabel() {
  if (window.Act) return Act.planLabel();
  return { text: '永久免费版', vip: false };
}
/* 仅供测试/重置：停用旧版内嵌测试开关 */
function _legacyNoop() { return false; }

/* ---------- 首选项 ---------- */
function orderName(key) {
  for (var i = 0; i < ORDERS.length; i++) if (ORDERS[i].key === key) return ORDERS[i].name;
  return '顺序';
}

/* ---------- 书院 · 学识与称号 ---------- */
function titleOf(k) {
  var cur = TITLES[0], next = null;
  for (var i = 0; i < TITLES.length; i++) {
    if (k >= TITLES[i].min) cur = TITLES[i];
    else { next = TITLES[i]; break; }
  }
  return { cur: cur, next: next };
}
function titleName(k) { return titleOf(k).cur.name; }
function addKnow(st, delta) {
  st.knowledge = Math.round((st.knowledge + delta) * 10) / 10;
  if (st.knowledge < 0) st.knowledge = 0;
}

/* ---------- 今日 · 每日任务 ---------- */
function ensureToday(st) {
  var t = dateStr();
  if (!st.daily || st.daily.date !== t) st.daily = { date: t, count: 0, checkin: false };
  return st.daily;
}

/* ---------- 统计 ---------- */
function chapStat(chId) {
  var arr = CH_QS[chId] || [];
  var done = 0, ok = 0;
  for (var i = 0; i < arr.length; i++) {
    var a = ST.answers[arr[i].id];
    if (a && a.n > 0) { done++; if (a.ok) ok++; }
  }
  return { total: arr.length, done: done, ok: ok, acc: done ? ok / done : 0 };
}
function lampOf(chId) {
  var s = chapStat(chId);
  if (s.total === 0 || s.done < s.total) return 'off';
  if (s.acc >= 0.8) return 'gold';
  return 'lit';
}
function overallStat() {
  var done = 0, ok = 0, attempts = 0;
  for (var id in ST.answers) {
    if (!Object.prototype.hasOwnProperty.call(ST.answers, id)) continue;
    var a = ST.answers[id];
    if (!QMAP[id] || a.n <= 0) continue;
    done++;
    attempts += a.n;
    if (a.ok) ok++;
  }
  return { done: done, ok: ok, attempts: attempts, acc: done ? ok / done : 0, total: QS.length };
}
function wrongList() {
  var arr = [];
  for (var id in ST.wrong) {
    if (Object.prototype.hasOwnProperty.call(ST.wrong, id) && QMAP[id]) arr.push(id);
  }
  return arr;
}
function wrongCount(chId) {
  var n = 0;
  for (var id in ST.wrong) {
    if (Object.prototype.hasOwnProperty.call(ST.wrong, id) && QMAP[id] && QMAP[id].ch === chId) n++;
  }
  return n;
}
function wrongTotalLocked() {
  var n = 0;
  for (var id in ST.wrong) {
    if (Object.prototype.hasOwnProperty.call(ST.wrong, id) && QMAP[id] && !isFreeCh(QMAP[id].ch)) n++;
  }
  return n;
}

/* ---------- 答题记录（客观题） ---------- */
function recordObjective(q, ok) {
  var st = ST;
  var a = st.answers[q.id];
  if (!a) a = st.answers[q.id] = { ok: ok, n: 0 };
  a.n += 1;
  if (a.n === 1) a.ok = ok;
  st.totalAnswered = (st.totalAnswered || 0) + 1;
  var msg = null;
  if (ok) {
    addKnow(st, 1);
    if (q.type !== 'essay' && st.wrong[q.id]) {
      var w = st.wrong[q.id];
      w.right = (w.right || 0) + 1;
      if (w.right >= 2) {
        delete st.wrong[q.id];
        msg = '已连续答对 2 次，移出错题本';
      }
    }
  } else {
    addKnow(st, 0.2);
    if (q.type !== 'essay') {
      if (!st.wrong[q.id]) st.wrong[q.id] = { since: Date.now(), right: 0, src: 'practice' };
      st.wrong[q.id].right = 0;
      if (st.shu) st.shu.everWrong = true;
      if (st.shu && st.shu.badges) st.shu.badges.everWrong = 1; /* 仅记录“曾经有错题”，不算徽章 */
    }
  }
  var d = ensureToday(st);
  d.count += 1;
  if (!d.checkin && d.count >= 10) {
    var cm = (window.Shu && Shu.checkin) ? Shu.checkin('count') : '';
    if (cm) msg = (msg ? msg + ' · ' : '') + cm;
  }
  var lvNote = (window.Shu && Shu.afterKnow) ? Shu.afterKnow() : '';
  if (lvNote) msg = (msg ? msg + ' · ' : '') + lvNote;
  if (window.Shu && Shu.afterAnswer) Shu.afterAnswer(q, ok);
  persist();
  return msg;
}

/* 简答题自评（练习模式，不计分）：know / fuzzy / no */
function setEssaySelf(qid, lv) {
  var q = QMAP[qid];
  if (!q) return;
  ST.essaySelf[qid] = lv;
  if (lv === 'know') {
    /* 默认关：不加错题本；若此前因「模糊 / 不会」自评自动加入，则一并移出（手动加入的保留） */
    if (ST.wrong[qid] && ST.wrong[qid].src === 'essay') delete ST.wrong[qid];
  } else {
    if (!ST.wrong[qid]) ST.wrong[qid] = { since: Date.now(), right: 0, src: 'essay' };
    ST.wrong[qid].self = lv;
  }
  persist();
}
function setWrong(qid, on) {
  if (on) {
    if (!ST.wrong[qid]) ST.wrong[qid] = { since: Date.now(), right: 0, src: 'manual' };
    if (ST.shu) { ST.shu.everWrong = true; if (ST.shu.badges) ST.shu.badges.everWrong = 1; }
  } else {
    delete ST.wrong[qid];
  }
  persist();
  if (!on && window.Shu && Shu.afterWrongChange) Shu.afterWrongChange();
}
function isFav(qid) { return ST.fav.indexOf(qid) >= 0; }
function toggleFav(qid) {
  var i = ST.fav.indexOf(qid);
  if (i >= 0) { ST.fav.splice(i, 1); persist(); return false; }
  ST.fav.unshift(qid);
  ST.favAt[qid] = Date.now();
  persist();
  return true;
}

/* ---------- 考试日期 ---------- */
function nextExam() {
  var now = new Date();
  var start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  var list = (META.examDates || [{ month: 5, day: 20, label: '上半年' }, { month: 11, day: 20, label: '下半年' }]);
  var best = null;
  for (var y = now.getFullYear(); y <= now.getFullYear() + 1; y++) {
    for (var i = 0; i < list.length; i++) {
      var d = new Date(y, list[i].month - 1, list[i].day, 0, 0, 0);
      var t = d.getTime();
      if (t >= start && (!best || t < best.t)) {
        best = { t: t, date: d, label: list[i].label, year: y };
      }
    }
  }
  if (!best) return null;
  var days = Math.round((best.t - start) / 86400000);
  return { year: best.year, label: best.label, month: best.date.getMonth() + 1, day: best.date.getDate(), days: days };
}

/* ---------- 会员权限范围 ---------- */
function searchPool(chId) {
  if (isMember()) return QS.filter(function (q) { return !chId || q.ch === chId; });
  return QS.filter(function (q) { return isFreeCh(q.ch) && (!chId || q.ch === chId); });
}
