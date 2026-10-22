function nextFocusIndex(index, code, count, columns, shift) {
  if (index < 0) index = 0;
  if (code === 9) return (index + (shift ? count - 1 : 1)) % count;
  if (code === 37) return Math.max(0, index - 1);
  if (code === 39) return Math.min(count - 1, index + 1);
  if (code === 38) return Math.max(0, index - columns);
  if (code === 40) return Math.min(count - 1, index + columns);
  return index;
}
if (typeof module !== 'undefined' && module.exports) module.exports = nextFocusIndex;
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var sheet = document.getElementById('more-sheet');
  var more = document.getElementById('more-button');
  var status = document.getElementById('status');
  var selection = document.getElementById('selection');
  var lastTile = document.querySelector('.tile');

  function closeSheet() {
    sheet.hidden = true;
    more.focus();
  }
  function openSheet() {
    sheet.hidden = false;
    sheet.querySelector('[data-app]').focus();
  }
  function launch(button) {
    var name = button.getAttribute('data-label');
    var id = button.getAttribute('data-app');
    var target = button.getAttribute('data-url');
    if (!id) return;
    status.textContent = 'Opening ' + name + '…';
    if (!window.PalmSystem) {
      status.textContent = 'TV preview: ' + name + (target ? ' — ' + target : '');
      return;
    }
    window.webOSDev.launch({
      id: id,
      params: target ? { target: target } : {},
      onSuccess: function () { status.textContent = ''; },
      onFailure: function () { status.textContent = 'Could not open ' + name + '. Try it from LG Home.'; }
    });
  }
  document.querySelectorAll('[data-app]').forEach(function (button) {
    button.addEventListener('click', function () { launch(button); });
  });
  more.addEventListener('click', openSheet);
  document.getElementById('close-sheet').addEventListener('click', closeSheet);
  document.querySelectorAll('.tile').forEach(function (tile) {
    tile.addEventListener('focus', function () {
      selection.textContent = tile.getAttribute('data-label');
      lastTile = tile;
      status.textContent = '';
    });
  });
  document.addEventListener('keydown', function (event) {
    var code = event.keyCode;
    if (code === 461 || code === 27) {
      event.preventDefault();
      if (!sheet.hidden) closeSheet();
      else if (window.PalmSystem && window.webOS) window.webOS.platformBack();
      return;
    }
    if ([37, 38, 39, 40, 9].indexOf(code) < 0) return;
    var group = Array.prototype.slice.call((sheet.hidden ? document.querySelector('.dock') : sheet).querySelectorAll('button'));
    var index = group.indexOf(document.activeElement);
    event.preventDefault();
    var columns = sheet.hidden ? (window.innerWidth <= 700 ? 4 : group.length) : (window.innerWidth <= 700 ? 2 : 3);
    group[nextFocusIndex(index, code, group.length, columns, event.shiftKey)].focus();
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { status.textContent = ''; if (sheet.hidden) lastTile.focus(); } });
  lastTile.focus();
}());
