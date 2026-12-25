import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDocumentSize,
  formatJoinDate,
  formatUploadDateLabel,
  getGeneralDetails,
  getProfileProgress,
  inferDocumentFileType,
  resolveJoinDate,
} from './profileDetails.js';

const address = { line1: '12 MG Road', city: 'Sambalpur', state: 'Odisha', pincode: '768001' };
const full = {
  name: 'A', gender: 'Female', mobileDigits: '98765 43210', personalEmail: 'A@mail.test', dobDisplay: '01-01-2000',
  fatherName: 'B', bloodGroup: 'O+', aadhaarNumber: '111122223333', bank: { pan: 'AAAAA1111A' },
  emergencyPhone: '9000000001', emergencyContactName: 'C', presentAddress: address, permanentAddress: address,
  education: [{}], bankAccounts: [{}], family: [{}], personalDocuments: [{}],
};
const verified = { mobile: '9876543210', email: 'a@mail.test' };

test('A complete and verified profile is 100%', () => {
  const progress = getProfileProgress(full, verified);
  assert.equal(progress.percent, 100);
  assert.deepEqual(progress.missing, []);
});

test('Each missing detail is named and lowers the result', () => {
  const progress = getProfileProgress({ ...full, fatherName: '', presentAddress: { ...address, pincode: '' }, family: [] }, verified);
  assert.deepEqual(progress.missing, ["Father's name", 'Present address', 'Family member']);
  assert.equal(progress.done, progress.total - 3);
  assert.ok(progress.percent < 100);
});

test('A changed number is no longer verified', () => {
  assert.deepEqual(getProfileProgress({ ...full, mobileDigits: '9876543211' }, verified).missing, ['Email OTP check']);
});

test('Old example values and "Not entered" count as empty', () => {
  const general = getGeneralDetails({ aadhaarNumber: '541289014829', dobDisplay: '14-05-1998', bloodGroup: 'Not entered', esicNumber: '—' });
  assert.deepEqual([general.aadhaarNumber, general.dobDisplay, general.bloodGroup, general.esicNumber], ['', '', '', '']);
  assert.equal(getProfileProgress({}, null).percent, 0);
  assert.ok(getProfileProgress({ ...full, personalDocuments: undefined, documents: [{ name: 'sample' }] }, verified).missing.includes('Document'));
});

test('Join dates format cleanly and resolve in priority order', () => {
  assert.equal(formatJoinDate('2025-06-13'), '13 Jun 2025');
  assert.equal(formatJoinDate('13-06-2025'), '13 Jun 2025');
  assert.equal(formatJoinDate('2026-12-25T04:18:00.000Z'), '25 Dec 2026');
  assert.equal(formatJoinDate('Not entered'), 'Not entered');

  assert.equal(
    resolveJoinDate({
      profile: { personal: { dateOfJoining: '13-06-2025' } },
      employee: { joiningDate: '2024-08-01', createdAt: '2026-01-01' },
      persona: { dateOfJoining: '2025-06-13' },
      authUser: { createdAt: '2026-02-01' },
    }),
    '2024-08-01'
  );
  assert.equal(resolveJoinDate({ authUser: { createdAt: '2026-12-25 09:00:00' } }), '2026-12-25 09:00:00');
});

test('Uploaded document helpers classify file types and sizes cleanly', () => {
  assert.equal(inferDocumentFileType('Passport_Front.pdf', 'application/pdf'), 'PDF');
  assert.equal(inferDocumentFileType('photo.JPG', ''), 'IMG');
  assert.equal(inferDocumentFileType('Archive.zip', 'application/zip'), 'ZIP');
  assert.equal(inferDocumentFileType('Offer_Letter.docx', ''), 'DOC');
  assert.equal(formatDocumentSize(348160), '340 KB');
  assert.equal(formatDocumentSize(2 * 1024 * 1024), '2.0 MB');
  assert.equal(formatUploadDateLabel(new Date(2026, 11, 25)), '25 DEC, 2026');
});
