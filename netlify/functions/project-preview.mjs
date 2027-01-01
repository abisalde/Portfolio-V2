import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

const projects = new Map([
  ['content-desk.webp', 'https://mcp.abisalde.dev/'],
  ['github-profile.webp', 'https://githubgraphql.abisalde.dev/'],
  ['my-reads.webp', 'https://myreads.abisalde.dev/'],
  ['copy-paste-editor.webp', 'https://copy-paste-draftjs.vercel.app/'],
]);

export default async function preview(request, context) {
  if (request.method !== 'GET') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'GET' },
    });
  }
  const url = projects.get(context.params.project);
  if (!url) return new Response('Project not found', { status: 404 });
  const requestUrl = new URL(request.url);
  if (requestUrl.search) {
    return new Response('Preview URLs do not accept query parameters', {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  }

  let browser;
  let renderDeadline;
  try {
    browser = await puppeteer.launch({
      args: process.env.CHROME_EXECUTABLE_PATH ? [] : chromium.args,
      executablePath:
        process.env.CHROME_EXECUTABLE_PATH || (await chromium.executablePath()),
      headless: true,
      timeout: 10000,
      protocolTimeout: 15000,
    });
    renderDeadline = setTimeout(() => {
      void browser.close().catch(console.error);
    }, 20000);
    const page = await browser.newPage();
    await page.setViewport(
      context.params.project === 'copy-paste-editor.webp'
        ? { width: 960, height: 720 }
        : { width: 1600, height: 1000 },
    );
    const response = await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: 20000,
    });
    if (!response?.ok()) throw new Error('Project website is unavailable');
    await page.evaluate(async () => {
      await document.fonts.ready;
      const height = Math.min(document.documentElement.scrollHeight, 20000);
      for (let y = 0; y < height; y += 800) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      window.scrollTo(0, 0);
    });
    if (
      await page.evaluate(() => document.documentElement.scrollHeight > 20000)
    ) {
      throw new Error('Project page exceeds the preview height limit');
    }
    const image = await page.screenshot({
      type: 'webp',
      quality: 85,
      fullPage: true,
    });
    return new Response(image, {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=300',
      },
    });
  } catch (error) {
    console.error('Project preview failed', error.message);
    return new Response('Preview temporarily unavailable', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  } finally {
    clearTimeout(renderDeadline);
    await browser?.close().catch(console.error);
  }
}

export const config = {
  path: '/api/project-preview/:project',
  rateLimit: { windowLimit: 32, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
