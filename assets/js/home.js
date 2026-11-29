(function () {
  "use strict";

  const gridEl = document.getElementById("productGrid");
  const loadingEl = document.getElementById("productsLoading");
  const errorEl = document.getElementById("productsError");
  const selectEl = document.getElementById("productSelect");
  const quantityEl = document.getElementById("quantity");
  const summaryEl = document.getElementById("homeOrderSummary");
  let products = [];

  function formatDa(value) {
    return window.DZStoreFormatDa ? window.DZStoreFormatDa(value) : String(value) + " دج";
  }

  // Isolated LTR price markup (see order-form.js): amount left, currency right.
  function priceHtml(value, className) {
    if (window.DZStorePriceHtml) return window.DZStorePriceHtml(value, className);
    return '<span class="' + className + '" dir="ltr">' + formatDa(value) + "</span>";
  }

  function pricePlain(value) {
    return window.DZStorePricePlain ? window.DZStorePricePlain(value) : formatDa(value);
  }

  function escapeHtml(value) {
    return window.DZStoreEscapeHtml ? window.DZStoreEscapeHtml(value) : String(value);
  }

  function availabilityLabel(product) {
    return product.orderable ? "متوفر للطلب" : "التوفر غير مؤكد";
  }

  function renderProducts() {
    if (!gridEl) return;
    if (!products.length) {
      gridEl.innerHTML = '<div class="empty-state">لا توجد منتجات منشورة حالياً.</div>';
      return;
    }

    gridEl.innerHTML = products
      .slice()
      .sort(function (a, b) {
        if (a.orderable === b.orderable) return String(a.name).localeCompare(String(b.name), "ar");
        return a.orderable ? -1 : 1;
      })
      .map(function (p) {
        const image = p.images && p.images.length ? p.images[0] : "assets/img/placeholder.svg";
        return (
          '<a class="product-card" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
            '<div class="product-thumb"><img src="' + escapeHtml(image) + '" alt="' + escapeHtml(p.name) + '" loading="lazy" onerror="this.src=\'assets/img/placeholder.svg\'"></div>' +
            '<div class="product-body">' +
              "<h3>" + escapeHtml(p.name) + "</h3>" +
              '<div class="product-meta">' +
                '<div class="price-line">' + (p.priceDa === null ? '<span class="price">غير متوفر</span>' : priceHtml(p.priceDa, "price")) + "</div>" +
                '<div class="status-line"><span class="badge ' + (p.orderable ? "badge-available" : "badge-unverified") + '">' + availabilityLabel(p) + "</span></div>" +
              "</div>" +
            "</div>" +
            '<span class="product-card-wa" role="button" tabindex="0" data-wa-id="' + escapeHtml(p.id) + '" data-wa-name="' + escapeHtml(p.name) + '" data-wa-price="' + escapeHtml(p.priceDa === null ? "السعر غير متوفر" : pricePlain(p.priceDa)) + '" aria-label="تواصل عبر واتساب بخصوص ' + escapeHtml(p.name) + '" title="تواصل عبر واتساب">📱</span>' +
          "</a>"
        );
      })
      .join("");
  }

  function populateSelect() {
    if (!selectEl) return;
    const options = ['<option value="">اختر المنتج</option>'];
    products.forEach(function (p) {
      const label = p.name + " — " + (p.priceDa === null ? "السعر غير متوفر" : pricePlain(p.priceDa));
      options.push(
        '<option value="' + escapeHtml(p.id) + '"' + (p.orderable ? "" : " disabled") + ">" +
          escapeHtml(label) + (p.orderable ? "" : " (غير متاح للطلب)") +
        "</option>"
      );
    });
    selectEl.innerHTML = options.join("");
  }

  function updateSummary() {
    if (!summaryEl || !selectEl) return;
    const selected = products.find(function (p) {
      return String(p.id) === String(selectEl.value);
    });
    if (!selected) {
      summaryEl.textContent = "اختر منتجاً لعرض السعر النهائي.";
      return;
    }
    if (!selected.orderable) {
      summaryEl.textContent = "هذا المنتج غير متاح للطلب حالياً لأن التوفر غير مؤكد.";
      return;
    }
    const qty = Math.max(1, Math.min(10, Number(quantityEl && quantityEl.value) || 1));
    const total = Number(selected.priceDa) * qty;
    summaryEl.innerHTML =
      '<span class="summary-line"><span class="summary-label">سعر الوحدة:</span> ' + priceHtml(selected.priceDa, "price-inline") + "</span>" +
      '<span class="summary-line"><span class="summary-label">المجموع:</span> ' + priceHtml(total, "price-inline") + ' <span class="summary-note">(دون التوصيل)</span></span>';
  }

  // Published products are also committed to this repository as a static
  // fallback. The n8n API stays authoritative when online; when it is offline
  // the storefront still shows the products that were actually published.
  async function loadPublishedFallback() {
    try {
      const res = await fetch("assets/data/published-products.json", { cache: "no-store" });
      if (!res.ok) return [];
      const data = await res.json();
      return (data && data.products) || [];
    } catch (error) {
      console.warn("Published catalog fallback unavailable", error);
      return [];
    }
  }

  function showProducts() {
    renderProducts();
    if (window.DZStoreDiscuter) window.DZStoreDiscuter.attachCards(products);
    populateSelect();
    updateSummary();
  }

  async function load() {
    if (loadingEl) loadingEl.classList.remove("hidden");
    if (errorEl) errorEl.classList.add("hidden");

    try {
      const data = await window.DZStoreAPI.getProducts();
      products = (data && data.products) || [];
      if (!products.length) products = await loadPublishedFallback();
      showProducts();
      if (loadingEl) loadingEl.classList.add("hidden");
    } catch (error) {
      console.error(error);
      products = await loadPublishedFallback();
      if (products.length) {
        showProducts();
        if (loadingEl) loadingEl.classList.add("hidden");
        return;
      }
      if (loadingEl) loadingEl.classList.add("hidden");
      if (errorEl) {
        errorEl.classList.remove("hidden");
        errorEl.textContent = "تعذر تحميل المنتجات حالياً. تحقق من اتصالك ثم أعد تحميل الصفحة.";
      }
    }
  }

  function openProductWhatsApp(el) {
    if (!el || !window.DZStoreWhatsAppUrl || !window.DZSTORE_CONFIG) return;
    const cfg = window.DZSTORE_CONFIG;
    const name = el.getAttribute("data-wa-name") || "";
    const price = el.getAttribute("data-wa-price") || "";
    const id = el.getAttribute("data-wa-id") || "";
    const url = cfg.siteBase + "/product.html?id=" + encodeURIComponent(id);
    const message = "مرحبا DZStoreX، نبغي معلومات على المنتج:\n" + name + "\n" + price + "\n" + url;
    const a = document.createElement("a");
    a.href = window.DZStoreWhatsAppUrl(message);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  if (gridEl) {
    gridEl.addEventListener("click", function (event) {
      const target = event.target && event.target.closest ? event.target.closest(".product-card-wa") : null;
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      openProductWhatsApp(target);
    });
    gridEl.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== " ") return;
      const target = event.target && event.target.closest ? event.target.closest(".product-card-wa") : null;
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      openProductWhatsApp(target);
    });
  }

  if (selectEl) selectEl.addEventListener("change", updateSummary);
  if (quantityEl) quantityEl.addEventListener("input", updateSummary);

  window.initDZOrderForm({
    formId: "orderForm",
    messageId: "formMessage",
    resultId: "orderResult",
    source: "homepage",
    getProductId: function () {
      return selectEl ? selectEl.value : "";
    }
  });

  load();
})();
