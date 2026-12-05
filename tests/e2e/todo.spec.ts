import { expect, test } from '@playwright/test';
import { TodoPage } from '../../pages/TodoPage';

test.describe('Todo list', () => {
  let todo: TodoPage;

  test.beforeEach(async ({ page }) => {
    todo = new TodoPage(page);
    await todo.open();
  });

  test('@TC-001 adds a new item and shows it in the list', async () => {
    await todo.add('Review AI-generated test');

    await expect(todo.titles).toHaveText(['Review AI-generated test']);
    await expect(todo.counter).toContainText('1');
    await expect(todo.newTodo).toBeEmpty();
  });

  test('@TC-002 keeps the order of several items', async () => {
    await todo.add('Write spec', 'Generate draft', 'Review and merge');

    await expect(todo.titles).toHaveText(['Write spec', 'Generate draft', 'Review and merge']);
    await expect(todo.counter).toContainText('3');
  });

  test('@TC-003 filters active and completed items', async () => {
    await todo.add('Open issue', 'Fixed bug');
    await todo.complete('Fixed bug');

    await expect(todo.item('Fixed bug')).toHaveClass(/completed/);
    await expect(todo.counter).toContainText('1');

    await todo.filter('Active');
    await expect(todo.titles).toHaveText(['Open issue']);

    await todo.filter('Completed');
    await expect(todo.titles).toHaveText(['Fixed bug']);

    await todo.filter('All');
    await expect(todo.items).toHaveCount(2);
  });

  test('@TC-004 clears completed items only', async () => {
    await todo.add('Keep me', 'Remove me');
    await todo.complete('Remove me');

    await todo.clearCompleted.click();

    await expect(todo.titles).toHaveText(['Keep me']);
    await expect(todo.clearCompleted).toBeHidden();
  });

  test('@TC-005 keeps items after a page reload', async () => {
    await todo.add('Persisted item');
    await todo.complete('Persisted item');

    await todo.reload();

    await expect(todo.titles).toHaveText(['Persisted item']);
    await expect(todo.item('Persisted item')).toHaveClass(/completed/);
  });

  test('@TC-006 does not create an item from empty input', async () => {
    await todo.newTodo.press('Enter');
    await todo.add('   ');

    await expect(todo.items).toHaveCount(0);
  });
});
