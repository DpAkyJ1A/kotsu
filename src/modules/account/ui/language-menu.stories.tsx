import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';

import { pickVisitorLocaleAction, updateSettingsAction } from '../actions';
import { AccountLanguageMenu, VisitorLanguageMenu } from './language-menu';

const meta = {
  title: 'Account/LanguageMenu',
  component: VisitorLanguageMenu,
  args: { locale: 'en' },
  parameters: { nextjs: { appDirectory: true } },
} satisfies Meta<typeof VisitorLanguageMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Visitor: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Language English' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Русский' }),
    );

    await expect(pickVisitorLocaleAction).toHaveBeenLastCalledWith('ru');
    await expect(updateSettingsAction).not.toHaveBeenCalled();
  },
};

export const Account: Story = {
  render: (args) => <AccountLanguageMenu {...args} />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(
      canvas.getByRole('button', { name: 'Language English' }),
    );
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: 'Русский' }),
    );

    await expect(updateSettingsAction).toHaveBeenLastCalledWith({
      locale: 'ru',
    });
    await expect(pickVisitorLocaleAction).not.toHaveBeenCalled();
  },
};
