import next from "eslint-config-next/core-web-vitals";
import ts from "eslint-config-next/typescript";

const config = [
  { ignores: ["legacy/**", "legacy2/**", ".next/**", "public/sw.js", "next-env.d.ts"] },
  ...next,
  ...ts,
  {
    rules: {
      // React Compiler rules flag long-standing patterns in the ported game
      // code (countdown effects, Date.now() in handlers' closures, timer refs).
      // They behave correctly today; keep them visible as warnings.
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/immutability": "warn",
      // Apostrophes in JSX text are fine in React.
      "react/no-unescaped-entities": "off",
    },
  },
];

export default config;
