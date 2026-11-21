// Anything marked data-until="YYYY-MM-DD" is hidden once that day is over in
// Melbourne. Used for the 10 December booking cut-off before Christmas.
(function () {
  [].forEach.call(document.querySelectorAll('[data-until]'), function (el) {
    if (new Date() > new Date(el.getAttribute('data-until') + 'T23:59:59+11:00')) el.hidden = true;
  });
})();
