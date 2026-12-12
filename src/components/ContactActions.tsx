"use client";

import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { mailtoUrl, telUrl, whatsappUrl } from "@/lib/contact";

export interface ContactInfo {
  phone?: string | null;
  email?: string | null;
  /** Used to personalise the WhatsApp greeting and email subject. */
  name?: string | null;
}

/**
 * WhatsApp / Email / Call for a lead.
 *  - size="sm": icon-only buttons for table rows
 *  - size="md": labelled buttons for detail panels
 * Actions without a valid phone/email are shown disabled, so the layout
 * is the same on every row.
 */
export function ContactActions({
  phone,
  email,
  name,
  size = "md",
  className,
}: ContactInfo & { size?: "sm" | "md"; className?: string }) {
  const greeting = `Hi${name ? ` ${name}` : ""}, this is Team FREMN following up on your request.`;
  const actions = [
    {
      key: "whatsapp",
      label: "WhatsApp",
      Icon: MessageCircle,
      href: whatsappUrl(phone, greeting),
      external: true,
      tone: "tone-green",
    },
    {
      key: "email",
      label: "Email",
      Icon: Mail,
      href: mailtoUrl(email, name ? `FREMN · ${name}` : "FREMN"),
      external: false,
      tone: "tone-blue",
    },
    {
      key: "call",
      label: "Call",
      Icon: Phone,
      href: telUrl(phone),
      external: false,
      tone: "tone-grey",
    },
  ];

  return (
    <div
      role="group"
      aria-label="Contact"
      className={cn("inline-flex items-center", size === "sm" ? "gap-1" : "flex-wrap gap-2", className)}
      // Clicking a contact button shouldn't also open/select the row.
      onClick={(e) => e.stopPropagation()}
    >
      {actions.map(({ key, label, Icon, href, external, tone }) => {
        const title = href
          ? `${label}${key === "email" ? ` ${email}` : phone ? ` ${phone}` : ""}`
          : `No ${key === "email" ? "email" : "phone number"}`;
        const base = cn(
          "tone-pill inline-flex items-center justify-center rounded-full transition-[filter] focus-ring-accent",
          tone,
          size === "sm" ? "size-8" : "h-9 gap-1.5 px-3.5 text-[13px] font-[500]",
        );
        if (!href) {
          return (
            <span
              key={key}
              aria-disabled="true"
              title={title}
              className={cn(base, "tone-grey cursor-not-allowed opacity-40")}
            >
              <Icon size={size === "sm" ? 15 : 14} className="shrink-0" />
              {size === "md" && label}
              {size === "sm" && <span className="sr-only">{title}</span>}
            </span>
          );
        }
        return (
          <a
            key={key}
            href={href}
            title={title}
            aria-label={size === "sm" ? title : undefined}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={cn(base, "hover:brightness-95 dark:hover:brightness-125")}
          >
            <Icon size={size === "sm" ? 15 : 14} className="shrink-0" />
            {size === "md" && label}
          </a>
        );
      })}
    </div>
  );
}
