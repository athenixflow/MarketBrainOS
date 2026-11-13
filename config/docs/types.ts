// Documentation content model.
// The docs hub is content-driven: one structured registry powers the landing hub, every article
// page, the in-article table of contents, and the global search index. Each article is a list of
// typed blocks; every `heading` block becomes both a TOC entry and a scroll-spy anchor target.

import { t, getLang } from '../../i18n/core';

// --- Translation of docs text -------------------------------------------------------------------
// Every human-readable string in the registry is an English source key (marked with msg() where it
// is defined). Content that has to be assembled at load time (tool guides built from tool configs,
// plan tables) cannot call t() yet, so it is encoded here and decoded by tx() when it is shown.
//   tpl(msg('Open {name}'), { name })   -> a sentence with variables
//   joined([...], ', ')                  -> a list of strings joined with a separator
// Ids, slugs and anchors are never passed through these.
export const tpl = (key: string, vars: Record<string, string | number>): string =>
  '' + JSON.stringify([key, vars]);
export const joined = (parts: string[], sep: string): string =>
  '' + JSON.stringify([parts, sep]);

/** Translate one docs string (plain key, tpl() or joined()) into the active language. */
export const tx = (s: string): string => {
  if (s.charCodeAt(0) === 1) {
    const [key, vars] = JSON.parse(s.slice(1)) as [string, Record<string, string | number>];
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(vars)) out[k] = typeof v === 'string' ? tx(v) : v;
    return t(key, out);
  }
  if (s.charCodeAt(0) === 2) {
    const [parts, sep] = JSON.parse(s.slice(1)) as [string[], string];
    return parts.map(tx).join(t(sep));
  }
  return t(s);
};

/** schema.org inLanguage for the active language. */
export const docsInLanguage = (): string =>
  ({ en: 'en-US', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', zh: 'zh-CN', it: 'it-IT' } as Record<string, string>)[getLang()] || 'en-US';

export type DocBlockTone = 'info' | 'tip' | 'warning' | 'danger';

// A single renderable block. `heading` blocks carry a stable `id` used as the anchor + TOC target.
export type DocBlock =
  | { type: 'heading'; id: string; text: string }
  | { type: 'paragraph'; text: string }                              // supports **bold**, `code`, [label](path) inline
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'steps'; items: { title: string; text?: string }[] }
  | { type: 'callout'; tone?: DocBlockTone; title?: string; text: string }
  // `align` is per-column and optional; use 'right' for money/token columns so digits line up.
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string; align?: ('left' | 'right')[] }
  | { type: 'keyValue'; pairs: { label: string; value: string }[] }
  | { type: 'code'; text: string };

export interface DocArticle {
  id: string;              // slug within its category (URL: /documentation/:categoryId/:id)
  categoryId: string;
  title: string;
  summary: string;         // one-line description shown in the hub, sidebar tooltip, and search
  keywords?: string[];     // extra search terms not present in the visible text
  blocks: DocBlock[];
}

export interface DocCategory {
  id: string;              // URL segment (/documentation/:id)
  title: string;
  summary: string;
  icon: string;            // icon key resolved in components/docs/icons.tsx
}

// A search hit: the matched article plus the best-matching in-article section to jump to.
export interface DocSearchResult {
  article: DocArticle;
  category: DocCategory;
  anchorId?: string;       // heading id to scroll to, when a section matched more strongly than the title
  anchorText?: string;
  snippet: string;         // short context string for the result row
  score: number;
}

// The heading blocks of an article, in order — the source for the in-page table of contents.
export const articleHeadings = (article: DocArticle): { id: string; text: string }[] =>
  article.blocks.filter((b): b is Extract<DocBlock, { type: 'heading' }> => b.type === 'heading')
    .map((h) => ({ id: h.id, text: tx(h.text) }));

// Flatten an article's visible (translated) text, for the search index / snippets.
export const articleText = (article: DocArticle): string => {
  const parts: string[] = [tx(article.title), tx(article.summary), ...(article.keywords || [])];
  for (const b of article.blocks) {
    switch (b.type) {
      case 'heading':
      case 'paragraph':
        parts.push(tx(b.text)); break;
      case 'callout':
        parts.push(b.title ? tx(b.title) : '', tx(b.text)); break;
      case 'list':
        parts.push(b.items.map(tx).join(' ')); break;
      case 'steps':
        parts.push(b.items.map((i) => `${tx(i.title)} ${i.text ? tx(i.text) : ''}`).join(' ')); break;
      case 'table':
        parts.push([...(b.headers || []), ...b.rows.flat()].map(tx).join(' ')); break;
      case 'keyValue':
        parts.push(b.pairs.map((p) => `${tx(p.label)} ${tx(p.value)}`).join(' ')); break;
      case 'code':
        parts.push(tx(b.text)); break;
    }
  }
  return parts.join(' \n ');
};
