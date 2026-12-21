/*
 * 书院音效引擎 ShuSound
 * 全部音色由 Web Audio 实时合成，不含任何音频文件：零体积、离线可用。
 * 基调：D 宫五声音阶（D E F# A B），音色取钟、磬、筝、鼓、木鱼、纸、水滴。
 * 立体感：StereoPanner 左右定位 + 自生成短混响（厅堂感）。
 * 用法：ShuSound.play('correct')；ShuSound.chain([['select',0],['correct',.25]])。
 */
(function (global) {
  'use strict';

  var AC = global.AudioContext || global.webkitAudioContext;
  var ctx = null, master = null, conv = null, wetGain = null, noiseBuf = null;
  var enabled = true, volume = 0.85;
  var pending = [], pumpTimer = null, pumpTries = 0;
  var stats = { plays: 0, last: '', err: '' };

  /* ---------- 音高（D 宫五声） ---------- */
  var N = {
    D3: 146.83, F3s: 185.00, A3: 220.00, B3: 246.94,
    D4: 293.66, E4: 329.63, F4s: 369.99, A4: 440.00, B4: 493.88,
    D5: 587.33, E5: 659.25, F5s: 739.99, A5: 880.00, B5: 987.77,
    D6: 1174.66, E6: 1318.51, F6s: 1479.98, A6: 1760.00
  };

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* ---------- 基础设施 ---------- */
  function impulse(seconds, decay) {
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch), prev = 0;
      for (var i = 0; i < len; i++) {
        var e = Math.pow(1 - i / len, decay);
        var n = (Math.random() * 2 - 1) * e;
        prev = n * 0.5 + prev * 0.5;      /* 一阶低通：让混响尾巴偏暖、不刺 */
        d[i] = prev * 0.55;
      }
    }
    return buf;
  }

  /* 不在这里创建 AudioContext：浏览器要求首次发声必须发生在用户手势里，
     所以在 unlock()/play() 被点击触发时才 build()。 */
  function build() {
    if (ctx) return ctx;
    if (!AC) { stats.err = 'no-webaudio'; return null; }
    try { ctx = new AC({ latencyHint: 'interactive' }); }
    catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; stats.err = 'create:' + e2; return null; } }
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.22;
    master = ctx.createGain(); master.gain.value = volume;
    master.connect(comp); comp.connect(ctx.destination);

    conv = ctx.createConvolver(); conv.buffer = impulse(1.8, 2.9);
    wetGain = ctx.createGain(); wetGain.gain.value = 0.85;
    conv.connect(wetGain); wetGain.connect(master);

    var len = Math.floor(ctx.sampleRate * 1.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    try { ctx.onstatechange = function () { if (ctx.state === 'running') flush(); }; } catch (e) {}
    return ctx;
  }

  /* 音频上下文被自动播放策略暂停时，排队等它 running 再排音；
     每次用户点击都会再试一次 resume()，一旦恢复立即把排队的音效播出去。 */
  function flush() {
    if (!ctx || ctx.state !== 'running' || !pending.length) return;
    var q = pending; pending = [];
    var now = ctx.currentTime;
    for (var i = 0; i < q.length; i++) {
      try { q[i](now); stats.plays++; } catch (e) { stats.err = 'sched:' + e; }
    }
  }
  function pump() {
    if (!ctx) return;
    if (ctx.state === 'running') { flush(); return; }
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      try {
        var p = ctx.resume();
        if (p && p.then) p.then(flush, function (e) { stats.err = 'resume:' + (e && e.message || e); });
      } catch (e) { stats.err = 'resume:' + e; }
    }
    if (pumpTimer) return;
    pumpTries = 0;
    pumpTimer = setInterval(function () {
      if (!ctx) { clearInterval(pumpTimer); pumpTimer = null; return; }
      if (ctx.state === 'running') { clearInterval(pumpTimer); pumpTimer = null; flush(); }
      else if (++pumpTries > 200) { clearInterval(pumpTimer); pumpTimer = null; pending = []; stats.err = 'stuck:' + ctx.state; }
    }, 50);
  }
  /* 在用户手势里调用：构建 + 唤醒，返回上下文是否已在运行 */
  function unlock() {
    var c = build(); if (!c) return false;
    pump();
    return c.state === 'running';
  }

  /* 输出路由：声像 + 混响发送，返回汇入节点 */
  function out(pan, wet) {
    var o;
    if (ctx.createStereoPanner) {
      o = ctx.createStereoPanner();
      o.pan.value = clamp(pan || 0, -1, 1);
    } else {
      o = ctx.createGain();
    }
    o.connect(master);
    if (wet > 0) {
      var s = ctx.createGain(); s.gain.value = wet;
      o.connect(s); s.connect(conv);
    }
    return o;
  }

  function noiseSrc(t, dur) {
    var n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    n.start(t, Math.random() * 0.7, dur + 0.03);
    return n;
  }

  /* ---------- 基础音色 ---------- */

  /* 钟磬：正弦分音叠加，非谐波泛音，余韵长 */
  function bell(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.14 : opt.gain;
    var dur = opt.dur || 1.2;
    var o = out(opt.pan, opt.wet == null ? 0.32 : opt.wet);
    var parts = [[1, 1, 1], [2.0, 0.4, 0.62], [2.76, 0.2, 0.45], [5.4, 0.08, 0.28]];
    for (var i = 0; i < parts.length; i++) {
      var r = parts[i][0], a = parts[i][1], dk = parts[i][2];
      var osc = ctx.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(f * r, t);
      if (i === 1) osc.detune.setValueAtTime(4, t);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(gain * a, 0.0002), t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * dk);
      osc.connect(g); g.connect(o);
      osc.start(t); osc.stop(t + dur * dk + 0.05);
    }
    return dur;
  }

  /* 筝/拨弦：三角波过扫低通 + 二次泛音，两段衰减 */
  function pluck(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.14 : opt.gain;
    var dur = opt.dur || 0.8;
    var o = out(opt.pan, opt.wet == null ? 0.25 : opt.wet);
    var osc = ctx.createOscillator(); osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, t);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(Math.min(f * 8, 9500), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.8, 500), t + dur * 0.45);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(Math.max(gain * 0.38, 0.0004), t + 0.085);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(lp); lp.connect(g); g.connect(o);
    osc.start(t); osc.stop(t + dur + 0.05);

    var osc2 = ctx.createOscillator(); osc2.type = 'sine';
    osc2.frequency.setValueAtTime(f * 2, t);
    var g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.0001, t);
    g2.gain.exponentialRampToValueAtTime(gain * 0.3, t + 0.005);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.55);
    osc2.connect(g2); g2.connect(o);
    osc2.start(t); osc2.stop(t + dur * 0.55 + 0.05);
    return dur;
  }

  /* 鼓/落印：下滑正弦 + 低频噪声鼓身 */
  function thud(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.26 : opt.gain;
    var dur = opt.dur || 0.28;
    var o = out(opt.pan, opt.wet == null ? 0.18 : opt.wet);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.8, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.72, t + dur * 0.55);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o);
    osc.start(t); osc.stop(t + dur + 0.04);

    var n = noiseSrc(t, dur * 0.5);
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t);
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(gain * 0.42, t + 0.005);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.45);
    n.connect(lp); lp.connect(ng); ng.connect(o);
    return dur;
  }

  /* 木鱼/轻点：短正弦 + 带通噪声咔嗒 */
  function wood(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.1 : opt.gain;
    var dur = opt.dur || 0.07;
    var o = out(opt.pan, opt.wet == null ? 0.1 : opt.wet);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.0025);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o);
    osc.start(t); osc.stop(t + dur + 0.03);

    var n = noiseSrc(t, dur * 0.7);
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.min(f * 2.6, 7000), t); bp.Q.value = 1.6;
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.exponentialRampToValueAtTime(gain * 0.5, t + 0.002);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.7);
    n.connect(bp); bp.connect(ng); ng.connect(o);
    return dur;
  }

  /* 纸/风：带通噪声扫频 */
  function swish(t, opt) {
    opt = opt || {};
    var dur = opt.dur || 0.3;
    var gain = opt.gain == null ? 0.16 : opt.gain;
    var f0 = opt.f0 || 800, f1 = opt.f1 || 2400, q = opt.q == null ? 1.1 : opt.q;
    var peak = opt.peak == null ? 0.38 : opt.peak;
    var o = out(opt.pan, opt.wet == null ? 0.2 : opt.wet);
    var n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
    var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t);
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * peak);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(bp); bp.connect(g); g.connect(o);
    n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.04);
    return dur;
  }

  /* 水滴（墨滴）：上扬短正弦，带一次小回弹 */
  function drop(t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.2 : opt.gain;
    var o = out(opt.pan, opt.wet == null ? 0.35 : opt.wet);
    function one(t0, f0, f1, d, gk) {
      var osc = ctx.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(f0, t0);
      osc.frequency.exponentialRampToValueAtTime(f1, t0 + d);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain * gk, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d * 1.8);
      osc.connect(g); g.connect(o);
      osc.start(t0); osc.stop(t0 + d * 1.8 + 0.03);
    }
    one(t, 430, 960, 0.085, 1);
    one(t + 0.085, 1300, 1750, 0.05, 0.3);
  }

  /* 锣：非谐和泛音群 + 轻微下滑音高 */
  function gong(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.18 : opt.gain;
    var dur = opt.dur || 2.2;
    var o = out(opt.pan, opt.wet == null ? 0.5 : opt.wet);
    var parts = [[1, 1, 1], [1.48, 0.42, 0.85], [2.02, 0.3, 0.72], [2.68, 0.18, 0.56], [3.36, 0.11, 0.42], [4.42, 0.06, 0.3]];
    for (var i = 0; i < parts.length; i++) {
      var r = parts[i][0], a = parts[i][1], dk = parts[i][2];
      var osc = ctx.createOscillator(); osc.type = 'sine';
      osc.frequency.setValueAtTime(f * r * 1.012, t);
      osc.frequency.exponentialRampToValueAtTime(f * r, t + 0.45);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * a, t + 0.01 + r * 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * dk);
      osc.connect(g); g.connect(o);
      osc.start(t); osc.stop(t + dur * dk + 0.06);
    }
    return dur;
  }

  /* 轻叹息垫音：带轻微揉弦下滑，用于未及格 */
  function pad(f, t, opt) {
    opt = opt || {};
    var gain = opt.gain == null ? 0.08 : opt.gain;
    var dur = opt.dur || 1.2;
    var o = out(opt.pan, opt.wet == null ? 0.35 : opt.wet);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 1.01, t);
    osc.frequency.linearRampToValueAtTime(f * 0.975, t + dur);
    var lfo = ctx.createOscillator(); lfo.frequency.value = 4.4;
    var lg = ctx.createGain(); lg.gain.value = f * 0.004;
    lfo.connect(lg); lg.connect(osc.frequency);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o);
    osc.start(t); lfo.start(t);
    osc.stop(t + dur + 0.05); lfo.stop(t + dur + 0.05);
  }

  /* ---------- 音效曲谱（每个函数在绝对时间 t 起播） ---------- */

  /* 轻点（通用按钮） */
  function rTap(t) { wood(1040, t, { gain: 0.19, dur: 0.045, wet: 0.04 }); }
  /* 返回 / 收起 */
  function rBack(t) { wood(560, t, { gain: 0.17, dur: 0.05, wet: 0.05 }); }
  /* 选中一个选项 */
  function rSelect(t) {
    wood(700, t, { gain: 0.24, dur: 0.06, wet: 0.08 });
    wood(1050, t + 0.014, { gain: 0.09, dur: 0.03, wet: 0.06 });
  }
  /* 答对：角→羽上行两音，亮而不吵 */
  function rCorrect(t) {
    pluck(N.E5, t, { gain: 0.15, pan: -0.14, dur: 0.55, wet: 0.24 });
    bell(N.A5, t + 0.09, { gain: 0.105, pan: 0.16, dur: 0.85, wet: 0.34 });
    bell(N.D6, t + 0.09, { gain: 0.032, pan: 0.28, dur: 0.5, wet: 0.4 });
  }
  /* 答错：低鼓 + 羽→徵下行两音，克制不刺耳 */
  function rWrong(t) {
    thud(148, t, { gain: 0.23, dur: 0.22, wet: 0.1 });
    pluck(N.B3, t + 0.02, { gain: 0.13, pan: -0.08, dur: 0.3, wet: 0.12 });
    pluck(N.A3, t + 0.15, { gain: 0.12, pan: 0.08, dur: 0.36, wet: 0.12 });
    swish(t + 0.02, { dur: 0.1, gain: 0.07, f0: 520, f1: 300, q: 0.9, wet: 0.06 });
  }
  /* 交卷：收笔一拂 + 磬 */
  function rFinish(t) {
    swish(t, { dur: 0.22, gain: 0.15, f0: 700, f1: 2600, q: 1.2, pan: -0.25, wet: 0.18, peak: 0.45 });
    bell(N.D5, t + 0.16, { gain: 0.10, pan: 0.12, dur: 1.0, wet: 0.36 });
    pluck(N.A4, t + 0.16, { gain: 0.09, pan: -0.1, dur: 0.7, wet: 0.22 });
  }
  /* 开考：钟鼓齐鸣 */
  function rStart(t) {
    gong(146.83, t, { gain: 0.14, dur: 1.7, wet: 0.4 });
    thud(92, t, { gain: 0.26, dur: 0.3, wet: 0.2 });
    pluck(N.D4, t + 0.04, { gain: 0.11, pan: -0.2, dur: 0.7, wet: 0.2 });
    pluck(N.A4, t + 0.14, { gain: 0.09, pan: 0.2, dur: 0.7, wet: 0.2 });
  }
  /* 及第（≥60 分）：锣起、筝音六连上行铺开、钟磬和弦、细碎金光 */
  function rJidi(t) {
    gong(146.83, t, { gain: 0.16, dur: 2.1, wet: 0.5 });
    var run = [[N.D4, -0.42, 0.0], [N.E4, -0.3, 0.075], [N.F4s, -0.16, 0.15], [N.A4, 0.0, 0.225], [N.B4, 0.15, 0.3], [N.D5, 0.3, 0.375]];
    for (var i = 0; i < run.length; i++) pluck(run[i][0], t + 0.02 + run[i][2], { gain: 0.125, pan: run[i][1], dur: 0.75, wet: 0.28 });
    bell(N.A5, t + 0.46, { gain: 0.12, pan: -0.18, dur: 1.6, wet: 0.45 });
    bell(N.D6, t + 0.5, { gain: 0.10, pan: 0.2, dur: 1.6, wet: 0.45 });
    bell(N.E6, t + 0.54, { gain: 0.05, pan: 0.34, dur: 1.2, wet: 0.5 });
    swish(t + 0.42, { dur: 1.1, gain: 0.1, f0: 3800, f1: 7000, q: 0.7, wet: 0.5, peak: 0.3 });
  }
  /* 金榜（≥85 分，可选加厚版）：双锣、八连上行、四音钟和弦 */
  function rHigh(t) {
    gong(146.83, t, { gain: 0.17, dur: 2.6, wet: 0.55 });
    gong(N.A3, t + 0.06, { gain: 0.10, dur: 2.2, wet: 0.55, pan: 0.15 });
    var run = [[N.D4, -0.45, 0.02], [N.E4, -0.34, 0.09], [N.F4s, -0.22, 0.16], [N.A4, -0.08, 0.23], [N.B4, 0.06, 0.3], [N.D5, 0.18, 0.37], [N.E5, 0.28, 0.44], [N.F5s, 0.36, 0.51]];
    for (var i = 0; i < run.length; i++) pluck(run[i][0], t + run[i][2], { gain: 0.12, pan: run[i][1], dur: 0.8, wet: 0.3 });
    bell(N.A5, t + 0.62, { gain: 0.12, pan: -0.25, dur: 1.9, wet: 0.5 });
    bell(N.D6, t + 0.66, { gain: 0.11, pan: 0.1, dur: 1.9, wet: 0.5 });
    bell(N.F6s, t + 0.7, { gain: 0.08, pan: 0.3, dur: 1.6, wet: 0.5 });
    bell(N.A6, t + 0.76, { gain: 0.04, pan: 0.4, dur: 1.2, wet: 0.55 });
    swish(t + 0.58, { dur: 1.5, gain: 0.12, f0: 3600, f1: 7600, q: 0.65, wet: 0.55, peak: 0.28 });
  }
  /* 待及第（<60 分）：三音下跌 + 轻叹息，低而不丧 */
  function rDaiji(t) {
    pluck(N.A3, t, { gain: 0.17, pan: -0.12, dur: 0.65, wet: 0.25 });
    pluck(N.F3s, t + 0.22, { gain: 0.15, pan: 0.0, dur: 0.7, wet: 0.25 });
    pluck(N.D3, t + 0.44, { gain: 0.16, pan: 0.12, dur: 0.95, wet: 0.3 });
    pad(N.D3, t + 0.42, { gain: 0.085, dur: 1.3, wet: 0.35 });
    thud(92, t + 0.46, { gain: 0.2, dur: 0.32, wet: 0.25 });
  }
  /* 点亮一盏灯：火苗“呼”一下 + 徵→角上行钟音 */
  function rLight(t) {
    swish(t, { dur: 0.18, gain: 0.13, f0: 560, f1: 2100, q: 1.1, pan: 0.08, wet: 0.15, peak: 0.6 });
    bell(N.A4, t + 0.04, { gain: 0.09, pan: -0.12, dur: 1.0, wet: 0.36 });
    bell(N.E5, t + 0.16, { gain: 0.105, pan: 0.16, dur: 1.25, wet: 0.42 });
  }
  /* 盖印 / 落章：厚实一声“咚” */
  function rStamp(t) {
    thud(118, t, { gain: 0.55, dur: 0.3, wet: 0.28 });
    wood(430, t, { gain: 0.2, dur: 0.06, wet: 0.12 });
    swish(t, { dur: 0.09, gain: 0.12, f0: 420, f1: 220, q: 0.8, wet: 0.1 });
  }
  /* 灰印（待及第）实体章落印：比朱印闷一点 */
  function rStampDull(t) {
    thud(86, t, { gain: 0.34, dur: 0.34, wet: 0.25 });
    wood(300, t, { gain: 0.1, dur: 0.07, wet: 0.1 });
  }
  /* 打卡：落章 + 两声小钟 */
  function rCheckin(t) {
    rStamp(t);
    bell(N.D5, t + 0.15, { gain: 0.085, pan: 0.14, dur: 0.85, wet: 0.38 });
    bell(N.A5, t + 0.25, { gain: 0.06, pan: -0.16, dur: 0.8, wet: 0.4 });
  }
  /* 文房四宝：笔（笔锋扫纸）、墨（滴墨）、纸（翻页）、砚（叩石），各得一声后接轻赏音 */
  function rBrush(t) {
    swish(t, { dur: 0.34, gain: 0.2, f0: 1100, f1: 2900, q: 1.3, pan: -0.16, wet: 0.2, peak: 0.5 });
    pluck(N.A4, t + 0.3, { gain: 0.11, pan: 0.1, dur: 0.7, wet: 0.3 });
    bell(N.D5, t + 0.36, { gain: 0.07, pan: 0.2, dur: 0.85, wet: 0.4 });
  }
  function rInk(t) {
    drop(t, { gain: 0.25, pan: -0.1, wet: 0.35 });
    thud(175, t + 0.02, { gain: 0.12, dur: 0.16, wet: 0.12 });
    bell(N.D5, t + 0.2, { gain: 0.09, pan: 0.15, dur: 1.0, wet: 0.42 });
    bell(N.A5, t + 0.3, { gain: 0.05, pan: -0.15, dur: 0.8, wet: 0.45 });
  }
  function rPaper(t) {
    swish(t, { dur: 0.2, gain: 0.19, f0: 1700, f1: 3100, q: 0.85, pan: 0.16, wet: 0.16, peak: 0.5 });
    swish(t + 0.16, { dur: 0.26, gain: 0.16, f0: 2700, f1: 1100, q: 0.85, pan: -0.12, wet: 0.16, peak: 0.28 });
    bell(N.E5, t + 0.36, { gain: 0.075, pan: 0.05, dur: 0.9, wet: 0.4 });
  }
  function rStone(t) {
    wood(345, t, { gain: 0.19, dur: 0.08, wet: 0.15 });
    thud(108, t + 0.03, { gain: 0.2, dur: 0.2, wet: 0.16 });
    wood(170, t + 0.05, { gain: 0.11, dur: 0.09, wet: 0.1 });
    bell(N.D5, t + 0.22, { gain: 0.08, pan: 0.1, dur: 0.95, wet: 0.42 });
  }
  /* 通用“获得”音：三声钟上行 + 细光 */
  function rTreasure(t) {
    pluck(N.D4, t, { gain: 0.09, pan: -0.2, dur: 0.6, wet: 0.25 });
    bell(N.D5, t + 0.02, { gain: 0.1, pan: -0.16, dur: 1.05, wet: 0.4 });
    bell(N.A5, t + 0.12, { gain: 0.09, pan: 0.16, dur: 1.15, wet: 0.42 });
    bell(N.D6, t + 0.22, { gain: 0.055, pan: 0.28, dur: 0.9, wet: 0.45 });
    swish(t + 0.06, { dur: 0.7, gain: 0.07, f0: 4200, f1: 7000, q: 0.7, wet: 0.45, peak: 0.4 });
  }
  /* 晋级称号：卷轴展开一拂 + 五连上行筝 + 锣 + 三音钟 + 金光 */
  function rLevelup(t) {
    swish(t, { dur: 0.5, gain: 0.18, f0: 480, f1: 2600, q: 0.8, wet: 0.35, peak: 0.4 });
    var run = [[N.D4, -0.4, 0.16], [N.A4, -0.22, 0.28], [N.D5, -0.05, 0.4], [N.E5, 0.12, 0.52], [N.A5, 0.3, 0.64]];
    for (var i = 0; i < run.length; i++) pluck(run[i][0], t + run[i][2], { gain: 0.115, pan: run[i][1], dur: 0.85, wet: 0.3 });
    gong(146.83, t + 0.8, { gain: 0.13, dur: 2.3, wet: 0.55 });
    bell(N.D6, t + 0.82, { gain: 0.1, pan: 0.15, dur: 1.9, wet: 0.5 });
    bell(N.F6s, t + 0.88, { gain: 0.07, pan: -0.2, dur: 1.6, wet: 0.5 });
    bell(N.A5, t + 0.94, { gain: 0.07, pan: 0.3, dur: 1.5, wet: 0.5 });
    swish(t + 0.82, { dur: 1.3, gain: 0.09, f0: 4000, f1: 7200, q: 0.7, wet: 0.55, peak: 0.3 });
  }
  /* 徽章解锁：四声钟快速上行 */
  function rBadge(t) {
    var ns = [[N.D5, -0.22, 0, 0.7, 0.1], [N.F5s, 0, 0.085, 0.75, 0.09], [N.A5, 0.18, 0.17, 0.8, 0.09], [N.D6, 0.3, 0.255, 1.05, 0.085]];
    for (var i = 0; i < ns.length; i++) bell(ns[i][0], t + ns[i][2], { gain: ns[i][4], pan: ns[i][1], dur: ns[i][3], wet: 0.42 });
    swish(t + 0.2, { dur: 0.6, gain: 0.06, f0: 4500, f1: 7000, q: 0.7, wet: 0.4, peak: 0.4 });
  }
  /* 掌握 / 移出错题本：轻快两音 */
  function rMastered(t) {
    pluck(N.A4, t, { gain: 0.11, pan: -0.12, dur: 0.55, wet: 0.26 });
    bell(N.D5, t + 0.1, { gain: 0.095, pan: 0.14, dur: 0.9, wet: 0.4 });
    bell(N.A5, t + 0.19, { gain: 0.045, pan: 0.24, dur: 0.7, wet: 0.42 });
  }
  /* 倒计时：普通秒 / 最后三秒 */
  function rTick(t) { wood(980, t, { gain: 0.15, dur: 0.04, wet: 0.03 }); }
  function rTickUrgent(t) { wood(1250, t, { gain: 0.21, dur: 0.045, wet: 0.04 }); }
  /* 激活成功：钟 + 四音钟 + 细光 */
  function rActivate(t) {
    gong(146.83, t, { gain: 0.13, dur: 2.0, wet: 0.5 });
    var ns = [[N.D5, 0, -0.2, 0.1], [N.A5, 0.1, 0.05, 0.09], [N.D6, 0.2, 0.2, 0.085], [N.F6s, 0.3, 0.32, 0.06]];
    for (var i = 0; i < ns.length; i++) bell(ns[i][0], t + ns[i][1], { gain: ns[i][3], pan: ns[i][2], dur: 1.5, wet: 0.45 });
    swish(t + 0.22, { dur: 1.0, gain: 0.08, f0: 4200, f1: 7200, q: 0.7, wet: 0.5, peak: 0.35 });
    pluck(N.D4, t + 0.05, { gain: 0.09, dur: 0.7, wet: 0.25 });
  }
  /* 设置开关：轻滑音 */
  function rToggleOn(t) {
    var o = out(0, 0.08);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t); osc.frequency.exponentialRampToValueAtTime(720, t + 0.08);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    osc.connect(g); g.connect(o); osc.start(t); osc.stop(t + 0.14);
  }
  function rToggleOff(t) {
    var o = out(0, 0.08);
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(680, t); osc.frequency.exponentialRampToValueAtTime(400, t + 0.09);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.19, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(g); g.connect(o); osc.start(t); osc.stop(t + 0.15);
  }

  var recipes = {
    tap: rTap, back: rBack, select: rSelect, correct: rCorrect, wrong: rWrong,
    finish: rFinish, start: rStart, jidi: rJidi, high: rHigh, daiji: rDaiji,
    light: rLight, stamp: rStamp, stampDull: rStampDull, checkin: rCheckin,
    brush: rBrush, ink: rInk, paper: rPaper, stone: rStone, treasure: rTreasure,
    levelup: rLevelup, badge: rBadge, mastered: rMastered,
    tick: rTick, tickUrgent: rTickUrgent, activate: rActivate,
    toggleOn: rToggleOn, toggleOff: rToggleOff
  };

  /* 把一次发声排进队列：上下文已运行就立刻排，被暂停就等恢复后排 */
  function enqueue(name, at, group) {
    if (!enabled) return false;
    if (!recipes[name] && !group) return false;
    var c = build();
    if (!c) return false;
    stats.last = name || 'chain';
    pending.push(function (now) {
      if (group) {
        for (var i = 0; i < group.length; i++) {
          var fn = recipes[group[i][0]];
          if (fn) fn(now + 0.05 + (group[i][1] || 0));
        }
      } else {
        recipes[name](now + 0.03 + (at || 0));
      }
    });
    pump();
    return true;
  }

  var api = {
    names: Object.keys(recipes),
    play: function (name, delay) { return enqueue(name, delay || 0, null); },
    /* 连播：[[名称, 相对起点秒], ...] */
    chain: function (list) {
      if (!list || !list.length) return false;
      return enqueue(null, 0, list);
    },
    setEnabled: function (b) { enabled = !!b; },
    isEnabled: function () { return enabled; },
    setVolume: function (v) {
      volume = clamp(typeof v === 'number' ? v : 0.85, 0, 1);
      if (master) {
        try { master.gain.setTargetAtTime(volume, ctx.currentTime, 0.03); }
        catch (e) { master.gain.value = volume; }
      }
    },
    unlock: unlock,
    state: function () { return ctx ? ctx.state : 'none'; },
    debug: function () {
      return {
        webaudio: !!AC,
        built: !!ctx,
        state: ctx ? ctx.state : 'none',
        time: ctx ? +ctx.currentTime.toFixed(2) : 0,
        sampleRate: ctx ? ctx.sampleRate : 0,
        enabled: enabled,
        volume: volume,
        pending: pending.length,
        plays: stats.plays,
        last: stats.last,
        err: stats.err
      };
    }
  };

  /* 全局手势兜底：任何点击/触摸/按键都尝试唤醒音频（页面不必自己监听） */
  if (global.addEventListener) {
    var auto = function () { if (enabled || ctx) unlock(); };
    try {
      global.addEventListener('pointerdown', auto, true);
      global.addEventListener('touchstart', auto, { capture: true, passive: true });
      global.addEventListener('keydown', auto, true);
      global.addEventListener('click', auto, true);
    } catch (e) {}
  }

  global.ShuSound = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
