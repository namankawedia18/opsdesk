import { useEffect, useState } from 'react';
import { useAuthForm } from '../../hooks/useAuthForm.js';
import {
  addIncidentComment,
  getIncidentComments,
} from '../../services/incidentService.js';
import {
  canAccessIncidentComments,
  formatIncidentDate,
} from '../../utils/incidentFormatters.js';
import { validateCommentForm } from '../../utils/validation.js';
import { AlertBanner } from '../ui/AlertBanner.jsx';
import { Button } from '../ui/Button.jsx';
import { AlertCircleIcon } from '../ui/Icons.jsx';

function sortCommentsChronologically(items) {
  return [...items].sort((a, b) => {
    const timeA = new Date(a.created_at).getTime();
    const timeB = new Date(b.created_at).getTime();
    if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) {
      return timeA - timeB;
    }
    return (a.id ?? 0) - (b.id ?? 0);
  });
}

export function IncidentCommentsSection({ incident, currentUser }) {
  const hasAccess = canAccessIncidentComments(currentUser, incident);

  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(hasAccess);
  const [fetchError, setFetchError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);

  const {
    values,
    errors,
    banner,
    setBanner,
    clearBanner,
    isSubmitting,
    setIsSubmitting,
    handleChange,
    handleBlur,
    validateOnSubmit,
    resetForm,
  } = useAuthForm({
    initialValues: { content: '' },
    validate: validateCommentForm,
  });

  useEffect(() => {
    if (!hasAccess) {
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    async function loadComments() {
      setLoading(true);
      setFetchError(null);

      try {
        const data = await getIncidentComments(incident.id, {
          signal: controller.signal,
        });
        if (!cancelled) {
          setComments(
            Array.isArray(data) ? sortCommentsChronologically(data) : [],
          );
        }
      } catch (error) {
        if (!cancelled && error?.code !== 'REQUEST_ABORTED') {
          setFetchError({
            status: error?.status ?? 0,
            message:
              error?.message || 'Unable to load comments for this incident.',
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadComments();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [incident.id, hasAccess, retryTick]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    if (!validateOnSubmit()) {
      clearBanner();
      return;
    }

    setIsSubmitting(true);
    clearBanner();

    try {
      const created = await addIncidentComment(
        incident.id,
        values.content.trim(),
      );
      setComments((prev) => sortCommentsChronologically([...prev, created]));
      resetForm();
      setBanner({
        variant: 'success',
        message: 'Comment added.',
      });
    } catch (error) {
      setBanner({
        variant: 'error',
        message:
          error?.message || 'Unable to add your comment. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="dash-details-section">
      <div className="dash-comments-header">
        <h2 className="dash-details-section-label">Comments</h2>
        {hasAccess && !loading && !fetchError ? (
          <span className="dash-comments-count">
            {comments.length} {comments.length === 1 ? 'comment' : 'comments'}
          </span>
        ) : null}
      </div>

      <div className="dash-status-card">
        {!hasAccess ? (
          <p className="dash-comments-restricted">
            Comments are restricted to the assigned IT agent, the incident
            creator, and administrators.
          </p>
        ) : loading ? (
          <div className="dash-assign-loading" role="status" aria-live="polite">
            <div className="dash-spinner dash-spinner-sm" aria-hidden="true" />
            <span>Loading comments...</span>
          </div>
        ) : fetchError ? (
          <div>
            <AlertBanner variant="error">{fetchError.message}</AlertBanner>
            {fetchError.status !== 403 ? (
              <div className="dash-error-actions">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setRetryTick((prev) => prev + 1)}
                >
                  Retry
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <>
            {comments.length === 0 ? (
              <p className="dash-comments-empty">
                No comments yet. Add the first update below.
              </p>
            ) : (
              <ul className="dash-comments-list" aria-label="Incident comments">
                {comments.map((comment) => {
                  const isOwnComment = comment.user_id === currentUser?.id;
                  const authorLabel =
                    comment.author_name ||
                    (isOwnComment && currentUser?.full_name) ||
                    `User #${comment.user_id}`;

                  return (
                    <li key={comment.id} className="dash-comment-item">
                      <div className="dash-comment-meta">
                        <div className="dash-comment-author-wrap">
                          <span className="dash-comment-author">
                            {authorLabel}
                          </span>
                          {isOwnComment ? (
                            <span className="dash-comment-you">You</span>
                          ) : null}
                        </div>
                        <time
                          className="dash-comment-time"
                          dateTime={comment.created_at}
                        >
                          {formatIncidentDate(comment.created_at)}
                        </time>
                      </div>
                      <p className="dash-comment-content">{comment.content}</p>
                    </li>
                  );
                })}
              </ul>
            )}

            <form
              className="dash-comment-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <AlertBanner variant={banner.variant}>
                {banner.message}
              </AlertBanner>

              <div className="auth-field">
                <label className="auth-label" htmlFor="incident-new-comment">
                  Add a comment
                </label>
                <textarea
                  id="incident-new-comment"
                  name="content"
                  maxLength={5000}
                  value={values.content}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  placeholder="Write an update, diagnostic note, or follow-up question..."
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.content)}
                  aria-describedby={
                    errors.content ? 'incident-comment-error' : undefined
                  }
                  className={[
                    'dash-textarea',
                    'dash-comment-textarea',
                    errors.content ? 'is-invalid' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                />
                {errors.content ? (
                  <p
                    id="incident-comment-error"
                    className="auth-field-error"
                    role="alert"
                  >
                    <AlertCircleIcon size={14} />
                    <span>{errors.content}</span>
                  </p>
                ) : null}
              </div>

              <div className="dash-comment-actions">
                <Button
                  type="submit"
                  variant="primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Adding comment...' : 'Add Comment'}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
