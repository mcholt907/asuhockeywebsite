// Lowercase, strip diacritics/punctuation — CHN and EP spell names slightly
// differently ("Nordberg" vs "Nordberg (D)", accented characters).
function normalizePlayerName(name) {
  return String(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

module.exports = { normalizePlayerName };
