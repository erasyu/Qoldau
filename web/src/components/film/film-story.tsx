"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Ridge } from "@/components/ridge";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SCENES, SHOTS, type FilmState } from "./timeline";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const FilmCanvas = dynamic(() => import("./film-canvas"), { ssr: false });

const REDUCED = "(prefers-reduced-motion: reduce)";

function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(REDUCED);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** null while server rendering, then whether WebGL 2 is usable. */
let webglSupport: boolean | null = null;
function useWebGL() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      if (webglSupport === null) {
        const gl = document.createElement("canvas").getContext("webgl2");
        webglSupport = Boolean(gl);
        gl?.getExtension("WEBGL_lose_context")?.loseContext();
      }
      return webglSupport;
    },
    () => null,
  );
}

class CanvasBoundary extends Component<
  { children: ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function FilmStory() {
  const t = useTranslations("film");
  const hero = useTranslations("hero");
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const film = useRef<FilmState>({ f: 0 });
  const still = useReducedMotion();
  const webgl = useWebGL();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [shot, setShot] = useState(0);
  const onReady = useCallback(() => setReady(true), []);
  const show3d = webgl === true && !failed;

  // stop rendering once the film has scrolled away
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setPlaying(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      const scenes = gsap.utils.toArray<HTMLElement>("[data-scene]", root.current);
      const progress = scenes.map(() => 0);

      const apply = () => {
        const f = progress.reduce((sum, p) => sum + p, 0);
        film.current.f = f;
        film.current.invalidate?.();
        const i = Math.min(Math.floor(f), SHOTS.length - 2);
        const mix = gsap.parseEase("power1.inOut")(f - i);
        stage.current?.style.setProperty(
          "--sky-top",
          gsap.utils.interpolate(SHOTS[i].skyTop, SHOTS[i + 1].skyTop, mix),
        );
        stage.current?.style.setProperty(
          "--sky-low",
          gsap.utils.interpolate(SHOTS[i].skyLow, SHOTS[i + 1].skyLow, mix),
        );
        setShot(Math.round(f));
      };

      scenes.forEach((scene, index) => {
        ScrollTrigger.create({
          trigger: scene,
          start: "top bottom",
          end: "top 12%",
          onUpdate: (self) => {
            progress[index] = self.progress;
            apply();
          },
          onRefresh: (self) => {
            progress[index] = self.progress;
            apply();
          },
        });
      });

      // credits arrive line by line, like film titles
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        scenes.forEach((scene) => {
          gsap.from(scene.querySelectorAll("[data-line]"), {
            autoAlpha: 0,
            y: 28,
            duration: 0.6,
            ease: "power3.out",
            stagger: 0.09,
            scrollTrigger: {
              trigger: scene,
              start: "top 55%",
              toggleActions: "play none none reverse",
            },
          });
        });
        gsap.to("[data-hero]", {
          yPercent: -14,
          autoAlpha: 0,
          ease: "none",
          scrollTrigger: {
            trigger: "[data-hero-frame]",
            start: "top top",
            end: "bottom 35%",
            scrub: true,
          },
        });
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="film" aria-label={t("label")}>
      <div ref={stage} className="film-stage" data-shot={shot}>
        {/* poster under the canvas: first paint, loading and no-WebGL fallback */}
        <Ridge
          className="absolute inset-x-0 bottom-0 h-[46%] w-full"
          far="#7fa89655"
          near="#1d5a4566"
        />
        {show3d && (
          <div className="film-canvas" data-ready={ready} aria-hidden="true">
            <CanvasBoundary onFail={() => setFailed(true)}>
              <FilmCanvas film={film} still={still} playing={playing} onReady={onReady} />
            </CanvasBoundary>
          </div>
        )}
        <div className="film-scrim" />
        {show3d && !ready && (
          <p
            role="status"
            className={cn(
              "absolute bottom-5 right-5 text-xs font-semibold",
              shot === 4 ? "text-white/80" : "text-muted-foreground",
            )}
          >
            {t("loading")}
          </p>
        )}
        {shot > 0 && (
          <ol
            aria-hidden="true"
            className={cn(
              "absolute bottom-8 right-8 hidden gap-6 font-display text-sm md:flex",
              shot === 4 ? "text-white" : "text-forest-deep",
            )}
          >
            {SCENES.map((scene, i) => (
              <li
                key={scene.key}
                className={cn(
                  "border-t-2 pt-2 transition-opacity duration-300",
                  shot === i + 1 ? "border-accent opacity-100" : "border-current opacity-45",
                )}
              >
                {scene.time}
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="film-track">
        <div data-hero-frame className="flex h-svh min-h-[600px] items-start md:items-center">
          <div data-hero className="shell pt-[calc(var(--header-h)+24px)] md:max-w-[84rem] md:pt-0">
            <h1 className="max-w-[44rem]">
              <span className="animate-rise block text-[clamp(3.25rem,11vw,9rem)] font-bold leading-[0.95] tracking-[-0.04em] text-primary">
                {hero("brand")}
              </span>
              <span className="animate-rise animate-rise-delay-1 mt-4 block max-w-[20ch] text-[clamp(1.5rem,3.2vw,2.5rem)] font-semibold leading-[1.15] text-forest-deep">
                {hero("headline")}
              </span>
            </h1>
            <p className="animate-rise animate-rise-delay-2 mt-4 max-w-[34rem] text-base font-medium text-forest-deep sm:text-lg">
              {hero("sub")}
            </p>
            <div className="animate-rise animate-rise-delay-3 mt-7 flex flex-wrap gap-3">
              <Link href="/request" className="btn btn-primary min-h-12 px-6 text-base">
                {hero("ctaPrimary")}
              </Link>
              <Link href="/volunteer" className="btn btn-ghost min-h-12 bg-background/70 px-6 text-base">
                {hero("ctaSecondary")}
              </Link>
            </div>
            <a
              href="#clinic"
              className="animate-rise animate-rise-delay-3 mt-8 hidden items-center gap-2 text-sm font-bold text-forest-deep md:inline-flex"
            >
              <ChevronDown className="size-4" aria-hidden />
              {t("scroll")}
            </a>
          </div>
        </div>

        {SCENES.map((scene, i) => {
          const night = i === SCENES.length - 1;
          return (
            <article
              key={scene.key}
              id={scene.key}
              data-scene
              className={cn(i === SCENES.length - 1 ? "h-[160svh]" : "h-[175svh]")}
            >
              <div className="sticky top-0 flex h-svh items-end pb-6 md:items-center md:pb-0">
                <div className="shell md:max-w-[84rem]">
                  <div
                    className={cn(
                      "md:max-w-[26rem]",
                      night ? "text-[#f4f7f5]" : "text-forest-deep",
                    )}
                  >
                    <p data-line className="font-display text-3xl font-light tabular-nums md:text-5xl">
                      <time>{scene.time}</time>
                    </p>
                    <h2 data-line className="mt-2 text-[1.6rem] font-semibold md:mt-4 md:text-4xl">
                      {t(`scenes.${scene.key}.title`)}
                    </h2>
                    <blockquote
                      data-line
                      className="mt-3 border-l-2 border-accent pl-4 text-[15px] font-medium md:mt-5 md:text-lg"
                    >
                      {t(`scenes.${scene.key}.quote`)}
                    </blockquote>
                    <dl className="credits mt-4 text-sm md:mt-7 md:text-base">
                      {(["need", "district", "helper"] as const).map((row) => (
                        <div key={row} className="contents">
                          <dt data-line>{t(`roles.${row}`)}</dt>
                          <dd data-line>{t(`scenes.${scene.key}.${row}`)}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
