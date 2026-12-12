import sanitizeHtml from "sanitize-html";

/* ------------------------------------------------------------------ */
/*  Fremn blog HTML sanitiser                                         */
/*                                                                    */
/*  Only a tight, safe subset of HTML may live in body_html. Run      */
/*  sanitize() on every write (create/update) and on every render.    */
/*  Never inject unsanitized body_html anywhere in the app.           */
/*                                                                    */
/*  Uses sanitize-html (pure JS) rather than isomorphic-dompurify:    */
/*  the latter loads jsdom on the server, which crashed the blog API  */
/*  routes on Vercel and made them return an HTML error page.         */
/* ------------------------------------------------------------------ */

const ALLOWED_TAGS = [
  "h2",
  "h3",
  "h4",
  "p",
  "br",
  "strong",
  "em",
  "b",
  "i",
  "u",
  "a",
  "ul",
  "ol",
  "li",
  "blockquote",
  "code",
  "pre",
  "hr",
  "img",
  "figure",
  "figcaption",
];

// Only http, https and mailto are allowed in href / src. Relative and
// javascript: / data: / vbscript: URLs are stripped.
const ALLOWED_URI = /^(https?:|mailto:)/i;
const EXTERNAL_URI = /^https?:\/\//i;

function keepUri(attribs: Record<string, string>, name: "href" | "src") {
  const value = attribs[name]?.trim();
  if (value && ALLOWED_URI.test(value)) attribs[name] = value;
  else delete attribs[name];
}

const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ["href", "title", "target", "rel"],
    img: ["src", "alt", "width", "height"],
    pre: ["class"],
    code: ["class"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"] },
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => {
      const next = { ...attribs };
      delete next.target;
      delete next.rel;
      keepUri(next, "href");
      // Force target="_blank" + rel="noopener noreferrer" on external http(s) links.
      if (next.href && EXTERNAL_URI.test(next.href)) {
        next.target = "_blank";
        next.rel = "noopener noreferrer";
      }
      return { tagName, attribs: next };
    },
    img: (tagName, attribs) => {
      const next = { ...attribs };
      keepUri(next, "src");
      return { tagName, attribs: next };
    },
  },
};

export function sanitize(html: string): string {
  return sanitizeHtml(html ?? "", OPTIONS);
}
