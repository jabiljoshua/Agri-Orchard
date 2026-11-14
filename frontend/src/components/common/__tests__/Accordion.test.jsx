import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Accordion, AccordionItem } from '../Accordion'

vi.mock('../../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key) => key, lang: 'en', setLang: vi.fn(), isTamil: false }),
}))

const items = [
  { title: 'Data provenance', content: <p>All data is synthetic.</p> },
  { title: 'Model metrics', content: <p>XGBoost is deployed.</p> },
]

describe('Accordion', () => {
  it('associates each trigger with its region and only opens one item by default', async () => {
    const user = userEvent.setup()
    render(<Accordion items={items} />)

    const first = screen.getByRole('button', { name: 'Data provenance' })
    const second = screen.getByRole('button', { name: 'Model metrics' })

    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(second).toHaveAttribute('aria-expanded', 'false')

    await user.click(first)
    expect(first).toHaveAttribute('aria-expanded', 'true')
    const firstRegion = screen.getByRole('region', { name: 'Data provenance' })
    expect(first).toHaveAttribute('aria-controls', firstRegion.id)

    await user.click(second)
    expect(second).toHaveAttribute('aria-expanded', 'true')
    expect(first).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('region', { name: 'Model metrics' })).toHaveTextContent('XGBoost is deployed.')
  })

  it('allows multiple open items when configured', async () => {
    const user = userEvent.setup()
    render(<Accordion items={items} allowMultiple />)

    await user.click(screen.getByRole('button', { name: 'Data provenance' }))
    await user.click(screen.getByRole('button', { name: 'Model metrics' }))

    expect(screen.getByRole('button', { name: 'Data provenance' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: 'Model metrics' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('gives independently rendered items unique aria ids', async () => {
    const user = userEvent.setup()
    render(
      <>
        <AccordionItem title="First">First content</AccordionItem>
        <AccordionItem title="Second">Second content</AccordionItem>
      </>,
    )

    const first = screen.getByRole('button', { name: 'First' })
    const second = screen.getByRole('button', { name: 'Second' })
    await user.click(first)
    await user.click(second)

    expect(first.getAttribute('aria-controls')).not.toBe(second.getAttribute('aria-controls'))
    expect(document.getElementById(first.getAttribute('aria-controls'))).toHaveTextContent('First content')
    expect(document.getElementById(second.getAttribute('aria-controls'))).toHaveTextContent('Second content')
  })
})
