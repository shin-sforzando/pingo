import type { Meta, StoryObj } from "@storybook/nextjs";
import { ErrorDisplay } from "./ErrorDisplay";

/**
 * ErrorDisplay renders an inline alert on the game page and nothing when
 * there is no error, so callers can render it unconditionally.
 */
const meta = {
  title: "Game/ErrorDisplay",
  component: ErrorDisplay,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-[360px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ErrorDisplay>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithError: Story = {
  args: {
    error: "画像のアップロードに失敗しました。もう一度お試しください。",
  },
};

export const LongError: Story = {
  args: {
    error:
      "ネットワークエラーが発生しました。通信環境の良い場所に移動してから、もう一度画像を選択してアップロードしてください。",
  },
};

// Renders nothing; kept to document the null contract
export const NoError: Story = {
  args: {
    error: null,
  },
};
