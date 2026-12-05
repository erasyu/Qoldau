"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function ReportQr({
  url,
  label,
}: {
  url: string;
  label: string;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 280,
      margin: 1,
      color: { dark: "#12201a", light: "#f4f7f5" },
    }).then((d) => {
      if (!cancelled) setDataUrl(d);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <figure className="flex flex-col items-center gap-3 rounded-[16px] border border-border bg-card p-5 shadow-[var(--shadow-panel)]">
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={dataUrl} alt={label} width={280} height={280} className="rounded-[8px]" />
      ) : (
        <div className="size-[280px] animate-pulse rounded-[8px] bg-muted" />
      )}
      <figcaption className="max-w-[280px] break-all text-center text-xs text-muted-foreground">
        {label}
        <br />
        <span className="text-foreground">{url}</span>
      </figcaption>
    </figure>
  );
}
