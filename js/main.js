(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu + smooth anchors */
  var nav = document.getElementById('nav'), menuBtn = document.getElementById('menuBtn');
  menuBtn.addEventListener('click', function(){
    var open = nav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function(e){
    if(nav.classList.contains('open') && !nav.contains(e.target) && !menuBtn.contains(e.target)){
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if(!a) return;
    var id = a.getAttribute('href').slice(1);
    var el = id === 'top' ? document.documentElement : document.getElementById(id);
    if(!el) return;
    e.preventDefault();
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    if(id === 'top'){ window.scrollTo({top:0, behavior: reduce ? 'auto' : 'smooth'}); }
    else { el.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block:'start'}); }
  });
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && nav.classList.contains('open')){
      nav.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      menuBtn.focus();
    }
  });

  /* plan progress (saved only in this browser) */
  var KEY = 'btc-s-nulya-plan';
  var boxes = Array.prototype.slice.call(document.querySelectorAll('input[data-task]'));
  var storageNotice = document.getElementById('storageNotice');
  var saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
    if(typeof saved !== 'object' || Array.isArray(saved)){ throw new TypeError('Invalid plan data'); }
  } catch(e){
    saved = {};
    storageNotice.textContent = 'Не удалось прочитать сохранённые отметки. Прогресс будет доступен только до закрытия страницы.';
    storageNotice.hidden = false;
  }
  boxes.forEach(function(b){ b.checked = !!saved[b.dataset.task]; });
  function updateProgress(){
    var done = boxes.filter(function(b){ return b.checked; }).length;
    var pct = Math.round(done / boxes.length * 100);
    document.getElementById('pfill').style.width = pct + '%';
    document.getElementById('pbar').setAttribute('aria-valuenow', pct);
    document.getElementById('ptext').textContent = 'Выполнено ' + done + ' из ' + boxes.length;
  }
  function persist(){
    var o = {};
    boxes.forEach(function(b){ if(b.checked) o[b.dataset.task] = 1; });
    try {
      localStorage.setItem(KEY, JSON.stringify(o));
      storageNotice.hidden = true;
    } catch(e){
      storageNotice.textContent = 'Не удалось сохранить отметки. Прогресс будет доступен только до закрытия страницы.';
      storageNotice.hidden = false;
    }
  }
  boxes.forEach(function(b){ b.addEventListener('change', function(){ persist(); updateProgress(); }); });
  document.getElementById('presetBtn').addEventListener('click', function(){
    boxes.forEach(function(b){ b.checked = false; });
    persist(); updateProgress();
  });
  updateProgress();

  /* scam checker */
  var sc = Array.prototype.slice.call(document.querySelectorAll('#scamChecks input'));
  var verdict = document.getElementById('verdict');
  function judge(){
    var n = sc.filter(function(c){ return c.checked; }).length;
    verdict.className = 'verdict';
    if(n === 0){ verdict.textContent = 'Отметьте пункты, чтобы увидеть оценку.'; return; }
    if(n === 1){ verdict.textContent = 'Есть один тревожный признак. Остановитесь и проверьте предложение в реестре регулятора, прежде чем переводить деньги.'; return; }
    verdict.className = 'verdict bad';
    verdict.textContent = 'Признаков: ' + n + '. Высокая вероятность обмана. Ничего не переводите, не передавайте доступы и не продолжайте переписку.';
  }
  sc.forEach(function(c){ c.addEventListener('change', judge); });

  /* DCA calculator */
  var nf0 = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:0});
  var nf1 = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:1});
  var nfc = new Intl.NumberFormat('ru-RU', {notation:'compact', maximumFractionDigits:1});
  var elA = document.getElementById('amount'), elM = document.getElementById('months'),
      elC = document.getElementById('chg'), elCur = document.getElementById('cur'),
      msg = document.getElementById('msg');

  function dca(amount, months, change){
    var units = 0, invested = 0, rows = [];
    for(var i = 0; i < months; i++){
      var t = months > 1 ? i / (months - 1) : 0;
      var price = 1 + change * t;
      units += amount / price;
      invested += amount;
      rows.push({m:i + 1, invested:invested, value:units * price});
    }
    var last = 1 + (months > 1 ? change : 0);
    return {rows:rows, invested:invested, value:units * last};
  }
  function money(v, cur){ return nf0.format(v) + '\u00a0' + cur; }
  function signed(v, cur){ return (v > 0 ? '+' : '') + nf0.format(v) + '\u00a0' + cur; }
  function pctText(p){ return (p > 0 ? '+' : '') + nf1.format(p) + '%'; }
  function niceStep(raw){
    var p = Math.pow(10, Math.floor(Math.log10(raw)));
    var f = raw / p;
    var n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
    return n * p;
  }

  function drawChart(rows, cur){
    var box = document.getElementById('chart');
    var W = Math.max(280, box.clientWidth || 600);
    var H = W < 480 ? 230 : 290;
    var m = {l: W < 480 ? 46 : 58, r: 14, t: 14, b: 30};
    var pw = W - m.l - m.r, ph = H - m.t - m.b;
    var maxV = 0;
    rows.forEach(function(r){ maxV = Math.max(maxV, r.invested, r.value); });
    var step = niceStep(maxV / 4), top = step * Math.ceil(maxV / step - 1e-9);
    if(!(top > 0)) top = 1;
    var n = rows.length;
    function x(i){ return m.l + (n > 1 ? pw * i / (n - 1) : pw / 2); }
    function y(v){ return m.t + ph * (1 - v / top); }
    var s = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="График: вложения и стоимость вложений по месяцам">';
    for(var v = 0; v <= top + step / 1000; v += step){
      var yy = y(v);
      s += '<line x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + yy + '" y2="' + yy + '" stroke="#332c21" stroke-width="1"/>';
      s += '<text x="' + (m.l - 8) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="12" fill="#a8a091" font-family="JetBrains Mono, monospace">' + nfc.format(v) + '</text>';
    }
    var ticks = [0, Math.round((n - 1) / 2), n - 1].filter(function(v, i, a){ return a.indexOf(v) === i; });
    ticks.forEach(function(i){
      var anchor = i === 0 && n > 1 ? 'start' : (i === n - 1 && n > 1 ? 'end' : 'middle');
      s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '" font-size="12" fill="#a8a091" font-family="JetBrains Mono, monospace">мес. ' + rows[i].m + '</text>';
    });
    var inv = rows.map(function(r, i){ return x(i) + ',' + y(r.invested); }).join(' ');
    var val = rows.map(function(r, i){ return x(i) + ',' + y(r.value); }).join(' ');
    if(n > 1){
      var area = val + ' ' + x(n - 1) + ',' + y(0) + ' ' + x(0) + ',' + y(0);
      s += '<polygon points="' + area + '" fill="#F7931A" fill-opacity="0.12" stroke="none"/>';
      s += '<polyline points="' + inv + '" fill="none" stroke="#a8a091" stroke-width="2" stroke-dasharray="6 5"/>';
      s += '<polyline points="' + val + '" fill="none" stroke="#F7931A" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';
    }
    var lastR = rows[n - 1];
    s += '<circle cx="' + x(n - 1) + '" cy="' + y(lastR.value) + '" r="5" fill="#F7931A" stroke="#0f0d0a" stroke-width="2"/>';
    s += '<circle cx="' + x(n - 1) + '" cy="' + y(lastR.invested) + '" r="4" fill="#a8a091" stroke="#0f0d0a" stroke-width="2"/>';
    s += '</svg>';
    box.innerHTML = s;
  }

  function setRes(el, text, cls){ el.textContent = text; el.className = 'v num' + (cls ? ' ' + cls : ''); }

  function calc(){
    var amount = Number(elA.value), months = Number(elM.value), chg = Number(elC.value);
    var cur = elCur.value;
    var error = '';
    if(!Number.isFinite(amount) || amount <= 0){
      error = 'Введите сумму больше нуля.';
    } else if(!Number.isInteger(months) || months < 1 || months > 120){
      error = 'Срок должен быть целым числом от 1 до 120 месяцев.';
    } else if(elC.value.trim() === '' || !Number.isFinite(chg) || chg < -95 || chg > 1000){
      error = 'Изменение цены должно быть от −95% до +1000%.';
    }
    if(error){
      msg.textContent = error;
      document.getElementById('rInv').textContent = '—';
      document.getElementById('rVal').textContent = '—';
      setRes(document.getElementById('rRes'), '—', '');
      document.getElementById('chart').replaceChildren();
      document.getElementById('scen').replaceChildren();
      return;
    }
    msg.textContent = '';
    var r = dca(amount, months, chg / 100);
    if(!Number.isFinite(r.invested) || !Number.isFinite(r.value)){
      msg.textContent = 'Слишком большая сумма для расчёта. Уменьшите ежемесячный взнос.';
      document.getElementById('rInv').textContent = '—';
      document.getElementById('rVal').textContent = '—';
      setRes(document.getElementById('rRes'), '—', '');
      document.getElementById('chart').replaceChildren();
      document.getElementById('scen').replaceChildren();
      return;
    }
    var diff = r.value - r.invested, p = diff / r.invested * 100;
    document.getElementById('rInv').textContent = money(r.invested, cur);
    document.getElementById('rVal').textContent = money(r.value, cur);
    setRes(document.getElementById('rRes'), signed(diff, cur) + ' (' + pctText(p) + ')', diff > 0.5 ? 'good' : diff < -0.5 ? 'bad' : '');
    drawChart(r.rows, cur);

    var sc = [[-50, 'Цена −50%'], [0, 'Цена без изменений'], [100, 'Цена +100%']];
    document.getElementById('scen').innerHTML = sc.map(function(o){
      var q = dca(amount, months, o[0] / 100), d = q.value - q.invested, pp = d / q.invested * 100;
      var cls = d > 0.5 ? 'good' : d < -0.5 ? 'bad' : '';
      return '<tr><td>' + o[1] + '</td><td class="r">' + money(q.invested, cur) + '</td><td class="r">' + money(q.value, cur) +
        '</td><td class="r"><span class="v ' + cls + '" style="font-family:inherit;font-size:inherit;font-weight:500">' + signed(d, cur) + ' (' + pctText(pp) + ')</span></td></tr>';
    }).join('');

    Array.prototype.forEach.call(document.querySelectorAll('#chips .chip'), function(c){
      c.setAttribute('aria-pressed', parseFloat(c.dataset.v) === chg ? 'true' : 'false');
    });
  }
  document.getElementById('calcForm').addEventListener('submit', function(e){ e.preventDefault(); calc(); });
  [elA, elM, elC, elCur].forEach(function(el){ el.addEventListener('input', calc); el.addEventListener('change', calc); });
  Array.prototype.forEach.call(document.querySelectorAll('#chips .chip'), function(c){
    c.addEventListener('click', function(){ elC.value = c.dataset.v; calc(); });
  });
  var rt;
  window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(calc, 120); });
  calc();

  /* glossary filter */
  var terms = Array.prototype.slice.call(document.querySelectorAll('#gloss .term'));
  document.getElementById('gsearch').addEventListener('input', function(e){
    var q = e.target.value.trim().toLowerCase(), shown = 0;
    terms.forEach(function(t){
      var ok = !q || t.textContent.toLowerCase().indexOf(q) !== -1;
      t.hidden = !ok;
      if(ok) shown++;
    });
    document.getElementById('gnone').hidden = shown !== 0;
  });
})();