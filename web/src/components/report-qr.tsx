"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function ReportQr({ url, label }: { url: string; label: string }) {
  const t = useTranslations("report");
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 560,
      margin: 1,
      color: { dark: "#12201a", light: "#ffffff" },
    }).then(
      (d) => !cancelled && setDataUrl(d),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <figure className="panel flex flex-col items-center gap-3 p-5">
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt={label} width={280} height={280} className="h-auto w-full max-w-[280px]" />
      ) : failed ? (
        <p role="alert" className="py-8 text-sm text-destructive">{t("qrError")}</p>
      ) : (
        <div className="skeleton aspect-square w-full max-w-[280px]" />
      )}
      <figcaption className="max-w-[280px] break-all text-center text-xs text-muted-foreground">
        <span className="block text-sm font-bold text-foreground">{label}</span>
        <a href={url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          {url}
        </a>
      </figcaption>
    </figure>
  );
}
