import {motion} from "framer-motion";
import {Link} from "react-router-dom";
import {useTranslation} from "react-i18next";
import {ArrowRight, Download, ScrollText, Sigma} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card.tsx";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/shared/components/ui/tooltip.tsx";
import {cn} from "@/shared/lib/utils.ts";
import {fadeInUp} from "@/shared/lib/motion.ts";
import {LECTURE_REGISTRY, getLectureText} from "@/features/docs/lectureRegistry.ts";
import {LAB_REGISTRY, getLabText} from "@/features/docs/labs/labRegistry.ts";
import {completeGuideLocale} from "@/features/docs/lectureContent.ts";
import {usePageMeta, SITE_URL} from "@/shared/hooks/usePageMeta.ts";

const staggerContainer = {
  animate: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

export function DocsIndexPage() {
  const {t, i18n} = useTranslation();
  const visibleLectures = LECTURE_REGISTRY.filter((lecture) => lecture.visible);
  const visibleLabs = LAB_REGISTRY.filter((lab) => lab.visible);
  const writtenLectures = visibleLectures.filter((lecture) => lecture.openable);
  const hasWrittenLecture = writtenLectures.length > 0;
  const guideLocale = completeGuideLocale(i18n.language, writtenLectures.map((lecture) => lecture.slug));

  usePageMeta(
    "Guide — tt",
    "A hands-on introduction to typed lambda calculus, taught alongside the app — lectures, a " +
    "typing/evaluation rule reference, and the full grammar and symbol glossary.",
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "tt Type Theory Lectures",
      itemListElement: visibleLectures
        .filter((lecture) => lecture.openable)
        .map((lecture, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: getLectureText(lecture, i18n.language).title,
          url: `${SITE_URL}/docs/${lecture.slug}`,
        })),
    },
  );

  return (
    <div className="space-y-10">
      <motion.div initial="initial" animate="animate" variants={fadeInUp} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold mb-3">{t("docsIndex.title")}</h1>
          <p className="text-muted-foreground max-w-2xl leading-relaxed">
            {t("docsIndex.description")}
          </p>
        </div>
        {hasWrittenLecture && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <a
                  href={`/lectures-pdf/${guideLocale}/complete-guide.pdf`}
                  download
                  className="print:hidden shrink-0 self-start inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <Download className="h-4 w-4"/>
                  {t("docsIndex.downloadComplete")}
                </a>
              </TooltipTrigger>
              <TooltipContent side="bottom">{t("docsIndex.downloadCompleteTooltip")}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </motion.div>

      <motion.section
        initial="initial"
        animate="animate"
        variants={staggerContainer}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">
          {t("docsIndex.lecturesHeading")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {visibleLectures.map((lecture, index) => (
            <OverviewCard
              key={lecture.slug}
              index={index}
              text={getLectureText(lecture, i18n.language)}
              to={lecture.openable ? `/docs/${lecture.slug}` : undefined}
            />
          ))}
        </div>
      </motion.section>

      {visibleLabs.length > 0 && (
        <motion.section
          initial="initial"
          animate="animate"
          variants={staggerContainer}
        >
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">
            {t("docsIndex.labsHeading")}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {visibleLabs.map((lab, index) => (
              <OverviewCard
                key={lab.slug}
                index={index}
                text={getLabText(lab, i18n.language)}
                to={lab.openable ? `/docs/labs/${lab.slug}` : undefined}
              />
            ))}
          </div>
        </motion.section>
      )}

      <motion.section
        initial="initial"
        animate="animate"
        variants={staggerContainer}
      >
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground mb-4">
          {t("docsIndex.referenceHeading")}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <motion.div variants={fadeInUp}>
            <Link to="/docs/rules">
              <Card className="h-full shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <CardContent className="pt-6 flex items-start gap-4">
                  <div className="p-2.5 rounded-xl bg-muted shrink-0">
                    <ScrollText className="h-5 w-5 text-primary"/>
                  </div>
                  <div>
                    <p className="font-semibold mb-1">{t("docsIndex.rulesCardTitle")}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("docsIndex.rulesCardDescription")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>

          <motion.div variants={fadeInUp}>
            <Link to="/docs/grammar">
              <Card className="h-full shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200">
                <CardContent className="pt-6 flex items-start gap-4">
                  <div className="p-2.5 rounded-xl bg-muted shrink-0">
                    <Sigma className="h-5 w-5 text-primary"/>
                  </div>
                  <div>
                    <p className="font-semibold mb-1">{t("docsIndex.grammarCardTitle")}</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("docsIndex.grammarCardDescription")}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
}

function OverviewCard({index, text, to}: {index: number; text: {title: string; summary: string}; to?: string}) {
  const {t} = useTranslation();
  const card = (
    <Card
      className={cn(
        "h-full shadow-sm transition-all duration-200",
        to ? "hover:shadow-md hover:-translate-y-0.5" : "opacity-60 cursor-default",
      )}
    >
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CardTitle className="text-lg leading-snug">
            <span className="text-muted-foreground/60 tabular-nums mr-2">
              {String(index + 1).padStart(2, "0")}
            </span>
            {text.title}
          </CardTitle>
          {to ? (
            <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0 mt-1"/>
          ) : (
            <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground shrink-0 mt-1.5 rounded-full border px-2 py-0.5">
              {t("docsIndex.comingSoon")}
            </span>
          )}
        </div>
        <CardDescription className="leading-relaxed">
          {text.summary}
        </CardDescription>
      </CardHeader>
    </Card>
  );

  return (
    <motion.div variants={fadeInUp}>
      {to ? <Link to={to}>{card}</Link> : card}
    </motion.div>
  );
}
