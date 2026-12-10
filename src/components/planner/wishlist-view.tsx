"use client";

import { useState } from "react";
import {
  ExternalLink,
  Heart,
  Pencil,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Empty, PageTitle, Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSettings } from "@/hooks/use-settings";
import {
  useCreateWishlistItem,
  useDeleteWishlistItem,
  useUpdateWishlistItem,
  useWishlist,
} from "@/hooks/use-wishlist";
import { brlFromCents, parseBrlToCents } from "@/lib/format";
import { todayIsoDate } from "@/lib/habits";
import { cn } from "@/lib/utils";
import {
  isSafeHttpUrl,
  type WishlistFilter,
  type WishlistItemDto,
} from "@/lib/validators/wishlist";

function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export function WishlistView() {
  const [filter, setFilter] = useState<WishlistFilter>("all");

  // Formulário de criação
  const [title, setTitle] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [category, setCategory] = useState("");
  const [linkInput, setLinkInput] = useState("");

  // Modal de edição
  const [editing, setEditing] = useState<WishlistItemDto | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editLink, setEditLink] = useState("");

  // Modal "Comprei! -> Gastos"
  const [purchasing, setPurchasing] = useState<WishlistItemDto | null>(null);
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [purchaseCategory, setPurchaseCategory] = useState("");
  const [purchaseDate, setPurchaseDate] = useState(() => todayIsoDate());

  const { data: settings } = useSettings();
  const { data, isLoading, isError, refetch } = useWishlist(filter);
  const createItem = useCreateWishlistItem();
  const updateItem = useUpdateWishlistItem();
  const deleteItem = useDeleteWishlistItem(filter);

  const expenseCategories = settings?.expenseCategories ?? ["Outros"];
  const items = data?.items ?? [];
  const summary = data?.summary ?? {
    totalCount: 0,
    pendingCount: 0,
    boughtCount: 0,
    pendingTotalCents: 0,
  };

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      toast.error("Informe o que você deseja adicionar.");
      return;
    }

    let priceCents: number | null = null;
    if (priceInput.trim()) {
      const parsed = parseBrlToCents(priceInput);
      if (parsed === null) {
        toast.error("Informe um preço válido em reais (ex: 199,90).");
        return;
      }
      priceCents = parsed;
    }

    const trimmedLink = linkInput.trim();
    if (trimmedLink && !isSafeHttpUrl(trimmedLink)) {
      toast.error("Use um link válido começando com http:// ou https://.");
      return;
    }

    createItem.mutate(
      {
        title: trimmedTitle,
        category: category.trim() || "Geral",
        priceCents,
        link: trimmedLink || null,
      },
      {
        onSuccess: () => {
          setTitle("");
          setPriceInput("");
          setCategory("");
          setLinkInput("");
          toast.success("Item adicionado à wishlist!");
        },
      },
    );
  }

  function openEditDialog(item: WishlistItemDto) {
    setEditing(item);
    setEditTitle(item.title);
    setEditPrice(centsToInput(item.priceCents));
    setEditCategory(item.category);
    setEditLink(item.link ?? "");
  }

  function handleSaveEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;

    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      toast.error("Informe o título do item.");
      return;
    }

    let priceCents: number | null = null;
    if (editPrice.trim()) {
      const parsed = parseBrlToCents(editPrice);
      if (parsed === null) {
        toast.error("Informe um preço válido em reais.");
        return;
      }
      priceCents = parsed;
    }

    const trimmedLink = editLink.trim();
    if (trimmedLink && !isSafeHttpUrl(trimmedLink)) {
      toast.error("Use um link válido começando com http:// ou https://.");
      return;
    }

    updateItem.mutate(
      {
        id: editing.id,
        patch: {
          title: trimmedTitle,
          category: editCategory.trim() || "Geral",
          priceCents,
          link: trimmedLink || null,
        },
      },
      {
        onSuccess: () => {
          setEditing(null);
          toast.success("Item atualizado!");
        },
      },
    );
  }

  function openPurchaseDialog(item: WishlistItemDto) {
    const matchedCategory = expenseCategories.find(
      (cat) =>
        cat.toLocaleLowerCase("pt-BR") ===
        item.category.toLocaleLowerCase("pt-BR"),
    );

    setPurchasing(item);
    setPurchaseAmount(centsToInput(item.priceCents));
    setPurchaseCategory(matchedCategory ?? expenseCategories[0] ?? "Outros");
    setPurchaseDate(todayIsoDate());
  }

  function handlePurchaseOnly() {
    if (!purchasing) return;

    updateItem.mutate(
      {
        id: purchasing.id,
        patch: { bought: true },
      },
      {
        onSuccess: () => {
          setPurchasing(null);
          toast.success("Conquista registrada na wishlist!");
        },
      },
    );
  }

  function handlePurchaseWithExpense(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!purchasing) return;

    const amountCents = parseBrlToCents(purchaseAmount);
    if (amountCents === null || amountCents <= 0) {
      toast.error("Informe um valor maior que zero para lançar nos gastos.");
      return;
    }

    updateItem.mutate(
      {
        id: purchasing.id,
        patch: {
          bought: true,
          recordExpense: {
            amountCents,
            category: purchaseCategory || expenseCategories[0] || "Outros",
            spentOn: purchaseDate,
          },
        },
      },
      {
        onSuccess: () => {
          setPurchasing(null);
          toast.success("Conquista registrada e lançada em Gastos!");
        },
      },
    );
  }

  function handleUnmarkBought(item: WishlistItemDto) {
    updateItem.mutate(
      {
        id: item.id,
        patch: { bought: false },
      },
      {
        onSuccess: () => {
          toast.info("Item voltou para pendentes.");
        },
      },
    );
  }

  return (
    <>
      <PageTitle kicker="Desejos" title="Wishlist">
        <p className="text-sm text-muted-foreground">
          Falta realizar:{" "}
          <strong className="font-semibold text-primary tabular-nums">
            {brlFromCents(summary.pendingTotalCents)}
          </strong>
        </p>
      </PageTitle>

      <Panel className="mb-6">
        <form
          onSubmit={handleCreate}
          className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr_2fr_auto]"
        >
          <div>
            <Label htmlFor="wish-title" className="sr-only">
              O que você deseja?
            </Label>
            <Input
              id="wish-title"
              placeholder="O que você deseja?"
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-10 text-base sm:text-sm"
            />
          </div>

          <div>
            <Label htmlFor="wish-price" className="sr-only">
              Preço estimado
            </Label>
            <Input
              id="wish-price"
              placeholder="Preço (R$)"
              inputMode="decimal"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              className="h-10 text-base sm:text-sm"
            />
          </div>

          <div>
            <Label htmlFor="wish-category" className="sr-only">
              Categoria
            </Label>
            <Input
              id="wish-category"
              placeholder="Categoria"
              maxLength={40}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 text-base sm:text-sm"
            />
          </div>

          <div>
            <Label htmlFor="wish-link" className="sr-only">
              Link (opcional)
            </Label>
            <Input
              id="wish-link"
              type="url"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="https://… (opcional)"
              value={linkInput}
              onChange={(e) => setLinkInput(e.target.value)}
              className="h-10 text-base sm:text-sm"
            />
          </div>

          <Button
            type="submit"
            disabled={createItem.isPending}
            className="h-10 rounded-full px-5"
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar
          </Button>
        </form>
      </Panel>

      <div
        className="mb-6 flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filtrar itens da wishlist"
      >
        {(
          [
            { id: "all", label: "Todos", count: summary.totalCount },
            { id: "pending", label: "Pendentes", count: summary.pendingCount },
            {
              id: "bought",
              label: "Conquistados",
              count: summary.boughtCount,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-soft"
                  : "border-transparent bg-card text-muted-foreground hover:border-border hover:bg-secondary hover:text-secondary-foreground",
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "text-xs tabular-nums",
                  active ? "opacity-90" : "text-muted-foreground",
                )}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {isError ? (
        <Panel className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar sua wishlist agora.
          </p>
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => refetch()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Tentar novamente
          </Button>
        </Panel>
      ) : isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : items.length === 0 ? (
        <Panel>
          <Empty>
            {filter === "all"
              ? "Sua wishlist está vazia 💖"
              : filter === "pending"
                ? "Todos os seus desejos já foram conquistados!"
                : "Nenhum desejo marcado como conquistado ainda."}
          </Empty>
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const safeLink =
              item.link && isSafeHttpUrl(item.link) ? item.link : null;

            return (
              <Panel
                key={item.id}
                className={cn(
                  "flex flex-col gap-3 transition-opacity",
                  item.bought && "opacity-70",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="rounded-full bg-secondary px-3 py-0.5 text-xs font-semibold text-secondary-foreground">
                    {item.category}
                  </span>

                  <div className="flex items-center gap-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Editar "${item.title}"`}
                      onClick={() => openEditDialog(item)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Excluir "${item.title}"`}
                      onClick={() => deleteItem.mutate(item.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <h2
                  className={cn(
                    "break-words text-xl leading-snug",
                    item.bought && "text-muted-foreground line-through",
                  )}
                >
                  {item.title}
                </h2>

                <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                  <span className="font-semibold text-primary tabular-nums">
                    {item.priceCents !== null
                      ? brlFromCents(item.priceCents)
                      : "—"}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {safeLink ? (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Abrir link de "${item.title}"`}
                        className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <ExternalLink className="size-4" aria-hidden="true" />
                      </a>
                    ) : null}

                    <Button
                      type="button"
                      variant={item.bought ? "secondary" : "default"}
                      size="sm"
                      disabled={updateItem.isPending}
                      className="rounded-full px-3.5"
                      onClick={() =>
                        item.bought
                          ? handleUnmarkBought(item)
                          : openPurchaseDialog(item)
                      }
                    >
                      <Heart
                        className={cn("size-3.5", item.bought && "fill-current")}
                        aria-hidden="true"
                      />
                      {item.bought ? "Conquistado" : "Comprei!"}
                    </Button>
                  </div>
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {/* Modal de edição do item */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar desejo</DialogTitle>
            <DialogDescription>
              Atualize as informações deste item na sua wishlist.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-wish-title">Título</Label>
              <Input
                id="edit-wish-title"
                maxLength={140}
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-wish-price">Preço (R$)</Label>
                <Input
                  id="edit-wish-price"
                  inputMode="decimal"
                  placeholder="Opcional"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="edit-wish-category">Categoria</Label>
                <Input
                  id="edit-wish-category"
                  maxLength={40}
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-wish-link">Link (opcional)</Label>
              <Input
                id="edit-wish-link"
                type="url"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="https://…"
                value={editLink}
                onChange={(e) => setEditLink(e.target.value)}
                className="h-10 text-base sm:text-sm"
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                disabled={updateItem.isPending}
                className="rounded-full"
              >
                Salvar
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal "Comprei! -> Lançar em Gastos" */}
      <Dialog
        open={Boolean(purchasing)}
        onOpenChange={(open) => {
          if (!open) setPurchasing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShoppingBag className="size-4 text-primary" aria-hidden="true" />
              Registrar conquista
            </DialogTitle>
            <DialogDescription>
              Deseja lançar <strong>{purchasing?.title}</strong> também no seu
              Controle de Gastos?
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePurchaseWithExpense} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="purchase-amount">Valor pago (R$)</Label>
                <Input
                  id="purchase-amount"
                  inputMode="decimal"
                  placeholder="Ex: 199,90"
                  value={purchaseAmount}
                  onChange={(e) => setPurchaseAmount(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="purchase-date">Data</Label>
                <Input
                  id="purchase-date"
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="h-10 text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Categoria em Gastos</Label>
              <Select
                value={purchaseCategory}
                onValueChange={(value) => {
                  if (value) setPurchaseCategory(value);
                }}
              >
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Escolha uma categoria" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={updateItem.isPending}
                className="rounded-full"
                onClick={handlePurchaseOnly}
              >
                Só marcar comprado
              </Button>
              <Button
                type="submit"
                disabled={updateItem.isPending}
                className="rounded-full"
              >
                Marcar e lançar gasto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
