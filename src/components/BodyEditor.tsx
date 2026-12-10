"use client";

/* eslint-disable react-hooks/set-state-in-effect */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Copy } from "lucide-react";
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
}> = [
  { label: "H2", tag: "h2", wrap: true },
  { label: "H3", tag: "h3", wrap: true },
  { label: "P", tag: "p", wrap: true },
  { label: "B", tag: "strong", wrap: true },
  { label: "I", tag: "em", wrap: true },
  { label: "U", tag: "u", wrap: true },
  { label: "Link", tag: "a", wrap: true, prompt: true, promptLabel: "Link URL (http, https or mailto)" },
  { label: "UL", tag: "ul", wrap: true },
  { label: "OL", tag: "ol", wrap: true },
  { label: "Quote", tag: "blockquote", wrap: true },
  { label: "Code", tag: "code", wrap: true },
  { label: "Block", tag: "pre", wrap: true },
  { label: "Img", tag: "img", wrap: false, prompt: true, promptLabel: "Image URL (https only)", httpsOnly: true },
  { label: "Divider", tag: "hr", wrap: false },
  { label: "Break", tag: "br", wrap: false },
];

export function BodyEditor({ value, onChange, title, disabled = false }: BodyEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [tab, setTab] = useState<"write" | "preview">("write");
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
    <div className="w-full flex flex-col gap-4">
      <div className="flex items-center gap-2 border-b border-hairline pb-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "write"}
          onClick={() => setTab("write")}
          className={cn(
            "text-xs font-dm-mono uppercase tracking-wider px-3 py-1.5 rounded-md transition-colors",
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
            "text-xs font-dm-mono uppercase tracking-wider px-3 py-1.5 rounded-md transition-colors",
            tab === "preview"
              ? "bg-surface-track text-ink"
              : "text-ink-inactive hover:bg-surface-toggle",
          )}
        >
          Preview
        </button>
      </div>

      {tab === "write" ? (
        <>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {TOOLBAR.map((item) => (
              <button
                key={item.tag}
                type="button"
                title={item.label}
                disabled={disabled}
                onClick={() => handleToolbar(item)}
                className="flex items-center justify-center w-8 h-8 rounded-md border border-hairline bg-canvas text-ink text-[11px] font-inter font-[350] hover:bg-surface-toggle transition-colors disabled:opacity-50 disabled:pointer-events-none"
              >
                {item.label}
              </button>
            ))}
          </div>

          {validity && !validity.ok && (
            <div className="w-full border-b border-hairline/50 border-l-2 border-red-600 bg-red-600/5 px-3 py-1.5 mb-2 text-[12px] font-dm-mono text-red-600">
              {validity.message} (line {validity.line})
            </div>
          )}

          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleTextareaKeyDown}
            disabled={disabled}
            className="w-full min-h-[320px] font-dm-mono text-sm leading-relaxed text-ink bg-transparent border-0 focus:ring-0 outline-none resize-y"
            spellCheck={false}
          />
        </>
      ) : (
        <div className="w-full border border-hairline rounded-none bg-canvas min-h-[320px] flex flex-col">
          <div className="border-b border-hairline px-3 py-2 flex items-center justify-between">
            <h3 className="font-newsreader text-[19px] font-[600] leading-[24px] tracking-[-0.5px] text-ink-soft">{title || "Preview"}</h3>
            <span className="font-dm-mono text-[11px] font-[400] leading-[16px] tracking-[1.2px] text-ink-inactive uppercase tracking-wider">
              {readTime} min read
            </span>
          </div>
          <div
            className="overflow-y-auto h-full p-6"
            dangerouslySetInnerHTML={{ __html: sanitized }}
          />
        </div>
      )}

      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={copyHtml}
          disabled={disabled || !sanitized.trim()}
          className="flex items-center gap-1.5 rounded-md border border-hairline bg-canvas px-3 py-1.5 text-[12px] font-dm-mono text-ink hover:bg-surface-toggle transition-colors disabled:opacity-50"
        >
          <Copy size={14} /> Copy as HTML
        </button>
      </div>
    </div>
  );
}
