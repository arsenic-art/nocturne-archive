import fs from 'node:fs/promises';
import path from 'node:path';
import { ENV } from '../config/env';
import { ingestPoemHtml } from '../services/ingestHtml';

async function main() {
  const samplePath = path.join(ENV.REPO_ROOT, 'samples', 'poem.html');
  console.log(`Reading sample HTML from: ${samplePath}`);
  const rawHtml = await fs.readFile(samplePath, 'utf8');

  const result = await ingestPoemHtml(rawHtml);

  console.log('\n--- Ingestion Preview Result ---');
  console.log('Suggested Title:', result.suggestedTitle);
  console.log('Suggested Slug:', result.suggestedSlug);
  console.log('Slide Count:', result.slides.length);

  for (const slide of result.slides) {
    console.log(`\n[Slide ${slide.order}]`);
    console.log('  tone:', slide.tone);
    console.log('  tag:', slide.tag);
    console.log('  imageUrl:', slide.imageUrl);
    console.log('  thumbUrl:', slide.thumbUrl);
    console.log('  contains data:image/ base64?:', slide.html.includes('data:image/'));
    console.log('  contains <script>?:', /<script/i.test(slide.html));
    console.log('  contains download-btn?:', slide.html.includes('download-btn'));
    console.log('  contains onclick?:', /onclick/i.test(slide.html));
    console.log('  poemText preview:\n    ' + slide.poemText.split('\n').slice(0, 6).join('\n    '));
  }
}

main().catch((err) => {
  console.error('Ingestion test failed:', err);
  process.exit(1);
});
