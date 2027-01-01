"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * PortfolioPet
 *
 * A tiny wandering digital pet that lives in a fixed, click-through layer on
 * top of the portfolio. It explores empty space around the page, stays clear
 * of text/interactive elements, and shifts between three soft pastel colors.
 *
 * Performance notes:
 * - Wandering and idle life use CSS; JS picks waypoints and coalesces scroll
 *   input into one animation-frame update of motion custom properties.
 * - No React state or continuous JavaScript animation loop.
 * - Timers and CSS animations pause while the tab is hidden.
 * - `prefers-reduced-motion: reduce` renders it as a stationary companion.
 */

const FORMS = ["teal", "sky", "cream"] as const;

const MOVE_ACTS = ["walk", "float", "bounce"] as const;
const REST_ACTS = ["look", "rest"] as const;

const INTERACTION_VOICES = [
  { phrase: "Hiiii! You're here!", audioSource: "greeting-hiiii.mp3" },
  { phrase: "Heyyy, what's up?", audioSource: "greeting-heyyy.mp3" },
  { phrase: "Hehe! Hello!", audioSource: "greeting-hehe.mp3" },
  { phrase: "Boop!", audioSource: "greeting-boop.mp3" },
  { phrase: "Catch me if you can!", audioSource: "idle-catch-me.mp3" },
] as const;

// Different easing per axis bends the straight line into a soft curve.
const X_EASINGS = [
  "cubic-bezier(0.37, 0.06, 0.3, 1)",
  "cubic-bezier(0.45, 0.05, 0.25, 1)",
  "cubic-bezier(0.32, 0.08, 0.24, 1)",
] as const;

const Y_EASINGS = [
  "cubic-bezier(0.18, 0.62, 0.3, 1)",
  "cubic-bezier(0.25, 0.7, 0.35, 1)",
  "cubic-bezier(0.4, 0.55, 0.3, 1)",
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

function PetForm() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      focusable="false"
    >
      <path
        d="M31.5 16 C29.5 11 30.5 7 34 4.5"
        className="pet-sprout-stem"
        strokeLinecap="round"
      />
      <ellipse
        cx="35.2"
        cy="4.8"
        rx="3.1"
        ry="2.2"
        transform="rotate(-24 35.2 4.8)"
        className="pet-sprout-tip"
      />

      <path
        d="M32 13 C26.5 11 22 13 19 17 C12.5 18.5 9.5 25 10 33.5 C10.5 45 18.5 51.5 32 52 C45.5 51.5 53.5 45 54 33.5 C54.5 25 51.5 18.5 45 17 C42 13 37.5 11 32 13 Z"
        className="pet-body"
      />
      <g className="pet-arm pet-arm--left">
        <path
          d="M15 31 C11.5 31 9 34 8 37.5 C7 41 8 44 11.5 44 C15 44 17.5 40.5 18.5 37 Z"
          className="pet-limb"
        />
      </g>
      <g className="pet-arm pet-arm--right">
        <path
          d="M49 31 C52.5 31 55 34 56 37.5 C57 41 56 44 52.5 44 C49 44 46.5 40.5 45.5 37 Z"
          className="pet-limb"
        />
      </g>
      <ellipse cx="24" cy="55" rx="5.5" ry="3.4" className="pet-feet" />
      <ellipse cx="40" cy="55" rx="5.5" ry="3.4" className="pet-feet" />
      <ellipse cx="32" cy="44" rx="12" ry="5.5" className="pet-belly" />
      <path
        d="M17 25 C18.5 20.5 22 18 27 17"
        className="pet-gloss"
        strokeLinecap="round"
      />
      <ellipse cx="24" cy="23" rx="3.1" ry="1.5" className="pet-glint" />

      <g className="pet-eyes pet-eyes--open">
        <ellipse cx="24" cy="30.5" rx="4.4" ry="5.4" className="pet-eye" />
        <ellipse cx="40" cy="30.5" rx="4.4" ry="5.4" className="pet-eye" />
        <circle cx="22.5" cy="28.5" r="1.45" className="pet-eye-sparkle" />
        <circle cx="25.8" cy="32.5" r="0.75" className="pet-eye-sparkle" />
        <circle cx="38.5" cy="28.5" r="1.45" className="pet-eye-sparkle" />
        <circle cx="41.8" cy="32.5" r="0.75" className="pet-eye-sparkle" />
      </g>
      <g className="pet-eyes pet-eyes--happy">
        <path d="M20.5 31.5 Q24 27 27.5 31.5" className="pet-smile" />
        <path d="M36.5 31.5 Q40 27 43.5 31.5" className="pet-smile" />
      </g>

      <ellipse cx="18.5" cy="37.5" rx="2.8" ry="1.6" className="pet-cheek" />
      <ellipse cx="45.5" cy="37.5" rx="2.8" ry="1.6" className="pet-cheek" />
      <path d="M29 38 Q32 41.8 35 38" className="pet-smile pet-mouth" />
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
  const lastInteractionVoiceAtRef = useRef(Number.NEGATIVE_INFINITY);
  const interactionVoiceIndexRef = useRef(0);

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
    let moveTimer: ReturnType<typeof setTimeout> | undefined;
    let formTimer: ReturnType<typeof setTimeout> | undefined;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    let scrollTimer: ReturnType<typeof setTimeout> | undefined;
    let scrollFrame: number | undefined;
    let pendingScrollDirection: "up" | "down" = "down";
    let pendingScrollIntensity = 0;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();
    let greetTimer: ReturnType<typeof setTimeout> | undefined;
    let voiceReactTimer: ReturnType<typeof setTimeout> | undefined;
    let voiceBubbleTimer: ReturnType<typeof setTimeout> | undefined;
    let greeting = false;
    let hoverArmed = true;
    let lastPointerMoveAt = Number.NEGATIVE_INFINITY;
    let lastGreetEnd = 0;

    const petSize = () => xEl.offsetWidth || 36;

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

    function playInteractionVoice() {
      const now = performance.now();
      if (now - lastInteractionVoiceAtRef.current < 2000) return;
      lastInteractionVoiceAtRef.current = now;

      const voice = INTERACTION_VOICES[interactionVoiceIndexRef.current];
      interactionVoiceIndexRef.current =
        (interactionVoiceIndexRef.current + 1) % INTERACTION_VOICES.length;

      showVoiceReaction(voice.phrase);
      try {
        let player = audioRef.current;
        if (!player) {
          player = new Audio();
          player.preload = "none";
          player.volume = 0.32;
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
      if (tabHidden) return;

      playInteractionVoice();
      if (greeting) return;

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
        rootEl.dataset.act = "rest";
        rootEl.dataset.expr = "normal";
        return;
      }

      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";
      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = setTimeout(nextMove, rand(850, 1400));
    }

    function onActorEnter(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      if (!hoverArmed) return;
      if (greeting) return;
      if (performance.now() - lastGreetEnd < 900) return;
      hoverArmed = false;
      greet();
    }

    function onActorLeave(e: PointerEvent) {
      if (e.pointerType === "touch") return;
      // Wandering under a stationary cursor should not retrigger greetings.
      hoverArmed = performance.now() - lastPointerMoveAt < 120;
    }

    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== "touch") lastPointerMoveAt = performance.now();
    }

    function onActorClick() {
      // Touch taps, deliberate mouse clicks and keyboard activation.
      greet();
    }

    function moveTo(target: Point, quick = false) {
      const size = petSize();
      const dx = target.x - pos.x;
      const dy = target.y - pos.y;
      const dist = Math.hypot(dx, dy);

      let duration = quick
        ? clamp(dist / 0.45, 550, 1400)
        : Math.max(1500, clamp(dist / rand(95, 150), 1700, 6200));
      duration = Math.round(duration);

      xEl.style.transitionDuration = `${duration}ms`;
      yEl.style.transitionDuration = `${duration}ms`;
      xEl.style.transitionTimingFunction = pick(X_EASINGS);
      yEl.style.transitionTimingFunction = pick(Y_EASINGS);

      // Face the direction of travel.
      if (Math.abs(dx) > size * 0.25) {
        actorEl.style.setProperty("scale", dx < 0 ? "-1 1" : "1 1");
      }

      // Ghosts drift, the others mostly walk or hop.
      const act =
        FORMS[formIdx] === "sky" && Math.random() < 0.55
          ? "float"
          : pick(MOVE_ACTS);
      rootEl.dataset.act = act;
      rootEl.dataset.expr =
        act === "bounce" ? "happy" : Math.random() < 0.15 ? "curious" : "normal";

      pos = { x: target.x, y: target.y };
      xEl.style.transform = `translate3d(${target.x.toFixed(1)}px, 0, 0)`;
      yEl.style.transform = `translate3d(0, ${target.y.toFixed(1)}px, 0)`;
      moving = true;

      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = setTimeout(onArrive, duration + 80);
    }

    function onArrive() {
      if (reduced || tabHidden) return;
      moving = false;

      const act = pick(REST_ACTS);
      rootEl.dataset.act = act;
      rootEl.dataset.expr =
        act === "look" ? "curious" : Math.random() < 0.35 ? "happy" : "normal";

      if (moveTimer !== undefined) clearTimeout(moveTimer);
      moveTimer = setTimeout(nextMove, rand(700, 1900));
    }

    function nextMove() {
      if (reduced || tabHidden) return;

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
      if (reduced || tabHidden || greeting) return;

      const size = petSize();
      const obstacles = collectObstacles(size);
      if (!hitsObstacle(pos.x, pos.y, size, obstacles)) return;

      const waypoint = findWaypoint(size, obstacles, pos);
      if (waypoint) moveTo(waypoint, quick);
    }

    function applyScrollMotion() {
      scrollFrame = undefined;
      if (reduced || tabHidden || greeting) return;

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
        if (!moving) rootEl.dataset.expr = "curious";

        scheduleFormChange();
      }, rand(11000, 17000));
    }

    function start() {
      clearTimers();
      if (reduced || tabHidden) return;

      moving = false;
      lastScrollY = window.scrollY;
      lastScrollTime = performance.now();
      rootEl.dataset.act = "look";
      rootEl.dataset.expr = "curious";
      moveTimer = setTimeout(nextMove, rand(900, 1500));
      scheduleFormChange();
    }

    function onScroll() {
      const now = performance.now();
      const currentY = window.scrollY;
      const deltaY = currentY - lastScrollY;
      const elapsed = Math.max(16, now - lastScrollTime);
      lastScrollY = currentY;
      lastScrollTime = now;

      if (deltaY !== 0 && !reduced && !tabHidden && !greeting) {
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
        // Once scrolling settles, make sure content didn't slide under the pet.
        ensureSafe(true);
      }, 140);
    }

    function onResize() {
      if (resizeTimer !== undefined) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeTimer = undefined;

        const size = petSize();
        const b = getPetBounds(size);
        const nx = clamp(pos.x, b.minX, b.maxX);
        const ny = clamp(pos.y, b.minY, b.maxY);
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
    rootEl.removeAttribute("data-greeting");
    rootEl.removeAttribute("data-scroll-motion");
    rootEl.removeAttribute("data-paused");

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
    rootEl.setAttribute("data-ready", "true");

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    reducedQuery.addEventListener("change", onReducedChange);
    actorEl.addEventListener("pointerenter", onActorEnter);
    actorEl.addEventListener("pointerleave", onActorLeave);
    actorEl.addEventListener("click", onActorClick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    if (!reduced && !tabHidden) start();

    return () => {
      clearTimers();
      clearGreetTimer();
      if (resizeTimer !== undefined) clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      reducedQuery.removeEventListener("change", onReducedChange);
      actorEl.removeEventListener("pointerenter", onActorEnter);
      actorEl.removeEventListener("pointerleave", onActorLeave);
      actorEl.removeEventListener("click", onActorClick);
      window.removeEventListener("pointermove", onPointerMove);
      rootEl.removeAttribute("data-greeting");
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {
          // Ignore paused audio errors.
        }
      }
    };
  }, [pathname]);

  return (
    <div
      ref={rootRef}
      className="portfolio-pet"
      data-form="teal"
      data-expr="normal"
      data-act="rest"
    >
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
            aria-label="Say hi to the little digital pet"
          >
            <span className="pet-scroll-motion">
              <span className="pet-scroll-bob">
                {FORMS.map((form) => (
                  <span key={form} className={`pet-form pet-form--${form}`}>
                    <PetForm />
                  </span>
                ))}
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
