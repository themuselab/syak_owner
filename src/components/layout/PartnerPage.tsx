import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/ui/Logo';
import { openInquiryForm } from '@/lib/inquiry';
import '@/pages/partner.css';

type Props = { children: ReactNode };

export function PartnerPage({ children, auth = false }: Props & { auth?: boolean }) {
  return (
    <main className="partner">
      <div className={auth ? 'partner-body auth-body' : 'partner-body'}>{children}</div>
    </main>
  );
}

export function PartnerAuthPage({ children }: Props) {
  return (
    <PartnerPage auth>
      <div className="partner-auth">
        <header>
          <Link to="/" aria-label="샥 홈" className="text-2xl"><Logo /></Link>
          <button className="ml-auto text-sm" onClick={() => openInquiryForm('login_header')}>파트너 도입 문의</button>
        </header>
        <div className="m-auto w-full max-w-sm py-10">{children}</div>
      </div>
    </PartnerPage>
  );
}
