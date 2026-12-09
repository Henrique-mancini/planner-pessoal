"use client";

import { useId, useState } from "react";
import { Plus, X } from "lucide-react";
import { Panel } from "@/components/planner/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ChipEditorProps {
  title: string;
  description: string;
  placeholder: string;
  values: string[];
  maxItems: number;
  onChange: (nextValues: string[]) => void;
}

export function ChipEditor({
  title,
  description,
  placeholder,
  values,
  maxItems,
  onChange,
}: ChipEditorProps) {
  const inputId = useId();
  const errorId = useId();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const canRemove = values.length > 1;
  const reachedMax = values.length >= maxItems;

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = text.trim();

    if (!trimmed) {
      setError("Digite um nome antes de adicionar.");
      return;
    }

    if (trimmed.length > 40) {
      setError("Use no máximo 40 caracteres.");
      return;
    }

    if (reachedMax) {
      setError(`Limite máximo de ${maxItems} itens atingido.`);
      return;
    }

    const exists = values.some(
      (item) =>
        item.toLocaleLowerCase("pt-BR") === trimmed.toLocaleLowerCase("pt-BR"),
    );
    if (exists) {
      setError("Este item já está na lista.");
      return;
    }

    setError(null);
    onChange([...values, trimmed]);
    setText("");
  }

  function handleRemove(target: string) {
    if (!canRemove) return;
    setError(null);
    onChange(values.filter((item) => item !== target));
  }

  return (
    <Panel className="space-y-4">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-2xl italic">{title}</h2>
          <span className="text-xs font-semibold text-muted-foreground tabular-nums">
            {values.length}/{maxItems}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      <ul className="flex flex-wrap gap-2" aria-label={title}>
        {values.map((item) => (
          <li
            key={item}
            className="inline-flex items-center gap-1 rounded-full border border-primary/15 bg-secondary py-1 pl-3.5 pr-1.5 text-sm font-semibold text-secondary-foreground"
          >
            <span>{item}</span>
            <button
              type="button"
              disabled={!canRemove}
              aria-label={`Remover ${item}`}
              title={
                canRemove
                  ? `Remover ${item}`
                  : "Mantenha pelo menos um item na lista"
              }
              onClick={() => handleRemove(item)}
              className="rounded-full p-1 transition-colors hover:bg-background disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd} noValidate className="space-y-1.5">
        <Label htmlFor={inputId} className="sr-only">
          Adicionar em {title}
        </Label>
        <div className="flex gap-2">
          <Input
            id={inputId}
            name={inputId}
            type="text"
            maxLength={40}
            value={text}
            disabled={reachedMax}
            placeholder={placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            className="h-10 text-base sm:text-sm"
            onChange={(e) => {
              setText(e.target.value);
              if (error) setError(null);
            }}
          />
          <Button
            type="submit"
            variant="secondary"
            disabled={reachedMax}
            className="h-10 shrink-0 rounded-full px-4"
          >
            <Plus className="size-4" aria-hidden="true" />
            Adicionar
          </Button>
        </div>
        {error ? (
          <p id={errorId} role="status" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </form>
    </Panel>
  );
}
