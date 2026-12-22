import Card from '../components/Card'
import Pill from '../components/Pill'
import { StoreButtons } from '../components/MobileAppPlug'
import { MOBILE_APP, MOBILE_APP_FEATURES } from '../lib/mobileApp'

// The mobile app page: what the paid app adds, and where to get it.
export default function MobileDownload({ app = MOBILE_APP }) {
  return (
    <div className="screen">
      <Card className="app-hero">
        <div className="hero-eyebrow">ctracer for iOS and Android</div>
        <h2 className="hero-title">Study anywhere, even offline</h2>
        <p className="app-lead">
          The app carries every certification in ctracer: the study material, all mock papers, flash cards and
          practice drills. It is a one-time purchase in the store{app.price ? ` (${app.price})` : ''}, with no
          subscription and nothing to unlock inside. This website stays free.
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

      <Card className="app-sync">
        <div className="card-head">
          <h3>Same account, same history</h3>
          <Pill tone="neutral" dim>optional</Pill>
        </div>
        <p className="muted-sm">
          Sign in on the app with the email and password you use here. Mocks you sit on your phone show in your
          practice history on the web, and your web mocks show on the phone. Phone scores never go on the
          leaderboard, which only counts timed mocks sat here.
        </p>
      </Card>
    </div>
  )
}
