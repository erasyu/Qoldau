import { getTranslations, setRequestLocale } from "next-intl/server";
import { FilmStory } from "@/components/film/film-story";
import { Ridge } from "@/components/ridge";
import { Link } from "@/i18n/navigation";

type Props = { params: Promise<{ locale: string }> };

const SLOTS = ["category", "urgency", "district", "time"] as const;

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();

  const mark = (urgent = false) =>
    function Mark(chunks: React.ReactNode) {
      return (
        <mark
          className={
            urgent
              ? "box-decoration-clone rounded-[6px] bg-accent px-1.5 text-accent-foreground"
              : "box-decoration-clone bg-transparent text-primary underline decoration-primary/35 decoration-[3px] underline-offset-[7px]"
          }
        >
          {chunks}
        </mark>
      );
    };

  return (
    <>
      <FilmStory />

      {/* morning after: how one sentence becomes a match */}
      <section id="how" className="shell scroll-mt-24 py-20 sm:py-28">
        <h2 className="max-w-[20ch] text-3xl font-semibold sm:text-5xl">{t("example.title")}</h2>

        <p className="mt-10 max-w-[30ch] font-display text-2xl font-light leading-[1.6] sm:text-[2.25rem] sm:leading-[1.6]">
          {t.rich("example.sentence", {
            time: mark(),
            district: mark(),
            category: mark(),
            urgent: mark(true),
          })}
        </p>

        <dl className="mt-10 grid grid-cols-2 border-y border-border lg:grid-cols-4">
          {SLOTS.map((slot) => (
            <div key={slot} className="py-5 pr-4">
              <dt className="text-sm text-muted-foreground">{t(`request.${slot}`)}</dt>
              <dd className="mt-1 font-display text-lg font-semibold">
                {t(`example.values.${slot}`)}
              </dd>
            </div>
          ))}
        </dl>

        <ol className="mt-14 grid gap-10 md:grid-cols-3">
          {(["s1", "s2", "s3"] as const).map((key, i) => (
            <li key={key} className="flex gap-4">
              <span className="font-display text-3xl font-light text-primary" aria-hidden>
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-semibold">{t(`how.${key}.title`)}</h3>
                <p className="mt-2 text-muted-foreground">{t(`how.${key}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-muted/60">
        <div className="shell grid gap-10 py-20 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="text-3xl font-semibold sm:text-4xl">{t("trust.title")}</h2>
          <dl>
            {(["explain", "local", "urgent", "langs"] as const).map((key) => (
              <div
                key={key}
                className="grid gap-1 border-t border-border py-6 sm:grid-cols-[14rem_1fr] sm:gap-6"
              >
                <dt className="font-display text-base font-semibold">
                  {t(`trust.items.${key}.title`)}
                </dt>
                <dd className="text-muted-foreground">{t(`trust.items.${key}.text`)}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* closing credits: the open role is yours */}
      <section className="bg-forest-deep text-[#f4f7f5]">
        <Ridge className="h-20 w-full rotate-180 sm:h-32" far="#e4ebe699" near="#e4ebe6" />
        <div className="shell pb-24 pt-12 text-center">
          <h2 className="text-3xl font-semibold sm:text-5xl">{t("cast.title")}</h2>
          <dl className="credits mx-auto mt-12 max-w-xl grid-cols-2! gap-y-4! text-left text-lg">
            {(["asks", "drives", "carries", "setsUp", "translates"] as const).map((key) => (
              <div key={key} className="contents">
                <dt className="text-base!">{t(`cast.${key}.role`)}</dt>
                <dd>{t(`cast.${key}.name`)}</dd>
              </div>
            ))}
            <div className="contents">
              <dt className="text-base!">{t("cast.next.role")}</dt>
              <dd>
                <span className="inline-block border-b-2 border-dashed border-accent pb-1 font-display text-xl text-[#f0b762]">
                  {t("cast.next.name")}
                </span>
              </dd>
            </div>
          </dl>
          <div className="mt-14 flex flex-wrap justify-center gap-3">
            <Link href="/volunteer" className="btn btn-light min-h-12 px-6 text-base">
              {t("cast.join")}
            </Link>
            <Link href="/request" className="btn btn-outline-light min-h-12 px-6 text-base">
              {t("hero.ctaPrimary")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
