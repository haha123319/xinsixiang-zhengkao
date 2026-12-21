/* 新思想政考通 · 成绩分享海报（poster.js）：本地 Canvas 1080×1700，不联网不上传 */
'use strict';

function _rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function _wrap(c, text, x, y, maxW, lh, maxLines) {
  var line = '', lines = 0, PUNC = '。，；、！？：）》」』.,;!?:';
  for (var i = 0; i < text.length; i++) {
    var ch = text[i], test = line + ch;
    if (c.measureText(test).width > maxW && line) {
      if (PUNC.indexOf(ch) >= 0) { line = test; continue; } /* 行首禁则：标点不落行首 */
      c.fillText(line, x, y + lines * lh);
      lines++; line = ch;
      if (maxLines && lines >= maxLines) {
        c.fillText(line.slice(0, -1) + '…', x, y + lines * lh);
        return;
      }
    } else line = test;
  }
  if (line) c.fillText(line, x, y + lines * lh);
}
var PSER = '"Songti SC","STSong","SimSun","Noto Serif SC",serif';
var PSAN = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';

/* d = {score, passed, parts:{single:{score,full},multi,judge,essay}, dateText, timeText, examNo,
        durationText, knowledge, title, lit, gold, lamps:[0/1/2...18], lowKey, comment, subComment} */
function drawPoster(cv, d) {
  var W = 1080, H = 1700, c = cv.getContext('2d');
  cv.width = W; cv.height = H;
  var i, g, x, y;
  /* 1 底 + 纸纹 */
  c.fillStyle = '#F6F1E7'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(150,120,80,.085)';
  for (y = 8, i = 0; y < H; y += 46, i++) {
    for (x = (i % 2 ? 23 : 0); x < W; x += 68) { c.beginPath(); c.arc(x, y, 1.7, 0, 6.284); c.fill(); }
  }
  g = c.createRadialGradient(820, -40, 20, 820, -40, 760);
  g.addColorStop(0, 'rgba(255,248,234,.95)'); g.addColorStop(1, 'rgba(255,248,234,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 700);
  /* 边框 */
  c.strokeStyle = '#B23A2E'; c.lineWidth = 6; _rr(c, 34, 34, W - 68, H - 68, 12); c.stroke();
  c.strokeStyle = 'rgba(176,138,74,.8)'; c.lineWidth = 2; _rr(c, 54, 54, W - 108, H - 108, 7); c.stroke();

  /* 2 品牌条 */
  g = c.createRadialGradient(84, 104, 6, 100, 120, 56);
  g.addColorStop(0, '#D55A45'); g.addColorStop(.55, '#B23A2E'); g.addColorStop(1, '#8C2419');
  c.fillStyle = '#FBEFD6'; c.beginPath(); c.arc(100, 122, 52, 0, 6.284); c.fill();
  c.fillStyle = '#B08A4A'; c.beginPath(); c.arc(100, 122, 48, 0, 6.284); c.fill();
  c.fillStyle = g; c.beginPath(); c.arc(100, 122, 43, 0, 6.284); c.fill();
  c.fillStyle = '#F7E6C2'; c.font = '900 50px ' + PSER; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('政', 100, 126);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#1F1C18'; c.font = '900 44px ' + PSER;
  c.fillText('新思想政考通', 176, 132);
  c.fillStyle = '#8B8071'; c.font = '22px ' + PSAN;
  c.fillText('学位政治 · 模拟考试', 178, 170);
  c.textAlign = 'right';
  c.fillStyle = '#4A4136'; c.font = '600 26px ' + PSAN;
  c.fillText(d.dateText || '', 1000, 122);
  c.fillStyle = '#8B8071'; c.font = '22px ' + PSAN;
  c.fillText((d.timeText || '') + ' 交卷', 1000, 156);

  /* 3 山景 */
  var sy = 200;
  g = c.createRadialGradient(1000, sy + 62, 10, 1000, sy + 62, 150);
  g.addColorStop(0, d.passed ? 'rgba(251,227,168,.9)' : 'rgba(235,225,205,.8)');
  g.addColorStop(.55, 'rgba(247,212,138,.26)'); g.addColorStop(1, 'rgba(247,212,138,0)');
  c.fillStyle = g; c.beginPath(); c.arc(1000, sy + 62, 150, 0, 6.284); c.fill();
  c.fillStyle = d.passed ? '#F4C066' : '#EFC684'; c.beginPath(); c.arc(1000, sy + 62, 42, 0, 6.284); c.fill();
  /* 云 */
  c.fillStyle = 'rgba(255,253,246,.92)';
  function cloud(cx, cy, s, op) {
    c.save(); c.globalAlpha = op == null ? .92 : op; c.beginPath();
    c.ellipse(cx, cy, 52 * s, 17 * s, 0, 0, 6.284); c.fill();
    c.beginPath(); c.ellipse(cx + 36 * s, cy - 9 * s, 34 * s, 19 * s, 0, 0, 6.284); c.fill();
    c.beginPath(); c.ellipse(cx - 30 * s, cy - 7 * s, 28 * s, 13 * s, 0, 0, 6.284); c.fill();
    c.restore();
  }
  cloud(230, sy + 66, 1); cloud(640, sy + 40, .82); cloud(990, sy + 130, .80, .7);
  /* 远山 / 中坡 / 前景 */
  function hill(y0, c1, c2, c3, c4, yEnd, top, bot) {
    g = c.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    c.fillStyle = g; c.beginPath(); c.moveTo(0, yEnd);
    c.lineTo(0, y0 + 24);
    c.bezierCurveTo(180, y0 - c3, 380, y0 - c4, 560, y0 + 6);
    c.bezierCurveTo(740, y0 + 18, 900, y0 - c3, 1080, y0);
    c.lineTo(1080, yEnd); c.closePath(); c.fill();
  }
  hill(sy + 50, d.passed ? '#E3D3B4' : '#E6DAC4', d.passed ? '#D3BE99' : '#D8CAB0', 60, 46, sy + 230, sy - 20, sy + 230);
  hill(sy + 86, d.passed ? '#CBB690' : '#D2C1A2', d.passed ? '#B79E74' : '#BFAE8E', 44, 34, sy + 250, sy + 10, sy + 250);
  /* 小书院 */
  c.save(); c.translate(640, sy + 26);
  g = c.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#B9A47C'); g.addColorStop(1, '#A88D62');
  c.fillStyle = g; c.beginPath(); c.moveTo(0, 140);
  c.bezierCurveTo(180, 118, 360, 124, 560, 132); c.bezierCurveTo(760, 140, 940, 130, 1120, 122);
  c.lineTo(1120, 150); c.lineTo(0, 150); c.closePath(); c.fill();
  c.fillStyle = '#C9B48C'; _rr(c, 10, 76, 210, 14, 3); c.fill();
  c.fillStyle = '#D9C7A6'; _rr(c, 0, 88, 230, 12, 4); c.fill();
  c.fillStyle = '#F3E6CD'; c.fillRect(30, 42, 170, 36);
  c.strokeStyle = 'rgba(176,138,74,.6)'; c.lineWidth = 2; c.strokeRect(30, 42, 170, 36);
  c.fillStyle = '#8C3A2A'; c.fillRect(100, 54, 30, 24);
  c.fillStyle = 'rgba(233,169,78,.9)'; c.fillRect(52, 52, 26, 16); c.fillRect(152, 52, 26, 16);
  c.fillStyle = d.passed ? '#B23A2E' : '#B6564A';
  c.beginPath(); c.moveTo(18, 44); c.lineTo(115, 12); c.lineTo(212, 44); c.closePath(); c.fill();
  c.fillStyle = '#9E3226'; c.fillRect(0, 44, 226, 10);
  c.fillStyle = '#D9543E'; c.beginPath(); c.arc(42, 62, 7, 0, 6.284); c.fill(); c.beginPath(); c.arc(188, 62, 7, 0, 6.284); c.fill();
  c.restore();
  /* 柿红树 */
  function tree(tx, ty, s) {
    c.save(); c.translate(tx, ty);
    c.fillStyle = '#8A5A3A'; _rr(c, 22 * s, 44 * s, 9 * s, 34 * s, 3 * s); c.fill();
    c.fillStyle = '#D66B4C'; c.beginPath(); c.arc(26 * s, 34 * s, 32 * s, 0, 6.284); c.fill();
    c.fillStyle = '#C95F42'; c.beginPath(); c.arc(4 * s, 44 * s, 17 * s, 0, 6.284); c.fill();
    c.fillStyle = '#E07A57'; c.beginPath(); c.arc(48 * s, 44 * s, 17 * s, 0, 6.284); c.fill();
    c.fillStyle = 'rgba(242,148,111,.55)'; c.beginPath(); c.arc(16 * s, 22 * s, 9 * s, 0, 6.284); c.fill();
    c.restore();
  }
  tree(250, sy + 56, 1); tree(914, sy + 58, .82);
  /* 底边渐隐到纸色 */
  g = c.createLinearGradient(0, sy + 250, 0, sy + 380);
  g.addColorStop(0, 'rgba(246,241,231,0)'); g.addColorStop(1, '#F6F1E7');
  c.fillStyle = g; c.fillRect(0, sy + 250, W, 140);

  /* 4 标题 */
  var ky = 596;
  c.fillStyle = '#3A2F26'; c.font = '700 40px ' + PSER;
  var kt = '模拟考试成绩单';
  var kw = 40 * 1.32 * kt.length + 14 * kt.length;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.save(); c.translate(W / 2 - kw / 2, ky);
  for (i = 0; i < kt.length; i++) c.fillText(kt[i], i * 54, 0);
  c.restore();
  c.strokeStyle = '#B08A4A'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(W / 2 - kw / 2 - 150, ky - 14); c.lineTo(W / 2 - kw / 2 - 26, ky - 14); c.stroke();
  c.beginPath(); c.moveTo(W / 2 + kw / 2 + 26, ky - 14); c.lineTo(W / 2 + kw / 2 + 150, ky - 14); c.stroke();
  c.textAlign = 'center'; c.fillStyle = '#B23A2E'; c.font = '700 24px ' + PSAN;
  c.fillText('第 ' + d.examNo + ' 次模考', W / 2, ky + 40);

  /* 5 分数 + 印章 */
  var accent = d.passed ? '#B23A2E' : '#7A6E60';
  c.textAlign = 'left';
  c.fillStyle = '#8B8071'; c.font = '24px ' + PSAN;
  c.fillText('总  分', 118, 690);
  var sTxt = String(d.score);
  var sFs = sTxt.length > 3 ? 150 : 250;
  c.fillStyle = accent; c.font = '900 ' + sFs + 'px ' + PSER;
  c.fillText(sTxt, 104, 892);
  var sw = c.measureText(sTxt).width;
  c.fillStyle = '#8B8071'; c.font = '700 48px ' + PSER;
  c.fillText('/ 100', 104 + sw + 22, 852);
  c.fillStyle = '#8B8071'; c.font = '23px ' + PSAN;
  var gap = d.passed ? ('及格线 60 · 超出 ' + fmtScore(d.score - 60) + ' 分') : ('及格线 60 · 还差 ' + fmtScore(60 - d.score) + ' 分');
  c.fillText(gap, 106, 932);
  /* 印章 */
  c.save(); c.translate(900, 760); c.rotate(-0.09);
  var sc = d.passed ? '#B23A2E' : '#9A9184';
  c.strokeStyle = sc; c.lineWidth = d.passed ? 9 : 8;
  _rr(c, -92, -92, 184, 184, 28); c.stroke();
  c.lineWidth = 3; c.globalAlpha = .6; _rr(c, -74, -74, 148, 148, 16); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = sc; c.textAlign = 'center';
  if (d.passed) {
    c.font = '900 62px ' + PSER;
    c.fillText('及', 0, -12); c.fillText('第', 0, 56);
  } else {
    c.font = '900 44px ' + PSER;
    c.fillText('待', 0, -26); c.fillText('及', 0, 12); c.fillText('第', 0, 50);
  }
  c.restore();
  c.fillStyle = d.passed ? '#2E7D5B' : '#7A6E60'; c.font = '700 28px ' + PSAN; c.textAlign = 'center';
  c.fillText(d.passed ? '已 及 第' : '待 及 第', 900, 906);

  /* 6 四项得分 */
  var parts = [
    { k: 'single', n: '单选' }, { k: 'multi', n: '多选' }, { k: 'judge', n: '判断' }, { k: 'essay', n: '简答' }
  ];
  var px = 84, pw = (W - 168 - 3 * 20) / 4, py = 968, ph = 172;
  parts.forEach(function (p, idx) {
    var pt = d.parts[p.k] || { score: 0, full: 1 };
    var xx = px + idx * (pw + 20);
    var low = (p.k === d.lowKey);
    c.fillStyle = '#FBF6EC'; _rr(c, xx, py, pw, ph, 16); c.fill();
    c.strokeStyle = '#DCCDB2'; c.lineWidth = 2; c.stroke();
    if (low) {
      c.fillStyle = '#F6E9D9'; _rr(c, xx + pw / 2 - 56, py - 16, 112, 32, 16); c.fill();
      c.strokeStyle = '#D9B79A'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#B23A2E'; c.font = '700 19px ' + PSAN; c.textAlign = 'center'; c.fillText('失分最多', xx + pw / 2, py + 7);
    }
    c.textAlign = 'center';
    c.fillStyle = '#7A6E60'; c.font = '23px ' + PSAN; c.fillText(p.n, xx + pw / 2, py + 54);
    var sTxt = String(pt.score), fTxt = ' / ' + pt.full;
    var pfs = sTxt.length > 2 ? 42 : 56;
    c.fillStyle = low ? '#B23A2E' : '#1F1C18'; c.font = '900 ' + pfs + 'px ' + PSER; var w1 = c.measureText(sTxt).width;
    c.font = '700 24px ' + PSER; var w2 = c.measureText(fTxt).width;
    var tx = xx + pw / 2 - (w1 + w2) / 2;
    c.textAlign = 'left'; c.fillStyle = low ? '#B23A2E' : '#1F1C18'; c.font = '900 ' + pfs + 'px ' + PSER; c.fillText(sTxt, tx, py + 118);
    c.fillStyle = '#8B8071'; c.font = '700 24px ' + PSER; c.fillText(fTxt, tx + w1, py + 118);
    c.fillStyle = '#E7DCC7'; _rr(c, xx + 20, py + 136, pw - 40, 9, 5); c.fill();
    c.fillStyle = low ? '#B23A2E' : '#B08A4A';
    var ratio = Math.max(0, Math.min(1, pt.score / pt.full));
    if (ratio > 0) { _rr(c, xx + 20, py + 136, Math.max(9, (pw - 40) * ratio), 9, 5); c.fill(); }
  });

  /* 7 评语 */
  var ny = 1174, nh = 132;
  c.fillStyle = '#FBF6EC'; _rr(c, 84, ny, W - 168, nh, 12); c.fill();
  c.strokeStyle = '#DCCDB2'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#B23A2E'; _rr(c, 84, ny, 12, nh, 6); c.fill();
  c.fillStyle = '#B23A2E'; c.beginPath(); c.arc(152, ny + nh / 2, 34, 0, 6.284); c.fill();
  c.fillStyle = '#F7E6C2'; c.font = '900 34px ' + PSER; c.textAlign = 'center'; c.fillText('评', 152, ny + nh / 2 + 12);
  c.textAlign = 'left'; c.fillStyle = '#3A2F26'; c.font = '29px ' + PSAN;
  _wrap(c, d.comment || '', 206, ny + 46, W - 168 - 150, 40, 2);
  c.fillStyle = '#8C8172'; c.font = '22px ' + PSAN;
  c.fillText(d.subComment || '', 206, ny + nh - 16);

  /* 8 书院修行条 */
  var cy = 1324, ch = 150;
  c.fillStyle = '#F8F1E3'; _rr(c, 84, cy, W - 168, ch, 14); c.fill();
  c.strokeStyle = '#DCCDB2'; c.lineWidth = 2; c.stroke();
  var cw = (W - 168) / 3;
  c.strokeStyle = '#DCCDB2'; c.setLineDash([6, 6]);
  c.beginPath(); c.moveTo(84 + cw, cy + 16); c.lineTo(84 + cw, cy + ch - 16); c.stroke();
  c.beginPath(); c.moveTo(84 + 2 * cw, cy + 16); c.lineTo(84 + 2 * cw, cy + ch - 16); c.stroke();
  c.setLineDash([]);
  c.textAlign = 'center';
  c.fillStyle = '#8C8172'; c.font = '22px ' + PSAN; c.fillText('书院称号', 84 + cw / 2, cy + 42);
  c.fillStyle = '#B23A2E'; c.font = '900 42px ' + PSER; c.fillText((d.title || '童生').split('').join(' '), 84 + cw / 2, cy + 100);
  c.fillStyle = '#8C8172'; c.font = '22px ' + PSAN; c.fillText('学 识', 84 + cw * 1.5, cy + 42);
  c.fillStyle = '#B08A4A'; c.font = '900 46px ' + PSER; c.fillText(String(d.knowledge), 84 + cw * 1.5, cy + 102);
  c.fillStyle = '#8C8172'; c.font = '22px ' + PSAN; c.fillText('点 灯', 84 + cw * 2.5, cy + 40);
  c.fillStyle = '#3A2F26'; c.font = '900 42px ' + PSER;
  var lt = String(d.lit), lw = c.measureText(lt).width;
  c.fillText(lt, 84 + cw * 2.5 - 40, cy + 92);
  c.fillStyle = '#8C8172'; c.font = '22px ' + PSAN; c.textAlign = 'left';
  c.fillText('/ 18 盏', 84 + cw * 2.5 - 40 + lw + 8, cy + 92);
  /* 小灯笼 18 盏（两排 9） */
  for (i = 0; i < 18; i++) {
    var row = Math.floor(i / 9), col = i % 9;
    var lx = 84 + cw * 2 + 34 + col * 19, ly = cy + 112 + row * 16;
    var st = (d.lamps || [])[i] || 0;
    c.fillStyle = st === 2 ? '#D4A554' : (st === 1 ? '#C2483A' : '#E3D4BA');
    c.beginPath(); c.ellipse(lx, ly, 5.5, 7, 0, 0, 6.284); c.fill();
  }

  /* 9 页脚 */
  var fy = 1502;
  c.strokeStyle = '#C9B48C'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(84, fy); c.lineTo(W / 2 - 150, fy); c.stroke();
  c.beginPath(); c.moveTo(W / 2 + 150, fy); c.lineTo(W - 84, fy); c.stroke();
  c.fillStyle = '#B23A2E'; c.font = '700 26px ' + PSER; c.textAlign = 'center';
  c.save(); c.translate(W / 2, fy + 9);
  var ft = '新思想政考通';
  for (i = 0; i < ft.length; i++) c.fillText(ft[i], -ft.length * 15 + i * 30 + 15, 0);
  c.restore();
  c.fillStyle = '#3A2F26'; c.font = '700 38px ' + PSER;
  c.fillText('把考点刷熟，一次及第', W / 2, fy + 72);
  c.fillStyle = '#948A7B'; c.font = '21px ' + PSAN;
  c.fillText('成绩为自测参考，不代表正式考试成绩 · 解析为参考要点，以教材为准', W / 2, fy + 114);
}

/* 由模考成绩构造海报数据 */
function posterData(rec) {
  var parts = rec.parts || {};
  var lowKey = null, lowLoss = 0;
  ['single', 'multi', 'judge', 'essay'].forEach(function (k) {
    var p = parts[k] || { score: 0, full: 0 };
    var loss = p.full - p.score;
    if (loss > lowLoss) { lowLoss = loss; lowKey = k; }
  });
  var nameMap = { single: '单选', multi: '多选', judge: '判断', essay: '简答' };
  var comment;
  if (rec.passed) {
    comment = '客观题整体扎实' + (lowKey && lowKey !== 'essay' ? '，' + nameMap[lowKey] + '还能再提 ' + fmtScore(lowLoss) + ' 分' : '') + '；简答 ' + (parts.essay ? parts.essay.score : 0) + ' / 30，按要点分点作答已上路。';
    if (rec.score >= 85) comment = '卷面很稳！' + (lowKey && lowLoss ? nameMap[lowKey] + '还差 ' + fmtScore(lowLoss) + ' 分就满分' : '各部分几乎无短板') + '；简答 ' + (parts.essay ? parts.essay.score : 0) + ' / 30。';
  } else {
    comment = '离及格线还差 ' + fmtScore(60 - rec.score) + ' 分' + (lowKey ? '，' + nameMap[lowKey] + '失分最多（丢 ' + lowLoss + ' 分）' : '') + '；先把错题本清一轮，再战一次。';
  }
  var lamps = [];
  CHS.forEach(function (c2) { var l = lampOf(c2.id); lamps.push(l === 'gold' ? 2 : (l === 'lit' ? 1 : 0)); });
  var lit = lamps.filter(function (v) { return v > 0; }).length;
  var dt = new Date(rec.ts);
  var mm = Math.round((rec.usedSec || 0) / 60), ss = Math.round((rec.usedSec || 0) % 60);
  return {
    score: rec.score, passed: !!rec.passed, parts: parts,
    dateText: dt.getFullYear() + '.' + pad2(dt.getMonth() + 1) + '.' + pad2(dt.getDate()),
    timeText: pad2(dt.getHours()) + ':' + pad2(dt.getMinutes()),
    examNo: rec.no || 1,
    durationText: mm + ' 分 ' + ss + ' 秒',
    knowledge: fmtKnow(ST.knowledge), title: titleName(ST.knowledge), lit: lit, lamps: lamps,
    lowKey: lowKey, comment: comment,
    subComment: '用时 ' + mm + ' 分 ' + ss + ' 秒 · 全卷 52 题 · 参考要点以教材为准'
  };
}
