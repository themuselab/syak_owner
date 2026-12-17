import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { request } from '@/lib/api';
import { PartnerPage } from '@/components/layout/PartnerPage';

export type Menu = { id: string; name: string; price: number };
type Photo = {
  id: string;
  url: string;
  status: string;
  reason?: string;
  service?: string;
};
const base = '/owner/manage/';
export const menus = () => request<Menu[]>(base + 'services');

export default function Manage() {
  const qc = useQueryClient();
  const prices = useQuery({ queryKey: ['prices'], queryFn: menus });
  const photos = useQuery({
    queryKey: ['partnerPhotos'],
    queryFn: () => request<Photo[]>(base + 'photos'),
    refetchInterval: 180000,
  });
  const [edit, setEdit] = useState<Menu>();
  const [file, setFile] = useState('');
  const [msg, setMsg] = useState('');
  const [reading, setReading] = useState(false);
  const save = useMutation({
    mutationFn: ({ path, body }: { path: string; body?: object }) =>
      request(base + path, {
        method: body ? 'POST' : 'DELETE',
        body: JSON.stringify(body ?? {}),
      }),
    onSuccess: (_, v) => {
      setMsg(
        v.path === 'photos'
          ? '검수를 신청했어요. 승인되면 피드에 표시됩니다.'
          : '저장했어요.',
      );
      setEdit(undefined);
      if (v.path === 'photos') setFile('');
      for (const key of ['prices', 'partnerPhotos', 'my-portfolio'])
        void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (e) => setMsg(e.message),
  });
  return (
    <PartnerPage>
      <header>
        <Link to="/dashboard" aria-label="뒤로">
          ‹
        </Link>
        <h1>시술 가격과 사진 관리</h1>
      </header>
      <h3>시술별 정가</h3>
      {prices.isError && (
        <button onClick={() => prices.refetch()}>가격 다시 불러오기</button>
      )}
      {prices.data?.map((m) => (
        <div className="shopline flex" key={m.id}>
          <strong>
            {m.name} · {m.price.toLocaleString()}원
          </strong>
          <div className="mt-2 flex gap-6 text-sm">
            <button onClick={() => setEdit(m)}>수정</button>
            <button
              disabled={save.isPending}
              onClick={() => {
                if (
                  confirm(
                    '이 시술의 가격을 삭제할까요? 기존 빈자리의 등록 가격은 유지됩니다.',
                  )
                )
                  save.mutate({ path: 'services/' + m.id });
              }}
            >
              삭제
            </button>
          </div>
        </div>
      ))}
      <form
        key={edit?.id || prices.dataUpdatedAt}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save.mutate({
            path: 'services',
            body: {
              id: edit?.id,
              name: f.get('name'),
              price: Number(f.get('price')),
            },
          });
        }}
      >
        <label>
          시술명
          <input
            required
            name="name"
            maxLength={60}
            defaultValue={edit?.name}
            placeholder="예시 · 젤네일 원컬러"
          />
        </label>
        <label>
          가격 (원)
          <input
            required
            name="price"
            type="number"
            min={1}
            max={100000000}
            defaultValue={edit?.price}
            inputMode="numeric"
          />
        </label>
        <button className="primary" disabled={save.isPending}>
          {edit ? '가격 수정' : '시술 추가'}
        </button>
        {edit && (
          <button type="button" onClick={() => setEdit(undefined)}>
            수정 취소
          </button>
        )}
      </form>
      <h3 id="upload">포트폴리오 등록</h3>
      {!prices.data?.length ? (
        <small>먼저 시술과 가격을 등록해 주세요.</small>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            save.mutate({
              path: 'photos',
              body: {
                serviceId: f.get('service'),
                image: file,
                consent: f.has('consent'),
              },
            });
          }}
        >
          <label>
            사진 속 시술
            <select name="service" required>
              {prices.data.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.price.toLocaleString()}원
                </option>
              ))}
            </select>
          </label>
          <label>
            사진 선택 · 최대 2.7MB
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={reading || save.isPending}
              onChange={(e) => {
                const f = e.target.files?.[0];
                setFile('');
                setMsg('');
                if (!f) return;
                if (f.size > 2700000) {
                  setMsg('2.7MB 이하의 사진을 선택해 주세요.');
                  return;
                }
                setReading(true);
                const reader = new FileReader();
                reader.onload = () => setFile(String(reader.result));
                reader.onerror = () => setMsg('사진을 읽지 못했어요.');
                reader.onloadend = () => setReading(false);
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {file && (
            <img
              className="mt-4 max-h-64 rounded-xl"
              src={file}
              alt="등록할 사진"
            />
          )}
          <label>
            <input type="checkbox" name="consent" required /> 게시 권한이 있고
            얼굴과 개인정보가 노출되지 않은 사진입니다.
          </label>
          <button
            className="primary"
            disabled={!file || save.isPending || reading}
          >
            사진 검수 신청
          </button>
        </form>
      )}
      {msg && (
        <button
          role="status"
          className="sticky bottom-4 mt-3 w-full rounded-xl bg-white p-4 text-gray-900"
          onClick={() => setMsg('')}
        >
          {msg} ×
        </button>
      )}
      <h3>내가 등록한 사진</h3>
      {photos.isError && (
        <button onClick={() => photos.refetch()}>사진 다시 불러오기</button>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.data?.map((p) => (
          <div key={p.id}>
            <img
              loading="lazy"
              className="aspect-square w-full rounded-xl object-cover"
              src={p.url}
              alt={p.service || '시술 사진'}
            />
            <small>
              {p.service} ·{' '}
              {p.status === 'approved'
                ? '승인'
                : p.status === 'pending'
                  ? '검토 중'
                  : '반려'}
            </small>
            {p.reason && <small>{p.reason}</small>}
            <button
              className="py-3 text-sm text-pink-300"
              disabled={save.isPending}
              onClick={() => {
                if (confirm('등록한 사진을 삭제할까요?'))
                  save.mutate({ path: 'photos/' + p.id });
              }}
            >
              사진 삭제
            </button>
          </div>
        ))}
      </div>
    </PartnerPage>
  );
}
