"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function ProofQr({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 240,
      margin: 1,
      color: { dark: "#12201a", light: "#ffffff" },
    }).then((d) => {
      if (!cancelled) setDataUrl(d);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!dataUrl) {
    return <div className="mx-auto size-[240px] animate-pulse rounded-[8px] bg-muted" />;
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt="Verification QR"
      width={240}
      height={240}
      className="mx-auto rounded-[8px] border border-border bg-white p-2"
    />
  );
}
