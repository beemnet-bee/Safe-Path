import { useRef, useState } from "react";
import { bytesLabel } from "../../utils/format";
import { MAX_UPLOAD_BYTES } from "../../../shared/constants";
import { Field } from "./ui";

export function FileDrop({
  label,
  accept,
  file,
  onFile,
  hint,
}: {
  label: string;
  accept: string;
  file: File | null;
  onFile: (f: File | null) => void;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const pick = (f: File | null) => {
    if (!f) return;
    if (f.size > MAX_UPLOAD_BYTES) {
      alert(`"${f.name}" is too large. Maximum ${bytesLabel(MAX_UPLOAD_BYTES)}.`);
      return;
    }
    onFile(f);
  };

  return (
    <Field label={label} hint={hint ?? `Accepted formats up to ${bytesLabel(MAX_UPLOAD_BYTES)}.`}>
      <div
        className={drag ? "file-drop drag" : "file-drop"}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0] ?? null);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
        aria-label={label}
      >
        {file ? (
          <span className="file-ok">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden>
              <path d="M20 6 9 17l-5-5" />
            </svg>
            {file.name} ({bytesLabel(file.size)})
          </span>
        ) : (
          <>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} aria-hidden>
              <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
              <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
            </svg>
            <p>
              <strong>Click to choose</strong> or drag a file here
            </p>
          </>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={(e) => pick(e.target.files?.[0] ?? null)}
        />
      </div>
    </Field>
  );
}
