(function () {
  var tg = (window.Telegram && window.Telegram.WebApp) ? window.Telegram.WebApp : null;

  if (tg) {
    tg.ready();
    tg.expand();
  }

  var statusEl = document.getElementById('status');
  var balanceEl = document.getElementById('balance');
  var inputEl = document.getElementById('user-input');
  var hintEl = document.getElementById('hint');
  var sendBtn = document.getElementById('send-btn');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var orderBtns = Array.prototype.slice.call(document.querySelectorAll('.order-btn'));

  var HINTS = {
    "solve": 'اكتب المسألة أو السؤال…',
    "translate": 'اكتب النص الإنجليزي أو الصق…',
    "exam": 'الصق الدرس هنا…',
    "summary": 'الصق نص الدرس أو الملخص المطلوب…'
  };

  var selectedAction = 'solve';

  // Balance from URL params: free and purchased.
  var params = new URLSearchParams(window.location.search);
  var free = params.get('free');
  var purchased = params.get('purchased');
  if (free !== null || purchased !== null) {
    balanceEl.textContent = 'المجاني اليوم: ' + (free !== null ? free : '—') +
      ' • الرصيد المشترى: ' + (purchased !== null ? purchased : '—');
  } else {
    balanceEl.textContent = '—';
  }

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function sendPayload(action, text) {
    if (!tg) {
      setStatus('افتح التطبيق من داخل البوت');
      return false;
    }
    tg.sendData(JSON.stringify({ action: action, text: text }));
    return true;
  }

  // Chip selection: exactly one active chip.
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('active'); });
      chip.classList.add('active');
      selectedAction = chip.getAttribute('data-action');
      var hint = HINTS[selectedAction] || HINTS.solve;
      hintEl.textContent = hint;
      inputEl.setAttribute('placeholder', hint);
    });
  });

  // Send button.
  sendBtn.addEventListener('click', function () {
    if (!tg) {
      setStatus('افتح التطبيق من داخل البوت');
      return;
    }
    var text = inputEl.value.trim();
    if (!text) {
      setStatus('اكتب شيئاً أولاً');
      return;
    }
    // 'buy' is never sent from here; it comes only from package buttons.
    if (selectedAction === 'buy') {
      return;
    }
    if (sendPayload(selectedAction, text)) {
      setStatus('تم الإرسال — سيصلك الرد في المحادثة');
    }
  });

  // Package order buttons: action 'buy', text is the package id.
  orderBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!tg) {
        setStatus('افتح التطبيق من داخل البوت');
        return;
      }
      var pkg = btn.getAttribute('data-package'); // "25k" or "50k"
      if (sendPayload('buy', pkg)) {
        setStatus('تم إرسال طلب الباقة — أكمل الدفع في المحادثة');
      }
    });
  });
})();
