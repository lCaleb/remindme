import plugin from "tailwindcss/plugin";

// Fuente única del tema aprobado: Jardín de luz + Luz con raíces.
const light = {
  canvas: "#f8f8f3",
  surface: "#fffffb",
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
};

const dark = {
  canvas: "#202824",
  surface: "#28322c",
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
};

const variables = (palette) =>
  Object.fromEntries(Object.entries(palette).map(([key, value]) => [`--app-${key}`, value]));

const sans = ["Inter", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "sans-serif"];

/** @type {import('tailwindcss').Config} */
const config = {
  theme: {
    extend: {
      colors: Object.fromEntries(Object.keys(light).map((key) => [key, `var(--app-${key})`])),
      fontFamily: { title: sans, subtitle: sans, body: sans, amount: sans },
      fontSize: {
        title: ["2.0625rem", { lineHeight: "1.15", letterSpacing: "-0.033em", fontWeight: "500" }],
        "desktop-title": ["1.5rem", { lineHeight: "1.3", letterSpacing: "-0.025em", fontWeight: "500" }],
        subtitle: ["0.9375rem", { lineHeight: "1.5", fontWeight: "400" }],
        body: ["0.875rem", { lineHeight: "1.5" }],
        caption: ["0.75rem", { lineHeight: "1.5" }],
        amount: ["2.5625rem", { lineHeight: "1.3", letterSpacing: "-0.046em", fontWeight: "400" }],
        "money-input": ["clamp(1.25rem, 5vw, 1.875rem)", { lineHeight: "1.5", letterSpacing: "-0.02em" }],
      },
      spacing: { screen: "1.375rem", section: "1.5rem", control: "2.75rem" },
      maxWidth: { app: "26rem", workspace: "68rem", desktop: "100rem", payment: "32rem" },
      width: { sidebar: "11rem", "select-trigger": "var(--radix-select-trigger-width)" },
      maxHeight: { "select-menu": "min(20rem, var(--radix-select-content-available-height))" },
      gridTemplateColumns: { workspace: "minmax(9rem, 11rem) minmax(0, 1.1fr) minmax(0, 0.9fr)" },
      borderRadius: {
        panel: "0.5rem 2.4375rem 0.5rem 2.4375rem",
        action: "0.4375rem 1.375rem 0.4375rem 1.375rem",
        field: "0.6875rem",
      },
      boxShadow: { ambient: "0 1rem 2.75rem var(--app-shadow)" },
      backgroundImage: {
        "panel-glow": "radial-gradient(ellipse at 83% 15%, color-mix(in srgb, var(--app-glow) 45%, transparent), transparent 55%), radial-gradient(ellipse at 0% 100%, color-mix(in srgb, var(--app-brand) 13%, transparent), transparent 65%), linear-gradient(var(--app-surface), var(--app-surface))",
      },
      keyframes: {
        "panel-enter": { from: { opacity: "0", transform: "translateY(4px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "confirm-enter": { from: { transform: "scale(0.96)" }, to: { transform: "scale(1)" } },
      },
      animation: { "panel-enter": "panel-enter 480ms ease-out both", "confirm-enter": "confirm-enter 360ms ease-out both" },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ":root": { "color-scheme": "light dark", ...variables(light) },
        "@media (prefers-color-scheme: dark)": { ":root": variables(dark) },
      });
    }),
  ],
};

export default config;
