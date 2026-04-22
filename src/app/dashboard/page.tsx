import { supabaseAdmin } from "@/lib/supabase";
import StatCard from "@/components/StatCard";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { BlogPost, PilotRequest } from "@/types";

async function getStats() {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [
    { count: totalPosts },
    { count: publishedPosts },
    { count: totalRoles },
    { count: activeRoles },
    { count: totalLeads },
    { count: weekLeads },
    { count: totalTestimonials },
    { count: activeTestimonials },
    { data: recentLeads },
    { data: recentPosts },
  ] = await Promise.all([
    supabaseAdmin.from("blog_posts").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("blog_posts").select("*", { count: "exact", head: true }).eq("published", true),
    supabaseAdmin.from("career_roles").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("career_roles").select("*", { count: "exact", head: true }).eq("active", true),
    supabaseAdmin.from("requests").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("requests").select("*", { count: "exact", head: true }).gte("created_at", weekAgo),
    supabaseAdmin.from("testimonials").select("*", { count: "exact", head: true }),
    supabaseAdmin.from("testimonials").select("*", { count: "exact", head: true }).eq("active", true),
    supabaseAdmin.from("requests").select("clinic_name, specialty, created_at").order("created_at", { ascending: false }).limit(5),
    supabaseAdmin.from("blog_posts").select("id, title, published, published_at, created_at").order("created_at", { ascending: false }).limit(5),
  ]);

  return {
    totalPosts: totalPosts ?? 0,
    publishedPosts: publishedPosts ?? 0,
    totalRoles: totalRoles ?? 0,
    activeRoles: activeRoles ?? 0,
    totalLeads: totalLeads ?? 0,
    weekLeads: weekLeads ?? 0,
    totalTestimonials: totalTestimonials ?? 0,
    activeTestimonials: activeTestimonials ?? 0,
    recentLeads: (recentLeads ?? []) as Pick<PilotRequest, "clinic_name" | "specialty" | "created_at">[],
    recentPosts: (recentPosts ?? []) as Pick<BlogPost, "id" | "title" | "published" | "published_at" | "created_at">[],
  };
}

export default async function DashboardPage() {
  const stats = await getStats();

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Blog Posts"
          value={stats.totalPosts}
          sublabel={`${stats.publishedPosts} published`}
          color="var(--blue)"
        />
        <StatCard
          label="Career Roles"
          value={stats.totalRoles}
          sublabel={`${stats.activeRoles} active`}
          color="var(--cyan)"
        />
        <StatCard
          label="Pilot Requests"
          value={stats.totalLeads}
          sublabel={`${stats.weekLeads} this week`}
          color="var(--warning)"
        />
        <StatCard
          label="Testimonials"
          value={stats.totalTestimonials}
          sublabel={`${stats.activeTestimonials} active`}
          color="var(--success)"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 mt-6 lg:grid-cols-2">
        <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-6">
          <p className="font-display text-sm uppercase tracking-widest text-muted-text mb-4">Recent Leads</p>
          {stats.recentLeads.length === 0 ? (
            <p className="text-muted-text text-sm">No leads yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentLeads.map((lead, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-primary-text font-medium">{lead.clinic_name}</p>
                    <p className="text-xs text-muted-text">{lead.specialty ?? "—"}</p>
                  </div>
                  <p className="text-xs text-muted-text">
                    {new Date(lead.created_at).toLocaleDateString("en-IN")}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-6">
          <p className="font-display text-sm uppercase tracking-widest text-muted-text mb-4">Recent Posts</p>
          {stats.recentPosts.length === 0 ? (
            <p className="text-muted-text text-sm">No posts yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentPosts.map((post) => (
                <div key={post.id} className="flex items-center justify-between">
                  <p className="text-sm text-primary-text font-medium truncate max-w-[200px]">{post.title}</p>
                  <div className="flex items-center gap-2">
                    <Badge
                      className={`text-xs border ${
                        post.published
                          ? "bg-[rgba(74,222,128,0.1)] text-success border-[rgba(74,222,128,0.2)]"
                          : "bg-[rgba(107,122,153,0.1)] text-muted-text border-[rgba(107,122,153,0.2)]"
                      }`}
                    >
                      {post.published ? "Published" : "Draft"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
