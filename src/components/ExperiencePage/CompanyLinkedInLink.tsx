"use client";

import { FaLinkedin } from "react-icons/fa";

interface CompanyLinkedInLinkProps {
  company: string;
  linkedin?: string;
  className?: string;
}

export default function CompanyLinkedInLink({
  company,
  linkedin,
  className = "",
}: CompanyLinkedInLinkProps) {
  const linkedinUrl = linkedin?.trim();

  if (!linkedinUrl) return null;

  return (
    <a
      href={linkedinUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${company} on LinkedIn (opens in a new tab)`}
      title={`View ${company} company profile on LinkedIn`}
      className={`group/linkedin relative z-20 inline-flex flex-shrink-0 cursor-pointer items-center gap-1 rounded-sm text-[10px] font-bold uppercase tracking-wider text-neutral-500 transition-colors duration-200 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:text-neutral-400 dark:hover:text-white dark:focus-visible:ring-white dark:focus-visible:ring-offset-neutral-900 ${className}`}
    >
      <FaLinkedin
        className="text-[13px] text-[#0A66C2] transition-transform duration-200 group-hover/linkedin:scale-110"
        aria-hidden="true"
      />
      <span className="transition-colors duration-200 group-hover/linkedin:underline group-hover/linkedin:underline-offset-2">
        Company Profile
      </span>
    </a>
  );
}
