/** Above this many metres the spot is a rough area, not an exact place (a computer without Wi-Fi or GPS). */
const ROUGH_METRES = 500;

const HOW_TO_ALLOW =
  'Location is blocked, so the punch was not saved. Click the icon beside the web address, allow Location for this site, then punch again.';

const askDevice = (options) =>
  new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 0, ...options });
  });

/** Asks for permission if needed and returns where the device is right now. */
export async function getDeviceLocation() {
  if (!navigator.geolocation || !window.isSecureContext) {
    throw new Error('This browser cannot share location here. Open the site with https in Chrome, Edge or Safari.');
  }
  let position;
  try {
    position = await askDevice({ enableHighAccuracy: true, timeout: 15000 }).catch((err) => {
      if (err.code === err.PERMISSION_DENIED) throw err;
      return askDevice({ enableHighAccuracy: false, timeout: 10000 });
    });
  } catch (err) {
    throw new Error(
      err.code === err.PERMISSION_DENIED
        ? HOW_TO_ALLOW
        : 'Could not find your location, so the punch was not saved. Turn on location (GPS) on your device and try again.'
    );
  }
  const { latitude, longitude, accuracy } = position.coords;
  return { latitude, longitude, accuracy };
}

export const hasExactPlace = (log) => typeof log?.latitude === 'number' && typeof log?.longitude === 'number';

export const isRoughPlace = (log) => log.accuracy > ROUGH_METRES;

export const mapLink = (log) => `https://www.google.com/maps?q=${log.latitude},${log.longitude}`;

export function accuracyText(log) {
  const metres = Math.round(log.accuracy);
  return `Accurate to ${metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${metres} m`}`;
}
