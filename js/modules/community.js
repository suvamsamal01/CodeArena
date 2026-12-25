/**
 * Developer Discussion Community Module (`pages/community.html`).
 */

import { isAuthenticated, getCurrentUser } from '../core/auth.js';
import { apiFetch } from '../core/api.js';
import { h, clear } from '../core/dom.js';
import { renderNavbar } from '../components/navbar.js';
import { renderFooter } from '../components/footer.js';
import { initModalSystem } from '../components/modal.js';
import { initAnimations } from '../components/animations.js';
import { showToast } from '../components/toast.js';

const CATEGORIES = ['All', 'DSA', 'Interview Prep', 'Debugging', 'System Design', 'Contests', 'General'];

async function initCommunityPage() {
  initModalSystem();
  await Promise.all([renderNavbar('community'), renderFooter()]);

  const listEl = document.getElementById('comm-posts-list');
  const filterEl = document.getElementById('comm-filters');
  const form = document.getElementById('post-form');
  let activeCategory = 'All';

  const loadPosts = async () => {
    clear(filterEl);
    CATEGORIES.forEach((cat) => {
      filterEl.appendChild(
        h('button', {
          type: 'button',
          className: `filter-pill${activeCategory === cat ? ' active' : ''}`,
          text: cat,
          onClick: () => {
            activeCategory = cat;
            loadPosts();
          }
        })
      );
    });

    try {
      const q = activeCategory !== 'All' ? `?category=${encodeURIComponent(activeCategory)}` : '';
      const res = await apiFetch(`/api/community/posts${q}`);
      const posts = res.posts || [];
      const me = getCurrentUser();
      clear(listEl);

      if (posts.length === 0) {
        listEl.appendChild(h('p', { className: 'muted-note', text: 'No discussions yet in this category. Start the first one!' }));
        return;
      }

      posts.forEach((post) => {
        const canDelete = me && (me._id === post.author?._id || me.role === 'admin');
        const replyInput = h('input', { type: 'text', className: 'form-input', placeholder: 'Write a reply...' });
        const replyForm = h('form', {
          style: { display: 'flex', gap: '0.5rem', marginTop: '0.65rem' },
          onSubmit: async (e) => {
            e.preventDefault();
            if (!isAuthenticated()) {
              showToast('Sign in to post a reply.', 'info');
              return;
            }
            const body = replyInput.value.trim();
            if (body.length < 2) return;
            try {
              await apiFetch(`/api/community/posts/${post._id}/reply`, {
                method: 'POST',
                body: JSON.stringify({ body })
              });
              showToast('Reply added!', 'success');
              loadPosts();
            } catch (err) {
              showToast(err.message, 'info');
            }
          }
        }, [replyInput, h('button', { type: 'submit', className: 'btn btn-secondary btn-sm', text: 'Reply' })]);

        listEl.appendChild(
          h('article', { className: 'glass-card panel-card', style: { padding: '1.25rem', gap: '0.75rem' } }, [
            h('div', { className: 'panel-head' }, [
              h('div', {}, [
                h('h3', { style: { fontSize: '1.1rem' }, text: post.title }),
                h('p', { className: 'mono', style: { fontSize: '0.74rem' }, text: `by ${post.author?.name || 'Coder'} · ${new Date(post.createdAt).toLocaleDateString()}` })
              ]),
              h('span', { className: 'badge badge-purple', text: post.category })
            ]),
            h('p', { className: 'ai-prose', text: post.body }),
            h('div', { className: 'row-actions', style: { justifyContent: 'flex-start' } }, [
              h('button', {
                type: 'button',
                className: 'btn btn-outline-glow btn-sm',
                text: `♥ ${post.likes?.length || 0}`,
                onClick: async () => {
                  if (!isAuthenticated()) {
                    showToast('Sign in to like posts.', 'info');
                    return;
                  }
                  await apiFetch(`/api/community/posts/${post._id}/like`, { method: 'POST' });
                  loadPosts();
                }
              }),
              h('span', { className: 'badge badge-phase', text: `${post.replies?.length || 0} replies` }),
              canDelete
                ? h('button', {
                    type: 'button',
                    className: 'btn btn-ghost btn-sm',
                    text: 'Delete',
                    onClick: async () => {
                      await apiFetch(`/api/community/posts/${post._id}`, { method: 'DELETE' });
                      showToast('Post deleted.', 'info');
                      loadPosts();
                    }
                  })
                : null
            ]),
            ...(post.replies || []).map((r) =>
              h('div', { className: 'contest-row', style: { padding: '0.6rem 0.85rem' } }, [
                h('div', { className: 'contest-info' }, [
                  h('strong', { style: { fontSize: '0.84rem' }, text: r.author?.name || 'Coder' }),
                  h('span', { style: { color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }, text: r.body })
                ])
              ])
            ),
            replyForm
          ])
        );
      });
    } catch (err) {
      clear(listEl).appendChild(h('p', { className: 'muted-note', text: `Connect MongoDB backend to load discussions (${err.message}).` }));
    }
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isAuthenticated()) {
      showToast('Sign in to create a discussion post.', 'info');
      return;
    }
    try {
      await apiFetch('/api/community/posts', {
        method: 'POST',
        body: JSON.stringify({
          title: document.getElementById('post-title').value.trim(),
          category: document.getElementById('post-category').value,
          body: document.getElementById('post-body').value.trim()
        })
      });
      form.reset();
      showToast('Discussion published!', 'success');
      loadPosts();
    } catch (err) {
      showToast(err.message, 'info');
    }
  });

  await loadPosts();
  initAnimations();
}

initCommunityPage();
