import { isProviderVisible } from '@/lib/social';
import { useOwnerLogin } from '@/app/useOwnerLogin';
import { SocialButtons } from '@/shared/consumer/SocialButtons';

export function SocialLoginButtons() {
  const login = useOwnerLogin();
  const busy = login.isPending || login.isSuccess;
  return (
    <div className="mt-8 flex flex-col gap-2" aria-busy={busy}>
      <SocialButtons apple={isProviderVisible('apple')} busy={busy}
        onProvider={provider => login.mutate(provider)} />
      {login.error && <p role="alert">{login.error.message || '로그인을 다시 시도해주세요.'}</p>}
    </div>
  );
}
