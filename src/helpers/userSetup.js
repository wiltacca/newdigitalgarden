const { transformHomeHtml } = require("./bkwHomeTransform");

function userMarkdownSetup(md) {
  // The md parameter stands for the markdown-it instance used throughout the site generator.
  // Feel free to add any plugin you want here instead of /.eleventy.js
}

/* ------------------------------------------------------------------
 * Bible Knowledge Web — "Illuminated Manuscript" helpers.
 * Filters used by the custom components in src/site/_includes/components/user.
 * ------------------------------------------------------------------ */

const LIBRARY = {
  "KJV Bible": { numeral: "I", label: "The King James Bible" },
  Applications: { numeral: "II", label: "Christian Applications" },
  Doctrines: { numeral: "III", label: "Doctrine" },
  Religions: { numeral: "IV", label: "World Religions" },
};

function folderOf(note) {
  const match = (note.filePathStem || "").match(/\/notes\/Contents\/([^/]+)\//);
  return match ? match[1] : null;
}

function titleOf(note) {
  if (note.data && note.data.title) return note.data.title;
  const parts = (note.filePathStem || "").split("/");
  return parts[parts.length - 1];
}

function summarize(note) {
  return {
    title: titleOf(note),
    url: note.url,
    folder: folderOf(note),
    created: note.data ? note.data.created : null,
  };
}

function byTitle(a, b) {
  return a.title.localeCompare(b.title, "en", { numeric: true });
}

function userEleventySetup(eleventyConfig) {
  // All notes in one library folder, alphabetically.
  eleventyConfig.addFilter("bkwFolder", (notes, folder) =>
    (notes || [])
      .filter((n) => folderOf(n) === folder)
      .map(summarize)
      .sort(byTitle)
  );

  // Most recently written studies across the whole library.
  eleventyConfig.addFilter("bkwLatest", (notes, count = 6) =>
    (notes || [])
      .filter((n) => folderOf(n))
      .map(summarize)
      .sort((a, b) => new Date(b.created || 0) - new Date(a.created || 0))
      .slice(0, count)
  );

  // Number of studies in the library (excludes the home page).
  eleventyConfig.addFilter("bkwCount", (notes) =>
    (notes || []).filter((n) => folderOf(n)).length
  );

  // Previous / next study inside the same library folder.
  eleventyConfig.addFilter("bkwSiblings", (notes, url) => {
    const current = (notes || []).find((n) => n.url === url);
    if (!current) return null;
    const folder = folderOf(current);
    if (!folder) return null;
    const list = (notes || [])
      .filter((n) => folderOf(n) === folder)
      .map(summarize)
      .sort(byTitle);
    const index = list.findIndex((n) => n.url === url);
    return {
      folder,
      label: (LIBRARY[folder] && LIBRARY[folder].label) || folder,
      numeral: (LIBRARY[folder] && LIBRARY[folder].numeral) || "",
      position: index + 1,
      total: list.length,
      prev: index > 0 ? list[index - 1] : null,
      next: index < list.length - 1 ? list[index + 1] : null,
    };
  });

  // Library metadata for a note URL (used for breadcrumbs).
  eleventyConfig.addFilter("bkwLibraryOf", (notes, url) => {
    const current = (notes || []).find((n) => n.url === url);
    const folder = current ? folderOf(current) : null;
    if (!folder) return null;
    return { folder, ...(LIBRARY[folder] || { numeral: "", label: folder }) };
  });

  // "12 Mar 2026"
  eleventyConfig.addFilter("bkwDate", (value) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  });

  // Estimated reading time in minutes from rendered HTML.
  eleventyConfig.addFilter("bkwReadingTime", (html) => {
    const text = String(html || "").replace(/<[^>]*>/g, " ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
  });

  // Fallback page title from filePathStem when frontmatter title is omitted.
  eleventyConfig.addFilter("bkwStemTitle", (stem) => {
    const parts = String(stem || "").split("/").filter(Boolean);
    return parts[parts.length - 1] || "Bible Knowledge Web";
  });

  // Clean plain-text description for Open Graph / meta description tags.
  eleventyConfig.addFilter("bkwExcerpt", (html, title, url) => {
    const defaultDesc =
      "An independent theological archive exploring biblical doctrine, Christian applications, the King James Scriptures, and world religions.";
    if (!url || url === "/" || url === "/welcome/") {
      return defaultDesc;
    }
    const plain = String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/\s+/g, " ")
      .trim();
    if (!plain || plain.length < 30) {
      return title ? `${title} — ${defaultDesc}` : defaultDesc;
    }
    const clipped = plain.length > 160 ? plain.slice(0, 157).replace(/\s+\S*$/, "") + "…" : plain;
    return clipped.replace(/"/g, "'");
  });

  // Protect redesigned Contact Us form and block legacy Jotform widget even when
  // WELCOME.md is republished from Obsidian.
  const BKW_CONTACT_HTML = `<section class="bkw-contact" aria-label="Contact Bible Knowledge Web">
  <div class="bkw-contact__info">
    <p class="bkw-contact__kicker">CORRESPONDENCE</p>
    <h2 class="bkw-contact__heading">Send a <em>Message</em></h2>
    <p class="bkw-contact__lede">Have a question on biblical doctrine, Christian living, the King James Scriptures, or comparative religion? Write directly using the form and your note will be delivered to our inbox.</p>
    <dl class="bkw-contact__meta">
      <div><dt>RESPONSE</dt><dd>Every inquiry is read personally and answered by email.</dd></div>
      <div><dt>TOPICS WELCOME</dt><dd>KJV Bible · Christian Applications · Doctrine · World Religions</dd></div>
    </dl>
  </div>
  <form class="bkw-contact__form" name="contact" method="POST" data-netlify="true" netlify-honeypot="bot-field" data-bkw-contact-form>
    <input type="hidden" name="form-name" value="contact" />
    <input type="hidden" name="subject" value="New message from Bible Knowledge Web (%{submissionId})" />
    <p class="bkw-hp" aria-hidden="true"><label>Leave this field empty: <input name="bot-field" tabindex="-1" autocomplete="off" /></label></p>
    <div class="bkw-contact__row">
      <div class="bkw-field"><label for="bkw-contact-name">Your Name</label><input id="bkw-contact-name" type="text" name="name" placeholder="Full name" required autocomplete="name" /></div>
      <div class="bkw-field"><label for="bkw-contact-email">Your Email</label><input id="bkw-contact-email" type="email" name="email" placeholder="you@example.com" required autocomplete="email" /></div>
    </div>
    <div class="bkw-field"><label for="bkw-contact-topic">Topic</label><select id="bkw-contact-topic" name="topic"><option value="General Inquiry">General Inquiry</option><option value="The King James Bible">The King James Bible</option><option value="Christian Applications">Christian Applications</option><option value="Doctrine">Doctrine</option><option value="World Religions">World Religions</option></select></div>
    <div class="bkw-field"><label for="bkw-contact-message">Message</label><textarea id="bkw-contact-message" name="message" rows="5" placeholder="Write your question or message..." required></textarea></div>
    <div class="bkw-contact__foot"><button type="submit" class="bkw-btn bkw-btn--solid bkw-mag"><span>Send Message</span> <i data-lucide="arrow-up-right"></i></button><p class="bkw-contact__status" data-bkw-contact-status role="status" aria-live="polite"></p></div>
  </form>
</section>
<script>
  (function () {
    var form = document.querySelector("[data-bkw-contact-form]");
    var status = document.querySelector("[data-bkw-contact-status]");
    if (!form || !status || form.dataset.bkwBound) return;
    form.dataset.bkwBound = "1";
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      if (btn) btn.disabled = true;
      status.className = "bkw-contact__status";
      status.textContent = "Sending message...";
      var body = new URLSearchParams(new FormData(form)).toString();
      fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          form.reset();
          status.className = "bkw-contact__status is-ok";
          status.textContent = "Message received — thank you for writing.";
        })
        .catch(function () {
          status.className = "bkw-contact__status is-err";
          status.textContent = "Could not send right now. Please try again in a moment.";
        })
        .finally(function () {
          if (btn) btn.disabled = false;
        });
    });
  })();
</script>`;

  const BKW_RESOURCES_HTML = `<section class="bkw-resources" aria-label="Recommended Bible Study Resources">
  <a class="bkw-resource-card" href="https://kjbrc.org/" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <path d="M16 3L5 7.2V15.4C5 22.1 9.8 27.3 16 29C22.2 27.3 27 22.1 27 15.4V7.2L16 3Z"/>
        <path d="M10.5 12.5C12.3 12.5 14.3 13 16 14.2C17.7 13 19.7 12.5 21.5 12.5V20.2C19.7 20.2 17.7 20.7 16 21.8C14.3 20.7 12.3 20.2 10.5 20.2V12.5Z"/>
        <line x1="16" y1="7.5" x2="16" y2="21.8" stroke="var(--bkw-accent)" stroke-width="1.8"/>
        <line x1="13.2" y1="10" x2="18.8" y2="10" stroke="var(--bkw-accent)" stroke-width="1.8"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">01</span>
        <span class="bkw-resource-card__host">KJBRC.ORG</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">King James Bible Research Council</span>
      <span class="bkw-resource-card__desc">Standing for the enduring words of God &amp; KJV scholarship</span>
    </span>
  </a>
  <a class="bkw-resource-card" href="https://kjvweb.org/" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <path d="M4.5 7.5C8 7.5 13 8.2 16 10.2C19 8.2 24 7.5 27.5 7.5V23.5C24 23.5 19 24.2 16 26.2C13 24.2 8 23.5 4.5 23.5V7.5Z"/>
        <line x1="16" y1="10.2" x2="16" y2="26.2"/>
        <line x1="8" y1="12.5" x2="13" y2="12.5"/>
        <line x1="8" y1="16" x2="13" y2="16"/>
        <line x1="19" y1="12.5" x2="24" y2="12.5"/>
        <line x1="19" y1="16" x2="24" y2="16"/>
        <path d="M21 7.6V19.5L22.8 17.8L24.6 19.5V7.5" fill="var(--bkw-accent)" stroke="var(--bkw-accent)" stroke-width="1.2"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">02</span>
        <span class="bkw-resource-card__host">KJVWEB.ORG</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">KJV Web</span>
      <span class="bkw-resource-card__desc">Online King James Bible reader, verse search &amp; study tools</span>
    </span>
  </a>
  <a class="bkw-resource-card" href="https://ckjvweb.org/" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <circle cx="16" cy="16" r="11.5"/>
        <ellipse cx="16" cy="16" rx="5.2" ry="11.5"/>
        <line x1="4.8" y1="12.2" x2="27.2" y2="12.2"/>
        <line x1="4.8" y1="19.8" x2="27.2" y2="19.8"/>
        <rect x="11.5" y="10.2" width="9" height="11.6" fill="var(--bkw-paper-alt)" stroke="var(--bkw-accent)" stroke-width="1.6"/>
        <line x1="16" y1="12.6" x2="16" y2="19.4" stroke="var(--bkw-accent)" stroke-width="1.7"/>
        <line x1="13.5" y1="15.1" x2="18.5" y2="15.1" stroke="var(--bkw-accent)" stroke-width="1.7"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">03</span>
        <span class="bkw-resource-card__host">CKJVWEB.ORG</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">CKJV Web · 中文钦定本</span>
      <span class="bkw-resource-card__desc">Bilingual Chinese–English King James Bible reader, search &amp; study guides</span>
    </span>
  </a>
  <a class="bkw-resource-card" href="https://textusreceptusbibles.com/" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <path d="M8 6.5H23.5V23.5H8"/>
        <path d="M8 6.5C6.3 6.5 5 7.8 5 9.5C5 11.2 6.3 12.5 8 12.5H10V23.5C10 25.2 8.7 26.5 7 26.5C5.3 26.5 4 25.2 4 23.5V9.5"/>
        <path d="M7 26.5H22.5C24.2 26.5 25.5 25.2 25.5 23.5V21H10"/>
        <line x1="13" y1="11" x2="20.5" y2="11"/>
        <line x1="13" y1="14.5" x2="20.5" y2="14.5"/>
        <line x1="13" y1="18" x2="18" y2="18"/>
        <circle cx="24" cy="10" r="2.6" fill="var(--bkw-accent)" stroke="var(--bkw-accent)"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">04</span>
        <span class="bkw-resource-card__host">TEXTUSRECEPTUSBIBLES.COM</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">Textus Receptus Bibles</span>
      <span class="bkw-resource-card__desc">Greek Received Text &amp; Reformation Scripture archive</span>
    </span>
  </a>
  <a class="bkw-resource-card" href="https://kjvcompare.com/mark-5-13" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <rect x="4.5" y="6" width="10" height="20"/>
        <rect x="17.5" y="6" width="10" height="20"/>
        <line x1="7.5" y1="11" x2="11.5" y2="11"/>
        <line x1="7.5" y1="15" x2="11.5" y2="15"/>
        <line x1="7.5" y1="19" x2="11.5" y2="19"/>
        <line x1="20.5" y1="11" x2="24.5" y2="11"/>
        <line x1="20.5" y1="15" x2="24.5" y2="15" stroke="var(--bkw-accent)" stroke-width="2.2"/>
        <line x1="20.5" y1="19" x2="24.5" y2="19"/>
        <line x1="14.5" y1="15" x2="17.5" y2="15" stroke="var(--bkw-accent)" stroke-width="1.8"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">05</span>
        <span class="bkw-resource-card__host">KJVCOMPARE.COM</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">Versions of the Bible</span>
      <span class="bkw-resource-card__desc">Side-by-side comparison of KJV &amp; modern Bible versions</span>
    </span>
  </a>
  <a class="bkw-resource-card" href="https://truthischrist.com/" target="_blank" rel="noopener noreferrer">
    <span class="bkw-resource-card__emblem" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter">
        <line x1="16" y1="5" x2="16" y2="27" stroke="var(--bkw-accent)" stroke-width="2"/>
        <line x1="9" y1="12" x2="23" y2="12" stroke="var(--bkw-accent)" stroke-width="2"/>
        <line x1="7.5" y1="6.5" x2="10.5" y2="9.5"/>
        <line x1="24.5" y1="6.5" x2="21.5" y2="9.5"/>
        <line x1="7.5" y1="20.5" x2="10.5" y2="17.5"/>
        <line x1="24.5" y1="20.5" x2="21.5" y2="17.5"/>
        <path d="M9.5 27H22.5"/>
      </svg>
    </span>
    <span class="bkw-resource-card__body">
      <span class="bkw-resource-card__meta">
        <span class="bkw-resource-card__num">06</span>
        <span class="bkw-resource-card__host">TRUTHISCHRIST.COM</span>
        <span class="bkw-resource-card__arrow" aria-hidden="true">↗</span>
      </span>
      <span class="bkw-resource-card__title">Truth is Christ</span>
      <span class="bkw-resource-card__desc">KJV defense, Scripture study tools, charts &amp; gospel resources</span>
    </span>
  </a>
</section>`;

  eleventyConfig.addTransform("bkw-protect-redesign", (content, outputPath) => {
    if (!outputPath || !outputPath.endsWith(".html")) return content;
    let out = content;
    // 1. Always strip legacy Jotform lamb chatbot script
    out = out.replace(/<script[^>]*cdn\.jotfor\.ms[^>]*>[\s\S]*?<\/script>/gi, "");
    // 2. Always upgrade the 4 raster Resources links to the Tactile Paper & Ink icon grid
    out = out.replace(/(<h1[^>]*>)\s*🌐\s*(Resources\s*<\/h1>)/i, "$1$2");
    if (!out.includes("bkw-resources")) {
      out = out.replace(
        /<p>\s*<a[^>]*href="https:\/\/kjbrc\.org\/?"[\s\S]*?kjvcompare\.com[\s\S]*?<\/a>\s*<\/p>/i,
        BKW_RESOURCES_HTML
      );
    }
    // 3. Always upgrade plain unstyled Netlify contact form to the redesigned BKW form
    out = out.replace(/(<h1[^>]*>)\s*(?:✉️|✉\uFE0F?)\s*(Contact Us\s*<\/h1>)/i, "$1$2");
    if (!out.includes("bkw-contact__form")) {
      out = out.replace(
        /<form[^>]*\bname=["']contact["'][^>]*>[\s\S]*?<\/form>/i,
        BKW_CONTACT_HTML
      );
    }
    // 4. Keep AddToAny share URL pointed at bkw.netlify.app
    out = out.replace(/data-a2a-url="https?:\/\/truechristianity\.netlify\.app\/?"/gi, 'data-a2a-url="https://bkw.netlify.app/"');
    // 5. Strip duplicate copyright line above Home share buttons (footer already has it)
    out = out.replace(/Copyright\s*(?:©|&copy;)\s*\d{4}\s*Bible Knowledge Web\.\s*All rights reserved\.\s*(Share this website click below\.)/gi, "$1");
    // 5b. Remove redundant "HOME: Bible Knowledge Web (BKW)" heading on Home page (Obsidian-publish proof)
    out = out.replace(/<h1[^>]*>\s*(?:⛪|&#9962;)?\s*HOME:\s*Bible Knowledge Web\s*\(BKW\)\s*<\/h1>/gi, "");
    // 6. Upgrade Home hero banner, KJV pronoun rule card & 3 manuscript/tree diagrams (Obsidian-publish proof)
    out = out.replace(/\/img\/user\/Attachments\/bible_knowledge_banner\.png/gi, "/img/bkw-hero-banner.gif");
    out = out.replace(
      /<img([^>]*?)src="\/img\/user\/Attachments\/Pasted(?:%20|\s)image(?:%20|\s)20250421023843\.png"([^>]*?)>/gi,
      '<img src="/img/kjv-pronoun-rule.png" alt="Remember the Rule: T words are Singular, Y words are Plural in the King James Bible" style="width:100%;max-width:680px;height:auto;">'
    );
    out = out.replace(/\/img\/user\/Attachments\/Pasted(?:%20|\s)image(?:%20|\s)20250624181235\.png/gi, "/img/nt-manuscripts-3d.png");
    out = out.replace(
      /<img([^>]*?)src="\/img\/user\/Attachments\/Good(?:%20|\s)Fruit(?:%20|\s)Tree\.png"([^>]*?)>/gi,
      '<figure class="bkw-diagram-fig"><img$1src="/img/good-fruit-tree-3d.png"$2><figcaption class="bkw-diagram-quote">“... every good tree bringeth forth good fruit.”</figcaption></figure>'
    );
    out = out.replace(
      /<img([^>]*?)src="\/img\/user\/Attachments\/Evil(?:%20|\s)Fruit(?:%20|\s)Tree\.png"([^>]*?)>/gi,
      '<figure class="bkw-diagram-fig"><img$1src="/img/evil-fruit-tree-3d.png"$2><figcaption class="bkw-diagram-quote">“... a corrupt tree bringeth forth evil fruit.”</figcaption></figure>'
    );
    // 7. Give Home page a clean site title instead of "WELCOME" and run unified Home Page editorial integration
    if ((/[\\/]index\.html$/i.test(outputPath) && !/[\\/]contents[\\/]/i.test(outputPath)) || out.includes('class="bkw-masthead"')) {
      out = out.replace(/<title>\s*WELCOME\s*<\/title>/i, "<title>Bible Knowledge Web</title>");
      out = transformHomeHtml(out, { BKW_RESOURCES_HTML, BKW_CONTACT_HTML });
    }
    return out;
  });
}

exports.userMarkdownSetup = userMarkdownSetup;
exports.userEleventySetup = userEleventySetup;
