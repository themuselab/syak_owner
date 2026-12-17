export function QueryError({ retry }: { retry: () => unknown }) {
  return (
    <div className="p-5 text-center text-sm text-muted" role="alert">
      정보를 불러오지 못했어요.{' '}
      <button type="button" className="font-semibold underline" onClick={() => void retry()}>
        다시 시도
      </button>
    </div>
  );
}
