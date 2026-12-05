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
    "translate": 'اكتب كلمة أو نصاً إنجليزياً…',
    "exam": 'للدرس القصير فقط: الصق نصه هنا — وللدرس الطويل أرسل صوره في المحادثة 📸',
    "summary": 'للنص القصير فقط: الصقه هنا — وللدرس الطويل أرسل صوره أو ملف PDF في المحادثة 📸'
  };

  var selectedAction = 'solve';

  // L16: الباقات المعروفة — زر شراء بمعرّف غير معروف (نسخة
  // مخزنة قديمة) لا يُرسَل بصمت، بل رسالة صادقة في التطبيق.
  var KNOWN_PACKAGES = ['grade9', 'grade10', 'grade11', 'bac_sci',
                        'bac_lit', 'semester', 'exam'];

  // Build batch 5 Dec 2026 (§3): الشراء متوقف مؤقتاً والباقات
  // مخفية من الواجهة — الكود كله يبقى (تعريفات الباقات ومسار
  // الشراء) لإعادة التفعيل في أي وقت: ضع PAYMENTS_PAUSED = false
  // وأزل خاصية hidden من <section class="packages"> في index.html.
  var PAYMENTS_PAUSED = true;
  var PURCHASE_PAUSED_MSG = 'الشراء متوقف مؤقتاً — الحل الآن بالإحالة: ادعُ صديقاً ليحل أول مسألة واحصل على +5 حلول';

  // إخفاء قسم الباقات وأزرار الشراء من الواجهة (دفاع إضافي مع
  // خاصية hidden في index.html — حتى نسخة مخزنة قديمة لا تصل
  // إلى مسار الشراء).
  var packagesSection = document.querySelector('.packages');
  if (packagesSection) {
    packagesSection.style.display = 'none';
  }
  orderBtns.forEach(function (btn) {
    btn.disabled = true;
    btn.style.display = 'none';
  });

  // Balance from URL params: free and purchased.
  // النموذج الجديد (5 كانون الأول 2026): المجاني = 0 دائماً،
  // والرصيد كله في purchased (وحدات البداية 3 + مكافآت الإحالة).
  // لا نعرض «0 مجاني» كأنه خطأ — نعرض الرصيد الإجمالي فقط.
  var params = new URLSearchParams(window.location.search);
  var free = params.get('free');
  var purchased = params.get('purchased');
  if (free !== null || purchased !== null) {
    var freeNum = free !== null ? parseInt(free, 10) : 0;
    if (freeNum > 0) {
      balanceEl.textContent = 'المجاني اليوم: ' + free +
        ' • الرصيد المشترى: ' + (purchased !== null ? purchased : '—');
    } else {
      balanceEl.textContent = (purchased !== null ? purchased : '—') + ' وحدة';
    }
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
    // والشراء متوقف مؤقتاً على أي حال — رسالة صادقة بدل الصمت.
    if (selectedAction === 'buy') {
      setStatus(PURCHASE_PAUSED_MSG);
      return;
    }
    if (sendPayload(selectedAction, text)) {
      setStatus('تم الإرسال — سيصلك الرد في المحادثة');
    }
  });

  // Package order buttons: action 'buy', text is the package id.
  // الشراء متوقف مؤقتاً (5 كانون الأول 2026): الأزرار مخفية
  // ومعطلة من الواجهة، وأي نقرة تصل هنا — نسخة مخزنة قديمة مثلاً —
  // تُجاب برسالة صادقة ولا تُرسَل أي بيانات شراء أبداً.
  orderBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (PAYMENTS_PAUSED) {
        setStatus(PURCHASE_PAUSED_MSG);
        return;
      }
      if (!tg) {
        setStatus('افتح التطبيق من داخل البوت');
        return;
      }
      var pkg = btn.getAttribute('data-package'); // "grade9" / "grade10" / "grade11" / "bac_sci" / "bac_lit" / "semester" / "exam"
      if (KNOWN_PACKAGES.indexOf(pkg) === -1) {
        setStatus('هالباقة مو موجودة — حدّث التطبيق أو اختر الباقة من البوت');
        return;
      }
      if (sendPayload('buy', pkg)) {
        setStatus('تم إرسال طلب الباقة — أكمل الدفع في المحادثة');
      }
    });
  });
})();
