import type { Meta, StoryObj } from "@storybook/nextjs";
import { Calendar, Users } from "lucide-react";
import { InfoCard } from "./InfoCard";

/**
 * InfoCard shows a single labeled value, optionally with a leading icon.
 */
const meta = {
  title: "Game/InfoCard",
  component: InfoCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div className="w-[320px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof InfoCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithIcon: Story = {
  args: {
    title: "参加者",
    value: "12人",
    icon: <Users className="h-5 w-5" />,
  },
};

export const WithoutIcon: Story = {
  args: {
    title: "必要なビンゴライン数",
    value: "3",
  },
};

export const LongValue: Story = {
  args: {
    title: "有効期限",
    value: "2099年12月31日 23:59",
    icon: <Calendar className="h-5 w-5" />,
  },
};
