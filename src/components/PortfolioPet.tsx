"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  PET_SOUND_CHANGE_EVENT,
  PET_SOUND_PREFERENCE_KEY,
} from "@/lib/pet-sound";

/**
 * PortfolioPet
 *
 * A tiny wandering digital pet that lives in a fixed, click-through layer on
 * top of the portfolio. It explores empty space around the page, stays clear
 * of text/interactive elements, and shifts between three neutral off-white tones.
 *
 * Performance notes:
 * - Wandering and idle life use CSS; JS picks waypoints and coalesces scroll
 *   input into one animation-frame update of motion custom properties.
 * - No React state or continuous JavaScript animation loop.
 * - Timers and CSS animations pause while the tab is hidden.
 * - `prefers-reduced-motion: reduce` renders it as a stationary companion.
 */

const FORMS = ["cream", "stone", "chalk"] as const;

const REST_ACTS = ["look", "rest"] as const;

const INTERACTION_VOICES = [
  { phrase: "Hiiii! You're here!", audioSource: "greeting-hiiii.mp3" },
  { phrase: "Heyyy, what's up?", audioSource: "greeting-heyyy.mp3" },
  { phrase: "Hehe! Hello!", audioSource: "greeting-hehe.mp3" },
  { phrase: "Boop!", audioSource: "greeting-boop.mp3" },
  { phrase: "Catch me if you can!", audioSource: "idle-catch-me.mp3" },
] as const;

const DRAG_VOICES = [
  { phrase: "Wheeee! I'm falling!", audioSource: "falling-wheeee.mp3" },
  { phrase: "Whoa! So fast!", audioSource: "scroll-whoa.mp3" },
] as const;

const TRANSFORM_VARIANTS = [
  {
    id: "marshmallow",
    voice: INTERACTION_VOICES[2],
    bodyPath:
      "M32 7 C21 7 15 12 12 21 C5 23 5 34 11 38 C9 49 19 56 32 56 C45 56 55 49 53 38 C59 34 59 23 52 21 C49 12 43 7 32 7 Z",
  },
  {
    id: "strawberry",
    voice: INTERACTION_VOICES[0],
    bodyPath:
      "M32 10 C20 6 11 15 12 27 C13 39 22 49 32 57 C42 49 51 39 52 27 C53 15 44 6 32 10 Z",
  },
  {
    id: "cotton-candy",
    voice: INTERACTION_VOICES[1],
    bodyPath:
      "M32 8 C25 5 19 10 18 16 C10 14 6 21 10 27 C4 32 8 40 14 41 C12 50 21 55 27 52 C32 58 39 55 41 51 C50 55 56 48 52 41 C60 38 57 29 52 27 C57 19 50 13 43 16 C41 10 36 7 32 8 Z",
  },
  {
    id: "ghost",
    voice: DRAG_VOICES[0],
    bodyPath:
      "M32 7 C19 7 12 17 12 30 V53 L22 48 L32 54 L42 48 L52 53 V30 C52 17 45 7 32 7 Z",
  },
  {
    id: "baby-angel",
    voice: INTERACTION_VOICES[3],
    bodyPath:
      "M32 8 C19 8 12 17 12 30 V39 C12 49 20 55 32 55 C44 55 52 49 52 39 V30 C52 17 45 8 32 8 Z",
  },
  {
    id: "bubble",
    voice: DRAG_VOICES[1],
    bodyPath:
      "M32 8 C18 8 9 18 9 32 C9 46 19 56 32 56 C45 56 55 46 55 32 C55 18 46 8 32 8 Z",
  },
  {
    id: "chocolate",
    voice: INTERACTION_VOICES[4],
    bodyPath:
      "M14 13 Q14 9 18 10 L25 13 L31 8 L38 13 L46 10 Q51 10 51 15 V42 Q51 55 32 55 Q13 55 13 42 Z",
  },
  {
    id: "rainbow",
    voice: INTERACTION_VOICES[0],
    bodyPath:
      "M32 8 C19 8 12 17 12 30 V39 C12 49 20 55 32 55 C44 55 52 49 52 39 V30 C52 17 45 8 32 8 Z",
  },
  {
    id: "lavender",
    voice: INTERACTION_VOICES[2],
    bodyPath:
      "M32 8 C24 5 18 10 17 16 C9 14 5 22 10 28 C4 34 9 41 15 42 C14 50 22 55 29 52 C35 58 43 53 44 50 C52 53 57 46 53 40 C59 34 55 27 51 25 C54 18 47 12 41 16 C39 10 36 8 32 8 Z",
  },
  {
    id: "sleepy",
    voice: INTERACTION_VOICES[1],
    bodyPath:
      "M32 9 C20 9 12 18 12 30 V40 C12 49 20 55 32 55 C44 55 52 49 52 40 V30 C52 18 44 9 32 9 Z",
  },
  {
    id: "golden-star",
    voice: INTERACTION_VOICES[3],
    bodyPath:
      "M32 5 L39 18 L53 19 L44 30 L48 45 L34 41 L22 53 L20 38 L8 31 L21 24 L22 10 Z",
  },
  {
    id: "heart",
    voice: INTERACTION_VOICES[4],
    bodyPath:
      "M32 54 C27 50 10 38 10 24 C10 11 26 6 32 19 C38 6 54 11 54 24 C54 38 37 50 32 54 Z",
  },
] as const;

const PET_VOICE_VOLUME = 0.7; // 70% of full volume, so it is audible but not startling or annoying.

// Different easing per axis bends the straight line into a soft curve.
const X_EASINGS = [
  "cubic-bezier(0.42, 0, 0.58, 1)",
  "cubic-bezier(0.45, 0.05, 0.55, 0.95)",
  "cubic-bezier(0.33, 0, 0.67, 1)",
] as const;

const Y_EASINGS = [
  "cubic-bezier(0.4, 0, 0.6, 1)",
  "cubic-bezier(0.35, 0.05, 0.65, 0.95)",
  "cubic-bezier(0.45, 0, 0.55, 1)",
] as const;

const OBSTACLE_SELECTOR = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "a",
  "button",
  "input",
  "textarea",
  "select",
  "label",
  "img",
  "svg",
  "header",
  "nav",
  "footer",
  "figure",
  "blockquote",
  "li",
  "table",
  "[role='button']",
  "[role='dialog']",
  "[role='navigation']",
  "[role='alert']",
  "[role='menu']",
].join(",");

type Rect = { l: number; t: number; r: number; b: number };
type Point = { x: number; y: number };
type PetMotion = "walk" | "fly" | "descend" | "idle";
type PetBehavior =
  | "idle"
  | "walking"
  | "flying"
  | "descending"
  | "noticing-bench"
  | "approaching-bench"
  | "noticing-perch"
  | "approaching-perch"
  | "hanging"
  | "climbing"
  | "perched"
  | "sitting"
  | "sleeping"
  | "waking-up";
type RestSpot = { target: Point; distance: number };
type PerchSpot = {
  element: HTMLElement;
  target: Point;
  distance: number;
  edge: "top" | "bottom";
  side: "left" | "right";
  clickable: boolean;
};
type Bounds = {
  vw: number;
  vh: number;
  edge: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function getPetBounds(size: number): Bounds {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const edge = size <= 34 ? 6 : 10;

  return {
    vw,
    vh,
    edge,
    minX: edge,
    maxX: Math.max(edge, vw - size - edge),
    minY: edge,
    maxY: Math.max(edge, vh - size - edge),
  };
}

/**
 * Collect viewport-space rectangles the pet should stay away from:
 * visible text, headings, links, buttons, media, navigation, etc.
 */
function collectObstacles(size: number): Rect[] {
  const pad = size <= 34 ? 6 : 9;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rects: Rect[] = [];
  const seen = new Set<Element>();

  const add = (el: Element | null) => {
    if (!el || seen.has(el) || el.closest(".portfolio-pet")) return;
    seen.add(el);

    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    if (r.bottom < -pad || r.top > vh + pad || r.right < -pad || r.left > vw + pad) {
      return;
    }

    rects.push({
      l: r.left - pad,
      t: r.top - pad,
      r: r.right + pad,
      b: r.bottom + pad,
    });
  };

  document.querySelectorAll(OBSTACLE_SELECTOR).forEach((el) => add(el));

  // Catch standalone labels/badges whose text lives in plain divs or spans.
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const text = node.nodeValue;
    if (text && text.trim().length > 0) {
      const parent = node.parentElement;
      if (parent && !parent.closest("script,style,noscript,.portfolio-pet")) {
        add(parent);
      }
    }
    node = walker.nextNode();
  }

  return rects;
}

function hitsObstacle(x: number, y: number, size: number, obstacles: Rect[]) {
  const right = x + size;
  const bottom = y + size;

  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (x < o.r && right > o.l && y < o.b && bottom > o.t) return true;
  }
  return false;
}

/**
 * Pick a random safe destination, biased towards edges, corners and the
 * outer bands of the viewport so it explores the whole screen naturally.
 */
function findWaypoint(size: number, obstacles: Rect[], from: Point): Point | null {
  const b = getPetBounds(size);
  if (b.vw < size + b.edge * 2 || b.vh < size + b.edge * 2) return null;

  const spanX = b.maxX - b.minX;
  const spanY = b.maxY - b.minY;
  const fromCenterX = from.x + size / 2;
  const fromCenterY = from.y + size / 2;
  const candidates: Array<Point & { dist: number }> = [];

  const tryAdd = (x: number, y: number) => {
    const cx = clamp(x, b.minX, b.maxX);
    const cy = clamp(y, b.minY, b.maxY);
    if (hitsObstacle(cx, cy, size, obstacles)) return;

    candidates.push({
      x: cx,
      y: cy,
      dist: Math.hypot(cx + size / 2 - fromCenterX, cy + size / 2 - fromCenterY),
    });
  };

  // Corners first, so the pet regularly visits them when they are free.
  tryAdd(b.minX, b.minY);
  tryAdd(b.maxX, b.minY);
  tryAdd(b.minX, b.maxY);
  tryAdd(b.maxX, b.maxY);

  for (let i = 0; i < 68; i++) {
    const mode = Math.random();

    if (mode < 0.4) {
      // Anywhere in the viewport (empty spaces)
      tryAdd(b.minX + Math.random() * spanX, b.minY + Math.random() * spanY);
    } else if (mode < 0.84) {
      // Edge-biased points, sometimes snapped to a corner
      const side = Math.floor(Math.random() * 4);
      if (side === 0) tryAdd(b.minX + Math.random() * spanX, b.minY);
      else if (side === 1) tryAdd(b.minX + Math.random() * spanX, b.maxY);
      else if (side === 2) tryAdd(b.minX, b.minY + Math.random() * spanY);
      else tryAdd(b.maxX, b.minY + Math.random() * spanY);

      if (Math.random() < 0.4) {
        tryAdd(
          Math.random() < 0.5 ? b.minX : b.maxX,
          Math.random() < 0.5 ? b.minY : b.maxY,
        );
      }
    } else {
      // Outer bands, where page margins usually leave breathing room
      const bandX =
        Math.random() < 0.5
          ? b.minX + Math.random() * spanX * 0.18
          : b.maxX - Math.random() * spanX * 0.18;
      const bandY =
        Math.random() < 0.5
          ? b.minY + Math.random() * spanY * 0.18
          : b.maxY - Math.random() * spanY * 0.18;
      tryAdd(bandX, bandY);
    }
  }

  // Deterministic fallback grid if random sampling missed open space.
  if (candidates.length === 0) {
    const cols = 7;
    const rows = 9;
    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        tryAdd(b.minX + (spanX * i) / cols, b.minY + (spanY * j) / rows);
      }
    }
  }

  if (candidates.length === 0) return null;

  // Prefer real hops over tiny shuffles so the pet roams the screen.
  const minHop = Math.min(110, Math.hypot(b.vw, b.vh) * 0.1);
  let pool = candidates.filter((c) => c.dist > minHop);
  if (pool.length === 0) pool = candidates.filter((c) => c.dist > 24);
  if (pool.length === 0) pool = candidates;

  // Weighted random with a mild preference for farther spots.
  let total = 0;
  const weights = pool.map((c) => {
    const w = 0.4 + Math.min(c.dist, 900);
    total += w;
    return w;
  });

  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return { x: pool[i].x, y: pool[i].y };
  }

  const last = pool[pool.length - 1];
  return { x: last.x, y: last.y };
}

type TransformId = (typeof TRANSFORM_VARIANTS)[number]["id"];

function PetVariantDetails({ id }: { id: TransformId }) {
  switch (id) {
    case "marshmallow":
      return (
        <g className="pet-variant-detail" data-variant-detail={id}>
          <circle cx="18" cy="38" r="3" fill="#f3a5b8" />
          <circle cx="46" cy="38" r="3" fill="#f3a5b8" />
          <circle cx="26" cy="18" r="1" fill="#ffffff" />
          <circle cx="39" cy="17" r="1" fill="#ffffff" />
        </g>
      );
    case "strawberry":
      return (
        <g className="pet-variant-detail" data-variant-detail={id}>
          <path d="M21 13 Q26 6 32 12 Q38 5 43 13 L39 17 H25 Z" fill="#74ad70" />
          <path d="M20 27 l1 2 M43 27 l1 2 M25 43 l1 2 M39 43 l1 2" stroke="#ffe8a6" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "cotton-candy":
      return (
        <g className="pet-variant-detail" data-variant-detail={id} fill="none" strokeLinecap="round">
          <path d="M20 19 Q26 13 31 19 T42 19" stroke="#ffffff" strokeWidth="2" />
          <path d="M18 45 Q24 40 29 45 T40 45" stroke="#a9e3f2" strokeWidth="2" />
        </g>
      );
    case "ghost":
      return (
        <g className="pet-variant-detail" data-variant-detail={id} fill="#f6d989">
          <path d="M18 17 l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4z" />
          <path d="M47 40 l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2z" />
        </g>
      );
    case "baby-angel":
      return (
        <g className="pet-variant-detail" fill="#fffdf7" stroke="#e5d7ee" strokeWidth="1">
          <path d="M16 28 C7 19 5 30 12 38 Q17 42 21 36Z" />
          <path d="M48 28 C57 19 59 30 52 38 Q47 42 43 36Z" />
          <path d="M25 10 Q32 3 39 10" fill="none" stroke="#f4d276" strokeWidth="2" />
        </g>
      );
    case "bubble":
      return (
        <g className="pet-variant-detail" fill="none" stroke="#ffffff" strokeLinecap="round">
          <path d="M18 27 Q20 17 29 15" strokeWidth="2.5" />
          <circle cx="45" cy="38" r="2" fill="#ffffff" stroke="none" />
          <circle cx="20" cy="43" r="1.5" fill="#ffffff" stroke="none" />
        </g>
      );
    case "chocolate":
      return (
        <g className="pet-variant-detail" strokeLinecap="round">
          <path d="M19 18 l2 2 M43 17 l-2 2 M18 45 l2 1 M45 43 l-2 2" stroke="#f3c27b" strokeWidth="2" />
          <path d="M28 13 l1 1 M36 13 l-1 1" stroke="#fff0d6" strokeWidth="2" />
        </g>
      );
    case "rainbow":
      return (
        <g className="pet-variant-detail" fill="none" strokeWidth="2.2" strokeLinecap="round">
          <path d="M20 45 Q32 52 44 45" stroke="#f6a8b7" />
          <path d="M22 48 Q32 53 42 48" stroke="#f4d474" />
          <path d="M25 51 Q32 54 39 51" stroke="#8ac9aa" />
        </g>
      );
    case "lavender":
      return (
        <g className="pet-variant-detail" fill="#fff1a8">
          <path d="M17 25 l1.3 2.7 2.7 1.3-2.7 1.3-1.3 2.7-1.3-2.7-2.7-1.3 2.7-1.3z" />
          <path d="M47 25 l1.3 2.7 2.7 1.3-2.7 1.3-1.3 2.7-1.3-2.7-2.7-1.3 2.7-1.3z" />
          <circle cx="20" cy="43" r="1.2" />
          <circle cx="45" cy="43" r="1.2" />
        </g>
      );
    case "sleepy":
      return (
        <g className="pet-variant-detail" fill="none" stroke="#765861" strokeWidth="1.5" strokeLinecap="round">
          <path d="M20 30 Q24 33 28 30" />
          <path d="M36 30 Q40 33 44 30" />
          <path d="M31 39 Q32 40 33 39" />
        </g>
      );
    case "golden-star":
      return (
        <g className="pet-variant-detail" fill="#fff4b1">
          <path d="M14 24 l1.3 2.7 2.7 1.3-2.7 1.3-1.3 2.7-1.3-2.7-2.7-1.3 2.7-1.3z" />
          <path d="M49 32 l1.3 2.7 2.7 1.3-2.7 1.3-1.3 2.7-1.3-2.7-2.7-1.3 2.7-1.3z" />
        </g>
      );
    case "heart":
      return (
        <g className="pet-variant-detail">
          <circle cx="17" cy="37" r="2.7" fill="#f1849b" />
          <circle cx="47" cy="37" r="2.7" fill="#f1849b" />
          <path d="M32 44 C30 42 27 40 28 38 C29 36 31 37 32 39 C33 37 35 36 36 38 C37 40 34 42 32 44Z" fill="#ffcfda" />
        </g>
      );
  }
}

function PetForm() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      focusable="false"
    >
      <g className="pet-leg pet-leg--left">
        <path d="M25 47 Q26 50 24 52" className="pet-leg-shape" />
        <circle cx="24" cy="52" r="1.8" className="pet-knee" />
        <path d="M24 52 Q22.5 55 23.5 58" className="pet-leg-shape" />
      </g>
      <g className="pet-leg pet-leg--right">
        <path d="M39 47 Q38 50 40 52" className="pet-leg-shape" />
        <circle cx="40" cy="52" r="1.8" className="pet-knee" />
        <path d="M40 52 Q41.5 55 40.5 58" className="pet-leg-shape" />
      </g>
      <g className="pet-foot pet-foot--left">
        <ellipse cx="23" cy="59" rx="5" ry="2.7" className="pet-feet" />
      </g>
      <g className="pet-foot pet-foot--right">
        <ellipse cx="41" cy="59" rx="5" ry="2.7" className="pet-feet" />
      </g>

      <g className="pet-arm pet-arm--left">
        <path d="M18 33 Q13 34 12 38 Q12 40 14 42" className="pet-arm-shape" />
        <g className="pet-hand pet-hand--left">
          <circle cx="14" cy="42" r="3" className="pet-limb" />
          <path d="M12 41v1.5m2-2v2m2-1.5v1.5" className="pet-fingers" />
        </g>
      </g>
      <g className="pet-arm pet-arm--right">
        <path d="M46 33 Q51 34 52 38 Q52 40 50 42" className="pet-arm-shape" />
        <g className="pet-hand pet-hand--right">
          <circle cx="50" cy="42" r="3" className="pet-limb" />
          <path d="M48 41v1.5m2-2v2m2-1.5v1.5" className="pet-fingers" />
        </g>
      </g>

      <g className="pet-body-group">
        <path
          d="M21 31 Q17 36 18 46 Q19 56 32 57 Q45 56 46 46 Q47 36 43 31 Z"
          className="pet-body pet-body--base"
        />
        {TRANSFORM_VARIANTS.map(({ id, bodyPath }) => (
          <path
            key={id}
            d={bodyPath}
            className="pet-body pet-body--variant"
            data-variant-body={id}
          />
        ))}
        <ellipse cx="32" cy="47" rx="10" ry="5.5" className="pet-belly" />
      </g>

      <g className="pet-head">
        <path
          d="M32 7.5 C19.5 7.5 11.5 16 11.5 27.5 C11.5 38 20 42.5 32 42.5 C44 42.5 52.5 38 52.5 27.5 C52.5 16 44.5 7.5 32 7.5 Z"
          className="pet-body pet-head-shape"
        />
        {TRANSFORM_VARIANTS.map(({ id }) => (
          <PetVariantDetails id={id} key={id} />
        ))}
        <path
          d="M17 23 C19 17.5 23 14.5 28 13.5"
          className="pet-gloss"
          strokeLinecap="round"
        />
        <path d="M20 21 Q24 18.5 28 20" className="pet-eyebrow pet-eyebrow--left" />
        <path d="M36 20 Q40 18.5 44 21" className="pet-eyebrow pet-eyebrow--right" />
        <g className="pet-eyes pet-eyes--open">
          <g className="pet-eye--left">
            <ellipse cx="24" cy="28" rx="3.7" ry="4.6" className="pet-eye" />
            <g className="pet-pupil">
              <circle cx="24" cy="28" r="1.8" />
              <circle cx="23.4" cy="27.4" r="0.65" className="pet-pupil-glint" />
            </g>
            <circle cx="22.8" cy="26.4" r="1.1" className="pet-eye-sparkle" />
          </g>
          <g className="pet-eye--right">
            <ellipse cx="40" cy="28" rx="3.7" ry="4.6" className="pet-eye" />
            <g className="pet-pupil">
              <circle cx="40" cy="28" r="1.8" />
              <circle cx="39.4" cy="27.4" r="0.65" className="pet-pupil-glint" />
            </g>
            <circle cx="38.8" cy="26.4" r="1.1" className="pet-eye-sparkle" />
          </g>
        </g>
        <g className="pet-eyes pet-eyes--happy">
          <path d="M21 28.5 Q24 25.5 27 28.5" className="pet-smile" />
          <path d="M37 28.5 Q40 25.5 43 28.5" className="pet-smile" />
        </g>
        <path d="M29.5 36 Q32 38.5 34.5 36" className="pet-smile pet-mouth" />
        <path d="M29 35 Q32 34 35 35 Q35 40 32 40 Q29 40 29 35 Z" className="pet-mouth-open" />
        <path d="M29 38 Q32 35 35 38" className="pet-smile pet-mouth-sad" />
        <path d="M29 35 Q32 42 35 35 Q34 40 32 40 Q30 40 29 35 Z" className="pet-mouth-laugh" />
      </g>
    </svg>
  );
}

export default function PortfolioPet() {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const axisXRef = useRef<HTMLDivElement>(null);
  const axisYRef = useRef<HTMLDivElement>(null);
  const actorRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const dragAudioContextRef = useRef<AudioContext | null>(null);
  const lastInteractionVoiceAtRef = useRef(Number.NEGATIVE_INFINITY);
  const interactionVoiceIndexRef = useRef(0);
  const lastDragVoiceIndexRef = useRef(-1);
  const soundEnabledRef = useRef(true);

  useEffect(() => {
    let enabled = true;
    try {
      enabled = window.localStorage.getItem(PET_SOUND_PREFERENCE_KEY) !== "muted";
    } catch (error) {
      console.error("Could not read the pet sound preference.", error);
    }
    soundEnabledRef.current = enabled;

    const onSoundPreferenceChange = (event: Event) => {
      const nextEnabled = (event as CustomEvent<boolean>).detail;
      if (typeof nextEnabled !== "boolean") return;

      soundEnabledRef.current = nextEnabled;
      if (!nextEnabled) {
        audioRef.current?.pause();
        const context = dragAudioContextRef.current;
        dragAudioContextRef.current = null;
        if (context) {
          void context.close().catch((error: unknown) => {
            console.error("Could not close pet movement audio.", error);
          });
        }
      }
    };
    window.addEventListener(PET_SOUND_CHANGE_EVENT, onSoundPreferenceChange);
    return () =>
      window.removeEventListener(PET_SOUND_CHANGE_EVENT, onSoundPreferenceChange);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const axisX = axisXRef.current;
    const axisY = axisYRef.current;
    const actor = actorRef.current;
    if (!root || !axisX || !axisY || !actor) return;
    const bubble = root.querySelector<HTMLDivElement>(".pet-bubble");
    if (!bubble) return;
    const bubbleEl: HTMLDivElement = bubble;
    // Non-null aliases so the nested helpers keep the narrowed types.
    const rootEl: HTMLDivElement = root;
    const xEl: HTMLDivElement = axisX;
    const yEl: HTMLDivElement = axisY;
    const actorEl: HTMLButtonElement = actor;


    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = reducedQuery.matches;
    let tabHidden = document.hidden;
    let formIdx = 0;
    let pos: Point = { x: 0, y: 0 };
    let moving = false;
    let behaviorState: PetBehavior = "idle";
    let benchTarget: Point | undefined;
    let perchTarget: PerchSpot | undefined;
    const recentPerchTargets = new WeakMap<HTMLElement, number>();
    let restingAtBench = false;
    let attentionTarget: Point | undefined;
    let moveTimer: ReturnType<typeof setTimeout> | undefined;
    let formTimer: ReturnType<typeof setTimeout> | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let restSpotVisibilityTimer: ReturnType<typeof setTimeout> | undefined;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    let scrollFrame: number | undefined;
    let cursorFrame: number | undefined;
    let pendingScrollDirection: "up" | "down" = "down";
    let pendingScrollIntensity = 0;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let greetTimer: ReturnType<typeof setTimeout> | undefined;
    let voiceReactTimer: ReturnType<typeof setTimeout> | undefined;
    let voiceBubbleTimer: ReturnType<typeof setTimeout> | undefined;
    let dropTimer: ReturnType<typeof setTimeout> | undefined;
    let transformTimer: ReturnType<typeof setTimeout> | undefined;
    let transformReturnTimer: ReturnType<typeof setTimeout> | undefined;
    let cursorSurpriseTimer: ReturnType<typeof setTimeout> | undefined;
    let winkTimer: ReturnType<typeof setTimeout> | undefined;
    let winkEndTimer: ReturnType<typeof setTimeout> | undefined;
    let clickSuppressTimer: ReturnType<typeof setTimeout> | undefined;
    let greeting = false;
    let dragging = false;
    let lastDragVoiceAt = Number.NEGATIVE_INFINITY;
    let lastDragSoundAt = Number.NEGATIVE_INFINITY;
    let lastDragSoundPosition: Point | undefined;
    let dragSoundStep = 0;
    let lastTapAt = Number.NEGATIVE_INFINITY;
    let lastTapPosition: Point | undefined;
    let lastTransformIndex = -1;
    let lastTransformAt = Number.NEGATIVE_INFINITY;
    let movementFrame: number | undefined;
    let lastMovementPosition: Point | undefined;
    let lastMovementAt = 0;
    let lastPetMovementEventAt = Number.NEGATIVE_INFINITY;
    let movementVelocity: Point = { x: 0, y: 0 };
    let movementMode: PetMotion = "idle";
    let cursorPosition: Point | undefined;
    const eyePosition: Point = { x: 0, y: 0 };
    let lastCursorSample: { point: Point; at: number } | undefined;
    let cursorSpeed = 0;
    let cursorDirectionX = 0;
    let cursorWasClose = false;
    let suppressNextClick = false;
    let pointerSession:
      | {
          pointerId: number;
          startX: number;
          startY: number;
          offsetX: number;
          offsetY: number;
          interruptedRest: boolean;
        }
      | undefined;
    let hoverArmed = true;
    let lastPointerMoveAt = Number.NEGATIVE_INFINITY;
    let lastGreetEnd = 0;

    const petSize = () => xEl.offsetWidth || 36;
    const perchReach = () => petSize() * 0.22 + 2;

    function setBehavior(state: PetBehavior) {
      if (behaviorState === state && rootEl.dataset.behavior === state) return;
      behaviorState = state;
      rootEl.dataset.behavior = state;
    }

    function isRestingBehavior() {
      return (
        behaviorState === "noticing-bench" ||
        behaviorState === "approaching-bench" ||
        behaviorState === "noticing-perch" ||
        behaviorState === "approaching-perch" ||
        behaviorState === "hanging" ||
        behaviorState === "climbing" ||
        behaviorState === "perched" ||
        behaviorState === "sitting" ||
        behaviorState === "sleeping" ||
        behaviorState === "waking-up"
      );
    }

    function isPerchBehavior() {
      return (
        behaviorState === "noticing-perch" ||
        behaviorState === "approaching-perch" ||
        behaviorState === "hanging" ||
        behaviorState === "climbing" ||
        behaviorState === "perched" ||
        (behaviorState === "waking-up" &&
          rootEl.dataset.perching === "true")
      );
    }

    function clearScrollMotion() {
      if (scrollFrame !== undefined) {
        cancelAnimationFrame(scrollFrame);
        scrollFrame = undefined;
      }

      rootEl.removeAttribute("data-scroll-motion");
      rootEl.style.removeProperty("--scroll-duration");
      rootEl.style.removeProperty("--scroll-tilt");
      rootEl.style.removeProperty("--scroll-drift");
      rootEl.style.removeProperty("--scroll-bob");
      rootEl.style.removeProperty("--scroll-arm-left");
      rootEl.style.removeProperty("--scroll-arm-right");
      rootEl.style.removeProperty("--scroll-flap-left-from");
      rootEl.style.removeProperty("--scroll-flap-left-to");
      rootEl.style.removeProperty("--scroll-flap-right-from");
      rootEl.style.removeProperty("--scroll-flap-right-to");
      rootEl.style.removeProperty("--scroll-foot-from");
      rootEl.style.removeProperty("--scroll-foot-to");
      rootEl.style.removeProperty("--scroll-foot-angle-from");
      rootEl.style.removeProperty("--scroll-foot-angle-to");
    }

    function clearTimers() {
      if (moveTimer !== undefined) {
        clearTimeout(moveTimer);
        moveTimer = undefined;
      }
      if (formTimer !== undefined) {
        clearTimeout(formTimer);
        formTimer = undefined;
      }
      if (scrollTimer !== undefined) {
        clearTimeout(scrollTimer);
        scrollTimer = undefined;
      }
      if (voiceReactTimer !== undefined) {
        clearTimeout(voiceReactTimer);
        voiceReactTimer = undefined;
      }
      if (voiceBubbleTimer !== undefined) {
        clearTimeout(voiceBubbleTimer);
        voiceBubbleTimer = undefined;
      }
      rootEl.removeAttribute("data-voice-react");
      rootEl.removeAttribute("data-voice-bubble");
      clearScrollMotion();
    }

    function placeInstant(x: number, y: number) {
      xEl.style.transition = "none";
      yEl.style.transition = "none";
      xEl.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      yEl.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      // Flush so the new position is committed before transitions return.
      void xEl.offsetWidth;
      xEl.style.transition = "";
      yEl.style.transition = "";
    }

    function readTranslate(el: HTMLElement, axis: "x" | "y"): number {
      const t = getComputedStyle(el).transform;
      if (!t || t === "none") return 0;
      const m = t.match(/matrix(3d)?\((.+)\)/);
      if (!m) return 0;
      const parts = m[2].split(",").map(Number);
      const idx = m[1] ? (axis === "x" ? 12 : 13) : axis === "x" ? 4 : 5;
      return Number.isFinite(parts[idx]) ? parts[idx] : 0;
    }

    /**
     * Stop any in-flight glide exactly where the pet currently is, so it can
     * stand still and wave when someone greets it.
     */
    function freezePosition() {
      const cx = readTranslate(xEl, "x");
      const cy = readTranslate(yEl, "y");
      xEl.style.transition = "none";
      yEl.style.transition = "none";
      xEl.style.transform = `translate3d(${cx.toFixed(1)}px, 0, 0)`;
      yEl.style.transform = `translate3d(0, ${cy.toFixed(1)}px, 0)`;
      void xEl.offsetWidth;
      xEl.style.transition = "";
      yEl.style.transition = "";
      pos = { x: cx, y: cy };
    }

    function clearRestPose() {
      benchTarget = undefined;
      restingAtBench = false;
      attentionTarget = undefined;
      rootEl.removeAttribute("data-resting-on");
      rootEl.removeAttribute("data-bench-visible");
      rootEl.removeAttribute("data-sleeping");
    }

    function clearPerchPose() {
      perchTarget = undefined;
      attentionTarget = undefined;
      rootEl.removeAttribute("data-perching");
      rootEl.removeAttribute("data-perch-clickable");
      rootEl.removeAttribute("data-perch-edge");
      rootEl.removeAttribute("data-perch-pose");
      rootEl.removeAttribute("data-perch-side");
      rootEl.style.removeProperty("--perch-reach");
    }

    function interruptRestBehavior() {
      if (!isRestingBehavior()) return false;

      if (moveTimer !== undefined) {
        clearTimeout(moveTimer);
        moveTimer = undefined;
      }
      if (
        (behaviorState === "approaching-bench" ||
          behaviorState === "approaching-perch") &&
        moving
      ) {
        freezePosition();
        moving = false;
        rootEl.removeAttribute("data-moving");
      }
      clearRestPose();
      clearPerchPose();
      setBehavior("idle");
      return true;
    }

    /** Keep enough headroom above the pet for the speech bubble. */
    function ensureBubbleRoom() {
      const clearance = 30;
      if (pos.y >= clearance) return;
      const ny = clamp(clearance, 0, getPetBounds(petSize()).maxY);
      if (ny <= pos.y) return;
      pos = { x: pos.x, y: ny };
      yEl.style.transitionDuration = "260ms";
      yEl.style.transitionTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";
      yEl.style.transform = `translate3d(0, ${ny.toFixed(1)}px, 0)`;
    }

    function hideVoiceBubbleAfter(delay: number) {
      if (voiceBubbleTimer !== undefined) clearTimeout(voiceBubbleTimer);
      voiceBubbleTimer = setTimeout(() => {
        voiceBubbleTimer = undefined;
        rootEl.removeAttribute("data-voice-bubble");
      }, delay);
    }

    function showVoiceReaction(phrase: string) {
      if (voiceReactTimer !== undefined) clearTimeout(voiceReactTimer);
      rootEl.dataset.voiceReact = "true";
      voiceReactTimer = setTimeout(() => {
        voiceReactTimer = undefined;
        rootEl.removeAttribute("data-voice-react");
      }, 900);
      bubbleEl.textContent = phrase;
      rootEl.dataset.voiceBubble = "true";
      hideVoiceBubbleAfter(1800);
    }

    function playVoice(
      voice: (typeof INTERACTION_VOICES)[number] | (typeof DRAG_VOICES)[number],
      bypassCooldown = false,
    ) {
      const soundEnabled = soundEnabledRef.current;
      const now = performance.now();
      if (
        soundEnabled &&
        !bypassCooldown &&
        now - lastInteractionVoiceAtRef.current < 2000
      ) {
        return;
      }

      showVoiceReaction(voice.phrase);
      if (!soundEnabled) return;

      lastInteractionVoiceAtRef.current = now;
      try {
        let player = audioRef.current;
        if (!player) {
          player = new Audio();
          player.preload = "none";
          audioRef.current = player;
        }

        player.pause();
        player.onended = () => hideVoiceBubbleAfter(300);
        player.src = `/sounds/pet-voices/${voice.audioSource}`;
        try {
          player.currentTime = 0;
        } catch {
          // Ignore: some browsers refuse seeking before metadata is ready.
        }
        player.volume = PET_VOICE_VOLUME;
        const result = player.play();
        if (result && typeof result.catch === "function") {
          result.catch(() => {
            // Blocked audio leaves the visual reaction intact.
          });
        }
      } catch {
        // Audio is optional; never let it break the greeting animation.
      }

    }

    function playInteractionVoice() {
      if (
        soundEnabledRef.current &&
        performance.now() - lastInteractionVoiceAtRef.current < 2000
      ) {
        return;
      }

      const voice = INTERACTION_VOICES[interactionVoiceIndexRef.current];
      interactionVoiceIndexRef.current =
        (interactionVoiceIndexRef.current + 1) % INTERACTION_VOICES.length;
      playVoice(voice, true);
    }

    function playDragVoice() {
      let voiceIndex = Math.floor(Math.random() * DRAG_VOICES.length);
      if (DRAG_VOICES.length > 1 && voiceIndex === lastDragVoiceIndexRef.current) {
        voiceIndex = (voiceIndex + 1) % DRAG_VOICES.length;
      }
      lastDragVoiceIndexRef.current = voiceIndex;
      lastDragVoiceAt = performance.now();
      const voice = DRAG_VOICES[voiceIndex];
      playVoice(voice, true);
    }

    function playDragEffect(kind: "start" | "move" | "drop" | "transform") {
      if (!soundEnabledRef.current) return;

      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) return;

      try {
        const context =
          dragAudioContextRef.current ??
          new AudioContextConstructor();
        dragAudioContextRef.current = context;
        if (context.state === "suspended") {
          void context.resume().catch((error: unknown) => {
            console.error("Could not resume pet movement audio.", error);
          });
        }

        const notes =
          kind === "drop"
            ? [587.33, 440, 523.25]
            : kind === "transform"
              ? [523.25, 659.25, 783.99, 1046.5]
            : kind === "start"
              ? [783.99, 1046.5]
              : [659.25 + (dragSoundStep % 3) * 65, 987.77];
        const now = context.currentTime;
        notes.forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const volume = context.createGain();
          const startsAt =
            now +
            index *
              (kind === "drop" ? 0.09 : kind === "transform" ? 0.075 : 0.055);
          const duration =
            kind === "drop" ? 0.18 : kind === "transform" ? 0.2 : 0.13;

          oscillator.type = "sine";
          oscillator.frequency.setValueAtTime(frequency, startsAt);
          volume.gain.setValueAtTime(0.0001, startsAt);
          volume.gain.linearRampToValueAtTime(0.022, startsAt + 0.018);
          volume.gain.exponentialRampToValueAtTime(
            0.0001,
            startsAt + duration,
          );
          oscillator.connect(volume);
          volume.connect(context.destination);
          oscillator.onended = () => {
            oscillator.disconnect();
            volume.disconnect();
          };
          oscillator.start(startsAt);
          oscillator.stop(startsAt + duration);
        });
      } catch (error) {
        console.error("Could not play pet movement audio.", error);
      }
    }

    function maybePlayDragMovementEffects(x: number, y: number) {
      const now = performance.now();
      if (
        lastDragSoundPosition &&
        Math.hypot(
          x - lastDragSoundPosition.x,
          y - lastDragSoundPosition.y,
        ) >= 20 &&
        now - lastDragSoundAt >= 420
      ) {
        lastDragSoundPosition = { x, y };
        lastDragSoundAt = now;
        dragSoundStep += 1;
        playDragEffect("move");
      }

      if (now - lastDragVoiceAt >= 5000) playDragVoice();
    }

    function clearTransformTimers() {
      if (transformTimer !== undefined) {
        clearTimeout(transformTimer);
        transformTimer = undefined;
      }
      if (transformReturnTimer !== undefined) {
        clearTimeout(transformReturnTimer);
        transformReturnTimer = undefined;
      }
    }

    function transformPet() {
      if (tabHidden || dragging) return;

      interruptRestBehavior();
      let variantIndex = Math.floor(Math.random() * TRANSFORM_VARIANTS.length);
      if (variantIndex === lastTransformIndex) {
        variantIndex = (variantIndex + 1) % TRANSFORM_VARIANTS.length;
      }
      lastTransformIndex = variantIndex;
      const variant = TRANSFORM_VARIANTS[variantIndex];
      lastTransformAt = performance.now();

      clearTransformTimers();
      rootEl.removeAttribute("data-transform-returning");
      rootEl.removeAttribute("data-transform-pop");
      rootEl.dataset.transform = variant.id;
      void actorEl.offsetWidth;
      rootEl.dataset.transformPop = "true";

      playVoice(variant.voice, true);
      playDragEffect("transform");

      transformTimer = setTimeout(() => {
        transformTimer = undefined;
        rootEl.removeAttribute("data-transform-pop");
        rootEl.dataset.transformReturning = "true";
        transformReturnTimer = setTimeout(() => {
          transformReturnTimer = undefined;
          rootEl.removeAttribute("data-transform");
          rootEl.removeAttribute("data-transform-returning");
          if (
            !dragging &&
            !tabHidden &&
            !reduced &&
            !greeting &&
            !moving &&
            moveTimer === undefined
          ) {
            scheduleNextBehavior();
          }
        }, 500);
      }, 4500);
    }

    function clearGreetTimer() {
      if (greetTimer !== undefined) {
        clearTimeout(greetTimer);
        greetTimer = undefined;
      }
    }

    function stopGreeting() {
      clearGreetTimer();
      const wasGreeting = greeting;
      greeting = false;
      rootEl.removeAttribute("data-greeting");
      if (wasGreeting) lastGreetEnd = performance.now();
      return wasGreeting;
    }

    function greet() {
      if (tabHidden || dragging) return;

      playInteractionVoice();
      if (greeting) return;
      interruptRestBehavior();

      clearScrollMotion();
      if (scrollTimer !== undefined) {
        clearTimeout(scrollTimer);
        scrollTimer = undefined;
      }
      lastScrollY = window.scrollY;
      lastScrollTime = performance.now();

      greeting = true;
      if (moveTimer !== undefined) {
        clearTimeout(moveTimer);
        moveTimer = undefined;
      }
      if (moving) {
        freezePosition();
        moving = false;
      }
      ensureBubbleRoom();
      rootEl.dataset.act = "rest";
      rootEl.dataset.expr = "happy";
      rootEl.dataset.greeting = "true";

      clearGreetTimer();
      greetTimer = setTimeout(endGreet, 2000);
    }

    function endGreet() {
      greetTimer = undefined;
      if (!stopGreeting()) return;
      if (tabHidden) return;

      if (reduced) {
        setBehavior("idle");
        rootEl.dataset.act = "rest";
        rootEl.dataset.expr = "normal";
        return;
      }

      setBehavior("idle");
      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";
      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = setTimeout(nextMove, rand(850, 1400));
    }

    function resumeAfterDrag() {
      if (tabHidden || reduced) {
        setBehavior("idle");
        clearRestPose();
        rootEl.dataset.act = "rest";
        rootEl.dataset.expr = "normal";
        return;
      }

      moving = false;
      setBehavior("idle");
      clearRestPose();
      clearPerchPose();
      lastScrollY = window.scrollY;
      lastScrollTime = performance.now();
      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";
      moveTimer = setTimeout(nextMove, rand(900, 1500));
      scheduleFormChange();
    }

    function stopDrag() {
      if (!dragging) return;
      dragging = false;
      rootEl.removeAttribute("data-dragging");
      xEl.style.transition = "";
      yEl.style.transition = "";
      rootEl.dataset.expr = "normal";
      rootEl.dataset.dropBounce = "true";
      playDragVoice();
      playDragEffect("drop");

      if (dropTimer !== undefined) clearTimeout(dropTimer);
      dropTimer = setTimeout(() => {
        dropTimer = undefined;
        rootEl.removeAttribute("data-drop-bounce");
        resumeAfterDrag();
      }, 480);
    }

    function onActorPointerDown(e: PointerEvent) {
      if (
        tabHidden ||
        !e.isPrimary ||
        (e.pointerType === "mouse" && e.button !== 0) ||
        pointerSession
      ) {
        return;
      }

      const bounds = actorEl.getBoundingClientRect();
      pointerSession = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - bounds.left,
        offsetY: e.clientY - bounds.top,
        interruptedRest: interruptRestBehavior(),
      };
      actorEl.setPointerCapture(e.pointerId);
    }

    function onActorPointerMove(e: PointerEvent) {
      const session = pointerSession;
      if (!session || session.pointerId !== e.pointerId) return;

      if (!dragging) {
        if (Math.hypot(e.clientX - session.startX, e.clientY - session.startY) < 5) {
          return;
        }

        clearTimers();
        clearGreetTimer();
        stopGreeting();
        interruptRestBehavior();
        freezePosition();
        ensureBubbleRoom();
        movementVelocity = { x: 0, y: 0 };
        lastMovementPosition = { x: pos.x, y: pos.y };
        lastMovementAt = performance.now();
        session.offsetX = e.clientX - pos.x;
        session.offsetY = e.clientY - pos.y;
        dragging = true;
        setBehavior("idle");
        rootEl.dataset.dragging = "true";
        rootEl.dataset.expr = "happy";
        rootEl.dataset.act = "rest";
        xEl.style.transition = "none";
        yEl.style.transition = "none";
        lastDragSoundPosition = { x: pos.x, y: pos.y };
        lastDragSoundAt = performance.now();
        playDragVoice();
        playDragEffect("start");
      }

      e.preventDefault();
      const bounds = getPetBounds(petSize());
      pos = {
        x: clamp(e.clientX - session.offsetX, bounds.minX, bounds.maxX),
        y: clamp(e.clientY - session.offsetY, bounds.minY, bounds.maxY),
      };
      xEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, 0, 0)`;
      yEl.style.transform = `translate3d(0, ${pos.y.toFixed(1)}px, 0)`;
      rootEl.dataset.moving = "true";
      lastPetMovementEventAt = performance.now();
      scheduleMovementFrame();
      maybePlayDragMovementEffects(pos.x, pos.y);
    }

    function endPointerSession(e: PointerEvent, cancelled: boolean) {
      if (!pointerSession || pointerSession.pointerId !== e.pointerId) return;

      const wasDragging = dragging;
      const interruptedRest = pointerSession.interruptedRest;
      pointerSession = undefined;
      if (actorEl.hasPointerCapture(e.pointerId)) {
        actorEl.releasePointerCapture(e.pointerId);
      }

      if (wasDragging) {
        stopDrag();
        scheduleMovementFrame();
        if (!cancelled) {
          suppressNextClick = true;
          if (clickSuppressTimer !== undefined) clearTimeout(clickSuppressTimer);
          clickSuppressTimer = setTimeout(() => {
            clickSuppressTimer = undefined;
            suppressNextClick = false;
          }, 0);
        }
      } else if (interruptedRest) {
        scheduleNextBehavior();
      }
    }

    function onActorPointerUp(e: PointerEvent) {
      endPointerSession(e, false);
    }

    function onActorPointerCancel(e: PointerEvent) {
      endPointerSession(e, true);
    }

    function scheduleCursorReaction() {
      if (cursorFrame === undefined && !tabHidden && (attentionTarget || cursorPosition)) {
        cursorFrame = requestAnimationFrame(updateCursorReaction);
      }
    }

    function scheduleMovementFrame() {
      if (!tabHidden && movementFrame === undefined) {
        movementFrame = requestAnimationFrame(updateMovementAnimation);
      }
    }

    function updateMovementAnimation(timestamp: number) {
      movementFrame = undefined;
      if (tabHidden) return;

      const currentPosition = {
        x: readTranslate(xEl, "x"),
        y: readTranslate(yEl, "y"),
      };
      if (lastMovementPosition) {
        const elapsed = clamp(timestamp - lastMovementAt, 16, 100);
        const smoothing = 1 - Math.exp(-elapsed / 55);
        const rawVelocity = {
          x: (currentPosition.x - lastMovementPosition.x) / elapsed,
          y: (currentPosition.y - lastMovementPosition.y) / elapsed,
        };
        movementVelocity.x +=
          (rawVelocity.x - movementVelocity.x) * smoothing;
        movementVelocity.y +=
          (rawVelocity.y - movementVelocity.y) * smoothing;
      }
      lastMovementPosition = currentPosition;
      lastMovementAt = timestamp;

      const { x: vx, y: vy } = movementVelocity;
      const speed = Math.hypot(vx, vy);
      let nextMode: PetMotion = "idle";
      if (speed >= 0.035) {
        if (Math.abs(vy) > Math.max(0.035, Math.abs(vx) * 0.45)) {
          nextMode = vy < 0 ? "fly" : "descend";
        } else if (Math.abs(vx) >= 0.035) {
          nextMode = "walk";
        }
      }

      if (movementMode !== nextMode) {
        movementMode = nextMode;
        if (nextMode === "idle") {
          rootEl.removeAttribute("data-motion");
          rootEl.removeAttribute("data-moving");
          rootEl.style.removeProperty("--motion-duration");
          rootEl.style.removeProperty("--motion-intensity");
          rootEl.style.removeProperty("--motion-lift");
          rootEl.style.removeProperty("--motion-drift");
          rootEl.style.removeProperty("--motion-tilt");
          rootEl.style.removeProperty("--wing-angle");
          rootEl.style.removeProperty("--wing-angle-right");
        } else {
          rootEl.dataset.motion = nextMode;
        }
      }

      if (!isRestingBehavior()) {
        setBehavior(
          nextMode === "walk"
            ? "walking"
            : nextMode === "fly"
              ? "flying"
              : nextMode === "descend"
                ? "descending"
                : "idle",
        );
      }

      if (nextMode !== "idle") {
        const intensity = clamp(speed / 0.55, 0.2, 1);
        const tilt =
          clamp(vx * 28, -10, 10) +
          (nextMode === "fly" ? -3 : nextMode === "descend" ? 2 : 0);
        rootEl.style.setProperty(
          "--motion-duration",
          `${clamp(520 - speed * 420, 190, 500).toFixed(0)}ms`,
        );
        rootEl.style.setProperty("--motion-intensity", intensity.toFixed(2));
        const lift =
          nextMode === "fly"
            ? -1 - intensity * 2
            : nextMode === "descend"
              ? 1
              : 0;
        rootEl.style.setProperty(
          "--motion-lift",
          `${lift.toFixed(1)}px`,
        );
        rootEl.style.setProperty(
          "--motion-drift",
          `${(lift * 0.55).toFixed(1)}px`,
        );
        rootEl.style.setProperty("--motion-tilt", `${tilt.toFixed(1)}deg`);
        rootEl.style.setProperty(
          "--wing-angle",
          `${48 + intensity * 24}deg`,
        );
        rootEl.style.setProperty(
          "--wing-angle-right",
          `${-48 - intensity * 24}deg`,
        );
        if (Math.abs(vx) > 0.025) {
          actorEl.style.setProperty("scale", vx < 0 ? "-1 1" : "1 1");
        }
      }

      if (
        moving ||
        timestamp - lastPetMovementEventAt < 140 ||
        speed > 0.018
      ) {
        scheduleMovementFrame();
      }
      else {
        movementVelocity = { x: 0, y: 0 };
        lastMovementPosition = undefined;
        rootEl.removeAttribute("data-moving");
      }
    }

    function resetMovementAnimation() {
      if (movementFrame !== undefined) {
        cancelAnimationFrame(movementFrame);
        movementFrame = undefined;
      }
      movementMode = "idle";
      movementVelocity = { x: 0, y: 0 };
      lastMovementPosition = undefined;
      rootEl.removeAttribute("data-motion");
      rootEl.style.removeProperty("--motion-duration");
      rootEl.style.removeProperty("--motion-intensity");
      rootEl.style.removeProperty("--motion-lift");
      rootEl.style.removeProperty("--motion-drift");
      rootEl.style.removeProperty("--motion-tilt");
      rootEl.style.removeProperty("--wing-angle");
      rootEl.style.removeProperty("--wing-angle-right");
    }

    function getBenchTarget(size: number, rect: DOMRect): Point {
      const bounds = getPetBounds(size);
      const seatY = rect.top + rect.height * 0.48;
      return {
        x: clamp(
          rect.left + rect.width / 2 - size / 2,
          bounds.minX,
          bounds.maxX,
        ),
        y: clamp(seatY - size + 2, bounds.minY, bounds.maxY),
      };
    }

    function getBenchElement() {
      return rootEl.querySelector<HTMLElement>('[data-rest-spot="bench"]');
    }

    function updateRestSpotVisibility() {
      const obstacles = collectObstacles(petSize());
      const bench = getBenchElement();
      if (!bench) return;

      const rect = bench.getBoundingClientRect();
      const obscured = obstacles.some(
          (obstacle) =>
            rect.left < obstacle.r &&
            rect.right > obstacle.l &&
            rect.top < obstacle.b &&
            rect.bottom > obstacle.t,
      );
      bench.toggleAttribute("data-obscured", obscured);
    }

    function findBenchSpot(): RestSpot | null {
      const size = petSize();
      const obstacles = collectObstacles(size);
      const bench = getBenchElement();
      if (!bench) return null;

      const rect = bench.getBoundingClientRect();
      const overlapsContent = obstacles.some(
          (obstacle) =>
            rect.left < obstacle.r &&
            rect.right > obstacle.l &&
            rect.top < obstacle.b &&
            rect.bottom > obstacle.t,
      );
      if (overlapsContent) return null;

      const target = getBenchTarget(size, rect);
      if (hitsObstacle(target.x, target.y, size, obstacles)) return null;

      return {
        target,
        distance: Math.hypot(target.x - pos.x, target.y - pos.y),
      };
    }

    function getPerchSpot(element: HTMLElement): PerchSpot | null {
      if (
        !element.isConnected ||
        element.closest('[aria-hidden="true"], [inert]') ||
        element.getClientRects().length === 0
      ) {
        return null;
      }

      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        Number(style.opacity) === 0 ||
        rect.width < petSize() * 0.85 ||
        rect.height < 8 ||
        rect.top < 0 ||
        rect.bottom > window.innerHeight ||
        rect.right < 0 ||
        rect.left > window.innerWidth
      ) {
        return null;
      }

      const hit = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      if (!hit || (hit !== element && !element.contains(hit))) return null;

      const edgeValue = element.dataset.petPerchEdge ?? "top-left";
      const edge = edgeValue.startsWith("bottom") ? "bottom" : "top";
      const side = edgeValue.endsWith("right") ? "right" : "left";
      const size = petSize();
      const bounds = getPetBounds(size);
      const target = {
        x: side === "left" ? rect.left - size - 2 : rect.right + 2,
        y:
          (edge === "bottom" ? rect.bottom : rect.top) -
          (size * 24) / 64,
      };
      if (
        target.x < bounds.minX ||
        target.x > bounds.maxX ||
        target.y < bounds.minY ||
        target.y > bounds.maxY
      ) {
        return null;
      }

      const clickable =
        element.dataset.petPerchClickable === "true" ||
        element.matches("a, button, input, select, textarea, [role='button']") ||
        element.querySelector(
          "a, button, input, select, textarea, [role='button']",
        ) !== null;

      return {
        element,
        target,
        distance: Math.hypot(target.x - pos.x, target.y - pos.y),
        edge,
        side,
        clickable,
      };
    }

    function findPerchSpot(): PerchSpot | null {
      const now = performance.now();
      const maxDistance = Math.hypot(window.innerWidth, window.innerHeight) * 0.8;
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('[data-pet-perch="true"]'),
      ).flatMap((element) => {
        const lastVisited = recentPerchTargets.get(element);
        if (lastVisited !== undefined && now - lastVisited < 24000) return [];
        const spot = getPerchSpot(element);
        return spot && spot.distance <= maxDistance ? [spot] : [];
      });

      return candidates.length ? pick(candidates) : null;
    }

    function getPerchedPosition(target: PerchSpot): Point {
      return {
        x: target.target.x,
        y: target.target.y - petSize() * 0.34,
      };
    }

    function updatePerchPosition(): boolean {
      if (!perchTarget) return false;

      const updated = getPerchSpot(perchTarget.element);
      if (!updated) return false;

      perchTarget = updated;
      rootEl.dataset.perchSide = updated.side;
      rootEl.style.setProperty(
        "--perch-reach",
        `${(updated.side === "left" ? 1 : -1) * perchReach()}px`,
      );

      if (behaviorState === "approaching-perch") {
        freezePosition();
        moveTo(updated.target);
      } else if (behaviorState !== "noticing-perch") {
        const restingOnPerch =
          behaviorState === "perched" ||
          (behaviorState === "waking-up" &&
            rootEl.dataset.perchPose === "climbing");
        pos = restingOnPerch ? getPerchedPosition(updated) : updated.target;
        xEl.style.transitionDuration = "220ms";
        yEl.style.transitionDuration = "220ms";
        xEl.style.transitionTimingFunction = "ease-out";
        yEl.style.transitionTimingFunction = "ease-out";
        xEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, 0, 0)`;
        yEl.style.transform = `translate3d(0, ${pos.y.toFixed(1)}px, 0)`;
      }
      return true;
    }

    function abandonPerch() {
      if (moveTimer !== undefined) {
        clearTimeout(moveTimer);
        moveTimer = undefined;
      }
      if (moving) {
        freezePosition();
        moving = false;
        rootEl.removeAttribute("data-moving");
      }
      clearPerchPose();
      setBehavior("idle");
      scheduleNextBehavior();
    }

    function scheduleNextBehavior() {
      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = undefined;
      if (reduced || tabHidden || dragging || greeting) return;

      moving = false;
      setBehavior("idle");
      moveTimer = setTimeout(() => {
        moveTimer = undefined;
        if (reduced || tabHidden || dragging || greeting) return;

        const perchSpot = findPerchSpot();
        if (perchSpot && Math.random() < 0.28) {
          perchTarget = perchSpot;
          recentPerchTargets.set(perchSpot.element, performance.now());
          const perchRect = perchSpot.element.getBoundingClientRect();
          attentionTarget = {
            x: perchRect.left + perchRect.width / 2,
            y: perchSpot.edge === "top" ? perchRect.top : perchRect.bottom,
          };
          rootEl.dataset.perchClickable = String(perchSpot.clickable);
          rootEl.dataset.perchEdge = perchSpot.edge;
          setBehavior("noticing-perch");
          rootEl.dataset.perchPose = "noticing";
          rootEl.dataset.act = "look";
          rootEl.dataset.expr = "curious";
          scheduleCursorReaction();
          moveTimer = setTimeout(() => {
            moveTimer = undefined;
            if (tabHidden || reduced || dragging || greeting) return;
            if (!updatePerchPosition() || !perchTarget) {
              clearPerchPose();
              setBehavior("idle");
              nextMove();
              return;
            }
            attentionTarget = undefined;
            rootEl.removeAttribute("data-perch-pose");
            setBehavior("approaching-perch");
            moveTo(perchTarget.target);
          }, rand(650, 1050));
          return;
        }

        const benchSpot = findBenchSpot();
        if (benchSpot && Math.random() < 0.48) {
          benchTarget = benchSpot.target;
          const bench = getBenchElement();
          const benchRect = bench?.getBoundingClientRect();
          attentionTarget = benchRect
            ? {
                x: benchRect.left + benchRect.width / 2,
                y: benchRect.top + benchRect.height * 0.35,
              }
            : benchSpot.target;
          rootEl.dataset.benchVisible = "true";
          setBehavior("noticing-bench");
          rootEl.dataset.act = "look";
          rootEl.dataset.expr = "normal";
          scheduleCursorReaction();
          moveTimer = setTimeout(() => {
            moveTimer = undefined;
            if (tabHidden || reduced || dragging || greeting) return;
            attentionTarget = undefined;
            setBehavior("approaching-bench");
            if (benchSpot.distance < 18) {
              onArrive();
            } else {
              moveTo(benchSpot.target);
            }
          }, rand(650, 1050));
        } else {
          nextMove();
        }
      }, rand(3000, 6000));
    }

    function beginSleeping() {
      if (tabHidden || reduced || dragging || behaviorState !== "sitting") return;

      setBehavior("sleeping");
      rootEl.dataset.sleeping = "true";
      rootEl.dataset.expr = "normal";
      moveTimer = setTimeout(beginWakingUp, rand(4500, 8000));
    }

    function beginWakingUp() {
      if (tabHidden || reduced || dragging) return;

      rootEl.removeAttribute("data-sleeping");
      setBehavior("waking-up");
      rootEl.dataset.act = "rest";
      rootEl.dataset.expr = "curious";
      moveTimer = setTimeout(() => {
        moveTimer = undefined;
        if (tabHidden || reduced || dragging) return;
        setBehavior("idle");
        nextMove();
      }, 900);
    }

    function startPerchArrival() {
      if (!perchTarget || tabHidden || reduced || dragging) {
        abandonPerch();
        return;
      }

      resetMovementAnimation();
      rootEl.dataset.perching = "true";
      rootEl.dataset.perchClickable = String(perchTarget.clickable);
      rootEl.dataset.perchEdge = perchTarget.edge;
      rootEl.dataset.perchSide = perchTarget.side;
      rootEl.style.setProperty(
        "--perch-reach",
        `${(perchTarget.side === "left" ? 1 : -1) * perchReach()}px`,
      );
      setBehavior("hanging");
      rootEl.dataset.perchPose =
        Math.random() < 0.34 ? "peek" : "hanging";
      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";

      moveTimer = setTimeout(() => {
        moveTimer = undefined;
        if (tabHidden || reduced || dragging) return;
        setBehavior("climbing");
        rootEl.dataset.perchPose = "climbing";
        rootEl.dataset.expr = "happy";
        moveTimer = setTimeout(() => {
          moveTimer = undefined;
          if (tabHidden || reduced || dragging) return;
          setBehavior("perched");
          rootEl.dataset.perchPose = "sitting";
          rootEl.dataset.expr = "happy";
          if (perchTarget) {
            pos = getPerchedPosition(perchTarget);
            xEl.style.transitionDuration = "360ms";
            yEl.style.transitionDuration = "360ms";
            xEl.style.transitionTimingFunction = "ease-out";
            yEl.style.transitionTimingFunction = "ease-out";
            xEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, 0, 0)`;
            yEl.style.transform = `translate3d(0, ${pos.y.toFixed(1)}px, 0)`;
          }
          moveTimer = setTimeout(leavePerch, rand(4500, 7500));
        }, 820);
      }, rand(550, 850));
    }

    function leavePerch() {
      moveTimer = undefined;
      if (tabHidden || reduced || dragging) return;

      setBehavior("waking-up");
      rootEl.dataset.perchPose = "climbing";
      rootEl.dataset.expr = "curious";
      moveTimer = setTimeout(() => {
        moveTimer = undefined;
        if (tabHidden || reduced || dragging) return;
        if (perchTarget) {
          pos = perchTarget.target;
          xEl.style.transitionDuration = "220ms";
          yEl.style.transitionDuration = "220ms";
          xEl.style.transform = `translate3d(${pos.x.toFixed(1)}px, 0, 0)`;
          yEl.style.transform = `translate3d(0, ${pos.y.toFixed(1)}px, 0)`;
        }
        clearPerchPose();
        setBehavior("idle");
        nextMove();
      }, 820);
    }

    function updateCursorReaction() {
      cursorFrame = undefined;
      const target = attentionTarget ?? cursorPosition;
      if (tabHidden || !target) return;

      const rect = actorEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const dx = target.x - centerX;
      const dy = target.y - centerY;
      const size = petSize();
      const eyeTargetX = clamp(dx / Math.max(1, rect.width / 2), -1, 1) * 2.1;
      const eyeTargetY = clamp(dy / Math.max(1, rect.height / 2), -1, 1) * 2.2;
      eyePosition.x += (eyeTargetX - eyePosition.x) * 0.28;
      eyePosition.y += (eyeTargetY - eyePosition.y) * 0.28;

      rootEl.style.setProperty("--eye-x", `${eyePosition.x.toFixed(2)}px`);
      rootEl.style.setProperty("--eye-y", `${eyePosition.y.toFixed(2)}px`);
      rootEl.style.setProperty(
        "--cursor-body-tilt",
        `${clamp((dx / Math.max(1, rect.width)) * 12, -6, 6).toFixed(1)}deg`,
      );
      rootEl.style.setProperty(
        "--cursor-body-lean",
        `${clamp((dy / Math.max(1, rect.height)) * 2, -1.5, 1.5).toFixed(1)}px`,
      );
      rootEl.style.setProperty(
        "--cursor-arm-left",
        `${cursorDirectionX * 14}deg`,
      );
      rootEl.style.setProperty(
        "--cursor-arm-right",
        `${cursorDirectionX * 14}deg`,
      );

      const distance = Math.hypot(dx, dy);
      const mood =
        distance < size * 1.55
          ? "near"
          : dy < -size * 0.3
            ? "above"
            : dy > size * 0.3
              ? "below"
              : dx < -size * 0.3
                ? "left"
                : dx > size * 0.3
                  ? "right"
                  : "idle";
      if (rootEl.dataset.cursorMood !== mood) {
        rootEl.dataset.cursorMood = mood;
      }

      if (
        moving ||
        Math.abs(eyeTargetX - eyePosition.x) > 0.04 ||
        Math.abs(eyeTargetY - eyePosition.y) > 0.04
      ) {
        scheduleCursorReaction();
      }
    }

    function scheduleWink() {
      if (winkTimer !== undefined) clearTimeout(winkTimer);
      winkTimer = setTimeout(() => {
        winkTimer = undefined;
        if (!tabHidden && !dragging && !greeting) {
          rootEl.dataset.wink = Math.random() < 0.5 ? "left" : "right";
          winkEndTimer = setTimeout(() => {
            winkEndTimer = undefined;
            rootEl.removeAttribute("data-wink");
          }, 260);
        }
        if (!tabHidden) scheduleWink();
      }, rand(6500, 11000));
    }

    function onActorEnter(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      if (dragging) return;
      if (!hoverArmed) return;
      if (greeting) return;
      if (performance.now() - lastGreetEnd < 900) return;
      hoverArmed = false;
      greet();
    }

    function onActorLeave(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      if (dragging) return;
      // Wandering under a stationary cursor should not retrigger greetings.
      hoverArmed = performance.now() - lastPointerMoveAt < 120;
    }

    function onPointerMove(e: PointerEvent) {
      const now = performance.now();
      if (e.pointerType !== "touch") lastPointerMoveAt = now;
      const point = { x: e.clientX, y: e.clientY };
      const deltaX = lastCursorSample ? point.x - lastCursorSample.point.x : 0;
      const deltaY = lastCursorSample ? point.y - lastCursorSample.point.y : 0;
      const elapsed = lastCursorSample
        ? Math.max(16, now - lastCursorSample.at)
        : 16;
      cursorSpeed = Math.hypot(deltaX, deltaY) / elapsed;
      cursorPosition = point;
      lastCursorSample = { point, at: now };
      scheduleCursorReaction();

      const rect = actorEl.getBoundingClientRect();
      const distance = Math.hypot(
        point.x - (rect.left + rect.width / 2),
        point.y - (rect.top + rect.height / 2),
      );
      if (
        distance < petSize() * 0.6 &&
        !cursorWasClose &&
        cursorSpeed > 0.25 &&
        !dragging &&
        !greeting &&
        !isRestingBehavior() &&
        !rootEl.hasAttribute("data-transform-pop")
      ) {
        rootEl.dataset.cursorSurprised = "true";
        if (cursorSurpriseTimer !== undefined) {
          clearTimeout(cursorSurpriseTimer);
        }
        cursorSurpriseTimer = setTimeout(() => {
          cursorSurpriseTimer = undefined;
          rootEl.removeAttribute("data-cursor-surprised");
        }, 700);
      }
      if (distance < petSize() * 1.35) {
        cursorWasClose = true;
      } else if (distance > petSize() * 1.8) {
        cursorWasClose = false;
      }

      if (Math.abs(deltaX) > 1.2) cursorDirectionX = Math.sign(deltaX);
    }

    function onActorClick(e: MouseEvent) {
      if (suppressNextClick) {
        suppressNextClick = false;
        if (clickSuppressTimer !== undefined) {
          clearTimeout(clickSuppressTimer);
          clickSuppressTimer = undefined;
        }
        return;
      }
      if (dragging) return;

      if (e.detail === 0) {
        greet();
        return;
      }

      const now = performance.now();
      const isDoubleTap =
        e.detail >= 2 ||
        (lastTapPosition !== undefined &&
          now - lastTapAt <= 360 &&
          Math.hypot(
            e.clientX - lastTapPosition.x,
            e.clientY - lastTapPosition.y,
          ) <= 36);
      if (isDoubleTap) {
        lastTapAt = Number.NEGATIVE_INFINITY;
        lastTapPosition = undefined;
        transformPet();
        return;
      }

      lastTapAt = now;
      lastTapPosition = { x: e.clientX, y: e.clientY };
      greet();
    }

    function onActorDoubleClick(e: MouseEvent) {
      e.preventDefault();
      lastTapAt = Number.NEGATIVE_INFINITY;
      lastTapPosition = undefined;
      if (performance.now() - lastTransformAt > 300) transformPet();
    }

    function moveTo(target: Point, quick = false) {
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      const dist = Math.hypot(dx, dy);

      if (behaviorState !== "approaching-bench") {
        clearRestPose();
      }
      let duration = quick
        ? clamp(dist / 0.45, 550, 1400)
        : Math.max(1500, clamp(dist / rand(95, 150), 1700, 6200));
      duration = Math.round(duration / 0.62);

      xEl.style.transitionDuration = `${duration}ms`;
      yEl.style.transitionDuration = `${duration}ms`;
      xEl.style.transitionTimingFunction = pick(X_EASINGS);
      yEl.style.transitionTimingFunction = pick(Y_EASINGS);

      rootEl.dataset.act = "rest";
      rootEl.dataset.expr = "normal";

      pos = { x: target.x, y: target.y };
      xEl.style.transform = `translate3d(${target.x.toFixed(1)}px, 0, 0)`;
      yEl.style.transform = `translate3d(0, ${target.y.toFixed(1)}px, 0)`;
      moving = true;
      rootEl.dataset.moving = "true";
      scheduleMovementFrame();
      scheduleCursorReaction();

      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = setTimeout(onArrive, duration + 80);
    }

    function onArrive() {
      if (reduced || tabHidden) return;
      moving = false;
      scheduleCursorReaction();

      if (behaviorState === "approaching-perch" && perchTarget) {
        startPerchArrival();
        return;
      }

      if (behaviorState === "approaching-bench" && benchTarget) {
        benchTarget = undefined;
        restingAtBench = true;
        resetMovementAnimation();
        rootEl.removeAttribute("data-moving");
        rootEl.dataset.restingOn = "bench";
        rootEl.dataset.benchVisible = "true";
        setBehavior("sitting");
        rootEl.dataset.act = "rest";
        rootEl.dataset.expr = "happy";
        const restAction = Math.random() < 0.38 ? beginSleeping : beginWakingUp;
        moveTimer = setTimeout(restAction, rand(5000, 9000));
        return;
      }

      setBehavior("idle");
      rootEl.removeAttribute("data-moving");
      const act = pick(REST_ACTS);
      rootEl.dataset.act = act;
      rootEl.dataset.expr =
        act === "look" ? "curious" : Math.random() < 0.35 ? "happy" : "normal";

      scheduleNextBehavior();
    }

    function nextMove() {
      if (reduced || tabHidden || dragging || greeting || isRestingBehavior()) return;

      const size = petSize();
      const obstacles = collectObstacles(size);
      const waypoint = findWaypoint(size, obstacles, pos);

      if (waypoint) {
        moveTo(waypoint);
      } else {
        // Nowhere safe right now: wait a moment and try again.
        if (moveTimer !== undefined) clearTimeout(moveTimer);
        moveTimer = setTimeout(nextMove, rand(1200, 2200));
      }
    }

    function ensureSafe(quick: boolean) {
      if (reduced || tabHidden || greeting || isRestingBehavior()) return;

      const size = petSize();
      const obstacles = collectObstacles(size);
      if (!hitsObstacle(pos.x, pos.y, size, obstacles)) return;

      const waypoint = findWaypoint(size, obstacles, pos);
      if (waypoint) moveTo(waypoint, quick);
    }

    function applyScrollMotion() {
      scrollFrame = undefined;
      if (reduced || tabHidden || greeting || isRestingBehavior()) return;

      const down = pendingScrollDirection === "down";
      const intensity = pendingScrollIntensity;
      const armAngle = down ? 18 + intensity * 16 : 56 + intensity * 22;
      const flap = (down ? 2 : 3) + intensity * (down ? 4 : 7);
      const footFlap = 1 + intensity * 5;

      rootEl.dataset.scrollMotion = pendingScrollDirection;
      rootEl.style.setProperty(
        "--scroll-duration",
        `${Math.round(720 - intensity * 360)}ms`,
      );
      rootEl.style.setProperty(
        "--scroll-tilt",
        `${(down ? 1 : -1) * (3 + intensity * 6)}deg`,
      );
      rootEl.style.setProperty(
        "--scroll-drift",
        `${(down ? 1 : -1) * (1.2 + intensity * 3.5)}px`,
      );
      rootEl.style.setProperty("--scroll-bob", `${1.5 + intensity * 3.5}px`);
      rootEl.style.setProperty("--scroll-arm-left", `${armAngle}deg`);
      rootEl.style.setProperty("--scroll-arm-right", `${-armAngle}deg`);
      rootEl.style.setProperty("--scroll-flap-left-from", `${-flap}deg`);
      rootEl.style.setProperty("--scroll-flap-left-to", `${flap}deg`);
      rootEl.style.setProperty("--scroll-flap-right-from", `${flap}deg`);
      rootEl.style.setProperty("--scroll-flap-right-to", `${-flap}deg`);
      rootEl.style.setProperty("--scroll-foot-from", "0px");
      rootEl.style.setProperty(
        "--scroll-foot-to",
        `${(down ? 1 : -1) * intensity * 2}px`,
      );
      rootEl.style.setProperty("--scroll-foot-angle-from", `${-footFlap}deg`);
      rootEl.style.setProperty("--scroll-foot-angle-to", `${footFlap}deg`);
    }

    function scheduleFormChange() {
      if (formTimer !== undefined) clearTimeout(formTimer);
      formTimer = setTimeout(() => {
        if (reduced || tabHidden) return;
        if (greeting) {
          scheduleFormChange();
          return;
        }

        let next = formIdx;
        while (next === formIdx) next = Math.floor(Math.random() * FORMS.length);
        formIdx = next;
        rootEl.dataset.form = FORMS[formIdx];
        if (!moving && !isRestingBehavior()) rootEl.dataset.expr = "curious";

        scheduleFormChange();
      }, rand(11000, 17000));
    }

    function start() {
      clearTimers();
      if (reduced || tabHidden) return;

      moving = false;
      clearRestPose();
      clearPerchPose();
      setBehavior("idle");
      lastScrollY = window.scrollY;
      lastScrollTime = performance.now();
      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";
      scheduleCursorReaction();
      scheduleWink();
      scheduleNextBehavior();
      scheduleFormChange();
    }

    function onScroll() {
      const now = performance.now();
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      const elapsed = Math.max(16, now - lastScrollTime);
      lastScrollY = currentY;
      lastScrollTime = now;

      if (
        deltaY !== 0 &&
        !reduced &&
        !tabHidden &&
        !greeting &&
        !dragging &&
        !isRestingBehavior()
      ) {
        pendingScrollDirection = deltaY > 0 ? "down" : "up";
        pendingScrollIntensity = clamp(
          Math.abs(deltaY) / elapsed / 1.8,
          0.14,
          1,
        );
        if (scrollFrame === undefined) {
          scrollFrame = requestAnimationFrame(applyScrollMotion);
        }
      }

      if (scrollTimer !== undefined) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        scrollTimer = undefined;
        clearScrollMotion();
        updateRestSpotVisibility();
        if (perchTarget && isPerchBehavior()) {
          if (!updatePerchPosition()) abandonPerch();
          return;
        }
        // Once scrolling settles, make sure content didn't slide under the pet.
        ensureSafe(true);
      }, 140);
    }

    function onResize() {
      if (resizeTimer !== undefined) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = undefined;
        updateRestSpotVisibility();

        const size = petSize();
        const b = getPetBounds(size);
        const nx = clamp(pos.x, b.minX, b.maxX);
        const ny = clamp(pos.y, b.minY, b.maxY);
        if (dragging) {
          pos = { x: nx, y: ny };
          xEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
          yEl.style.transform = `translate3d(0, ${ny.toFixed(1)}px, 0)`;
          scheduleMovementFrame();
          return;
        }
        if (behaviorState === "approaching-bench" && benchTarget) {
          const spot = getBenchElement();
          if (spot) {
            moveTo(getBenchTarget(size, spot.getBoundingClientRect()));
            return;
          }
        }
        if (
          (behaviorState === "sitting" ||
            behaviorState === "sleeping" ||
            behaviorState === "waking-up") &&
          restingAtBench
        ) {
          const spot = getBenchElement();
          if (spot) {
            const target = getBenchTarget(size, spot.getBoundingClientRect());
            pos = target;
            xEl.style.transitionDuration = "650ms";
            yEl.style.transitionDuration = "650ms";
            xEl.style.transitionTimingFunction = "ease-in-out";
            yEl.style.transitionTimingFunction = "ease-in-out";
            xEl.style.transform = `translate3d(${target.x.toFixed(1)}px, 0, 0)`;
            yEl.style.transform = `translate3d(0, ${target.y.toFixed(1)}px, 0)`;
          }
          return;
        }
        if (perchTarget && isPerchBehavior()) {
          if (!updatePerchPosition()) abandonPerch();
          return;
        }
        const moved = Math.abs(nx - pos.x) > 0.5 || Math.abs(ny - pos.y) > 0.5;

        if (moved) {
          pos = { x: nx, y: ny };

          if (reduced || tabHidden) {
            placeInstant(nx, ny);
          } else {
            xEl.style.transitionDuration = "450ms";
            yEl.style.transitionDuration = "450ms";
            xEl.style.transitionTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";
            yEl.style.transitionTimingFunction = "cubic-bezier(0.22, 1, 0.36, 1)";
            xEl.style.transform = `translate3d(${nx.toFixed(1)}px, 0, 0)`;
            yEl.style.transform = `translate3d(0, ${ny.toFixed(1)}px, 0)`;
            scheduleMovementFrame();

            if (moving) {
              if (moveTimer !== undefined) clearTimeout(moveTimer);
              moveTimer = setTimeout(onArrive, 520);
            }
          }
        }

        ensureSafe(true);
      }, 160);
    }

    function onVisibility() {
      tabHidden = document.hidden;

      if (tabHidden) {
        clearTransformTimers();
        resetMovementAnimation();
        rootEl.removeAttribute("data-transform");
        rootEl.removeAttribute("data-transform-pop");
        rootEl.removeAttribute("data-transform-returning");
        if (cursorFrame !== undefined) {
          cancelAnimationFrame(cursorFrame);
          cursorFrame = undefined;
        }
        if (cursorSurpriseTimer !== undefined) {
          clearTimeout(cursorSurpriseTimer);
          cursorSurpriseTimer = undefined;
        }
        if (winkTimer !== undefined) {
          clearTimeout(winkTimer);
          winkTimer = undefined;
        }
        if (winkEndTimer !== undefined) {
          clearTimeout(winkEndTimer);
          winkEndTimer = undefined;
        }
        rootEl.removeAttribute("data-cursor-surprised");
        rootEl.removeAttribute("data-wink");
        if (pointerSession) {
          if (actorEl.hasPointerCapture(pointerSession.pointerId)) {
            actorEl.releasePointerCapture(pointerSession.pointerId);
          }
          pointerSession = undefined;
        }
        dragging = false;
        rootEl.removeAttribute("data-dragging");
        rootEl.removeAttribute("data-drop-bounce");
        xEl.style.transition = "";
        yEl.style.transition = "";
        if (dropTimer !== undefined) {
          clearTimeout(dropTimer);
          dropTimer = undefined;
        }
        stopGreeting();
        hoverArmed = true;
        if (reduced) {
          rootEl.dataset.act = "rest";
          rootEl.dataset.expr = "normal";
        }
        if (audioRef.current) {
          try {
            audioRef.current.pause();
          } catch {
            // Ignore paused audio errors.
          }
        }
        if (dragAudioContextRef.current) {
          const context = dragAudioContextRef.current;
          dragAudioContextRef.current = null;
          void context.close().catch((error: unknown) => {
            console.error("Could not close pet movement audio.", error);
          });
        }
        clearTimers();
        rootEl.setAttribute("data-paused", "true");
      } else {
        rootEl.removeAttribute("data-paused");
        start();
      }
    }

    function onReducedChange() {
      reduced = reducedQuery.matches;

      if (reduced) {
        stopGreeting();
        clearTimers();
        moving = false;
        clearRestPose();
        clearPerchPose();
        setBehavior("idle");
        resetMovementAnimation();

        const size = petSize();
        const b = getPetBounds(size);
        pos = { x: clamp(pos.x, b.minX, b.maxX), y: clamp(pos.y, b.minY, b.maxY) };
        placeInstant(pos.x, pos.y);
        rootEl.dataset.act = "rest";
        rootEl.dataset.expr = "normal";
      } else {
        start();
      }
    }

    // --- Initial placement --------------------------------------------------
    formIdx = 0;
    greeting = false;
    hoverArmed = true;
    lastGreetEnd = 0;
    rootEl.dataset.form = FORMS[formIdx];
    rootEl.dataset.expr = "normal";
    rootEl.dataset.act = "rest";
    clearRestPose();
    clearPerchPose();
    setBehavior("idle");
    rootEl.removeAttribute("data-greeting");
    rootEl.removeAttribute("data-scroll-motion");
    rootEl.removeAttribute("data-paused");
    rootEl.removeAttribute("data-moving");

    const initialSize = petSize();
    const initialBounds = getPetBounds(initialSize);
    const initialObstacles = collectObstacles(initialSize);
    const startPoint =
      findWaypoint(initialSize, initialObstacles, {
        x: initialBounds.vw / 2,
        y: -initialBounds.vh,
      }) ?? { x: initialBounds.maxX, y: initialBounds.maxY };

    pos = { x: startPoint.x, y: startPoint.y };
    placeInstant(pos.x, pos.y);
    updateRestSpotVisibility();
    rootEl.setAttribute("data-ready", "true");
    restSpotVisibilityTimer = setTimeout(() => {
      restSpotVisibilityTimer = undefined;
      updateRestSpotVisibility();
    }, 350);

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reducedQuery.addEventListener("change", onReducedChange);
    actorEl.addEventListener("pointerenter", onActorEnter);
    actorEl.addEventListener("pointerleave", onActorLeave);
    actorEl.addEventListener("pointerdown", onActorPointerDown);
    actorEl.addEventListener("pointermove", onActorPointerMove);
    actorEl.addEventListener("pointerup", onActorPointerUp);
    actorEl.addEventListener("pointercancel", onActorPointerCancel);
    actorEl.addEventListener("click", onActorClick);
    actorEl.addEventListener("dblclick", onActorDoubleClick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    if (!reduced && !tabHidden) start();

    return () => {
      clearTimers();
      clearTransformTimers();
      resetMovementAnimation();
      clearGreetTimer();
      if (cursorFrame !== undefined) cancelAnimationFrame(cursorFrame);
      if (cursorSurpriseTimer !== undefined) clearTimeout(cursorSurpriseTimer);
      if (winkTimer !== undefined) clearTimeout(winkTimer);
      if (winkEndTimer !== undefined) clearTimeout(winkEndTimer);
      if (resizeTimer !== undefined) clearTimeout(resizeTimer);
      if (restSpotVisibilityTimer !== undefined) {
        clearTimeout(restSpotVisibilityTimer);
      }
      if (dropTimer !== undefined) clearTimeout(dropTimer);
      if (clickSuppressTimer !== undefined) clearTimeout(clickSuppressTimer);
      if (
        pointerSession &&
        actorEl.hasPointerCapture(pointerSession.pointerId)
      ) {
        actorEl.releasePointerCapture(pointerSession.pointerId);
      }
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedQuery.removeEventListener("change", onReducedChange);
      actorEl.removeEventListener("pointerenter", onActorEnter);
      actorEl.removeEventListener("pointerleave", onActorLeave);
      actorEl.removeEventListener("pointerdown", onActorPointerDown);
      actorEl.removeEventListener("pointermove", onActorPointerMove);
      actorEl.removeEventListener("pointerup", onActorPointerUp);
      actorEl.removeEventListener("pointercancel", onActorPointerCancel);
      actorEl.removeEventListener("click", onActorClick);
      actorEl.removeEventListener("dblclick", onActorDoubleClick);
      window.removeEventListener("pointermove", onPointerMove);
      rootEl.removeAttribute("data-greeting");
      rootEl.removeAttribute("data-dragging");
      rootEl.removeAttribute("data-moving");
      rootEl.removeAttribute("data-drop-bounce");
      rootEl.removeAttribute("data-transform");
      rootEl.removeAttribute("data-transform-pop");
      rootEl.removeAttribute("data-transform-returning");
      rootEl.removeAttribute("data-cursor-surprised");
      rootEl.removeAttribute("data-cursor-mood");
      rootEl.removeAttribute("data-wink");
      clearRestPose();
      clearPerchPose();
      setBehavior("idle");
      if (audioRef.current) {
        try {
          audioRef.current.pause();
          audioRef.current.removeAttribute("src");
          audioRef.current.load();
        } catch {
          // Ignore paused audio errors.
        }
      }
      if (dragAudioContextRef.current) {
        const context = dragAudioContextRef.current;
        dragAudioContextRef.current = null;
        void context.close().catch((error: unknown) => {
          console.error("Could not close pet movement audio.", error);
        });
      }
    };
  }, [pathname]);

  return (
    <div
      ref={rootRef}
      className="portfolio-pet"
      data-form="cream"
      data-expr="normal"
      data-act="rest"
      data-behavior="idle"
    >
      <div className="pet-rest-spots" aria-hidden="true">
        <div className="pet-rest-spot pet-rest-spot--bench" data-rest-spot="bench">
          <svg viewBox="0 0 64 48" focusable="false">
            <path
              className="pet-bench-seat"
              d="M10 19h44v6H10zM13 11h38v5H13z"
            />
            <path className="pet-bench-leg" d="M15 25l-2 16m36-16 2 16" />
            <path className="pet-bench-support" d="M18 16v9m28-9v9" />
          </svg>
        </div>
      </div>
      <div ref={axisXRef} className="pet-axis-x">
        <div ref={axisYRef} className="pet-axis-y">
          <div className="pet-shadow" />
          <div className="pet-bubble" aria-hidden="true">
            Hi!
          </div>
          <button
            ref={actorRef}
            type="button"
            className="pet-actor"
            aria-label="Say hi to the little digital pet; drag to move"
          >
            <span className="pet-transform-particles" aria-hidden="true">
              <span>✦</span>
              <span>♥</span>
              <span>✧</span>
              <span>✦</span>
            </span>
            <span className="pet-scroll-motion">
              <span className="pet-scroll-bob">
                {FORMS.map((form) => (
                  <span key={form} className={`pet-form pet-form--${form}`}>
                    <PetForm />
                  </span>
                ))}
              </span>
            </span>
            <span className="pet-sleep-symbols" aria-hidden="true">
              <span>Z</span>
              <span>z</span>
              <span>z</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
