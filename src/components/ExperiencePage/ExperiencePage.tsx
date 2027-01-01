"use client";

import { useCallback, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

import CompanyLinkedInLink from "./CompanyLinkedInLink";
import ExperienceModal from "./ExperienceModal";
import {
  currentExperiences,
  previousExperiences,
  type Experience,
} from "./experienceData";

const getInitials = (value: string) =>
  value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const cardShell =
  "group relative flex w-full min-h-[312px] flex-col rounded-lg border border-neutral-200 bg-white p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-neutral-900 hover:shadow-lg dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-white";

const brandIcon =
  "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-[10px] font-black tracking-tight text-neutral-900 dark:border-neutral-800 dark:bg-neutral-950 dark:text-white";

const techBadge =
  "whitespace-nowrap rounded bg-neutral-100 px-2 py-0.5 font-mono text-[10px] text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300";

const Reveal = ({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.3, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const columnAccents = {
  previous: {
    bar: "bg-neutral-300 dark:bg-neutral-700",
    dot: "bg-neutral-300 dark:bg-neutral-700",
    pulse: false,
  },
  current: {
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    pulse: true,
  },
} as const;

interface BoardColumnProps {
  title: string;
  count: number;
  accent: keyof typeof columnAccents;
  delay: number;
  single?: boolean;
  children: ReactNode;
}

const BoardColumn = ({
  title,
  count,
  accent,
  delay,
  single = false,
  children,
}: BoardColumnProps) => {
  const shouldReduceMotion = useReducedMotion();
  const styles = columnAccents[accent];

  return (
    <motion.div
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.4, delay }}
      className={
        single
          ? "flex w-full max-w-[560px]"
          : "flex w-[85vw] max-w-[340px] flex-shrink-0 snap-start sm:w-[340px] lg:w-auto lg:max-w-none lg:min-w-0 lg:flex-1"
      }
    >
      <div className="flex w-full flex-col rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-800 dark:bg-neutral-950/70 sm:p-4">
        {/* Column Header */}
        <header className="px-1 pb-4">
          <span
            aria-hidden="true"
            className={`mb-4 block h-1 w-10 rounded-full ${styles.bar}`}
          />

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className={`h-2 w-2 flex-shrink-0 rounded-full ${styles.dot} ${
                  styles.pulse ? "animate-pulse" : ""
                }`}
              />

              <h2 className="text-[11px] font-bold uppercase leading-tight tracking-[0.16em] text-neutral-900 dark:text-white">
                {title}
              </h2>
            </div>

            <span className="inline-flex h-6 min-w-6 flex-shrink-0 items-center justify-center rounded-full border border-neutral-200 bg-white px-2 text-[10px] font-bold text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900">
              {count}
            </span>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4">{children}</div>
      </div>
    </motion.div>
  );
};

const Connector = () => (
  <div
    aria-hidden="true"
    className="hidden w-6 flex-shrink-0 items-start justify-center pt-12 lg:flex"
  >
    <span className="relative block h-px w-6 bg-neutral-200 dark:bg-neutral-800">
      <span className="absolute -right-0.5 -top-[2.5px] block h-1.5 w-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
    </span>
  </div>
);

const ExperienceCard = ({
  experience,
  index,
  onSelect,
}: {
  experience: Experience;
  index: number;
  onSelect: (experience: Experience) => void;
}) => {
  const visibleTech = experience.technologies.slice(0, 3);
  const remainingTech = experience.technologies.length - visibleTech.length;
  const isCurrent = experience.status === "current";
  const previewItems = experience.responsibilities.slice(0, 2);

  return (
    <Reveal delay={0.08 + index * 0.04}>
      <article className={cardShell}>
        {/* Opens the detail modal without nesting interactive elements. */}
        <button
          type="button"
          onClick={() => onSelect(experience)}
          aria-haspopup="dialog"
          aria-label={`Open details for ${experience.jobTitle} at ${experience.company}`}
          className="absolute inset-0 z-10 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 dark:focus-visible:ring-white"
        />

        {/* Company Logo + Name */}
        <div className="mb-3 flex min-w-0 items-center gap-2.5">
          <span className="relative block flex-shrink-0">
            {experience.logo ? (
              <Image
                src={experience.logo}
                alt={`${experience.company} logo`}
                width={36}
                height={36}
                className="h-9 w-9 rounded-lg border border-neutral-200 bg-neutral-50 object-contain p-1 dark:border-neutral-800 dark:bg-neutral-950"
              />
            ) : (
              <span aria-hidden="true" className={brandIcon}>
                {getInitials(experience.company) || "--"}
              </span>
            )}

            {isCurrent && (
              <span
                aria-hidden="true"
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500 dark:border-neutral-900"
              />
            )}
          </span>

          <span className="min-w-0 truncate text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            {experience.company}
          </span>

          <CompanyLinkedInLink
            company={experience.company}
            linkedin={experience.linkedin}
            className="ml-auto"
          />
        </div>

        <h3 className="mb-1 min-h-[2.75rem] line-clamp-2 text-base font-bold leading-snug text-neutral-900 dark:text-white">
          {experience.jobTitle}
        </h3>

        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-neutral-500">
          {experience.employmentType} · {experience.location}
        </p>

        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
          {experience.duration}
        </p>

        <p className="mb-4 min-h-[2.5rem] line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
          {experience.summary}
        </p>

        <div className="mb-4 flex flex-nowrap gap-1.5 overflow-hidden">
          {visibleTech.map((technology) => (
            <span key={technology} className={techBadge}>
              {technology}
            </span>
          ))}

          {remainingTech > 0 && (
            <span className={techBadge}>+{remainingTech}</span>
          )}
        </div>

        {/* Key responsibilities preview */}
        <div className="mb-4 space-y-1.5 border-t border-neutral-100 pt-3 dark:border-neutral-800">
          {previewItems.map((item, i) => (
            <p
              key={i}
              className="flex gap-2 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400"
            >
              <span
                aria-hidden="true"
                className="mt-1.5 h-1 w-1 flex-shrink-0 rounded-full bg-neutral-400 dark:bg-neutral-600"
              />
              <span className="line-clamp-1">{item}</span>
            </p>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:border-neutral-800">
          {isCurrent ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
              />
              Currently Working
            </span>
          ) : (
            <span>{experience.employmentType}</span>
          )}

          <span className="inline-flex items-center gap-1 transition-transform duration-300 group-hover:translate-x-0.5">
            Details <span aria-hidden="true">→</span>
          </span>
        </div>
      </article>
    </Reveal>
  );
};

const ExperiencePage = () => {
  const [selectedExperience, setSelectedExperience] =
    useState<Experience | null>(null);

  const closeModal = useCallback(() => setSelectedExperience(null), []);
  const activeRole = currentExperiences[0];
  const hasPreviousExperience = previousExperiences.length > 0;
  const hasCurrentExperience = currentExperiences.length > 0;
  const columnCount =
    Number(hasPreviousExperience) + Number(hasCurrentExperience);
  const isSingleColumn = columnCount === 1;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="w-full bg-white px-6 py-16 transition-colors duration-200 dark:bg-black md:px-12 md:py-24"
    >
      <div className="mx-auto max-w-5xl">
        {/* Page Header */}
        <header className="mb-12 md:mb-16">
          <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500">
            Career Journey
          </p>

          <h1
            id="experience-heading"
            className="mb-6 text-4xl font-black leading-none tracking-tight text-neutral-900 dark:text-white md:text-6xl"
          >
            Professional Experience
          </h1>

          <p className="max-w-2xl text-xl leading-relaxed text-neutral-600 dark:text-neutral-400">
            A clear overview of my professional experience and verified roles.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-neutral-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:border-neutral-800">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
              />
              {activeRole
                ? `Currently Working · ${activeRole.company}`
                : "Open to opportunities"}
            </span>
          </div>
        </header>

        {/* Board Hint */}
        {columnCount > 0 && (
          <div
            className={`mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between ${
              isSingleColumn ? "mx-auto max-w-[560px]" : ""
            }`}
          >
            <p className="text-xs font-medium text-neutral-500">
              Select an employment card to view the full role details and
              responsibilities.
            </p>

            {columnCount > 1 && (
              <p className="text-xs font-medium text-neutral-500 lg:hidden">
                Swipe horizontally to explore both columns{" "}
                <span aria-hidden="true">→</span>
              </p>
            )}
          </div>
        )}

        {/* Kanban Board */}
        {columnCount > 0 && (
          <div
            role="region"
            aria-label="Professional experience Kanban board"
            className={
              isSingleColumn
                ? "flex justify-center"
                : "-mx-6 snap-x snap-mandatory scroll-px-6 overflow-x-auto px-6 pb-4 [scrollbar-width:thin] [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-neutral-300 [&::-webkit-scrollbar-track]:bg-transparent dark:[&::-webkit-scrollbar-thumb]:bg-neutral-800 md:-mx-12 md:scroll-px-12 md:px-12 lg:mx-0 lg:scroll-px-0 lg:overflow-visible lg:px-0"
            }
          >
            <div
              className={
                isSingleColumn
                  ? "flex w-full justify-center"
                  : "flex min-w-max items-stretch gap-4 lg:min-w-0 lg:gap-0"
              }
            >
              {hasPreviousExperience && (
                <BoardColumn
                  title="Previous Experience"
                  count={previousExperiences.length}
                  accent="previous"
                  delay={0}
                  single={isSingleColumn}
                >
                  {previousExperiences.map((experience, index) => (
                    <ExperienceCard
                      key={experience.id}
                      experience={experience}
                      index={index}
                      onSelect={setSelectedExperience}
                    />
                  ))}
                </BoardColumn>
              )}

              {hasPreviousExperience && hasCurrentExperience && <Connector />}

              {hasCurrentExperience && (
                <BoardColumn
                  title="Current Experience"
                  count={currentExperiences.length}
                  accent="current"
                  delay={hasPreviousExperience ? 0.08 : 0}
                  single={isSingleColumn}
                >
                  {currentExperiences.map((experience, index) => (
                    <ExperienceCard
                      key={experience.id}
                      experience={experience}
                      index={index}
                      onSelect={setSelectedExperience}
                    />
                  ))}
                </BoardColumn>
              )}
            </div>
          </div>
        )}

        {/* Contact CTA */}
        <aside
          aria-labelledby="experience-cta-heading"
          className="mt-16 flex flex-col items-center justify-between gap-8 rounded-lg bg-neutral-900 p-10 text-white dark:bg-neutral-900 md:mt-20 md:flex-row"
        >
          <div className="max-w-lg">
            <h2
              id="experience-cta-heading"
              className="mb-2 text-2xl font-bold"
            >
              Open to new opportunities
            </h2>

            <p className="leading-relaxed text-neutral-400">
              I am currently open to new developer roles and collaborations.
              Send me a message or reach out directly through one of my contact
              channels.
            </p>
          </div>

          <Link
            href="/contact-me"
            className="whitespace-nowrap rounded bg-white px-8 py-4 font-bold text-black transition-colors hover:bg-neutral-200"
          >
            Get in Touch
          </Link>
        </aside>
      </div>

      {/* Detail Modal */}
      {selectedExperience && (
        <ExperienceModal
          experience={selectedExperience}
          onClose={closeModal}
        />
      )}
    </section>
  );
};

export default ExperiencePage;
