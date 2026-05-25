(() => {
  const cart = [];

  const cartBtn = document.getElementById('cartBtn');
  const cartDrawer = document.getElementById('cartDrawer');
  const cartItemsEl = document.getElementById('cartItems');
  const cartCountEl = document.getElementById('cartCount');
  const cartTotalEl = document.getElementById('cartTotal');
  const cartCloseBtn = document.getElementById('cartClose');
  const scrim = document.getElementById('scrim');

  /* ---------- Toast ---------- */
  const toast = document.createElement('div');
  toast.className = 'toast';
  document.body.appendChild(toast);
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  /* ---------- Add to cart ---------- */
  document.querySelectorAll('.item').forEach((item) => {
    const btn = item.querySelector('button[type="button"]');
    if (!btn) return;
    btn.addEventListener('click', () => addToCart(item, btn));
  });

  function addToCart(item, btn) {
    const name = item.querySelector('h3').textContent.trim();
    const priceText = item.querySelector('.price').textContent;
    const price = parseInt(priceText.replace(/\D/g, ''), 10);
    const img = item.querySelector('img');
    const imgSrc = img.getAttribute('src');

    const options = {};
    item.querySelectorAll('.options select, .options input').forEach((ctrl) => {
      const labelEl = ctrl.closest('label');
      const labelText = labelEl ? labelEl.childNodes[0].textContent.trim() : ctrl.name;
      if (ctrl.value) options[labelText] = ctrl.value;
    });

    const qty = parseInt(options['Qty'] || '1', 10);
    delete options['Qty'];

    const optKey = Object.entries(options)
      .map(([k, v]) => `${k}:${v}`)
      .join('|');
    const key = `${name}|${optKey}`;

    const existing = cart.find((i) => i.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ key, name, price, imgSrc, options, qty });
    }

    flyToCart(item);
    bumpCart();
    renderCart();
    flashButton(btn);
    showToast(`Added ${name} to cart`);
  }

  function flashButton(btn) {
    const original = btn.textContent;
    btn.classList.add('is-added');
    btn.textContent = 'Added';
    setTimeout(() => {
      btn.classList.remove('is-added');
      btn.textContent = original;
    }, 1100);
  }

  /* ---------- Fly-to-cart animation ---------- */
  function flyToCart(item) {
    const img = item.querySelector('img');
    const imgRect = img.getBoundingClientRect();
    const cartRect = cartBtn.getBoundingClientRect();

    const fly = document.createElement('div');
    fly.className = 'fly';
    const flySize = 64;
    fly.style.left = `${imgRect.left + imgRect.width / 2 - flySize / 2}px`;
    fly.style.top = `${imgRect.top + imgRect.height / 2 - flySize / 2}px`;
    const clone = img.cloneNode();
    fly.appendChild(clone);
    document.body.appendChild(fly);

    const targetX = cartRect.left + cartRect.width / 2 - (imgRect.left + imgRect.width / 2);
    const targetY = cartRect.top + cartRect.height / 2 - (imgRect.top + imgRect.height / 2);

    fly.animate(
      [
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        {
          transform: `translate(${targetX * 0.4}px, ${targetY - 140}px) scale(.7) rotate(-20deg)`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(${targetX}px, ${targetY}px) scale(.08) rotate(-90deg)`,
          opacity: 0,
          offset: 1,
        },
      ],
      { duration: 800, easing: 'cubic-bezier(.5, -0.2, .7, 1)' }
    ).onfinish = () => fly.remove();
  }

  function bumpCart() {
    cartBtn.classList.remove('bump');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('bump');
  }

  /* ---------- Cart drawer ---------- */
  cartBtn.addEventListener('click', openCart);
  cartCloseBtn.addEventListener('click', closeCart);
  scrim.addEventListener('click', closeCart);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCart();
  });

  function openCart() {
    cartDrawer.classList.add('is-open');
    cartDrawer.setAttribute('aria-hidden', 'false');
    scrim.classList.add('is-open');
  }
  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartDrawer.setAttribute('aria-hidden', 'true');
    scrim.classList.remove('is-open');
  }

  /* ---------- Render cart ---------- */
  function renderCart() {
    const totalQty = cart.reduce((n, i) => n + i.qty, 0);
    cartCountEl.textContent = totalQty;
    cartCountEl.classList.toggle('show', totalQty > 0);

    const subtotal = cart.reduce((n, i) => n + i.price * i.qty, 0);
    cartTotalEl.textContent = `$${subtotal}`;

    if (cart.length === 0) {
      cartItemsEl.innerHTML =
        '<p class="cart-empty">Your cart is empty.<br /><span>Pick a mug to get started.</span></p>';
      return;
    }

    cartItemsEl.innerHTML = cart
      .map((item) => {
        const meta =
          Object.entries(item.options)
            .map(([k, v]) => `${k}: ${v}`)
            .join(' · ') || '—';
        return `
        <div class="cart-item" data-key="${escapeAttr(item.key)}">
          <div class="cart-item__thumb"><img src="${item.imgSrc}" alt="" /></div>
          <div class="cart-item__info">
            <h3 class="cart-item__name">${item.name}</h3>
            <p class="cart-item__meta">${meta}</p>
            <div class="cart-item__bottom">
              <div class="qty">
                <button data-act="dec" aria-label="Decrease">−</button>
                <span>${item.qty}</span>
                <button data-act="inc" aria-label="Increase">+</button>
              </div>
              <span class="cart-item__price">$${item.price * item.qty}</span>
            </div>
          </div>
        </div>`;
      })
      .join('');
  }

  function escapeAttr(s) {
    return s.replace(/"/g, '&quot;');
  }

  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const key = btn.closest('.cart-item').dataset.key.replace(/&quot;/g, '"');
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    if (btn.dataset.act === 'inc') item.qty += 1;
    else item.qty -= 1;
    if (item.qty <= 0) cart.splice(cart.indexOf(item), 1);
    renderCart();
  });

  renderCart();
})();
