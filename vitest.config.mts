import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { coverageConfigDefaults, defineConfig } from "vitest/config";

// Server-side tests must not run under jsdom: gaxios 7 (used by firebase-admin >= 13.7)
// picks `window.fetch` whenever `window` exists, which breaks OAuth token requests.
// Shared by the "node" include and the "jsdom" exclude so a test can never run in both or neither.
const serverTestPatterns = [
  "src/app/api/**/*.{test,spec}.{js,ts}",
  "src/lib/firebase/admin.{test,spec}.{js,ts}",
];

const browserTestPattern = "src/**/*.browser.{test,spec}.{js,ts,jsx,tsx}";

export default defineConfig({
  plugins: [react()],
  // Vite 8 resolves tsconfig paths natively; the vite-tsconfig-paths plugin
  // pulled in tsconfck, whose TypeScript peer range stops at 5
  resolve: { tsconfigPaths: true },
  envDir: ".", // Load .env files from root directory
  test: {
    pool: "forks",
    fileParallelism: false, // Disable file-level parallelism for Firebase 12.6.0 compatibility
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: serverTestPatterns,
          exclude: [browserTestPattern],
          setupFiles: ["./vitest.setup.ts"],
          globalSetup: ["./vitest.global-setup.ts"],
          testTimeout: 30000, // Increase timeout for Gemini API operations
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/**/*.{test,spec}.{js,ts,jsx,tsx}"],
          exclude: [browserTestPattern, ...serverTestPatterns],
          setupFiles: ["./vitest.setup.ts"],
          globalSetup: ["./vitest.global-setup.ts"],
          testTimeout: 30000, // Increase timeout for Gemini API operations
        },
      },
      {
        extends: true,
        test: {
          name: "browser",
          include: [browserTestPattern],
          browser: {
            enabled: true,
            headless: false,
            provider: playwright(),
            instances: [{ browser: "webkit" }],
          },
          setupFiles: ["./vitest.browser.setup.ts"],
          globalSetup: ["./vitest.global-setup.ts"],
        },
      },
    ],
    coverage: {
      enabled: true,
      provider: "istanbul",
      reporter: ["text", "json", "html"],
      reportsDirectory: "./coverage",
      exclude: [
        "**/*.stories.{ts,tsx}", // Exclude Storybook stories
        "**/stories/example/*.tsx", // Exclude example stories
        "next.config.ts", // Exclude Next.js config
        "playwright.config.ts", // Exclude Playwright config
        "postcss.config.mjs", // Exclude PostCSS config
        "scripts/**/*.ts", // Exclude scripts
        "src/app/debug/**/*", // Exclude debug pages
        "src/components/magicui/*.tsx", // Exclude Magic UI components
        "src/components/ui/*.tsx", // Exclude shadcn/ui components
        "src/i18n/*.ts", // Exclude i18n config
        "storybook-static/**", // Exclude Storybook static files
        ...coverageConfigDefaults.exclude,
      ],
    },
  },
});
