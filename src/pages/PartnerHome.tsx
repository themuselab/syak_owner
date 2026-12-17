import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bell, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { SLOT_STATUS, timeRange } from '@/lib/slot';
import { SlotFormModal } from '@/components/SlotFormModal';
import { NotificationsDropdown } from '@/components/layout/NotificationsDropdown';
import { PartnerPage } from '@/components/layout/PartnerPage';

export default function PartnerHome() {
  const [week, setWeek] = useState(false);
  const [bell, setBell] = useState(false);
  const [create, setCreate] = useState(false);
  const dash = useQuery({
    queryKey: ['dashboard'],
    queryFn: api.dashboard.get,
  });
  const shop = useQuery({ queryKey: ['shop'], queryFn: api.shop.get });
  const profile = useQuery({ queryKey: ['profile'], queryFn: api.profile.get });
  const notices = useQuery({
    queryKey: ['owner-notifications'],
    queryFn: api.notifications.list,
    refetchInterval: 60000,
  });
  const slots = useQuery({ queryKey: ['slots'], queryFn: api.slots.list });
  const d = dash.data;
  const bars = d?.views.daily.slice(-7) || [];
  const max = Math.max(1, ...bars.map((b) => b.value));
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
  }).format(new Date());
  const rows = slots.data?.slots
    .filter((s) => s.date === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const views = week
    ? bars.reduce((sum, b) => sum + b.value, 0)
    : d?.views.today;
  const delta = week
    ? d?.views.deltaVsPrev
    : bars.length > 1
      ? (views || 0) - bars[bars.length - 2].value
      : undefined;
  return (
    <PartnerPage>
      <header>
        <Link to="/settings" className="portrait">
          {profile.data?.profileImage ? (
            <img alt="" src={profile.data.profileImage} />
          ) : (
            shop.data?.name.slice(0, 1)
          )}
        </Link>
        <Link to="/settings">
          <strong>{shop.data?.name || '내 샵'}</strong>
          <small className="approved">● 매장 연결 완료</small>
        </Link>
        <button
          className="notice"
          aria-label="알림"
          onClick={() => setBell(!bell)}
        >
          <Bell size={20} />
          {!!notices.data?.unread && <i />}
        </button>
        {bell && (
          <div className="absolute right-0 top-0 z-30 text-gray-900">
            <NotificationsDropdown onClose={() => setBell(false)} />
          </div>
        )}
      </header>
      {dash.isError ? (
        <button onClick={() => dash.refetch()}>조회 실패 · 다시 시도</button>
      ) : !d ? (
        '불러오는 중…'
      ) : (
        <>
          <nav>
            {['오늘', '최근 7일'].map((title, i) => (
              <button
                key={title}
                aria-pressed={week === !!i}
                onClick={() => setWeek(!!i)}
              >
                {title}
              </button>
            ))}
          </nav>
          <h2>
            {week ? '최근 7일' : '오늘'} 매장 조회{' '}
            <em>
              {bars.length ? views?.toLocaleString() + '회' : '집계 대기'}
            </em>
          </h2>
          {delta !== undefined && bars.length > 0 && (
            <small>
              {week ? '직전 7일' : '어제'}보다 {Math.abs(delta)}회{' '}
              {delta > 0 ? '증가' : delta < 0 ? '감소' : '변동 없음'}
            </small>
          )}
          {bars.length > 0 && (
            <div className="partner-chart" aria-label="최근 7일 매장 조회">
              {bars.map((b) => (
                <div key={b.date}>
                  {b.value}
                  <div
                    style={{
                      height: Math.max(2, (80 * b.value) / max),
                      backgroundColor:
                        b.value === max ? '#d23e6a' : '#495057',
                    }}
                  />
                  {b.date.slice(5).replace('-', '/')}
                </div>
              ))}
            </div>
          )}
          <Link to="/reports" className="partner-metrics">
            {[
              ['즐겨찾기', d.favorites.count],
              ['오늘 등록', d.today.registered],
              ['주간 예약 표시', d.week.reservedCount],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                {v}
              </div>
            ))}
          </Link>
        </>
      )}
      <h3>지금 확인할 것</h3>
      <Link className="shopline" to="/history">
        오늘 빈자리 · 전체 내역 보기 ›
      </Link>
      {slots.isError ? (
        <button onClick={() => slots.refetch()}>다시 불러오기</button>
      ) : !rows ? (
        '확인 중…'
      ) : rows.length === 0 ? (
        <small>오늘 등록한 빈자리가 없어요.</small>
      ) : (
        rows.map((s) => (
          <Link key={s.id} className="shopline" to="/history">
            {timeRange(s.startTime, s.endTime)} ·{' '}
            {SLOT_STATUS[s.status].label}
            <small>{s.serviceItems.join(', ')}</small>
          </Link>
        ))
      )}
      <Link className="shopline" to="/manage">시술 가격과 사진 관리 ›</Link>
      <Link className="shopline" to="/portfolio">내 포트폴리오 ›</Link>
      <Link className="shopline" to="/settings">
        매장 및 시술 관리 ›
      </Link>
      <Link className="shopline" to="/reports">
        상세 리포트 ›
      </Link>
      <button
        className="partner-add"
        aria-label="빈자리 등록"
        onClick={() => setCreate(true)}
      >
        <Plus />
      </button>
      <div className="slot-panel">
        {create && <SlotFormModal open onClose={() => setCreate(false)} />}
      </div>
    </PartnerPage>
  );
}
