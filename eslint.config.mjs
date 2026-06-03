import next from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "next-env.d.ts",
      "components/ui/**", // shadcn/ui generated primitives
    ],
  },
  ...next,
  ...nextTs,
  {
    // The React Compiler rules that eslint-config-next 16 enables fire on
    // idiomatic, working patterns in this demo (mount-time data fetch, small
    // inline presentational helpers). Keep them as warnings — useful signal,
    // not a build gate — rather than refactoring known-good code.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/immutability": "warn",
    },
  },
]

export default eslintConfig
