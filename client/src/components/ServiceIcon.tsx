import { Crown, Gift, Heart, PartyPopper, Sparkles, Stars } from 'lucide-react';

export function ServiceIcon({ name }: { name: string }) {
  switch (name) {
    case 'balloon':
      return <PartyPopper size={22} />;
    case 'sparkles':
      return <Sparkles size={22} />;
    case 'heart':
      return <Heart size={22} />;
    case 'gift':
      return <Gift size={22} />;
    case 'crown':
      return <Crown size={22} />;
    case 'stars':
    default:
      return <Stars size={22} />;
  }
}
