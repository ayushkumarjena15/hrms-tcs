import React, { useMemo } from 'react';
import ProfileWorkspace, { DocumentsSectionPanel } from './ProfileWorkspace';

export function PersonalInfoView({ persona, profile, ...actions }) {
  // Saved details win over the account details. Keeps the same object until something is saved, so typing is not lost.
  const person = useMemo(() => ({ ...persona, ...profile, id: persona.id }), [persona.id, profile]);
  return (
    <ProfileWorkspace persona={person} {...actions} />
  );
}

export function DocumentsView({ personalDocuments, onSavePersonalDocuments, onOpenDoc, onShowToast }) {
  return (
    <div className="module-page">
      <DocumentsSectionPanel
        documents={personalDocuments}
        onSaveDocuments={onSavePersonalDocuments}
        onOpenDoc={onOpenDoc}
        onShowToast={onShowToast}
      />
    </div>
  );
}
