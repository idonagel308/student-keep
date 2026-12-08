"use client";

import { useEffect } from "react";
import { t } from "@/lib/i18n/t";
import { pageLang } from "@/lib/i18n/pageLang";

export default function ErrorPage({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const lang = pageLang();

  return (
    <div role="alert" style={{ maxWidth: 560, paddingTop: 52 }}>
      <h1 style={{ fontSize: 32 }}>{t(lang, "errorTitle")}</h1>
      <p>{t(lang, "errorBody")}</p>
      <button type="button" className="btn btn-primary" onClick={() => unstable_retry()}>
        {t(lang, "errorRetry")}
      </button>
    </div>
  );
}
