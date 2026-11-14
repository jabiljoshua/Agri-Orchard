import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Tabs } from '../Tabs'

vi.mock('../../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key) => key, lang: 'en', setLang: vi.fn(), isTamil: false }),
}))

const tabs = [
  { value: 'overview', label: 'Overview', content: <p>Overview panel</p> },
  { value: 'metrics', label: 'Metrics', content: <p>Metrics panel</p> },
  { value: 'limitations', label: 'Limitations', content: <p>Limitations panel</p> },
]

describe('Tabs', () => {
  it('exposes tab semantics and only tabs the active tab', () => {
    render(<Tabs tabs={tabs} />)

    expect(screen.getByRole('tablist')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'Metrics' })).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Overview panel')
  })

  it('moves selection and focus with arrow keys, Home and End', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Tabs tabs={tabs} onChange={onChange} />)

    const overview = screen.getByRole('tab', { name: 'Overview' })
    const metrics = screen.getByRole('tab', { name: 'Metrics' })
    const limitations = screen.getByRole('tab', { name: 'Limitations' })

    overview.focus()
    await user.keyboard('{ArrowRight}')
    expect(metrics).toHaveFocus()
    expect(metrics).toHaveAttribute('aria-selected', 'true')
    expect(onChange).toHaveBeenLastCalledWith('metrics')

    await user.keyboard('{End}')
    expect(limitations).toHaveFocus()
    expect(limitations).toHaveAttribute('aria-selected', 'true')
    expect(onChange).toHaveBeenLastCalledWith('limitations')

    await user.keyboard('{ArrowRight}')
    expect(overview).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('overview')

    await user.keyboard('{ArrowLeft}')
    expect(limitations).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('limitations')

    await user.keyboard('{Home}')
    expect(overview).toHaveFocus()
    expect(onChange).toHaveBeenLastCalledWith('overview')
  })

  it('switches panels when a tab is clicked', async () => {
    const user = userEvent.setup()
    render(<Tabs tabs={tabs} />)

    await user.click(screen.getByRole('tab', { name: 'Metrics' }))

    await waitFor(() => {
      expect(screen.getByRole('tab', { name: 'Metrics' })).toHaveAttribute('aria-selected', 'true')
      expect(screen.getByRole('tabpanel')).toHaveTextContent('Metrics panel')
    })
  })
})
