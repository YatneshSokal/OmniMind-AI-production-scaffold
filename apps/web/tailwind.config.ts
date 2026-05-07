import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17211c",
        paper: "#f8faf7",
        moss: "#557464",
        coral: "#d36b5d",
        gold: "#c79a38",
        lake: "#2f6f88"
      }
    }
  },
  plugins: []
};

export default config;
