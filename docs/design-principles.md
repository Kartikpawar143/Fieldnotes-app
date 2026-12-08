# Fieldnotes interaction design

The 19 animation principles are used as judgment criteria, not a checklist. This
document records where each one is intentionally applied and where extra motion
would have hurt the product.

## Motion language

Tokens live in `frontend/src/theme.css`:

| Token | Value | Use |
| --- | --- | --- |
| `--motion-fast` | 140ms | hover, press, focus, small icon feedback |
| `--motion-base` | 220ms | dropdowns, alerts, panels |
| `--motion-slow` | 420ms | completion and entrance moments |
| `--ease-out` | `cubic-bezier(.22, 1, .36, 1)` | default deceleration |
| `--ease-standard` | `cubic-bezier(.2, .7, .2, 1)` | calm symmetrical transitions |
| `--ease-spring` | `cubic-bezier(.34, 1.56, .64, 1)` | small icon and confirmation pops |
| `--ease-menu` | `cubic-bezier(.2, 1.16, .4, 1)` | origin-aware menu opening |

All decorative motion is disabled or shortened under
`prefers-reduced-motion: reduce`. Press feedback remains functional.

## Principle-by-principle notes

1. **Exaggeration** - reserved for save and completion moments: bookmark pop,
   theme-icon pop, test score ring, topic-completion mark. Navigation stays calm.
2. **Origin Awareness** - the WebGL ink starts at the clicked toggle; the profile
   dropdown's `transform-origin` follows its placement (top-right, bottom-right,
   or bottom-left beside the rail); the mobile menu opens from top-right.
3. **Staggering** - homepage scroll reveals already stagger; department topic
   rows and features now enter in reading order; dashboard shortcut buttons
   stagger 45ms apart.
4. **Squash and Stretch** - only on small controls (buttons, bookmark icon,
   theme icon), never on text blocks or full cards.
5. **Rubber Banding** - a gentle spring on icon confirmations and menu opening;
   no large bouncing containers.
6. **Doherty Threshold** - press states are immediate, forms show inline errors,
   async work keeps its existing spinners and loading states.
7. **Anticipation** - hover lifts, arrow nudges, focus rings, and the underline
   that grows from the start of landing-page links.
8. **Fitts's Law** - touch devices get 44px theme, profile, menu-item, and compact
   bookmark targets. Primary buttons keep generous padding.
9. **Slow In, Slow Out** - shared easing tokens above; short durations for
   frequent controls, longer only for entrances and completion.
10. **Hick's Law** - no new menu items or actions were added. The profile menu
    stays a short, grouped list; the dashboard remains a placeholder rather than
    a wall of choices.
11. **Follow-through** - confirmation animations settle with a final scale step
    instead of stopping mid-motion.
12. **Arcs** - menu opening combines origin-aware scale with a slight vertical
    offset; the theme icon rotates into place. No forced arcs on text layouts.
13. **Von Restorff** - primary actions keep the accent treatment; secondary
    actions stay quiet. Only one emphasis colour per view.
14. **Timing** - hover/press 140ms, menus 220ms, completion 320-520ms, ink spread
    1.25s. Nothing blocks the user's next action.
15. **Interruptible Motion** - the ink transition handles repeated clicks by
    freezing the current frame and spreading the next ink over it; the final
    theme always matches the last action. Menus are ordinary state toggles.
16. **Secondary Action** - arrows nudge, icons lift, bookmark icons pop. These
    support the action instead of competing with it.
17. **Solid Drawing** - transforms are limited to non-layout properties; no
    text is skewed and no component changes size on hover.
18. **Frequency of Use** - navigation, theme switching, and bookmarking get the
    shortest useful feedback. Decorative entrances are kept off repeated
    interactions and off the sidebar.
19. **Peak-End Rule** - bookmark saved, topic completed, practice test results,
    dashboard arrival, and sign-out (landing-page toast) all get a deliberate
    closing beat.

## Deliberate exclusions

- No continuous ambient animation.
- No animation on every list row or every button.
- No confetti, large bounces, or animated backgrounds.
- No motion that changes layout or blocks input.
- The ink transition is the one intentionally long effect; it is interruptible
  and falls back to a CSS colour transition.

## Verification

- TypeScript and production build pass.
- Existing auth tests pass.
- Browser checks cover bookmark feedback, MCQ selection and results, profile
  dropdown origin/theme, signed-out toast, reduced motion, and overflow at
  390/768/1440px.
