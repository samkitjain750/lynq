import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { api, type Theme } from "@/lib/api";
import { BRAND } from "@/lib/branding";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { toast } from "sonner";

type Props = {
  theme: Theme;
};

export function LinksFooterSettings({ theme }: Props) {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const themeKey = ["my-theme", scope] as const;

  const save = useMutation({
    mutationFn: async (patch: Partial<Theme>) => {
      const { data } = await api.put<Theme>("/themes", patch);
      return data;
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: themeKey });
      const previous = qc.getQueryData<Theme>(themeKey);
      qc.setQueryData<Theme>(themeKey, (old) => ({ ...(old ?? theme), ...patch }));
      return { previous };
    },
    onSuccess: (data) => {
      qc.setQueryData(themeKey, data);
      qc.setQueryData(["my-theme"], data);
      toast.success("Saved");
    },
    onError: (err, _patch, ctx) => {
      if (ctx?.previous) qc.setQueryData(themeKey, ctx.previous);
      toast.error((err as { response?: { data?: { error?: string } } }).response?.data?.error ?? "Save failed");
    },
  });

  function update(patch: Partial<Theme>) {
    save.mutate(patch);
  }

  return (
    <section className="mt-8 space-y-3" data-tour="footer-settings">
      <div>
        <h2 className="text-sm font-semibold">Footer</h2>
        <p className="text-xs text-muted-foreground">Branding and contact options at the bottom of your page</p>
      </div>
      <div className="space-y-2 rounded-2xl border bg-card p-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Show {BRAND.name} footer</p>
            <p className="text-xs text-muted-foreground">“Made with {BRAND.name}” on your public page</p>
          </div>
          <Switch
            checked={theme.show_footer !== false}
            disabled={save.isPending}
            onCheckedChange={(v) => update({ show_footer: v })}
          />
        </div>
        <div className="h-px bg-border" />
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium">Save contact button</p>
            <p className="text-xs text-muted-foreground">
              Lets visitors download your vCard — drag it among your links above to choose where it appears
            </p>
          </div>
          <Switch
            checked={theme.show_contact_card !== false}
            disabled={save.isPending}
            onCheckedChange={(v) => update({ show_contact_card: v })}
          />
        </div>
      </div>
    </section>
  );
}
