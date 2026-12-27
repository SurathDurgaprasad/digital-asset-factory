import { test, expect } from '../fixtures/test-fixtures';

test.describe('sign in', () => {
  test('valid account reaches the task board', async ({ loginPage, boardPage, account }) => {
    await loginPage.goto();
    await loginPage.signIn(account.email, account.password);
    await expect(boardPage.heading).toBeVisible();
    await expect(boardPage.welcome).toHaveText(`Signed in as ${account.email}`);
  });

  test('wrong password shows an error and stays on sign in', async ({ loginPage, boardPage, account }) => {
    await loginPage.goto();
    await loginPage.signIn(account.email, 'not-the-password');
    await expect(loginPage.error).toHaveText('Email or password is incorrect.');
    await expect(boardPage.heading).toBeHidden();
  });

  test('empty form asks for both fields', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.submit.click();
    await expect(loginPage.error).toHaveText('Enter your email and password.');
  });
});

test.describe('task board', () => {
  test('adding and completing tasks updates the open count', async ({ signedIn }) => {
    await signedIn.add('Write test plan');
    await signedIn.add('Review defect BUG-101');
    await expect(signedIn.tasks).toHaveCount(2);
    await expect(signedIn.openCount).toHaveText('2 open tasks');

    await signedIn.markDone('Write test plan');
    await expect(signedIn.openCount).toHaveText('1 open task');
  });

  test('blank tasks are ignored', async ({ signedIn }) => {
    await signedIn.add('   ');
    await expect(signedIn.tasks).toHaveCount(0);
  });
});
