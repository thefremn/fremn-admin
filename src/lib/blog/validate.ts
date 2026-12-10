import { z } from "zod";

/* ------------------------------------------------------------------ */
/*  Fremn blog post validation                                        */
/*                                                                    */
/*  title    : required, 4–120 chars                                  */
/*  slug     : required, [a-z0-9-], 3–80 chars, unique (server side)  */
/*  excerpt  : required, 20–200 chars                                 */
/*  tag      : optional, trimmed (existing tag or new typed value)    */
/*  author_name : required                                            */
/*  author_bio  : optional, max 300 chars                             */
/*  read_time_minutes : integer 1–60                                  */
/*  body_html   : required, not empty after stripping tags            */
/*  published   : boolean, defaults false                             */
/* ------------------------------------------------------------------ */

const slugRegex = /^[a-z0-9-]+$/;

export const blogPostSchema = z.object({
  title: z
    .string()
    .min(4, "Title must be at least 4 characters")
    .max(120, "Title must be at most 120 characters"),
  slug: z
    .string()
    .min(3, "Slug must be at least 3 characters")
    .max(80, "Slug must be at most 80 characters")
    .regex(slugRegex, "Slug may only contain lowercase letters, digits and hyphens"),
  excerpt: z
    .string()
    .min(20, "Excerpt must be at least 20 characters")
    .max(200, "Excerpt must be at most 200 characters"),
  tag: z.string().trim().optional().nullable(),
  author_name: z.string().min(1, "Author name is required"),
  author_bio: z.string().max(300, "Author bio must be at most 300 characters").optional().nullable(),
  read_time_minutes: z
    .number()
    .int("Read time must be a whole number")
    .min(1, "Read time must be at least 1 minute")
    .max(60, "Read time must be at most 60 minutes")
    .optional()
    .nullable(),
  body_html: z
    .string()
    .refine(
      (value) => {
        const stripped = (value ?? "").replace(/<[^>]*>/g, "").trim();
        return stripped.length > 0;
      },
      { message: "Body must not be empty" },
    ),
  published: z.boolean().default(false),
});

export type BlogPostInput = z.infer<typeof blogPostSchema>;

export function calculateReadTime(bodyHtml: string): number {
  const text = bodyHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text.length === 0 ? 0 : text.split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
