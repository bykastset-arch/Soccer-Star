import type { Club } from '../types/game';

interface ClubCrestProps {
  club: Club;
  size?: number;
}

export function ClubCrest({ club, size = 40 }: ClubCrestProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M24 4L41 10V23C41 33.4 33.6 41.8 24 45C14.4 41.8 7 33.4 7 23V10L24 4Z"
        fill={club.primaryColor}
        stroke={club.accentColor}
        strokeWidth="2.5"
      />
      <path
        d="M24 6.5L38 11.5V23C38 31.8 31.8 39 24 42V6.5Z"
        fill={club.secondaryColor}
        fillOpacity="0.42"
      />
      <text
        x="24"
        y="27"
        textAnchor="middle"
        fill={club.accentColor === club.primaryColor ? '#ffffff' : club.accentColor}
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Oswald, sans-serif"
        letterSpacing="0.5"
      >
        {club.shortCode}
      </text>
    </svg>
  );
}
