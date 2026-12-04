"use client";

import React, { useEffect, useRef } from "react";
import { Keyboard, X } from "lucide-react";

interface ShortcutsDialogProps {
  openSignal: number;
}

const SHORTCUTS = [
  { keys: "1", label: "Open Dialectical Workbench tab" },
  { keys: "2", label: "Open Hermeneutic Prism tab" },
  { keys: "3", label: "Open Custom Text & NLI Lab tab" },
  { keys: "e", label: "Toggle unspoken enthymemes visible or hidden" },
  { keys: "r", label: "Reset all credence sliders to passage baseline" },
  { keys: "?", label: "Open or close this keyboard shortcuts sheet" },
];

export function ShortcutsDialog({ openSignal }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // Fallback for browsers without native <dialog closedby="any"> support (e.g. Safari).
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  useEffect(() => {
    if (openSignal === 0) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.open) {
      dialog.close();
    } else {
      dialog.showModal();
    }
  }, [openSignal]);

  return (
    <>
      <button
        type="button"
        className="shortcuts-trigger-btn"
        aria-label="Keyboard shortcuts"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Keyboard size={14} aria-hidden="true" />
        <span className="shortcuts-trigger-label">Keys</span>
      </button>

      <dialog
        ref={dialogRef}
        id="shortcuts-dialog"
        className="atlas-modal"
        aria-labelledby="shortcuts-dialog-title"
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="atlas-modal-header">
          <h1 id="shortcuts-dialog-title" className="atlas-modal-title">
            Keyboard Shortcuts
          </h1>
          <form method="dialog">
            <button
              type="submit"
              className="atlas-modal-close"
              aria-label="Close keyboard shortcuts"
              autoFocus
            >
              <X size={16} aria-hidden="true" />
            </button>
          </form>
        </div>

        <p className="atlas-modal-subtitle">
          Single-key shortcuts work anywhere outside text inputs and dropdowns.
        </p>

        <ul className="shortcuts-list">
          {SHORTCUTS.map((item) => (
            <li key={item.keys} className="shortcuts-row">
              <kbd className="shortcut-kbd tabular-data">{item.keys}</kbd>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>

        <form method="dialog" className="atlas-modal-footer">
          <button type="submit" className="atlas-modal-done-btn">
            Done
          </button>
        </form>
      </dialog>
    </>
  );
}
