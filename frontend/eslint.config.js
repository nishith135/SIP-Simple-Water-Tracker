export default [
  { ignores: ["dist/"] },
  {
    files: ["**/*.{js,jsx}"],
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      "no-undef": "error",
      "no-debugger": "error",
      "no-unreachable": "error",
      "no-unused-vars": ["error", { varsIgnorePattern: "^[A-Z]" }],
    },
  },
  {
    files: ["src/**/*.{js,jsx}"],
    languageOptions: {
      globals: {
        AbortSignal: "readonly",
        document: "readonly",
        fetch: "readonly",
        sessionStorage: "readonly",
        window: "readonly",
      },
    },
  },
  {
    files: ["tests/**/*.js"],
    languageOptions: { globals: { fetch: "writable", Response: "readonly" } },
  },
];
