/* Progressive enhancement for the portfolio's existing and automatically added projects. */
(function () {
  "use strict";
  const grid = document.getElementById("projectGrid");
  if (!grid || typeof HTMLDialogElement === "undefined" || !HTMLDialogElement.prototype.showModal) return;

  function node(tag, className, content) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content) element.textContent = content;
    return element;
  }
  function linkText(link) { return link.textContent.trim().replace(/\s+/g, " "); }
  const dialog = node("dialog", "project-detail-dialog");
  dialog.setAttribute("aria-labelledby", "project-modal-title");
  document.body.append(dialog);
  let opener = null;
  function close() { if (dialog.open) dialog.close(); }
  dialog.addEventListener("close", () => {
    document.body.classList.remove("project-modal-open");
    document.body.style.removeProperty("--project-modal-scrollbar");
    if (opener && opener.isConnected && !opener.closest("[hidden]")) opener.focus({preventScroll:true});
    opener = null;
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close();
  });

  function openProject(card, trigger) {
    const body = card.querySelector(".project-body");
    const title = body.querySelector("h3");
    const description = body.querySelector("p:not(.project-note):not(.project-card-summary)");
    const tags = body.querySelector(".chip-row:not(.project-chip-summary)");
    const details = body.querySelector(".project-details");
    const note = body.querySelector(".project-note");
    const links = body.querySelector(".project-links");
    const shell = node("div", "project-modal-shell");
    const header = node("div", "project-modal-header");
    const heading = node("h2", "", title.textContent);
    heading.id = "project-modal-title";
    const closeButton = node("button", "project-modal-close", "×");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close project details");
    closeButton.addEventListener("click", close);
    header.append(heading, closeButton);
    const layout = node("div", "project-modal-layout");
    const visual = node("div", "project-modal-visual");
    const gallery = card.querySelector(".project-gallery");
    const slideLinks = gallery ? Array.from(gallery.querySelectorAll(".project-gallery-slide")) : [];
    const screenshots = slideLinks.map(a => {
      const image = a.querySelector("img");
      return {href:a.href, src:image && (image.getAttribute("src") || image.dataset.src), alt:image && image.alt || title.textContent};
    }).filter(image => image.src);
    if (screenshots.length) {
      const preview = node("a", "project-modal-preview");
      preview.target = "_blank";
      preview.rel = "noopener noreferrer";
      const image = node("img");
      image.decoding = "async";
      preview.append(image);
      visual.append(preview);
      const thumbs = node("div", "project-modal-thumbnails");
      const thumbButtons = [];
      function choose(index) {
        const selected = screenshots[index];
        if (!selected) return;
        preview.href = selected.href;
        preview.setAttribute("aria-label", "Open full screenshot: " + selected.alt);
        image.src = selected.src;
        image.alt = selected.alt;
        thumbButtons.forEach((button, i) => button.setAttribute("aria-current", String(i === index)));
      }
      screenshots.forEach((shot, index) => {
        const button = node("button", "project-modal-thumbnail");
        button.type = "button";
        button.setAttribute("aria-label", "View screenshot " + (index + 1));
        const thumbnail = node("img");
        thumbnail.src = shot.src;
        thumbnail.alt = "";
        thumbnail.loading = "lazy";
        button.append(thumbnail);
        button.addEventListener("click", () => choose(index));
        thumbButtons.push(button);
        thumbs.append(button);
      });
      if (screenshots.length > 1) visual.append(thumbs);
      choose(Math.min(screenshots.length - 1, Math.max(0, Number(gallery.dataset.activeSlide || 1) - 1)));
    } else {
      const preview = node("div", "project-modal-preview");
      const icon = card.querySelector(".project-thumb i");
      if (icon) preview.append(icon.cloneNode(true));
      else {
        const image = card.querySelector(".project-thumb img");
        if (image) preview.append(image.cloneNode(true));
      }
      visual.append(preview);
    }

    const copy = node("div", "project-modal-copy");
    if (description) copy.append(node("p", "project-modal-description", description.textContent.trim()));
    if (tags) copy.append(tags.cloneNode(true));
    if (details) {
      const list = details.querySelector("ul");
      if (list) {
        const features = node("section", "project-modal-features");
        const full = list.cloneNode(true);
        full.removeAttribute("style");
        features.append(node("h3", "", "Project features"), full);
        copy.append(features);
      }
    }
    if (note) copy.append(node("p", "project-modal-note", note.textContent.trim()));
    if (links) {
      const all = links.cloneNode(true);
      all.className = "project-links project-modal-links";
      all.removeAttribute("style");
      all.querySelectorAll("a").forEach(link => {
        if ((link.getAttribute("href") || "").startsWith("#")) link.addEventListener("click", close);
      });
      copy.append(all);
    }
    layout.append(visual, copy);
    shell.append(header, layout);
    dialog.replaceChildren(shell);
    opener = trigger;
    const scrollbar = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    document.body.style.setProperty("--project-modal-scrollbar", scrollbar + "px");
    document.body.classList.add("project-modal-open");
    dialog.showModal();
    dialog.scrollTop = 0;
    closeButton.focus({preventScroll:true});
  }

  function enhance(card) {
    if (card.classList.contains("project-card--compact")) return;
    const body = card.querySelector(".project-body");
    const title = body && body.querySelector("h3");
    if (!title) return;
    const tags = body.querySelector(".chip-row");
    const links = body.querySelector(".project-links");
    if (card.querySelector('[data-project-gallery="emergency-directory-demo"]')) {
      const description = body.querySelector("p:not(.project-note)");
      if (description) {
        const preview = node("p", "project-card-summary", "Simulated JavaScript coursework — not an emergency service.");
        description.classList.add("project-full-description");
        description.after(preview);
      }
    }
    const summary = node("div", "chip-row small project-chip-summary");
    const chips = tags ? Array.from(tags.querySelectorAll(".chip")) : [];
    chips.slice(0, 2).forEach(chip => summary.append(chip.cloneNode(true)));
    if (chips.length > 2) {
      const extra = node("span", "chip project-chip-more", "+" + (chips.length - 2));
      extra.title = chips.slice(2).map(chip => chip.textContent.trim()).join(", ");
      summary.append(extra);
    }
    if (tags) tags.after(summary);
    else if (links) links.before(summary);
    else body.append(summary);
    const actions = node("div", "project-compact-actions");
    const button = node("button", "project-detail-button", "View Details");
    button.type = "button";
    button.setAttribute("aria-haspopup", "dialog");
    button.setAttribute("aria-label", "View details: " + title.textContent.trim());
    button.title = "View full project details";
    button.addEventListener("click", () => openProject(card, button));
    actions.append(button);

    const originals = links ? Array.from(links.querySelectorAll("a")) : [];
    const install = originals.find(link => /\binstall\b/i.test(linkText(link)));
    const live = originals.find(link => /^live\b/i.test(linkText(link)));
    const code = originals.find(link => /^code\b/i.test(linkText(link)));
    function shortcut(original, label, isInstall) {
      if (!original) return;
      const link = original.cloneNode(false);
      link.className = "project-card-shortcut" + (isInstall ? " is-install" : "");
      link.setAttribute("aria-label", original.getAttribute("aria-label") || linkText(original));
      link.title = original.title || linkText(original);
      const icon = original.querySelector("i");
      if (icon) {
        const copy = icon.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        link.append(copy);
      }
      link.append(node("span", "project-shortcut-label", label));
      actions.append(link);
    }
    shortcut(install || live, install ? "Install" : "Live", Boolean(install));
    shortcut(code, "Code", false);
    body.append(actions);
    card.classList.add("project-card--compact");
  }
  function render() {
    Array.from(grid.children).filter(card => card.classList.contains("project-card")).forEach(enhance);
  }
  render();
  new MutationObserver(render).observe(grid, {childList:true});
})();
