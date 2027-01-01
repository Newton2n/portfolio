"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Github, Menu, Volume2, VolumeX, X } from "lucide-react";
import {
  PET_SOUND_CHANGE_EVENT,
  PET_SOUND_PREFERENCE_KEY,
} from "@/lib/pet-sound";

const tabs = [
  { label: "Home", href: "/", anchorId: "#home" },
  { label: "About", href: "/about", anchorId: "#about" },
  { label: "Skills", href: "/skills", anchorId: "#skills" },
  { label: "Experience", href: "/experience" },
  { label: "Projects", href: "/project", anchorId: "#projects" },
  { label: "Contact", href: "/contact-me", anchorId: "#contact" },
];

function updatePetSoundToggle(toggle: HTMLButtonElement | null, enabled: boolean) {
  if (!toggle) return;

  const label = enabled ? "Mute pet sounds" : "Unmute pet sounds";
  toggle.dataset.muted = String(!enabled);
  toggle.setAttribute("aria-label", label);
  toggle.setAttribute("aria-pressed", String(!enabled));
  toggle.title = label;
}

function PetSoundToggle() {
  const toggleRef = useRef<HTMLButtonElement>(null);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    let enabled = true;
    try {
      enabled = window.localStorage.getItem(PET_SOUND_PREFERENCE_KEY) !== "muted";
    } catch (error) {
      console.error("Could not read the pet sound preference.", error);
    }

    soundEnabledRef.current = enabled;
    updatePetSoundToggle(toggleRef.current, enabled);
  }, []);

  function toggleSound() {
    const enabled = !soundEnabledRef.current;
    soundEnabledRef.current = enabled;
    updatePetSoundToggle(toggleRef.current, enabled);

    try {
      window.localStorage.setItem(
        PET_SOUND_PREFERENCE_KEY,
        enabled ? "enabled" : "muted",
      );
    } catch (error) {
      console.error("Could not save the pet sound preference.", error);
    }

    window.dispatchEvent(
      new CustomEvent(PET_SOUND_CHANGE_EVENT, { detail: enabled }),
    );
  }

  return (
    <button
      ref={toggleRef}
      type="button"
      className="header-pet-sound-toggle p-1 transition-all duration-200 hover:scale-110 active:scale-95 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white cursor-pointer"
      data-muted="false"
      aria-label="Mute pet sounds"
      aria-pressed="false"
      title="Mute pet sounds"
      onClick={toggleSound}
    >
      <Volume2
        className="pet-sound-icon--enabled w-4 h-4"
        aria-hidden="true"
        focusable="false"
      />
      <VolumeX
        className="pet-sound-icon--muted w-4 h-4"
        aria-hidden="true"
        focusable="false"
      />
    </button>
  );
}

export default function Header() {
  const headerRef = useRef<HTMLElement | null>(null);
  const pathname = usePathname();
  const [spacerHeight, setSpacerHeight] = useState(0);
  const [activeSection, setActiveSection] = useState("#home");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [followers, setFollowers] = useState<number | null>(null);

  useEffect(() => {
    if (headerRef.current) setSpacerHeight(headerRef.current.offsetHeight);
  }, []);

  // Track active route based on pathname
  useEffect(() => {
    if (pathname === "/") {
      setActiveSection("/");
    } else {
      const matchingTab = tabs.find((tab) => tab.href === pathname);
      if (matchingTab) {
        setActiveSection(matchingTab.href);
      }
    }
  }, [pathname]);

  // Track scroll for active state on home page
  useEffect(() => {
    const handleScroll = () => {
      // Only update active section while on home page
      if (pathname === "/") {
        const scrollPosition = window.scrollY + 120;
        tabs.forEach((tab) => {
          if (!tab.anchorId) return;

          // Use anchor IDs for home page sections
          const element = document.querySelector(tab.anchorId);
          if (element instanceof HTMLElement) {
            if (
              element.offsetTop <= scrollPosition &&
              element.offsetTop + element.offsetHeight > scrollPosition
            ) {
              setActiveSection(tab.href);
            }
          }
        });
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  // Fetch GitHub Followers
  useEffect(() => {
    fetch("https://api.github.com/users/Newton2n")
      .then((res) => res.json())
      .then((data) => {
        if (data.followers) setFollowers(data.followers);
      })
      .catch((e) => console.error(e));
  }, []);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    anchorId?: string,
  ) => {
    e.preventDefault();

    // For home page, use anchor ID to scroll to section
    if (pathname === "/" && anchorId) {
      const element = document.querySelector(anchorId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
        setMobileMenuOpen(false);
        setActiveSection(href);
      }
    } else if (href === "/") {
      // Navigate to home
      window.location.href = href;
    } else {
      // For other pages, navigate normally
      window.location.href = href;
    }
  };

  return (
    <>
      <header
        ref={headerRef}
        className="fixed top-0 w-full z-50 bg-white/80 dark:bg-black/80 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 transition-all duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, "/", "#home")}
            className="text-sm font-black tracking-tighter"
          >
            NEWTON.DEV
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8">
            {tabs.map((tab) => (
              <a
                key={tab.href}
                href={tab.href}
                data-pet-perch="true"
                data-pet-perch-edge="bottom-left"
                onClick={(e) => handleNavClick(e, tab.href, tab.anchorId)}
                className={`text-[10px] lg:text-[11px] font-bold uppercase tracking-[0.2em] transition-all hover:text-neutral-900 dark:hover:text-white ${
                  activeSection === tab.href
                    ? "text-neutral-900 dark:text-white underline underline-offset-8"
                    : "text-neutral-500"
                }`}
              >
                {tab.label}
              </a>
            ))}
          </nav>

          {/* Right Actions - Fully Responsive */}
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href="https://github.com/Newton2n"
              target="_blank"
              className="flex items-center gap-1.5 text-[10px] font-bold text-neutral-500 hover:text-black dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <Github size={14} />
              <span>{followers ?? "GITHUB"}</span>
            </a>

            <div className="w-px h-4 bg-neutral-200 dark:bg-neutral-800" />
            <PetSoundToggle />
            <ThemeToggle />

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-16 left-0 w-full bg-white dark:bg-black border-b border-neutral-200 dark:border-neutral-800 p-6 flex flex-col gap-6 animate-in slide-in-from-top-4">
            {tabs.map((tab) => (
              <a
                key={tab.href}
                href={tab.href}
                data-pet-perch="true"
                data-pet-perch-edge="bottom-left"
                onClick={(e) => handleNavClick(e, tab.href, tab.anchorId)}
                className="text-2xl font-black uppercase tracking-tighter"
              >
                {tab.label}
              </a>
            ))}
          </div>
        )}
      </header>
      <div style={{ height: spacerHeight }} />
    </>
  );
}
