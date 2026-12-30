function userMarkdownSetup(md) {
  // The md parameter stands for the markdown-it instance used throughout the site generator.
  // Feel free to add any plugin you want here instead of /.eleventy.js
}

/* ------------------------------------------------------------------
 * Bible Knowledge Web — "Illuminated Manuscript" helpers.
 * Filters used by the custom components in src/site/_includes/components/user.
 * ------------------------------------------------------------------ */

const LIBRARY = {
  Doctrines: { numeral: "I", label: "Sound Doctrine" },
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
}

exports.userMarkdownSetup = userMarkdownSetup;
exports.userEleventySetup = userEleventySetup;
