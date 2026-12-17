import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { request } from '@/lib/api';
import { useAuth } from '@/app/auth';
import { PartnerPage } from '@/components/layout/PartnerPage';

type Photo = {
  id: string;
  shopId: string;
  category: string;
  treatmentName: string | null;
  thumbnailUrl?: string;
  imageUrl: string;
};
type Page = { items: Photo[]; nextCursor: string | null };

export default function ShopPortfolio() {
  const shopId = useAuth().me!.shopId!;
  const [select, setSelect] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [preview, setPreview] = useState('');
  const [notice, setNotice] = useState('');
  const feed = useInfiniteQuery({
    queryKey: ['my-portfolio', shopId],
    initialPageParam: '',
    queryFn: ({ pageParam }) =>
      request<Page>(
        '/portfolios?' +
          new URLSearchParams({
            shopId,
            sort: 'latest',
            limit: '24',
            cursor: pageParam,
          }),
      ),
    getNextPageParam: (last) => last.nextCursor || undefined,
  });
  const photos =
    feed.data?.pages
      .flatMap((page) => page.items)
      .filter((photo) => photo.shopId === shopId) ?? [];
  return (
    <PartnerPage>
      <header>
        <Link to="/dashboard" aria-label="뒤로">
          ‹
        </Link>
        <h1>내 포트폴리오</h1>
        <button
          className="ml-auto text-sm"
          onClick={() => {
            setSelect(!select);
            setPicked([]);
            setNotice('');
          }}
        >
          {select ? '취소' : '선택'}
        </button>
      </header>
      <div className="partner-gallery">
        {!select && (
          <Link
            className="grid place-items-center bg-gray-700 text-2xl"
            to="/manage#upload"
            aria-label="사진 등록"
          >
            ＋
          </Link>
        )}
        {photos.map((photo) => (
          <button
            key={photo.id}
            aria-pressed={picked.includes(photo.id)}
            onClick={() => {
              if (!select) {
                setPreview(photo.imageUrl);
                return;
              }
              setPicked((prev) =>
                prev.includes(photo.id)
                  ? prev.filter((id) => id !== photo.id)
                  : [...prev, photo.id],
              );
            }}
          >
            <img
              src={photo.thumbnailUrl || photo.imageUrl}
              alt={photo.treatmentName || photo.category}
              loading="lazy"
              decoding="async"
            />
            {photo.treatmentName && <span>{photo.treatmentName}</span>}
          </button>
        ))}
      </div>
      {feed.isFetching ? (
        '불러오는 중…'
      ) : feed.isError ? (
        <button onClick={() => feed.refetch()}>다시 불러오기</button>
      ) : feed.hasNextPage ? (
        <button className="shopline" onClick={() => feed.fetchNextPage()}>
          더 보기
        </button>
      ) : !photos.length ? (
        <small>공개된 디자인이 없어요.</small>
      ) : null}
      {select && picked.length > 0 && (
        <button
          className="primary"
          onClick={async () => {
            if (
              !confirm(
                '선택한 사진을 소비자 피드에서 내릴까요? 직접 올린 원본은 사진 관리에서 삭제할 수 있어요.',
              )
            )
              return;
            try {
              await request('/owner/manage/hide', {
                method: 'POST',
                body: JSON.stringify({ ids: picked }),
              });
              setPicked([]);
              setSelect(false);
              await feed.refetch();
              setNotice('공개 목록에서 내렸어요.');
            } catch {
              setNotice('사진 숨김에 실패했어요. 다시 시도해 주세요.');
            }
          }}
        >
          선택한 사진 숨기기
        </button>
      )}
      {select && picked.length > 0 && (
        <button
          className="primary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(
                photos
                  .filter((p) => picked.includes(p.id))
                  .map((p) => new URL(p.imageUrl, location.origin).href)
                  .join('\n'),
              );
              setNotice('사진 링크를 복사했어요.');
            } catch {
              setNotice('링크를 복사하지 못했어요.');
            }
          }}
        >
          {picked.length}장 링크 복사
        </button>
      )}
      <small role="status">{notice}</small>
      {preview && (
        <div className="partner-cover">
          <section
            className="bg-gray-900"
            role="dialog"
            aria-label="사진 미리보기"
          >
            <img
              className="max-h-[60dvh] object-contain"
              alt="디자인 미리보기"
              src={preview}
            />
            <button
              className="primary"
              onClick={() => {
                setPreview('');
              }}
            >
              닫기
            </button>
          </section>
        </div>
      )}
    </PartnerPage>
  );
}
