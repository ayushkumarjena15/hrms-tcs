import React, { useState } from 'react';
import { CalendarDays, Flag, Sparkles, TreePine } from 'lucide-react';

/**
 * Trusent Consulting Pvt. Ltd. geometric emblem inside a crisp circular badge.
 */
export function HrmsBadgeIcon({ variant = 'light', size = 34 }) {
  const isLightSurface = variant === 'light';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Trusent Consulting Pvt. Ltd. Logo"
    >
      <circle
        cx="50"
        cy="50"
        r={isLightSurface ? 47.5 : 49}
        fill="#ffffff"
        stroke={isLightSurface ? '#cbd5e1' : 'rgba(255, 255, 255, 0.28)'}
        strokeWidth={isLightSurface ? 2.5 : 2}
      />
      <polygon
        points="50,19 54.59,26.87 30.99,67.73 78.41,67.73 83,75.6 17,75.6"
        fill="#19227D"
      />
      <polygon
        points="56.99,31.02 60.27,36.7 47.38,59.21 73.38,59.21 76.23,64.02 37.98,64.02"
        fill="#19227D"
      />
      <polygon
        points="62.46,40.42 71.2,55.49 53.72,55.49"
        fill="#19227D"
      />
    </svg>
  );
}

/** Waving avatars, chosen by the gender in the profile. */
const BOY_AVATAR = {
  avatarCutoutUrl: '/boy-avatar-waving.png',
  avatarBodyUrl: '/boy-waving-body.png',
  avatarHandUrl: '/boy-waving-hand.png',
  avatarCuffUrl: '/boy-waving-cuff.png',
};
const GIRL_AVATAR = {
  avatarCutoutUrl: '/girl-avatar-waving.svg',
  avatarBodyUrl: '/girl-waving-body.svg',
  avatarHandUrl: '/girl-waving-hand.svg',
  avatarCuffUrl: '/girl-waving-cuff.svg',
};

/**
 * Real 3D animated-style employee portrait avatar with optional live ID card motion & holographic shimmer.
 */
export function EmployeeAvatar({ persona: basePersona, size = 48, animated = false, shape = 'circle', popOut = false }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [rigFailed, setRigFailed] = useState(false);
  const isFemale = basePersona?.gender === 'Female';
  const wavingAvatar = isFemale ? GIRL_AVATAR : basePersona?.gender === 'Male' ? BOY_AVATAR : null;
  const persona = { ...basePersona, ...wavingAvatar };
  const radius = shape === 'rounded' ? '10px' : '50%';
  if (basePersona?.photo) {
    return (
      <img
        src={basePersona.photo}
        alt={basePersona.name || 'Employee photo'}
        className="avatar-photo"
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }

  const hasWavingRig = Boolean(persona?.avatarBodyUrl && persona?.avatarHandUrl && persona?.avatarCuffUrl);

  if (popOut && !imgFailed && hasWavingRig) {
    const stageW = size;
    const stageH = Math.round(size * 1.07);
    const rigW = Math.round(size * 1.08);
    return (
      <div
        className="id-popout-stage"
        style={{
          width: stageW,
          height: stageH,
          '--rig-w': `${rigW}px`,
        }}
      >
        <div className="id-popout-figure">
          {hasWavingRig && !rigFailed ? (
            <div className="id-popout-rig" aria-label={`${persona.name || 'Employee'} waving avatar`}>
              <div className="id-popout-portal-circle">
                <span className="avatar-holo-sweep" aria-hidden="true" />
              </div>
              <img
                src={persona.avatarBodyUrl}
                alt={persona.name || 'Employee Avatar'}
                className="id-rig-layer id-rig-body"
                onError={() => setRigFailed(true)}
              />
              <img
                src={persona.avatarHandUrl}
                alt=""
                aria-hidden="true"
                className="id-rig-layer id-rig-hand"
                onError={() => setRigFailed(true)}
              />
              <img
                src={persona.avatarCuffUrl}
                alt=""
                aria-hidden="true"
                className="id-rig-layer id-rig-cuff"
                onError={() => setRigFailed(true)}
              />
              <svg
                className="id-wave-ticks"
                viewBox="0 0 42 42"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path d="M8 20L14 6" stroke="#7c5dfa" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M18 26L30 16" stroke="#7c5dfa" strokeWidth="4.5" strokeLinecap="round" />
                <path d="M22 35L36 33" stroke="#7c5dfa" strokeWidth="4.5" strokeLinecap="round" />
              </svg>
              <span className="avatar-live-dot" title="Verified Active ID" />
            </div>
          ) : (
            <div className="id-popout-rig">
              <div className="id-popout-portal-circle">
                <span className="avatar-holo-sweep" aria-hidden="true" />
              </div>
              <img
                src={persona.avatarCutoutUrl}
                alt={persona.name || 'Employee Avatar'}
                className="id-popout-img"
                onError={() => setImgFailed(true)}
              />
              <span className="avatar-live-dot" title="Verified Active ID" />
            </div>
          )}
        </div>
      </div>
    );
  }

  const cutoutPortrait = persona?.avatarCutoutUrl;
  if (cutoutPortrait && !imgFailed) {
    const isCutout = Boolean(persona?.avatarCutoutUrl);
    return (
      <div
        className={`avatar-frame ${isCutout ? 'avatar-frame-portal' : ''} ${animated ? 'avatar-animated' : ''}`}
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          background: isCutout
            ? 'linear-gradient(145deg, #8b6eff 0%, #6c4bf4 65%, #5b3ce6 100%)'
            : persona?.avatarBg || '#dbeafe',
        }}
      >
        <img
          src={cutoutPortrait}
          alt={persona.name || 'Employee Avatar'}
          className={`avatar-img ${isCutout ? 'avatar-img-cutout' : ''} ${animated ? 'avatar-img-motion' : ''}`}
          style={{ borderRadius: isCutout ? 0 : radius }}
          onError={() => setImgFailed(true)}
        />
        {animated && <span className="avatar-holo-sweep" aria-hidden="true" />}
        {animated && <span className="avatar-live-dot" title="Verified Active ID" />}
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ borderRadius: radius, flexShrink: 0 }}
    >
      <circle cx="40" cy="40" r="40" fill={persona?.avatarBg || '#dbeafe'} />
      {isFemale ? (
        <>
          <path d="M22 36C22 22 30 14 40 14C50 14 58 22 58 36V52H22V36Z" fill={persona.avatarHair} />
          <path d="M18 68C19 56 28 50 40 50C52 50 61 56 62 68" fill={persona.avatarShirt} />
          <circle cx="40" cy="35" r="13" fill={persona.avatarSkin} />
          <path d="M27 32C29 22 35 19 40 19C45 19 51 22 53 32C49 27 44 25 40 25C36 25 31 27 27 32Z" fill={persona.avatarHair} />
          <circle cx="35.5" cy="35" r="1.5" fill="#1e293b" />
          <circle cx="44.5" cy="35" r="1.5" fill="#1e293b" />
          <path d="M36.5 40.5C38 42.2 42 42.2 43.5 40.5" stroke="#9a4e3a" strokeWidth="1.6" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M16 70C18 56 27 50 40 50C53 50 62 56 64 70" fill={persona?.avatarShirt || '#1d4ed8'} />
          <circle cx="40" cy="34" r="14" fill={persona?.avatarSkin || '#eab78e'} />
          <path d="M26 30C27 19 33 16 40 16C47 16 53 19 54 30C50 24 45 23 40 23C35 23 30 24 26 30Z" fill={persona?.avatarHair || '#1e293b'} />
          <circle cx="35" cy="34" r="1.5" fill="#1e293b" />
          <circle cx="45" cy="34" r="1.5" fill="#1e293b" />
          <path d="M36 41C38 42.8 42 42.8 44 41" stroke="#854d3d" strokeWidth="1.6" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Deterministic crisp SVG QR code for the Digital ID Card.
 */
export function QrCodeSvg({ size = 56, code = '' }) {
  const seed = code.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const cells = [];
  for (let r = 0; r < 11; r++) {
    for (let c = 0; c < 11; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c > 6;
      const inBottomLeft = r > 6 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      const on = ((r * 13 + c * 7 + seed) % 3) === 0 || (r === 5 && c % 2 === 0);
      if (on) {
        cells.push(<rect key={`${r}-${c}`} x={c * 4 + 2} y={r * 4 + 2} width="3.5" height="3.5" rx="0.5" fill="#0f172a" />);
      }
    }
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="4" fill="#ffffff" />
      <rect x="2" y="2" width="13" height="13" rx="1.5" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="6" y="6" width="5" height="5" fill="#0f172a" />
      <rect x="33" y="2" width="13" height="13" rx="1.5" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="37" y="6" width="5" height="5" fill="#0f172a" />
      <rect x="2" y="33" width="13" height="13" rx="1.5" stroke="#0f172a" strokeWidth="2.5" />
      <rect x="6" y="37" width="5" height="5" fill="#0f172a" />
      {cells}
    </svg>
  );
}

/**
 * Developer workspace illustration for the Check-In panel.
 */
export function RocketWorkspaceArt() {
  return (
    <svg width="96" height="84" viewBox="0 0 110 96" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="56" cy="52" r="34" fill="#eef2ff" />
      <rect x="18" y="32" width="44" height="30" rx="6" fill="#ffffff" stroke="#c7d2fe" strokeWidth="2" />
      <rect x="24" y="38" width="24" height="4" rx="2" fill="#818cf8" />
      <rect x="24" y="46" width="32" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="24" y="52" width="20" height="3" rx="1.5" fill="#cbd5e1" />
      <path d="M74 14C83 22 86 35 83 48L69 52L64 38C66 26 70 19 74 14Z" fill="#3b82f6" />
      <path d="M74 14C78 18 81 24 82 31L68 35C69 26 71 19 74 14Z" fill="#1d4ed8" />
      <circle cx="75" cy="34" r="4" fill="#ffffff" />
      <path d="M64 38L56 44L63 49" fill="#f97316" />
      <path d="M83 48L90 54L80 56" fill="#f97316" />
      <path d="M70 52L68 62L75 56L79 62L79 51" fill="#fb923c" />
      <circle cx="30" cy="70" r="10" fill="#fde68a" />
      <path d="M20 86C22 78 26 75 31 75C36 75 40 78 42 86" fill="#4f46e5" />
    </svg>
  );
}

export function BrandLogo({ size = 'md', variant = 'light' }) {
  const px = size === 'sm' ? 28 : size === 'lg' ? 48 : 36;
  return <HrmsBadgeIcon size={px} variant={variant} />;
}

export function HolidayIcon({ type = 'national', size = 22 }) {
  if (type === 'diwali') return <Sparkles size={size} className="txt-amber" />;
  if (type === 'christmas') return <TreePine size={size} className="txt-green" />;
  if (type === 'newyear' || type === 'professional') return <CalendarDays size={size} className="txt-blue" />;
  return <Flag size={size} className="txt-blue" />;
}
