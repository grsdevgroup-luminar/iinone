"use client";

import { useRef, useState, useTransition } from "react";
import { removeLogo, uploadLogo } from "@/app/settings-actions";
import { useToast } from "@/components/Toast";
import { FAILED } from "@/components/ActionForm";

const ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,.svg";
const MAX = 1024 * 1024;

/**
 * The body's logo, set apart from the identity form: a file saves the moment
 * it is chosen, so there is nothing to lose by leaving the page half-edited.
 * The API checks the bytes; the size check here only spares a wasted upload.
 */
export function LogoUpload({ logo, name, editable }: { logo: string; name: string; editable: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [dragging, setDragging] = useState(false);
  const { notify, confirm } = useToast();

  const send = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX) return notify("That logo is over 1 MB. Export it smaller, or as SVG, and try again.", "danger");
    const fd = new FormData();
    fd.append("logo", file);
    start(async () => {
      const r = await uploadLogo(fd).catch(() => ({ error: FAILED }));
      if (r.error) notify(r.error, "danger");
      else notify("Logo updated");
      if (input.current) input.current.value = "";
    });
  };

  const remove = async () => {
    if (!(await confirm("Remove the logo? Documents will show your name on its own.", { tone: "danger", confirmLabel: "Remove" }))) return;
    start(async () => {
      const r = await removeLogo().catch(() => ({ error: FAILED }));
      notify(r.error ?? "Logo removed", r.error ? "danger" : undefined);
    });
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div
        onDragOver={(e) => {
          if (!editable) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (editable) send(e.dataTransfer.files[0]);
        }}
        className={`flex h-24 w-56 shrink-0 items-center justify-center rounded-2xl border border-dashed p-3 transition-colors ${
          dragging ? "border-primary bg-surface-container" : "border-outline-variant bg-white"
        } ${pending ? "opacity-60" : ""}`}
      >
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- served by the API, any aspect ratio
          <img src={logo} alt={`${name} logo`} className="max-h-full max-w-full object-contain" />
        ) : (
          <span className="text-center text-xs text-faint">{editable ? "Drop a logo here" : "No logo"}</span>
        )}
      </div>

      <div className="space-y-2">
        <p className="help">
          PNG, JPG, WebP or SVG, up to 1 MB. A wide logo on a transparent background prints best. It
          appears on every form, proposal, invoice, certificate and the client portal.
        </p>
        {editable && (
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-sm" disabled={pending} onClick={() => input.current?.click()}>
              {pending ? "Saving…" : logo ? "Replace logo" : "Upload logo"}
            </button>
            {logo && (
              <button type="button" className="btn btn-quiet btn-sm" disabled={pending} onClick={remove}>
                Remove
              </button>
            )}
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              aria-label="Logo image"
              className="hidden"
              onChange={(e) => send(e.currentTarget.files?.[0])}
            />
          </div>
        )}
      </div>
    </div>
  );
}
