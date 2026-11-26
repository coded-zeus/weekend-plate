(() => {
  const S = window.SHOP;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const money = (n) => S.symbol + Math.round(n).toLocaleString("en-NG");
  const demoMode = !S.paystackPublicKey || S.paystackPublicKey.includes("xxxx");
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const fmtDate = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  const MENU = S.menu.filter((m) => m.available !== false);

  // ── brand / config text ──
  $$("[data-brand]").forEach((el) => (el.textContent = S.brand));
  const fromPrice = Math.min(...(MENU.length ? MENU : S.menu).map((m) => m.price));
  $$("[data-price]").forEach((el) => (el.textContent = money(fromPrice)));
  document.title = `${S.brand} — order this week, delivered at the weekend`;
  $("#year").textContent = new Date().getFullYear();
  $("#demoBanner").hidden = !demoMode;
  $("#deliveryFeeText").textContent = S.deliveryFee ? `${money(S.deliveryFee)} flat fee` : "Free";
  $("#pickupChoice").hidden = !S.pickupAvailable;
  $("#pickupNote").textContent = S.pickupNote;
  $("#waLink").href = `https://wa.me/${S.whatsapp}`;
  // hero plate: one photo, or rotate through the dish photos
  const plateImgs = [...new Set([S.heroImage, ...S.menu.map((m) => m.image)].filter(Boolean))];
  const heroImg = $("#heroImg");
  if (!plateImgs.length) {
    heroImg.hidden = true;
    $("#heroFallback").hidden = false;
  } else {
    heroImg.src = plateImgs[0];
    if (plateImgs.length > 1) {
      let i = 0;
      setInterval(() => {
        i = (i + 1) % plateImgs.length;
        heroImg.classList.add("swap");
        setTimeout(() => {
          heroImg.src = plateImgs[i];
          heroImg.classList.remove("swap");
        }, 450);
      }, 4500);
    }
  }
  if (S.instagram) {
    $("#igLink").hidden = false;
    $("#igLink").href = `https://instagram.com/${S.instagram}`;
  }
  const hour12 = `${S.cutoff.hour % 12 || 12}${S.cutoff.hour < 12 ? "am" : "pm"}`;
  const cutoffText = `${DAYS[S.cutoff.day]} ${hour12}`;
  $$("[data-cutoff-text]").forEach((el) => (el.textContent = cutoffText));

  // ── weekly cycle: next cutoff, then the Saturday & Sunday after it ──
  function cycle() {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() + ((S.cutoff.day - now.getDay() + 7) % 7));
    cutoff.setHours(S.cutoff.hour, 0, 0, 0);
    if (cutoff <= now) cutoff.setDate(cutoff.getDate() + 7);
    const sat = new Date(cutoff);
    sat.setDate(cutoff.getDate() + ((6 - cutoff.getDay() + 7) % 7 || 7));
    sat.setHours(12, 0, 0, 0);
    const sun = new Date(sat);
    sun.setDate(sat.getDate() + 1);
    return { cutoff, sat, sun };
  }
  let C = cycle();

  function renderDays() {
    const days = [C.sat, C.sun];
    $("#dayChoices").innerHTML = days
      .map(
        (d, i) => `<label class="choice"><input type="radio" name="day" value="${fmtDate(d)}" ${i === 0 ? "checked" : ""}>
        <span><b>${DAYS[d.getDay()]}</b><small>${d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</small></span></label>`
      )
      .join("");
    const range = `${C.sat.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${C.sun.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`;
    $("#heroPill").textContent = `Taking orders for the weekend of ${range}`;
    $("#cdNote").textContent = `Order by ${cutoffText} for delivery on ${fmtDate(C.sat)} or ${fmtDate(C.sun)}.`;
    $("#sumCutoff").textContent = `Order by ${cutoffText}`;
  }

  function tick() {
    let ms = C.cutoff - Date.now();
    if (ms <= 0) {
      C = cycle();
      renderDays();
      update();
      ms = C.cutoff - Date.now();
    }
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    $("#cdD").textContent = d;
    $("#cdH").textContent = String(h).padStart(2, "0");
    $("#cdM").textContent = String(m).padStart(2, "0");
    $("#cdS").textContent = String(s % 60).padStart(2, "0");
  }

  // ── menu & cart ──
  const form = $("#orderForm");
  const menuEl = $("#menu");
  const tiers = [...(S.bulkTiers || [])].sort((a, b) => a.min - b.min);
  const tierFor = (q) => tiers.filter((t) => q >= t.min).pop();
  const cart = {};
  const resetCart = () => MENU.forEach((m, i) => (cart[m.id] = i === 0 ? 1 : 0));
  resetCart();

  menuEl.innerHTML = S.menu
    .map((m) => {
      const out = m.available === false;
      return `<div class="menu-item${out ? " sold-out" : ""}" data-id="${m.id}">
        ${m.image ? `<img class="dish-img" src="${m.image}" alt="">` : `<div class="dish-art" aria-hidden="true">${m.emoji || "🍽️"}</div>`}
        <div class="dish-info">
          <div class="dish-top"><h3>${m.name}</h3><b class="dish-price">${money(m.price)}<small>/plate</small></b></div>
          <p>${m.desc || ""}</p>
          ${m.tags?.length ? `<div class="tags">${m.tags.map((t) => `<span>${t}</span>`).join("")}</div>` : ""}
        </div>
        ${
          out
            ? `<span class="sold-out-tag">Sold out</span>`
            : `<div class="stepper">
          <button type="button" data-step="-1" aria-label="Fewer plates of ${m.name}">−</button>
          <input type="number" inputmode="numeric" min="0" max="${S.maxQty}" value="${cart[m.id]}" aria-label="Plates of ${m.name}">
          <button type="button" data-step="1" aria-label="More plates of ${m.name}">+</button>
        </div>`
        }
      </div>`;
    })
    .join("");

  const qtyInputFor = (id) => $(`.menu-item[data-id="${id}"] input`, menuEl);

  function setQty(id, q, bump = true) {
    cart[id] = Math.min(S.maxQty, Math.max(0, q || 0));
    const input = qtyInputFor(id);
    input.value = cart[id];
    if (bump) {
      input.classList.remove("bump");
      void input.offsetWidth;
      input.classList.add("bump");
    }
    update();
  }

  menuEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-step]");
    if (!btn) return;
    const id = btn.closest(".menu-item").dataset.id;
    setQty(id, cart[id] + +btn.dataset.step);
  });
  menuEl.addEventListener("input", (e) => {
    const item = e.target.closest(".menu-item");
    if (!item) return;
    cart[item.dataset.id] = Math.min(S.maxQty, Math.max(0, parseInt(e.target.value, 10) || 0));
    update();
  });
  menuEl.addEventListener("focusout", (e) => {
    const item = e.target.closest(".menu-item");
    if (item && e.target.matches("input")) e.target.value = cart[item.dataset.id];
  });

  function calc() {
    const lines = MENU.filter((m) => cart[m.id] > 0).map((m) => ({ name: m.name, qty: cart[m.id], amount: cart[m.id] * m.price }));
    const qty = lines.reduce((n, l) => n + l.qty, 0);
    const subtotal = lines.reduce((n, l) => n + l.amount, 0);
    const method = form.elements.method.value;
    const tier = tierFor(qty);
    const discount = tier ? Math.round((subtotal * tier.off) / 100) : 0;
    const delivery = method === "delivery" ? S.deliveryFee : 0;
    return { lines, qty, method, tier, subtotal, discount, delivery, total: subtotal - discount + delivery, day: form.elements.day.value };
  }

  function update() {
    const o = calc();
    const sumLines = $("#sumLines");
    sumLines.textContent = "";
    if (!o.lines.length) {
      const empty = document.createElement("p");
      empty.className = "sum-empty";
      empty.textContent = "Nothing added yet.";
      sumLines.append(empty);
    }
    o.lines.forEach((l) => {
      const row = document.createElement("div");
      row.className = "sum-line";
      const name = document.createElement("span");
      const amt = document.createElement("b");
      name.textContent = `${l.qty} × ${l.name}`;
      amt.textContent = money(l.amount);
      row.append(name, amt);
      sumLines.append(row);
    });
    $("#sumDiscountRow").hidden = !o.discount;
    if (o.tier) $("#sumDiscountLabel").textContent = `Bulk discount (${o.tier.off}%)`;
    $("#sumDiscount").textContent = `−${money(o.discount)}`;
    $("#sumMethod").textContent = o.method === "delivery" ? "Delivery" : "Pickup";
    $("#sumDelivery").textContent = o.delivery ? money(o.delivery) : "Free";
    const total = o.qty ? o.total : 0;
    $("#sumTotal").textContent = $("#payAmount").textContent = $("#mbTotal").textContent = money(total);
    $("#sumDay").textContent = `${o.method === "delivery" ? "Delivery" : "Pickup"} · ${o.day}`;
    $("#mbItems").textContent = `${o.qty} plate${o.qty === 1 ? "" : "s"}`;

    const next = tiers.find((t) => t.min > o.qty);
    $("#bulkHint").innerHTML = next
      ? `Add ${next.min - o.qty} more plate${next.min - o.qty > 1 ? "s" : ""} to get <b>${next.off}% off</b>.`
      : o.tier
      ? `<b>${o.tier.off}% bulk discount applied.</b>`
      : "";

    const pickup = o.method === "pickup";
    $("#addressFields").hidden = pickup;
    $("#pickupNote").hidden = !pickup;
    ["address", "area"].forEach((n) => (form.elements[n].required = !pickup));
  }
  form.addEventListener("change", update);

  // remember customer details on this device
  const SAVE = ["name", "phone", "email", "address", "area", "landmark"];
  try {
    const saved = JSON.parse(localStorage.getItem("customer") || "{}");
    SAVE.forEach((n) => saved[n] && (form.elements[n].value = saved[n]));
  } catch {}

  // ── checkout ──
  const errorBox = $("#formError");
  const payBtn = $("#payBtn");
  const showError = (msg) => {
    errorBox.textContent = msg;
    errorBox.hidden = !msg;
  };
  form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("invalid"));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    showError("");
    const o = calc();
    if (!o.qty) {
      showError("Add at least one plate to your order first.");
      menuEl.scrollIntoView({ block: "center" });
      return;
    }
    const bad = $$(".field input, .field textarea", form).filter((el) => !el.closest("[hidden]") && !el.checkValidity());
    $$(".field", form).forEach((f) => f.classList.remove("invalid"));
    if (bad.length) {
      bad.forEach((el) => el.closest(".field").classList.add("invalid"));
      showError("Please fill in the highlighted fields.");
      bad[0].focus();
      return;
    }

    const f = Object.fromEntries(new FormData(form).entries());
    const order = {
      ...o,
      ref: `ORD-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, "0")}`,
      items: o.lines.map((l) => `${l.qty} × ${l.name}`),
      name: f.name.trim(),
      phone: f.phone.trim(),
      email: f.email.trim(),
      address: o.method === "delivery" ? [f.address, f.area, f.landmark].map((v) => v.trim()).filter(Boolean).join(", ") : "Pickup",
      note: f.note.trim(),
    };
    try {
      localStorage.setItem("customer", JSON.stringify(Object.fromEntries(SAVE.map((n) => [n, f[n]]))));
    } catch {}

    const reset = () => {
      payBtn.disabled = false;
      payBtn.firstChild.textContent = "Pay ";
    };
    payBtn.disabled = true;
    payBtn.firstChild.textContent = "Opening payment… ";

    if (demoMode) {
      setTimeout(() => (reset(), success(order)), 1200);
      return;
    }
    if (!window.PaystackPop) {
      reset();
      showError("Payment couldn't load. Check your connection and try again.");
      return;
    }

    const field = (label, value) => ({ display_name: label, variable_name: label.toLowerCase().replace(/\W+/g, "_"), value });
    const [firstName, ...rest] = order.name.split(/\s+/);
    new PaystackPop().newTransaction({
      key: S.paystackPublicKey,
      email: order.email,
      amount: order.total * 100,
      currency: S.currency,
      reference: order.ref,
      firstName,
      lastName: rest.join(" "),
      phone: order.phone,
      // Everything the kitchen needs shows up on the transaction in the Paystack dashboard.
      metadata: {
        custom_fields: [
          field("Customer", order.name),
          field("Phone", order.phone),
          field("Order", order.items.join(", ")),
          field("Method", order.method),
          field("Day", order.day),
          field("Address", order.address),
          field("Note", order.note || "—"),
        ],
      },
      onSuccess: () => (reset(), success(order)),
      onCancel: () => (reset(), showError("Payment was cancelled — your order hasn't been placed yet.")),
      onError: (err) => (reset(), showError(err?.message || "Payment failed. Please try again.")),
    });
  });

  // ── success ──
  const modal = $("#successModal");
  function success(o) {
    $("#successText").textContent = `Thank you, ${o.name.split(/\s+/)[0]}. Your order is booked for ${o.day}.`;
    const rows = [
      ["Order ref", o.ref],
      ["Order", o.items.join(", ")],
      [o.method === "delivery" ? "Deliver to" : "Collection", o.address],
      ["When", o.day],
      ["Paid", money(o.total) + (demoMode ? " (demo)" : "")],
    ];
    const receipt = $("#receipt");
    receipt.textContent = "";
    rows.forEach(([k, v]) => {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v;
      receipt.append(dt, dd);
    });
    const msg = [
      `Hello, I just paid for an order.`,
      `Ref: ${o.ref}`,
      `Name: ${o.name}`,
      `Phone: ${o.phone}`,
      `Order:`,
      ...o.items.map((i) => `• ${i}`),
      `${o.method === "delivery" ? "Deliver to" : "Method"}: ${o.address}`,
      `Day: ${o.day}`,
      o.note && `Note: ${o.note}`,
      `Total paid: ${money(o.total)}`,
    ].filter(Boolean).join("\n");
    $("#successWa").href = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(msg)}`;
    modal.hidden = false;
    confetti();
    resetCart();
    MENU.forEach((m) => (qtyInputFor(m.id).value = cart[m.id]));
    form.elements.note.value = "";
    update();
  }
  $("#successClose").addEventListener("click", () => (modal.hidden = true));
  modal.addEventListener("click", (e) => e.target === modal && (modal.hidden = true));

  function confetti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bits = ["🍽️", "🍗", "🍅", "🌶️", "🎉", "✨"];
    for (let i = 0; i < 36; i++) {
      const el = document.createElement("span");
      el.className = "confetti";
      el.textContent = bits[i % bits.length];
      el.style.left = Math.random() * 100 + "vw";
      el.style.animationDuration = 2 + Math.random() * 2.5 + "s";
      el.style.animationDelay = Math.random() * 0.8 + "s";
      document.body.append(el);
      el.addEventListener("animationend", () => el.remove());
    }
  }

  // ── animations ──
  if (window.lottie && window.LOTTIES) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    $$("[data-lottie]").forEach((el) => {
      const animationData = window.LOTTIES[el.dataset.lottie];
      if (!animationData) return;
      const anim = lottie.loadAnimation({ container: el, renderer: "svg", loop: true, autoplay: !still, animationData });
      if (still) anim.goToAndStop(anim.totalFrames / 2, true);
    });
  }

  // ── page chrome ──
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => en.isIntersecting && (en.target.classList.add("in"), io.unobserve(en.target))),
    { threshold: 0.12 }
  );
  $$(".reveal").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 70}ms`;
    io.observe(el);
  });
  addEventListener("scroll", () => $("#nav").classList.toggle("scrolled", scrollY > 20), { passive: true });
  new IntersectionObserver(([en]) => $("#mobileBar").classList.toggle("hide", en.isIntersecting), { threshold: 0.15 }).observe($("#summary"));

  renderDays();
  update();
  tick();
  setInterval(tick, 1000);
})();
