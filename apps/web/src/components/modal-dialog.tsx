"use client";

import {
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

interface ModalDialogProps {
  id?: string;
  labelledBy: string;
  describedBy?: string;
  onClose: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  initialFocusSelector?: string;
  dismissible?: boolean;
  panelClassName?: string;
  children: ReactNode;
}

function focusableItems(panel: HTMLElement): HTMLElement[] {
  return Array.from(
    panel.querySelectorAll<HTMLElement>(
      'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    ),
  );
}

export function ModalDialog({
  id,
  labelledBy,
  describedBy,
  onClose,
  returnFocusRef,
  initialFocusRef,
  initialFocusSelector,
  dismissible = true,
  panelClassName = "surface-panel max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto p-5 text-text",
  children,
}: ModalDialogProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const latest = useRef({
    onClose,
    dismissible,
    initialFocusRef,
    initialFocusSelector,
    returnFocusRef,
  });

  useEffect(() => {
    latest.current = {
      onClose,
      dismissible,
      initialFocusRef,
      initialFocusSelector,
      returnFocusRef,
    };
  });

  useEffect(() => {
    const overlay = overlayRef.current;
    const panel = panelRef.current;
    if (!overlay || !panel) {
      return;
    }
    const dialogPanel: HTMLDivElement = panel;

    const inerted: HTMLElement[] = [];
    for (const child of Array.from(document.body.children)) {
      if (child === overlay || !(child instanceof HTMLElement)) {
        continue;
      }
      if (child.hasAttribute("inert")) {
        continue;
      }
      child.setAttribute("inert", "");
      inerted.push(child);
    }

    function focusInitial() {
      const current = latest.current;
      const selectorTarget = current.initialFocusSelector
        ? dialogPanel.querySelector<HTMLElement>(current.initialFocusSelector)
        : null;
      const target =
        current.initialFocusRef?.current ??
        selectorTarget ??
        focusableItems(dialogPanel)[0] ??
        dialogPanel;
      target.focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!latest.current.dismissible) {
          return;
        }
        event.preventDefault();
        latest.current.onClose();
        return;
      }
      if (event.key !== "Tab") {
        return;
      }
      const items = focusableItems(dialogPanel);
      if (items.length === 0) {
        event.preventDefault();
        dialogPanel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const activeIndex =
        active instanceof HTMLElement ? items.indexOf(active) : -1;

      if (activeIndex === -1) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    function handleFocusIn(event: FocusEvent) {
      const target = event.target;
      if (target instanceof Node && !dialogPanel.contains(target)) {
        focusInitial();
      }
    }

    focusInitial();
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("focusin", handleFocusIn);
      for (const element of inerted) {
        element.removeAttribute("inert");
      }
      latest.current.returnFocusRef?.current?.focus();
    };
  }, []);

  return createPortal(
    <div
      ref={overlayRef}
      className="modal-overlay fixed inset-0 z-[60] flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (
          latest.current.dismissible &&
          event.target === event.currentTarget
        ) {
          latest.current.onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={panelClassName}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
