const { parse } = require("node-html-parser");

const GOAL_ICONS = [
  // 01 Biblical Fidelity — Open Scripture & Cross
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><path d="M4 7.5C7.5 7.5 11.5 8.2 14 10C16.5 8.2 20.5 7.5 24 7.5V21.5C20.5 21.5 16.5 22.2 14 24C11.5 22.2 7.5 21.5 4 21.5V7.5Z"/><line x1="14" y1="10" x2="14" y2="24"/><line x1="14" y1="3" x2="14" y2="7.2" stroke="var(--bkw-accent)" stroke-width="1.8"/><line x1="11.8" y1="5" x2="16.2" y2="5" stroke="var(--bkw-accent)" stroke-width="1.8"/></svg>`,
  // 02 Sound Doctrine — Plumbline & Balance
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><line x1="5" y1="6" x2="23" y2="6"/><line x1="14" y1="6" x2="14" y2="17"/><polygon points="14,23 11,17 17,17" fill="var(--bkw-accent)" stroke="var(--bkw-accent)"/><line x1="8" y1="25" x2="20" y2="25"/></svg>`,
  // 03 Biblical Teaching — Structured Folio Columns
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><rect x="4.5" y="5" width="19" height="18"/><line x1="9" y1="10" x2="19" y2="10" stroke="var(--bkw-accent)" stroke-width="1.8"/><line x1="9" y1="14" x2="19" y2="14"/><line x1="9" y1="18" x2="15.5" y2="18"/></svg>`,
  // 04 Spiritual Growth — Rooted Branch
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><line x1="14" y1="24" x2="14" y2="8"/><path d="M14 15C10 15 8 12.5 8 9.5C11 9.5 14 11.5 14 15Z" fill="var(--bkw-accent)" stroke="var(--bkw-accent)"/><path d="M14 12C18 12 20 9.5 20 6.5C17 6.5 14 8.5 14 12Z"/><line x1="9" y1="24" x2="19" y2="24"/></svg>`,
  // 05 Proclaim the Gospel — Radiant Beacon Cross
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><line x1="14" y1="5" x2="14" y2="23" stroke="var(--bkw-accent)" stroke-width="1.9"/><line x1="8.5" y1="11" x2="19.5" y2="11" stroke="var(--bkw-accent)" stroke-width="1.9"/><line x1="6" y1="6" x2="8.5" y2="8.5"/><line x1="22" y1="6" x2="19.5" y2="8.5"/><line x1="6" y1="16" x2="8.5" y2="13.5"/><line x1="22" y1="16" x2="19.5" y2="13.5"/></svg>`,
  // 06 World Religions Discernment — Compass Rose
  `<svg viewBox="0 0 28 28" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square"><circle cx="14" cy="14" r="9.5"/><polygon points="14,7.5 16.4,14 14,12.6 11.6,14" fill="var(--bkw-accent)" stroke="var(--bkw-accent)"/><polygon points="14,20.5 16.4,14 14,15.4 11.6,14"/></svg>`,
];

const KJV_OT_BOOKS = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy",
  "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
  "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra",
  "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
  "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations",
  "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk",
  "Zephaniah", "Haggai", "Zechariah", "Malachi",
];

const KJV_NT_BOOKS = [
  "Matthew", "Mark", "Luke", "John", "Acts",
  "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians",
  "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy",
  "2 Timothy", "Titus", "Philemon", "Hebrews", "James",
  "1 Peter", "2 Peter", "1 John", "2 John", "3 John",
  "Jude", "Revelation",
];

function buildKjvFinderFormHtml() {
  const otOpts = KJV_OT_BOOKS.map((b, i) => `<option value="${b}"${i === 0 ? " selected" : ""}>${b}</option>`).join("");
  const ntOpts = KJV_NT_BOOKS.map((b) => `<option value="${b}">${b}</option>`).join("");
  return `<form class="bkw-kjv-finder" action="https://kjvweb.org/bible/" method="get" target="_blank" rel="noopener" data-bkw-kjv-finder>
  <div class="bkw-kjv-finder__title-row">
    <span class="bkw-kjv-finder__badge">1611 KJV</span>
    <h3 class="bkw-kjv-finder__heading">King James <em>Holy Bible</em></h3>
  </div>
  <p class="bkw-kjv-finder__lede">Select any canonical book, chapter, and verse to open the Authorized King James Scripture passage:</p>
  <div class="bkw-field">
    <label for="bkw-kjv-book">Book of the Bible</label>
    <select id="bkw-kjv-book" name="book" required>
      <optgroup label="Old Testament">${otOpts}</optgroup>
      <optgroup label="New Testament">${ntOpts}</optgroup>
    </select>
  </div>
  <div class="bkw-kjv-finder__grid">
    <div class="bkw-field">
      <label for="bkw-kjv-chapter">Chapter</label>
      <input id="bkw-kjv-chapter" type="number" name="chapter" min="1" max="150" placeholder="e.g. 1" inputmode="numeric">
    </div>
    <div class="bkw-field">
      <label for="bkw-kjv-verse">Verse</label>
      <input id="bkw-kjv-verse" type="number" name="verse" min="1" max="176" placeholder="e.g. 1" inputmode="numeric">
    </div>
  </div>
  <button type="submit" class="bkw-btn bkw-btn--solid bkw-kjv-finder__submit bkw-mag">
    <span>Find Scripture</span>
    <span aria-hidden="true">↗</span>
  </button>
  <div class="bkw-kjv-finder__quick" aria-label="Key KJV passages">
    <span class="bkw-kjv-finder__quick-label">KEY PASSAGES:</span>
    <a href="https://kjvweb.org/bible/?book=Psalms&amp;chapter=12&amp;verse=6" target="_blank" rel="noopener noreferrer">Ps 12:6</a>
    <a href="https://kjvweb.org/bible/?book=John&amp;chapter=3&amp;verse=16" target="_blank" rel="noopener noreferrer">Jn 3:16</a>
    <a href="https://kjvweb.org/bible/?book=Romans&amp;chapter=8&amp;verse=28" target="_blank" rel="noopener noreferrer">Rom 8:28</a>
    <a href="https://kjvweb.org/bible/?book=2%20Timothy&amp;chapter=2&amp;verse=15" target="_blank" rel="noopener noreferrer">2 Tim 2:15</a>
  </div>
</form>
<script>
  (function () {
    var f = document.querySelector("[data-bkw-kjv-finder]");
    if (!f || f.dataset.bkwBound) return;
    f.dataset.bkwBound = "1";
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var book = (f.elements.book && f.elements.book.value) || "Genesis";
      var ch = parseInt(f.elements.chapter && f.elements.chapter.value, 10);
      var vs = parseInt(f.elements.verse && f.elements.verse.value, 10);
      if (!ch || ch < 1) ch = 1;
      if (!vs || vs < 1) vs = 1;
      var url = "https://kjvweb.org/bible/?book=" + encodeURIComponent(book) + "&chapter=" + ch + "&verse=" + vs;
      window.open(url, "_blank", "noopener,noreferrer");
    });
  })();
</script>`;
}

function stripEmojis(str) {
  return String(str || "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, "")
    .replace(/^\s*💡\s*/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sectionHeadHtml(num, id, title, meta) {
  return `<div class="bkw-section-head bkw-section-head--home" id="${id}">
  <span class="bkw-section-head__num">${num}</span>
  <h2 class="bkw-section-head__title">${title}</h2>
  <span class="bkw-section-head__meta">${meta}</span>
</div>`;
}

function isInsideClass(node, cls) {
  let cur = node && node.parentNode;
  while (cur) {
    if (cur.classNames && cur.classNames.includes(cls)) return true;
    const cAttr = (cur.getAttribute && cur.getAttribute("class")) || "";
    if (cAttr && cAttr.split(/\s+/).includes(cls)) return true;
    cur = cur.parentNode;
  }
  return false;
}

function transformHomeHtml(html, { BKW_RESOURCES_HTML, BKW_CONTACT_HTML }) {
  const root = parse(html, { comment: true });
  const main = root.querySelector("main.content");
  if (!main) return html;

  // Replace inline <font color="#de7802"> / <font color="#00b0f0"> across Home page with theme-consistent spans
  main.querySelectorAll("font").forEach((f) => {
    f.tagName = "span";
    f.removeAttribute("color");
    f.setAttribute("class", "bkw-inline-accent");
  });

  // 1. Remove duplicate mid-page hero banner image & cartoon bible-devil.gif (never touch top .bkw-masthead!)
  main.querySelectorAll("img").forEach((img) => {
    if (isInsideClass(img, "bkw-masthead")) return;
    const src = img.getAttribute("src") || "";
    if (/bkw-hero-banner\.(?:jpg|gif)|bible_knowledge_banner\.png|bible-devil\.gif|^data:image\/gif/i.test(src)) {
      const parent = img.parentNode;
      img.remove();
      if (parent && parent.tagName === "P" && !parent.text.trim() && parent.querySelectorAll("img,iframe,script").length === 0) {
        parent.remove();
      }
    }
  });

  // 2. Transform KEYS GOALS callout + intro paragraphs + lightbulb epigraph into Section 04 Charter & 2x3 Goals Grid
  const essayHead = main.querySelector("#bkw-charter") || main.querySelector(".bkw-section-head--essay");
  const allCallouts = main.querySelectorAll("div.callout");
  const goalsCallout = allCallouts.find((c) => /KEYS?\s+GOALS/i.test(c.text));

  if (essayHead && goalsCallout) {
    // Gather intro paragraphs between essayHead and goalsCallout
    const introPs = [];
    let cursor = essayHead.nextElementSibling;
    while (cursor && cursor !== goalsCallout) {
      const next = cursor.nextElementSibling;
      if (cursor.tagName === "P" && cursor.text.trim()) {
        introPs.push(`<p>${cursor.innerHTML.trim()}</p>`);
        cursor.remove();
      } else if (cursor.tagName === "P" && !cursor.text.trim()) {
        cursor.remove();
      }
      cursor = next;
    }

    // Parse the 6 list items inside KEYS GOALS
    const lis = goalsCallout.querySelectorAll("li");
    const cards = lis.map((li, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      const icon = GOAL_ICONS[idx % GOAL_ICONS.length];
      const strong = li.querySelector("strong");
      let title = "";
      let descHtml = li.innerHTML.trim();
      if (strong) {
        title = strong.text.replace(/:\s*$/, "").trim();
        // Remove the leading <strong>...</strong> and any leading colon
        descHtml = descHtml
          .replace(/^\s*<strong>[\s\S]*?<\/strong>\s*:?\s*/i, "")
          .trim();
      }
      if (!descHtml) {
        // Item 6 is entirely bold text without a separate description
        title = "Discerning World Religions";
        descHtml = stripEmojis(li.text);
      }
      return `<article class="bkw-goal-card">
  <div class="bkw-goal-card__top">
    <span class="bkw-goal-card__num">${num}</span>
    <span class="bkw-goal-card__icon" aria-hidden="true">${icon}</span>
  </div>
  <h3 class="bkw-goal-card__title">${title}</h3>
  <p class="bkw-goal-card__desc">${descHtml}</p>
</article>`;
    });

    // Check for the lightbulb epigraph paragraph right after goalsCallout
    let epigraphHtml = "";
    const afterGoals = goalsCallout.nextElementSibling;
    if (afterGoals && afterGoals.tagName === "P" && /adhering to these principles/i.test(afterGoals.text)) {
      epigraphHtml = `<blockquote class="bkw-charter-epigraph"><p>${stripEmojis(afterGoals.innerHTML)}</p></blockquote>`;
      afterGoals.remove();
    }

    const charterBlock = `<div class="bkw-charter">
  ${introPs.length ? `<div class="bkw-charter__lead"><p class="bkw-charter__kicker">MISSION STATEMENT</p><div class="bkw-charter__prose">${introPs.join("")}</div></div>` : ""}
  <div class="bkw-goals-grid" role="list" aria-label="Six Key Ministry Goals">${cards.join("")}</div>
  ${epigraphHtml}
</div>`;

    goalsCallout.replaceWith(charterBlock);
  }

  // 3. Combine Daily Verse + Bible Verse Finder into a balanced 2-column Section 05 Scripture Studio
  const dailyH1 = main.querySelector("h1#daily-verse") || main.querySelectorAll("h1").find((h) => /Daily Verse/i.test(h.text));
  const finderH1 = main.querySelector("h1#bible-verse-finder") || main.querySelectorAll("h1").find((h) => /Bible Verse Finder/i.test(h.text));

  if (dailyH1) {
    // Remove legacy document.write Daily Verse script & standalone Bible Verse Finder script wherever markdown placed them
    let hasFinderWidget = false;
    main.querySelectorAll("script").forEach((sc) => {
      const src = sc.getAttribute("src") || "";
      const body = sc.innerHTML || "";
      if (/inspiring-images-widget/i.test(body) || /inspiring-images-widget/i.test(src)) {
        const p = sc.parentNode;
        sc.remove();
        if (p && p.tagName === "P" && !p.text.trim()) p.remove();
      } else if (/biblesearchwidget/i.test(src)) {
        const p = sc.parentNode;
        sc.remove();
        if (p && p.tagName === "P" && !p.text.trim()) p.remove();
        hasFinderWidget = true;
      }
    });
    if (finderH1) {
      finderH1.remove();
      hasFinderWidget = true;
    } else {
      hasFinderWidget = true;
    }

    const studioHtml = `${sectionHeadHtml("05", "daily-verse", "Daily Scripture &amp; Verse Lookup", "INTERACTIVE TOOLS")}
<section class="bkw-scripture-studio" aria-label="Daily Verse and King James Bible Verse Finder">
  <div class="bkw-studio-panel">
    <div class="bkw-studio-panel__head">
      <span class="bkw-studio-panel__num">01</span>
      <span class="bkw-studio-panel__label">DAILY INSPIRATION</span>
      <span class="bkw-studio-panel__tag">KJV SCRIPTURE</span>
    </div>
    <div class="bkw-studio-panel__body bkw-studio-panel__body--verse">
      <div class="bkw-daily-frame">
        <iframe class="bkw-daily-iframe" src="https://www.kingjamesbibleonline.org/inspiring-images-widget.php" title="Daily King James Bible Verse" scrolling="no" loading="lazy"></iframe>
      </div>
    </div>
  </div>
  <div class="bkw-studio-panel" id="bible-verse-finder">
    <div class="bkw-studio-panel__head">
      <span class="bkw-studio-panel__num">02</span>
      <span class="bkw-studio-panel__label">VERSE FINDER</span>
      <span class="bkw-studio-panel__tag">1611 AUTHORIZED TEXT</span>
    </div>
    <div class="bkw-studio-panel__body bkw-studio-panel__body--finder">
      ${hasFinderWidget ? buildKjvFinderFormHtml() : ""}
    </div>
  </div>
</section>`;

    dailyH1.replaceWith(studioHtml);
  }

  // 4. Section 06 — Why The King James Bible? (remove emoji & spacer gif, turn 7 📌 H2s into a numbered 7-Folio Ledger)
  const whyH1 = main.querySelectorAll("h1").find((h) => /Why The King James Bible/i.test(h.text));
  const lineageH1 = main.querySelector("h1#new-testament-manuscript-lineage") || main.querySelectorAll("h1").find((h) => /New Testament Manuscript Lineage/i.test(h.text));

  if (whyH1) {
    // Collect nodes between whyH1 and lineageH1
    const between = [];
    let cur = whyH1.nextElementSibling;
    while (cur && cur !== lineageH1) {
      between.push(cur);
      cur = cur.nextElementSibling;
    }

    const introNodes = [];
    const reasons = [];
    let currentReason = null;

    for (const node of between) {
      if (node.tagName === "H2") {
        const cleanHeading = stripEmojis(node.text).replace(/^\d+\.\s*/, "").trim();
        const idAttr = node.getAttribute("id") || "";
        currentReason = { id: idAttr, title: cleanHeading, body: [] };
        reasons.push(currentReason);
      } else if (node.tagName === "P" && !node.text.trim() && node.querySelectorAll("img").length === 0) {
        // skip empty paragraph
      } else if (currentReason) {
        currentReason.body.push(node.outerHTML);
      } else {
        introNodes.push(node.outerHTML);
      }
      node.remove();
    }

    const reasonsHtml = reasons
      .map((r, i) => {
        const num = String(i + 1).padStart(2, "0");
        return `<article class="bkw-reason-row" ${r.id ? `id="${r.id}"` : ""}>
  <div class="bkw-reason-row__num"><span>${num}</span></div>
  <div class="bkw-reason-row__content">
    <h3 class="bkw-reason-row__title">${r.title}</h3>
    <div class="bkw-reason-row__prose">${r.body.join("")}</div>
  </div>
</article>`;
      })
      .join("");

    whyH1.replaceWith(
      `${sectionHeadHtml("06", "why-the-king-james-bible", "Why The King James Bible?", "SEVEN PILLARS")}
${introNodes.length ? `<div class="bkw-section-lede">${introNodes.join("")}</div>` : ""}
<div class="bkw-reasons-ledger">${reasonsHtml}</div>`
    );
  }

  // 5. Section 07 — New Testament Manuscript Lineage (clean emojis, center 3D figure plates, stream badges, conclusion & CTA)
  if (lineageH1) {
    lineageH1.replaceWith(
      sectionHeadHtml("07", "new-testament-manuscript-lineage", "New Testament Manuscript Lineage", "THREE TEXTUAL STREAMS")
    );
  }

  // Frame the 3D lineage diagram cleanly
  main.querySelectorAll('img[src="/img/nt-manuscripts-3d.png"]').forEach((img) => {
    const p = img.parentNode;
    const plate = `<figure class="bkw-figure-plate bkw-figure-plate--wide">
  <div class="bkw-figure-plate__bar"><span>FIG. 01 · MANUSCRIPT TRANSMISSION</span><span>ALEXANDRIAN · TRADITIONAL · WESTERN</span></div>
  <div class="bkw-figure-plate__stage"><img src="/img/nt-manuscripts-3d.png" alt="New Testament Manuscript Lineage — Three Textual Streams" loading="lazy" decoding="async"></div>
</figure>`;
    if (p && p.tagName === "P") p.replaceWith(plate);
    else img.replaceWith(plate);
  });

  // Upgrade the two fruit-tree figures into matching framed Figure Plates
  main.querySelectorAll("figure.bkw-diagram-fig").forEach((fig) => {
    const img = fig.querySelector("img");
    const cap = fig.querySelector("figcaption");
    if (!img) return;
    const src = img.getAttribute("src") || "";
    const isGood = /good-fruit-tree/i.test(src);
    const barLeft = isGood ? "FIG. 02 · THE GOOD TREE (TEXTUS RECEPTUS)" : "FIG. 03 · THE CORRUPT TREE (MINORITY TEXTS)";
    const barRight = isGood ? "VITAL DOCTRINES PRESERVED" : "MODERN REVISIONS";
    const quote = cap ? cap.innerHTML : "";
    const plate = `<figure class="bkw-figure-plate bkw-figure-plate--tree">
  <div class="bkw-figure-plate__bar"><span>${barLeft}</span><span>${barRight}</span></div>
  <div class="bkw-figure-plate__stage"><img src="${src}" alt="${isGood ? "Good Fruit Tree — KJV Holy Bible" : "Evil Fruit Tree — Modern English Bibles"}" loading="lazy" decoding="async"></div>
  ${quote ? `<figcaption class="bkw-figure-plate__caption">${quote}</figcaption>` : ""}
</figure>`;
    const parentP = fig.parentNode && fig.parentNode.tagName === "P" ? fig.parentNode : fig;
    parentP.replaceWith(plate);
  });

  // Clean emojis & add editorial stream kickers on H2s in Section 07
  const STREAM_META = [
    { re: /Traditional Text/i, kicker: "STREAM I · BYZANTINE MAJORITY (95%+ MSS)" },
    { re: /Alexandrian Text/i, kicker: "STREAM II · ALEXANDRIAN MINORITY" },
    { re: /Western Text/i, kicker: "STREAM III · WESTERN EXPANSION" },
    { re: /Sure Foundation/i, kicker: "DOCTRINAL SYNTHESIS" },
    { re: /Summary Table/i, kicker: "COMPARATIVE OVERVIEW" },
  ];

  main.querySelectorAll("h2").forEach((h2) => {
    if (h2.classNames && h2.classNames.includes("bkw-section-head__title")) return;
    const raw = h2.text;
    const clean = stripEmojis(raw);
    const match = STREAM_META.find((m) => m.re.test(clean));
    if (match) {
      const id = h2.getAttribute("id") || "";
      h2.replaceWith(
        `<div class="bkw-subhead" ${id ? `id="${id}"` : ""}>
  <span class="bkw-subhead__kicker">${match.kicker}</span>
  <h3 class="bkw-subhead__title">${clean}</h3>
</div>`
      );
    } else if (clean !== raw.trim()) {
      h2.innerHTML = clean;
    }
  });

  // Upgrade CONCLUSION callout + "Let go to explore..." CTA link
  const conclusionCallout = main.querySelectorAll("div.callout").find((c) => /CONCLUSION/i.test(c.text));
  if (conclusionCallout) {
    const contentDiv = conclusionCallout.querySelector(".callout-content");
    const bodyHtml = contentDiv ? contentDiv.innerHTML.trim() : `<p>${stripEmojis(conclusionCallout.text.replace(/CONCLUSION/i, ""))}</p>`;
    let ctaHtml = "";
    const nextEl = conclusionCallout.nextElementSibling;
    if (nextEl && nextEl.tagName === "P" && /read and understand KJV/i.test(nextEl.text)) {
      const link = nextEl.querySelector("a");
      const href = (link && link.getAttribute("href")) || "/contents/kjv-bible/read-and-understand-kjv-bible-english/";
      ctaHtml = `<div class="bkw-conclusion-plaque__cta">
    <div class="bkw-conclusion-plaque__cta-copy">
      <span class="bkw-conclusion-plaque__cta-kicker">NEXT IN VOL. I · THE KING JAMES BIBLE</span>
      <span class="bkw-conclusion-plaque__cta-title">How to Read &amp; Understand KJV Bible English</span>
    </div>
    <a class="bkw-btn bkw-btn--solid bkw-mag" href="${href}"><span>Explore Guide</span> <span aria-hidden="true">↗</span></a>
  </div>`;
      nextEl.remove();
    }
    conclusionCallout.replaceWith(
      `<aside class="bkw-conclusion-plaque" aria-label="Conclusion">
  <div class="bkw-conclusion-plaque__body">
    <p class="bkw-conclusion-plaque__kicker">CONCLUSION · PROVIDENTIAL PRESERVATION</p>
    <div class="bkw-conclusion-plaque__prose">${bodyHtml}</div>
  </div>
  ${ctaHtml}
</aside>`
    );
  }

  // 6. Section 08 — Recommended Resources
  const resH1 = main.querySelector("h1#resources") || main.querySelectorAll("h1").find((h) => /^Resources$/i.test(stripEmojis(h.text)));
  if (resH1) {
    resH1.replaceWith(sectionHeadHtml("08", "resources", "Recommended Resources", "EXTERNAL ARCHIVES"));
    if (!main.querySelector(".bkw-resources")) {
      const resHead = main.querySelector("#resources");
      if (resHead) resHead.insertAdjacentHTML("afterend", BKW_RESOURCES_HTML);
    }
  }

  // 7. Section 09 — Contact Us (ALWAYS ensure BKW_CONTACT_HTML is present even if Obsidian WELCOME.md has no <form>!)
  const contactH1 = main.querySelector("h1#contact-us") || main.querySelectorAll("h1").find((h) => /Contact Us/i.test(stripEmojis(h.text)));
  if (contactH1) {
    contactH1.replaceWith(sectionHeadHtml("09", "contact-us", "Contact Us", "CORRESPONDENCE"));
    const contactHead = main.querySelector("#contact-us");
    if (contactHead && !main.querySelector(".bkw-contact")) {
      contactHead.insertAdjacentHTML("afterend", BKW_CONTACT_HTML);
    }
  }

  // 8. Wrap "Share this website click below." + AddToAny buttons into an Editorial Share Bar
  const a2a = main.querySelector(".a2a_kit");
  if (a2a) {
    a2a.setAttribute("data-a2a-url", "https://bkw.netlify.app/");
    const prev = a2a.previousElementSibling;
    if (prev && prev.tagName === "P" && /Share this website/i.test(prev.text)) {
      prev.remove();
    }
    a2a.replaceWith(
      `<div class="bkw-share-bar" aria-label="Share Bible Knowledge Web">
  <div class="bkw-share-bar__copy">
    <span class="bkw-share-bar__kicker">SHARE THIS ARCHIVE</span>
    <span class="bkw-share-bar__text">Pass these studies along to fellow believers &amp; seekers</span>
  </div>
  ${a2a.outerHTML}
</div>`
    );
  }

  // 9. Rebuild the right-hand "ON THIS FOLIO" TOC on the Home page so it mirrors Sections 01–09 cleanly without emojis or broken IDs!
  const tocOl = root.querySelector(".toc-container nav.toc > ol") || root.querySelector(".toc-container > ol");
  if (tocOl) {
    const homeSections = [
      ["#bkw-spotlight", "Featured Pathways"],
      ["#bkw-library", "The Four-Volume Archive"],
      ["#bkw-latest", "Newly Inscribed"],
      ["#bkw-charter", "Ministry Charter & Core Goals"],
      ["#daily-verse", "Daily Scripture & Verse Lookup"],
      ["#why-the-king-james-bible", "Why The King James Bible?"],
      ["#new-testament-manuscript-lineage", "New Testament Manuscript Lineage"],
      ["#resources", "Recommended Resources"],
      ["#contact-us", "Contact Us"],
    ];
    tocOl.set_content(
      homeSections
        .map(([href, label]) => `<li><a href="${href}">${label}</a></li>`)
        .join("")
    );
  }

  // Also replace "WELCOME" label in the right TOC header on the Home page with "Bible Knowledge Web"
  const tocTitle = root.querySelector(".toc .toc-title") || root.querySelector(".toc-container .toc-title-note");
  if (tocTitle && /^\s*WELCOME\s*$/i.test(tocTitle.text)) {
    tocTitle.set_content("Bible Knowledge Web");
  }

  return root.toString();
}

module.exports = { transformHomeHtml };
