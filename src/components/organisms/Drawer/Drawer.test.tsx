import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Button } from '../../atoms/Button';
import { Drawer, DrawerPanel } from './Drawer';

describe('Drawer', () => {
  it('opens and closes drawer slide-over', async () => {
    const user = userEvent.setup();
    render(
      <Drawer side="right" trigger={<Button>Open Drawer</Button>} title="Side Panel">
        <p>Drawer content</p>
      </Drawer>
    );

    expect(screen.queryByText('Drawer content')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /open drawer/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Side Panel')).toBeInTheDocument();
    expect(screen.getByText('Drawer content')).toBeInTheDocument();
  });

  describe('DrawerPanel', () => {
    function WithPanel() {
      const [editing, setEditing] = useState(false);
      return (
        <Drawer open side="right" title="Task">
          <Button onClick={() => setEditing(true)}>Edit labels</Button>
          <DrawerPanel open={editing} onOpenChange={setEditing} title="Labels">
            <input aria-label="Category" />
          </DrawerPanel>
        </Drawer>
      );
    }

    it('opens over the drawer and returns focus to its opener when closed', async () => {
      const user = userEvent.setup();
      render(<WithPanel />);
      const edit = screen.getByRole('button', { name: 'Edit labels' });
      await user.click(edit);

      const panel = screen.getByRole('dialog', { name: 'Labels' });
      expect(panel.closest('.juice-drawer-content')).toBeInTheDocument();
      expect(panel).toContainElement(document.activeElement as HTMLElement);

      await user.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.queryByRole('dialog', { name: 'Labels' })).not.toBeInTheDocument();
      expect(edit).toHaveFocus();
    });

    it('closes the panel on Escape before the drawer', async () => {
      const user = userEvent.setup();
      render(<WithPanel />);
      await user.click(screen.getByRole('button', { name: 'Edit labels' }));

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog', { name: 'Labels' })).not.toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Task' })).toBeInTheDocument();
    });
  });
});
