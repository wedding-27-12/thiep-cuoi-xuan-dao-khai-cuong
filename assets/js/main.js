/* =====================================================
   Thiệp cưới Xuân Đào & Khai Cường
   ===================================================== */
(function () {
  "use strict";

  /* ---------- Cấu hình ---------- */
  const CONFIG = {
    // Ngày giờ diễn ra lễ cưới (ISO 8601, giờ Việt Nam)
    weddingDate: "2026-12-27T11:00:00+07:00",

    // Địa điểm (dùng cho file lịch .ics)
    venue:
      "Nhà Hàng Dương Lái, Sảnh 2, 137 Đường Mạc Đỉnh Chi, Phường Phú Lợi, TP. Cần Thơ",

    // Để trống nếu chưa có backend. Có thể trỏ tới Google Apps Script / API của bạn.
    // Ví dụ: "https://script.google.com/macros/s/XXXX/exec"
    rsvpEndpoint:
      "https://script.google.com/macros/s/AKfycbwMdTckNgRgamlx3vYtJHKrqfR6RNXdMRE3Qnc_KnSQ6ONMtczzycqTNNSuXurTCz5Qag/exec",

    // Thông tin mừng cưới — hãy thay bằng thông tin thật của bạn.
    // Nếu có ảnh QR VietQR riêng, đặt ảnh vào assets/img rồi điền đường dẫn vào qrImage.
    gift: {
      groom: {
        bank: "TPBank",
        holder: "DUONG KHAI CUONG",
        number: "00004234811",
        qrImage: "assets/img/qr-groom.png"
      },
      bride: {
        bank: "BIDV",
        holder: "MA XUAN DAO",
        number: "8802056813",
        qrImage: "assets/img/qr-bride.png"
      }
    }
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =====================================================
     MỞ THIỆP
     ===================================================== */
  const opening = $("#opening");
  const openBtn = $("#openInvite");
  const audio = $("#music");
  const musicBtn = $("#musicBtn");
  let musicOn = false;

  function setMusicState(on) {
    musicOn = on;
    musicBtn.setAttribute("aria-pressed", String(on));
    musicBtn.setAttribute("aria-label", on ? "Tắt nhạc nền" : "Bật nhạc nền");
  }

  function playMusic() {
    if (!audio) return;
    audio.volume = 0.5;
    const promise = audio.play();
    if (promise && typeof promise.then === "function") {
      promise
        .then(() => setMusicState(true))
        .catch(() => setMusicState(false));
    }
  }

  /** Bìa đang chờ tên khách: chỉ mở khi tên đã tải xong (hoặc không có slug). */
  function guestGateClosed() {
    const root = document.documentElement;
    return root.classList.contains("guest-expected") && !root.classList.contains("guest-ready");
  }

  function openInvitation() {
    if (!opening || opening.classList.contains("is-open")) return;
    if (guestGateClosed()) return;
    opening.classList.add("is-open");
    opening.style.pointerEvents = "none";
    document.body.classList.remove("locked");
    document.body.classList.add("site-open");
    window.setTimeout(() => { opening.hidden = true; }, 900);
    playMusic();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  if (opening) {
    opening.addEventListener("click", openInvitation);
    opening.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openInvitation();
      }
    });
  }
  if (openBtn) {
    openBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openInvitation();
    });
  }

  if (audio) {
    audio.addEventListener("error", () => {
      if (musicBtn) musicBtn.style.display = "none";
      setMusicState(false);
    });
  }

  if (musicBtn) {
    setMusicState(false);
    musicBtn.addEventListener("click", () => {
      if (!audio) return;
      if (audio.paused) {
        playMusic();
      } else {
        audio.pause();
        setMusicState(false);
      }
    });
  }

  // Nếu người dùng đã mở thiệp rồi mà tải lại trang, vẫn giữ trạng thái khoá cuộn ban đầu.
  if (!opening) document.body.classList.remove("locked");

  /* =====================================================
     TÊN KHÁCH MỜI (Google Sheet "Khach": url | name)
     ===================================================== */
  function getGuestSlug() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("khach") || params.get("guest") || params.get("to") || "";
    if (fromQuery.trim()) return fromQuery.trim();

    const hash = window.location.hash.replace(/^#\/?/, "").trim();
    if (hash && !hash.includes("=")) return hash;

    const parts = window.location.pathname.split("/").filter(Boolean);
    const pageAt = parts.findIndex((part) => /^index\.html?$/i.test(part));
    if (pageAt >= 0 && parts[pageAt + 1]) return safeDecode(parts[pageAt + 1]);

    const last = parts[parts.length - 1];
    if (last && !/\.html?$/i.test(last)) return safeDecode(last);
    return "";
  }

  function safeDecode(value) {
    try {
      return decodeURIComponent(value);
    } catch (err) {
      return value;
    }
  }

  /** Hiển thị đúng tên trong Sheet: chỉ cắt khoảng trắng thừa, không thêm/bớt chữ. */
  function cleanGuestName(value) {
    return String(value == null ? "" : value).trim();
  }

  function loadGuestName(slug) {
    return new Promise((resolve) => {
      if (!CONFIG.rsvpEndpoint) return resolve("");

      const callback = `__guest_${Date.now()}_${Math.floor(Math.random() * 1e4)}`;
      const script = document.createElement("script");
      let finished = false;

      const cleanup = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        try { delete window[callback]; } catch (err) { window[callback] = undefined; }
        script.remove();
      };

      const timer = window.setTimeout(() => {
        cleanup();
        resolve("");
      }, 7000);

      window[callback] = (data) => {
        cleanup();
        resolve(data && data.ok && data.name ? cleanGuestName(data.name) : "");
      };

      const url = new URL(CONFIG.rsvpEndpoint);
      url.searchParams.set("slug", slug);
      url.searchParams.set("callback", callback);
      url.searchParams.set("_", String(Date.now()));

      script.src = url.toString();
      script.async = true;
      script.onerror = () => {
        cleanup();
        resolve("");
      };
      document.head.appendChild(script);
    });
  }

  const guestSlug = getGuestSlug();
  const guestBox = $("#openingGuest");
  const guestNameEl = $("#openingGuestName");
  const openingHint = $("#openingHint");

  function unlockGuestGate() {
    document.documentElement.classList.remove("guest-expected");
    document.documentElement.classList.add("guest-ready");
    if (openBtn) {
      openBtn.disabled = false;
      openBtn.removeAttribute("aria-disabled");
      openBtn.removeAttribute("aria-busy");
    }
    if (opening) opening.removeAttribute("aria-busy");
    if (openingHint) openingHint.textContent = "Chạm để mở thiệp và bật nhạc";
  }

  if (!guestSlug) {
    // Không có slug: bìa mở được ngay, không chờ gì cả.
    if (guestGateClosed()) unlockGuestGate();
  } else if (guestBox && guestNameEl) {
    if (guestGateClosed()) {
      // Giữ chỗ tên khách và khoá nút mở thiệp cho tới khi tải xong.
      if (openBtn) {
        openBtn.disabled = true;
        openBtn.setAttribute("aria-disabled", "true");
        openBtn.setAttribute("aria-busy", "true");
      }
      if (opening) opening.setAttribute("aria-busy", "true");
      if (openingHint) openingHint.textContent = "Đang tải tên khách mời…";
      guestBox.hidden = false;
    }

    loadGuestName(guestSlug).then((name) => {
      if (name) {
        guestNameEl.textContent = name;
        guestBox.hidden = false;
        document.documentElement.classList.add("guest-named");
      } else {
        guestBox.hidden = true;
      }
      unlockGuestGate();
    });
  } else {
    unlockGuestGate();
  }

  /* =====================================================
     ĐẾM NGƯỢC / ĐẾM NGÀY
     ===================================================== */
  const countdown = $("#countdown");
  if (countdown) {
    const target = new Date(countdown.dataset.date || CONFIG.weddingDate).getTime();
    const kicker = $("#countdownKicker");
    const note = $("#countNote");
    const boxes = {
      days: $("#cd-days"),
      hours: $("#cd-hours"),
      mins: $("#cd-mins"),
      secs: $("#cd-secs")
    };
    let elapsedMode = false;

    const pad = (n) => String(Math.max(0, n)).padStart(2, "0");

    function tick() {
      const now = Date.now();
      let diff = target - now;

      if (diff <= 0) {
        if (!elapsedMode) {
          elapsedMode = true;
          if (kicker) kicker.textContent = "Chúng mình đã về chung một nhà từ";
          if (note) note.textContent = "Kỷ niệm ngày cưới · 27.12.2026";
        }
        diff = Math.abs(diff);
      }

      const seconds = Math.floor(diff / 1000);
      const days = Math.floor(seconds / 86400);
      const hours = Math.floor((seconds % 86400) / 3600);
      const mins = Math.floor((seconds % 3600) / 60);
      const secs = seconds % 60;

      if (boxes.days) boxes.days.textContent = pad(days);
      if (boxes.hours) boxes.hours.textContent = pad(hours);
      if (boxes.mins) boxes.mins.textContent = pad(mins);
      if (boxes.secs) boxes.secs.textContent = pad(secs);
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* =====================================================
     REVEAL ON SCROLL
     ===================================================== */
  const revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -7% 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* =====================================================
     HERO PARALLAX
     ===================================================== */
  const heroBg = $("#heroBg");
  const hero = $("#hero");
  if (heroBg && hero && !reduceMotion) {
    let raf = null;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        const y = window.scrollY || window.pageYOffset;
        if (y < hero.offsetHeight * 1.1) {
          heroBg.style.transform = `translate3d(0, ${y * 0.16}px, 0) scale(1.04)`;
        }
        raf = null;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* =====================================================
     CÁNH HOA RƠI
     ===================================================== */
  const petals = $("#petals");
  if (petals && !reduceMotion) {
    for (let i = 0; i < 10; i++) {
      const p = document.createElement("span");
      const size = 6 + Math.random() * 7;
      p.className = "petal";
      p.style.left = Math.random() * 100 + "%";
      p.style.width = size + "px";
      p.style.height = size * (0.8 + Math.random() * 0.5) + "px";
      p.style.opacity = (0.22 + Math.random() * 0.32).toFixed(2);
      p.style.animationDuration = 13 + Math.random() * 12 + "s";
      p.style.animationDelay = -(Math.random() * 24) + "s";
      petals.appendChild(p);
    }
  }

  /* =====================================================
     GALLERY + LIGHTBOX
     ===================================================== */
  const galleryImgs = $$(".gallery-item img");
  const lightbox = $("#lightbox");
  const lbImage = $("#lbImage");
  const lbCaption = $("#lbCaption");
  const lbClose = $("#lbClose");
  const lbPrev = $("#lbPrev");
  const lbNext = $("#lbNext");
  let lbIndex = 0;
  let lbTrigger = null;

  function renderLightbox() {
    if (!lbImage || !galleryImgs.length) return;
    const img = galleryImgs[lbIndex];
    lbImage.src = img.currentSrc || img.src;
    lbImage.alt = img.alt || "";
    if (lbCaption) {
      lbCaption.textContent = `${lbIndex + 1} / ${galleryImgs.length}`;
    }
  }

  function openLightbox(index, trigger) {
    if (!lightbox) return;
    lbIndex = index;
    lbTrigger = trigger || null;
    renderLightbox();
    lightbox.hidden = false;
    document.body.classList.add("locked");
    window.requestAnimationFrame(() => lightbox.classList.add("is-open"));
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    document.body.classList.remove("locked");
    window.setTimeout(() => { lightbox.hidden = true; }, 300);
    if (lbTrigger) {
      lbTrigger.focus();
      lbTrigger = null;
    }
  }

  function stepLightbox(dir) {
    if (!galleryImgs.length) return;
    lbIndex = (lbIndex + dir + galleryImgs.length) % galleryImgs.length;
    renderLightbox();
  }

  $$(".gallery-item").forEach((item, index) => {
    item.addEventListener("click", () => openLightbox(index, item));
  });

  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepLightbox(1));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  /* =====================================================
     GALLERY CAROUSEL (horizontal swipe)
     ===================================================== */
  const galleryTrack = $("#galleryGrid");
  const galleryItems = $$(".gallery-item");
  const galleryThumbsWrap = $("#galleryThumbs");
  const galleryPrev = $("#galleryPrev");
  const galleryNext = $("#galleryNext");
  const galleryThumbs = [];
  let galleryIndex = 0;
  let galleryTicking = false;

  if (galleryTrack && galleryItems.length) {
    galleryItems.forEach((item, index) => {
      if (!galleryThumbsWrap) return;
      const source = item.querySelector("img");
      const thumb = document.createElement("button");
      thumb.type = "button";
      thumb.className = "gallery-thumb";
      thumb.setAttribute("role", "tab");
      thumb.setAttribute("aria-label", `Xem ảnh ${index + 1}`);

      const thumbImg = document.createElement("img");
      thumbImg.src = source ? source.getAttribute("src") : "";
      thumbImg.alt = "";
      thumbImg.loading = "lazy";
      thumbImg.decoding = "async";
      thumb.appendChild(thumbImg);

      thumb.addEventListener("click", () => goToGallery(index));
      galleryThumbsWrap.appendChild(thumb);
      galleryThumbs.push(thumb);
    });

    function setGalleryActive(index) {
      galleryIndex = index;
      galleryThumbs.forEach((thumb, i) => {
        const active = i === index;
        thumb.classList.toggle("is-active", active);
        thumb.setAttribute("aria-selected", String(active));
      });
      const activeThumb = galleryThumbs[index];
      if (activeThumb && galleryThumbsWrap) {
        const target =
          activeThumb.offsetLeft -
          (galleryThumbsWrap.clientWidth - activeThumb.offsetWidth) / 2;
        galleryThumbsWrap.scrollTo({
          left: Math.max(0, target),
          behavior: reduceMotion ? "auto" : "smooth"
        });
      }
      if (galleryPrev) galleryPrev.disabled = index <= 0;
      if (galleryNext) galleryNext.disabled = index >= galleryItems.length - 1;
    }

    function goToGallery(index) {
      const max = galleryItems.length - 1;
      const item = galleryItems[Math.max(0, Math.min(index, max))];
      if (!item) return;
      const trackRect = galleryTrack.getBoundingClientRect();
      const itemRect = item.getBoundingClientRect();
      const padLeft = parseFloat(window.getComputedStyle(galleryTrack).paddingLeft) || 0;
      const left = galleryTrack.scrollLeft + itemRect.left - trackRect.left - padLeft;
      galleryTrack.scrollTo({
        left,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    }

    function syncGallery() {
      const center = galleryTrack.scrollLeft + galleryTrack.clientWidth / 2;
      let closest = 0;
      let distance = Infinity;
      galleryItems.forEach((item, index) => {
        const d = Math.abs(item.offsetLeft + item.offsetWidth / 2 - center);
        if (d < distance) { distance = d; closest = index; }
      });
      if (closest !== galleryIndex) setGalleryActive(closest);
    }

    galleryTrack.addEventListener("scroll", () => {
      if (galleryTicking) return;
      galleryTicking = true;
      window.requestAnimationFrame(() => {
        syncGallery();
        galleryTicking = false;
      });
    }, { passive: true });

    if (galleryPrev) galleryPrev.addEventListener("click", () => goToGallery(galleryIndex - 1));
    if (galleryNext) galleryNext.addEventListener("click", () => goToGallery(galleryIndex + 1));

    galleryTrack.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToGallery(galleryIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goToGallery(galleryIndex + 1);
      }
    });

    setGalleryActive(0);
    window.setTimeout(syncGallery, 60);
  }

  /* =====================================================
     RSVP
     ===================================================== */
  const form = $("#rsvpForm");
  const modal = $("#thanksModal");
  const modalTitle = $("#thanksTitle");
  const guestsField = $("#rsvpGuests") ? $("#rsvpGuests").closest(".field") : null;
  const guestsSelect = $("#rsvpGuests");

  function setGuestsVisibility() {
    if (!form || !guestsField) return;
    const value = form.querySelector('input[name="attendance"]:checked')?.value;
    const hide = value === "no";
    guestsField.style.display = hide ? "none" : "";
    if (guestsSelect) guestsSelect.disabled = hide;
  }

  if (form) {
    form.querySelectorAll('input[name="attendance"]').forEach((input) => {
      input.addEventListener("change", setGuestsVisibility);
    });
    setGuestsVisibility();

    form.addEventListener("submit", (e) => {
      e.preventDefault();

      const nameInput = $("#rsvpName");
      const nameField = nameInput ? nameInput.closest(".field") : null;
      const name = nameInput ? nameInput.value.trim() : "";

      if (!name) {
        if (nameField) nameField.classList.add("has-error");
        if (nameInput) {
          nameInput.focus();
          nameInput.addEventListener(
            "input",
            () => nameField && nameField.classList.remove("has-error"),
            { once: true }
          );
        }
        return;
      }

      const payload = {
        name,
        phone: ($("#rsvpPhone")?.value || "").trim(),
        attendance: form.querySelector('input[name="attendance"]:checked')?.value || "",
        guests: guestsSelect ? guestsSelect.value : "1",
        message: ($("#rsvpMessage")?.value || "").trim(),
        createdAt: new Date().toISOString()
      };

      try {
        const key = "rsvp-xuandao-khaicuong";
        const list = JSON.parse(window.localStorage.getItem(key) || "[]");
        list.push(payload);
        window.localStorage.setItem(key, JSON.stringify(list));
      } catch (err) {
        /* localStorage có thể bị chặn — bỏ qua */
      }

      if (CONFIG.rsvpEndpoint) {
        fetch(CONFIG.rsvpEndpoint, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }

      if (modalTitle) {
        modalTitle.textContent = `Cảm ơn ${name}!`;
      }

      openModal();

      form.reset();
      setGuestsVisibility();
    });
  }

  const modalOk = $("#modalOk");
  const modalClose = $("#modalClose");

  function openModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("locked");
    window.requestAnimationFrame(() => modal.classList.add("is-open"));
    const focusTarget = modalOk || modalClose;
    if (focusTarget) focusTarget.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove("is-open");
    document.body.classList.remove("locked");
    window.setTimeout(() => { modal.hidden = true; }, 300);
  }

  if (modalOk) modalOk.addEventListener("click", closeModal);
  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });
  }

  /* =====================================================
     KEYBOARD
     ===================================================== */
  document.addEventListener("keydown", (e) => {
    if (lightbox && !lightbox.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") stepLightbox(-1);
      if (e.key === "ArrowRight") stepLightbox(1);
    } else if (modal && !modal.hidden) {
      if (e.key === "Escape") closeModal();
    }
  });

  /* =====================================================
     THÊM VÀO LỊCH (.ics)
     ===================================================== */
  const addCalendarBtn = $("#addCalendar");
  if (addCalendarBtn) {
    addCalendarBtn.addEventListener("click", () => {
      const start = CONFIG.weddingDate;
      // 2026-12-27T11:00:00+07:00 -> 20261227T040000Z (UTC)
      const startUtc = new Date(start).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
      const endUtc = new Date(new Date(start).getTime() + 4 * 60 * 60 * 1000)
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
      const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

      const esc = (str) =>
        String(str).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");

      const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Xuan Dao & Khai Cuong//Wedding//VI",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        `UID:xuandao-khaicuong-2026@wedding`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${startUtc}`,
        `DTEND:${endUtc}`,
        `SUMMARY:${esc("Lễ cưới Xuân Đào & Khai Cường")}`,
        `LOCATION:${esc(CONFIG.venue)}`,
        `DESCRIPTION:${esc("Trân trọng kính mời Quý khách tới dự lễ thành hôn. Đón khách 11:00, khai tiệc 12:00.")}`,
        "END:VEVENT",
        "END:VCALENDAR"
      ].join("\r\n");

      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "le-cuoi-xuan-dao-khai-cuong.ics";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      showToast("Đã tạo file lịch cho bạn");
    });
  }

  /* =====================================================
     TOAST
     ===================================================== */
  let toastTimer = null;
  function showToast(message) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  /* =====================================================
     MỪNG CƯỚI
     ===================================================== */
  const giftPanels = $$("[data-gift-panel]");
  const giftTabs = $$("[data-gift-tab]");

  function setGiftTab(name) {
    giftTabs.forEach((tab) => {
      const active = tab.dataset.giftTab === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    giftPanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.giftPanel === name);
    });
  }

  giftTabs.forEach((tab) => {
    tab.addEventListener("click", () => setGiftTab(tab.dataset.giftTab));
  });

  function renderGift() {
    ["groom", "bride"].forEach((key) => {
      const data = CONFIG.gift[key];
      if (!data) return;

      const bankEl = $(`[data-bank="${key}"]`);
      const holderEl = $(`[data-holder="${key}"]`);
      const numberEl = $(`[data-number="${key}"]`);
      if (bankEl) bankEl.textContent = data.bank;
      if (holderEl) holderEl.textContent = data.holder;
      if (numberEl) numberEl.textContent = data.number;

      const wrap = $(`#qr${key === "groom" ? "Groom" : "Bride"}`);
      if (!wrap) return;
      wrap.innerHTML = "";

      if (data.qrImage) {
        wrap.innerHTML = `<img src="${data.qrImage}" alt="">`;
        return;
      }

      if (typeof window.QRCode === "function") {
        try {
          new window.QRCode(wrap, {
            text: `MC:${data.bank}:${data.number.replace(/\s+/g, "")}`,
            width: 160,
            height: 160,
            colorDark: "#3f3628",
            colorLight: "#fffdf7",
            correctLevel: window.QRCode.CorrectLevel.L
          });
          wrap.querySelectorAll("img").forEach((img) => {
            img.alt = "";
          });
          wrap.querySelectorAll("canvas").forEach((canvas) => {
            canvas.setAttribute("aria-hidden", "true");
          });
        } catch (err) {
          console.warn("Không thể tạo mã QR:", err);
          wrap.innerHTML = '<span style="font-size:10px;color:#9b8b73">QR</span>';
        }
      }
    });
  }
  renderGift();

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {
      /* thử cách cũ */
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  $$(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const key = btn.dataset.copy;
      const data = CONFIG.gift[key];
      if (!data) return;
      const ok = await copyText(data.number);
      if (ok) {
        const original = btn.textContent;
        btn.textContent = "Đã chép";
        window.setTimeout(() => { btn.textContent = original; }, 1600);
        showToast("Đã sao chép số tài khoản");
      } else {
        showToast("Không thể sao chép, vui lòng chọn thủ công");
      }
    });
  });

  /* =====================================================
     TIỆN ÍCH
     ===================================================== */
  // Cập nhật trạng thái hiển thị của form nếu trình duyệt khôi phục dữ liệu
  window.addEventListener("pageshow", () => {
    if (opening && !opening.classList.contains("is-open")) {
      document.body.classList.add("locked");
    }
  });
})();
