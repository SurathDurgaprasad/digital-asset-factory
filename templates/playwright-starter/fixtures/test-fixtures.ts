import { test as base, expect } from '@playwright/test';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { LoginPage } from '../pages/LoginPage';
import { TaskBoardPage } from '../pages/TaskBoardPage';

type Account = { email: string; password: string };

type Fixtures = {
  appUrl: string;
  account: Account;
  loginPage: LoginPage;
  boardPage: TaskBoardPage;
  /** A page that is already signed in and showing the task board. */
  signedIn: TaskBoardPage;
};

export const test = base.extend<Fixtures>({
  // Point APP_URL at your own app; by default the bundled demo page is opened from disk.
  appUrl: async ({}, use) => {
    await use(process.env.APP_URL || pathToFileURL(path.join(__dirname, '..', 'demo-app', 'index.html')).href);
  },
  account: async ({}, use) => {
    await use({
      email: process.env.TEST_USER_EMAIL || 'tester@example.com',
      password: process.env.TEST_USER_PASSWORD || 'demo-pass-123',
    });
  },
  loginPage: async ({ page, appUrl }, use) => {
    await use(new LoginPage(page, appUrl));
  },
  boardPage: async ({ page }, use) => {
    await use(new TaskBoardPage(page));
  },
  signedIn: async ({ loginPage, boardPage, account }, use) => {
    await loginPage.goto();
    await loginPage.signIn(account.email, account.password);
    await expect(boardPage.heading).toBeVisible();
    await use(boardPage);
  },
});

export { expect };
