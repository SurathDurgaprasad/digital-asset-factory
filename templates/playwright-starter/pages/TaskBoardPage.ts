import { type Locator, type Page } from '@playwright/test';

export class TaskBoardPage {
  readonly heading: Locator;
  readonly welcome: Locator;
  readonly newTask: Locator;
  readonly addTask: Locator;
  readonly tasks: Locator;
  readonly openCount: Locator;
  readonly signOut: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Task board' });
    this.welcome = page.locator('#welcome');
    this.newTask = page.getByLabel('New task');
    this.addTask = page.getByRole('button', { name: 'Add task' });
    this.tasks = page.getByRole('list', { name: 'Tasks' }).getByRole('listitem');
    this.openCount = page.locator('#count');
    this.signOut = page.getByRole('button', { name: 'Sign out' });
  }

  async add(text: string) {
    await this.newTask.fill(text);
    await this.addTask.click();
  }

  async markDone(text: string) {
    await this.page.getByRole('checkbox', { name: `Mark "${text}" done` }).check();
  }
}
