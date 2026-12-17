export type ConsumerProvider = 'kakao' | 'naver' | 'apple';
export const consumerProviders: {id: ConsumerProvider; label: string; icon: string}[] = [
  {id:'apple',label:'Apple 로그인',icon:'/v2/social-apple.png'},
  {id:'kakao',label:'카카오 로그인',icon:'/v2/social-kakao.png'},
  {id:'naver',label:'네이버 로그인',icon:'/v2/social-naver.png'},
];
export function isAppleDevice(userAgent = typeof navigator === 'undefined' ? '' : navigator.userAgent) {
  return /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(userAgent) && !/Android/i.test(userAgent);
}
