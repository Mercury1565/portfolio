// Minimal BibTeX reader: enough to turn a "Cite → BibTeX" snippet into a publication.

const accents: Record<string, string> = { "'": '́', '"': '̈', '`': '̀', '^': '̂', '~': '̃', c: '̧' };

export function cleanTex(s: string) {
  return s
    .replace(/\\([`'"^~c])\s*\{?\\?([A-Za-z])\}?/g, (_, a, ch) => ch + (accents[a] ?? ''))
    .replace(/\\&/g, '&')
    .replace(/\\%/g, '%')
    .replace(/\\_/g, '_')
    .replace(/~/g, ' ')
    .replace(/--/g, '–')
    .replace(/\\[a-zA-Z]+\s*/g, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .normalize('NFC')
    .trim();
}

export function parseBibtexFields(src: string) {
  const head = /@(\w+)\s*\{\s*([^,\s]*)\s*,/.exec(src);
  if (!head) throw new Error('No BibTeX entry found. It should start with something like @inproceedings{key,');
  const type = head[1].toLowerCase();
  const fields: Record<string, string> = {};
  let i = head.index + head[0].length;
  while (i < src.length) {
    while (i < src.length && /[\s,]/.test(src[i])) i++;
    if (i >= src.length || src[i] === '}') break;
    const km = /^([A-Za-z][\w:-]*)\s*=\s*/.exec(src.slice(i));
    if (!km) break;
    const key = km[1].toLowerCase();
    i += km[0].length;
    let val = '';
    if (src[i] === '{') {
      const start = i;
      let depth = 0;
      for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) { i++; break; }
      }
      val = src.slice(start + 1, i - 1);
    } else if (src[i] === '"') {
      const start = ++i;
      while (i < src.length && !(src[i] === '"' && src[i - 1] !== '\\')) i++;
      val = src.slice(start, i);
      i++;
    } else {
      val = /^[^,}\s]+/.exec(src.slice(i))?.[0] ?? '';
      i += val.length;
    }
    fields[key] = val;
  }
  return { type, key: head[2], fields };
}

export function bibtexToPublication(src: string) {
  const { type, fields: f } = parseBibtexFields(src);
  const authors = (f.author ?? '')
    .split(/\s+and\s+/i)
    .map((a) => cleanTex(a))
    .filter(Boolean)
    .map((a) => (a.includes(',') ? a.split(',').map((x) => x.trim()).reverse().join(' ') : a));
  const venueRaw = f.booktitle || f.journal || f.howpublished || f.school || f.publisher || '';
  const venue = cleanTex(venueRaw);
  const isArxiv = /arxiv/i.test(`${venue} ${f.archiveprefix ?? ''} ${f.eprinttype ?? ''}`);
  const acronym = /\(([A-Z][A-Za-z0-9-]{1,14})\)/.exec(venue)?.[1];
  const year = Number(f.year) || new Date().getFullYear();
  const links: { label: string; url: string }[] = [];
  if (f.url) links.push({ label: 'Paper', url: f.url });
  if (f.eprint && isArxiv) links.push({ label: 'arXiv', url: `https://arxiv.org/abs/${f.eprint}` });
  const typeMap: Record<string, string> = {
    inproceedings: 'conference', conference: 'conference', article: isArxiv ? 'preprint' : 'journal',
    misc: isArxiv ? 'preprint' : 'other', phdthesis: 'thesis', mastersthesis: 'thesis', unpublished: 'preprint',
  };
  return {
    title: cleanTex(f.title ?? ''),
    authors,
    venue: venue || (isArxiv ? 'arXiv' : ''),
    venueShort: acronym ? `${acronym} '${String(year).slice(-2)}` : '',
    year,
    status: isArxiv ? 'preprint' : 'published',
    type: typeMap[type] ?? 'other',
    doi: (f.doi ?? '').replace(/^https?:\/\/(dx\.)?doi\.org\//, ''),
    links,
    bibtex: src.trim(),
  };
}
