const Utils = {
  formatCurrency(amount, currency = "INR") {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: currency,
      maximumFractionDigits: 0,
    }).format(amount);
  },
  formatDate(date, options = {}) {
    const defaults = { weekday: "short", month: "short", day: "numeric" };
    return new Date(date).toLocaleDateString("en-US", {
      ...defaults,
      ...options,
    });
  },
  debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), delay);
    };
  },
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  },
  showToast(message, type = "info", duration = 3e3) {
    const existing = document.querySelector(".toast-notification");
    if (existing) existing.remove();
    const icons = {
      success:
        '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="3" fill="none"><polyline points="20 6 9 17 4 12"></polyline></svg>',
      error:
        '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="3" fill="none"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>',
      warning:
        '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
      info: '<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" stroke-width="2.5" fill="none"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
    };
    const toast = document.createElement("div");
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `\n            <div class="toast-icon-wrapper">${icons[type] || icons.info}</div>\n            <div class="toast-content">\n                <span class="toast-message">${message}</span>\n            </div>\n        `;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 400);
    }, duration);
  },
  animateIn(element, animation = "fadeInUp", delay = 0) {
    element.style.animationDelay = `${delay}ms`;
    element.classList.add("animate", animation);
  },
  createSkeleton(count = 3) {
    let html = "";
    for (let i = 0; i < count; i++) {
      html += `<div class="skeleton-card"><div class="skeleton-img"></div><div class="skeleton-text"></div><div class="skeleton-text short"></div></div>`;
    }
    return html;
  },
  escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  },
  getParams() {
    return Object.fromEntries(new URLSearchParams(window.location.search));
  },
  scrollTo(selector) {
    document.querySelector(selector)?.scrollIntoView({ behavior: "smooth" });
  },
  sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  },
};
