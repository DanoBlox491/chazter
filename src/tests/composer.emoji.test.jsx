import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Composer } from '../components/chat/Composer.jsx';

vi.mock('../lib/services/storageService.js', () => ({
  validateImageFile: vi.fn(() => null),
  uploadChatImage: vi.fn(),
  uploadAvatar: vi.fn(),
}));

describe('Composer emoji autocomplete', () => {
  it('suggests and inserts an emoji when typing a shortcode after text', async () => {
    const user = userEvent.setup();
    render(<Composer conversationId="c1" onSend={vi.fn()} />);

    const input = screen.getByRole('textbox', { name: 'Message' });
    await user.type(input, 'hello :fire');

    expect(screen.getByRole('listbox', { name: 'Emoji suggestions' })).toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /🔥\s*:fire:/i }));

    expect(input).toHaveValue('hello 🔥 ');
    expect(screen.queryByRole('listbox', { name: 'Emoji suggestions' })).not.toBeInTheDocument();
  });

  it('opens suggestions when the shortcode starts the message', async () => {
    const user = userEvent.setup();
    render(<Composer conversationId="c2" onSend={vi.fn()} />);

    await user.type(screen.getByRole('textbox', { name: 'Message' }), ':smile');
    expect(screen.getByRole('option', { name: /😄\s*:smile:/i })).toBeInTheDocument();
  });

  it('moves the highlighted suggestion with arrow keys and inserts it with Enter', async () => {
    const user = userEvent.setup();
    render(<Composer conversationId="c3" onSend={vi.fn()} />);

    const input = screen.getByRole('textbox', { name: 'Message' });
    await user.type(input, ':smile');

    const options = screen.getAllByRole('option');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowDown}');
    expect(options[0]).toHaveAttribute('aria-selected', 'false');
    expect(options[1]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowUp}');
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    const selectedEmoji = options[1].querySelector('span').textContent;
    await user.keyboard('{ArrowDown}{Enter}');
    expect(input).toHaveValue(`${selectedEmoji} `);
    expect(screen.queryByRole('listbox', { name: 'Emoji suggestions' })).not.toBeInTheDocument();
  });

});
