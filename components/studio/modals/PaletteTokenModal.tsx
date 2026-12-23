'use client';

import React, { useEffect, useState } from 'react';
import { Button, Input, Modal, NativeSelect } from '@/components/ui';
import { PaletteVariable } from '@/lib/data/studioData';
import { useStudio } from '@/components/studio/context/StudioContext';
import {
  isDuplicatePaletteId,
  slugifyPaletteTokenId,
} from '@/lib/services/paletteWorkbench';

const NEW_FAMILY_VALUE = '__new_family__';

export function AddPaletteModal() {
  const {
    t,
    isAddPaletteOpen,
    setIsAddPaletteOpen,
    handleCreatePalette,
    paletteVariables,
    dynamicFamilyKeys,
  } = useStudio();

  const [newPaletteName, setNewPaletteName] = useState('');
  const [newPaletteId, setNewPaletteId] = useState('');
  const [idTouched, setIdTouched] = useState(false);
  const [newPaletteCategory, setNewPaletteCategory] =
    useState<PaletteVariable['category']>('color');
  const [newPaletteFamily, setNewPaletteFamily] = useState('blue');
  const [customFamily, setCustomFamily] = useState('');
  const [newPaletteValue, setNewPaletteValue] = useState('var(--accent-primary)');
  const [newPaletteDesc, setNewPaletteDesc] = useState('');

  const familyOptions = dynamicFamilyKeys.length > 0 ? dynamicFamilyKeys : ['blue'];
  const effectiveFamily =
    newPaletteFamily === NEW_FAMILY_VALUE
      ? customFamily.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '')
      : newPaletteFamily;
  const duplicateId = isDuplicatePaletteId(paletteVariables, newPaletteId);
  const canSubmit =
    newPaletteName.trim() !== '' &&
    newPaletteId.trim() !== '' &&
    newPaletteValue.trim() !== '' &&
    !duplicateId &&
    (newPaletteCategory !== 'color' || effectiveFamily !== '');

  const handleNameChange = (name: string) => {
    setNewPaletteName(name);
    // Auto-generate the --atom-palette-… slug until the user edits
    // the ID field directly (manual override wins from then on).
    if (!idTouched) setNewPaletteId(slugifyPaletteTokenId(name));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    handleCreatePalette({
      id: newPaletteId,
      name: newPaletteName,
      category: newPaletteCategory,
      value: newPaletteValue,
      description: newPaletteDesc,
      family: effectiveFamily,
    });
    setNewPaletteName('');
    setNewPaletteId('');
    setIdTouched(false);
    setCustomFamily('');
    setNewPaletteValue('var(--accent-primary)');
    setNewPaletteDesc('');
  };

  return (
    <Modal
      isOpen={isAddPaletteOpen}
      onClose={() => setIsAddPaletteOpen(false)}
      title={t('addPaletteBtn')}
    >
      <div className="space-y-4 text-xs">
        <div className="space-y-3">
          <div>
            <label className="font-semibold text-(--text-secondary) block mb-1">
              {t('paletteNameLabel')}
            </label>
            <Input
              type="text"
              value={newPaletteName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={t('paletteNamePlaceholder')}
              autoFocus
            />
          </div>

          <div>
            <label className="font-semibold text-(--text-secondary) block mb-1">
              {t('paletteIdLabel')}
            </label>
            <Input
              type="text"
              value={newPaletteId}
              onChange={(e) => {
                setIdTouched(true);
                setNewPaletteId(e.target.value);
              }}
              placeholder={t('paletteIdPlaceholder')}
              className="font-mono"
              error={duplicateId ? t('paletteDuplicateId') : undefined}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-(--text-secondary) block mb-1">
                {t('thPaletteCategory')}
              </label>
              <NativeSelect
                value={newPaletteCategory}
                onChange={(e) =>
                  setNewPaletteCategory(e.target.value as PaletteVariable['category'])
                }
                className="w-full"
              >
                <option value="color">{t('paletteCategoryColor')}</option>
                <option value="size">{t('paletteCategorySize')}</option>
                <option value="radius">{t('paletteCategoryRadius')}</option>
                <option value="typography">{t('paletteCategoryTypography')}</option>
              </NativeSelect>
            </div>

            {newPaletteCategory === 'color' && (
              <div>
                <label className="font-semibold text-(--text-secondary) block mb-1">
                  {t('paletteFamilyLabel')}
                </label>
                <NativeSelect
                  value={newPaletteFamily}
                  onChange={(e) => setNewPaletteFamily(e.target.value)}
                  className="w-full"
                >
                  {familyOptions.map((family) => (
                    <option key={family} value={family}>
                      {family.charAt(0).toUpperCase() + family.slice(1)}
                    </option>
                  ))}
                  <option value={NEW_FAMILY_VALUE}>{t('paletteNewFamily')}</option>
                </NativeSelect>
                {newPaletteFamily === NEW_FAMILY_VALUE && (
                  <Input
                    type="text"
                    value={customFamily}
                    onChange={(e) => setCustomFamily(e.target.value)}
                    placeholder={t('paletteNewFamilyPlaceholder')}
                    className="font-mono mt-2"
                    aria-label={t('paletteNewFamily')}
                  />
                )}
              </div>
            )}
          </div>

          <div>
            <label className="font-semibold text-(--text-secondary) block mb-1">
              {t('thPaletteValue')}
            </label>
            <Input
              type="text"
              value={newPaletteValue}
              onChange={(e) => setNewPaletteValue(e.target.value)}
              placeholder={t('paletteValuePlaceholder')}
              className="font-mono"
            />
          </div>

          <div>
            <label className="font-semibold text-(--text-secondary) block mb-1">
              {t('paletteDescLabel')}
            </label>
            <Input
              type="text"
              value={newPaletteDesc}
              onChange={(e) => setNewPaletteDesc(e.target.value)}
              placeholder={t('paletteDescPlaceholder')}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-(--border-subtle)">
          <Button variant="secondary" size="sm" onClick={() => setIsAddPaletteOpen(false)}>
            {t('cancel')}
          </Button>
          <Button variant="primary" size="sm" onClick={handleSubmit} disabled={!canSubmit}>
            {t('paletteCreateBtn')}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function EditPaletteModal() {
  const { t, editingPalette, setEditingPalette, handleSaveEditPalette } = useStudio();
  const [editName, setEditName] = useState('');
  const [editValue, setEditValue] = useState('');
  const [editDesc, setEditDesc] = useState('');

  useEffect(() => {
    if (editingPalette) {
      setEditName(editingPalette.name);
      setEditValue(editingPalette.value);
      setEditDesc(editingPalette.description || '');
    }
  }, [editingPalette]);

  return (
    <Modal
      isOpen={!!editingPalette}
      onClose={() => setEditingPalette(null)}
      title={editingPalette ? `${t('paletteEditTitle')} (${editingPalette.id})` : ''}
    >
      {editingPalette && (
        <div className="space-y-4 text-xs">
          <div className="space-y-3">
            <div>
              <label className="font-semibold text-(--text-secondary) block mb-1">
                {t('paletteNameLabel')}
              </label>
              <Input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={t('paletteNamePlaceholder')}
                autoFocus
              />
            </div>

            <div>
              <label className="font-semibold text-(--text-secondary) block mb-1">
                {t('thPaletteValue')}
              </label>
              <div className="flex items-center gap-2">
                {editingPalette.category === 'color' && (
                  <span
                    style={{ backgroundColor: editValue }}
                    className="w-7 h-7 rounded border border-(--border-subtle) shrink-0"
                  />
                )}
                <Input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  placeholder={t('paletteValuePlaceholder')}
                  className="font-mono flex-1"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-(--text-secondary) block mb-1">
                {t('paletteDescLabel')}
              </label>
              <Input
                type="text"
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                placeholder={t('paletteDescPlaceholder')}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-(--border-subtle)">
            <Button variant="secondary" size="sm" onClick={() => setEditingPalette(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                handleSaveEditPalette(editingPalette.id, {
                  name: editName,
                  value: editValue,
                  description: editDesc,
                })
              }
            >
              {t('paletteSaveBtn')}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
