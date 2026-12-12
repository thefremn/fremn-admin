"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Copy, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { sanitize } from "@/lib/blog/sanitize";
import { calculateReadTime } from "@/lib/blog/validate";

/* ------------------------------------------------------------------ */
/*  Allowed HTML tag set for the blog body                            */
/* ------------------------------------------------------------------ */
const ALLOWED_TAGS = new Set([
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
]);

const VOID_TAGS = new Set(["br", "hr", "img"]);

interface BodyEditorProps {
  value: string;
  onChange: (html: string) => void;
  title?: string;
  disabled?: boolean;
}

const TOOLBAR: Array<{
  label: string;
  tag: string;
  wrap: boolean; // wrap selection vs insert at cursor
  prompt?: boolean; // prompt for attribute
  promptLabel?: string;
  httpsOnly?: boolean;
  group: number; // buttons are separated into groups in the toolbar
}> = [
  { label: "H2", tag: "h2", wrap: true, group: 0 },
  { label: "H3", tag: "h3", wrap: true, group: 0 },
  { label: "P", tag: "p", wrap: true, group: 0 },
  { label: "B", tag: "strong", wrap: true, group: 1 },
  { label: "I", tag: "em", wrap: true, group: 1 },
  { label: "U", tag: "u", wrap: true, group: 1 },
  { label: "Link", tag: "a", wrap: true, prompt: true, promptLabel: "Link URL (http, https or mailto)", group: 1 },
  { label: "UL", tag: "ul", wrap: true, group: 2 },
  { label: "OL", tag: "ol", wrap: true, group: 2 },
  { label: "Quote", tag: "blockquote", wrap: true, group: 3 },
  { label: "Code", tag: "code", wrap: true, group: 3 },
  { label: "Block", tag: "pre", wrap: true, group: 3 },
  { label: "Img", tag: "img", wrap: false, prompt: true, promptLabel: "Image URL (https only)", httpsOnly: true, group: 4 },
  { label: "Divider", tag: "hr", wrap: false, group: 4 },
  { label: "Break", tag: "br", wrap: false, group: 4 },
];

export function BodyEditor({ value, onChange, title, disabled = false }: BodyEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
  // Full-screen editing; Esc or the Collapse button exits.
  const [expanded, setExpanded] = useState(false);

  // Inline, the textarea grows with its content (min 320px) so the whole
  // post is visible without an inner scrollbar. Full-screen, it fills the view.
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    if (expanded) {
      el.style.height = "";
      return;
    }
    el.style.height = "auto";
    el.style.height = `${Math.max(320, el.scrollHeight + 2)}px`;
  }, [value, expanded, tab]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    textareaRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded]);
  const [validity, setValidity] = useState<{ ok: boolean; message: string; line: number } | null>(null);

  /* -------------------------------------------------------------- */
  /*  Selection helpers                                             */
  /* -------------------------------------------------------------- */
  const getSelection = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return { text: "" };
    return { text: el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0) };
  }, []);

  const replaceSelection = useCallback((replacement: string) => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    const before = el.value.slice(0, start);
    const after = el.value.slice(end);
    el.value = before + replacement + after;
    const newPos = start + replacement.length;
    el.setSelectionRange(newPos, newPos);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }, []);

  /* -------------------------------------------------------------- */
  /*  Wrap / insert                                                 */
  /* -------------------------------------------------------------- */
  const wrapSelection = useCallback(
    (tag: string, attrs?: string) => {
      const { text } = getSelection();
      if (!text) {
        // Insert empty tag at cursor.
        replaceSelection(attrs ? `<${tag} ${attrs}></${tag}>` : `<${tag}></${tag}>`);
        return;
      }
      const opening = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;
      replaceSelection(`${opening}${text}</${tag}>`);
    },
    [getSelection, replaceSelection],
  );

  const insertTag = useCallback((tag: string, attrs?: string) => {
    const markup = attrs ? `<${tag} ${attrs}>` : `<${tag}>`;
    replaceSelection(markup + (VOID_TAGS.has(tag) ? "" : `</${tag}>`));
  }, [replaceSelection]);

  const promptAttrs = useCallback((tag: string, httpsOnly: boolean) => {
    const url = window.prompt(`Enter ${tag} URL${httpsOnly ? " (https only)" : ""}`);
    if (!url) return;
    try {
      const parsed = new URL(url);
      if (httpsOnly && parsed.protocol !== "https:") {
        window.alert("Image URLs must use https.");
        return;
      }
      if (!["http:", "https:", "mailto:"].includes(parsed.protocol)) {
        window.alert("Only http, https and mailto URLs are allowed.");
        return;
      }
      if (tag === "a") {
        wrapSelection("a", `href="${url}" target="_blank" rel="noopener noreferrer"`);
      } else if (tag === "img") {
        const alt = (window.prompt("Image alt text", "") || "").replace(/"/g, "&quot;");
        insertTag("img", `src="${url}" alt="${alt}"`);
      }
    } catch {
      window.alert("Please enter a valid URL.");
    }
  }, [wrapSelection, insertTag]);

  const handleToolbar = useCallback(
    (item: typeof TOOLBAR[number]) => {
      if (disabled) return;
      if (item.prompt) {
        promptAttrs(item.tag, item.httpsOnly ?? false);
        return;
      }
      if (item.wrap) {
        wrapSelection(item.tag);
      } else {
        insertTag(item.tag);
      }
    },
    [disabled, wrapSelection, insertTag, promptAttrs],
  );

  /* -------------------------------------------------------------- */
  /*  Keyboard shortcuts                                            */
  /* -------------------------------------------------------------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (disabled) return;
      const el = textareaRef.current;
      if (!el || !e.target || !(e.target as HTMLElement).closest("textarea")) return;

      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        wrapSelection("strong");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "i") {
        e.preventDefault();
        wrapSelection("em");
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        promptAttrs("a", false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [disabled, wrapSelection, promptAttrs]);

  /* -------------------------------------------------------------- */
  /*  Tab key -> 2 spaces                                           */
  /* -------------------------------------------------------------- */
  const handleTextareaKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Tab") {
        e.preventDefault();
        replaceSelection("  ");
      }
    },
    [replaceSelection],
  );

  /* -------------------------------------------------------------- */
  /*  Live tag validity                                             */
  /* -------------------------------------------------------------- */
  const checkValidity = useCallback((html: string) => {
    const lines = html.split("\n");
    const openStack: Array<{ tag: string; line: number }> = [];
    let problem: { message: string; line: number } | null = null;

    // Remove CDATA / comments crudely, then scan tags line by line.
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const tagRegex = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)(\s[^>]*)?>/g;
      let match: RegExpExecArray | null;
      tagRegex.lastIndex = 0;
      while ((match = tagRegex.exec(line)) !== null) {
        const isClosing = match[1] === "/";
        const tagName = match[2].toLowerCase();

        if (!ALLOWED_TAGS.has(tagName)) {
          problem = { message: `Tag not allowed: <${tagName}>`, line: i + 1 };
          break;
        }
        if (VOID_TAGS.has(tagName)) continue;

        if (isClosing) {
          const last = openStack[openStack.length - 1];
          if (!last || last.tag !== tagName) {
            problem = { message: `Unclosed or mismatched tag: </${tagName}>`, line: i + 1 };
            break;
          }
          openStack.pop();
        } else {
          openStack.push({ tag: tagName, line: i + 1 });
        }
      }
      if (problem) break;
    }

    if (!problem && openStack.length > 0) {
      const last = openStack[openStack.length - 1];
      problem = { message: `Unclosed tag: <${last.tag}>`, line: last.line };
    }

    return problem;
  }, []);

  const htmlForValidity = useMemo(() => value, [value]);

  useEffect(() => {
    const problem = checkValidity(htmlForValidity);
    setValidity(problem ? { ok: false, message: problem.message, line: problem.line } : null);
  }, [htmlForValidity, checkValidity]);

  /* -------------------------------------------------------------- */
  /*  Rendered / sanitized body                                     */
  /* -------------------------------------------------------------- */
  const sanitized = useMemo(() => sanitize(value), [value]);
  const readTime = useMemo(() => calculateReadTime(value), [value]);

  const copyHtml = useCallback(() => {
    navigator.clipboard.writeText(sanitized);
  }, [sanitized]);

  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        expanded ? "fixed inset-0 z-[60] bg-canvas px-6 py-5 lg:px-12" : "w-full",
      )}
      role={expanded ? "dialog" : undefined}
      aria-modal={expanded || undefined}
      aria-label={expanded ? "Body editor, full screen" : undefined}
    >
      <div className="flex items-center gap-2 border-b border-hairline pb-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "write"}
          onClick={() => setTab("write")}
          className={cn(
            "text-xs font-sans tabular-nums uppercase tracking-wider px-3 py-1.5 rounded-md transition-colors",
            tab === "write"
              ? "bg-surface-track text-ink"
              : "text-ink-inactive hover:bg-surface-toggle",
          )}
        >
          Write
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "preview"}
          onClick={() => setTab("preview")}
          className={cn(
            "text-xs font-sans tabular-nums uppercase tracking-wider px-3 py-1.5 rounded-md transition-colors",
            tab === "preview"
              ? "bg-surface-track text-ink"
              : "text-ink-inactive hover:bg-surface-toggle",
          )}
        >
          Preview
        </button>
        {expanded && title && (
          <span className="ml-3 hidden truncate text-[14px] text-ink-muted md:inline">{title}</span>
        )}
        <button
          type="button"
          onClick={() => setExpanded((x) => !x)}
          title={expanded ? "Collapse (Esc)" : "Expand to full screen"}
          aria-pressed={expanded}
          className="ml-auto inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs uppercase tracking-wider text-ink-inactive hover:bg-surface-toggle hover:text-ink transition-colors focus-ring-accent"
        >
          {expanded ? <Minimize2 size={14} className="shrink-0" /> : <Maximize2 size={14} className="shrink-0" />}
          {expanded ? "Collapse" : "Expand"}
        </button>
      </div>

      {tab === "write" ? (
        <div className={cn("flex flex-col", expanded && "min-h-0 flex-1")}>
          <div role="toolbar" aria-label="Insert HTML" className="flex flex-wrap items-center gap-1.5 mb-2">
            {TOOLBAR.map((item, i) => (
              <Fragment key={item.tag}>
                {i > 0 && TOOLBAR[i - 1].group !== item.group && (
                  <span aria-hidden className="mx-1 h-5 w-px bg-hairline" />
                )}
                <button
                  type="button"
                  title={`${item.label}: <${item.tag}>`}
                  aria-label={`Insert ${item.label} (<${item.tag}>)`}
                  disabled={disabled}
                  onClick={() => handleToolbar(item)}
                  className="inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-field-border bg-field px-3 text-[13px] font-[500] leading-none text-ink hover:border-field-border-hover hover:bg-surface-toggle transition-colors focus-ring-accent disabled:opacity-50 disabled:pointer-events-none"
                >
                  {item.label}
                </button>
              </Fragment>
            ))}
          </div>

          {validity && !validity.ok && (
            <div className="w-full border-b border-hairline/50 border-l-2 border-red-600 bg-red-600/5 px-3 py-1.5 mb-2 text-[12px] font-sans tabular-nums text-red-600 dark:text-red-400 dark:border-red-400">
              {validity.message} (line {validity.line})
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            disabled={disabled}
            className={cn(
              "field w-full rounded-lg px-4 py-3 font-code text-sm leading-relaxed",
              expanded ? "min-h-0 flex-1 resize-none" : "min-h-[320px] resize-y overflow-y-auto",
            )}
            spellCheck={false}
          />
        </div>
      ) : (
        <div
          className={cn(
            "w-full border border-field-border rounded-lg overflow-hidden bg-canvas flex flex-col",
            expanded ? "min-h-0 flex-1" : "min-h-[320px]",
          )}
        >
          <div className="border-b border-hairline px-3 py-2 flex items-center justify-between">
            <h3 className="font-sans text-[19px] font-[600] leading-[24px] tracking-[-0.5px] text-ink-soft">{title || "Preview"}</h3>
            <span className="font-sans tabular-nums text-[11px] font-[400] leading-[16px] tracking-[1.2px] text-ink-inactive uppercase tracking-wider">
              {readTime} min read
            </span>
          </div>
          <div
            className="blog-prose min-h-0 flex-1 overflow-y-auto p-6"
            dangerouslySetInnerHTML={{ __html: sanitized }}
          />
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={copyHtml}
          disabled={disabled || !sanitized.trim()}
          className="flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-3 py-1.5 text-[12px] font-sans tabular-nums text-ink hover:bg-surface-toggle transition-colors disabled:opacity-50"
        >
          <Copy size={14} /> Copy as HTML
        </button>
      </div>
    </div>
  );
}
