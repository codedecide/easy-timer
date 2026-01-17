import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  manifest: {
    permissions: ['storage', 'activeTab'],
    name: 'EasyTimer',
    description: 'A clean, lightweight countdown timer extension',
    action: {
      default_title: 'EasyTimer',
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        96: 'icon/96.png',
        128: 'icon/128.png',
      },
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      96: 'icon/96.png',
      128: 'icon/128.png',
    },
    web_accessible_resources: [
      {
        resources: ['icon/*.png'],
        matches: ['*://*/*'],
      },
    ],
  },
});
