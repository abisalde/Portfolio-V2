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

  let browser;
  try {
    browser = await puppeteer.launch({
      args: process.env.CHROME_EXECUTABLE_PATH ? [] : chromium.args,
      executablePath:
        process.env.CHROME_EXECUTABLE_PATH || (await chromium.executablePath()),
      headless: true,
    });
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
      for (let y = 0; y < document.documentElement.scrollHeight; y += 800) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      window.scrollTo(0, 0);
    });
    const image = await page.screenshot({
      type: 'webp',
      quality: 85,
      fullPage: true,
    });
    return new Response(image, {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=300',
        'Netlify-CDN-Cache-Control': 'public, s-maxage=300',
      },
    });
  } catch (error) {
    console.error('Project preview failed', error.message);
    return new Response('Preview temporarily unavailable', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  } finally {
    await browser?.close();
  }
}

export const config = { path: '/api/project-preview/:project' };
