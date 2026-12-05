import { Ridge } from "@/components/ridge";

/** Forest band with the Alatau horizon: the shared opening shot of every operate screen. */
export function PageHead({
  title,
  lead,
  children,
}: {
  title: React.ReactNode;
  lead?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-forest-deep to-primary text-[#f4f7f5]">
      <div className="shell relative z-10 pb-20 pt-10 sm:pb-28 sm:pt-14">
        <h1 className="max-w-[24ch] text-[1.75rem] font-semibold sm:text-[2.75rem]">{title}</h1>
        {lead && <p className="mt-3 max-w-[60ch] text-[#cfe0d8] sm:text-lg">{lead}</p>}
        {children && <div className="mt-6 flex flex-wrap items-center gap-3">{children}</div>}
      </div>
      <Ridge className="absolute inset-x-0 -bottom-px h-14 w-full sm:h-24" />
    </div>
  );
}
