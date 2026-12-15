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

  // The card's days tag is the tag the app shows on each food: "Expired", "Today", "1d left", "3d", "2mo". It is
  // written at build time (bought today), so it is there without this script; each choice rewrites it.
  var life = null; // days left after today; null hides the tag (no date applies), below zero is expired
  var tag = box.querySelector('.calc-art .tag');
  function mark() {
    if (!tag) return;
    if (life === null) { tag.className = 'tag none'; return; }
    tag.textContent = life < 0 ? 'Expired' : life === 0 ? 'Today' : life === 1 ? '1d left' : life < 60 ? life + 'd' : life < 365 ? Math.round(life / 30) + 'mo' : '1yr+';
    tag.className = 'tag' + (life <= 1 ? ' late' : life <= 3 ? ' soon' : '');
  }
  function say(html) { mark(); out.innerHTML = '<span>' + html + '</span>'; }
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
      if (place === 'pantry' && d.cold === '1') return say('<strong>Keep ' + esc(name) + ' cold.</strong> ' + cap(it) + ' should not be stored at room temperature.');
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
