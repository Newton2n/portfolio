"use client";

import { useEffect, type ReactNode } from "react";
import Image from "next/image";
import { IoMdClose } from "react-icons/io";

import CompanyLinkedInLink from "./CompanyLinkedInLink";
import type { Experience } from "./experienceData";

interface ExperienceModalProps {
  experience: Experience;
  onClose: () => void;
}

const getInitials = (value: string) =>
  value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

const SectionTitle = ({ children }: { children: ReactNode }) => (
  <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-900 dark:text-white">
    {children}
  </h4>
);

const BulletList = ({ items }: { items: string[] }) => (
  <ul className="space-y-2.5 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
    {items.map((item, index) => (
      <li key={index} className="flex gap-3">
        <span
          aria-hidden="true"
          className="mt-2 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-neutral-900 dark:bg-white"
        />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

export default function ExperienceModal({
  experience,
  onClose,
}: ExperienceModalProps) {
  // Close on Escape and lock background scrolling while the modal is open.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const initials = getInitials(experience.company);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 cursor-pointer bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
        aria-hidden="true"
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="experience-modal-title"
        className="relative z-10 w-full max-w-2xl overflow-y-auto rounded-xl border border-neutral-200 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] dark:border-neutral-800 dark:bg-black sm:p-8"
      >
        {/* Close Button */}
        <div className="sticky top-0 z-10 -mx-1 mb-4 flex justify-end bg-white/90 pb-2 backdrop-blur-sm dark:bg-black/90">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close experience details"
            autoFocus
            className="flex cursor-pointer items-center justify-center rounded-full bg-neutral-100 p-2 text-neutral-500 transition-colors hover:text-black dark:bg-neutral-900 dark:hover:text-white"
          >
            <IoMdClose className="text-2xl" aria-hidden="true" />
          </button>
        </div>

        {/* Header */}
        <div className="mb-4 flex items-start gap-4">
          {experience.logo ? (
            <Image
              src={experience.logo}
              alt={`${experience.company} logo`}
              width={56}
              height={56}
              className="h-14 w-14 flex-shrink-0 rounded-lg border border-neutral-200 bg-neutral-50 object-contain p-2 dark:border-neutral-800 dark:bg-neutral-900"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50 text-sm font-black tracking-tight text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-white"
            >
              {initials || "--"}
            </div>
          )}

          <div className="min-w-0">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
              {experience.company} · {experience.employmentType}
            </p>

            <h2
              id="experience-modal-title"
              className="text-2xl font-black leading-tight tracking-tight text-neutral-900 dark:text-white sm:text-3xl"
            >
              {experience.jobTitle}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold text-neutral-500 dark:text-neutral-400">
              <span>{experience.duration}</span>
              <span aria-hidden="true">·</span>
              <span>{experience.location}</span>

              {experience.status === "current" && (
                <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500"
                  />
                  Currently Working
                </span>
              )}
            </div>

            <CompanyLinkedInLink
              company={experience.company}
              linkedin={experience.linkedin}
              className="mt-2"
            />
          </div>
        </div>

        <div className="mt-6 space-y-4 border-y border-neutral-100 py-5 dark:border-neutral-900">
          <div>
            <SectionTitle>Role Summary</SectionTitle>
            <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {experience.summary}
            </p>
          </div>

          <div>
            <SectionTitle>Technologies</SectionTitle>
            <div className="flex flex-wrap gap-2">
              {experience.technologies.map((technology) => (
                <span
                  key={technology}
                  className="rounded bg-neutral-100 px-2 py-0.5 font-mono text-[10px] text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300"
                >
                  {technology}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <SectionTitle>Responsibilities</SectionTitle>
          <BulletList items={experience.responsibilities} />
        </div>
      </div>
    </div>
  );
}
