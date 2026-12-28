import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  ImagePlus,
  MessageCircle,
  Pencil,
  PawPrint,
  Send,
  ShieldQuestion,
  Trash2,
  X,
} from "lucide-react";
import { useAuth } from "../../Auth/context/useAuth";
import { uploadImage } from "../../../lib/uploadApi";
import LoadingSkeleton from "../../../components/ui/LoadingSkeleton";
import { useConfirmation } from "../../../app/providers/useConfirmation";
import {
  createComment,
  createPost,
  deleteComment,
  deletePost,
  getPostComments,
  getPosts,
  togglePostLike,
  updatePost,
} from "../services/communityApi";

const CATEGORIES = [
  { value: "general", label: "General" },
  { value: "health", label: "Health" },
  { value: "behavior", label: "Behavior" },
  { value: "nutrition", label: "Nutrition" },
  { value: "grooming", label: "Grooming" },
  { value: "advice", label: "Advice" },
];

const categoryLabels = Object.fromEntries(
  CATEGORIES.map((category) => [category.value, category.label]),
);

export default function CommunityPage() {
  const { user } = useAuth();
  const confirm = useConfirmation();
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState({});
  const [drafts, setDrafts] = useState({});
  const [postForm, setPostForm] = useState({
    title: "",
    content: "",
    category: "general",
    image: "",
  });
  const [state, setState] = useState("loading");
  const [savingPost, setSavingPost] = useState(false);
  const [error, setError] = useState("");
  const [interactionPrompt, setInteractionPrompt] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editingPostId, setEditingPostId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: "",
    content: "",
    category: "general",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    getPosts()
      .then(({ data }) => {
        setPosts(data);
        setState("ready");
      })
      .catch(() => setState("error"));
  }, []);

  const requireUser = (action) => {
    if (user) return true;
    setInteractionPrompt(action);
    return false;
  };

  const handlePostSubmit = async (event) => {
    event.preventDefault();
    if (!requireUser("ask")) return;
    setSavingPost(true);
    setError("");
    try {
      const { data } = await createPost(postForm);
      setPosts((current) => [data, ...current]);
      setPostForm({ title: "", content: "", category: "general", image: "" });
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not publish your question.",
      );
    } finally {
      setSavingPost(false);
    }
  };

  const handlePostImageChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Please choose an image smaller than 5 MB.");
      return;
    }

    setUploadingImage(true);
    setError("");

    try {
      const imageUrl = await uploadImage(file);
      setPostForm((current) => ({ ...current, image: imageUrl }));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Image upload failed. Please try again.",
      );
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  };

  const toggleComments = async (postId) => {
    if (comments[postId]) {
      setComments((current) => ({ ...current, [postId]: null }));
      return;
    }
    try {
      const { data } = await getPostComments(postId);
      setComments((current) => ({ ...current, [postId]: data }));
    } catch {
      setError("Could not load replies. Please try again.");
    }
  };

  const handleCommentSubmit = async (event, postId) => {
    event.preventDefault();
    if (!requireUser("reply")) return;
    const content = drafts[postId]?.trim();
    if (!content) return;
    try {
      const { data } = await createComment(postId, content);
      setComments((current) => ({
        ...current,
        [postId]: [...(current[postId] || []), data],
      }));
      setDrafts((current) => ({ ...current, [postId]: "" }));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not post your reply.",
      );
    }
  };

  const handleDeletePost = async (postId) => {
    await confirm({
      title: 'Delete this question?',
      description: 'Delete this question and its replies? This cannot be undone.',
      variant: 'danger',
      confirmText: 'Delete question',
      onConfirm: async () => {
        try {
          await deletePost(postId);
          setPosts((current) => current.filter((post) => post._id !== postId));
        } catch (requestError) {
          setError(
            requestError.response?.data?.message ||
              'Could not delete this question.',
          );
        }
      },
    });
  };

  const handleEditPost = (post) => {
    setEditingPostId(post._id);
    setEditForm({
      title: post.title,
      content: post.content,
      category: post.category,
    });
  };

  const handleUpdatePost = async (event, postId) => {
    event.preventDefault();
    setSavingEdit(true);
    setError("");
    try {
      const { data } = await updatePost(postId, editForm);
      setPosts((current) =>
        current.map((post) => (post._id === postId ? data : post)),
      );
      setEditingPostId(null);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not update the post.",
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLikePost = async (postId) => {
    if (!requireUser("like")) return;
    try {
      const { data } = await togglePostLike(postId);
      setPosts((current) =>
        current.map((post) => (post._id === postId ? data : post)),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Could not update the post like.",
      );
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    await confirm({
      title: 'Delete this reply?',
      description: 'This reply will be permanently deleted.',
      variant: 'danger',
      confirmText: 'Delete reply',
      onConfirm: async () => {
        try {
          await deleteComment(commentId);
          setComments((current) => ({
            ...current,
            [postId]: current[postId].filter(
              (comment) => comment._id !== commentId,
            ),
          }));
        } catch (requestError) {
          setError(
            requestError.response?.data?.message || 'Could not delete this reply.',
          );
        }
      },
    });
  };

  return (
    <main className="min-h-[70vh] bg-[var(--theme-bg)]">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-[1400px] px-6 py-14 md:px-12 md:py-20">
          <p className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.2em] text-teal-700">
            <PawPrint size={17} /> PawCare community
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight text-slate-950 sm:text-5xl">
            Real questions. Kind answers. Happier pets.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
            Learn from other pet parents, share what has worked for your
            companion, and find a little support along the way.
          </p>
        </div>
      </section>
      <section className="mx-auto grid max-w-[1400px] gap-8 px-6 py-10 md:px-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:py-14">
        <div>
          {!user && (
            <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-teal-100 bg-teal-50 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold text-slate-900">
                  Want to join the conversation?
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Sign up to ask questions and respond to other pet parents.
                </p>
              </div>
              <Link
                to="/signup"
                className="inline-flex w-fit shrink-0 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                Create account
              </Link>
            </div>
          )}
          {interactionPrompt && !user && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
            >
              <span>
                You need an account to{" "}
                {interactionPrompt === "ask"
                  ? "ask a question"
                  : interactionPrompt === "like"
                    ? "like a post"
                    : "respond to a post"}
                .
              </span>
              <Link to="/signup" className="shrink-0 font-bold underline">
                Sign up
              </Link>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
            >
              {error}
            </p>
          )}
          {state === "loading" && (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <LoadingSkeleton className="mx-auto w-48" label="Loading community posts" />
            </div>
          )}
          {state === "error" && (
            <p className="rounded-2xl border border-red-100 bg-red-50 p-10 text-center text-sm font-semibold text-red-700">
              Could not load the community right now.
            </p>
          )}
          {state === "ready" && posts.length === 0 && (
            <p className="rounded-2xl border border-dashed border-teal-200 bg-white p-10 text-center text-sm text-slate-500">
              No questions yet. Be the first to start the conversation.
            </p>
          )}
          {state === "ready" && (
            <div className="space-y-5">
              {posts.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  user={user}
                  comments={comments[post._id]}
                  draft={drafts[post._id] || ""}
                  onToggleComments={() => toggleComments(post._id)}
                  onCommentChange={(value) =>
                    setDrafts((current) => ({ ...current, [post._id]: value }))
                  }
                  onCommentSubmit={(event) =>
                    handleCommentSubmit(event, post._id)
                  }
                  onDeletePost={() => handleDeletePost(post._id)}
                  onDeleteComment={(commentId) =>
                    handleDeleteComment(post._id, commentId)
                  }
                  onEditPost={() => handleEditPost(post)}
                  onLikePost={() => handleLikePost(post._id)}
                  liked={Boolean(
                    user &&
                    post.likedBy?.some(
                      (userId) => String(userId) === String(user._id),
                    ),
                  )}
                  editing={editingPostId === post._id}
                  editForm={editForm}
                  savingEdit={savingEdit}
                  onEditChange={(field, value) =>
                    setEditForm((current) => ({ ...current, [field]: value }))
                  }
                  onSaveEdit={(event) => handleUpdatePost(event, post._id)}
                  onCancelEdit={() => setEditingPostId(null)}
                  onInteraction={(action) => requireUser(action)}
                />
              ))}
            </div>
          )}
        </div>
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ShieldQuestion size={23} />
          </div>
          <h2 className="mt-5 text-xl font-bold text-slate-950">
            Ask with care
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Community advice can be helpful, but it cannot replace a
            veterinarian. For urgent symptoms, contact a clinic directly.
          </p>
          <Link
            to="/find-vets"
            className="mt-5 inline-flex items-center text-sm font-bold text-teal-700 hover:underline"
          >
            Find a vet <span className="ml-1">&rarr;</span>
          </Link>
        </aside>
      </section>
      {user && (
        <section className="mx-auto max-w-[1400px] px-6 pb-14 md:px-12">
          <form
            onSubmit={handlePostSubmit}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
          >
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-teal-700">
              Start a discussion
            </p>
            <h2 className="mt-2 text-2xl font-black text-slate-950">
              What would you like to ask?
            </h2>
            <div className="mt-6 grid gap-4">
              <input
                required
                value={postForm.title}
                onChange={(event) =>
                  setPostForm((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                maxLength="160"
                placeholder="Question title"
                className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
              <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
                <textarea
                  required
                  value={postForm.content}
                  onChange={(event) =>
                    setPostForm((current) => ({
                      ...current,
                      content: event.target.value,
                    }))
                  }
                  maxLength="5000"
                  rows="4"
                  placeholder="Tell the community about your pet..."
                  className="resize-y rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
                <select
                  value={postForm.category}
                  onChange={(event) =>
                    setPostForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  className="h-fit rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-teal-500"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-teal-200 px-4 py-2.5 text-sm font-bold text-teal-700 hover:bg-teal-50">
                  <ImagePlus size={17} />{" "}
                  {uploadingImage ? "Uploading..." : "Add photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePostImageChange}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
                {postForm.image && (
                  <div className="relative h-20 w-28 overflow-hidden rounded-lg">
                    <img
                      src={postForm.image}
                      alt="Post preview"
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPostForm((current) => ({ ...current, image: "" }))
                      }
                      className="absolute right-1 top-1 rounded-full bg-slate-900/70 p-1 text-white"
                      aria-label="Remove post image"
                    >
                      <X size={13} />
                    </button>
                  </div>
                )}
              </div>
            </div>
            <button
              disabled={savingPost || uploadingImage}
              type="submit"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={17} />{" "}
              {savingPost ? "Publishing..." : "Publish question"}
            </button>
          </form>
        </section>
      )}
    </main>
  );
}

function PostCard({
  post,
  user,
  comments,
  draft,
  onToggleComments,
  onCommentChange,
  onCommentSubmit,
  onDeletePost,
  onDeleteComment,
  onEditPost,
  onLikePost,
  liked,
  editing,
  editForm,
  savingEdit,
  onEditChange,
  onSaveEdit,
  onCancelEdit,
  onInteraction,
}) {
  const isPostAuthor = user && post.author?._id === user._id;
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">
              {categoryLabels[post.category]}
            </span>
            <span className="text-xs text-slate-400">
              {formatDate(post.createdAt)}
            </span>
          </div>
          {editing ? (
            <form onSubmit={onSaveEdit} className="mt-4 space-y-3">
              <input
                required
                value={editForm.title}
                onChange={(event) => onEditChange("title", event.target.value)}
                maxLength="160"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-lg font-bold outline-none focus:border-teal-500"
              />
              <textarea
                required
                value={editForm.content}
                onChange={(event) =>
                  onEditChange("content", event.target.value)
                }
                maxLength="5000"
                rows="4"
                className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-500"
              />
              <div className="flex flex-wrap gap-2">
                <select
                  value={editForm.category}
                  onChange={(event) =>
                    onEditChange("category", event.target.value)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                >
                  {CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>
                      {category.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
                >
                  {savingEdit ? "Saving..." : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={onCancelEdit}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <h2 className="mt-4 text-2xl font-bold text-slate-950">
                {post.title}
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {post.content}
              </p>
            </>
          )}
          {post.image && (
            <img
              src={post.image}
              alt=""
              className="mt-5 max-h-[420px] w-full rounded-xl object-cover"
            />
          )}
        </div>
        {isPostAuthor && !editing && (
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              onClick={onEditPost}
              className="rounded-lg p-2 text-slate-400 hover:bg-teal-50 hover:text-teal-700"
              aria-label="Edit post"
            >
              <Pencil size={17} />
            </button>
            <button
              type="button"
              onClick={onDeletePost}
              className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              aria-label="Delete question"
            >
              <Trash2 size={17} />
            </button>
          </div>
        )}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <span className="text-xs font-semibold text-slate-500">
          Asked by {post.author?.name || "Pet parent"}
        </span>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onLikePost}
            className={`inline-flex items-center gap-1.5 text-sm font-bold transition-colors ${liked ? "text-rose-600" : "text-slate-500 hover:text-rose-600"}`}
            aria-label={liked ? "Unlike post" : "Like post"}
          >
            <Heart size={17} fill={liked ? "currentColor" : "none"} />{" "}
            {post.likedBy?.length || 0}
          </button>
          <button
            type="button"
            onClick={onToggleComments}
            className="inline-flex items-center gap-2 text-sm font-bold text-teal-700 hover:text-teal-900"
          >
            <MessageCircle size={17} />{" "}
            {comments
              ? `${comments.length} ${comments.length === 1 ? "reply" : "replies"}`
              : "View replies"}
          </button>
        </div>
      </div>
      {comments && (
        <div className="mt-5 border-t border-slate-100 pt-5">
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-500">
                No replies yet. Be the first to respond.
              </p>
            ) : (
              comments.map((comment) => (
                <div
                  key={comment._id}
                  className="flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-bold text-slate-700">
                      {comment.author?.name || "Pet parent"}{" "}
                      <span className="ml-2 font-normal text-slate-400">
                        {formatDate(comment.createdAt)}
                      </span>
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {comment.content}
                    </p>
                  </div>
                  {user &&
                    (comment.author?._id === user._id || isPostAuthor) && (
                      <button
                        type="button"
                        onClick={() => onDeleteComment(comment._id)}
                        className="shrink-0 p-1 text-slate-400 hover:text-red-600"
                        aria-label="Delete reply"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                </div>
              ))
            )}
          </div>
          <form onSubmit={onCommentSubmit} className="mt-5 flex gap-2">
            <input
              value={draft}
              onChange={(event) => onCommentChange(event.target.value)}
              onFocus={() => {
                if (!user) onInteraction("reply");
              }}
              placeholder={
                user ? "Share a helpful reply..." : "Sign up to reply"
              }
              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-teal-600 px-3 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              aria-label="Send reply"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

function formatDate(date) {
  return new Date(date).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
