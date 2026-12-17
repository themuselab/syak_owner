import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/lib/api';
import { useAuth } from '@/app/auth';
import { PartnerPage } from '@/components/layout/PartnerPage';

type Shop = { id: string; name: string; address: string };
type State = {
  enabled: boolean;
  version: string;
  latest?: { status: string; name: string; reason?: string };
};
const base = '/owner/applications';

export default function Apply() {
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [shop, setShop] = useState<Shop>();
  const [sent, setSent] = useState(false);
  const { me } = useAuth();
  const state = useQuery({
    queryKey: ['application', me?.id],
    queryFn: () => request<State>(base),
    staleTime: 0,
  });
  const latest = state.data?.latest;
  const enabled = state.data?.enabled === true;
  const shops = useQuery({
    queryKey: ['apply-shops', search],
    enabled: enabled && search.length >= 2,
    queryFn: () =>
      request<Shop[]>(base + '/shops?q=' + encodeURIComponent(search)),
  });
  const submit = useMutation({
    mutationFn: async (form: FormData) => {
      const file = form.get('document');
      if (
        !enabled ||
        state.isFetching ||
        !shop ||
        !(file instanceof File) ||
        !['image/png', 'image/jpeg'].includes(file.type) ||
        file.size > 1024 * 1024
      )
        throw new Error('1MB 이하의 PNG 또는 JPG 파일을 선택해 주세요.');
      const image = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('사진을 읽을 수 없습니다.'));
        reader.readAsDataURL(file);
      });
      await request(base, {
        method: 'POST',
        body: JSON.stringify({
          shopId: shop.id,
          image,
          bank: form.get('bank'),
          account: form.get('account'),
          holder: form.get('holder'),
          version: state.data?.version,
          consent: form.has('consent'),
        }),
      });
    },
    onSuccess: () => {
      setShop(undefined);
      setSent(true);
      void state.refetch();
    },
  });
  const waiting = latest && latest.status !== 'rejected';
  return (
    <PartnerPage>
      <header>
        <Link to="/link" aria-label="뒤로">
          ‹
        </Link>
        <h1>
          {waiting
            ? '신청 내역'
            : shop || !enabled
              ? '파트너샵 신청'
              : '내 샵 찾기'}
        </h1>
      </header>
      {state.isLoading ? (
        '확인 중…'
      ) : state.isError ? (
        <button onClick={() => state.refetch()}>
          접수 상태 확인 실패 · 재시도
        </button>
      ) : waiting ? (
        <section>
          <h2>{latest.name}</h2>
          {latest.status === 'approved' ? (
            <button className="primary" onClick={() => location.assign('/dashboard')}>
              승인 완료 · 대시보드 열기
            </button>
          ) : (
            '신청 내용을 검토 중이에요.'
          )}
          <button onClick={() => state.refetch()}>상태 새로고침</button>
        </section>
      ) : (
        <>
          {latest && <p>반려 사유 · {latest.reason}</p>}
          {!enabled ? (
            <p role="status">
              약관 준비 중이에요. 아직 서류와 계좌 정보를 받지 않아요.
            </p>
          ) : (
            <p>테스트 전용 · 가상 서류와 계좌만 사용해 주세요.</p>
          )}
          {enabled && !shop ? (
            <>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearch(q.trim());
                }}
              >
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="매장명 두 글자 이상"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <button className="primary">샵 검색</button>
              </form>
              {shops.isError && '검색에 실패했어요.'}
              {shops.isFetching
                ? '검색 중…'
                : shops.data?.length === 0
                  ? '검색 결과가 없어요. 매장명을 확인해 주세요.'
                  : shops.data?.map((s) => (
                      <button
                        key={s.id}
                        className="shopline"
                        onClick={() => setShop(s)}
                      >
                        {s.name}
                        <small>{s.address}</small>
                      </button>
                    ))}
            </>
          ) : (
            <form
              autoComplete="off"
              onSubmit={(e) => {
                e.preventDefault();
                submit.mutate(new FormData(e.currentTarget));
              }}
            >
              {shop && (
                <section>
                  {shop.name}
                  <small>{shop.address}</small>
                  <button type="button" onClick={() => setShop(undefined)}>
                    다시 찾기
                  </button>
                </section>
              )}
              <fieldset disabled={!enabled || submit.isPending}>
                <label>
                  사업자등록증 이미지 업로드
                  <input
                    type="file"
                    name="document"
                    accept="image/jpeg,image/png"
                    required
                  />
                  <small>JPG, PNG · 최대 1MB</small>
                </label>
                <label>
                  정산 은행
                  <select required name="bank" defaultValue="">
                    <option value="" disabled>
                      은행 선택
                    </option>
                    {[
                      '국민',
                      '신한',
                      '우리',
                      '하나',
                      '농협',
                      '기업',
                      '카카오뱅크',
                      '토스뱅크',
                      '케이뱅크',
                    ].map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </label>
                <label>
                  계좌번호
                  <input
                    inputMode="numeric"
                    name="account"
                    pattern="[0-9]{8,20}"
                    required
                    placeholder="숫자만 입력해 주세요"
                  />
                </label>
                <label>
                  예금주
                  <input
                    required
                    name="holder"
                    maxLength={50}
                    placeholder="예금주명"
                  />
                </label>
                <aside>
                  입점 혜택
                  <br />✓ 입점 무료
                  <br />✓ 포트폴리오 관리 무료
                  <br />✓ 빈자리 등록 시 손님 피드 상단 노출 예정
                </aside>
                <label>
                  <input type="checkbox" required name="consent" /> 파트너
                  이용약관 및 정산 정책 동의 (필수) · 테스트
                </label>
                <button className="primary">
                  {submit.isPending ? '처리 중…' : '파트너 신청'}
                </button>
              </fieldset>
              {submit.error && <p role="alert">{submit.error.message}</p>}
            </form>
          )}
        </>
      )}
      {sent && (
        <div className="partner-cover">
          <section role="dialog" aria-modal="true">
            <h2>✓ 신청이 완료되었어요</h2>
            <p>신청 내역에서 검토 결과를 확인할 수 있어요.</p>
            <button
              className="primary"
              onClick={() => {
                setSent(false);
                submit.reset();
              }}
            >
              신청 내역 보러 가기
            </button>
          </section>
        </div>
      )}
    </PartnerPage>
  );
}
