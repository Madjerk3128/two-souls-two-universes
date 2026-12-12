# Two Souls, Two Universes — Design Specification

> Status: Approved | Owner: Creative Studio | Updated: 2026-12-12
> **Visual source of truth** for the Rithi & Krithi interactive 3D birthday experience.

## Brand Truths
- **Honorees:** Rithi and Krithi — two distinct people, each deserving her own world rather than a shared template.
- **Core Journey:** Cosmic Portal Hub -> Local Photo Studio -> 6 Scroll-Driven 3D Story Levels -> Level 07 Interactive 3D Memory Gallery, Automatic Slideshow, and 3D Heart Finale.
- **Privacy Truth:** Personal photographs stay 100% local in the browser (never uploaded to servers or external AI), preserving original aspect ratios and faces without filters.

## The Idea
- **What this is:** A real-time Three.js / React Three Fiber interactive 3D birthday adventure website with two completely distinct universes and a shared emotional memory finale.
- **Audience:** Rithi, Krithi, and the creator personalizing messages and uploading photographs on mobile phones (`360px–430px`) or desktop (`1440px`).
- **Five-second message:** Two luminous 3D portals await in deep space — enter Rithi's rose-gold sky islands or Krithi's moonlit enchanted forest.
- **Primary action:** Tap either 3D portal (or portal trigger) to enter her universe, optionally add photos, then scroll vertically through all 7 chapters.
- **Emotional goal:** Intimate wonder, unhurried warmth, tactile discovery, and a deeply memorable photographic finale.

## Typography
| Role | Font / weight | Desktop size / line height | Mobile size / line height | Notes |
| --- | --- | --- | --- | --- |
| Display (Opening & Rithi) | Cormorant Garamond 600–700 | `clamp(2.5rem, 5vw, 4.75rem)` / 1.05 | `clamp(2rem, 8vw, 3rem)` / 1.08 | Expressive serif; no single-word italic gimmicks |
| Display (Krithi) | Lora 600–700 | `clamp(2.35rem, 4.6vw, 4.4rem)` / 1.08 | `clamp(1.9rem, 7.5vw, 2.85rem)` / 1.1 | Literary storybook serif distinct from Rithi |
| Body & UI | Plus Jakarta Sans 400–600 | `16px–18px` / 1.55 | `15px–16px` / 1.5 | Clean legibility on dark translucent scrims |
| Telemetry | JetBrains Mono 500 | `12px` / 1.4 | `11px` / 1.35 | Used strictly for level progress (`01 / 07`) |

## Colour
- **Cosmic Hub:** Deep void `#050711`, starlight `#F8FAFC`, muted slate `#94A3B8`.
- **Rithi Palette:** Nebula rose `#F472B6`, royal violet `#A855F7`, warm molten gold `#F5C26B`, warm ink `#FFF7FB`, velvet scrim `rgba(22, 10, 28, 0.72)`.
- **Krithi Palette:** Moonlight sky `#7DD3FC`, twilight lavender `#C4B5FD`, bioluminescent teal `#2DD4BF`, mist ink `#F0FAFF`, deep forest scrim `rgba(7, 17, 30, 0.72)`.
- **Contrast:** All readable UI text uses light high-contrast inks (`>= 7:1`) over calibrated dark translucent scrims with `backdrop-filter: blur(14px)`.

## Composition & Storytelling
1. **Opening Cosmic Hub:** Full-viewport 3D space canvas with 4,000+ stars, distant planets, and two architecturally distinct 3D portals (`RITHI ✨` solar-petal vortex vs `KRITHI 🌸` moonlit crescent-mirror gate).
2. **Photo Upload Studio:** Clean local gallery builder supporting multi-upload (`JPG/JPEG/PNG/WEBP`), aspect-preserving thumbnails, reorder, replace, remove, editable captions, and "Continue without photos".
3. **Scroll-Driven 3D Worlds (Levels 01–06):** Native vertical scroll (`Lenis` + `GSAP ScrollTrigger`) drives a continuous `CatmullRomCurve3` camera path, blooming flowers, parallax clouds, lighting shifts, and level transitions — reversible by scrolling up.
4. **Level 07 — Our Beautiful Memories:** Interactive 3D framed gallery + fullscreen lightbox -> Automatic Ken Burns Slideshow (4.5s/slide, editable captions, Play/Pause/Prev/Next/Replay/Mute/Exit) -> 3D Heart Composition Finale with backward camera pull.

## Motion & Accessibility
- Respects `prefers-reduced-motion` (reduces camera sway/particle velocity while keeping scroll navigation intact).
- All interactive buttons meet `44px x 44px` minimum touch target size on mobile (`360px–430px`).
- Dynamic WebGL quality tier (`high` vs `mobile-balanced`) caps DPR (`[1, 1.75]` on mobile, `[1, 2]` on desktop) and particle counts for smooth 60fps performance.
