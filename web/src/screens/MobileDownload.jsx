import Card from '../components/Card'
import { StoreButtons } from '../components/MobileAppPlug'
import { MOBILE_APP, MOBILE_APP_FEATURES } from '../lib/mobileApp'

// The mobile app page: what the paid app adds, and where to get it.
export default function MobileDownload({ app = MOBILE_APP }) {
  return (
    <div className="screen">
      <Card className="app-hero">
        <div className="hero-eyebrow">Claude Certification Tracer for iOS and Android</div>
        <h2 className="hero-title">Study anywhere, even offline</h2>
        <p className="app-lead">
          The app carries every certification on this site: the domain reading material, practice drills from the
          full question bank, and flash cards. It is a one-time purchase in the store
          {app.price ? ` (${app.price})` : ''}, with no subscription, no account and nothing to unlock inside.
          This website stays free.
        </p>
        <p className="app-lead">
          It is an independent study app, not affiliated with, endorsed by or sponsored by Anthropic.
        </p>
        <StoreButtons app={app} />
      </Card>

      <div className="app-feature-grid">
        {MOBILE_APP_FEATURES.map((f) => (
          <Card key={f.title} className="app-feature">
            <h3>{f.title}</h3>
            <p>{f.desc}</p>
          </Card>
        ))}
      </div>

    </div>
  )
}
