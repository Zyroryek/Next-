import React from 'react';
import { User } from 'lucide-react';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  sizeClass?: string;
  textSizeClass?: string;
  iconSizeClass?: string;
  className?: string;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
    .slice(0, 2);
}

export function UserAvatar({
  name,
  avatarUrl,
  sizeClass = 'w-full h-full',
  textSizeClass = 'text-xs',
  iconSizeClass = 'w-4 h-4',
  className = '',
}: UserAvatarProps) {
  const cleanUrl = avatarUrl?.trim();
  const initials = getInitials(name);

  if (cleanUrl) {
    return (
      <img
        src={cleanUrl}
        alt={name.trim() || 'User profile'}
        referrerPolicy="no-referrer"
        className={`${sizeClass} object-cover ${className}`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex items-center justify-center bg-gradient-to-br from-[#3563E9]/16 via-[#5752D6]/14 to-[#1E8A68]/16 dark:from-[#5B8CFF]/28 dark:via-[#8C82FF]/24 dark:to-[#34D399]/22 text-[#10121B] dark:text-white font-display font-bold select-none ${className}`}
    >
      {initials ? (
        <span className={textSizeClass}>{initials}</span>
      ) : (
        <User className={`${iconSizeClass} text-[#45485A] dark:text-[#C4C9DF]`} />
      )}
    </div>
  );
}
