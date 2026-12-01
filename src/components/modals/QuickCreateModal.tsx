import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Plus } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import { ModalSheet, SegmentedGlassControl } from '../ui/GlassSurface';
import { getTodayIso } from '../../utils/planLogic';
import type { TaskPriority } from '../../types/next';

export function QuickCreateModal() {
  const { quickCreateMode, closeQuickCreate, addStandaloneTask, plans } = useNext();

  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(getTodayIso());
  const [dueTime, setDueTime] = useState('10:00');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [linkedPlanId, setLinkedPlanId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (quickCreateMode) {
      setTitle('');
      setDueDate(getTodayIso());
      setDueTime(quickCreateMode === 'event' ? '15:00' : '');
      setPriority('medium');
      setLinkedPlanId('');
      setNotes('');
      setError('');
    }
  }, [quickCreateMode]);

  const isEvent = quickCreateMode === 'event';

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < 2) {
      setError(`Please enter a ${isEvent ? 'title for this event' : 'task title'} (at least 2 characters).`);
      return;
    }
    if (!dueDate) {
      setError('Please choose a valid date.');
      return;
    }

    addStandaloneTask({
      title: trimmed,
      priority,
      dueDate,
      dueTime: dueTime || undefined,
      isEvent,
      completed: false,
      linkedPlanId: linkedPlanId || undefined,
      notes: notes.trim() || undefined,
    });
    closeQuickCreate();
  }

  return (
    <ModalSheet
      open={quickCreateMode !== null}
      onClose={closeQuickCreate}
      title={isEvent ? 'Create an event' : 'Add a task'}
      subtitle={
        isEvent
          ? 'Schedule an appointment, call, or key date in your daily Focus view.'
          : 'Capture a single action item and optionally tie it to an active plan.'
      }
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="quick-create-title"
            className="block text-sm font-medium text-[#10121B] dark:text-[#F4F5FA] mb-1.5"
          >
            {isEvent ? 'Event title' : 'Task title'}
          </label>
          <input
            id="quick-create-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder={
              isEvent ? 'e.g. Apartment lease walkthrough with landlord' : 'e.g. Call bank to confirm wire limit'
            }
            className="w-full px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white placeholder:text-[#8E92A8] focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF]"
            autoFocus
          />
          {error && (
            <p role="alert" className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="quick-create-date"
              className="flex items-center gap-1.5 text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Date</span>
            </label>
            <input
              id="quick-create-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF]"
            />
          </div>

          <div>
            <label
              htmlFor="quick-create-time"
              className="flex items-center gap-1.5 text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-1.5"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Time {isEvent ? '' : '(optional)'}</span>
            </label>
            <input
              id="quick-create-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <div>
            <span className="block text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-1.5">
              Priority
            </span>
            <SegmentedGlassControl
              ariaLabel="Task priority"
              layoutGroupId="quick-create-priority"
              value={priority}
              onChange={(next) => setPriority(next)}
              className="w-full grid grid-cols-3"
              items={[
                { id: 'low', label: 'Low' },
                { id: 'medium', label: 'Medium' },
                { id: 'high', label: 'High' },
              ]}
            />
          </div>

          <div>
            <label
              htmlFor="quick-create-plan"
              className="block text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-1.5"
            >
              Link to plan (optional)
            </label>
            <select
              id="quick-create-plan"
              value={linkedPlanId}
              onChange={(e) => setLinkedPlanId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-[#131726] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF]"
            >
              <option value="">Personal daily item</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="quick-create-notes"
            className="block text-xs font-medium text-[#55586B] dark:text-[#9CA0B8] mb-1.5"
          >
            Notes (optional)
          </label>
          <textarea
            id="quick-create-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Location, contact details, or reminders..."
            className="w-full px-4 py-3 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-[#10121B]/12 dark:border-white/12 text-sm text-[#10121B] dark:text-white placeholder:text-[#8E92A8] focus:outline-none focus:border-[#5752D6] dark:focus:border-[#8C82FF] resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={closeQuickCreate}
            className="px-4 py-2.5 rounded-full text-sm font-medium text-[#55586B] dark:text-[#A4A8BE] hover:bg-[#10121B]/[0.05] dark:hover:bg-white/[0.06] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome"
          >
            <Plus className="w-4 h-4" />
            <span>{isEvent ? 'Save Event' : 'Add Task'}</span>
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
