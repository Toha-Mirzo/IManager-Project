"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { btnCls } from "./ui";

export function SubmitButton({ children, className, pendingText = "Saving…" }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className ?? btnCls}>
      {pending ? pendingText : children}
    </button>
  );
}
