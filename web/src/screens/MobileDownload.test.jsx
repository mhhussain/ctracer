import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MobileDownload from './MobileDownload'
import MobileAppPlug from '../components/MobileAppPlug'

const wrap = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>)
const NONE = { appStoreUrl: '', playStoreUrl: '', price: '' }
const LIVE = {
  appStoreUrl: 'https://apps.apple.com/app/id000',
  playStoreUrl: 'https://play.google.com/store/apps/details?id=x',
  price: '$4.99',
}

describe('MobileDownload', () => {
  it('says the app is coming soon while no store link is set', () => {
    wrap(<MobileDownload app={NONE} />)
    expect(screen.getByText('Coming soon to the App Store and Google Play.')).toBeInTheDocument()
    expect(screen.queryByText('Get it on the App Store')).not.toBeInTheDocument()
    expect(screen.getByText('Flash cards')).toBeInTheDocument()
  })

  it('links to both stores and shows the price once they are set', () => {
    wrap(<MobileDownload app={LIVE} />)
    expect(screen.getByText('Get it on the App Store').closest('a')).toHaveAttribute('href', LIVE.appStoreUrl)
    expect(screen.getByText('Get it on Google Play').closest('a')).toHaveAttribute('href', LIVE.playStoreUrl)
    expect(screen.getByText(/one-time purchase in the store \(\$4\.99\)/)).toBeInTheDocument()
  })
})

describe('MobileAppPlug', () => {
  it('links to the app page', () => {
    wrap(<MobileAppPlug app={NONE} />)
    expect(screen.getByText('Take ctracer with you')).toBeInTheDocument()
    expect(screen.getByText(/in the app →/).closest('a')).toHaveAttribute('href', '/mobile')
  })
})
