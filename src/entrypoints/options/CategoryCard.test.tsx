// @vitest-environment happy-dom
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import type { Category } from '@/shared/types'
import { CategoryCard } from './App'

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true

const social: Category = {
  id: 'social',
  name: 'Social',
  enabled: true,
  sites: ['reddit.com', 'x.com'],
  disabledSites: [],
}

/** The settings page applies the card's updater to the category it has now. */
function Editor() {
  const [category, setCategory] = useState(social)
  return (
    <CategoryCard
      category={category}
      onToggle={() => {}}
      onUpdate={(update) => setCategory((prev) => update(prev))}
    />
  )
}

function clickSite(container: ParentNode, site: string) {
  const label = [...container.querySelectorAll('span')].find((el) => el.textContent === site)
  const button = label?.parentElement?.querySelector('button')
  if (!button) throw new Error(`no toggle for ${site}`)
  button.click()
}

function switchedOff(container: ParentNode): string[] {
  return [...container.querySelectorAll('span')]
    .filter((el) => el.textContent?.includes('.'))
    .filter((el) => !el.parentElement?.querySelector('svg'))
    .map((el) => el.textContent ?? '')
}

describe('category site toggles', () => {
  let root: Root | undefined
  let container: HTMLDivElement | undefined

  afterEach(() => {
    act(() => {
      root?.unmount()
    })
    container?.remove()
  })

  it('keeps every site switched off in one tick', async () => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    await act(async () => {
      root?.render(<Editor />)
    })

    await act(async () => {
      clickSite(container!, 'reddit.com')
      clickSite(container!, 'x.com')
    })

    expect(switchedOff(container).sort()).toEqual(['reddit.com', 'x.com'])
  })
})
