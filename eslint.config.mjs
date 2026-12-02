import nextCoreWebVitals from "eslint-config-next/core-web-vitals";

export default [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "dist/**",
      "data/audit/snapshots/**",
      ".vercel/**",
    ],
  },
  ...nextCoreWebVitals,
  {
    rules: {
      // β版段階のコード品質を許容する緩和ルール
      "@next/next/no-html-link-for-pages": "off",
    },
  },
];
