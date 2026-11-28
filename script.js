/**
 * Bakso Asa Wonogiri — Interactive Menu Filtering, Testimonials Carousel,
 * and Quick WhatsApp Order Builder.
 */

(() => {
  const WHATSAPP_NUMBER = "6285782208290";

  // Format IDR currency cleanly
  const formatRupiah = (amount) =>
    "Rp " + Number(amount).toLocaleString("id-ID");

  const formatItemPrice = (amount) =>
    Number(amount) === 0 ? "Gratis" : formatRupiah(amount);

  // ---------- Sticky Header Shadow ----------
  const header = document.getElementById("site-header");
  window.addEventListener(
    "scroll",
    () => {
      if (!header) return;
      header.classList.toggle("scrolled", window.scrollY > 12);
    },
    { passive: true }
  );

  // ---------- Mobile Navigation Toggle ----------
  const mobileMenuBtn = document.getElementById("mobile-menu-btn");
  const mobileNav = document.getElementById("mobile-nav");

  if (mobileMenuBtn && mobileNav) {
    mobileMenuBtn.addEventListener("click", () => {
      const isOpen = !mobileNav.hidden;
      mobileNav.hidden = isOpen;
      mobileMenuBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.hidden = true;
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // ---------- Menu Category Filtering ----------
  const filterButtons = document.querySelectorAll(".filter-pill");
  const menuGroups = document.querySelectorAll(".menu-group");

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });

      menuGroups.forEach((group) => {
        const match = filter === "all" || group.dataset.category === filter;
        group.classList.toggle("is-hidden", !match);
      });
    });
  });

  // ---------- Toast Helper ----------
  const toastEl = document.getElementById("toast");
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  // ---------- Quick Order Cart State ----------
  const cart = new Map();
  const cartCountEl = document.getElementById("cart-count");
  const cartItemsEl = document.getElementById("cart-items");
  const cartTotalEl = document.getElementById("cart-total");
  const cartDrawer = document.getElementById("cart-drawer");
  const cartBackdrop = document.getElementById("cart-backdrop");
  const orderNotesInput = document.getElementById("order-notes");

  function openDrawer() {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.hidden = false;
    cartBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.hidden = true;
    cartBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function renderCart() {
    let totalCount = 0;
    let totalPrice = 0;

    cart.forEach((item) => {
      totalCount += item.qty;
      totalPrice += item.price * item.qty;
    });

    if (cartCountEl) cartCountEl.textContent = String(totalCount);
    if (cartTotalEl) cartTotalEl.textContent = formatRupiah(totalPrice);
    if (!cartItemsEl) return;

    if (cart.size === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <p><strong>Belum ada bakso di pesananmu.</strong></p>
          <p>Pilih menu favorit di atas untuk kirim pesanan cepat ke WhatsApp warung.</p>
        </div>
      `;
      return;
    }

    cartItemsEl.innerHTML = "";
    cart.forEach((item, id) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <span>${formatItemPrice(item.price * item.qty)}</span>
        </div>
        <div class="qty-controls">
          <button type="button" class="qty-btn" data-action="dec" data-id="${id}" aria-label="Kurangi ${item.name}">−</button>
          <span>${item.qty}</span>
          <button type="button" class="qty-btn" data-action="inc" data-id="${id}" aria-label="Tambah ${item.name}">+</button>
        </div>
      `;
      cartItemsEl.appendChild(row);
    });
  }

  document.querySelectorAll(".btn-add").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.id;
      const name = btn.dataset.name;
      const price = Number(btn.dataset.price);
      if (!id || !name) return;

      const existing = cart.get(id);
      if (existing) {
        existing.qty += 1;
      } else {
        cart.set(id, { name, price, qty: 1 });
      }
      renderCart();
      showToast(`${name} ditambahkan ke pesanan`);
    });
  });

  if (cartItemsEl) {
    cartItemsEl.addEventListener("click", (event) => {
      const target = event.target.closest(".qty-btn");
      if (!target) return;
      const id = target.dataset.id;
      const action = target.dataset.action;
      const item = cart.get(id);
      if (!item) return;

      if (action === "inc") {
        item.qty += 1;
      } else if (action === "dec") {
        item.qty -= 1;
        if (item.qty <= 0) cart.delete(id);
      }
      renderCart();
    });
  }

  document.getElementById("cart-trigger")?.addEventListener("click", openDrawer);
  document.getElementById("open-cart-from-order")?.addEventListener("click", openDrawer);
  document.getElementById("close-drawer")?.addEventListener("click", closeDrawer);
  cartBackdrop?.addEventListener("click", closeDrawer);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && cartDrawer && !cartDrawer.hidden) {
      closeDrawer();
    }
  });

  // Send formatted WhatsApp order
  document.getElementById("send-wa-order")?.addEventListener("click", () => {
    let messageLines = ["Halo Bakso Asa Wonogiri, saya mau pesan:"];
    let total = 0;

    if (cart.size === 0) {
      messageLines = [
        "Halo Bakso Asa Wonogiri, saya ingin bertanya tentang menu & pemesanan hari ini.",
      ];
    } else {
      cart.forEach((item) => {
        const subtotal = item.price * item.qty;
        total += subtotal;
        messageLines.push(`- ${item.qty}x ${item.name} (${formatItemPrice(subtotal)})`);
      });
      messageLines.push(`Total Estimasi: ${formatRupiah(total)}`);
      const note = orderNotesInput?.value.trim();
      if (note) {
        messageLines.push(`Catatan: ${note}`);
      }
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      messageLines.join("\n")
    )}`;
    window.open(url, "_blank", "noopener,noreferrer");
  });

  // ---------- Testimonials Carousel Scroll ----------
  const track = document.getElementById("testimonials-track");
  const prevBtn = document.getElementById("prev-review");
  const nextBtn = document.getElementById("next-review");

  if (track && prevBtn && nextBtn) {
    const scrollAmount = () => Math.max(track.clientWidth * 0.65, 300);

    prevBtn.addEventListener("click", () => {
      track.scrollBy({ left: -scrollAmount(), behavior: "smooth" });
    });

    nextBtn.addEventListener("click", () => {
      track.scrollBy({ left: scrollAmount(), behavior: "smooth" });
    });
  }

  renderCart();
})();
