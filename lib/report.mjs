export function words(text) {
  return Array.from(text.matchAll(/\S+/gu));
}
export function split(text, ranges) {
  const tokens = words(text);
  let end = -1;
  for (const { start, last } of ranges) {
    if (
      !Number.isInteger(start) ||
      !Number.isInteger(last) ||
      start <= end ||
      last < start ||
      last - start > 5 ||
      last >= tokens.length
    )
      throw Error("İsim sınırları doğrulanamadı. Tekrar deneyin.");
    end = last;
  }
  const items = ranges.map(({ start, last }, i) => {
    const a = tokens[start].index,
      b = tokens[last].index + tokens[last][0].length;
    return {
      name: text.slice(a, b),
      body: text.slice(b, tokens[ranges[i + 1]?.start]?.index),
    };
  });
  const prefix = text.slice(0, tokens[ranges[0]?.start]?.index);
  if (prefix) items.unshift({ name: "", body: prefix });
  return items;
}
export function format(cards, type) {
  if (type === "json") return JSON.stringify(cards, null, 2);
  if (type === "txt")
    return cards.map((c) => c.name + "\n" + c.body).join("\n\n");
  const quote = (value) =>
    '"' +
    (/^[\s]*[=+@-]/.test(value) ? "'" : "") +
    value.replaceAll('"', '""') +
    '"';
  return (
    "\uFEFFHasta adı;Rapor\r\n" +
    cards.map((c) => quote(c.name) + ";" + quote(c.body)).join("\r\n")
  );
}
