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
  var fmt = function (t) {
    var o = { weekday: 'long', month: 'short', day: 'numeric' };
    if (t.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
    return t.toLocaleDateString('en-US', o);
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

  function say(html) { out.innerHTML = html; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function update() {
    pick.hidden = val('bought') !== 'date';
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

    if (place !== home) {
      if (place === 'freezer') {
        if (d.freeze === 'no') return say('<strong>Freezing is not recommended for ' + esc(name) + '.</strong> Keep ' + (many ? 'them' : 'it') + ' in the ' + home + '.');
        if (d.freeze === 'not-needed') return say('<strong>No need to freeze ' + esc(name) + '.</strong> ' + cap(it) + ' keep' + (many ? '' : 's') + ' well in the ' + home + '.');
        if (left < 0) return say('<strong>Too late to freeze.</strong> ' + N + ' passed ' + (many ? 'their' : 'its') + ' ' + home + ' time on ' + fmt(last) + '. When in doubt, throw it out.');
        return say('<strong>Freeze ' + (many ? 'them' : 'it') + ' ' + (best > today ? 'by ' + fmt(best) : 'today') + '.</strong> USDA says food kept frozen stays safe, but quality slowly drops, so we do not give a freezer date for ' + esc(name) + '. Thaw in the fridge.');
      }
      if (place === 'pantry' && d.cold === '1') return say('<strong>Keep ' + esc(name) + ' cold.</strong> ' + cap(it) + ' should not be stored at room temperature.');
      if (home === 'freezer') return say('<strong>Once thawed, use ' + (many ? 'them' : 'it') + ' soon.</strong> We do not give a ' + place + ' time for ' + esc(name) + '. Thaw in the fridge, not on the counter.');
      return say('<strong>It varies.</strong> We do not give a ' + place + ' time for ' + esc(name) + '. See the table and storage tips below.');
    }

    if (opened && d.fresh === '1') return say('<strong>Once cut, use ' + (many ? 'them' : 'it') + ' sooner.</strong> Our time is for whole ' + esc(name) + '. ' + esc(d.opened || 'Keep cut pieces covered in the fridge.'));
    if (opened && d.sealed === '1') return say('<strong>Once opened, it varies.</strong> The ' + shelf + '-day time is for a sealed pack. Check the label and the tips below.');
    var note = opened ? ' An opened pack can go bad sooner, so use ' + (many ? 'them' : 'it') + ' first.' : '';
    if (left < 0) return say('<strong>Past its time.</strong> ' + N + ' ' + (many ? 'were' : 'was') + ' good until ' + fmt(last) + '. ' + (d.cold === '1' ? 'Throw it out.' : 'When in doubt, throw it out.'));
    var them = many ? 'them' : 'it';
    var canFreeze = home === 'fridge' && (d.freeze === 'yes' || d.freeze === 'texture');
    var freezeBy = best > today ? 'by ' + fmt(best) : 'today';
    if (left === 0) return say('<strong>Use ' + them + ' today.</strong> Today is the last good day' + (canFreeze ? ', or freeze ' + them + ' today.' : '.') + note);
    var line = '<strong>Good until ' + fmt(last) + '</strong>' + (canFreeze ? ' (or freeze ' + them + ' ' + freezeBy + ').' : '.');
    if (!canFreeze && best >= today && best < last) line += ' Best quality until ' + fmt(best) + '.';
    say(line + note);
  }

  box.addEventListener('change', update);
  pick.addEventListener('input', update);
  update();
})();
