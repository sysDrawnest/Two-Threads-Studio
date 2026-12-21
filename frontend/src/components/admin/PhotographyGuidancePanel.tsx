import React, { useState, useEffect } from 'react';
import { Camera, Copy, Check, Plus, Trash2, Edit2, Save, X, Eye, EyeOff, ChevronDown, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

export interface PhotographyPrompt {
  id: string;
  title: string;
  category: string;
  prompt: string;
  updatedAt: string;
}

const STORAGE_KEY = 'tts_admin_photography_prompts';

const DEFAULT_PROMPTS: PhotographyPrompt[] = [
  {
    id: 'default-4x5-editorial',
    title: 'Standard 4:5 Editorial Product Shot',
    category: 'General',
    prompt:
      'Editorial studio product photograph of [PRODUCT] on a warm off-white (#f5f0eb) linen surface, soft diffused morning window light, subtle natural shadow, artisan handmade texture clearly visible, 4:5 vertical portrait framing, minimalist luxury aesthetic, high detail, no text or watermarks.',
    updatedAt: new Date().toISOString(),
  },
];

export const PhotographyGuidancePanel: React.FC = () => {
  const [prompts, setPrompts] = useState<PhotographyPrompt[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_PROMPTS;
  });

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('General');
  const [promptText, setPromptText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prompts));
    } catch {
      // Ignore storage errors
    }
  }, [prompts]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !promptText.trim()) {
      toast.error('Please enter both a title and a prompt.');
      return;
    }

    if (editingId) {
      setPrompts((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                title: title.trim(),
                category: category.trim() || 'General',
                prompt: promptText.trim(),
                updatedAt: new Date().toISOString(),
              }
            : p
        )
      );
      toast.success('Prompt updated');
      setEditingId(null);
    } else {
      const newPrompt: PhotographyPrompt = {
        id: `prompt-${Date.now()}`,
        title: title.trim(),
        category: category.trim() || 'General',
        prompt: promptText.trim(),
        updatedAt: new Date().toISOString(),
      };
      setPrompts((prev) => [newPrompt, ...prev]);
      toast.success('Prompt saved');
    }

    setTitle('');
    setCategory('General');
    setPromptText('');
  };

  const handleEdit = (item: PhotographyPrompt) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.category);
    setPromptText(item.prompt);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle('');
    setCategory('General');
    setPromptText('');
  };

  const handleDelete = (id: string) => {
    setPrompts((prev) => prev.filter((p) => p.id !== id));
    if (editingId === id) handleCancelEdit();
    toast.success('Prompt removed');
  };

  const handleCopy = async (item: PhotographyPrompt) => {
    try {
      await navigator.clipboard.writeText(item.prompt);
      setCopiedId(item.id);
      toast.success('Prompt copied to clipboard');
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 2000);
    } catch {
      toast.error('Unable to copy automatically — please select and copy manually.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-outline-variant pb-4 flex items-center gap-3">
        <div className="p-2 rounded-lg bg-surface-container text-primary-container">
          <Camera size={18} />
        </div>
        <div>
          <h2 className="font-serif text-xl font-medium text-primary-container">
            Photography Guidance &amp; Prompts
          </h2>
          <p className="text-xs text-on-secondary-container mt-0.5">
            Save reusable photography prompts here and copy them with one click whenever you shoot or generate product images.
          </p>
        </div>
      </div>

      {/* Add / Edit Prompt Form */}
      <form
        onSubmit={handleSave}
        className="rounded-lg border border-outline-variant bg-surface-container/20 p-4 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-secondary-container mb-1">
              Prompt Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Women's Crochet Top — Studio 4:5"
              className="w-full rounded-md border border-outline-variant bg-background px-3 py-2 text-sm text-primary-container outline-none focus:border-primary-container"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-secondary-container mb-1">
              Category Tag
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Women, Men, Art"
              className="w-full rounded-md border border-outline-variant bg-background px-3 py-2 text-sm text-primary-container outline-none focus:border-primary-container"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-secondary-container mb-1">
            Prompt Text *
          </label>
          <textarea
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            rows={4}
            placeholder="Write or paste your photography guidance prompt here..."
            className="w-full rounded-md border border-outline-variant bg-background px-3 py-2 text-sm text-primary-container outline-none focus:border-primary-container leading-relaxed"
            required
          />
        </div>

        <div className="flex items-center justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-outline-variant text-xs font-medium text-on-secondary-container hover:bg-surface-container cursor-pointer"
            >
              <X size={13} /> Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary-container text-white text-xs font-semibold uppercase tracking-wider hover:bg-primary-container/90 transition-colors cursor-pointer"
          >
            {editingId ? <Save size={13} /> : <Plus size={13} />}
            {editingId ? 'Update Prompt' : 'Save Prompt'}
          </button>
        </div>
      </form>

      {/* Saved Prompts List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-on-secondary-container">
            Saved Prompts ({prompts.length})
          </h3>
          <span className="text-[11px] text-on-secondary-container">
            Saved automatically in this browser
          </span>
        </div>

        {prompts.length === 0 ? (
          <div className="p-8 text-center rounded-lg border border-dashed border-outline-variant text-xs text-on-secondary-container">
            No prompts saved yet. Add your first photography prompt above.
          </div>
        ) : (
          prompts.map((item) => {
            const isCopied = copiedId === item.id;
            const isExpanded = Boolean(expandedIds[item.id]);
            return (
              <div
                key={item.id}
                className="rounded-lg border border-outline-variant bg-background p-4 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="flex items-center gap-2 flex-wrap text-left cursor-pointer group"
                    aria-expanded={isExpanded}
                  >
                    {isExpanded ? (
                      <ChevronDown size={15} className="text-on-secondary-container shrink-0" />
                    ) : (
                      <ChevronRight size={15} className="text-on-secondary-container shrink-0" />
                    )}
                    <h4 className="font-serif text-base font-medium text-primary-container group-hover:opacity-80">
                      {item.title}
                    </h4>
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-on-secondary-container font-medium">
                      {item.category}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      title={isExpanded ? 'Hide prompt text' : 'Show prompt text'}
                      className="p-1.5 rounded-md border border-outline-variant text-on-secondary-container hover:text-primary-container hover:bg-surface-container cursor-pointer"
                    >
                      {isExpanded ? <EyeOff size={13} /> : <Eye size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        isCopied
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'border-outline-variant text-primary-container hover:bg-surface-container'
                      }`}
                    >
                      {isCopied ? <Check size={13} /> : <Copy size={13} />}
                      {isCopied ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(item)}
                      title="Edit prompt"
                      className="p-1.5 rounded-md border border-outline-variant text-on-secondary-container hover:text-primary-container hover:bg-surface-container cursor-pointer"
                    >
                      <Edit2 size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      title="Delete prompt"
                      className="p-1.5 rounded-md border border-outline-variant text-on-secondary-container hover:text-error hover:bg-error/10 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <p className="text-xs text-on-secondary-container whitespace-pre-wrap leading-relaxed bg-surface-container/30 p-3 rounded-md border border-outline-variant/50 select-all">
                    {item.prompt}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default PhotographyGuidancePanel;
