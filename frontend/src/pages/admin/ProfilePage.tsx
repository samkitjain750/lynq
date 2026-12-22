import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, uploadFile, resolveMediaUrl, type Theme, type User } from "@/lib/api";
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ImageCropDialog } from "@/components/ImageCropDialog";
import { toast } from "sonner";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { UsernameChangeSection } from "@/components/admin/UsernameChangeSection";
import { useAuth } from "@/contexts/AuthContext";
import { useManageBusiness } from "@/contexts/ManageBusinessContext";
import { cn } from "@/lib/utils";

type AvatarShape = "circle" | "square";

export default function ProfilePage() {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const { isManaging, updateManagedUsername } = useManageBusiness();
  const { refreshUser } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => {
      const { data } = await api.get<User>("/users/profile");
      return data;
    },
  });
  const { data: theme } = useQuery({
    queryKey: ["my-theme", scope],
    queryFn: async () => {
      const { data } = await api.get<Theme>("/themes");
      return data;
    },
  });

  const [form, setForm] = useState({ display_name: "", bio: "", category: "", avatar_url: "" as string | null });
  const [avatarShape, setAvatarShape] = useState<AvatarShape>("circle");
  const [savingShape, setSavingShape] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);

  useEffect(() => {
    if (profile) setForm({
      display_name: profile.display_name ?? "",
      bio: profile.bio ?? "",
      category: profile.category ?? "",
      avatar_url: profile.avatar_url,
    });
  }, [profile]);

  useEffect(() => {
    if (theme) setAvatarShape(theme.avatar_shape === "square" ? "square" : "circle");
  }, [theme]);

  const [saving, setSaving] = useState(false);
  async function save() {
    if (!profile) return;
    setSaving(true);
    try {
      await api.put("/users/profile", form);
      toast.success("Profile saved");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function setShape(next: AvatarShape) {
    if (next === avatarShape) return;
    const prev = avatarShape;
    setAvatarShape(next);
    setSavingShape(true);
    try {
      await api.put<Theme>("/themes", { avatar_shape: next });
      qc.invalidateQueries({ queryKey: ["my-theme"] });
    } catch (err) {
      setAvatarShape(prev);
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Could not update shape");
    } finally {
      setSavingShape(false);
    }
  }

  function openCropper(src: string) {
    setCropSrc(src);
    setCropOpen(true);
  }

  function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    openCropper(url);
    e.target.value = "";
  }

  function closeCropper() {
    if (cropSrc?.startsWith("blob:")) URL.revokeObjectURL(cropSrc);
    setCropOpen(false);
    setCropSrc(null);
  }

  async function saveAvatar(file: File) {
    try {
      const url = await uploadFile(file);
      const next = { ...form, avatar_url: url };
      setForm(next);
      await api.put("/users/profile", next);
      toast.success("Profile picture saved");
      qc.invalidateQueries({ queryKey: ["my-profile"] });
    } catch (err) {
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Upload failed");
      throw err;
    }
  }

  function adjustCurrent() {
    const src = resolveMediaUrl(form.avatar_url);
    if (!src) return;
    openCropper(src);
  }

  if (!profile) return <div className="h-64 animate-pulse rounded-xl bg-muted" />;

  const isCircle = avatarShape === "circle";

  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">
        {isManaging ? `Business profile — @${profile.username}` : "Profile"}
      </h1>
      <Card className="p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
          <Avatar className={cn("h-20 w-20 shrink-0", isCircle ? "rounded-full" : "rounded-xl")}>
            <AvatarImage src={resolveMediaUrl(form.avatar_url)} className={isCircle ? undefined : "rounded-xl"} />
            <AvatarFallback className={isCircle ? undefined : "rounded-xl"}>
              {form.display_name?.[0]?.toUpperCase() ?? "U"}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFileSelect} />
              <Button variant="outline" onClick={() => fileRef.current?.click()}>Upload picture</Button>
              {form.avatar_url && (
                <Button variant="outline" onClick={adjustCurrent}>Adjust picture</Button>
              )}
            </div>
            <div className="space-y-2">
              <Label>Picture shape</Label>
              <div className="grid max-w-xs grid-cols-2 gap-2">
                {(
                  [
                    { id: "circle" as const, label: "Circle" },
                    { id: "square" as const, label: "Square" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={savingShape}
                    onClick={() => void setShape(opt.id)}
                    className={cn(
                      "rounded-xl border-2 px-3 py-3 text-sm font-medium transition",
                      avatarShape === opt.id
                        ? "border-foreground bg-muted/50"
                        : "border-border hover:border-muted-foreground/40",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Shows on your public page. Crop uses the same shape when you upload or adjust.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label>Display name</Label>
            <Input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></div>
          <UsernameChangeSection
            compact
            profile={profile}
            onUpdated={(updated) => {
              qc.invalidateQueries({ queryKey: ["my-profile"] });
              if (isManaging) {
                updateManagedUsername(updated.username);
              } else {
                void refreshUser();
              }
            }}
          />
          <div className="space-y-1.5 sm:col-span-2"><Label>Bio</Label>
            <Textarea rows={3} maxLength={200} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="space-y-1.5"><Label>Category</Label>
            <Input placeholder="Creator, Musician, Business…" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></div>
          <p className="text-sm text-muted-foreground sm:col-span-2">
            Email, phone, and download settings are on the{" "}
            <Link to="/admin/contact-card" className="font-medium text-foreground underline">
              Contact card
            </Link>{" "}
            page.
          </p>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={save} disabled={saving} className="bg-brand text-brand-foreground hover:bg-brand/90">{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </Card>

      <ImageCropDialog
        open={cropOpen}
        imageSrc={cropSrc}
        title="Adjust profile picture"
        cropShape={isCircle ? "round" : "rect"}
        onClose={closeCropper}
        onComplete={saveAvatar}
      />
    </div>
  );
}
