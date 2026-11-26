# Tech Spec — Mercer Mettl Assessment Clone

## Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| react | ^19 | UI framework |
| react-dom | ^19 | React DOM renderer |
| vite | ^6 | Build tool / dev server |
| @vitejs/plugin-react | ^4 | Vite React plugin |
| typescript | ^5 | Type safety |
| tailwindcss | ^4 | Utility-first CSS |
| @tailwindcss/vite | ^4 | Tailwind CSS Vite integration |
| lucide-react | ^0.460 | Icon library |

No shadcn/ui needed — the UI is entirely custom-built with Tailwind. No animation libraries needed — interactions are limited to CSS transitions.

## Component Inventory

### Layout
- **Header** — Fixed navy bar, logos, title, timer, icons, OK button
- **Footer** — Fixed bottom bar, copyright, contact numbers, powered-by
- **AssessmentCard** — Centered white card containing all assessment content

### Sections
- **QuestionNav** — Section dropdown, arrow pills, grid icon, attempted counter
- **QuestionPanel** — Question number, flag, revisit toggle, question text
- **AnswerPanel** — Prompt label, clear response, option cards list

### Reusable Components
- **OptionCard** — Single selectable row with radio or checkbox, handles selected/hover states with CSS transitions
- **QuestionPill** — Nav pill showing question number, active/inactive states
- **CustomRadio** — 18px circle, 1.5px border, filled blue when selected
- **CustomCheckbox** — 18px square rounded-sm, 1.5px border, filled blue with white checkmark

## State & Logic Plan

| State | Scope | Details |
|-------|-------|---------|
| currentQuestion | AssessmentCard | Index of active question, drives QuestionPanel, AnswerPanel, QuestionPill active states |
| answers | AssessmentCard | Map `questionId → selectedOptionIds[]`. Updated on option click. Persisted across question switches. |
| revisitFlags | AssessmentCard | Set of `questionId`s marked for revisit. Toggled by "Revisit Later" click. |
| timeRemaining | Header | Countdown timer in seconds. `setInterval` every 1000ms. Format: HH:MM:SS. |
| lastSaved | Header | Seconds since last auto-save. Incremented every second, reset on answer change. |

### Data Flow
- `AssessmentCard` owns all state and passes it down to children.
- `QuestionPanel` receives `question` data + `isFlagged` + `onToggleFlag` callback.
- `AnswerPanel` receives `question` data + `selectedOptions` + `onSelect` + `onClear` callbacks.
- `OptionCard` is purely presentational: receives `option`, `isSelected`, `type` (radio/checkbox), `onClick`.

### Hooks
- `useCountdown(initialSeconds)` — Returns `{ timeRemaining, formatted }`. Uses `useEffect` + `setInterval` with cleanup.

## Other Key Decisions

- **No shadcn/ui**: The design is 100% custom flat enterprise styling with no standard UI patterns (no dialogs, forms, dropdowns in the shadcn sense). Native `<select>` for the section dropdown is sufficient.
- **No Framer Motion / GSAP**: All interactions are simple CSS transitions (150ms on border-color, background-color). No animations beyond hover/selection feedback.
- **Logos as inline SVGs**: All three logos (Mercer, Mettl, PoweredBy) are inline SVG React components for crisp rendering and color control.
- **Mock data as a static array**: 2 questions (single-select + multi-select) defined in a `questions.ts` file. Easy to extend.
- **Timer starts at 28m 36s** to match the screenshot reference, but stored as configurable `INITIAL_TIME_SECONDS`.