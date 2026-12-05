import { AlertTriangle, Check } from "lucide-react";
import { Ridge } from "@/components/ridge";
import { cn } from "@/lib/utils";

type StateProps = {
  title: string;
  body?: string;
  children?: React.ReactNode;
  className?: string;
};

export function EmptyState({ title, body, children, className }: StateProps) {
  return (
    <section className={cn("overflow-hidden rounded-[16px] border border-border bg-card", className)}>
      <Ridge className="h-24 w-full rotate-0" far="#0f5c4526" near="#0f5c4514" />
      <div className="px-6 pb-8 pt-5">
        <h2 className="text-xl font-semibold">{title}</h2>
        {body && <p className="mt-2 max-w-[52ch] text-muted-foreground">{body}</p>}
        {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

export function ErrorState({ title, body, children, className }: StateProps) {
  return (
    <section
      role="alert"
      className={cn("rounded-[16px] border border-destructive/40 bg-destructive/5 p-6", className)}
    >
      <AlertTriangle className="size-6 text-destructive" aria-hidden />
      <h2 className="mt-3 text-xl font-semibold">{title}</h2>
      {body && <p className="mt-2 max-w-[52ch] text-muted-foreground">{body}</p>}
      {children && <div className="mt-5 flex flex-wrap gap-3">{children}</div>}
    </section>
  );
}

export function SuccessState({ title, body, children, className }: StateProps) {
  return (
    <section
      role="status"
      className={cn("animate-rise rounded-[16px] bg-primary p-6 text-primary-foreground sm:p-8", className)}
    >
      <span className="animate-stamp grid size-14 place-items-center rounded-full border-2 border-[#f0b762] text-[#f0b762]">
        <Check className="size-8" strokeWidth={3} aria-hidden />
      </span>
      <h2 className="mt-5 text-2xl font-semibold">{title}</h2>
      {body && <p className="mt-2 max-w-[48ch] text-[#cfe0d8]">{body}</p>}
      {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
    </section>
  );
}

export function SkeletonRows({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-[16px] border border-border bg-card p-5">
          <div className="skeleton h-5 w-2/5" />
          <div className="skeleton mt-3 h-3 w-4/5" />
          <div className="skeleton mt-2 h-3 w-3/5" />
        </div>
      ))}
    </div>
  );
}
