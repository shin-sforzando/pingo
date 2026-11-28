import type { Meta, StoryObj } from "@storybook/nextjs";
import { createMockGame } from "@/test/helpers/fixtures";
import { GameHeader } from "./GameHeader";

/**
 * GameHeader shows the game title and theme at the top of the game page.
 */
const meta = {
  title: "Game/GameHeader",
  component: GameHeader,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-[400px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GameHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    game: createMockGame({
      title: "夏休みビンゴ",
      theme: "海と山の思い出",
    }),
  },
};

export const LongTitle: Story = {
  args: {
    game: createMockGame({
      title: "東京下町さんぽ・路地裏で見つける昭和レトロ写真ビンゴ",
      theme: "古い看板、銭湯、商店街など",
    }),
  },
};

export const WithoutTheme: Story = {
  args: {
    game: createMockGame({
      title: "街歩きビンゴ",
      theme: "",
    }),
  },
};

// Renders nothing while the game is still loading
export const NoGame: Story = {
  args: {
    game: null,
  },
};
