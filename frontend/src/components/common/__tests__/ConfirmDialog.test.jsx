import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ConfirmDialog from '../ConfirmDialog'

vi.mock('../../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key) => key, lang: 'en', setLang: vi.fn(), isTamil: false }),
}))

function renderDialog(props = {}) {
  const onClose = vi.fn()
  const onConfirm = vi.fn()
  const view = render(
    <ConfirmDialog
      isOpen
      onClose={onClose}
      onConfirm={onConfirm}
      title="Delete farm"
      message="This action cannot be undone."
      {...props}
    />,
  )
  return { ...view, onClose, onConfirm }
}

describe('ConfirmDialog', () => {
  it('renders an accessible dialog and focuses the cancel action', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog', { name: 'Delete farm' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('This action cannot be undone.')
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  it('traps Tab focus inside the dialog', async () => {
    const user = userEvent.setup()
    renderDialog()

    const cancel = screen.getByRole('button', { name: 'Cancel' })
    const confirm = screen.getByRole('button', { name: 'Delete' })

    confirm.focus()
    await user.tab()
    expect(cancel).toHaveFocus()

    await user.tab({ shift: true })
    expect(confirm).toHaveFocus()
  })

  it('closes on Escape and backdrop click', async () => {
    const user = userEvent.setup()
    const { container, onClose } = renderDialog()

    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)

    fireEvent.click(container.firstChild)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('does not close while loading', async () => {
    const user = userEvent.setup()
    const { container, onClose } = renderDialog({ loading: true })

    await user.keyboard('{Escape}')
    fireEvent.click(container.firstChild)

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
  })

  it('restores focus to the previously focused element when closed', () => {
    const trigger = document.createElement('button')
    trigger.textContent = 'Open'
    document.body.appendChild(trigger)
    trigger.focus()

    const { rerender } = render(
      <ConfirmDialog isOpen={false} onClose={vi.fn()} title="Delete farm" message="Confirm" />,
    )
    rerender(<ConfirmDialog isOpen onClose={vi.fn()} title="Delete farm" message="Confirm" />)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    rerender(<ConfirmDialog isOpen={false} onClose={vi.fn()} title="Delete farm" message="Confirm" />)
    expect(trigger).toHaveFocus()

    trigger.remove()
  })
})
