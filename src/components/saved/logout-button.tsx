"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { readApiError } from "@/lib/client-api";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logout() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        setError(await readApiError(response, "Не удалось выйти. Попробуйте ещё раз."));
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Сервис временно недоступен. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" variant="secondary" size="sm" onClick={() => void logout()} loading={pending}>
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Выйти
      </Button>
      {error ? (
        <p role="alert" className="max-w-[14rem] text-right text-[0.68rem] leading-snug text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
