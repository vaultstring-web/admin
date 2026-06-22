"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { getAccessToken } from "@/lib/auth";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function decodeExp(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
    const decoded = JSON.parse(atob(padded)) as { exp?: number };
    return typeof decoded.exp === "number" ? decoded.exp : null;
  } catch {
    return null;
  }
}

const WARN_BEFORE_SEC = 5 * 60;

export function SessionTimeoutWarning() {
  const { refreshSession, logout } = useAuth();
  const [visible, setVisible] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const dismissed = useRef(false);

  useEffect(() => {
    const tick = () => {
      const token = getAccessToken();
      if (!token) {
        setVisible(false);
        return;
      }
      const exp = decodeExp(token);
      if (!exp) return;
      const remaining = exp - Math.floor(Date.now() / 1000);
      if (remaining <= 0) {
        void logout();
        return;
      }
      if (remaining <= WARN_BEFORE_SEC && !dismissed.current) {
        setVisible(true);
        setSecondsLeft(remaining);
      } else if (remaining > WARN_BEFORE_SEC) {
        setVisible(false);
        dismissed.current = false;
      }
    };
    tick();
    const id = setInterval(tick, 15_000);
    return () => clearInterval(id);
  }, [logout]);

  const minutes = Math.max(1, Math.ceil(secondsLeft / 60));

  const handleDismiss = () => {
    dismissed.current = true;
    setVisible(false);
  };

  return (
    <Dialog
      open={visible}
      onOpenChange={(open) => {
        if (!open) handleDismiss();
      }}
    >
      <DialogContent className="z-[100] w-full max-w-md sm:min-w-[360px]" showCloseButton={false}>
        <DialogHeader className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/10 text-amber-600">
            <Clock className="h-5 w-5" aria-hidden />
          </div>
          <DialogTitle className="text-center">Session expiring soon</DialogTitle>
          <DialogDescription className="whitespace-normal break-words text-center">
            Your session will expire in about {minutes} minute{minutes === 1 ? "" : "s"}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
          <Button
            type="button"
            variant="outline"
            className="w-full shrink-0 whitespace-nowrap sm:w-auto"
            onClick={handleDismiss}
          >
            Dismiss
          </Button>
          <Button
            type="button"
            className="w-full shrink-0 whitespace-nowrap sm:w-auto"
            onClick={() => {
              handleDismiss();
              void refreshSession();
            }}
          >
            Stay signed in
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
