import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Send } from "lucide-react";

type Props = {
  username: string;
  theme?: { button_color?: string; button_text_color?: string; button_radius?: number };
};

export function CrmLeadBlock({ username, theme }: Props) {
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const btnStyle = {
    backgroundColor: theme?.button_color ?? "#000",
    color: theme?.button_text_color ?? "#fff",
    borderRadius: theme?.button_radius ?? 12,
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Name is required");
    setSending(true);
    try {
      await api.post(`/public/leads/${username}`, form);
      setSent(true);
      toast.success("Message sent!");
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Send failed");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-xl border bg-card/80 p-4 text-center text-sm backdrop-blur">
        Thanks! We&apos;ll be in touch soon.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-card/80 p-4 backdrop-blur">
      <p className="text-sm font-semibold">Get in touch</p>
      <div className="space-y-1.5">
        <Label className="text-xs">Name</Label>
        <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="h-9" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label className="text-xs">Email</Label>
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="h-9" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Phone</Label>
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="h-9" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs">Message</Label>
        <Textarea rows={2} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      </div>
      <Button type="submit" className="w-full border-0" style={btnStyle} disabled={sending}>
        <Send className="mr-1 h-3.5 w-3.5" /> {sending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
