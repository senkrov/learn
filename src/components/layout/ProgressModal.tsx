import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { getAllAvailableLessons } from '../../data/curriculum';
import { getLessonMastery } from '../../lib/progressStore';
import { useProgress } from '../../lib/progressContext';

interface ProgressModalProps {
  open: boolean;
  onClose: () => void;
  onNavigateLesson: (slug: string) => void;
}

export function ProgressModal({
  open,
  onClose,
  onNavigateLesson,
}: ProgressModalProps) {
  const {
    activeLearner,
    learnersList,
    resolvedTheme,
    storageAvailable,
    addLearner,
    switchLearner,
    renameLearner,
    removeLearner,
    setTheme,
    exportJson,
    importJson,
    resetActiveLearner,
  } = useProgress();

  const [newLearnerName, setNewLearnerName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const lessons = getAllAvailableLessons();

  const handleAddLearner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLearnerName.trim()) return;
    addLearner(newLearnerName.trim());
    setNewLearnerName('');
  };

  const handleSaveRename = (learnerId: string) => {
    if (editingName.trim()) {
      renameLearner(learnerId, editingName.trim());
    }
    setEditingId(null);
    setEditingName('');
  };

  const handleDownloadExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `learn-progress-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopyExport = async () => {
    const json = exportJson();
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setImportText(json);
      setImportStatus({
        kind: 'ok',
        message: 'Clipboard unavailable—exported JSON placed in the box below.',
      });
    }
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) {
      setImportStatus({ kind: 'error', message: 'Paste exported JSON or choose a file first.' });
      return;
    }
    const result = importJson(importText);
    if (result.ok) {
      setImportStatus({
        kind: 'ok',
        message: 'Progress imported and saved locally.',
      });
      setImportText('');
    } else {
      setImportStatus({ kind: 'error', message: result.error });
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const result = importJson(content);
      if (result.ok) {
        setImportStatus({
          kind: 'ok',
          message: `Imported "${file.name}" successfully.`,
        });
        setImportText('');
      } else {
        setImportStatus({ kind: 'error', message: result.error });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetConfirm = () => {
    resetActiveLearner();
    setConfirmingReset(false);
    setImportStatus({
      kind: 'ok',
      message: `Cleared saved progress for ${activeLearner.name}.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="progress-modal-title"
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--fg)]"
      >
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <h2
            id="progress-modal-title"
            className="font-serif-editorial text-lg font-medium text-[var(--fg)]"
          >
            Profiles &amp; Progress
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="learn-focus p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.7} />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {!storageAvailable ? (
            <div className="p-3 rounded-lg border border-[var(--status-warn)] bg-[var(--status-warn-soft)] text-xs text-[var(--fg)]">
              Browser localStorage is restricted in this session. Use Export JSON below to save a copy.
            </div>
          ) : null}

          {/* Learner Profiles */}
          <div>
            <div className="text-xs text-[var(--muted)] mb-2">Learner profiles</div>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-lg overflow-hidden mb-2.5">
              {learnersList.map((learner) => {
                const isActive = learner.id === activeLearner.id;
                const doneCount = lessons.filter(
                  (ctx) => getLessonMastery(learner, ctx.lesson).isComplete
                ).length;

                return (
                  <div
                    key={learner.id}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-2 ${
                      isActive ? 'bg-[var(--accent-soft)]' : 'bg-[var(--bg)]'
                    }`}
                  >
                    {editingId === learner.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSaveRename(learner.id);
                        }}
                        className="flex items-center gap-2 flex-1"
                      >
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          autoFocus
                          maxLength={32}
                          className="learn-focus flex-1 px-2.5 py-1 rounded border border-[var(--border-strong)] bg-[var(--surface)] text-xs text-[var(--fg)]"
                        />
                        <button
                          type="submit"
                          className="learn-focus px-2.5 py-1 rounded bg-[var(--fg)] text-[var(--bg)] text-[11px] font-medium cursor-pointer"
                        >
                          Save
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => switchLearner(learner.id)}
                          className="learn-focus flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <User
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
                            }`}
                            strokeWidth={1.8}
                          />
                          <span className="text-xs font-medium text-[var(--fg)] truncate">
                            {learner.name}
                          </span>
                        </button>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-tabular text-[11px] text-[var(--muted)]">
                            {`${doneCount}/${lessons.length}`}
                          </span>
                          <button
                            type="button"
                            aria-label={`Rename ${learner.name}`}
                            onClick={() => {
                              setEditingId(learner.id);
                              setEditingName(learner.name);
                            }}
                            className="learn-focus p-1 rounded text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.7} />
                          </button>
                          {learnersList.length > 1 ? (
                            <button
                              type="button"
                              aria-label={`Delete ${learner.name}`}
                              onClick={() => removeLearner(learner.id)}
                              className="learn-focus p-1 rounded text-[var(--muted)] hover:text-[var(--status-warn)] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={1.7} />
                            </button>
                          ) : null}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleAddLearner} className="flex items-center gap-2">
              <input
                type="text"
                value={newLearnerName}
                onChange={(e) => setNewLearnerName(e.target.value)}
                placeholder="New profile name…"
                maxLength={32}
                className="learn-focus flex-1 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/70"
              />
              <button
                type="submit"
                className="learn-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg)] text-xs text-[var(--fg)] hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.8} />
                Add
              </button>
            </form>
          </div>

          {/* Active Learner Lessons & Printable Summary */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--muted)]">
                {`${activeLearner.name} · Lessons`}
              </span>
              <button
                type="button"
                onClick={() => window.print()}
                className="learn-focus inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[var(--muted)]" strokeWidth={1.7} />
                Print Mastery Sheet
              </button>
            </div>

            <ul className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-lg overflow-hidden">
              {lessons.map((ctx) => {
                const mastery = getLessonMastery(activeLearner, ctx.lesson);
                return (
                  <li key={ctx.lesson.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateLesson(ctx.lesson.slug);
                        onClose();
                      }}
                      className="learn-focus w-full px-3.5 py-2.5 bg-[var(--bg)] hover:bg-[var(--surface-subtle)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    >
                      <span className="text-xs text-[var(--fg)] truncate">
                        {ctx.lesson.title}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[var(--muted)] shrink-0 flex items-center gap-1.5">
                        {mastery.isComplete ? (
                          <Check className="w-3.5 h-3.5 text-[var(--status-pass)]" strokeWidth={1.9} />
                        ) : (
                          `${mastery.passed}/${mastery.total}`
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Theme */}
          <div>
            <div className="text-xs text-[var(--muted)] mb-2">Appearance</div>
            <div className="grid grid-cols-2 gap-2">
              {(['dark', 'light'] as const).map((pref) => (
                <button
                  key={pref}
                  type="button"
                  onClick={() => setTheme(pref)}
                  className={`learn-focus py-1.5 px-3 rounded-md border text-xs capitalize transition-colors cursor-pointer ${
                    resolvedTheme === pref
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)] font-medium'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]'
                  }`}
                >
                  {pref}
                </button>
              ))}
            </div>
          </div>

          {/* Export & Import JSON */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="text-xs text-[var(--muted)]">Backup &amp; transfer</div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownloadExport}
                className="learn-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.7} />
                Export JSON
              </button>

              <button
                type="button"
                onClick={handleCopyExport}
                className="learn-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--status-pass)]" strokeWidth={1.8} />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.7} />
                    Copy JSON
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="learn-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" strokeWidth={1.7} />
                Import File
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            <div className="space-y-2">
              <textarea
                id="learn-import-json"
                aria-label="Paste exported progress JSON"
                rows={2}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="Or paste exported JSON here…"
                className="learn-focus w-full p-2.5 rounded-md border border-[var(--border)] bg-[var(--bg)] font-mono-tabular text-[11px] text-[var(--fg)] placeholder:text-[var(--muted)]/60"
              />
              {importText.trim() ? (
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="learn-focus px-3.5 py-1.5 rounded-md bg-[var(--fg)] text-[var(--bg)] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Import JSON
                </button>
              ) : null}
            </div>

            {importStatus ? (
              <div
                role="status"
                className={`p-2.5 rounded-md border text-xs ${
                  importStatus.kind === 'ok'
                    ? 'border-[var(--status-pass)] bg-[var(--status-pass-soft)] text-[var(--fg)]'
                    : 'border-[var(--status-warn)] bg-[var(--status-warn-soft)] text-[var(--fg)]'
                }`}
              >
                {importStatus.message}
              </div>
            ) : null}
          </div>

          {/* Reset Active Learner Progress */}
          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[var(--muted)]">
              {`Clear saved progress for ${activeLearner.name}.`}
            </div>
            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="learn-focus inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[var(--border)] text-xs text-[var(--muted)] hover:border-[var(--status-warn)] hover:text-[var(--status-warn)] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.7} />
                {`Reset ${activeLearner.name}`}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="learn-focus px-2.5 py-1.5 rounded-md border border-[var(--border)] text-xs text-[var(--muted)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResetConfirm}
                  className="learn-focus px-3 py-1.5 rounded-md border border-[var(--status-warn)] bg-[var(--status-warn-soft)] text-xs font-medium text-[var(--status-warn)] cursor-pointer"
                >
                  Confirm
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
