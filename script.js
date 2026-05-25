(() => {
  const cart = [];

  const grid = document.getElementById('grid');
  const cartBtn = document.getElementById('cartBtn');
  const cartDrawer = document.getElementById('cartDrawer');
  const cartItemsEl = document.getElementById('cartItems');
  const cartCountEl = document.getElementById('cartCount');
  const cartTotalEl = document.getElementById('cartTotal');
  const cartCloseBtn = document.getElementById('cartClose');
  const scrim = document.getElementById('scrim');

  /* ---------- Swatches: per-card color selection ---------- */
  grid.addEventListener('click', (e) => {
    const swatch = e.target.closest('.swatch');
    if (!swatch) return;
    const card = swatch.closest('.card');
    card.querySelectorAll('.swatch').forEach((s) => s.classList.remove('is-selected'));
    swatch.classList.add('is-selected');
    card.style.setProperty('--mug-color', swatch.dataset.mug);
  });

  /* ---------- Filter chips ---------- */
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      const filter = chip.dataset.filter;
      document.querySelectorAll('.card').forEach((card) => {
        const matches = filter === 'all' || card.dataset.category.split(' ').includes(filter);
        card.classList.toggle('is-hidden', !matches);
      });
    });
  });

  /* ---------- Add-to-cart ---------- */
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.add-btn');
    if (!btn) return;
    const card = btn.closest('.card');
    addToCart(card, btn);
  });

  function addToCart(card, btn) {
    const id = card.dataset.id;
    const name = card.querySelector('.card__name').textContent;
    const price = +card.querySelector('.card__price').dataset.price;
    const selectedSwatch = card.querySelector('.swatch.is-selected');
    const color = selectedSwatch.getAttribute('aria-label');
    const mugColor = selectedSwatch.dataset.mug;
    const size = card.querySelector('select').value;

    const key = `${id}-${color}-${size}`;
    const existing = cart.find((i) => i.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({ key, id, name, price, color, size, mugColor, qty: 1 });
    }

    flyToCart(card);
    bumpCart();
    renderCart();
    flashButton(btn);
  }

  function flashButton(btn) {
    const original = btn.firstChild.nodeValue;
    btn.classList.add('is-added');
    btn.firstChild.nodeValue = 'Added';
    setTimeout(() => {
      btn.classList.remove('is-added');
      btn.firstChild.nodeValue = original;
    }, 1100);
  }

  function flyToCart(card) {
    const mug = card.querySelector('.mug-svg');
    const mugRect = mug.getBoundingClientRect();
    const cartRect = cartBtn.getBoundingClientRect();

    const fly = document.createElement('div');
    fly.className = 'fly';
    fly.style.color = getComputedStyle(card).getPropertyValue('--mug-color');
    fly.style.left = `${mugRect.left + mugRect.width / 2 - 28}px`;
    fly.style.top = `${mugRect.top + mugRect.height / 2 - 28}px`;
    fly.innerHTML = '<svg viewBox="0 0 150 120"><use href="#mug"/></svg>';
    document.body.appendChild(fly);

    const targetX = cartRect.left + cartRect.width / 2 - (mugRect.left + mugRect.width / 2);
    const targetY = cartRect.top + cartRect.height / 2 - (mugRect.top + mugRect.height / 2);

    fly.animate(
      [
        { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        { transform: `translate(${targetX * 0.4}px, ${targetY - 120}px) scale(.85) rotate(-25deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${targetX}px, ${targetY}px) scale(.1) rotate(-90deg)`, opacity: 0, offset: 1 },
      ],
      { duration: 750, easing: 'cubic-bezier(.5, -0.2, .7, 1)' }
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
      .map(
        (item) => `
        <div class="cart-item" data-key="${item.key}">
          <div class="cart-item__thumb" style="color:${item.mugColor}">
            <svg viewBox="0 0 150 120"><use href="#mug"/></svg>
          </div>
          <div class="cart-item__info">
            <h3 class="cart-item__name">${item.name}</h3>
            <p class="cart-item__meta">${item.color} · ${item.size}</p>
            <div class="cart-item__bottom">
              <div class="qty">
                <button data-act="dec" aria-label="Decrease">−</button>
                <span>${item.qty}</span>
                <button data-act="inc" aria-label="Increase">+</button>
              </div>
              <span class="cart-item__price">$${item.price * item.qty}</span>
            </div>
          </div>
        </div>`
      )
      .join('');
  }

  cartItemsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const key = btn.closest('.cart-item').dataset.key;
    const item = cart.find((i) => i.key === key);
    if (!item) return;
    if (btn.dataset.act === 'inc') item.qty += 1;
    else item.qty -= 1;
    if (item.qty <= 0) cart.splice(cart.indexOf(item), 1);
    renderCart();
  });

  renderCart();
})();
