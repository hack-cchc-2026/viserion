await (async () => {
  const config = globalThis.VERIFY_UI ?? {};
  const routes = config.routes ?? [location.pathname + location.search];
  const viewports = config.viewports ?? [[320, 568], [390, 844], [768, 1024], [1024, 700], [1440, 900]];
  const settleMs = config.settleMs ?? 4000;
  const minTouchHeight = config.minTouchHeight ?? 44;

  const unique = (items, limit = 5) => [...new Set(items)].slice(0, limit);

  const describe = (el) => {
    const id = el.id ? `#${el.id}` : "";
    const text = (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30);
    return `${el.tagName.toLowerCase()}${id} "${text}"`;
  };

  const hasAccessibleName = (el, doc) => {
    if (el.getAttribute("aria-label") || el.getAttribute("title")) return true;
    const ids = el.getAttribute("aria-labelledby");
    if (ids && ids.split(" ").some((id) => doc.getElementById(id)?.textContent.trim())) return true;
    if (el.textContent.trim()) return true;
    if (el.id && doc.querySelector(`label[for="${el.id}"]`)) return true;
    return Boolean(el.closest("label"));
  };

  const isVisible = (el, win) => {
    const style = win.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return style.display !== "none" && style.visibility !== "hidden" && box.width > 0 && box.height > 0;
  };

  const measure = (frame, route, [width, height]) => {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    const root = doc.scrollingElement;
    const issues = [];

    if (root.scrollHeight > win.innerHeight + 1) {
      const culprits = [...doc.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().bottom > win.innerHeight + 1)
        .filter((el) => ["absolute", "fixed"].includes(win.getComputedStyle(el).position))
        .map(describe);
      issues.push({ type: "page-vertical-scroll", detail: `${root.scrollHeight}px > ${win.innerHeight}px`, culprits: unique(culprits) });
    }

    if (root.scrollWidth > win.innerWidth + 1) {
      const culprits = [...doc.querySelectorAll("body *")]
        .filter((el) => el.getBoundingClientRect().right > win.innerWidth + 1)
        .map(describe);
      issues.push({ type: "page-horizontal-scroll", detail: `${root.scrollWidth}px > ${win.innerWidth}px`, culprits: unique(culprits) });
    }

    const interactive = [...doc.querySelectorAll("button, input, textarea, select, a[href]")].filter((el) => isVisible(el, win));

    const small = interactive
      .filter((el) => el.matches("button:not([role=tab]), input:not([type=checkbox]):not([type=radio]), textarea, select"))
      .filter((el) => el.getBoundingClientRect().height < minTouchHeight - 0.5)
      .map((el) => `${describe(el)} ${Math.round(el.getBoundingClientRect().height)}px`);
    if (small.length) issues.push({ type: "small-touch-target", detail: `under ${minTouchHeight}px`, culprits: unique(small) });

    const unnamed = interactive.filter((el) => !hasAccessibleName(el, doc)).map(describe);
    if (unnamed.length) issues.push({ type: "missing-accessible-name", culprits: unique(unnamed) });

    const imagesWithoutAlt = [...doc.querySelectorAll("img:not([alt])")].map((el) => el.getAttribute("src"));
    if (imagesWithoutAlt.length) issues.push({ type: "image-without-alt", culprits: unique(imagesWithoutAlt) });

    const exposedIcons = [...doc.querySelectorAll("svg")]
      .filter((svg) => isVisible(svg, win) && svg.getAttribute("aria-hidden") !== "true" && !svg.closest("[aria-hidden=true]"))
      .filter((svg) => !svg.getAttribute("aria-label") && !svg.querySelector("title"))
      .map((svg) => describe(svg.parentElement));
    if (exposedIcons.length) issues.push({ type: "icon-without-aria-hidden", culprits: unique(exposedIcons) });

    if (/[«»]/.test(doc.body.innerText)) issues.push({ type: "angle-quotes", detail: "use straight quotes" });

    [...doc.querySelectorAll("[role=log]")]
      .filter((log) => log.scrollHeight > log.clientHeight)
      .filter((log) => Math.abs(log.scrollHeight - log.clientHeight - log.scrollTop) >= 2)
      .forEach(() => issues.push({ type: "log-not-at-end", detail: "role=log does not show the last message" }));

    return { route, width, height, ok: issues.length === 0, issues };
  };

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-20000px;top:0;display:flex;gap:8px";
  document.body.append(host);

  const cases = routes.flatMap((route) => viewports.map((viewport) => ({ route, viewport })));
  const loaded = await Promise.all(
    cases.map(({ route, viewport: [width, height] }) => {
      const frame = document.createElement("iframe");
      frame.src = route;
      frame.style.cssText = `flex:none;width:${width}px;height:${height}px;border:0`;
      host.append(frame);
      return new Promise((resolve) => frame.addEventListener("load", () => resolve(frame), { once: true }));
    }),
  );
  await new Promise((resolve) => setTimeout(resolve, settleMs));
  const results = loaded.map((frame, index) => measure(frame, cases[index].route, cases[index].viewport));
  host.remove();

  return JSON.stringify(
    {
      total: results.length,
      failing: results.filter((result) => !result.ok).length,
      failures: results.filter((result) => !result.ok),
      passing: results.filter((result) => result.ok).map((result) => `${result.route} @ ${result.width}x${result.height}`),
    },
    null,
    1,
  );
})();
