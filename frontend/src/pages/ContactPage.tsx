import { useState } from "react";
import { MarketingLayout } from "@/layouts/MarketingLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toast } from "sonner";

const CATEGORIES = [
  { value: "support", label: "Support" },
  { value: "billing", label: "Billing" },
  { value: "partnership", label: "Partnership" },
  { value: "legal", label: "Legal" },
  { value: "feature", label: "Feature Request" },
  { value: "other", label: "Other" },
] as const;

const fieldClass =
  "h-10 border-border bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-primary";
const labelClass = "text-xs font-medium text-muted-foreground";

export default function ContactPage() {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    subject: "",
    category: "support",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error("Please fill in your name, email, and message.");
      return;
    }

    setSending(true);
    try {
      await api.post("/public/contact", {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        subject: form.subject.trim() || undefined,
        category: form.category,
        message: form.message.trim(),
      });
      setSent(true);
      toast.success("Message sent. We'll get back to you soon.");
    } catch (err) {
      toast.error(
        (err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Failed to send message",
      );
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <MarketingLayout>
        <div className="container mx-auto max-w-lg px-4 py-10 sm:py-14">
          <div className="lynq-glass rounded-2xl border border-border p-8 text-center">
            <h1 className="text-2xl font-bold text-foreground">Thanks for reaching out</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              We received your message and will reply to <span className="font-medium text-foreground">{form.email}</span> soon.
            </p>
            <Button
              variant="brand"
              className="mt-6"
              onClick={() => {
                setForm({ fullName: "", email: "", subject: "", category: "support", message: "" });
                setSent(false);
              }}
            >
              Send another message
            </Button>
          </div>
        </div>
      </MarketingLayout>
    );
  }

  return (
    <MarketingLayout>
      <div className="container mx-auto max-w-lg px-4 py-10 sm:py-14">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Get in touch</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Questions about your account, billing, or partnerships? We&apos;ll get back to you soon.
          </p>
        </div>

        <div className="lynq-glass mt-8 rounded-2xl border border-border p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fullName" className={labelClass}>
                  Full name
                </Label>
                <Input
                  id="fullName"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className={fieldClass}
                  autoComplete="name"
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email" className={labelClass}>
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={fieldClass}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="subject" className={labelClass}>
                  Subject
                </Label>
                <Input
                  id="subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className={fieldClass}
                  placeholder="How can we help?"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="category" className={labelClass}>
                  Category
                </Label>
                <select
                  id="category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className={`flex h-10 w-full rounded-md border px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary ${fieldClass}`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value} className="bg-background text-foreground">
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="message" className={labelClass}>
                Message
              </Label>
              <Textarea
                id="message"
                required
                rows={4}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className={`min-h-[100px] resize-y ${fieldClass}`}
                placeholder="Tell us what you need…"
              />
            </div>

            <Button type="submit" variant="brand" className="mt-1 w-full" disabled={sending}>
              {sending ? "Sending…" : "Send message"}
            </Button>
          </form>
        </div>
      </div>
    </MarketingLayout>
  );
}
