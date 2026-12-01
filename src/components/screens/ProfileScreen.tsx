import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  Download,
  FolderUp,
  Globe,
  Moon,
  Shield,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { workspaceRepository } from '../../services/storageRepository';
import { NextAppIcon, NextWordmarkBadge } from '../ui/BrandLogo';
import { UserAvatar } from '../ui/UserAvatar';

const LANGUAGES = [
  'English (Global)',
  'Español',
  'Français',
  'Deutsch',
  '日本語',
  'हिन्दी',
  'Português',
];

export function ProfileScreen() {
  const {
    profile,
    preferences,
    plans,
    standaloneTasks,
    updateProfile,
    setTheme,
    updatePreferences,
    resetWorkspaceData,
    exportWorkspace,
    importWorkspace,
    showToast,
  } = useNext();

  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [role, setRole] = useState(profile.role);
  const [location, setLocation] = useState(profile.location);
  const [bio, setBio] = useState(profile.bio);
  const [profileError, setProfileError] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);

  useEffect(() => {
    setName(profile.name);
    setEmail(profile.email);
    setRole(profile.role);
    setLocation(profile.location);
    setBio(profile.bio);
    setProfileError('');
  }, [profile]);

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (trimmedName.length > 0 && trimmedName.length < 2) {
      setProfileError('Please enter at least 2 characters for your display name.');
      return;
    }
    if (trimmedEmail.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setProfileError('Please enter a valid email address, or leave it blank.');
      return;
    }
    setProfileError('');
    updateProfile({
      name: trimmedName,
      email: trimmedEmail,
      role: role.trim(),
      location: location.trim(),
      bio: bio.trim(),
    });
  }

  function handleBackupImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Backup file is too large (max 5 MB).', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importWorkspace(reader.result);
      }
    };
    reader.readAsText(file);
  }

  function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 2 * 1024 * 1024) {
      showToast('Please choose an image under 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-8 sm:space-y-9 pb-dock-safe">
      <div className="pt-1 sm:pt-2">
        <h1 className="font-display text-[1.95rem] sm:text-[2.6rem] font-extrabold tracking-[-0.04em] leading-none text-[#10121B] dark:text-white">
          Profile & Settings
        </h1>
        <p className="text-sm text-[#55586B] dark:text-[#989DB6] mt-2">
          Personalize your NEXT identity, spatial theme, notifications, and workspace storage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Personal Identity + Brand Showcase */}
        <div className="lg:col-span-7 space-y-6">
        <section className="glass-panel rounded-[32px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-[#10121B]/[0.07] dark:border-white/[0.08]">
            <div className="relative w-20 h-20 rounded-full p-0.5 bg-gradient-to-tr from-[#3563E9] via-[#8C82FF] to-[#34D399] shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#F3F3F7] dark:border-[#0B0D18]">
                <UserAvatar
                  name={profile.name}
                  avatarUrl={profile.avatarUrl}
                  textSizeClass="text-xl"
                  iconSizeClass="w-8 h-8"
                />
              </div>
            </div>
            <div className="space-y-1.5 min-w-0">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#10121B] dark:text-white truncate">
                {profile.name.trim() || 'Your NEXT Profile'}
              </h2>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                {[profile.role.trim(), profile.location.trim()].filter(Boolean).join(' · ') ||
                  'Add your name, role, or location to personalise NEXT'}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <label className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold glass-circle-btn text-[#10121B] dark:text-white cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{profile.avatarUrl ? 'Change photo' : 'Add photo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
                {profile.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => updateProfile({ avatarUrl: '' })}
                    className="px-3 py-1.5 rounded-full text-xs font-medium text-[#55586B] dark:text-[#989DB6] hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5">
                  Full name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] focus:outline-none focus:border-[#3563E9]"
                />
              </div>

              <div>
                <label htmlFor="profile-email" className="block text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5">
                  Email address (optional)
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] focus:outline-none focus:border-[#3563E9]"
                />
              </div>

              <div>
                <label htmlFor="profile-role" className="block text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5">
                  Role or focus
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Student, Designer, Founder"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] focus:outline-none focus:border-[#3563E9]"
                />
              </div>

              <div>
                <label htmlFor="profile-location" className="block text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5">
                  Location
                </label>
                <input
                  id="profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="City or timezone"
                  className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] focus:outline-none focus:border-[#3563E9]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-bio" className="block text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5">
                Current chapter note
              </label>
              <textarea
                id="profile-bio"
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="What are you focusing on in this chapter of your life?"
                className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.05] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white placeholder:text-[#84889E] resize-none focus:outline-none focus:border-[#3563E9]"
              />
            </div>

            {profileError && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {profileError}
              </p>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-6 py-3 rounded-full btn-monochrome text-sm font-semibold"
              >
                Save Profile
              </button>
            </div>
          </form>
        </section>

        {/* NEXT Brand Identity Showcase Card */}
        <section className="glass-pass dot-matrix-subtle rounded-[32px] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <NextAppIcon size="xl" alt="NEXT app icon" />
            <div className="space-y-1">
              <NextWordmarkBadge size="sm" alt="NEXT" />
              <p className="text-sm font-semibold text-[#10121B] dark:text-white pt-0.5">
                Know what to do next.
              </p>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                Personal Life Operating System · Spatial Edition
              </p>
            </div>
          </div>
          <div className="sm:text-right text-xs text-[#55586B] dark:text-[#989DB6] font-mono-tabular">
            <p className="font-semibold text-[#10121B] dark:text-white">NEXT v1.0</p>
            <p className="mt-0.5">AI Planning · Focus · Live</p>
          </div>
        </section>
        </div>

        {/* Right: Appearance, Notifications, Language, Privacy & Data */}
        <aside className="lg:col-span-5 space-y-5">
          {/* Spatial Theme Switcher with Mini Visual Previews */}
          <div className="glass-panel rounded-[30px] p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#10121B] dark:text-white">
              Appearance
            </h2>
            <div className="grid grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={preferences.theme === 'light'}
                className={`p-3.5 rounded-[22px] border text-left transition-all space-y-3 ${
                  preferences.theme === 'light'
                    ? 'border-[#3563E9] ring-2 ring-[#3563E9]/20 bg-white/85 dark:bg-white/[0.08]'
                    : 'border-[#10121B]/10 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]'
                }`}
              >
                {/* Mini Light Pearl UI Preview */}
                <div className="h-14 rounded-xl bg-gradient-to-br from-[#EFEFFF] via-[#F7F7FA] to-[#E6F4EE] border border-[#10121B]/10 p-2.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-1.5 rounded-full bg-[#10121B]/70" />
                    <Sun className="w-3.5 h-3.5 text-[#3563E9]" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 flex-1 rounded-full bg-[#3563E9]/45" />
                    <span className="w-4 h-2 rounded-full bg-[#10121B]" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#10121B] dark:text-white">Light Pearl</p>
                    <p className="text-[11px] text-[#55586B] dark:text-[#989DB6]">Alabaster glass</p>
                  </div>
                  {preferences.theme === 'light' && <Check className="w-4 h-4 text-[#3563E9]" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={preferences.theme === 'dark'}
                className={`p-3.5 rounded-[22px] border text-left transition-all space-y-3 ${
                  preferences.theme === 'dark'
                    ? 'border-[#66A4FF] ring-2 ring-[#66A4FF]/25 bg-white/80 dark:bg-white/[0.09]'
                    : 'border-[#10121B]/10 dark:border-white/10 bg-white/40 dark:bg-white/[0.03]'
                }`}
              >
                {/* Mini Midnight Obsidian UI Preview */}
                <div className="h-14 rounded-xl bg-gradient-to-br from-[#141E46] via-[#090B14] to-[#05060B] border border-white/12 p-2.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-1.5 rounded-full bg-white/80" />
                    <Moon className="w-3.5 h-3.5 text-[#8BB0FF]" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 flex-1 rounded-full bg-[#5B8CFF]/75" />
                    <span className="w-4 h-2 rounded-full bg-white" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#10121B] dark:text-white">Midnight</p>
                    <p className="text-[11px] text-[#55586B] dark:text-[#989DB6]">Obsidian aura</p>
                  </div>
                  {preferences.theme === 'dark' && <Check className="w-4 h-4 text-[#66A4FF]" />}
                </div>
              </button>
            </div>
          </div>

          {/* Notifications & Language */}
          <div className="glass-panel rounded-[30px] p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#10121B] dark:text-white">
              Notifications & Language
            </h2>

            <div className="divide-y divide-[#10121B]/[0.06] dark:divide-white/[0.07]">
              {[
                {
                  key: 'morningBriefing' as const,
                  label: 'Morning briefing',
                  desc: 'Daily digest of your top next steps',
                },
                {
                  key: 'milestoneAlerts' as const,
                  label: 'Milestone alerts',
                  desc: 'Reminders 48h ahead of key dates',
                },
                {
                  key: 'focusReminders' as const,
                  label: 'Focus completion chime',
                  desc: 'Visual alert when a focus timer finishes',
                },
                {
                  key: 'liveUpdatesEnabled' as const,
                  label: 'NEXT Live activity updates',
                  desc: 'Keep pinned journey ready for live surfaces',
                },
              ].map((item) => {
                const enabled = preferences.notifications[item.key];
                return (
                  <div key={item.key} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#10121B] dark:text-white">{item.label}</p>
                      <p className="text-xs text-[#55586B] dark:text-[#989DB6]">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.label}
                      onClick={() =>
                        updatePreferences({
                          notifications: {
                            ...preferences.notifications,
                            [item.key]: !enabled,
                          },
                        })
                      }
                      className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                        enabled ? 'bg-[#3563E9] dark:bg-[#5B8CFF]' : 'bg-[#10121B]/15 dark:bg-white/15'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                          enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <label
                htmlFor="pref-language"
                className="flex items-center gap-1.5 text-xs font-medium text-[#55586B] dark:text-[#989DB6] mb-1.5"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Language preference</span>
              </label>
              <select
                id="pref-language"
                value={preferences.language}
                onChange={(e) => {
                  updatePreferences({ language: e.target.value });
                  showToast(`Language preference set to ${e.target.value}.`);
                }}
                className="w-full px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-[#131624] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Privacy & Data Persistence */}
          <div className="glass-panel rounded-[30px] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#3563E9] dark:text-[#8BB0FF]" />
              <h2 className="font-display text-base font-bold text-[#10121B] dark:text-white">
                Privacy & Storage
              </h2>
            </div>

            <div className="flex items-center justify-between gap-3 py-1">
              <div>
                <p className="text-sm font-medium text-[#10121B] dark:text-white">
                  Share plan context with Ask NEXT
                </p>
                <p className="text-xs text-[#55586B] dark:text-[#989DB6]">
                  Lets Gemini reference active plans when answering questions
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.privacy.sharePlanContextWithAi}
                aria-label="Share plan context with Ask NEXT"
                onClick={() =>
                  updatePreferences({
                    privacy: {
                      ...preferences.privacy,
                      sharePlanContextWithAi: !preferences.privacy.sharePlanContextWithAi,
                    },
                  })
                }
                className={`w-11 h-6 rounded-full transition-colors p-0.5 shrink-0 ${
                  preferences.privacy.sharePlanContextWithAi
                    ? 'bg-[#1E8A68] dark:bg-[#34D399]'
                    : 'bg-[#10121B]/15 dark:bg-white/15'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    preferences.privacy.sharePlanContextWithAi ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="pt-3 border-t border-[#10121B]/[0.07] dark:border-white/[0.08] space-y-2 text-xs text-[#55586B] dark:text-[#989DB6]">
              <div className="flex items-center gap-1.5 font-semibold text-[#10121B] dark:text-white">
                <Database className="w-3.5 h-3.5 text-[#3563E9] dark:text-[#8BB0FF]" />
                <span>{workspaceRepository.providerName}</span>
              </div>
              <p className="tabular-nums leading-relaxed">
                Storing {plans.length} {plans.length === 1 ? 'plan' : 'plans'} and{' '}
                {standaloneTasks.length} daily {standaloneTasks.length === 1 ? 'task' : 'tasks'} privately on this device. Export or restore a JSON backup anytime.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={exportWorkspace}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.09] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.14] active:scale-[0.97] transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Backup JSON</span>
              </button>

              <label className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-[#10121B]/[0.06] dark:bg-white/[0.09] text-[#10121B] dark:text-white hover:bg-[#10121B]/[0.11] dark:hover:bg-white/[0.14] active:scale-[0.97] transition-all cursor-pointer">
                <FolderUp className="w-3.5 h-3.5" />
                <span>Import Backup</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleBackupImport}
                  className="sr-only"
                />
              </label>

              {confirmingReset ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetWorkspaceData();
                      setConfirmingReset(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 active:scale-[0.97] transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="px-3 py-2.5 rounded-full text-xs font-medium text-[#55586B] dark:text-[#989DB6] hover:text-[#10121B] dark:hover:text-white"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 active:scale-[0.97] transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All Data</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
