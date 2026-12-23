import { getMoonIllumination, getMoonPosition, getPosition } from "suncalc";
import { timeZoneCoordinates } from "../data/timeZoneCoordinates.js";

const radians = Math.PI / 180;

export function referencePoint(date, zone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  // Fixed offsets have no representative city. Center an equatorial day on local noon.
  return timeZoneCoordinates(zone) ?? [0, -date.getTimezoneOffset() / 4];
}

function smooth(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

// Face the equator and compress the celestial hemisphere into the valley's sky.
// Project the east-west component, so crossing north or the zenith never jumps.
function project({ altitude, azimuth }, latitude) {
  const east = Math.sin(azimuth * radians) * Math.cos(altitude * radians);
  const across = latitude < 0 ? east : -east;
  const up = Math.sin(altitude * radians);
  return {
    altitude, azimuth, across, x: 0.5 + 0.34 * across,
    lift: up > 0 ? Math.pow(up, 0.68) : up * 2,
  };
}

export function daylight(date, [latitude, longitude] = referencePoint(date)) {
  const sun = project(getPosition(date, latitude, longitude), latitude);
  const position = getMoonPosition(date, latitude, longitude);
  const moon = project(position, latitude);
  const { fraction, angle } = getMoonIllumination(date);
  moon.fraction = fraction;
  moon.rotation = (position.parallacticAngle - angle - 90) * radians;
  moon.visibility = smooth(-1, 2, moon.altitude) * (1 - smooth(-4, 6, sun.altitude));

  const night = 1 - smooth(-14, -3, sun.altitude);
  const warmth = smooth(-9, 0, sun.altitude) * (1 - smooth(0, 16, sun.altitude));
  const day = smooth(-3, 18, sun.altitude);
  const sunlight = smooth(-5, 3, sun.altitude);
  const moonlight = moon.visibility * fraction * (0.4 + 0.6 * smooth(0, 35, moon.altitude));
  return {
    sun, moon, night, warmth, day, sunlight, moonlight,
    stars: night * (1 - 0.38 * moonlight),
    clouds: smooth(-11, 1, sun.altitude),
    direction: sun.across * sunlight + moon.across * moonlight * 0.55,
  };
}
