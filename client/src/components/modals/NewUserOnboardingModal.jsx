import React, { useEffect, useState } from 'react';
import { Droplets, LogOut, Mail, PhoneCall, ShieldCheck } from 'lucide-react';
import ContactVerification from '../../pages/profile/ContactVerification';

const BLOOD_GROUPS = ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];
const onlyTenDigits = (val) => String(val || '').replace(/\D/g, '').slice(-10);
const sameEmail = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

/**
 * First-login pop-up for new users to enter Emergency Number, Email, and Blood Group
 * and verify through the existing email OTP flow.
 */
export function NewUserOnboardingModal({
  open = false,
  user,
  profile = {},
  verifiedContact = null,
  onSendCode,
  onVerifyCode,
  onSaveProfile,
  onLogout,
}) {
  const [emergencyDigits, setEmergencyDigits] = useState('');
  const [email, setEmail] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const rawEmergency =
      profile?.emergencyPhone ||
      (profile?.emergencyNumber && profile.emergencyNumber !== 'Not entered' ? profile.emergencyNumber : '') ||
      verifiedContact?.mobile ||
      '';
    const rawEmail =
      (profile?.personalEmail && profile.personalEmail.includes('@') ? profile.personalEmail : '') ||
      verifiedContact?.email ||
      user?.email ||
      '';
    const rawBlood =
      profile?.bloodGroup && profile.bloodGroup !== 'Not entered' && BLOOD_GROUPS.includes(profile.bloodGroup)
        ? profile.bloodGroup
        : '';

    setEmergencyDigits(onlyTenDigits(rawEmergency));
    setEmail(rawEmail);
    setBloodGroup(rawBlood);
    setError('');
  }, [open, user?.employeeId, profile, verifiedContact]);

  if (!open) return null;

  const cleanTen = onlyTenDigits(emergencyDigits);
  const cleanEmail = String(email || '').trim();
  const isContactVerified =
    Boolean(verifiedContact) &&
    verifiedContact.mobile === cleanTen &&
    sameEmail(verifiedContact.email, cleanEmail);

  const persistOnboardingProfile = async () => {
    if (!bloodGroup) {
      setError('Please select your blood group.');
      return;
    }
    if (cleanTen.length !== 10) {
      setError('Please enter a valid 10-digit emergency number.');
      return;
    }
    if (!cleanEmail) {
      setError('Please enter a valid email address.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const formattedPhone = `+91 ${cleanTen}`;
      await onSaveProfile?.({
        emergencyNumber: formattedPhone,
        emergencyPhone: cleanTen,
        bloodGroup,
        personalEmail: cleanEmail,
        mobileDigits: profile?.mobileDigits || cleanTen,
        phone: profile?.phone || formattedPhone,
        onboardingProfileCompleted: true,
      });
    } catch (err) {
      setError(err.message || 'Could not save details. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div
        className="modal-box modal-box-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-user-onboarding-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div className="modal-title-wrap">
            <ShieldCheck size={18} className="txt-blue" />
            <div>
              <h3 id="new-user-onboarding-title">Complete Your Emergency &amp; Contact Details</h3>
              <p className="muted-xs" style={{ marginTop: 2 }}>
                Welcome, <strong>{user?.name || 'Employee'}</strong> ({user?.employeeId}) · Verify via OTP to activate your Digital ID &amp; profile.
              </p>
            </div>
          </div>
          {onLogout && (
            <button type="button" className="btn-outline btn-xs" onClick={onLogout}>
              <LogOut size={12} /> Sign out
            </button>
          )}
        </div>

        <div className="modal-form">
          <div className="form-grid-2">
            <label>
              <span><PhoneCall size={12} style={{ verticalAlign: '-1px' }} /> Emergency Number *</span>
              <div className="pf-phone-input">
                <span className="pf-phone-prefix">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit emergency number"
                  value={emergencyDigits}
                  onChange={(e) => setEmergencyDigits(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  required
                />
              </div>
            </label>

            <label>
              <span><Droplets size={12} style={{ verticalAlign: '-1px' }} /> Blood Group *</span>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                required
              >
                <option value="">-- Select Blood Group --</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </label>
          </div>

          <label>
            <span><Mail size={12} style={{ verticalAlign: '-1px' }} /> Email Address (for OTP Verification) *</span>
            <input
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <ContactVerification
            mobile={cleanTen}
            email={cleanEmail}
            verifiedContact={verifiedContact}
            onSendCode={onSendCode}
            onVerifyCode={onVerifyCode}
            onVerified={persistOnboardingProfile}
            contactLabel="Emergency number and email"
            emailHint="Send a 6-digit OTP to this email to verify and save."
            sendDisabled={!bloodGroup}
            sendDisabledNote="Select your blood group first, then send OTP."
          />

          {error && (
            <p className="pf-verify-error" role="alert">
              {error}
            </p>
          )}

          {isContactVerified && (
            <div className="modal-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={persistOnboardingProfile}
                disabled={saving || !bloodGroup || cleanTen.length !== 10 || !cleanEmail}
              >
                {saving ? 'Saving...' : 'Save & Continue to Portal'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
