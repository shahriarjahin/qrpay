    const SETTINGS_KEY = "qrpay_settings_v1";
    const PRESETS = {
      classic: { bg: "#ffffff", dot: "#000000", cs: "#000000", cd: "#000000" },
      ocean: { bg: "#ffffff", dot: "#0369a1", cs: "#0c4a6e", cd: "#0284c7" },
      forest: { bg: "#ffffff", dot: "#166534", cs: "#14532d", cd: "#15803d" },
      rose: { bg: "#ffffff", dot: "#be123c", cs: "#881337", cd: "#e11d48" },
      neon: { bg: "#0f172a", dot: "#39ff14", cs: "#00ffff", cd: "#39ff14" },
      gold: { bg: "#ffffff", dot: "#b45309", cs: "#92400e", cd: "#d97706" },
      midnight: { bg: "#0f172a", dot: "#a5b4fc", cs: "#6366f1", cd: "#c7d2fe" },
    };

    const DEFAULT_CFG = {
      appTheme: "light",
      bank: "janata",
      dotStyle: "rounded",
      cornerSquareStyle: "extra-rounded",
      cornerDotStyle: "dot",
      correctionLevel: "Q",
      bgColor: "#ffffff",
      transparentBg: false,
      dotColor: "#000000",
      cornerSquareColor: "#000000",
      cornerDotColor: "#000000",
      autoLogo: true,
      logoDataUrl: "",
      logoSize: 40,
      logoMargin: 6,
      hideDots: true,
      enableFrame: false,
      frameColor: "#6366f1",
      frameLabel: "SCAN ME",
      frameLabelColor: "#ffffff",
      frameStyle: "simple",
    };

    let cfg = loadConfig();
    let rawAmount = "";
    let audioCtx = null;
    let qrStyling = null;

    const qrBox = document.getElementById("qr-box");
    const qrFrameWrap = document.getElementById("qr-frame-wrap");
    const qrFrameLabelEl = document.getElementById("qr-frame-label");
    const amountText = document.getElementById("amount-text");
    const shareBtn = document.getElementById("share-btn");
    const settingsBtn = document.getElementById("settings-btn");
    const settingsOverlay = document.getElementById("settings-overlay");
    const closeSettingsBtn = document.getElementById("closeSettingsBtn");
    const resetSettingsBtn = document.getElementById("resetSettingsBtn");

    function loadConfig() {
      try {
        const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
        return { ...DEFAULT_CFG, ...saved };
      } catch {
        return { ...DEFAULT_CFG };
      }
    }

    function saveConfig() {
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(cfg));
      } catch {}
    }

    function applyAppTheme() {
      const theme = cfg.appTheme || "light";
      document.documentElement.dataset.theme = theme;
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      const themeColors = {
        light: "#0f172a",
        dark: "#090f1d",
        "hishab-light": "#173a2a",
        "hishab-dark": "#12110f",
      };
      if (metaTheme) metaTheme.setAttribute("content", themeColors[theme] || "#0f172a");
    }

    function syncInputsFromCfg() {
      document.getElementById("appTheme").value = cfg.appTheme || "light";
      document.getElementById("bankSelect").value = BANK_PROFILES[cfg.bank] ? cfg.bank : "janata";
      document.getElementById("dotStyle").value = cfg.dotStyle;
      document.getElementById("cornerSquareStyle").value = cfg.cornerSquareStyle;
      document.getElementById("cornerDotStyle").value = cfg.cornerDotStyle;
      document.getElementById("correctionLevel").value = cfg.correctionLevel;
      document.getElementById("bgColor").value = cfg.bgColor;
      document.getElementById("transparentBg").checked = cfg.transparentBg;
      document.getElementById("dotColor").value = cfg.dotColor;
      document.getElementById("cornerSquareColor").value = cfg.cornerSquareColor;
      document.getElementById("cornerDotColor").value = cfg.cornerDotColor;
      document.getElementById("autoLogo").checked = cfg.autoLogo;
      document.getElementById("logoSize").value = cfg.logoSize;
      document.getElementById("logoSizeLabel").textContent = cfg.logoSize;
      document.getElementById("logoMargin").value = cfg.logoMargin;
      document.getElementById("logoMarginLabel").textContent = cfg.logoMargin;
      document.getElementById("hideDots").checked = cfg.hideDots;
      document.getElementById("enableFrame").checked = cfg.enableFrame;
      document.getElementById("frameOptions").classList.toggle("hidden", !cfg.enableFrame);
      document.getElementById("frameColor").value = cfg.frameColor;
      document.getElementById("frameLabel").value = cfg.frameLabel === "SCAN ME" ? "" : cfg.frameLabel;
      document.getElementById("frameLabelColor").value = cfg.frameLabelColor;
      document.getElementById("frameStyle").value = cfg.frameStyle;
    }

    function crc16Ccitt(str) {
      let crc = 0xffff;
      for (let i = 0; i < str.length; i++) {
        crc ^= str.charCodeAt(i) << 8;
        for (let j = 0; j < 8; j++) {
          crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
          crc &= 0xffff;
        }
      }
      return crc.toString(16).toUpperCase().padStart(4, "0");
    }

    const BANK_PROFILES = {
      janata: {
        name: "Janata Bank",
        logo: "logos/janata.png",
        buildPayload(amount) {
          const hasAmount = Boolean(amount);
          const initMethod = hasAmount ? "010212" : "010211";
          const amtTag = hasAmount
            ? "54" + String(String(amount).length).padStart(2, "0") + String(amount)
            : "";
          return (
            "000201" +
            initMethod +
            "26470009bd.com.jb0102000204013503169013520001414385" +
            "52045111" +
            "5303050" +
            amtTag +
            "5802BD" +
            "5925MD._SHAHRIAR_MORSHED_JAHI" +
            "6010THAKURGAON" +
            "62410313S-B560-1449960720T1449966AB4B4E2F0D6C" +
            "6304"
          );
        },
      },
      city: {
        name: "City Bank",
        logo: "logos/city.png",
        buildPayload(amount) {
          const hasAmount = Boolean(amount);
          const initMethod = hasAmount ? "010212" : "010211";
          const amtStr = hasAmount
            ? (String(amount).includes(".") ? String(amount) : `${amount}.0`)
            : "";
          const amtTag = hasAmount
            ? "54" + String(amtStr.length).padStart(2, "0") + amtStr
            : "";
          return (
            "000201" +
            initMethod +
            amtTag +
            "26490014bd.org.bb.npsb0102000204022503132103134446001" +
            "52046016" +
            "5303050" +
            "5802BD" +
            "5920MD. SHAHRIAR MORSHED" +
            "6010Thakurgaon" +
            "61045100" +
            "62130602FT0803***" +
            "80660014bd.org.bb.npsb0144NlzUQ0utIpF0csdctCBi3YlhcOQQW2clsaaUUkF/whOW" +
            "81660014bd.org.bb.npsb01448jgi8VUiP47no48I7Ygzi3TXGZTIWIL8g31/Vb0ZAA==" +
            "6304"
          );
        },
      },
      bkash: {
        name: "bKash",
        logo: "logos/bkash.png",
        buildPayload(amount) {
          const hasAmount = Boolean(amount);
          const initMethod = hasAmount ? "010212" : "010211";
          const amtStr = hasAmount
            ? (String(amount).includes(".") ? Number(amount).toFixed(2) : `${amount}.00`)
            : "";
          const amtTag = hasAmount
            ? "54" + String(amtStr.length).padStart(2, "0") + amtStr
            : "";
          return (
            "000201" +
            initMethod +
            "26470014bd.org.bb.npsb01020202042002031101780747676" +
            "52046016" +
            "5303050" +
            amtTag +
            "5802BD" +
            "5925MD SHAHRIAR MORSHED JAHIN" +
            "6010Thakurgaon" +
            "62060602FT" +
            "80660014bd.org.bb.npsb0144rXZegAr1d8+eM1yG45eDWOhGBQZMqLQ7/WFEfc2vtIO8" +
            "81660014bd.org.bb.npsb0144MYkiGQyGsX0gc8meeM+DiBVC44+i5y/7pNYAzgbSCg==" +
            "6304"
          );
        },
      },
      sonali: {
        name: "Sonali Bank PLC",
        logo: "logos/sonali.png",
        buildPayload(amount) {
          const hasAmount = Boolean(amount);
          const initMethod = hasAmount ? "010212" : "010211";
          const amtTag = hasAmount
            ? "54" + String(String(amount).length).padStart(2, "0") + String(amount)
            : "";
          return (
            "000201" +
            initMethod +
            "26540017sonalibank.com.bd010200020600020003130219601000071" +
            "52046016" +
            "5303050" +
            amtTag +
            "5802BD" +
            "5927MD. SHAHRIAR MORSHED JAHIN " +
            "6005Dhaka" +
            "62060602FT" +
            "80660014bd.org.bb.npsb0144zxlBPhhWTjVy728te2H9iohKeA4jociGvXqsvinhsdVT" +
            "81660014bd.org.bb.npsb0144F6+kKDpMzCroXSrqGJTAHmF3xCSDlm1zLLuioxotAA==" +
            "6304"
          );
        },
      },
      rocket: {
        name: "DBBL / Rocket",
        holder: "Shirin Banu",
        logo: "logos/rocket.png",
        buildPayload(amount) {
          const hasAmount = Boolean(amount);
          const initMethod = hasAmount ? "010212" : "010211";
          const amtTag = hasAmount
            ? "54" + String(String(amount).length).padStart(2, "0") + String(amount)
            : "";
          return (
            "000201" +
            initMethod +
            "26480014bd.org.bb.npsb010202020420010312017807476761" +
            "80660014bd.org.bb.npsb0144HjQcDvWvHK//VjWBWpnKr4H6v+2QzU9D0JLG4roKbAEx" +
            "81660014bd.org.bb.npsb0144Gb9e+AR458DZyEMFqXC2LpXTRPHhEyUBpBDJ7RExDg==" +
            "52046016" +
            "5303050" +
            amtTag +
            "5802BD" +
            "5912 SHIRIN BANU" +
            "6010THAKURGAON" +
            "62130602FT0803***" +
            "6304"
          );
        },
      },
    };

    function buildBanglaQrPayload(amount) {
      const profile = BANK_PROFILES[cfg.bank] || BANK_PROFILES.janata;
      const baseWithoutCrc = profile.buildPayload(amount);
      return baseWithoutCrc + crc16Ccitt(baseWithoutCrc);
    }

    function applyFrameUI() {
      qrFrameWrap.className = "qr-frame-wrap";
      if (!cfg.enableFrame) return;
      qrFrameWrap.style.setProperty("--frame-color", cfg.frameColor);
      qrFrameWrap.style.setProperty("--frame-text-color", cfg.frameLabelColor);
      qrFrameWrap.classList.add(`frame-${cfg.frameStyle}`);
      const lbl = (cfg.frameLabel || "").trim();
      if (lbl || cfg.frameStyle === "banner") {
        qrFrameWrap.classList.add("has-label");
        qrFrameLabelEl.textContent = lbl || "SCAN ME";
      }
    }

    function getActiveLogoUrl() {
      if (cfg.logoDataUrl) return cfg.logoDataUrl;
      if (cfg.autoLogo) {
        const profile = BANK_PROFILES[cfg.bank] || BANK_PROFILES.janata;
        return profile.logo || undefined;
      }
      return undefined;
    }

    function getQrOptions(payload) {
      return {
        width: 340,
        height: 340,
        type: "svg",
        data: payload,
        margin: 4,
        image: getActiveLogoUrl(),
        qrOptions: {
          errorCorrectionLevel: cfg.correctionLevel,
        },
        dotsOptions: {
          type: cfg.dotStyle,
          color: cfg.dotColor,
        },
        cornersSquareOptions: {
          type: cfg.cornerSquareStyle,
          color: cfg.cornerSquareColor,
        },
        cornersDotOptions: {
          type: cfg.cornerDotStyle,
          color: cfg.cornerDotColor,
        },
        backgroundOptions: {
          color: cfg.transparentBg ? "transparent" : cfg.bgColor,
        },
        imageOptions: {
          margin: cfg.logoMargin,
          imageSize: cfg.logoSize / 100,
          hideBackgroundDots: cfg.hideDots,
        },
      };
    }

    function getEffectiveAmount() {
      if (!rawAmount) return "";
      const cleaned = rawAmount.endsWith(".") ? rawAmount.slice(0, -1) : rawAmount;
      const num = Number(cleaned);
      if (!Number.isFinite(num) || num <= 0) return "";
      return cleaned;
    }

    function render() {
      applyAppTheme();
      const hasRaw = rawAmount.length > 0;
      const effectiveAmount = getEffectiveAmount();
      const profile = BANK_PROFILES[cfg.bank] || BANK_PROFILES.janata;
      document.getElementById("brand-sub").textContent = profile.holder ? `${profile.name} • ${profile.holder}` : profile.name;
      amountText.textContent = hasRaw ? rawAmount : "0";
      amountText.classList.toggle("is-zero", !hasRaw);
      document.getElementById("amount-back-btn").classList.toggle("is-disabled", !hasRaw);
      applyFrameUI();

      const payload = buildBanglaQrPayload(effectiveAmount);

      if (typeof QRCodeStyling === "function") {
        const opts = getQrOptions(payload);
        if (!qrStyling) {
          qrBox.innerHTML = "";
          qrStyling = new QRCodeStyling(opts);
          qrStyling.append(qrBox);
        } else {
          qrStyling.update(opts);
        }
        requestAnimationFrame(() => {
          const svg = qrBox.querySelector("svg");
          if (svg && !svg.getAttribute("viewBox")) {
            const w = svg.getAttribute("width") || 340;
            const h = svg.getAttribute("height") || 340;
            svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
            svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
          }
        });
        return;
      }

      if (typeof qrcode === "function") {
        const qr = qrcode(0, cfg.correctionLevel || "M");
        qr.addData(payload);
        qr.make();
        qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      }
    }

    function drawRoundedRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    async function buildSharePngBlob() {
      const hasAmount = rawAmount.length > 0;
      const W = 720;
      const H = 900;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);

      const grad = ctx.createLinearGradient(0, 0, W, 112);
      grad.addColorStop(0, "#0f172a");
      grad.addColorStop(0.6, "#1e293b");
      grad.addColorStop(1, "#0369a1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, 112);

      ctx.fillStyle = "#ffffff";
      ctx.font = "700 32px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Bangla QR Pay", W / 2, 56);

      const partnerImgs = Array.from(document.querySelectorAll(".partner-logo")).filter(
        (img) => img.complete && img.naturalWidth > 0
      );
      const logoY = 144;
      const box = 42;
      const gap = 14;
      const totalW = partnerImgs.length * box + Math.max(0, partnerImgs.length - 1) * gap;
      let curX = (W - totalW) / 2;

      partnerImgs.forEach((img) => {
        const scale = Math.min(box / img.naturalWidth, box / img.naturalHeight);
        const w = img.naturalWidth * scale;
        const h = img.naturalHeight * scale;
        ctx.drawImage(img, curX + (box - w) / 2, logoY + (box - h) / 2, w, h);
        curX += box + gap;
      });

      const qrSize = 480;
      const qrX = (W - qrSize) / 2;
      const qrY = 228;
      ctx.fillStyle = "#f8fafc";
      drawRoundedRect(ctx, qrX - 24, qrY - 24, qrSize + 48, qrSize + 48, 28);
      ctx.fill();
      ctx.strokeStyle = cfg.enableFrame ? cfg.frameColor : "#e2e8f0";
      ctx.lineWidth = cfg.enableFrame ? 8 : 3;
      ctx.stroke();

      if (qrStyling && typeof qrStyling.getRawData === "function") {
        const qrBlob = await qrStyling.getRawData("png");
        if (qrBlob) {
          const qrUrl = URL.createObjectURL(qrBlob);
          const qrImg = await new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = qrUrl;
          }).catch(() => null);
          if (qrImg) {
            ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
          }
          URL.revokeObjectURL(qrUrl);
        }
      }

      const amtLabel = hasAmount ? `Pay ৳${rawAmount}` : "Scan & Pay with Bangla QR";
      ctx.fillStyle = "#e0f2fe";
      drawRoundedRect(ctx, 140, 778, W - 280, 72, 36);
      ctx.fill();
      ctx.fillStyle = "#0369a1";
      ctx.font = "800 34px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(amtLabel, W / 2, 826);

      return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    }

    shareBtn.addEventListener("click", async () => {
      triggerHaptic(20);
      try {
        const blob = await buildSharePngBlob();
        if (!blob) return;
        const hasAmount = rawAmount.length > 0;
        const filename = hasAmount ? `bangla-qr-${rawAmount}.png` : "bangla-qr.png";
        const file = new File([blob], filename, { type: "image/png" });

        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: "Bangla QR Pay",
            text: hasAmount ? `Pay ৳${rawAmount} via Bangla QR` : "Scan to pay via Bangla QR",
          });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1500);
        }
      } catch {}
    });

    // Settings Controls Wiring
    settingsBtn.addEventListener("click", () => {
      triggerHaptic(15);
      settingsOverlay.classList.remove("hidden");
    });

    closeSettingsBtn.addEventListener("click", () => {
      settingsOverlay.classList.add("hidden");
    });

    settingsOverlay.addEventListener("click", (e) => {
      if (e.target === settingsOverlay) settingsOverlay.classList.add("hidden");
    });

    resetSettingsBtn.addEventListener("click", () => {
      cfg = { ...DEFAULT_CFG };
      saveConfig();
      syncInputsFromCfg();
      render();
    });

    const bind = (id, key, transform = (v) => v) => {
      const el = document.getElementById(id);
      el.addEventListener("input", () => {
        cfg[key] = el.type === "checkbox" ? el.checked : transform(el.value);
        if (id === "autoLogo" && cfg.autoLogo) {
          cfg.logoDataUrl = "";
          document.getElementById("logoUpload").value = "";
        }
        if (id === "logoSize") document.getElementById("logoSizeLabel").textContent = cfg.logoSize;
        if (id === "logoMargin") document.getElementById("logoMarginLabel").textContent = cfg.logoMargin;
        if (id === "enableFrame") document.getElementById("frameOptions").classList.toggle("hidden", !cfg.enableFrame);
        saveConfig();
        render();
      });
    };

    bind("appTheme", "appTheme");
    bind("bankSelect", "bank");
    bind("dotStyle", "dotStyle");
    bind("cornerSquareStyle", "cornerSquareStyle");
    bind("cornerDotStyle", "cornerDotStyle");
    bind("correctionLevel", "correctionLevel");
    bind("bgColor", "bgColor");
    bind("transparentBg", "transparentBg");
    bind("dotColor", "dotColor");
    bind("cornerSquareColor", "cornerSquareColor");
    bind("cornerDotColor", "cornerDotColor");
    bind("autoLogo", "autoLogo");
    bind("logoSize", "logoSize", Number);
    bind("logoMargin", "logoMargin", Number);
    bind("hideDots", "hideDots");
    bind("enableFrame", "enableFrame");
    bind("frameColor", "frameColor");
    bind("frameLabel", "frameLabel");
    bind("frameLabelColor", "frameLabelColor");
    bind("frameStyle", "frameStyle");

    document.getElementById("themePresets").addEventListener("click", (e) => {
      const sw = e.target.closest(".preset-swatch");
      if (!sw) return;
      const p = PRESETS[sw.dataset.preset];
      if (!p) return;
      document.querySelectorAll(".preset-swatch").forEach((s) => s.classList.remove("active"));
      sw.classList.add("active");
      cfg.bgColor = p.bg;
      cfg.transparentBg = false;
      cfg.dotColor = p.dot;
      cfg.cornerSquareColor = p.cs;
      cfg.cornerDotColor = p.cd;
      saveConfig();
      syncInputsFromCfg();
      render();
    });

    document.getElementById("logoUpload").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        cfg.logoDataUrl = String(reader.result || "");
        cfg.autoLogo = false;
        document.getElementById("autoLogo").checked = false;
        saveConfig();
        render();
      };
      reader.readAsDataURL(file);
    });

    document.getElementById("clearLogoBtn").addEventListener("click", () => {
      cfg.logoDataUrl = "";
      cfg.autoLogo = false;
      document.getElementById("autoLogo").checked = false;
      document.getElementById("logoUpload").value = "";
      saveConfig();
      render();
    });

    // DTMF Dial Tone + Haptics + Keypad
    const DTMF_FREQS = {
      "1": [697, 1209],
      "2": [697, 1336],
      "3": [697, 1477],
      "4": [770, 1209],
      "5": [770, 1336],
      "6": [770, 1477],
      "7": [852, 1209],
      "8": [852, 1336],
      "9": [852, 1477],
      clear: [941, 1209],
      "0": [941, 1336],
      ".": [941, 1477],
      back: [941, 1477],
    };

    function playDtmfTone(key) {
      const freqs = DTMF_FREQS[key];
      if (!freqs) return;
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!audioCtx) audioCtx = new Ctx();

        const startOscillators = () => {
          const now = audioCtx.currentTime;
          const duration = 0.075;
          const gain = audioCtx.createGain();
          gain.gain.setValueAtTime(0.06, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
          gain.connect(audioCtx.destination);

          freqs.forEach((f) => {
            const osc = audioCtx.createOscillator();
            osc.type = "sine";
            osc.frequency.setValueAtTime(f, now);
            osc.connect(gain);
            osc.start(now);
            osc.stop(now + duration + 0.005);
          });
        };

        if (audioCtx.state === "suspended") {
          audioCtx.resume().then(startOscillators).catch(() => {});
        } else {
          startOscillators();
        }
      } catch {}
    }

    function pressDigit(digit) {
      if (digit === ".") {
        if (rawAmount.includes(".")) return;
        rawAmount = rawAmount === "" ? "0." : rawAmount + ".";
        render();
        return;
      }
      if (rawAmount.includes(".") && rawAmount.split(".")[1].length >= 2) return;
      if (rawAmount.length >= 9) return;
      if (rawAmount === "0") {
        rawAmount = digit === "0" ? "0" : digit;
        render();
        return;
      }
      if (rawAmount === "" && digit === "0") return;
      rawAmount += digit;
      render();
    }

    function pressBack() {
      rawAmount = rawAmount.slice(0, -1);
      render();
    }

    function pressClear() {
      rawAmount = "";
      render();
    }

    function triggerHaptic(pattern) {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(pattern);
        } catch {}
      }
    }

    document.getElementById("amount-back-btn").addEventListener("click", () => {
      if (!rawAmount) return;
      triggerHaptic(30);
      playDtmfTone("back");
      pressBack();
    });

    document.querySelector(".keypad").addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.key) {
        triggerHaptic(25);
        playDtmfTone(btn.dataset.key);
        pressDigit(btn.dataset.key);
      } else if (btn.dataset.action === "clear") {
        triggerHaptic([25, 30, 25]);
        playDtmfTone("clear");
        pressClear();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (!settingsOverlay.classList.contains("hidden")) {
        if (e.key === "Escape") settingsOverlay.classList.add("hidden");
        return;
      }
      if ((e.key >= "0" && e.key <= "9") || e.key === ".") pressDigit(e.key);
      else if (e.key === "Backspace") pressBack();
      else if (e.key === "Escape" || e.key === "Delete") pressClear();
    });

    syncInputsFromCfg();
    render();

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
