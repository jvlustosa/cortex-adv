"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { LessonAdminRow } from "@/lib/lessons/types";
import styles from "./admin-dashboard.module.css";

export function LessonDriveInput({
  lesson,
  onSave,
}: {
  lesson: LessonAdminRow;
  onSave: (lesson: LessonAdminRow, raw: string) => Promise<boolean>;
}) {
  const [value, setValue] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function submit(raw: string) {
    if (!raw.trim() || isSaving) return;
    setIsSaving(true);
    const isSaved = await onSave(lesson, raw);
    setIsSaving(false);
    if (isSaved) setValue("");
  }

  return (
    <label className={styles.driveInline}>
      <span className="sr-only">Link do Google Drive de {lesson.title}</span>
      <input
        className={styles.driveInlineInput}
        value={value}
        disabled={isSaving}
        placeholder={lesson.drive ? "Trocar link do Drive" : "Colar link do Drive"}
        onChange={(e) => setValue(e.target.value)}
        onPaste={(e) => {
          const pasted = e.clipboardData.getData("text");
          e.preventDefault();
          setValue(pasted);
          void submit(pasted);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            void submit(value);
          }
        }}
      />
      {isSaving ? (
        <Loader2 className={`size-3.5 animate-spin ${styles.driveInlineSpinner}`} aria-hidden />
      ) : null}
    </label>
  );
}
