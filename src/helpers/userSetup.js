function userMarkdownSetup(md) {
  // The md parameter stands for the markdown-it instance used throughout the site generator.
  // Feel free to add any plugin you want here instead of /.eleventy.js
}

/* ------------------------------------------------------------------
 * Bible Knowledge Web — "Illuminated Manuscript" helpers.
 * Filters used by the custom components in src/site/_includes/components/user.
 * ------------------------------------------------------------------ */

const LIBRARY = {
  Doctrines: { numeral: "I", label: "Doctrine" },
  Applications: { numeral: "II", label: "Christian Applications" },
  "KJV Bible": { numeral: "III", label: "The King James Bible" },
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

  // Protect redesigned Contact Us form and block legacy Jotform widget even when
  // WELCOME.md is republished from Obsidian.
  const BKW_CONTACT_HTML = `<section class="bkw-contact" aria-label="Contact Bible Knowledge Web">
  <div class="bkw-contact__info">
    <p class="bkw-contact__kicker">CORRESPONDENCE</p>
    <h2 class="bkw-contact__heading">Send a <em>Message</em></h2>
    <p class="bkw-contact__lede">Have a question on biblical doctrine, Christian living, the King James Scriptures, or comparative religion? Write directly using the form and your note will be delivered to our inbox.</p>
    <dl class="bkw-contact__meta">
      <div><dt>RESPONSE</dt><dd>Every inquiry is read personally and answered by email.</dd></div>
      <div><dt>TOPICS WELCOME</dt><dd>Doctrine · Christian Applications · KJV Bible · World Religions</dd></div>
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
    <div class="bkw-field"><label for="bkw-contact-topic">Topic</label><select id="bkw-contact-topic" name="topic"><option value="General Inquiry">General Inquiry</option><option value="Doctrine">Doctrine</option><option value="Christian Applications">Christian Applications</option><option value="The King James Bible">The King James Bible</option><option value="World Religions">World Religions</option></select></div>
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

  eleventyConfig.addTransform("bkw-protect-redesign", (content, outputPath) => {
    if (!outputPath || !outputPath.endsWith(".html")) return content;
    let out = content;
    // 1. Always strip legacy Jotform lamb chatbot script
    out = out.replace(/<script[^>]*cdn\.jotfor\.ms[^>]*>[\s\S]*?<\/script>/gi, "");
    // 2. Always upgrade plain unstyled Netlify contact form to the redesigned BKW form
    out = out.replace(/(<h1[^>]*>)\s*(?:✉️|✉\uFE0F?)\s*(Contact Us\s*<\/h1>)/i, "$1$2");
    if (!out.includes("bkw-contact__form")) {
      out = out.replace(
        /<form[^>]*\bname=["']contact["'][^>]*>[\s\S]*?<\/form>/i,
        BKW_CONTACT_HTML
      );
    }
    // 3. Keep AddToAny share URL pointed at truechristianity.netlify.app
    out = out.replace(/data-a2a-url="https?:\/\/bkw\.netlify\.app\/?"/gi, 'data-a2a-url="https://truechristianity.netlify.app/"');
    return out;
  });
}

exports.userMarkdownSetup = userMarkdownSetup;
exports.userEleventySetup = userEleventySetup;
