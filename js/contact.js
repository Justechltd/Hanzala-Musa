/* Copy buttons: the number and email stay selectable if copying is refused */
document.querySelectorAll('.copy').forEach(function (b) {
  b.addEventListener('click', function () {
    var done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy'; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(function () { done('Copied'); }, function () { done('Select it'); });
    else done('Select it');
  });
});
