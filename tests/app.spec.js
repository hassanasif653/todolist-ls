const { test, expect } = require('@playwright/test');

test('页面加载测试', async ({ page }) => {
  await page.goto('http://localhost:53193');
  await expect(page).toHaveTitle('智能便签管理系统');
  await expect(page.locator('h1')).toContainText('智能便签管理系统');
});

test('添加便签测试', async ({ page }) => {
  await page.goto('http://localhost:53193');
  
  await page.fill('#noteTitle', '测试便签');
  await page.fill('#noteContent', '这是一个测试便签的内容');
  await page.click('.btn-primary');
  
  await expect(page.locator('.note-card')).toHaveCount(1);
  await expect(page.locator('.note-title')).toContainText('测试便签');
  await expect(page.locator('.note-content')).toContainText('这是一个测试便签的内容');
});

test('搜索便签测试', async ({ page }) => {
  await page.goto('http://localhost:53193');
  
  await page.fill('#noteTitle', '测试便签1');
  await page.fill('#noteContent', '内容1');
  await page.click('.btn-primary');
  
  await page.fill('#noteTitle', '测试便签2');
  await page.fill('#noteContent', '内容2');
  await page.click('.btn-primary');
  
  await page.fill('#searchInput', '测试便签1');
  await expect(page.locator('.note-card')).toHaveCount(1);
  await expect(page.locator('.note-title')).toContainText('测试便签1');
  
  await page.fill('#searchInput', '');
  await expect(page.locator('.note-card')).toHaveCount(2);
});

test('标记便签完成测试', async ({ page }) => {
  await page.goto('http://localhost:53193');
  
  await page.fill('#noteTitle', '测试便签');
  await page.click('.btn-primary');
  
  await page.click('.note-actions button:nth-child(2)');
  await expect(page.locator('.note-card')).toHaveClass(/completed/);
  await expect(page.locator('.status-badge')).toContainText('已完成');
});

test('删除便签测试', async ({ page }) => {
  await page.goto('http://localhost:53193');
  
  await page.fill('#noteTitle', '测试便签');
  await page.click('.btn-primary');
  
  await page.on('dialog', dialog => dialog.accept());
  await page.click('.note-actions button:nth-child(3)');
  await expect(page.locator('.note-card')).toHaveCount(0);
});