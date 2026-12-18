import { JourneyFlower } from "@/components/art/scenes";
import { usePreferences } from "@/components/Preferences";

// Dictionary keys. Services are names from the clinic's own list.
const stages = [
  {
    title: "قبل الحمل",
    text: "ابدئي بكشف هادئ واسألي كل ما يشغلك، سواء كنت تخططين للحمل أو تتابعين صحتك.",
    services: ["كشف عادي", "كشف استشاري"],
  },
  {
    title: "أثناء الحمل",
    text: "زيارات متابعة وسونار وتحاليل، وبيانات متابعتك محفوظة في ملفك.",
    services: ["تحاليل متابعة حمل", "سونار 2D", "سونار 4D"],
  },
  {
    title: "يوم الولادة",
    text: "فريق يعرف ملفك، وغرفة إقامة، وحضانة إذا احتاجها مولودك.",
    services: ["ولادة طبيعية", "ولادة قيصرية", "حضانة يوم"],
  },
  {
    title: "بعد الولادة",
    text: "مراجعة لك بعد الولادة، ومتابعة للرضاعة، وطبيب تعرفينه للزيارة القادمة.",
    services: ["إقامة يوم بالقسم", "كشف عادي"],
  },
] as const;

/**
 * On wide screens one flower stays in view (position: sticky) and grows as the
 * four texts scroll past. On phones, and with reduced motion, every stage has
 * its own still flower.
 */
export function Journey() {
  const { t } = usePreferences();
  return (
    <section className="bg-panel">
      <div className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
        <h2 className="type-title max-w-2xl">{t("رحلة واحدة، وفريق واحد معك")}</h2>
        <div className="mt-12 grid gap-x-16 lg:motion-safe:grid-cols-2">
          <ol data-journey className="grid gap-16 lg:motion-safe:gap-0">
            {stages.map((stage, i) => (
              <li
                key={stage.title}
                className="grid items-center gap-6 sm:grid-cols-[1fr_2fr] sm:gap-12 lg:motion-safe:min-h-[80vh] lg:motion-safe:grid-cols-1"
              >
                <JourneyFlower
                  stage={i as 0 | 1 | 2 | 3}
                  className="mx-auto max-w-52 lg:motion-safe:hidden"
                />
                <div>
                  <h3 className="type-title">{t(stage.title)}</h3>
                  <p className="mt-4 max-w-md text-lg leading-relaxed lg:text-xl lg:leading-relaxed">
                    {t(stage.text)}
                  </p>
                  <p className="mt-5 font-semibold">
                    {stage.services.map((s) => t(s)).join(" · ")}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden lg:motion-safe:block">
            <div className="sticky top-0 grid h-screen place-items-center py-10">
              <JourneyFlower id="journey-flower" stage={3} className="max-h-[86vh]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
