// The public profile workflow exports only additions after the original catalogue.
(function () {
  "use strict";
  const owner = "mek-khondakar";
  const root = "https://github.com/" + owner + "/";
  const feed = "https://raw.githubusercontent.com/mek-khondakar/mek-khondakar/main/profile/portfolio-projects.json";

  function liveURL(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {}
    return "";
  }

  function additions(data, links) {
    if (!Array.isArray(data)) return [];
    const names = new Set(links.map(href => href.split(/[?#]/)[0].replace(/\/$/, "").toLowerCase()));
    const ids = new Set();
    const cards = [];
    for (const item of data) {
      if (!item || !/^\d+$/.test(item.id) || ids.has(item.id) ||
          typeof item.name !== "string" || !/^[a-zA-Z0-9._-]+$/.test(item.name) ||
          /^\.+$/.test(item.name) || item.name.toLowerCase() === owner) continue;
      const code = root + item.name;
      if (names.has(code.toLowerCase())) continue;
      names.add(code.toLowerCase());
      ids.add(item.id);
      const title = item.name.replace(/[-_]+/g, " ").trim() || item.name;
      const description = typeof item.description === "string" ? item.description.trim() : "";
      cards.push({
        title, code, live: liveURL(item.live),
        description: description.length > 180 ? description.slice(0,177) + "…" :
          description || (item.fork ? "Public GitHub fork." : "Public GitHub repository."),
        languages: Array.isArray(item.languages) ? item.languages.filter(x => typeof x === "string").slice(0,3) : []
      });
    }
    return cards;
  }

  function cardFor(project) {
    function element(tag, css, text) {
      const node = document.createElement(tag);
      if (css) node.className = css;
      if (text) node.textContent = text;
      return node;
    }
    function icon(css) {
      const node = element("i", css);
      node.setAttribute("aria-hidden", "true");
      return node;
    }
    const card = element("article", "project-card");
    const thumb = element("div", "project-thumb");
    const icons = { JavaScript: "fa-brands fa-js", HTML: "fa-brands fa-html5",
      CSS: "fa-brands fa-css3-alt", Python: "fa-brands fa-python", Java: "fa-brands fa-java" };
    thumb.append(icon(icons[project.languages[0]] || "fa-solid fa-laptop-code"));
    const body = element("div", "project-body");
    body.style.overflowWrap = "anywhere";
    body.append(element("h3", "", project.title), element("p", "", project.description));
    if (project.languages.length) {
      const chips = element("div", "chip-row small");
      for (const name of project.languages) chips.append(element("span", "chip", name));
      body.append(chips);
    }
    const links = element("div", "project-links");
    links.style.flexWrap = "wrap";
    function link(href, css, text) {
      const a = element("a");
      a.href = href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.append(icon(css), " " + text);
      links.append(a);
    }
    if (project.live) link(project.live, "fa-solid fa-arrow-up-right-from-square", "Live Demo");
    link(project.code, "fa-brands fa-github", "Code");
    body.append(links);
    card.append(thumb, body);
    return card;
  }

  async function loadProjects(grid) {
    const response = await fetch(feed, { cache: "no-cache", credentials: "omit" });
    if (!response.ok) throw new Error("Project feed unavailable");
    const data = await response.json();
    const links = Array.from(grid.querySelectorAll("a[href]"), a => a.href);
    const cards = additions(data, links);
    if (cards.length) grid.append(...cards.map(cardFor));
  }

  if (typeof module === "object" && module.exports) module.exports = { additions, cardFor };
  if (typeof document !== "undefined") {
    const grid = document.getElementById("projectGrid");
    if (grid) loadProjects(grid).catch(() => console.warn("Showing the built-in project list."));
  }
})();
