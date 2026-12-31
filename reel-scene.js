/* موتور انیمیشن ریلز «ساده کردن کسر به روش تجزیه» — تم روشن، هم‌خانواده‌ی ریلزهای قبلی */
window.REEL = (function () {
  var W = 1080, H = 1920, CX = 540, DURATION = 46.0;
  var FONT = "'Vazirmatn','Geeza Pro',system-ui,Tahoma,sans-serif";

  var g = null;

  var C = {
    bg: '#F5F7FD',
    ink: '#131A3B',
    sub: '#5B6388',
    line: '#DDE3F3',
    violet: '#5B3DF5',
    violetSoft: '#ECE8FF',
    yellow: '#FFC53D',
    yellowSoft: '#FFF3D1',
    teal: '#0E9F6E',
    tealSoft: '#DCF7EC',
    red: '#E0444B',
    redSoft: '#FFECEC',
    white: '#FFFFFF'
  };

  // رنگ هر عامل اول: ۲ آبی، ۳ بنفش، ۵ سبز، ۷ نارنجی
  var P = {
    '\u06F2': { fg: '#2563EB', bg: '#E4EDFF' },
    '\u06F3': { fg: '#5B3DF5', bg: '#ECE8FF' },
    '\u06F5': { fg: '#0E9F6E', bg: '#DCF7EC' },
    '\u06F7': { fg: '#B45309', bg: '#FFF1D6' }
  };

  // تجزیه‌ی همان عددها که در صحنه‌ها نوشته می‌شوند
  var NUM1 = ['\u06F2', '\u06F2', '\u06F3'];            // ۱۲ = ۲ × ۲ × ۳
  var DEN1 = ['\u06F2', '\u06F3', '\u06F5'];            // ۳۰ = ۲ × ۳ × ۵
  var NUM2 = ['\u06F2', '\u06F3', '\u06F3'];            // ۱۸ = ۲ × ۳ × ۳
  var DEN2 = ['\u06F2', '\u06F2', '\u06F2', '\u06F3'];  // ۲۴ = ۲ × ۲ × ۲ × ۳

  // ---------- helpers ----------
  function rr(x0, y0, w, h, r) {
    r = Math.min(r, h / 2, w / 2);
    g.beginPath();
    g.moveTo(x0 + r, y0);
    g.arcTo(x0 + w, y0, x0 + w, y0 + h, r);
    g.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
    g.arcTo(x0, y0 + h, x0, y0, r);
    g.arcTo(x0, y0, x0 + w, y0, r);
    g.closePath();
  }
  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function ea(t, s, d) { return 1 - Math.pow(1 - clamp01((t - s) / d), 3); }
  function bk(t, s, d) {
    var p = clamp01((t - s) / d), c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
  }
  function fit(text, maxW, size, weight, min) {
    var s = size; min = min || 20;
    if (!maxW) return s;
    while (s > min) {
      g.font = weight + ' ' + s + 'px ' + FONT;
      if (g.measureText(text).width <= maxW) break;
      s -= 2;
    }
    return s;
  }
  function T(str, x, y, size, weight, color, alpha, scale, align, dir) {
    if (alpha <= 0.002) return;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);
    g.scale(scale || 1, scale || 1);
    g.font = weight + ' ' + size + 'px ' + FONT;
    g.textAlign = align || 'center';
    if (dir) g.direction = dir;
    g.fillStyle = color;
    g.fillText(str, 0, 0);
    g.restore();
  }
  function pill(cx, cy, str, size, weight, fg, bg, border, alpha, scale) {
    if (alpha <= 0.002) return;
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(scale || 1, scale || 1);
    var s = size;
    g.font = weight + ' ' + s + 'px ' + FONT;
    while (s > 22 && g.measureText(str).width + s * 1.5 > 960) {
      s -= 2;
      g.font = weight + ' ' + s + 'px ' + FONT;
    }
    var w = g.measureText(str).width + s * 1.5, h = s * 1.95;
    if (bg) { g.fillStyle = bg; rr(-w / 2, -h / 2, w, h, h / 2); g.fill(); }
    if (border) { g.strokeStyle = border; g.lineWidth = 3; rr(-w / 2, -h / 2, w, h, h / 2); g.stroke(); }
    g.fillStyle = fg;
    g.textAlign = 'center';
    g.fillText(str, 0, s * 0.06);
    g.restore();
  }
  function blob(x, y, r, color) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function softShadow(on) {
    if (on) {
      g.shadowColor = 'rgba(28,36,84,.10)';
      g.shadowBlur = 34;
      g.shadowOffsetY = 14;
    } else {
      g.shadowColor = 'transparent';
      g.shadowBlur = 0;
      g.shadowOffsetY = 0;
    }
  }

  // عبارت‌های ریاضی را تکه‌تکه و از چپ به راست می‌چیند تا جهت‌نمایی مرورگر ترتیبشان را به هم نریزد
  function pieces(cx, cy, parts, size, weight, color, alpha, gap) {
    if (alpha <= 0.002) return;
    gap = gap == null ? size * 0.32 : gap;
    var i, w = [], total = 0;
    for (i = 0; i < parts.length; i++) {
      g.font = weight + ' ' + ((parts[i].s || size)) + 'px ' + FONT;
      w[i] = g.measureText(parts[i].t).width;
      total += w[i];
    }
    total += gap * (parts.length - 1);
    var x = cx - total / 2;
    g.save();
    g.globalAlpha = alpha;
    g.direction = 'ltr';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    for (i = 0; i < parts.length; i++) {
      g.font = weight + ' ' + ((parts[i].s || size)) + 'px ' + FONT;
      g.fillStyle = parts[i].c || color;
      g.fillText(parts[i].t, x, cy);
      x += w[i] + gap;
    }
    g.restore();
  }
  function P2(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) out.push({ t: list[i] });
    return out;
  }

  // کسر ایستاده (صورت روی خط، مخرج زیر خط)
  function fraction(cx, cy, num, den, size, alpha, scale, color) {
    if (alpha <= 0.002) return;
    color = color || C.ink;
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(scale || 1, scale || 1);
    g.font = '900 ' + size + 'px ' + FONT;
    g.textAlign = 'center';
    g.fillStyle = color;
    g.fillText(num, 0, -size * 0.66);
    g.fillText(den, 0, size * 0.66);
    g.strokeStyle = color;
    g.lineWidth = Math.max(8, size * 0.075);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-size * 1.12, 0);
    g.lineTo(size * 1.12, 0);
    g.stroke();
    g.restore();
  }

  function checkBadge(cx, cy, r, alpha, scale) {
    if (alpha <= 0.002) return;
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(scale || 1, scale || 1);
    g.fillStyle = C.teal;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = C.white;
    g.lineWidth = r * 0.24;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-r * 0.42, r * 0.02);
    g.lineTo(-r * 0.10, r * 0.34);
    g.lineTo(r * 0.44, -r * 0.30);
    g.stroke();
    g.restore();
  }

  // ---------- پس‌زمینه ----------
  function drawBg(t) {
    g.fillStyle = C.bg;
    g.fillRect(0, 0, W, H);

    g.save();
    g.strokeStyle = C.line;
    g.lineWidth = 2;
    g.globalAlpha = 0.7;
    for (var i = 1; i < 16; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(W, i * 128); g.stroke(); }
    for (var j = 1; j < 9; j++) { g.beginPath(); g.moveTo(j * 128, 0); g.lineTo(j * 128, H); g.stroke(); }
    g.restore();

    blob(140 + 30 * Math.sin(t * 0.35), 260 + 20 * Math.cos(t * 0.3), 560, 'rgba(91,61,245,.12)');
    blob(960 + 26 * Math.sin(t * 0.28 + 1), 1520 + 24 * Math.cos(t * 0.32), 640, 'rgba(255,197,61,.26)');
    blob(180 + 22 * Math.sin(t * 0.3 + 2), 1760, 520, 'rgba(14,159,110,.13)');

    // نشانه‌های ریاضی شناور، خیلی کم‌رنگ
    var syms = ['\u00F7', '\u00D7', '+', '\u2212', '\u00F7', '\u00D7'];
    var pos = [[140, 470], [940, 690], [120, 1210], [955, 1170], [150, 1610], [930, 1640]];
    g.save();
    g.font = '900 96px ' + FONT;
    g.textAlign = 'center';
    g.fillStyle = C.violet;
    for (var m = 0; m < syms.length; m++) {
      g.globalAlpha = 0.07;
      g.fillText(
        syms[m],
        pos[m][0] + 10 * Math.cos(t * 0.45 + m),
        pos[m][1] + 16 * Math.sin(t * 0.6 + m * 1.7)
      );
    }
    g.restore();
  }

  function drawProgress(t) {
    var p = clamp01(t / DURATION);
    g.save();
    g.fillStyle = 'rgba(19,26,59,.10)';
    rr(90, 78, 900, 10, 5);
    g.fill();
    g.fillStyle = C.violet;
    rr(90, 78, Math.max(12, 900 * p), 10, 5);
    g.fill();
    g.restore();
  }

  function brandPill(alpha) {
    pill(CX, 230, 'آموزش تخصصی ریاضی', 42, 800, C.ink, C.white, C.line, alpha, 1);
  }
  function handlePill(alpha) {
    pill(CX, 1730, '\u200E@teacher_riaze', 46, 800, C.sub, C.white, C.line, alpha, 1);
  }

  // ---------- صحنه ۱: قلاب ----------
  function sceneHook(t) {
    var k = ea(t, 0.15, 0.45) * (1 - ea(t, 3.65, 0.4));
    if (k <= 0.002) return;

    var title = 'ساده کردن کسر';
    var s = fit(title, 900, 126, 900);
    T(title, CX, 610, s, 900, C.ink, ea(t, 0.2, 0.45) * k, 0.88 + 0.12 * bk(t, 0.2, 0.55));

    pill(CX, 790, 'به روش تجزیه', 96, 900, C.ink, C.yellow, null,
      ea(t, 0.9, 0.42) * k, 0.82 + 0.18 * bk(t, 0.9, 0.5));

    T('ریاضی پایه هفتم', CX, 950, 52, 800, C.sub, ea(t, 1.55, 0.45) * k, 1);

    var ca = ea(t, 2.05, 0.45) * k;
    if (ca > 0.002) {
      g.save();
      g.globalAlpha = ca;
      softShadow(true);
      g.fillStyle = C.white;
      rr(150, 1050, 780, 480, 48);
      g.fill();
      softShadow(false);
      g.strokeStyle = C.line;
      g.lineWidth = 3;
      rr(150, 1050, 780, 480, 48);
      g.stroke();
      g.restore();

      fraction(540, 1290, '\u06F1\u06F2', '\u06F3\u06F0', 150, ca, 0.86 + 0.14 * bk(t, 2.05, 0.5));
    }

    pill(CX, 1596, '\u06F1\u06F2/\u06F3\u06F0 را چطور ساده کنیم؟', 46, 800, C.violet, C.violetSoft, null,
      ea(t, 2.75, 0.45) * k, 0.94 + 0.06 * bk(t, 2.75, 0.5));
  }

  // ---------- صحنه ۲: نقشه‌ی سه قدم ----------
  function sceneSteps(t) {
    var k = ea(t, 4.15, 0.45) * (1 - ea(t, 7.72, 0.4));
    if (k <= 0.002) return;

    pill(CX, 430, 'نقشه‌ی کار: ۳ قدم', 68, 900, C.ink, C.yellow, null,
      ea(t, 4.25, 0.42) * k, 0.86 + 0.14 * bk(t, 4.25, 0.5));

    var rows = [
      { n: '\u06F1', txt: 'صورت و مخرج را تجزیه کن', col: C.violet, soft: C.violetSoft },
      { n: '\u06F2', txt: 'عامل‌های مشترک را خط بزن', col: C.red, soft: C.redSoft },
      { n: '\u06F3', txt: 'باقی‌مانده‌ها را بنویس', col: C.teal, soft: C.tealSoft }
    ];

    for (var i = 0; i < rows.length; i++) {
      var st = 4.8 + i * 0.5;
      var a = ea(t, st, 0.4) * k;
      if (a <= 0.002) continue;
      var y = 600 + i * 210;
      var slide = (1 - bk(t, st, 0.55)) * 460;
      g.save();
      g.globalAlpha = a;
      g.translate(-slide, 0);

      softShadow(true);
      g.fillStyle = C.white;
      rr(110, y, 860, 168, 44);
      g.fill();
      softShadow(false);
      g.strokeStyle = C.line;
      g.lineWidth = 3;
      rr(110, y, 860, 168, 44);
      g.stroke();

      g.fillStyle = rows[i].soft;
      g.beginPath();
      g.arc(882, y + 84, 56, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = rows[i].col;
      g.font = '900 62px ' + FONT;
      g.textAlign = 'center';
      g.fillText(rows[i].n, 882, y + 88);

      var fs = fit(rows[i].txt, 620, 52, 800, 34);
      T(rows[i].txt, 786, y + 86, fs, 800, C.ink, 1, 1, 'right');
      g.restore();
    }

    pill(CX, 1340, 'مثال: \u06F1\u06F2/\u06F3\u06F0', 60, 900, C.ink, C.white, C.line,
      ea(t, 6.35, 0.45) * k, 0.9 + 0.1 * bk(t, 6.35, 0.5));
  }

  // ---------- هندسه و کارت عامل‌ها ----------
  function rowGeom(n) {
    var gap = 26, maxW = 704;
    var w = Math.min(152, (maxW - (n - 1) * gap) / n);
    var total = n * w + (n - 1) * gap;
    var xs = [];
    for (var i = 0; i < n; i++) xs.push(CX - total / 2 + i * (w + gap) + w / 2);
    return { w: w, xs: xs };
  }

  function chip(cx, cy, w, label, o) {
    var a = o.alpha, s = o.scale;
    if (a <= 0.002) return;
    var col = P[label] || { fg: C.violet, bg: C.violetSoft };

    g.save();
    g.globalAlpha = a;
    g.translate(cx, cy);
    g.scale(s, s);

    g.save();
    g.shadowColor = 'rgba(28,36,84,.16)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    g.fillStyle = col.bg;
    rr(-w / 2, -w / 2, w, w, w * 0.3);
    g.fill();
    g.restore();

    g.strokeStyle = col.fg;
    g.lineWidth = 4;
    g.globalAlpha = a * 0.28;
    rr(-w / 2, -w / 2, w, w, w * 0.3);
    g.stroke();
    g.globalAlpha = a;

    g.fillStyle = col.fg;
    g.font = '900 ' + Math.round(w * 0.56) + 'px ' + FONT;
    g.textAlign = 'center';
    g.fillText(label, 0, w * 0.06);

    if (o.ringA > 0.002) {
      g.save();
      g.globalAlpha = a * o.ringA;
      g.strokeStyle = o.ringCol;
      g.lineWidth = 9;
      rr(-w / 2 - 16, -w / 2 - 16, w + 32, w + 32, w * 0.34);
      g.stroke();
      g.restore();
    }

    if (o.strike > 0.002) {
      var p = clamp01(o.strike);
      g.strokeStyle = C.red;
      g.lineWidth = 13;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(-w / 2 - 18, w / 2 + 6);
      g.lineTo(-w / 2 - 18 + (w + 36) * p, w / 2 + 6 - (w + 12) * p);
      g.stroke();
    }
    g.restore();
  }

  function drawRow(labels, geom, y, o, t, k) {
    var leftAt = o.leftAt == null ? 18.85 : o.leftAt;
    for (var i = 0; i < labels.length; i++) {
      var ap = o.appear[i];
      var a = ea(t, ap, 0.35);
      if (a <= 0.002) continue;

      var isLeft = !!o.left[i];
      var alpha = a * k;
      var sc = 0.68 + 0.32 * bk(t, ap, 0.52);
      if (isLeft) sc += 0.14 * bk(t, leftAt, 0.5);

      var ringA = 0, ringCol = C.yellow;
      if (o.strike[i] != null) {
        ringA = ea(t, o.strike[i] - 0.6, 0.3) * (1 - ea(t, o.strike[i] + 0.5, 0.3));
      }
      if (isLeft && t > leftAt - 0.06) {
        ringA = ea(t, leftAt, 0.35);
        ringCol = C.teal;
      }
      ringA *= 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(t * 8));

      var dim = o.strike[i] != null ? ea(t, o.strike[i] + 0.35, 0.3) : 0;
      alpha *= 1 - 0.6 * dim;

      var stp = o.strike[i] != null ? clamp01((t - o.strike[i]) / 0.35) : 0;

      chip(geom.xs[i], y, geom.w, labels[i], {
        alpha: alpha, scale: sc, ringA: ringA, ringCol: ringCol, strike: stp
      });
    }
  }

  // ---------- صحنه ۳ و ۴: تجزیه، بعد خط زدن ----------
  function sceneFactor(t) {
    var k = ea(t, 8.2, 0.45) * (1 - ea(t, 20.55, 0.4));
    if (k <= 0.002) return;

    var t1 = ea(t, 8.35, 0.4) * (1 - ea(t, 14.3, 0.3));
    var t2 = ea(t, 14.45, 0.4) * (1 - ea(t, 20.5, 0.35));
    pill(CX, 392, 'قدم ۱: تجزیه کن', 64, 900, C.ink, C.white, C.line, t1 * k, 1);
    pill(CX, 392, 'قدم ۲: خط زدن عامل‌های مشترک', 52, 900, C.ink, C.yellow, null, t2 * k, 1);

    var fs1 = fit('۱۲ و ۳۰ را به ضرب عامل‌های اول بنویس', 940, 44, 700);
    T('۱۲ و ۳۰ را به ضرب عامل‌های اول بنویس', CX, 490, fs1, 700, C.sub,
      ea(t, 8.9, 0.4) * (1 - ea(t, 14.2, 0.3)) * k, 1);

    var fs2 = fit('عامل‌های مشترک را در صورت و مخرج پیدا کن', 940, 44, 700);
    T('عامل‌های مشترک را در صورت و مخرج پیدا کن', CX, 490, fs2, 700, C.sub,
      ea(t, 14.9, 0.4) * (1 - ea(t, 20.5, 0.3)) * k, 1);

    // خط کسر
    var lg = ea(t, 8.7, 0.4);
    if (lg > 0.002) {
      g.save();
      g.globalAlpha = k;
      g.strokeStyle = C.ink;
      g.lineWidth = 12;
      g.lineCap = 'round';
      var hw = 250 * lg;
      g.beginPath();
      g.moveTo(CX - hw, 790);
      g.lineTo(CX + hw, 790);
      g.stroke();
      g.restore();
    }

    // عددهای پیش از تجزیه
    var n1 = ea(t, 8.6, 0.4) * (1 - ea(t, 9.62, 0.3));
    if (n1 > 0.002) T('\u06F1\u06F2', CX, 640, 160, 900, C.ink, n1 * k, 0.85 + 0.15 * bk(t, 8.6, 0.5));
    var n2 = ea(t, 10.3, 0.4) * (1 - ea(t, 11.32, 0.3));
    if (n2 > 0.002) T('\u06F3\u06F0', CX, 940, 160, 900, C.ink, n2 * k, 0.85 + 0.15 * bk(t, 10.3, 0.5));

    drawRow(NUM1, rowGeom(NUM1.length), 640, {
      appear: [9.68, 10.1, 10.52],
      strike: [16.3, null, 17.3],
      left: [false, true, false],
      leftAt: 18.85
    }, t, k);

    drawRow(DEN1, rowGeom(DEN1.length), 940, {
      appear: [11.38, 11.8, 12.22],
      strike: [16.75, 17.75, null],
      left: [false, false, true],
      leftAt: 18.85
    }, t, k);

    // زیرنویس‌های پایین
    pill(CX, 1130, 'هر دو عدد به عامل‌های اول تجزیه شد', 46, 800, C.teal, C.tealSoft, null,
      ea(t, 12.95, 0.4) * (1 - ea(t, 15.35, 0.3)) * k, 1);

    pill(CX, 1130, 'عامل‌های مشترک: ۲ و ۳', 50, 900, '#8A5A00', C.yellowSoft, null,
      ea(t, 15.5, 0.4) * (1 - ea(t, 18.55, 0.3)) * k, 0.92 + 0.08 * bk(t, 15.5, 0.5));

    pill(CX, 1130, '۲ و ۵ می‌مانند؛ کسر ساده شد', 48, 900, C.teal, C.tealSoft, null,
      ea(t, 18.85, 0.4) * (1 - ea(t, 20.5, 0.3)) * k, 0.92 + 0.08 * bk(t, 18.85, 0.5));
  }

  // ---------- صحنه ۵: نتیجه و راه میانبر ----------
  function sceneResult(t) {
    var k = ea(t, 21.35, 0.45) * (1 - ea(t, 28.45, 0.4));
    if (k <= 0.002) return;

    var ca = ea(t, 21.4, 0.4) * k;
    if (ca > 0.002) {
      g.save();
      g.globalAlpha = ca;
      softShadow(true);
      g.fillStyle = C.white;
      rr(120, 430, 840, 470, 48);
      g.fill();
      softShadow(false);
      g.strokeStyle = C.teal;
      g.lineWidth = 6;
      rr(120, 430, 840, 470, 48);
      g.stroke();
      g.restore();
    }

    var na = ea(t, 21.75, 0.42) * k;
    if (na > 0.002) T('\u06F2', 540, 540, 190, 900, C.ink, na, 0.86 + 0.14 * bk(t, 21.75, 0.5));

    var lg = ea(t, 21.6, 0.35);
    if (lg > 0.002) {
      g.save();
      g.globalAlpha = k;
      g.strokeStyle = C.ink;
      g.lineWidth = 12;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(540 - 190 * lg, 665);
      g.lineTo(540 + 190 * lg, 665);
      g.stroke();
      g.restore();
    }

    var da = ea(t, 22.0, 0.42) * k;
    if (da > 0.002) T('\u06F5', 540, 790, 190, 900, C.ink, da, 0.86 + 0.14 * bk(t, 22.0, 0.5));

    checkBadge(852, 520, 60, ea(t, 22.5, 0.4) * k, 0.6 + 0.4 * bk(t, 22.5, 0.5));

    pill(CX, 972, 'کسر ساده شد!', 56, 900, C.teal, C.tealSoft, null,
      ea(t, 22.9, 0.45) * k, 0.9 + 0.1 * bk(t, 22.9, 0.5));

    pieces(CX, 1082, P2(['۱۲', '/', '۳۰', '=', '۲', '/', '۵']), 78, 900, C.ink,
      ea(t, 23.5, 0.45) * k, 18);

    var sa = ea(t, 24.2, 0.45) * k;
    if (sa > 0.002) {
      var slide = (1 - bk(t, 24.2, 0.55)) * 300;
      g.save();
      g.globalAlpha = sa;
      g.translate(0, slide);
      softShadow(true);
      g.fillStyle = C.yellowSoft;
      rr(120, 1170, 840, 420, 44);
      g.fill();
      softShadow(false);
      g.strokeStyle = '#F3D486';
      g.lineWidth = 4;
      rr(120, 1170, 840, 420, 44);
      g.stroke();

      T('راه میانبر', CX, 1232, 46, 900, '#8A5A00', 1, 1);
      var fsh = fit('بزرگ‌ترین مقسوم‌علیه مشترک ۱۲ و ۳۰ می‌شود ۶', 750, 42, 800, 28);
      T('بزرگ‌ترین مقسوم‌علیه مشترک ۱۲ و ۳۰ می‌شود ۶', CX, 1318, fsh, 800, C.ink, 1, 1);
      pieces(CX, 1408, P2(['۱۲', '÷', '۶', '=', '۲']), 46, 800, C.ink, 1, 16);
      pieces(CX, 1482, P2(['۳۰', '÷', '۶', '=', '۵']), 46, 800, C.ink, 1, 16);
      T('هر دو را بر ۶ تقسیم کردیم', CX, 1552, 36, 700, '#8A5A00', 1, 1);
      g.restore();
    }
  }

  // ---------- صحنه ۶: مثال دوم ----------
  function sceneSecond(t) {
    var k = ea(t, 29.3, 0.45) * (1 - ea(t, 36.45, 0.4));
    if (k <= 0.002) return;

    pill(CX, 392, 'مثال دوم', 60, 900, C.ink, C.yellow, null,
      ea(t, 29.4, 0.4) * k, 0.88 + 0.12 * bk(t, 29.4, 0.5));

    var fs = fit('کسر ۱۸/۲۴ را به همان روش ساده کن', 940, 44, 700);
    T('کسر ۱۸/۲۴ را به همان روش ساده کن', CX, 490, fs, 700, C.sub, ea(t, 29.8, 0.4) * k, 1);

    var lg = ea(t, 29.9, 0.4);
    if (lg > 0.002) {
      g.save();
      g.globalAlpha = k;
      g.strokeStyle = C.ink;
      g.lineWidth = 12;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(CX - 340 * lg, 790);
      g.lineTo(CX + 340 * lg, 790);
      g.stroke();
      g.restore();
    }

    // ۱۸ = ۲×۳×۳  →  خط‌خورده: ۲ و ۳   |   مانده: ۳
    drawRow(NUM2, rowGeom(NUM2.length), 640, {
      appear: [30.1, 30.5, 30.9],
      strike: [33.35, 34.2, null],
      left: [false, false, true],
      leftAt: 35.5
    }, t, k);

    // ۲۴ = ۲×۲×۲×۳  →  خط‌خورده: ۲ و ۳   |   مانده: ۲ و ۲
    drawRow(DEN2, rowGeom(DEN2.length), 940, {
      appear: [31.4, 31.75, 32.1, 32.45],
      strike: [33.78, null, null, 34.62],
      left: [false, true, true, false],
      leftAt: 35.5
    }, t, k);

    pill(CX, 1130, 'عامل‌های مشترک: ۲ و ۳', 46, 900, '#8A5A00', C.yellowSoft, null,
      ea(t, 33.05, 0.4) * (1 - ea(t, 35.2, 0.3)) * k, 1);

    pill(CX, 1130, 'صورت ۳ و مخرج ۴ می‌ماند', 46, 900, C.teal, C.tealSoft, null,
      ea(t, 35.5, 0.4) * k, 1);

    pieces(CX, 1300, P2(['۱۸', '/', '۲۴', '=', '۳', '/', '۴']), 82, 900, C.violet,
      ea(t, 35.95, 0.45) * k, 18);
  }

  // ---------- صحنه ۷: تمرین و پایان ----------
  function sceneExercise(t) {
    var k = ea(t, 37.25, 0.45) * (1 - ea(t, 45.5, 0.4));
    if (k <= 0.002) return;

    pill(CX, 420, 'نوبت توست!', 78, 900, C.violet, C.violetSoft, null,
      ea(t, 37.35, 0.42) * k, 0.85 + 0.15 * bk(t, 37.35, 0.5));

    T('این کسر را ساده کن', CX, 512, 44, 700, C.sub, ea(t, 37.75, 0.4) * k, 1);

    var ca = ea(t, 38.15, 0.45) * k;
    if (ca > 0.002) {
      g.save();
      g.globalAlpha = ca;
      softShadow(true);
      g.fillStyle = C.white;
      rr(150, 560, 780, 470, 44);
      g.fill();
      softShadow(false);
      g.strokeStyle = C.line;
      g.lineWidth = 3;
      rr(150, 560, 780, 470, 44);
      g.stroke();
      g.restore();

      fraction(540, 795, '\u06F2\u06F0', '\u06F2\u06F8', 140, ca, 0.88 + 0.12 * bk(t, 38.15, 0.5));
    }

    pill(CX, 1110, 'راهنما: صورت و مخرج را تجزیه کن', 42, 800, '#8A5A00', C.yellowSoft, null,
      ea(t, 39.4, 0.4) * (1 - ea(t, 41.2, 0.3)) * k, 1);

    var ja = ea(t, 41.4, 0.45) * k;
    if (ja > 0.002) {
      pieces(CX, 1085, P2(['۲۰', '=', '۲', '×', '۲', '×', '۵']), 48, 800, C.violet, ja, 14);
      pieces(CX, 1148, P2(['۲۸', '=', '۲', '×', '۲', '×', '۷']), 48, 800, C.violet, ja, 14);
      pieces(CX, 1256, P2(['۲۰', '/', '۲۸', '=', '۵', '/', '۷']), 84, 900, C.teal, ja, 18);
    }

    var oa = ea(t, 43.3, 0.45) * k;
    if (oa > 0.002) {
      T('سیو کن تا یادت نره', CX, 1436, 62, 900, C.ink, oa, 0.9 + 0.1 * bk(t, 43.3, 0.5));
      T('برای دوستت بفرست', CX, 1536, 52, 800, C.violet, ea(t, 43.9, 0.45) * k, 1);
    }
  }

  // ---------- رندر ----------
  function render(t) {
    drawBg(t);
    drawProgress(t);
    brandPill(ea(t, 0.25, 0.45));
    handlePill(ea(t, 0.45, 0.5));

    g.save();
    g.translate(0, 60);
    if (t < 4.1) sceneHook(t);
    else if (t < 8.2) sceneSteps(t);
    else if (t < 21.2) sceneFactor(t);
    else if (t < 29.1) sceneResult(t);
    else if (t < 36.9) sceneSecond(t);
    else sceneExercise(t);
    g.restore();
  }

  // ---------- کاور ----------
  function drawCover() {
    drawBg(0);
    brandPill(1);
    handlePill(1);

    var title = 'ساده کردن کسر';
    var s = fit(title, 900, 138, 900);
    T(title, CX, 600, s, 900, C.ink, 1, 1);

    pill(CX, 780, 'به روش تجزیه', 92, 900, C.ink, C.yellow, null, 1, 1);
    pill(CX, 930, 'ریاضی پایه هفتم', 46, 800, C.sub, C.white, C.line, 1, 1);

    softShadow(true);
    g.fillStyle = C.white;
    rr(150, 1020, 780, 460, 46);
    g.fill();
    softShadow(false);
    g.strokeStyle = C.line;
    g.lineWidth = 3;
    rr(150, 1020, 780, 460, 46);
    g.stroke();

    fraction(760, 1250, '\u06F1\u06F2', '\u06F3\u06F0', 130, 1, 1);
    T('\u2190', 540, 1250, 96, 900, C.violet, 1, 1, 'center', 'ltr');
    fraction(330, 1250, '\u06F2', '\u06F5', 130, 1, 1, C.teal);

    pill(CX, 1560, 'تجزیه کن ← خط بزن ← ساده کن', 44, 800, C.violet, C.violetSoft, null, 1, 1);
    T('۳ قدم ساده، بدون اشتباه', CX, 1620, 40, 700, C.sub, 1, 1);
  }

  // ---------- آماده‌سازی ----------
  async function init(canvas) {
    canvas.width = W; canvas.height = H;
    g = canvas.getContext('2d');
    g.direction = 'rtl';
    g.textBaseline = 'middle';

    try {
      await document.fonts.load('900 60px Vazirmatn', 'سلام');
      await document.fonts.load('800 60px Vazirmatn', 'سلام');
      await document.fonts.load('700 60px Vazirmatn', 'سلام');
      await document.fonts.ready;
    } catch (e) {}

    render(0);
  }

  return {
    init: init,
    render: render,
    drawCover: drawCover,
    DURATION: DURATION,
    W: W,
    H: H
  };
})();
