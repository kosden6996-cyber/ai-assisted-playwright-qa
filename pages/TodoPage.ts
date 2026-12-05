import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Page object for the TodoMVC demo app.
 * All locators live here: specs talk to the page only through these methods,
 * so a UI change is fixed in one place instead of in every test.
 */
export class TodoPage {
  readonly newTodo: Locator;
  readonly items: Locator;
  readonly titles: Locator;
  readonly counter: Locator;
  readonly clearCompleted: Locator;

  constructor(private readonly page: Page) {
    this.newTodo = page.getByPlaceholder('What needs to be done?');
    this.items = page.getByTestId('todo-item');
    this.titles = page.getByTestId('todo-title');
    this.counter = page.getByTestId('todo-count');
    this.clearCompleted = page.getByRole('button', { name: 'Clear completed' });
  }

  /** FAULT is set only by the mutation check, which runs the suite against a deliberately broken app. */
  async open(): Promise<void> {
    const fault = process.env.FAULT;
    await this.page.goto(fault ? `./?fault=${encodeURIComponent(fault)}#/` : './#/');
    await expect(this.newTodo).toBeVisible();
  }

  async add(...texts: string[]): Promise<void> {
    for (const text of texts) {
      await this.newTodo.fill(text);
      await this.newTodo.press('Enter');
    }
  }

  item(text: string): Locator {
    return this.items.filter({ hasText: text });
  }

  async complete(text: string): Promise<void> {
    await this.item(text).getByRole('checkbox').check();
  }

  async filter(name: 'All' | 'Active' | 'Completed'): Promise<void> {
    await this.page.getByRole('link', { name }).click();
  }

  async reload(): Promise<void> {
    await this.page.reload();
    await expect(this.newTodo).toBeVisible();
  }
}
