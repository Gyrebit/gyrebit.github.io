(function () {
  const STORAGE_KEY = "gyrebit_lang";
  const htmlEl = document.documentElement;

  function resolveInitialLang() {
    try {
      const params = new URLSearchParams(window.location.search);
      const qLang = params.get("lang");
      if (qLang === "en" || qLang === "zh") {
        localStorage.setItem(STORAGE_KEY, qLang);
        return qLang;
      }
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "zh") {
        return saved;
      }
    } catch (_) {
      // Ignore storage errors in private browsing
    }
    return "en";
  }

  function applyLang(lang) {
    const safeLang = lang === "zh" ? "zh" : "en";
    htmlEl.setAttribute("data-lang", safeLang);
    htmlEl.setAttribute("lang", safeLang === "zh" ? "zh-CN" : "en");

    const titleAttr = safeLang === "zh" ? "data-title-zh" : "data-title-en";
    const nextTitle = document.body.getAttribute(titleAttr);
    if (nextTitle) {
      document.title = nextTitle;
    }

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      const active = btn.getAttribute("data-set-lang") === safeLang;
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    try {
      localStorage.setItem(STORAGE_KEY, safeLang);
    } catch (_) {
      // Ignore storage errors
    }

    window.dispatchEvent(new CustomEvent("gyrebit:langchange", { detail: { lang: safeLang } }));
  }

  // Mobile nav toggle
  function initMobileNav() {
    const toggleBtn = document.getElementById("mobile-menu-btn");
    const mobileNav = document.getElementById("mobile-nav");
    if (!toggleBtn || !mobileNav) return;

    toggleBtn.addEventListener("click", () => {
      const isOpen = mobileNav.classList.toggle("is-open");
      toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Interactive User Data Deletion Request Builder
  function initDeletionBuilder() {
    const form = document.getElementById("deletion-builder-form");
    if (!form) return;

    const privacyEmail = form.getAttribute("data-privacy-email") || "privacy@gyrebit.com";
    const legalEntity = form.getAttribute("data-legal-entity") || "Gyrebit";
    const siteUrl = form.getAttribute("data-site-url") || "https://gyrebit.com";

    const typeSelect = document.getElementById("del-id-type");
    const valueInput = document.getElementById("del-id-value");
    const notesInput = document.getElementById("del-notes");
    const previewEl = document.getElementById("del-preview");
    const errorEl = document.getElementById("del-error");
    const emailBtn = document.getElementById("del-open-email");
    const copyBtn = document.getElementById("del-copy-btn");

    const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomPart = Math.random().toString(36).slice(2, 6).toUpperCase();
    const refCode = `GYR-DEL-${today}-${randomPart}`;

    function currentLang() {
      return htmlEl.getAttribute("data-lang") === "zh" ? "zh" : "en";
    }

    function syncOptionLabels() {
      const lang = currentLang();
      Array.from(typeSelect.options).forEach((opt) => {
        const label = opt.getAttribute(lang === "zh" ? "data-label-zh" : "data-label-en");
        if (label) opt.textContent = label;
      });
      const valPlaceholder = valueInput.getAttribute(lang === "zh" ? "data-ph-zh" : "data-ph-en");
      if (valPlaceholder) valueInput.placeholder = valPlaceholder;
      const notesPlaceholder = notesInput.getAttribute(lang === "zh" ? "data-ph-zh" : "data-ph-en");
      if (notesPlaceholder) notesInput.placeholder = notesPlaceholder;
    }

    function buildPayload() {
      const lang = currentLang();
      const selectedOpt = typeSelect.options[typeSelect.selectedIndex];
      const typeLabel = selectedOpt ? selectedOpt.textContent : typeSelect.value;
      const idVal = (valueInput.value || "").trim() || (lang === "zh" ? "[请填写待删除标识]" : "[YOUR IDENTIFIER]");
      const notes = (notesInput.value || "").trim();

      if (lang === "zh") {
        const lines = [
          `收件人：${privacyEmail}`,
          `主题：Data Deletion Request [${refCode}]`,
          "",
          `致 ${legalEntity} 隐私合规团队：`,
          "",
          "我请求永久删除与以下标识关联的全部个人数据、Meta 平台标识及归因记录：",
          `- 申请参考编号：${refCode}`,
          `- 标识类型：${typeLabel}`,
          `- 待删除标识：${idVal}`,
        ];
        if (notes) {
          lines.push(`- 补充说明：${notes}`);
        }
        lines.push(
          "",
          `请按贵司用户数据删除指引（${siteUrl}/data-deletion/）在 48 小时内确认受理，并在 30 天内完成彻底删除及回复确认码。`
        );
        return {
          subject: `Data Deletion Request [${refCode}]`,
          body: lines.slice(3).join("\n"),
          preview: lines.join("\n"),
        };
      }

      const lines = [
        `To: ${privacyEmail}`,
        `Subject: Data Deletion Request [${refCode}]`,
        "",
        `Hello ${legalEntity} Privacy Team,`,
        "",
        "I am requesting permanent deletion of all personal data, Meta Platform identifiers, and attribution records associated with the identifier below:",
        `- Tracking Reference: ${refCode}`,
        `- Identifier Type: ${typeLabel}`,
        `- Identifier Value: ${idVal}`,
      ];
      if (notes) {
        lines.push(`- Additional Context: ${notes}`);
      }
      lines.push(
        "",
        `Please acknowledge this request within 48 hours and provide a deletion confirmation code upon completion within 30 days, per ${siteUrl}/data-deletion/.`
      );
      return {
        subject: `Data Deletion Request [${refCode}]`,
        body: lines.slice(3).join("\n"),
        preview: lines.join("\n"),
      };
    }

    function renderPreview() {
      syncOptionLabels();
      previewEl.textContent = buildPayload().preview;
    }

    function validateInput() {
      const raw = (valueInput.value || "").trim();
      if (!raw) {
        errorEl.classList.add("is-visible");
        valueInput.focus();
        return false;
      }
      errorEl.classList.remove("is-visible");
      return true;
    }

    typeSelect.addEventListener("change", renderPreview);
    valueInput.addEventListener("input", () => {
      if (valueInput.value.trim()) {
        errorEl.classList.remove("is-visible");
      }
      renderPreview();
    });
    notesInput.addEventListener("input", renderPreview);

    emailBtn.addEventListener("click", (e) => {
      e.preventDefault();
      if (!validateInput()) return;
      const payload = buildPayload();
      const mailto = `mailto:${encodeURIComponent(privacyEmail)}?subject=${encodeURIComponent(payload.subject)}&body=${encodeURIComponent(payload.body)}`;
      window.location.href = mailto;
    });

    copyBtn.addEventListener("click", async () => {
      if (!validateInput()) return;
      const payload = buildPayload();
      try {
        await navigator.clipboard.writeText(payload.preview);
        const origEn = copyBtn.querySelector(".lang-en");
        const origZh = copyBtn.querySelector(".lang-zh");
        const prevEn = origEn ? origEn.textContent : "";
        const prevZh = origZh ? origZh.textContent : "";
        if (origEn) origEn.textContent = copyBtn.getAttribute("data-copied-en") || "Copied to Clipboard";
        if (origZh) origZh.textContent = copyBtn.getAttribute("data-copied-zh") || "已复制到剪贴板";
        setTimeout(() => {
          if (origEn) origEn.textContent = prevEn;
          if (origZh) origZh.textContent = prevZh;
        }, 2200);
      } catch (_) {
        // Fallback selection
        const range = document.createRange();
        range.selectNodeContents(previewEl);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
      }
    });

    window.addEventListener("gyrebit:langchange", renderPreview);
    renderPreview();
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyLang(btn.getAttribute("data-set-lang"));
      });
    });

    applyLang(resolveInitialLang());
    initMobileNav();
    initDeletionBuilder();
  });
})();
