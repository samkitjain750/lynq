import { Fragment, useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type Link, type ProfileSection, type SocialLink, type Theme, type User } from "@/lib/api";
import { DesignPreviewPanel } from "@/components/admin/DesignPreviewPanel";
import { ResizablePreviewAside } from "@/components/admin/ResizablePreviewAside";
import { LinksProfileHeader } from "@/components/admin/links/LinksProfileHeader";
import { AddLinkModal, type AddLinkModalConfig } from "@/components/admin/links/AddLinkModal";
import { InlineLinkCard } from "@/components/admin/links/InlineLinkCard";
import { ContactSaveSortableCard } from "@/components/admin/links/ContactSaveSortableCard";
import { TemplateCtaBar } from "@/components/admin/links/TemplateCtaBar";
import { LinkAddButton } from "@/components/admin/links/LinkAddButton";
import { LinkInsertDivider } from "@/components/admin/links/LinkInsertDivider";
import { LinksFooterSettings } from "@/components/admin/links/LinksFooterSettings";
import { THEME_DEFAULTS } from "@/lib/theme-styles";
import { slugifyLinkTitle } from "@/lib/link-url-utils";
import { isLinkPubliclyVisible } from "@/lib/link-visibility";
import { filterProfileSections } from "@/lib/section-types";
import {
  CONTACT_SAVE_SORTABLE_ID,
  clampContactSaveIndex,
  getContactSaveAmongLinksIndex,
  withContactSaveConfig,
} from "@/lib/contact-save-position";
import { useAdminQueryScope } from "@/hooks/useAdminQueryScope";
import { useAuth } from "@/contexts/AuthContext";
import { usePlatformFeatures } from "@/contexts/PlatformFeaturesContext";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy,
} from "@dnd-kit/sortable";

type SortRow = { kind: "link"; link: Link } | { kind: "contact_save" };

export default function LinksPage() {
  const qc = useQueryClient();
  const scope = useAdminQueryScope();
  const { user } = useAuth();
  const { isEnabled } = usePlatformFeatures();
  const [items, setItems] = useState<Link[]>([]);
  const [contactSaveIndex, setContactSaveIndex] = useState<number | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addModalConfig, setAddModalConfig] = useState<AddLinkModalConfig>({ insertAt: 0 });

  const { data, isLoading } = useQuery({
    queryKey: ["links", scope],
    queryFn: async () => {
      const { data } = await api.get<Link[]>("/links");
      return data;
    },
  });
  useEffect(() => { if (data) setItems(data); }, [data]);

  const { data: profile } = useQuery({
    queryKey: ["my-profile", scope],
    queryFn: async () => (await api.get<User>("/users/profile")).data,
    enabled: Boolean(user),
  });
  const { data: socials = [] } = useQuery({
    queryKey: ["socials", scope],
    queryFn: async () => (await api.get<SocialLink[]>("/socials")).data,
    enabled: Boolean(user),
  });
  const activeSocials = socials.filter((s) => s.active);
  const { data: themeData } = useQuery({
    queryKey: ["my-theme", scope],
    queryFn: async () => (await api.get<Theme>("/themes")).data,
    enabled: Boolean(user),
  });
  const { data: profileSections = [] } = useQuery({
    queryKey: ["profile-sections", scope],
    queryFn: async () => (await api.get<ProfileSection[]>("/sections")).data,
    enabled: Boolean(user),
  });

  useEffect(() => {
    setContactSaveIndex(getContactSaveAmongLinksIndex(profileSections));
  }, [profileSections]);

  const theme: Theme = { ...THEME_DEFAULTS, ...themeData } as Theme;
  const showContactSave = theme.show_contact_card !== false;
  const previewLinks = items.filter((l) => isLinkPubliclyVisible(l));
  const previewSections = filterProfileSections(profileSections.filter((s) => s.visible));

  const rows: SortRow[] = useMemo(() => {
    const list: SortRow[] = items.map((link) => ({ kind: "link", link }));
    if (!showContactSave) return list;
    const idx = clampContactSaveIndex(contactSaveIndex, items.length);
    list.splice(idx, 0, { kind: "contact_save" });
    return list;
  }, [items, showContactSave, contactSaveIndex]);

  const sortableIds = rows.map((r) => (r.kind === "link" ? r.link.id : CONTACT_SAVE_SORTABLE_ID));

  function openAddModal(next: AddLinkModalConfig) {
    setAddModalConfig(next);
    setAddModalOpen(true);
  }

  function closeAddModal() {
    setAddModalOpen(false);
    setAddModalConfig({ insertAt: 0 });
  }

  const reorderMut = useMutation({
    mutationFn: async (next: Link[]) => {
      await api.post("/links/reorder", { ids: next.map((l) => l.id) });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["links"] }),
  });

  const saveContactPosMut = useMutation({
    mutationFn: async (amongLinksIndex: number) => {
      const next = withContactSaveConfig(profileSections, amongLinksIndex);
      const { data } = await api.put<ProfileSection[]>("/sections", {
        sections: next.map((s, i) => ({
          section_type: s.section_type,
          position: i,
          visible: s.visible,
          title: s.title,
          config: s.config,
        })),
      });
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(["profile-sections", scope], data);
      qc.setQueryData(["profile-sections"], data);
    },
    onError: () => toast.error("Could not save Save contact position"),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => { await api.delete(`/links/${id}`); },
    onSuccess: () => {
      toast.success("Link deleted");
      qc.invalidateQueries({ queryKey: ["links"] });
    },
  });

  const dupMut = useMutation({
    mutationFn: async (l: Link) => {
      await api.post("/links", {
        title: `${l.title} (copy)`,
        url: l.url,
        thumbnail: l.thumbnail,
        thumbnail_fit: l.thumbnail_fit ?? "contain",
        maps_display: l.maps_display ?? "embed",
        active: l.active,
        featured: false,
        slug: `${l.slug ?? slugifyLinkTitle(l.title)}-copy`,
      });
    },
    onSuccess: () => {
      toast.success("Link duplicated");
      qc.invalidateQueries({ queryKey: ["links"] });
    },
  });

  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = sortableIds.indexOf(String(active.id));
    const newIdx = sortableIds.indexOf(String(over.id));
    if (oldIdx < 0 || newIdx < 0) return;

    const nextRows = arrayMove(rows, oldIdx, newIdx);
    const nextLinks = nextRows.filter((r): r is { kind: "link"; link: Link } => r.kind === "link").map((r) => r.link);
    const saveIdx = nextRows.findIndex((r) => r.kind === "contact_save");

    const linksChanged = nextLinks.map((l) => l.id).join() !== items.map((l) => l.id).join();
    if (linksChanged) {
      setItems(nextLinks);
      reorderMut.mutate(nextLinks);
    }

    if (showContactSave && saveIdx >= 0) {
      setContactSaveIndex(saveIdx);
      saveContactPosMut.mutate(saveIdx);
    }
  }

  function updateItem(id: string, patch: Partial<Link>) {
    setItems((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }

  function refreshLinks() {
    qc.invalidateQueries({ queryKey: ["links"] });
    qc.invalidateQueries({ queryKey: ["socials"] });
    closeAddModal();
  }

  function openAddAt(index: number) {
    openAddModal({ insertAt: index, startView: "browse" });
  }

  const hasList = items.length > 0 || showContactSave;

  return (
    <div className="flex h-full min-h-0">
      <div className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-8">
        <div className="mx-auto max-w-2xl">
          <div className="mb-4">
            <h1 className="text-2xl font-bold tracking-tight">Links</h1>
            <p className="text-sm text-muted-foreground">Edit links inline. Drag to reorder — including Save contact.</p>
          </div>

          {profile && (
            <>
              <TemplateCtaBar
                sections={profileSections}
                onEditCta={(cfg) => openAddModal({
                  insertAt: 0,
                  startView: cfg.startView,
                  startSocialPlatform: cfg.startSocialPlatform,
                  startLinkPreset: cfg.startLinkPreset,
                })}
              />
            <LinksProfileHeader
              profile={profile}
              socials={socials}
              onAddSocial={(platformId) => openAddModal({ startView: "social", startSocialPlatform: platformId })}
              onEditSocial={(social) => openAddModal({ startView: "social", editingSocial: social })}
              onAddEmailLink={() => openAddModal({
                startView: "link",
                startLinkPreset: { url: "mailto:", title: "Email me" },
              })}
              onAddMore={() => openAddModal({ startView: "browse" })}
            />
            </>
          )}

          {isLoading ? (
            <div className="space-y-3">{[1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-muted" />)}</div>
          ) : !hasList && !addModalOpen ? (
            <div data-tour="link-list">
              <Card className="flex flex-col items-center gap-3 rounded-2xl p-12 text-center">
                <div className="rounded-full bg-accent p-4"><Plus className="h-6 w-6" /></div>
                <h3 className="text-lg font-semibold">No links yet</h3>
                <p className="text-sm text-muted-foreground">Add your first link to get started.</p>
                <LinkAddButton onClick={() => openAddAt(0)} />
              </Card>
            </div>
          ) : (
            <>
              <LinkAddButton onClick={() => openAddAt(0)} />

              <div data-tour="link-list" className="space-y-0">
                {hasList ? (
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                  <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                    <div className="space-y-0">
                      {rows.map((row, i) => {
                        if (row.kind === "contact_save") {
                          return (
                            <Fragment key={CONTACT_SAVE_SORTABLE_ID}>
                              <ContactSaveSortableCard className="mb-2" />
                              <LinkInsertDivider
                                onInsert={() => openAddAt(rows.slice(0, i).filter((r) => r.kind === "link").length)}
                                active={false}
                              />
                            </Fragment>
                          );
                        }
                        const linkIndex = rows.slice(0, i).filter((r) => r.kind === "link").length;
                        return (
                          <Fragment key={row.link.id}>
                            <InlineLinkCard
                              link={row.link}
                              username={profile?.username ?? user?.username ?? null}
                              onUpdate={updateItem}
                              onDelete={() => delMut.mutate(row.link.id)}
                              onDuplicate={() => dupMut.mutate(row.link)}
                            />
                            <LinkInsertDivider
                              onInsert={() => openAddAt(linkIndex + 1)}
                              active={addModalOpen && addModalConfig.insertAt === linkIndex + 1}
                            />
                          </Fragment>
                        );
                      })}
                    </div>
                  </SortableContext>
                </DndContext>
                ) : (
                  <p className="py-3 text-center text-sm text-muted-foreground">
                    Your links and buttons will show up here after you add them.
                  </p>
                )}
              </div>
            </>
          )}

          <AddLinkModal
            open={addModalOpen}
            onOpenChange={(open) => { if (!open) closeAddModal(); else setAddModalOpen(true); }}
            config={addModalConfig}
            onCreated={refreshLinks}
          />

          {themeData && <LinksFooterSettings theme={theme} />}
        </div>
      </div>

      {profile?.username && (
        <ResizablePreviewAside defaultWidth={360}>
          <DesignPreviewPanel
            username={profile.username}
            profile={{
              username: profile.username,
              display_name: profile.display_name,
              bio: profile.bio,
              avatar_url: profile.avatar_url,
              verified: profile.verified,
            }}
            links={previewLinks}
            socials={activeSocials}
            theme={theme}
            showFooter={theme.show_footer !== false}
            contactCard={theme.show_contact_card !== false ? { enabled: true } : null}
            crm={isEnabled("crm") ? { enabled: true } : null}
            sections={previewSections}
          />
        </ResizablePreviewAside>
      )}
    </div>
  );
}
