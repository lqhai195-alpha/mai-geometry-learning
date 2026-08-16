import type { LearningUser } from '@/components/geo-ai/auth/AuthRolePanel'
import { GeometryBrandMark } from '@/components/brand/GeometryBrandMark'
import { LandingAuthButton } from './LandingActions'
import { LandingAmbientCanvas } from './LandingAmbientCanvas'
import { LearningAuthDialog } from './LearningAuthDialog'
import { LandingHeroVisual } from './LandingHeroVisual'
import { LandingShapeProvider } from './LandingShapeProvider'
import { LandingShapeTeaser } from './LandingShapeTeaser'

export function PublicLanding({
  user,
  nextPath,
  autoOpenAuth,
}: {
  user: LearningUser | null
  nextPath: string | null
  autoOpenAuth: boolean
}) {
  return (
    <LandingShapeProvider>
      <div className="landing-page">
      <LandingAmbientCanvas />
      <header className="landing-header">
        <a href="#main-content" className="landing-brand" aria-label="Hình học 3D - trang chủ">
          <GeometryBrandMark className="landing-brand-mark" />
          <span><b>Hình học 3D</b><small>phòng thí nghiệm hình học</small></span>
        </a>
        <nav aria-label="Điều hướng trang chủ">
          <a href="#cach-hoc">Cách học</a>
          <LandingAuthButton className="landing-nav-cta" />
        </nav>
      </header>

      <main id="main-content">
        <section className="landing-hero" aria-labelledby="landing-hero-title">
          <div className="landing-hero-copy">
            <p>Hình học tương tác cho Khối 7-9</p>
            <h1 id="landing-hero-title" aria-label="Chạm vào hình. Hiểu bằng mắt."><span>Chạm vào hình.</span><span>Hiểu bằng mắt.</span></h1>
            <p>Xoay, nghe và thử để hình học trở nên rõ ràng hơn.</p>
            <div className="landing-hero-actions">
              <LandingAuthButton className="landing-primary-cta" />
              <a href="#cach-hoc">Xem cách học</a>
            </div>
          </div>

          <LandingHeroVisual />
        </section>

        <section id="cach-hoc" className="landing-learning-story" aria-labelledby="learning-story-title">
          <header>
            <h2 id="learning-story-title" aria-label="Một hành trình học có thể chạm vào.">Một hành trình học<br />có thể chạm vào.</h2>
            <p>Không học thuộc trước. Em quan sát, tự phát hiện, rồi luyện tập để nhớ lâu.</p>
          </header>
          <div className="landing-story-flow">
            <article>
              <div className="landing-story-symbol observe-symbol" aria-hidden="true"><span /><span /><span /></div>
              <h3>Quan sát</h3>
              <p>Xoay mô hình, chạm vào mặt, cạnh và đỉnh để nhìn rõ cấu trúc.</p>
            </article>
            <article>
              <div className="landing-story-symbol understand-symbol" aria-hidden="true"><span>6</span><i>12</i><b>8</b></div>
              <h3>Hiểu</h3>
              <p>Nghe giải thích ngắn, xem ký hiệu và nối mô hình với công thức.</p>
            </article>
            <article>
              <div className="landing-story-symbol practice-symbol" aria-hidden="true"><span>?</span><i>✓</i></div>
              <h3>Luyện tập</h3>
              <p>Trong từng bài, xem ví dụ, làm 10 câu ngẫu nhiên và đọc lời giải sau khi nộp.</p>
            </article>
          </div>
        </section>

        <LandingShapeTeaser />

        <section className="landing-final-cta" aria-labelledby="landing-final-title">
          <div>
            <h2 id="landing-final-title" aria-label="Mỗi lần hiểu thêm một điều nhỏ.">Mỗi lần hiểu thêm<br />một điều nhỏ.</h2>
            <p>Tiến trình và kết quả được lưu theo tài khoản học sinh. Thầy cô theo dõi trong khu vực quản trị riêng.</p>
          </div>
          <LandingAuthButton className="landing-primary-cta" />
        </section>
      </main>

      <LearningAuthDialog user={user} nextPath={nextPath} autoOpen={autoOpenAuth} />
      </div>
    </LandingShapeProvider>
  )
}
