(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const productId = String(params.get("id") || "").trim();

  const loadingEl = document.getElementById("productLoading");
  const errorEl = document.getElementById("productError");
  const contentEl = document.getElementById("productContent");
  const galleryMain = document.getElementById("galleryMain");
  const thumbsEl = document.getElementById("galleryThumbs");
  const titleEl = document.getElementById("productTitle");
  const priceEl = document.getElementById("productPrice");
  const availabilityEl = document.getElementById("productAvailability");
  const descriptionEl = document.getElementById("productDescription");
  const ctaBtn = document.getElementById("orderNowBtn");
  const orderSection = document.getElementById("orderSection");
  const summaryEl = document.getElementById("productOrderSummary");
  const quantityEl = document.getElementById("productQuantity");
  const orderForm = document.getElementById("orderForm");
  let currentProduct = null;

  function formatDa(value) {
    return window.DZStoreFormatDa ? window.DZStoreFormatDa(value) : String(value) + " دج";
  }

  // Isolated LTR price markup (see order-form.js): amount left, currency right.
  function priceHtml(value, className) {
    if (window.DZStorePriceHtml) return window.DZStorePriceHtml(value, className);
    return '<span class="' + className + '" dir="ltr">' + formatDa(value) + "</span>";
  }

  function priceInnerHtml(value) {
    if (window.DZStorePriceInnerHtml) return window.DZStorePriceInnerHtml(value);
    return formatDa(value);
  }

  function escapeHtml(value) {
    return window.DZStoreEscapeHtml ? window.DZStoreEscapeHtml(value) : String(value);
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    try {
      return date.toLocaleDateString("ar-DZ", { year: "numeric", month: "long", day: "numeric" });
    } catch (e) {
      return date.toISOString().slice(0, 10);
    }
  }

  function showError(message) {
    if (loadingEl) loadingEl.classList.add("hidden");
    if (contentEl) contentEl.classList.add("hidden");
    if (errorEl) {
      errorEl.classList.remove("hidden");
      errorEl.innerHTML = '<div class="empty-state">' + escapeHtml(message) + '<br><a href="index.html">العودة إلى الصفحة الرئيسية</a></div>';
    }
  }

  function renderGallery(images) {
    if (!galleryMain || !thumbsEl) return;
    const list = images && images.length ? images : ["assets/img/placeholder.svg"];

    galleryMain.innerHTML = '<img id="mainImage" src="' + escapeHtml(list[0]) + '" alt="' + escapeHtml(currentProduct.name) + '">';
    thumbsEl.innerHTML = list
      .map(function (src, index) {
        return (
          '<button type="button" class="' + (index === 0 ? "active" : "") + '" data-index="' + index + '" aria-label="صورة ' + (index + 1) + '">' +
            '<img src="' + escapeHtml(src) + '" alt="" loading="lazy">' +
          "</button>"
        );
      })
      .join("");

    const mainImage = document.getElementById("mainImage");
    if (mainImage) {
      mainImage.onerror = function () {
        mainImage.src = "assets/img/placeholder.svg";
      };
    }

    thumbsEl.querySelectorAll("button").forEach(function (button) {
      button.addEventListener("click", function () {
        const index = Number(button.dataset.index || 0);
        if (mainImage) mainImage.src = list[index];
        thumbsEl.querySelectorAll("button").forEach(function (b) {
          b.classList.remove("active");
        });
        button.classList.add("active");
      });
    });
  }

  function updateSummary() {
    if (!summaryEl || !currentProduct) return;
    const qty = Math.max(1, Math.min(10, Number(quantityEl && quantityEl.value) || 1));
    const total = Number(currentProduct.priceDa) * qty;
    summaryEl.innerHTML =
      '<span class="summary-line"><span class="summary-label">سعر الوحدة:</span> ' + priceHtml(currentProduct.priceDa, "price-inline") + "</span>" +
      '<span class="summary-line"><span class="summary-label">المجموع:</span> ' + priceHtml(total, "price-inline") + ' <span class="summary-note">(دون التوصيل)</span></span>';
  }

  function renderProduct(product) {
    const cfg = window.DZSTORE_CONFIG;
    currentProduct = product;
    document.title = product.name + " | DZStoreX";

    if (titleEl) titleEl.textContent = product.name;
    if (priceEl) priceEl.innerHTML = product.priceDa === null ? "السعر غير متوفر" : priceInnerHtml(product.priceDa);
    if (descriptionEl) {
      descriptionEl.textContent = product.description && product.description.trim()
        ? product.description
        : "الوصف التفصيلي غير متوفر حالياً. يمكنك سؤال المساعد أو التواصل مع الفريق.";
    }

    if (availabilityEl) {
      if (product.orderable) {
        const verified = formatDate(product.stockVerifiedAt);
        availabilityEl.className = "availability-note available";
        availabilityEl.innerHTML =
          '<span class="badge badge-available">متوفر للطلب</span>' +
          '<span class="availability-text">' +
            (verified ? "تم التحقق من التوفر بتاريخ " + escapeHtml(verified) + "." : "التوفر مؤكد من المتجر.") +
          "</span>";
      } else {
        availabilityEl.className = "availability-note unverified";
        availabilityEl.innerHTML =
          '<span class="badge badge-unverified">التوفر غير مؤكد</span>' +
          '<span class="availability-text">الطلب غير متاح حالياً لهذا المنتج. يمكنك سؤال المساعد أو التواصل مع الفريق.</span>';
      }
    }

    renderGallery(product.images);

    const marketplaceLink = document.getElementById("marketplaceLink");
    if (marketplaceLink) {
      if (product.marketplaceUrl) {
        marketplaceLink.href = product.marketplaceUrl;
        marketplaceLink.classList.remove("hidden");
      } else {
        marketplaceLink.classList.add("hidden");
        marketplaceLink.removeAttribute("href");
      }
    }

    // Open Graph metadata so Facebook/WhatsApp link previews show the real product image.
    try {
      const setMeta = function (property, content) {
        let el = document.querySelector('meta[property="' + property + '"]');
        if (!el) {
          el = document.createElement("meta");
          el.setAttribute("property", property);
          document.head.appendChild(el);
        }
        el.setAttribute("content", content || "");
      };
      const ogUrl = cfg.siteBase + "/product.html?id=" + encodeURIComponent(product.id);
      setMeta("og:title", product.name);
      setMeta("og:description", product.description || product.name);
      setMeta("og:url", ogUrl);
      setMeta("og:type", "product");
      if (product.images && product.images.length) setMeta("og:image", product.images[0]);
    } catch (e) {
      /* previews are optional */
    }

    const waProductLink = document.getElementById("whatsappProductLink");
    if (waProductLink && window.DZStoreWhatsAppUrl) {
      const price = product.priceDa === null || product.priceDa === undefined
        ? "السعر غير متوفر"
        : window.DZStorePricePlain
          ? window.DZStorePricePlain(product.priceDa)
          : String(product.priceDa) + " دج";
      const productUrl = cfg.siteBase + "/product.html?id=" + encodeURIComponent(product.id);
      const message = "مرحبا DZStoreX، نبغي معلومات على المنتج:\n" + product.name + "\n" + price + "\n" + productUrl;
      waProductLink.href = window.DZStoreWhatsAppUrl(message);
      waProductLink.setAttribute("aria-label", "تواصل عبر واتساب بخصوص " + product.name);
    }

    if (ctaBtn) {
      if (product.orderable) {
        ctaBtn.disabled = false;
        ctaBtn.textContent = "اطلب الآن";
        ctaBtn.addEventListener("click", function () {
          if (orderSection) orderSection.scrollIntoView({ behavior: "smooth", block: "start" });
          const nameInput = orderForm && orderForm.querySelector('input[name="fullName"]');
          if (nameInput) setTimeout(function () { nameInput.focus(); }, 350);
        });
      } else {
        ctaBtn.disabled = true;
        ctaBtn.textContent = "غير متاح للطلب حالياً";
        if (orderSection) orderSection.classList.add("hidden");
      }
    }

    if (window.DZStoreDiscuter) {
      window.DZStoreDiscuter.attachProduct({
        id: product.id,
        name: product.name,
        url: cfg.siteBase + "/product.html?id=" + encodeURIComponent(product.id),
        variantId: product.variantId || "",
        variants: product.variants || []
      });
    }

    if (window.DZStoreChat) {
      window.DZStoreChat.setProduct(product.id);
      window.DZStoreChat.setOrderContext(null);
    }

    if (loadingEl) loadingEl.classList.add("hidden");
    if (contentEl) contentEl.classList.remove("hidden");
    updateSummary();
  }

  // The same published-products.json used by the homepage fallback keeps a
  // product page reachable while the n8n API is offline.
  async function loadPublishedFallback(id) {
    try {
      const res = await fetch("assets/data/published-products.json", { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      return ((data && data.products) || []).find(function (p) { return String(p.id) === id; }) || null;
    } catch (error) {
      console.warn("Published product fallback unavailable", error);
      return null;
    }
  }

  // Verified Marketplace listing URLs are kept in the repository so the product
  // page can show them even while the n8n catalogue has not been refreshed.
  // This never changes a price or a product field other than the listing link.
  async function withMarketplaceLink(product) {
    if (!product) return product;
    try {
      const res = await fetch("assets/data/marketplace-links.json", { cache: "no-store" });
      if (!res.ok) return product;
      const data = await res.json();
      const url = data && data.links && data.links[String(product.id)];
      if (url && !product.marketplaceUrl) {
        return Object.assign({}, product, { marketplaceUrl: url });
      }
    } catch (error) {
      console.warn("Marketplace links file unavailable", error);
    }
    return product;
  }

  async function load() {
    if (!productId) {
      showError("لم يتم تحديد المنتج. اختر منتجاً من الصفحة الرئيسية.");
      return;
    }

    if (!/^\d{3,10}$/.test(productId)) {
      showError("رقم المنتج غير صحيح.");
      return;
    }

    try {
      const data = await window.DZStoreAPI.getProduct(productId);
      if (!data || !data.success || !data.product) {
        const fallback = await loadPublishedFallback(productId);
        if (fallback) { renderProduct(await withMarketplaceLink(fallback)); return; }
        showError("المنتج غير موجود.");
        return;
      }
      renderProduct(await withMarketplaceLink(data.product));
    } catch (error) {
      console.error(error);
      const fallback = await loadPublishedFallback(productId);
      if (fallback) { renderProduct(await withMarketplaceLink(fallback)); return; }
      if (error.status === 404) showError("المنتج غير موجود.");
      else showError("تعذر تحميل المنتج حالياً. تحقق من اتصالك ثم أعد تحميل الصفحة.");
    }
  }

  if (quantityEl) quantityEl.addEventListener("input", updateSummary);

  window.initDZOrderForm({
    formId: "orderForm",
    messageId: "formMessage",
    resultId: "orderResult",
    source: "product",
    getProductId: function () {
      return productId;
    },
    onSuccess: function () {
      updateSummary();
    }
  });

  load();
})();
