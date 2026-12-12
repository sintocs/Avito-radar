"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  Sparkles,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { FieldHint, Input, Label } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ChallengeResponse {
  challengeId: string;
  expiresAt: string;
  demoCode?: string;
}

type Step = "email" | "code" | "success";
type Pending = "request" | "verify" | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function parseChallenge(value: unknown): ChallengeResponse | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.challengeId !== "string" || typeof record.expiresAt !== "string") return null;
  return {
    challengeId: record.challengeId,
    expiresAt: record.expiresAt,
    demoCode: typeof record.demoCode === "string" ? record.demoCode : undefined,
  };
}

function parseError(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const error = (value as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return null;
  const message = (error as { message?: unknown }).message;
  return typeof message === "string" && message.trim() ? message : null;
}

function formatCountdown(totalSeconds: number) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function secondsUntil(iso: string): number {
  const target = new Date(iso).getTime();
  if (!Number.isFinite(target)) return 0;
  return Math.max(0, Math.floor((target - Date.now()) / 1000));
}

/** Форма входа по email-коду: запрос кода, demo-подсказка, таймеры и повторная отправка. */
export function LoginForm() {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState<ChallengeResponse | null>(null);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [expiresIn, setExpiresIn] = useState(0);

  useEffect(() => {
    if (step === "email") emailRef.current?.focus();
    if (step === "code") codeRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step !== "code" || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((value) => Math.max(0, value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [step, resendIn]);

  useEffect(() => {
    if (!challenge) {
      setExpiresIn(0);
      return;
    }
    const tick = () => {
      setExpiresIn(secondsUntil(challenge.expiresAt));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [challenge]);

  useEffect(() => {
    if (step !== "success") return;
    router.refresh();
    const timer = setTimeout(() => router.replace("/saved"), 1400);
    return () => clearTimeout(timer);
  }, [step, router]);

  async function requestCode(targetEmail: string) {
    setPending("request");
    setError(null);
    try {
      const response = await fetch("/api/auth/request-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(parseError(payload) ?? "Не удалось отправить код. Попробуйте ещё раз чуть позже.");
        return;
      }

      const nextChallenge = parseChallenge(payload);
      if (!nextChallenge) {
        setError("Сервис вернул неожиданный ответ. Попробуйте ещё раз.");
        return;
      }

      const left = secondsUntil(nextChallenge.expiresAt);
      setChallenge(nextChallenge);
      setExpiresIn(left);
      setCode("");
      setResendIn(30);
      setStep("code");
    } catch {
      setError("Сервис входа временно недоступен. Проверьте соединение и попробуйте ещё раз.");
    } finally {
      setPending(null);
    }
  }

  function onRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Введите корректный email, например name@example.com.");
      return;
    }
    setEmail(trimmed);
    void requestCode(trimmed);
  }

  async function onVerifySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge) {
      setError("Сначала запросите код.");
      return;
    }
    if (code.length !== 6) {
      setError("Введите шесть цифр из письма.");
      return;
    }

    setPending("verify");
    setError(null);
    try {
      const response = await fetch("/api/auth/verify-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId: challenge.challengeId, code }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setError(parseError(payload) ?? "Не удалось войти. Проверьте код и попробуйте снова.");
        return;
      }

      setStep("success");
    } catch {
      setError("Сервис входа временно недоступен. Попробуйте ещё раз.");
    } finally {
      setPending(null);
    }
  }

  function editEmail() {
    setStep("email");
    setChallenge(null);
    setCode("");
    setError(null);
    setResendIn(0);
  }

  if (step === "success") {
    return (
      <div className="mt-8 rounded-2xl border border-success/30 bg-success-soft/60 p-6 text-center" role="status">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-lg font-semibold tracking-tight">Вы вошли</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Переходим к сохранённым поискам и уведомлениям…
        </p>
        <Link href="/saved" className={buttonClasses({ size: "sm", className: "mt-4" })}>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Открыть сохранённые поиски
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8">
      <ol className="flex items-center gap-2 text-[0.7rem] font-medium" aria-label="Шаги входа">
        <li
          className={cn(
            "flex items-center gap-1.5",
            step === "email" ? "text-foreground" : "text-muted",
          )}
          aria-current={step === "email" ? "step" : undefined}
        >
          <span
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full border text-[0.6rem]",
              step === "email" ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface text-muted",
            )}
            aria-hidden="true"
          >
            1
          </span>
          Email
        </li>
        <li aria-hidden="true" className="h-px w-6 bg-border" />
        <li
          className={cn("flex items-center gap-1.5", step === "code" ? "text-foreground" : "text-muted")}
          aria-current={step === "code" ? "step" : undefined}
        >
          <span
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full border text-[0.6rem]",
              step === "code" ? "border-accent bg-accent text-accent-foreground" : "border-border bg-surface text-muted",
            )}
            aria-hidden="true"
          >
            2
          </span>
          Код
        </li>
      </ol>

      {error ? (
        <div role="alert" className="mt-5 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-3 text-[0.8rem] leading-relaxed text-danger">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {step === "email" ? (
        <form noValidate onSubmit={onRequestSubmit} className="mt-5 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email">Email</Label>
            <div className="relative">
              <Mail
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <Input
                ref={emailRef}
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby="login-email-hint"
                className="pl-10"
              />
            </div>
            <FieldHint id="login-email-hint">
              Пароль не нужен. Пришлём одноразовый код на этот адрес.
            </FieldHint>
          </div>

          <Button type="submit" size="lg" fullWidth loading={pending === "request"}>
            Получить код
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Button>

          <p className="text-center text-[0.68rem] leading-relaxed text-muted">
            Нажимая «Получить код», вы соглашаетесь на обработку email для входа в сервис.
          </p>
        </form>
      ) : (
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/60 px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[0.7rem] text-muted">Код отправлен на</p>
              <p className="mt-0.5 break-all text-[0.84rem] font-medium text-foreground">{email}</p>
            </div>
            <button
              type="button"
              onClick={editEmail}
              className="-mr-1 inline-flex min-h-11 shrink-0 items-center rounded-md px-2 text-[0.72rem] font-semibold text-accent-strong underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Изменить
            </button>
          </div>

          {challenge?.demoCode ? (
            <div className="rounded-2xl border border-accent/25 bg-accent-soft/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[0.72rem] font-semibold text-accent-strong">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Демо-режим
                </p>
                <Badge tone="accent" size="sm">
                  Письмо не отправляется
                </Badge>
              </div>
              <p className="mt-1.5 text-[0.72rem] leading-relaxed text-muted">
                В демо-режиме код показывается здесь. В продакшене он придёт на почту.
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">
                <code className="font-mono text-lg font-semibold tracking-[0.32em] text-foreground" aria-label={`Демо-код: ${challenge.demoCode}`}>
                  {challenge.demoCode}
                </code>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setCode(challenge.demoCode ?? "");
                    setError(null);
                    codeRef.current?.focus();
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Подставить
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-2xl border border-border bg-surface-muted/60 p-4 text-[0.8rem] leading-relaxed text-muted">
              <Mail className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                Код отправлен на <span className="break-all font-medium text-foreground">{email}</span>.
                Проверьте входящие и папку «Спам» — письмо может идти до минуты.
              </p>
            </div>
          )}

          <form noValidate onSubmit={onVerifySubmit} className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="login-code">Шестизначный код</Label>
              <Input
                ref={codeRef}
                id="login-code"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby="login-code-hint"
                className="h-14 text-center font-display text-[1.45rem] font-semibold tracking-[0.45em] tabular-nums placeholder:tracking-[0.3em] placeholder:text-muted"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FieldHint id="login-code-hint">Введите 6 цифр без пробелов.</FieldHint>
                <span className="text-[0.7rem] tabular-nums text-muted">
                  {expiresIn > 0 ? `Код действует ${formatCountdown(expiresIn)}` : "Код истёк"}
                </span>
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              fullWidth
              loading={pending === "verify"}
              disabled={code.length !== 6 || expiresIn <= 0}
            >
              Подтвердить код
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/80 pt-3">
            <button
              type="button"
              onClick={() => void requestCode(email)}
              disabled={pending === "request" || resendIn > 0}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-[0.75rem] font-semibold text-accent-strong transition-colors hover:underline disabled:cursor-not-allowed disabled:text-muted disabled:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {pending === "request" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              {resendIn > 0
                ? `Отправить код снова через ${resendIn} с`
                : "Отправить код снова"}
            </button>
            <button
              type="button"
              onClick={editEmail}
              className="inline-flex min-h-11 items-center rounded-lg text-[0.75rem] font-medium text-muted transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              Другой email
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
