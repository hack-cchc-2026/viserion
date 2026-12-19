import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";


// Tokens de diseño: prohíbe valores escritos a mano en clases y estilos.
// Usa los tokens de src/styles/tokens.css (skill usar-tokens-diseno).
const VALOR_A_MANO = "-\\[(#|\\d(?![\\d.]*fr)|\\.|(rgb|hsl|oklch|calc|var|min|max|clamp)\\(|$)";
const MENSAJE_TOKENS =
  "Valor escrito a mano. Usa un token de src/styles/tokens.css o pide el token a diseño (skill usar-tokens-diseno).";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: `Literal[value=/${VALOR_A_MANO}/]`, message: MENSAJE_TOKENS },
        { selector: `TemplateElement[value.raw=/${VALOR_A_MANO}/]`, message: MENSAJE_TOKENS },
        {
          selector: "JSXAttribute[name.name='style'] Literal[value=/#[0-9a-fA-F]{3,8}|rgba?\\(|hsla?\\(|\\d+px/]",
          message: MENSAJE_TOKENS,
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
