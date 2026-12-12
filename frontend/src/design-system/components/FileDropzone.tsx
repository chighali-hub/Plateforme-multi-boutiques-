import { ImageUp, X } from "lucide-react";
import {
  type ChangeEvent,
  type ComponentProps,
  type DragEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import { useLanguage } from "@/shared/i18n";
import { cn } from "@/shared/lib/cn";
import { bytesToMegabytes, checkFile, IMAGE_MAX_BYTES, IMAGE_TYPES } from "@/shared/lib/files";
import { formatNumber } from "@/shared/lib/format";
import { mergeRefs } from "@/shared/lib/refs";

import { Button } from "./Button";
import { Field, type FieldTextProps } from "./Field";
import { ProgressBar } from "./ProgressBar";
import { describedBy, useFieldIds } from "./useFieldIds";

export interface FileDropzoneProps
  extends
    Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "onChange" | "accept">,
    FieldTextProps {
  /** Types acceptés (par défaut : images JPEG, PNG, WebP). */
  types?: readonly string[];
  /** Taille maximale en octets (par défaut : 5 Mo, comme le backend). */
  maxBytes?: number;
  /** Fichier accepté, ou `null` quand il est retiré. Un fichier refusé n'est pas transmis. */
  onChange?: (file: File | null) => void;
  /** Avancement de l'envoi (0 à 100) : barre de progression sous l'aperçu. */
  progress?: number;
  className?: string;
}

interface Picked {
  file: File;
  url: string;
}

/**
 * Dépôt d'une image (09 §9.1, 07 §7) : glisser-déposer ou choix au clavier (le champ fichier
 * natif reçoit le focus ; Entrée ou Espace ouvre le sélecteur). Type et taille vérifiés avant
 * l'envoi, pour prévenir tout de suite ; le serveur refait le contrôle et reste la référence
 * (son erreur passe par `error`). Aperçu de l'image, barre de progression pendant l'envoi.
 */
export function FileDropzone({
  label,
  hint,
  error,
  required,
  id,
  ref,
  types = IMAGE_TYPES,
  maxBytes = IMAGE_MAX_BYTES,
  onChange,
  progress,
  disabled,
  className,
  "aria-describedby": extraDescribedBy,
  ...props
}: FileDropzoneProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const ids = useFieldIds(id);
  const rulesId = `${ids.id}-rules`;
  const inputRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<string | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const megabytes = (bytes: number) =>
    formatNumber(bytesToMegabytes(bytes), language, { maximumFractionDigits: 1 });

  // Libère l'aperçu quand le composant disparaît.
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const replacePreview = (next: Picked | null) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = next?.url ?? null;
    setPicked(next);
  };

  const accept = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const found = checkFile(file, { types, maxBytes });
    if (found) {
      setProblem(
        found === "type"
          ? t("field.fileInvalidType")
          : t("field.fileTooLarge", { size: megabytes(file.size), max: megabytes(maxBytes) }),
      );
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setProblem(null);
    replacePreview({ file, url: URL.createObjectURL(file) });
    onChange?.(file);
  };

  const remove = () => {
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.focus();
    }
    replacePreview(null);
    onChange?.(null);
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const files = event.dataTransfer.files;
    const [first] = files;
    // Le formulaire envoie le fichier déposé : le champ natif reçoit la liste quand le
    // navigateur le permet.
    if (inputRef.current && first && checkFile(first, { types, maxBytes }) === null) {
      try {
        inputRef.current.files = files;
      } catch {
        // Navigateur sans affectation possible : `onChange` transmet tout de même le fichier.
      }
    }
    accept(files);
  };

  const shownError = error ?? problem;
  return (
    <Field
      ids={ids}
      label={label}
      hint={hint}
      error={shownError}
      required={required}
      className={className}
    >
      <label
        htmlFor={ids.id}
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        data-dragging={dragging ? "" : undefined}
        className={cn(
          "flex cursor-pointer flex-col items-center gap-2 rounded-md border border-dashed border-border-input bg-surface px-4 py-6 text-center",
          "transition-colors duration-(--duration-fast) ease-standard hover:bg-surface-sunken",
          "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
          "data-dragging:border-primary data-dragging:bg-primary-soft",
          shownError && "border-danger",
          disabled && "cursor-not-allowed bg-surface-sunken opacity-60 hover:bg-surface-sunken",
          picked && "sr-only",
        )}
      >
        <ImageUp aria-hidden="true" className="size-6 text-muted" />
        <span className="text-sm font-medium text-text">{t("field.fileInstructions")}</span>
        <span id={rulesId} className="text-xs text-muted">
          {t("field.fileRules", { max: megabytes(maxBytes) })}
        </span>
        <input
          {...props}
          ref={mergeRefs(ref, inputRef)}
          id={ids.id}
          type="file"
          accept={types.join(",")}
          required={required && !picked}
          disabled={disabled}
          aria-labelledby={ids.labelId}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={describedBy(
            rulesId,
            hint && ids.hintId,
            shownError && ids.errorId,
            extraDescribedBy,
          )}
          onChange={(event: ChangeEvent<HTMLInputElement>) => accept(event.target.files)}
          className="sr-only"
        />
      </label>
      {picked && (
        <div className="flex flex-col gap-3 rounded-md border border-border bg-surface p-3">
          <div className="flex items-center gap-3">
            <img
              src={picked.url}
              alt=""
              className="size-16 shrink-0 rounded-md bg-surface-sunken object-cover"
            />
            <p className="min-w-0 flex-1 truncate text-sm text-text" aria-live="polite">
              {t("field.fileSelected", {
                name: picked.file.name,
                size: megabytes(picked.file.size),
              })}
            </p>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("field.fileRemove")}
              title={t("field.fileRemove")}
              disabled={disabled}
              onClick={remove}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          {progress !== undefined && (
            <ProgressBar label={t("field.fileUploading")} value={progress} />
          )}
        </div>
      )}
    </Field>
  );
}
