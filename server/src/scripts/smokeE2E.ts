import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { ENV } from '../config/env';
import { createApp } from '../app';
import { VisitorModel } from '../models/Visitor';
import { hashVisitorToken } from '../middleware/visitor';

async function main() {
  await mongoose.connect(ENV.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  const app = createApp();

  await new Promise<void>((resolve, reject) => {
    const srv = app.listen(0, async () => {
      let visitorToken = '';
      try {
        const addr = srv.address();
        const port = typeof addr === 'object' && addr ? addr.port : 0;
        const base = `http://127.0.0.1:${port}`;

        // 1. Public full poems endpoint
        const poemsRes = await fetch(`${base}/api/poems/full`);
        assert.equal(poemsRes.status, 200);
        const poems = (await poemsRes.json()) as Array<{ id: string; slug: string }>;
        assert.ok(poems.length >= 1, 'Expected at least 1 seeded poem');
        const firstId = poems[0].id;

        // 2. Toggle like on & off using mirrored x-visitor-token
        const like1 = await fetch(`${base}/api/poems/${firstId}/like`, { method: 'POST' });
        assert.equal(like1.status, 200);
        visitorToken = like1.headers.get('x-visitor-token') || '';
        assert.equal(visitorToken.length, 64);
        const like1Body = (await like1.json()) as { liked: boolean };
        assert.equal(like1Body.liked, true);

        const like2 = await fetch(`${base}/api/poems/${firstId}/like`, {
          method: 'POST',
          headers: { 'x-visitor-token': visitorToken },
        });
        assert.equal(like2.status, 200);
        const like2Body = (await like2.json()) as { liked: boolean };
        assert.equal(like2Body.liked, false);

        // 3. Reserved username check
        const resCheck = (await (
          await fetch(`${base}/api/visitor/username-available?username=p1yush`)
        ).json()) as { available: boolean; reason?: string };
        assert.equal(resCheck.available, false);
        assert.equal(resCheck.reason, 'reserved');

        // 4. Admin login -> ingest-preview -> create -> edit -> delete
        const loginRes = await fetch(`${base}/api/admin/login`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ secret: ENV.ADMIN_SECRET }),
        });
        assert.equal(loginRes.status, 200);
        const { token: adminJwt } = (await loginRes.json()) as { token: string };

        const sampleSnippet = `
          <div class="slide dark">
            <img src="/assets/poems/moon-cathedral.svg" alt="moon">
            <div class="content">
              <span class="tag">Phase 3 Smoke</span>
              <div class="poem-text">line one<br>line two</div>
            </div>
          </div>`;

        const previewRes = await fetch(`${base}/api/admin/poems/ingest-preview`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminJwt}`,
          },
          body: JSON.stringify({ html: sampleSnippet }),
        });
        assert.equal(previewRes.status, 200);
        const preview = (await previewRes.json()) as {
          suggestedTitle: string;
          suggestedSlug: string;
          slides: unknown[];
        };
        assert.equal(preview.slides.length, 1);

        const createRes = await fetch(`${base}/api/admin/poems`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminJwt}`,
          },
          body: JSON.stringify({
            title: preview.suggestedTitle,
            slug: preview.suggestedSlug,
            slides: preview.slides,
            frameVariant: 'gilded-deco',
            story: {
              aboutPoem: 'Written beside a flickering lamp.',
              aboutImage: 'Shot on a foggy rooftop at dawn.',
            },
            published: false,
          }),
        });
        assert.equal(createRes.status, 201);
        const created = (await createRes.json()) as {
          id: string;
          slug: string;
          likesCount: number;
          commentsCount: number;
          slides: Array<{
            id: string;
            order: number;
            imageUrl: string;
            thumbUrl: string;
            tone: 'dark' | 'light';
            tag: string;
            poemText: string;
            html: string;
            css: string;
          }>;
          story?: { aboutPoem?: string; aboutImage?: string };
        };
        assert.equal(created.story?.aboutPoem, 'Written beside a flickering lamp.');
        assert.equal(created.story?.aboutImage, 'Shot on a foggy rooftop at dawn.');

        const editedSlide = {
          ...created.slides[0],
          html: created.slides[0].html
            .replace('line one<br>line two', 'edited verse one<br>edited verse two')
            .replace(
              '</div>',
              '<script>alert("xss")</script></div>',
            ),
        };

        const updateRes = await fetch(`${base}/api/admin/poems/${created.id}`, {
          method: 'PUT',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminJwt}`,
          },
          body: JSON.stringify({
            title: 'Phase 3 Smoke Updated',
            frameVariant: 'ink-bloom',
            slides: [editedSlide],
          }),
        });
        assert.equal(updateRes.status, 200);
        const updated = (await updateRes.json()) as typeof created;
        assert.equal(updated.slug, created.slug);
        assert.equal(updated.likesCount, created.likesCount);
        assert.equal(updated.commentsCount, created.commentsCount);
        assert.equal(updated.story?.aboutPoem, 'Written beside a flickering lamp.');
        assert.equal(updated.story?.aboutImage, 'Shot on a foggy rooftop at dawn.');
        assert.equal(updated.slides[0].poemText, 'edited verse one\nedited verse two');
        assert.equal(/<script/i.test(updated.slides[0].html), false);

        const delRes = await fetch(`${base}/api/admin/poems/${created.id}`, {
          method: 'DELETE',
          headers: { authorization: `Bearer ${adminJwt}` },
        });
        assert.equal(delRes.status, 200);

        // 5. Public & Admin Shelf (Books & Games) CRUD
        const shelfListRes = await fetch(`${base}/api/shelf`);
        assert.equal(shelfListRes.status, 200);
        const shelfList = (await shelfListRes.json()) as Array<{ id: string }>;
        assert.ok(shelfList.length >= 6, 'Expected starter shelf items');

        const shelfCreateRes = await fetch(`${base}/api/admin/shelf`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminJwt}`,
          },
          body: JSON.stringify({
            kind: 'game',
            title: 'Smoke Test Game',
            creator: 'Smoke Studio',
            year: '2026',
            genreTag: 'Test',
            statusLabel: 'PLAYING',
            rating: 4,
            accentHex: '#6fe0f5',
            quote: 'Test quote',
            reflection: 'Test reflection',
            motif: 'neon',
            order: 99,
            published: false,
          }),
        });
        assert.equal(shelfCreateRes.status, 201);
        const createdShelf = (await shelfCreateRes.json()) as { id: string };

        const shelfUpdateRes = await fetch(`${base}/api/admin/shelf/${createdShelf.id}`, {
          method: 'PUT',
          headers: {
            'content-type': 'application/json',
            authorization: `Bearer ${adminJwt}`,
          },
          body: JSON.stringify({ title: 'Smoke Test Game Updated', rating: 5 }),
        });
        assert.equal(shelfUpdateRes.status, 200);

        const shelfDelRes = await fetch(`${base}/api/admin/shelf/${createdShelf.id}`, {
          method: 'DELETE',
          headers: { authorization: `Bearer ${adminJwt}` },
        });
        assert.equal(shelfDelRes.status, 200);

        // 6. Bulk reorder endpoints for poems & shelf (restore original order afterward)
        const adminPoemsRes = await fetch(`${base}/api/admin/poems`, {
          headers: { authorization: `Bearer ${adminJwt}` },
        });
        assert.equal(adminPoemsRes.status, 200);
        const origPoems = (await adminPoemsRes.json()) as Array<{ id: string }>;
        if (origPoems.length >= 2) {
          const reversedIds = origPoems.map((p) => p.id).reverse();
          const reordRes = await fetch(`${base}/api/admin/poems/reorder`, {
            method: 'PATCH',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${adminJwt}`,
            },
            body: JSON.stringify({ orderedIds: reversedIds }),
          });
          assert.equal(reordRes.status, 200);
          const reordPoems = (await reordRes.json()) as Array<{ id: string }>;
          assert.deepEqual(
            reordPoems.map((p) => p.id),
            reversedIds,
          );
          // Restore original order
          const restoreRes = await fetch(`${base}/api/admin/poems/reorder`, {
            method: 'PATCH',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${adminJwt}`,
            },
            body: JSON.stringify({ orderedIds: origPoems.map((p) => p.id) }),
          });
          assert.equal(restoreRes.status, 200);
        }

        const adminShelfRes = await fetch(`${base}/api/admin/shelf`, {
          headers: { authorization: `Bearer ${adminJwt}` },
        });
        assert.equal(adminShelfRes.status, 200);
        const origShelf = (await adminShelfRes.json()) as Array<{ id: string }>;
        if (origShelf.length >= 2) {
          const swappedIds = [...origShelf.map((s) => s.id)];
          [swappedIds[0], swappedIds[1]] = [swappedIds[1], swappedIds[0]];
          const reordShelfRes = await fetch(`${base}/api/admin/shelf/reorder`, {
            method: 'PATCH',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${adminJwt}`,
            },
            body: JSON.stringify({ orderedIds: swappedIds }),
          });
          assert.equal(reordShelfRes.status, 200);
          const reordShelf = (await reordShelfRes.json()) as Array<{ id: string }>;
          assert.equal(reordShelf[0].id, swappedIds[0]);
          assert.equal(reordShelf[1].id, swappedIds[1]);
          // Restore original order
          const restoreShelfRes = await fetch(`${base}/api/admin/shelf/reorder`, {
            method: 'PATCH',
            headers: {
              'content-type': 'application/json',
              authorization: `Bearer ${adminJwt}`,
            },
            body: JSON.stringify({ orderedIds: origShelf.map((s) => s.id) }),
          });
          assert.equal(restoreShelfRes.status, 200);
        }

        console.log('ALL PHASE 3 E2E API CHECKS PASSED');
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        if (visitorToken) {
          await VisitorModel.deleteOne({ tokenHash: hashVisitorToken(visitorToken) });
        }
        srv.close();
        await mongoose.disconnect();
      }
    });
  });
}

main().catch((err) => {
  console.error('E2E smoke check failed:', err);
  process.exit(1);
});
