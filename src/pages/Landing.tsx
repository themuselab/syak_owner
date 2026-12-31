import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { INQUIRY_FORM_URL, openInquiryForm } from '@/lib/inquiry';
import { Logo } from '@/components/ui/Logo';
import { track } from '@/lib/analytics';
import './partner.css';
import './landing.css';

const STEPS = [
  { title: '빈자리를 올려요', desc: '날짜와 시간, 시술만 고르면 등록이 끝나요.' },
  { title: '기다리던 손님을 찾아요', desc: '그 시간과 시술을 기다리던 근처 손님을 샥이 찾아요.' },
  { title: '바로 알림이 가요', desc: '손님은 알림에서 매장을 확인하고 예약으로 이어져요.' },
];

const FEATURES = [
  { title: '매장 조회', desc: '오늘과 최근 7일 동안 손님이 매장을 얼마나 봤는지 확인해요.' },
  { title: '사진과 시술 가격', desc: '손님에게 보이는 포트폴리오와 가격을 직접 관리해요.' },
  { title: '핫딜 빈자리', desc: '급하게 채우고 싶은 자리에는 할인율을 정해 올릴 수 있어요.' },
];

export function Landing() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  // ?inquiry=1 로 들어오면(예전 도입문의 링크) 구글폼으로 보낸다 — 자동 새 탭은 팝업 차단돼서 현재 탭 이동
  useEffect(() => {
    if (params.get('inquiry') === '1') { params.delete('inquiry'); setParams(params, { replace: true }); window.location.href = INQUIRY_FORM_URL; }
  }, [params, setParams]);

  const actions = (place: 'hero' | 'bottom') => (
    <div className="landing-actions">
      <button className="landing-primary" onClick={() => { track('owner_cta_click', { placement: `${place}_start` }); nav('/login'); }}>
        로그인하고 시작하기
      </button>
      <button className="landing-secondary" onClick={() => { track('owner_cta_click', { placement: `${place}_inquiry` }); openInquiryForm(place); }}>
        구글폼으로 도입 문의하기
      </button>
      <p className="landing-note">파트너가 되고 싶으신가요? 구글폼을 남기시면 연락드려요.</p>
    </div>
  );

  return (
    <div className="landing">
      <header className="landing-wrap landing-top">
        <Link to="/" aria-label="샥 사장님 홈" className="text-2xl"><Logo /></Link>
        <button onClick={() => openInquiryForm('header')}>파트너 도입 문의</button>
        <button className="landing-login" onClick={() => nav('/login')}>로그인</button>
      </header>

      <main>
        <section className="landing-wrap landing-hero">
          <div>
            <h1>비어버린 자리,<br />그냥 두지 마세요</h1>
            <p>예약이 취소된 시간을 올리면, 그 시간을 기다리던 근처 손님에게 샥이 바로 알려드려요.</p>
            {actions('hero')}
          </div>
          <PortalPreview />
        </section>

        <section className="landing-wrap landing-block">
          <h2>빈자리만 올리면, 나머지는 샥이 <em>삭-</em></h2>
          <ol className="landing-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span aria-hidden="true">{i + 1}</span>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-wrap landing-block">
          <h2>매장 관리도 한곳에서</h2>
          <dl className="landing-features">
            {FEATURES.map((f) => (
              <div key={f.title}><dt>{f.title}</dt><dd>{f.desc}</dd></div>
            ))}
          </dl>
        </section>

        <section className="landing-wrap landing-block landing-end">
          <h2>버려지는 예약 시간을, 오늘의 매출로</h2>
          {actions('bottom')}
        </section>
      </main>

      <footer className="landing-wrap landing-foot">
        <nav aria-label="하단 메뉴">
          <a href="/guide/">노쇼·빈자리 가이드</a>
          <a href="https://www.themuselab.kr/terms">이용약관</a>
          <a href="https://www.themuselab.kr/privacy">개인정보처리방침</a>
        </nav>
        <small>© 2026 Muse Lab Inc.</small>
      </footer>
    </div>
  );
}

/** 로그인 뒤 만나는 사장님 홈(PartnerHome)을 줄여 보여주는 예시. 값은 실제 매장 데이터가 아니다. */
function PortalPreview() {
  const bars = [18, 24, 15, 29, 33, 26, 42];
  return (
    <figure className="landing-preview">
      <figcaption>예시 화면</figcaption>
      <div className="landing-shop">
        <span className="landing-round">샥</span>
        <div><strong>샥네일</strong><small className="ok">● 매장 연결 완료</small></div>
        <span className="landing-round bell"><Bell size={20} aria-hidden="true" /><i /></span>
      </div>
      <strong className="landing-count">오늘 매장 조회 <em>42회</em></strong>
      <div className="partner-chart" aria-hidden="true">
        {bars.map((v, i) => (
          <div key={i}>{v}<div style={{ height: v * 1.6, backgroundColor: v === 42 ? 'var(--pink)' : 'var(--partner-line)' }} /></div>
        ))}
      </div>
      <div className="landing-slot">
        <div><strong>15:00 – 16:30</strong><small>젤네일</small></div>
        <span>알림 완료</span>
      </div>
      <div className="landing-slot">
        <div><strong>18:00 – 19:00</strong><small>원컬러</small></div>
        <span className="ok">예약 완료</span>
      </div>
    </figure>
  );
}
