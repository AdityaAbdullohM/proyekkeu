import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#18181b",
        forest: "#18181b",
        mint: "#f4f4f5",
        canvas: "#fafafa",
      },
      boxShadow: {
        card: "0 1px 3px rgba(24, 24, 27, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
