import DOMPurify from "isomorphic-dompurify";

type DompurifyInstance = {
  sanitize: (html: string, config?: Record<string, unknown>) => string;
  addHook: (hookName: string, cb: (element: Element) => void) => void;
};

const purify = ((DOMPurify as { default?: DompurifyInstance }).default ??
  DOMPurify) as DompurifyInstance;

/* ------------------------------------------------------------------ */
/*  Fremn blog HTML sanitiser                                         */
/*                                                                    */
/*  Only a tight, safe subset of HTML may live in body_html. Run      */
/*  sanitize() on every write (create/update) and on every render.    */
/*  Never inject unsanitized body_html anywhere in the app.           */
/* ------------------------------------------------------------------ */

// Hook registration is global state in DOMPurify; run it once.
let hooksInstalled = false;

function installHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;

  // Force target="_blank" + rel="noopener noreferrer" on external http(s) links.
  try {
    purify.addHook("uponSanitizeElement", (element: Element) => {
      if (element.tagName !== "A") return;
      const href = element.getAttribute("href");
      if (href && /^https?:\/\//i.test(href)) {
        element.setAttribute("target", "_blank");
        element.setAttribute("rel", "noopener noreferrer");
      }
    });
  } catch {
    // Non-DOM fallback: links are still sanitised, just without forced target/rel.
  }
}

installHooks();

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

const ALLOWED_ATTR: Record<string, string[]> = {
  a: ["href", "title"],
  img: ["src", "alt", "width", "height"],
  pre: ["class"],
  code: ["class"],
};

// Only http, https and mailto are allowed in href / src. Relative and
// javascript: / data: / vbscript: URLs are stripped.
const ALLOWED_URI_REGEXP = /^(https?:|mailto:)/i;

export function sanitize(html: string): string {
  return purify.sanitize(html ?? "", {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP,
    FORCE_BODY: false,
    FORCE_HTML: false,
  });
}
