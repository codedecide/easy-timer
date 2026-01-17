import { loadTabIdentifier } from '@/utils/tab';

export default defineBackground(() => {
  console.log('EasyTimer background service worker started');

  browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message === 'get-tab-identifier') {
      const tabIdentifier = loadTabIdentifier(sender.tab);
      console.log('get tab identifier:', tabIdentifier)
      return sendResponse({ currentTabIdentifier: tabIdentifier });
      // return Promise.resolve(tabIdentifier);
    }
  });
});
