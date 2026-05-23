import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#17211f",
        paper: "#f7f9f5",
        mist: "#e7ede8",
        leaf: "#267a6a",
        coral: "#e56b5d",
        honey: "#d89b28"
      },
      boxShadow: {
        soft: "0 10px 28px rgba(23, 33, 31, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
