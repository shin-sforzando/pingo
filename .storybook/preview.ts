import type { Preview } from "@storybook/nextjs";
import { MINIMAL_VIEWPORTS } from "storybook/viewport";
import "@/app/globals.css";

import { withMockAuthContext } from "./decorators";
// Import next-intl configuration
import nextIntl from "./next-intl";

const preview: Preview = {
  decorators: [
    // Add global decorators here
    withMockAuthContext,
  ],
  parameters: {
    a11y: {
      test: "error",
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    // Storybook 10 globals API: the viewport list lives in parameters and
    // the default selection in initialGlobals (viewports/defaultViewport
    // are deprecated)
    viewport: {
      options: MINIMAL_VIEWPORTS,
    },
    nextjs: {
      appDirectory: true,
    },
    // Add next-intl configuration
    nextIntl,
  },
  initialGlobals: {
    // Pingo is mobile-first
    viewport: { value: "mobile1", isRotated: false },
    locale: "ja",
    locales: {
      en: { icon: "🇺🇸", title: "English", right: "EN" },
      ja: { icon: "🇯🇵", title: "日本語", right: "JA" },
    },
  },
};

export default preview;
