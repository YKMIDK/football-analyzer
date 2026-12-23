import React, { useState } from 'react';
import { Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  AnalysisArea,
  AREA_LABELS,
  EventOutcome,
  TAG_CATEGORY_LABELS,
  TAG_CATEGORY_ORDER,
  TagButtonDef,
  TagCategory,
} from '../types';

interface TagEditorModalProps {
  buttons: TagButtonDef[];
  onSave: (next: TagButtonDef[]) => void;
  onReset: () => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#0D9488',
  '#2563EB',
  '#D97706',
  '#16A34A',
  '#DC2626',
  '#7C3AED',
  '#0284C7',
  '#EC4899',
  '#EA580C',
  '#64748B',
];

export const TagEditorModal: React.FC<TagEditorModalProps> = ({
  buttons,
  onSave,
  onReset,
  onClose,
}) => {
  const [draft, setDraft] = useState<TagButtonDef[]>(buttons);
  const [newLabel, setNewLabel] = useState('');
  const [newKey, setNewKey] = useState('');
  const [newColor, setNewColor] = useState(COLOR_SWATCHES[7]);
  const [newCategory, setNewCategory] = useState<TagCategory>('POSSESSO');
  const [newArea, setNewArea] = useState<AnalysisArea>('TATTICA');
  const [newOutcome, setNewOutcome] = useState<EventOutcome>('POSITIVO');
  const [newPre, setNewPre] = useState(3);
  const [newPost, setNewPost] = useState(3);

  const handleUpdate = (id: string, patch: Partial<TagButtonDef>) => {
    setDraft((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setDraft((prev) => [
      ...prev,
      {
        id: `tb-${Date.now()}`,
        key: newKey.trim().slice(0, 1).toUpperCase() || String((prev.length + 1) % 10),
        label: newLabel.trim(),
        color: newColor,
        category: newCategory,
        area: newArea,
        defaultOutcome: newOutcome,
        preRollSec: Math.max(1, newPre),
        postRollSec: Math.max(1, newPost),
      },
    ]);
    setNewLabel('');
    setNewKey('');
  };

  const handleDelete = (id: string) => {
    setDraft((prev) => prev.filter((b) => b.id !== id));
  };

  const inputCls =
    'px-2 py-1.5 text-xs bg-white dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded focus:outline-none focus:ring-2 focus:ring-teal-600';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-white dark:bg-[#111927] border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Personalizza pulsanti Tag (Code Window)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Colori, scorciatoie da tastiera, pre-roll / post-roll e nuovi tipi di evento.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Elenco bottoni attuali */}
          <div className="space-y-2">
            {draft.map((btn) => (
              <div
                key={btn.id}
                className="flex flex-wrap items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0B1120]"
              >
                <input
                  type="color"
                  value={btn.color}
                  onChange={(e) => handleUpdate(btn.id, { color: e.target.value })}
                  aria-label={`Colore ${btn.label}`}
                  className="w-7 h-7 rounded cursor-pointer border-0 bg-transparent p-0"
                />
                <input
                  type="text"
                  maxLength={1}
                  value={btn.key}
                  onChange={(e) => handleUpdate(btn.id, { key: e.target.value.toUpperCase() })}
                  title="Tasto rapido"
                  className={`${inputCls} w-10 text-center font-mono font-bold`}
                />
                <input
                  type="text"
                  value={btn.label}
                  onChange={(e) => handleUpdate(btn.id, { label: e.target.value })}
                  className={`${inputCls} flex-1 min-w-[130px] font-medium`}
                />
                <select
                  value={btn.category}
                  onChange={(e) =>
                    handleUpdate(btn.id, { category: e.target.value as TagCategory })
                  }
                  aria-label={`Categoria ${btn.label}`}
                  className={inputCls}
                >
                  {TAG_CATEGORY_ORDER.map((cat) => (
                    <option key={cat} value={cat}>
                      {TAG_CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
                <select
                  value={btn.defaultOutcome}
                  onChange={(e) =>
                    handleUpdate(btn.id, { defaultOutcome: e.target.value as EventOutcome })
                  }
                  className={inputCls}
                >
                  <option value="POSITIVO">Riuscito</option>
                  <option value="NEGATIVO">Critico</option>
                  <option value="NEUTRO">Neutro</option>
                </select>
                <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                  <span>-</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={btn.preRollSec}
                    onChange={(e) =>
                      handleUpdate(btn.id, { preRollSec: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={`${inputCls} w-11 text-center`}
                    title="Secondi prima (pre-roll)"
                  />
                  <span>s / +</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={btn.postRollSec}
                    onChange={(e) =>
                      handleUpdate(btn.id, { postRollSec: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className={`${inputCls} w-11 text-center`}
                    title="Secondi dopo (post-roll)"
                  />
                  <span>s</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(btn.id)}
                  aria-label={`Elimina ${btn.label}`}
                  className="p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Aggiungi nuovo tag */}
          <form
            onSubmit={handleAdd}
            className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Aggiungi nuovo tipo di evento
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Es. Riaggressione, Rigore, Cambio lato..."
                className={`${inputCls} sm:col-span-4`}
              />
              <input
                type="text"
                maxLength={1}
                value={newKey}
                onChange={(e) => setNewKey(e.target.value.toUpperCase())}
                placeholder="Tasto"
                className={`${inputCls} sm:col-span-1 font-mono text-center`}
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TagCategory)}
                className={`${inputCls} sm:col-span-3`}
              >
                {TAG_CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {TAG_CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
              <select
                value={newArea}
                onChange={(e) => setNewArea(e.target.value as AnalysisArea)}
                className={`${inputCls} sm:col-span-2`}
              >
                {(Object.keys(AREA_LABELS) as AnalysisArea[]).map((a) => (
                  <option key={a} value={a}>
                    {AREA_LABELS[a].split(' ')[0]}
                  </option>
                ))}
              </select>
              <select
                value={newOutcome}
                onChange={(e) => setNewOutcome(e.target.value as EventOutcome)}
                className={`${inputCls} sm:col-span-2`}
              >
                <option value="POSITIVO">Riuscito</option>
                <option value="NEGATIVO">Critico</option>
                <option value="NEUTRO">Neutro</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Colore ${c}`}
                    onClick={() => setNewColor(c)}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      newColor === c ? 'ring-2 ring-slate-900 dark:ring-white scale-110' : 'opacity-80'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs font-mono text-slate-600 dark:text-slate-400">
                <span>Pre</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={newPre}
                  onChange={(e) => setNewPre(Number(e.target.value) || 0)}
                  className={`${inputCls} w-12 text-center`}
                />
                <span>Post</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={newPost}
                  onChange={(e) => setNewPost(Number(e.target.value) || 0)}
                  className={`${inputCls} w-12 text-center`}
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-500 text-white font-sans font-semibold rounded-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Aggiungi
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-[#0B1120]">
          <button
            type="button"
            onClick={() => {
              onReset();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Ripristina predefiniti
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
            >
              Annulla
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-md"
            >
              Salva pulsanti
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
