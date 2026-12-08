import React from 'react';
import ProfileWorkspace, { DocumentsSectionPanel } from './ProfileWorkspace';

export function PersonalInfoView({ persona, activeSub, onSaveProfile, onOpenDoc, onShowToast }) {
  return (
    <ProfileWorkspace
      persona={persona}
      activeSub={activeSub}
      onSaveProfile={onSaveProfile}
      onOpenDoc={onOpenDoc}
      onShowToast={onShowToast}
    />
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
