// ============================================
// JOWAN GROUP — site behavior
// ============================================

// ---- Mobile nav toggle ----
const navToggle = document.querySelector('.nav-toggle');
const nav = document.querySelector('.nav');
if (navToggle && nav) {
  navToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });
}

// ---- Parts filter (parts.html) ----
const filterChips = document.querySelectorAll('.filter-chip');
const partCards = document.querySelectorAll('.part-card');

filterChips.forEach(chip => {
  chip.addEventListener('click', () => {
    filterChips.forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    const filter = chip.dataset.filter;

    partCards.forEach(card => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.style.display = match ? '' : 'none';
    });
  });
});

// ---- M-Pesa payment modal (parts.html) ----
const payModal = document.getElementById('payModal');
const modalPartName = document.getElementById('modalPartName');
const modalPrice = document.getElementById('modalPrice');
const modalClose = document.getElementById('modalClose');
const mpesaPhone = document.getElementById('mpesaPhone');
const mpesaPayBtn = document.getElementById('mpesaPayBtn');
const modalStatus = document.getElementById('modalStatus');

let currentPart = null;

document.querySelectorAll('.pay-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentPart = { name: btn.dataset.part, price: btn.dataset.price };
    modalPartName.textContent = currentPart.name;
    modalPrice.textContent = `KSh ${Number(currentPart.price).toLocaleString()}`;
    modalStatus.className = 'modal-status';
    modalStatus.textContent = '';
    mpesaPhone.value = '';
    payModal.classList.add('open');
    mpesaPhone.focus();
  });
});

function closeModal() {
  payModal.classList.remove('open');
}
if (modalClose) modalClose.addEventListener('click', closeModal);
if (payModal) {
  payModal.addEventListener('click', (e) => {
    if (e.target === payModal) closeModal();
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && payModal && payModal.classList.contains('open')) closeModal();
});

function setModalStatus(type, message) {
  modalStatus.className = `modal-status show ${type}`;
  modalStatus.textContent = message;
}

// Normalize Kenyan phone numbers to 2547XXXXXXXX format expected by Daraja
function normalizePhone(raw) {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0')) return '254' + digits.slice(1);
  if (digits.startsWith('7') || digits.startsWith('1')) return '254' + digits;
  return digits;
}

if (mpesaPayBtn) {
  mpesaPayBtn.addEventListener('click', async () => {
    const phone = normalizePhone(mpesaPhone.value.trim());

    if (phone.length !== 12) {
      setModalStatus('error', 'Enter a valid Safaricom number, e.g. 07XX XXX XXX.');
      return;
    }
    if (!currentPart) return;

    mpesaPayBtn.disabled = true;
    mpesaPayBtn.textContent = 'Sending prompt…';
    setModalStatus('pending', 'Sending STK push to your phone…');

    try {
      // This calls YOUR backend (see /backend in the project) — never call
      // Daraja directly from the browser, the Consumer Secret must stay server-side.
      const res = await fetch('/api/stkpush', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          amount: currentPart.price,
          item: currentPart.name
        })
      });

      const data = await res.json();

      if (res.ok && data.ResponseCode === '0') {
        setModalStatus('success', 'Prompt sent. Enter your M-Pesa PIN on your phone to complete payment.');
      } else {
        setModalStatus('error', data.errorMessage || 'Could not start payment. Please try again.');
      }
    } catch (err) {
      setModalStatus('error', 'Backend not reachable. This form needs the /backend server running — see README.');
    } finally {
      mpesaPayBtn.disabled = false;
      mpesaPayBtn.textContent = 'Send STK Push';
    }
  });
}

// ---- Booking form (contact.html) ----
const bookingForm = document.getElementById('bookingForm');
const formStatus = document.getElementById('formStatus');

if (bookingForm) {
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    // Wire this up to your backend/email service of choice.
    formStatus.className = 'modal-status show success';
    formStatus.textContent = 'Request received. We\'ll confirm your bay slot by phone shortly.';
    bookingForm.reset();
  });
}
