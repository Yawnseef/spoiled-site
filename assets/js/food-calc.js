// "Is it still good?" on the food pages. No libraries, no tracking, no storage. Every number comes from the page's
// data attributes, which the generator fills from the app catalog: data-shelf (safe days in data-place) and data-prime
// (best-quality days). Other places get words, never a made-up number.
(function () {
  var box = document.querySelector('.calc');
  if (!box) return;
  var d = box.dataset;
  var shelf = +d.shelf, prime = +d.prime, home = d.place, name = d.name, many = d.many === '1';
  var out = box.querySelector('.calc-out');
  var pick = box.querySelector('.pick');
  var DAY = 86400000; // one day in ms
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var it = many ? 'they' : 'it';
  var day0 = function (t) { var x = new Date(t); x.setHours(0, 0, 0, 0); return x; };
  // Dates are written by hand. toLocaleDateString loads the browser's whole date-formatting data on first use, which
  // took most of this script's time at page load; the words below are the same ones it printed.
  var WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var fmt = function (t) {
    return WD[t.getDay()] + ', ' + MO[t.getMonth()] + ' ' + t.getDate() + (t.getFullYear() !== new Date().getFullYear() ? ', ' + t.getFullYear() : '');
  };
  var add = function (t, n) { var x = new Date(t); x.setDate(x.getDate() + n); return x; };
  var val = function (n) { var c = box.querySelector('input[name="' + n + '"]:checked'); return c ? c.value : null; };

  function bought() {
    var v = val('bought');
    var today = day0(Date.now());
    if (v !== 'date') return add(today, -(+v || 0));
    if (!pick.value) return null;
    var p = pick.value.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  // The card's tick ring is the same ring the app draws: the lit share is the life left. It is drawn at build time,
  // so it is there without this script; each choice redraws it.
  var life = null; // days left for the ring; null draws an empty ring, below zero a red one
  var art = box.querySelector('.calc-art .fr');
  var STOPS = [[0, [244, 126, 110]], [.24, [243, 180, 67]], [.46, [183, 217, 106]], [.74, [91, 212, 154]], [1, [91, 212, 154]]];
  function col(t) {
    for (var i = 1; i < 5; i++) if (t <= STOPS[i][0]) {
      var a = STOPS[i - 1], b = STOPS[i], u = (t - a[0]) / (b[0] - a[0] || 1);
      return 'rgb(' + a[1].map(function (c, j) { return Math.round(c + (b[1][j] - c) * u); }) + ')';
    }
    return 'rgb(91,212,154)';
  }
  function ring() {
    if (!art) return;
    var k = .62 + .38 * Math.log(Math.max(1, shelf)) / Math.log(60), n = Math.round(24 * Math.max(.62, Math.min(1, k)));
    var gone = life !== null && life < 0;
    // life counts whole days after today; the ring shows days of life including today, so a food bought today is full
    var days = life === null || gone ? 0 : life + 1;
    var pos = life === null || gone ? 0 : days >= shelf ? 1 : days <= 3 ? .03 + .07 * days : .34 + .66 * Math.min(1, days / shelf);
    var lit = life === null || gone ? 0 : Math.max(1, Math.round(pos * n)), c = col(pos), q = '';
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 - Math.PI / 2, x = Math.cos(a), y = Math.sin(a);
      q += '<path d="M' + (50 + x * 47.2).toFixed(1) + ' ' + (50 + y * 47.2).toFixed(1) + 'L' + (50 + x * 37.2).toFixed(1) + ' ' + (50 + y * 37.2).toFixed(1) + '"' + (i < lit ? ' style="stroke:' + c + '"' : '') + '/>';
    }
    var old = art.querySelector('svg'), fresh = old.cloneNode(false);
    fresh.setAttribute('class', gone ? 'ring gone' : 'ring');
    fresh.innerHTML = q;
    art.replaceChild(fresh, old);
  }
  function say(html) { ring(); out.innerHTML = '<span>' + html + '</span>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function update() {
    pick.hidden = val('bought') !== 'date';
    life = null;
    var start = bought();
    var place = val('place');
    var opened = val('opened') === '1';
    var today = day0(Date.now());
    if (!start) return say('Pick the date you got ' + (many ? 'them' : 'it') + '.');
    if (start > today) return say('That date is in the future. Pick the day you got ' + (many ? 'them' : 'it') + '.');
    // Lasts N days from the day you got it: the last good day is day N - 1 (bought today, lasts 2 days: good until tomorrow).
    var last = add(start, shelf - 1), best = add(start, prime - 1);
    var left = Math.round((last - today) / DAY);
    var N = esc(cap(name));

    // Sealed shelf-stable foods (cans, jars, dry goods): opened or not decides where they belong, before any date.
    if (d.sealed === '1') {
      var them1 = many ? 'them' : 'it';
      var tip = d.opened ? ' ' + esc(d.opened) : '';
      if (opened && d.openCold === '1') {
        if (place === 'freezer' && (d.freeze === 'yes' || d.freeze === 'texture')) return say('<strong>You can freeze opened ' + esc(name) + '.</strong> Move ' + them1 + ' into a freezer-safe container (not the can or glass jar), and thaw in the fridge.');
        return say((place === 'freezer' && d.freeze === 'no' ? '<strong>Freezing is not recommended.</strong> ' : '') + '<strong>Once opened, keep ' + them1 + ' in the fridge.</strong>' + (place === 'pantry' ? ' Do not store opened ' + esc(name) + ' at room temperature.' : '') + tip + ' We do not give an opened time: follow the label, and when in doubt, throw it out.');
      }
      if (opened) {
        if (place === 'pantry') return say('<strong>' + N + ' can stay in the pantry once opened.</strong>' + tip + ' Quality fades sooner than in a sealed pack, so we do not give a date.');
        return say('<strong>It varies.</strong>' + tip);
      }
      if (place === 'fridge') return say('<strong>No need to refrigerate sealed ' + esc(name) + '.</strong> Keep ' + them1 + ' in a cool, dry pantry.');
      if (place === 'freezer') return say('<strong>No need to freeze sealed ' + esc(name) + '.</strong> ' + cap(it) + ' keep' + (many ? '' : 's') + ' in the pantry.');
    }

    if (place !== home) {
      if (place === 'freezer') {
        if (d.freeze === 'no') return say('<strong>Freezing is not recommended for ' + esc(name) + '.</strong> Keep ' + (many ? 'them' : 'it') + ' in the ' + home + '.');
        if (d.freeze === 'not-needed') return say('<strong>No need to freeze ' + esc(name) + '.</strong> ' + cap(it) + ' keep' + (many ? '' : 's') + ' well in the ' + home + '.');
        if (left < 0) { life = -1; return say('<strong>Too late to freeze.</strong> ' + N + ' passed ' + (many ? 'their' : 'its') + ' ' + home + ' time on ' + fmt(last) + '. When in doubt, throw it out.'); }
        return say('<strong>Freeze ' + (many ? 'them' : 'it') + ' ' + (best > today ? 'by ' + fmt(best) : 'today') + '.</strong> USDA says food kept frozen stays safe, but quality slowly drops, so we do not give a freezer date for ' + esc(name) + '. Thaw in the fridge.');
      }
      if (place === 'pantry' && d.cold === '1') { life = -1; return say('<strong>Keep ' + esc(name) + ' cold.</strong> ' + cap(it) + ' should not be stored at room temperature.'); }
      if (home === 'freezer') return say('<strong>Once thawed, use ' + (many ? 'them' : 'it') + ' soon.</strong> We do not give a ' + place + ' time for ' + esc(name) + '. Thaw in the fridge, not on the counter.');
      return say('<strong>It varies.</strong> We do not give a ' + place + ' time for ' + esc(name) + '. See the table and storage tips below.');
    }

    if (opened && d.fresh === '1') return say('<strong>Once cut, use ' + (many ? 'them' : 'it') + ' sooner.</strong> Our time is for whole ' + esc(name) + '. ' + esc(d.opened || 'Keep cut pieces covered in the fridge.'));
    if (opened && d.sealed === '1') return say('<strong>Once opened, it varies.</strong> The ' + shelf + '-day time is for a sealed pack. Check the label and the tips below.');
    life = left;
    var note = opened ? ' An opened pack can go bad sooner, so use ' + (many ? 'them' : 'it') + ' first.' : '';
    if (left < 0) return say('<strong>Past its time.</strong> ' + N + ' ' + (many ? 'were' : 'was') + ' good until ' + fmt(last) + '. ' + (d.cold === '1' ? 'Throw it out.' : 'When in doubt, throw it out.'));
    var them = many ? 'them' : 'it';
    var canFreeze = home === 'fridge' && (d.freeze === 'yes' || d.freeze === 'texture');
    var freezeBy = best > today ? 'by ' + fmt(best) : 'today';
    if (left === 0) return say('<strong>Use ' + them + ' today.</strong> Today is the last good day' + (canFreeze ? ', or freeze ' + them + ' today.' : '.') + note);
    var line = '<strong>Good until ' + fmt(last) + '.</strong>' + (canFreeze ? ' Or freeze ' + them + ' ' + freezeBy + '.' : '');
    if (!canFreeze && best >= today && best < last) line += ' Best quality until ' + fmt(best) + '.';
    say(line + note);
  }

  box.addEventListener('change', update);
  pick.addEventListener('input', update);
  update();
})();
