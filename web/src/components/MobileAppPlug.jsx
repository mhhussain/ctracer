import { Link } from 'react-router-dom'
import Card from './Card'
import Pill from './Pill'
import { MOBILE_APP, MOBILE_APP_FEATURES, isMobileAppLive } from '../lib/mobileApp'

export function StoreButtons({ app = MOBILE_APP }) {
  if (!isMobileAppLive(app)) {
    return <p className="muted-sm app-soon">Coming soon to the App Store and Google Play.</p>
  }
  return (
    <div className="app-stores">
      {app.appStoreUrl && (
        <a className="primary-btn" href={app.appStoreUrl} target="_blank" rel="noopener noreferrer">
          Get it on the App Store
        </a>
      )}
      {app.playStoreUrl && (
        <a className="primary-btn" href={app.playStoreUrl} target="_blank" rel="noopener noreferrer">
          Get it on Google Play
        </a>
      )}
    </div>
  )
}

// Dashboard card that points to the paid mobile app.
export default function MobileAppPlug({ app = MOBILE_APP }) {
  return (
    <Card className="dash-app">
      <div className="card-head">
        <h3>Claude Certification Tracer on your phone</h3>
        {app.price ? <Pill tone="accent">{app.price}</Pill> : <Pill tone="neutral" dim>iOS · Android</Pill>}
      </div>
      <p className="app-lead">
        The mobile app has every exam's study material offline, plus practice drills and flash cards for the minutes in between.
      </p>
      <div className="app-feature-row">
        {MOBILE_APP_FEATURES.map((f) => (
          <span key={f.title} className="app-chip">{f.title}</span>
        ))}
      </div>
      <div className="app-actions">
        <StoreButtons app={app} />
        <Link className="link-btn" to="/mobile">What&rsquo;s in the app →</Link>
      </div>
    </Card>
  )
}
