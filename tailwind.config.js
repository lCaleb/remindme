import plugin from "tailwindcss/plugin";

// Fuente única del tema aprobado: Jardín de luz + Luz con raíces.
const light = {
  canvas: "#f8f8f3",
  surface: "#fffffb",
  inset: "#edf1e8",
  content: "#2d4239",
  subtle: "#5c6f64",
  line: "#dfe7dc",
  field: "#7b8b7c",
  brand: "#42654d",
  "on-brand": "#fffff8",
  secondary: "#ebf0e3",
  glow: "#efd59b",
  warning: "#f4ecdb",
  error: "#984b37",
  shadow: "#171f2112",
  glass: "#e6efdf70",
  "glass-line": "#ffffff99",
  "glass-highlight": "#ffffff70",
  "glass-reflection": "#d9e7ca40",
  "glass-edge": "#42654d26",
  "glass-puck": "#c6d6b6a3",
};

const dark = {
  canvas: "#202824",
  surface: "#28322c",
  inset: "#18221c",
  content: "#e8eee6",
  subtle: "#acc0b1",
  line: "#415346",
  field: "#7c977f",
  brand: "#bdd6aa",
  "on-brand": "#22391f",
  secondary: "#34452e",
  glow: "#aa8650",
  warning: "#3c3628",
  error: "#edb39c",
  shadow: "#00000032",
  glass: "#2a3a2a80",
  "glass-line": "#bdd6aa70",
  "glass-highlight": "#ffffff2e",
  "glass-reflection": "#bdd6aa14",
  "glass-edge": "#00000040",
  "glass-puck": "#7b9d5c70",
};

const variables = (palette) =>
  Object.fromEntries(Object.entries(palette).map(([key, value]) => [`--app-${key}`, value]));

const sans = ["Inter", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"];

/** @type {import('tailwindcss').Config} */
const config = {
  theme: {
    extend: {
      colors: {
        ...Object.fromEntries(Object.keys(light).map((key) => [key, `var(--app-${key})`])),
        google: { surface: "#ffffff", content: "#1f1f1f", line: "#747775", hover: "#f2f2f2" },
      },
      fontFamily: { title: sans, subtitle: sans, body: sans, amount: sans },
      fontSize: {
        welcome: ["clamp(2.75rem, 5.5vw, 5.25rem)", { lineHeight: "1.04", letterSpacing: "-0.055em", fontWeight: "500" }],
        title: ["2.0625rem", { lineHeight: "1.15", letterSpacing: "-0.033em", fontWeight: "500" }],
        "desktop-title": ["1.5rem", { lineHeight: "1.3", letterSpacing: "-0.025em", fontWeight: "500" }],
        subtitle: ["0.9375rem", { lineHeight: "1.5", fontWeight: "400" }],
        body: ["0.875rem", { lineHeight: "1.5" }],
        caption: ["0.75rem", { lineHeight: "1.5" }],
        amount: ["2.5625rem", { lineHeight: "1.3", letterSpacing: "-0.046em", fontWeight: "400" }],
        "money-input": ["clamp(1.25rem, 5vw, 1.875rem)", { lineHeight: "1.5", letterSpacing: "-0.02em" }],
        "date-day": ["1.375rem", { lineHeight: "1.2", fontWeight: "400" }],
      },
      spacing: {
        "date-badge": "3rem", "date-connector": "2rem",
        screen: "1.375rem", section: "1.5rem", control: "2.75rem",
        "nav-item": "4rem",
        "mobile-clearance": "calc(var(--app-mobile-nav-height, calc(6rem + var(--app-safe-bottom))) + 2rem)",
        "nav-safe": "calc(0.75rem + var(--app-safe-bottom))",
        "nav-left": "max(0.75rem, env(safe-area-inset-left, 0px))",
        "nav-right": "max(0.75rem, env(safe-area-inset-right, 0px))",
      },
      maxWidth: { app: "26rem", workspace: "68rem", desktop: "100rem", payment: "32rem", welcome: "72rem" },
      width: { "account-menu": "min(18rem, calc(100vw - 2.75rem))", modal: "calc(100% - 2rem)", sidebar: "11rem", "select-trigger": "var(--radix-select-trigger-width)", "nav-indicator": "calc((100% - 1rem) / 3)" },
      minHeight: { "date-badge": "4.25rem" },
      translate: { "nav-current": "calc(var(--app-nav-index, 0) * (100% + 0.25rem))" },
      transitionProperty: { nav: "translate" },
      transitionDuration: { nav: "480ms" },
      transitionTimingFunction: { liquid: "cubic-bezier(0.22, 1, 0.36, 1)" },
      maxHeight: { modal: "calc(100dvh - 2rem)", "select-menu": "min(20rem, var(--radix-select-content-available-height))" },
      gridTemplateColumns: { workspace: "minmax(9rem, 11rem) minmax(0, 1.1fr) minmax(0, 0.9fr)", "workspace-main": "minmax(9rem, 11rem) minmax(0, 1fr)" },
      borderRadius: {
        panel: "0.5rem 2.4375rem 0.5rem 2.4375rem",
        action: "0.4375rem 1.375rem 0.4375rem 1.375rem",
        field: "0.6875rem",
        "nav-floating": "2rem",
      },
      boxShadow: {
        ambient: "0 1rem 2.75rem var(--app-shadow)",
        glass: "inset 0 1px 0 var(--app-glass-highlight), inset 0 -1px 0 var(--app-glass-edge), 0 0.5rem 2rem var(--app-shadow)",
        "glass-puck": "inset 0 1px 0 var(--app-glass-highlight), inset 0 -1px 0 var(--app-glass-edge), 0 2px 8px var(--app-shadow)",
      },
      backdropBlur: { navigation: "28px" },
      backdropSaturate: { navigation: "1.35" },
      backgroundImage: {
        "welcome-light": "radial-gradient(ellipse at 15% 70%, color-mix(in srgb, var(--app-brand) 7%, transparent), transparent 50%), radial-gradient(ellipse at 85% 15%, color-mix(in srgb, var(--app-glow) 9%, transparent), transparent 45%)",
        "panel-soft": "radial-gradient(ellipse at 83% 15%, color-mix(in srgb, var(--app-glow) 12%, transparent), transparent 55%), linear-gradient(var(--app-surface), var(--app-surface))",
        "glass-sheen": "linear-gradient(125deg, var(--app-glass-highlight), transparent 22%, transparent 72%, var(--app-glass-reflection))",
        "panel-glow": "radial-gradient(ellipse at 83% 15%, color-mix(in srgb, var(--app-glow) 45%, transparent), transparent 55%), radial-gradient(ellipse at 0% 100%, color-mix(in srgb, var(--app-brand) 13%, transparent), transparent 65%), linear-gradient(var(--app-surface), var(--app-surface))",
      },
      keyframes: {
        "select-enter": { from: { opacity: "0" }, to: { opacity: "1" } },
        "panel-enter": { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "confirm-enter": { from: { transform: "scale(0.96)" }, to: { transform: "scale(1)" } },
        "liquid-shift": {
          "0%, 100%": { transform: "scale(1, 1)" },
          "38%": { transform: "scale(1.08, 0.94)" },
        },
      },
      animation: { "panel-enter": "panel-enter 480ms ease-out both", "confirm-enter": "confirm-enter 360ms ease-out both", "select-enter": "select-enter 140ms ease-out both", "liquid-shift": "liquid-shift 480ms cubic-bezier(0.22, 1, 0.36, 1) both" },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": { "color-scheme": "light dark", "--app-safe-bottom": "env(safe-area-inset-bottom, 0px)", ...variables(light) },
        "@media (prefers-color-scheme: dark)": { ":root": variables(dark) },
      });
    }),
  ],
};

export default config;
