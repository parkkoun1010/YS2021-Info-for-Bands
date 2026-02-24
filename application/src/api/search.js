import { instance } from './index';
function getSearchResults(searchQuery) {
  return instance.get('', {
    params: { query: searchQuery },
    headers: {
      'X-Naver-Client-Id': process.env.VUE_APP_NAVER_ID,
      'X-Naver-Client-Secret': process.env.VUE_APP_NAVER_SECRET,
    },
  });
}

export { getSearchResults };
