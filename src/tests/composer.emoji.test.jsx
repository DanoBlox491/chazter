import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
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
    await user.click(screen.getByRole('option', { name: /🔥\\s*:fire:/i }));

    expect(input).toHaveValue('hello 🔥 ');
    expect(screen.queryByRole('listbox', { name: 'Emoji suggestions' })).not.toBeInTheDocument();
  });

  it('moves the active suggestion with arrow keys and inserts it with Enter', async () => {
    const user = userEvent.setup();
    render(<Composer conversationId="c3" onSend={vi.fn()} />);
    const input = screen.getByRole('textbox', { name: 'Message' });
    await user.type(input, ':s');

    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      const options = screen.getAllByRole('option');
      expect(options[0]).toHaveAttribute('aria-selected', 'false');
      expect(options[1]).toHaveAttribute('aria-selected', 'true');
    });

    await user.keyboard('{ArrowUp}');
    let selectedEmoji;
    await waitFor(() => {
      const selectedOption = screen.getAllByRole('option').find(
        (option) => option.getAttribute('aria-selected') === 'true',
      );
      expect(selectedOption).toBeTruthy();
      selectedEmoji = selectedOption.querySelector('span')?.textContent;
    });

    await user.keyboard('{Enter}');
    expect(input).toHaveValue(`${selectedEmoji} `);
    expect(screen.queryByRole('listbox', { name: 'Emoji suggestions' })).not.toBeInTheDocument();
  });

  it('opens suggestions when the shortcode starts the message', async () => {
    const user = userEvent.setup();
    render(<Composer conversationId="c2" onSend={vi.fn()} />);

    await user.type(screen.getByRole('textbox', { name: 'Message' }), ':smile');
    expect(screen.getByRole('option', { name: /😄\\s*:smile:/i })).toBeInTheDocument();
  });
});
