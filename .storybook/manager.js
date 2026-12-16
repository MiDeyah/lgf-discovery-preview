import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';

addons.setConfig({
  theme: create({
    base: 'light', brandTitle: 'Faraway design system', brandUrl: './', brandImage: './assets/logo-lets-go-faraway.webp',
    appBg: '#f7f2e8', appContentBg: '#ffffff', barBg: '#fffcf5', colorPrimary: '#173fb6', colorSecondary: '#173fb6', textColor: '#10283d', appBorderRadius: 8,
  }),
  sidebar: { showRoots: false },
});
