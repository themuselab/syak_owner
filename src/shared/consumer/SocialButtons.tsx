import './social.css';
import { consumerProviders, type ConsumerProvider } from './socialProviders';
export type { ConsumerProvider } from './socialProviders';

type Props = {
  apple: boolean;
  busy?: boolean;
  onProvider?: (provider: ConsumerProvider) => void;
};

export function SocialButtons({ apple, busy, onProvider }: Props) {
  return <>
    {consumerProviders.filter(p => p.id !== 'apple' || apple).map(p => (
      <button type="button" key={p.id} className="consumer-social" disabled={busy}
        onClick={() => onProvider?.(p.id)}>
        <img src={p.icon} alt="" />{p.label}
      </button>
    ))}
  </>;
}
