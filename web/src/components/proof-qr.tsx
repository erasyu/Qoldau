"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function ProofQr({ url }: { url: string }) {
  const t = useTranslations("request");
  const [result, setResult] = useState<{ url: string; data: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 480,
      margin: 1,
      color: { dark: "#12201a", light: "#ffffff" },
    }).then(
      (data) => !cancelled && setResult({ url, data }),
      () => !cancelled && setResult({ url, data: null }),
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (result?.url !== url) {
    return <div className="skeleton mx-auto size-[240px]" />;
  }
  if (!result.data) {
    return <p role="alert" className="text-center text-sm text-destructive">{t("proofFailed")}</p>;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={result.data}
      alt={t("proofAlt")}
      width={240}
      height={240}
      className="animate-rise mx-auto rounded-[10px] border border-border bg-white p-2"
    />
  );
}
