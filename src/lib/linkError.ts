import { ApiError } from '@/lib/api';

export interface LinkError {
  message: string;
  /** 도입 문의 폼을 여는 버튼 문구. 없으면 다시 입력하면 되는 오류 */
  action?: string;
  /** 잠금이 풀리는 시각(ms). 그 전에는 입력을 막는다 */
  lockedUntil?: number;
  /** 이미 내 매장인 코드면 그 매장 */
  shopId?: string;
}

/** 매장 인증 코드 오류를 사장님이 다음에 할 일이 보이는 문구로 바꾼다 */
export function linkError(error: unknown): LinkError {
  if (!(error instanceof ApiError)) return { message: '연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.' };
  const details = (error.details ?? {}) as { remaining?: number; lockedUntil?: string; shopId?: string };
  switch (error.code) {
    case 'PARTNER_CODE_INVALID':
      return {
        message: details.remaining
          ? `코드가 맞지 않아요. ${details.remaining}번 더 틀리면 10분 동안 입력할 수 없어요.`
          : '코드가 맞지 않아요. 다시 확인해 주세요.',
      };
    case 'PARTNER_CODE_LOCKED': {
      const at = Date.parse(details.lockedUntil ?? '');
      if (Number.isNaN(at)) return { message: '코드를 5번 틀려서 잠시 입력할 수 없어요. 10분 뒤에 다시 시도해 주세요.' };
      const time = new Date(at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' });
      return { message: `코드를 5번 틀려서 잠시 입력할 수 없어요. ${time} 이후에 다시 시도해 주세요.`, lockedUntil: at };
    }
    case 'PARTNER_CODE_EXPIRED':
      return { message: '기간이 지났거나 새 코드로 바뀐 코드예요.', action: '재발급 요청' };
    case 'PARTNER_CODE_USED':
      return { message: '이미 사용한 코드예요.', action: '재발급 요청' };
    case 'SHOP_TAKEN':
      return { message: '다른 계정에 이미 연동된 매장이에요.', action: '구글폼으로 문의하기' };
    case 'SHOP_ALREADY_MINE':
      return { message: '이미 연동된 매장이에요.', shopId: details.shopId };
    default:
      return { message: error.message };
  }
}
