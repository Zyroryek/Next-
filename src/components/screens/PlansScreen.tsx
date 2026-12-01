import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, LayoutGrid, Plus, Search } from 'lucide-react';
import { useNext } from '../../context/NextContext';
import {
  CategoryIcon,
  MediaCover,
  ProgressBar,
  SegmentedGlassControl,
} from '../ui/GlassSurface';
import { calculatePlanProgress, filterPlans, formatShortDate } from '../../utils/planLogic';
import type { PlanCategory, PlanStatus } from '../../types/next';

const STATUS_TABS: Array<{ id: 'all' | PlanStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

const CATEGORY_OPTIONS: Array<'All' | PlanCategory> = [
  'All',
  'Relocation',
  'Travel',
  'Career',
  'Education',
  'Business',
  'Finance',
  'Health',
  'Home',
  'Event',
  'Personal',
];

export function PlansScreen() {
  const { plans, openPlanWorkspace, openPlanGenerator, activeLivePlanId } = useNext();

  const [statusFilter, setStatusFilter] = useState<'all' | PlanStatus>('all');
  const [category, setCategory] = useState<'All' | PlanCategory>('All');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'timeline'>('grid');

  const filteredPlans = useMemo(
    () => filterPlans(plans, { statusFilter, category, query }),
    [plans, statusFilter, category, query]
  );

  const timelineEvents = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      title: string;
      planTitle: string;
      planId: string;
      category: PlanCategory;
      kind: 'Milestone' | 'Target Date';
      completed: boolean;
    }> = [];
    for (const plan of filteredPlans) {
      for (const ms of plan.milestones) {
        items.push({
          id: `${plan.id}_${ms.id}`,
          date: ms.date,
          title: ms.title,
          planTitle: plan.title,
          planId: plan.id,
          category: plan.category,
          kind: 'Milestone',
          completed: ms.completed,
        });
      }
      items.push({
        id: `${plan.id}_target`,
        date: plan.targetDate,
        title: `Target completion: ${plan.title}`,
        planTitle: plan.title,
        planId: plan.id,
        category: plan.category,
        kind: 'Target Date',
        completed: plan.status === 'completed',
      });
    }
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredPlans]);

  return (
    <div className="space-y-8 sm:space-y-9 pb-dock-safe">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1 sm:pt-2">
        <div>
          <h1 className="font-display text-[1.95rem] sm:text-[2.6rem] font-extrabold tracking-[-0.04em] leading-none text-[#10121B] dark:text-white">
            Life Plans
          </h1>
          <p className="text-sm text-[#55586B] dark:text-[#989DB6] mt-2 tabular-nums">
            {plans.filter((p) => p.status === 'active').length} active ·{' '}
            {plans.filter((p) => p.status === 'upcoming').length} upcoming ·{' '}
            {plans.filter((p) => p.status === 'completed').length} completed
          </p>
        </div>

        <button
          type="button"
          onClick={() => openPlanGenerator()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold btn-monochrome whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Life Plan</span>
        </button>
      </div>

      {/* Liquid Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
        <SegmentedGlassControl
          items={STATUS_TABS}
          value={statusFilter}
          onChange={setStatusFilter}
          layoutGroupId="plans-status-pill"
          ariaLabel="Filter plans by status"
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial min-w-[220px]">
            <Search className="w-4 h-4 text-[#7D8299] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              aria-label="Search plans"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plans or steps..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white/75 dark:bg-white/[0.06] border border-[#10121B]/10 dark:border-white/10 backdrop-blur-xl text-sm text-[#10121B] dark:text-white placeholder:text-[#7D8299] focus:outline-none focus:border-[#3563E9] dark:focus:border-[#66A4FF]"
            />
          </div>

          <select
            aria-label="Filter plans by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'All' | PlanCategory)}
            className="px-4 py-2.5 rounded-full bg-white/75 dark:bg-[#131624] border border-[#10121B]/10 dark:border-white/10 text-sm text-[#10121B] dark:text-white focus:outline-none focus:border-[#3563E9]"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt === 'All' ? 'All categories' : opt}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 rounded-full bg-[#10121B]/[0.06] dark:bg-white/[0.08] border border-[#10121B]/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card grid view"
              aria-pressed={viewMode === 'grid'}
              className={`p-2 rounded-full transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-[#10121B] shadow-sm'
                  : 'text-[#55586B] dark:text-[#989DB6]'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('timeline')}
              aria-label="Timeline view"
              aria-pressed={viewMode === 'timeline'}
              className={`p-2 rounded-full transition-colors ${
                viewMode === 'timeline'
                  ? 'bg-white text-[#10121B] shadow-sm'
                  : 'text-[#55586B] dark:text-[#989DB6]'
              }`}
            >
              <Calendar className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredPlans.length === 0 ? (
        <div className="glass-panel rounded-[30px] p-10 sm:p-12 text-center space-y-4">
          <p className="font-display text-xl font-bold text-[#10121B] dark:text-white">
            {plans.length === 0 ? 'Start your first life plan' : 'No matching plans found'}
          </p>
          <p className="text-sm text-[#55586B] dark:text-[#989DB6] max-w-md mx-auto leading-relaxed">
            {plans.length === 0
              ? 'Describe a relocation, trip, career transition, or personal goal. NEXT maps out the phases, checklist, documents, and budget for you.'
              : 'Adjust your search or category filter, or create a new plan tailored to what comes next.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {plans.length > 0 && (query || statusFilter !== 'all' || category !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  setCategory('All');
                }}
                className="px-4 py-2.5 rounded-full text-sm font-medium border border-[#10121B]/15 dark:border-white/15 text-[#10121B] dark:text-white"
              >
                Clear filters
              </button>
            )}
            <button
              type="button"
              onClick={() => openPlanGenerator()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold btn-monochrome"
            >
              <Plus className="w-4 h-4" />
              <span>{plans.length === 0 ? 'Create Your First Plan' : 'New Life Plan'}</span>
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((plan) => {
            const prog = calculatePlanProgress(plan);
            const isPinnedLive = activeLivePlanId === plan.id;
            return (
              <article
                key={plan.id}
                className="group glass-panel rounded-[30px] overflow-hidden flex flex-col hover:-translate-y-1.5 active:scale-[0.985]"
              >
                <button
                  type="button"
                  onClick={() => openPlanWorkspace(plan.id)}
                  className="text-left flex flex-col flex-1 w-full focus-visible:outline-2 focus-visible:outline-[#5752D6]"
                >
                  <div className="relative">
                    <MediaCover
                      src={plan.coverImage}
                      alt={plan.title}
                      category={plan.category}
                      accentHue={plan.accentHue}
                      className="h-40"
                    />
                    <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between text-white">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/90">
                        <CategoryIcon category={plan.category} className="w-3.5 h-3.5" />
                        <span>{plan.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{plan.status}</span>
                      </span>
                      <span className="font-mono-tabular text-sm font-bold text-white">
                        {prog.percentage}%
                      </span>
                    </div>
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-[#10121B] dark:text-white group-hover:text-[#3563E9] dark:group-hover:text-[#96B8FF] transition-colors">
                          {plan.title}
                        </h2>
                      </div>
                      <p className="text-xs text-[#55586B] dark:text-[#989DB6] line-clamp-2 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-[#10121B]/[0.06] dark:border-white/[0.08]">
                      <div className="flex items-center justify-between text-xs text-[#55586B] dark:text-[#989DB6]">
                        <span className="tabular-nums">
                          {prog.completedTasks}/{prog.totalTasks} steps · Target {formatShortDate(plan.targetDate)}
                        </span>
                        {isPinnedLive && (
                          <span className="font-semibold text-[#3563E9] dark:text-[#8BB0FF]">
                            NEXT Live
                          </span>
                        )}
                      </div>
                      <ProgressBar value={prog.percentage} tone={plan.accentHue} />
                    </div>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        /* Architectural Vertical Dotted-Node Timeline Rail */
        <div className="glass-panel rounded-[30px] p-6 sm:p-8">
          <div className="flex items-center justify-between pb-5 border-b border-[#10121B]/[0.07] dark:border-white/[0.08]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#10121B] dark:text-white">
                Chronological Horizon
              </h2>
              <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">
                Every milestone and target date across your filtered life plans.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#55586B] dark:text-[#989DB6]">
              {timelineEvents.length} dates
            </span>
          </div>

          <ol className="relative mt-6 space-y-1">
            {timelineEvents.map((evt, idx) => (
              <li key={evt.id} className="relative flex items-start gap-5 pb-6 last:pb-0">
                {/* Date Column */}
                <span className="font-mono-tabular text-xs font-semibold text-[#55586B] dark:text-[#A4ABC6] w-14 pt-1 shrink-0 text-right">
                  {formatShortDate(evt.date)}
                </span>

                {/* Dotted Vertical Node Spine */}
                <div className="relative flex flex-col items-center self-stretch pt-1.5">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ring-4 ${
                      evt.completed
                        ? 'bg-[#1E8A68] dark:bg-[#34D399] ring-[#1E8A68]/15 dark:ring-[#34D399]/20'
                        : 'bg-[#3563E9] dark:bg-[#8BB0FF] ring-[#3563E9]/15 dark:ring-[#8BB0FF]/20'
                    }`}
                  />
                  {idx < timelineEvents.length - 1 && (
                    <span className="w-px flex-1 border-l border-dashed border-[#10121B]/18 dark:border-white/18 mt-2" />
                  )}
                </div>

                {/* Event Content */}
                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#10121B]/[0.06] dark:border-white/[0.06]">
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-semibold ${
                        evt.completed
                          ? 'line-through text-[#7D8299]'
                          : 'text-[#10121B] dark:text-white'
                      }`}
                    >
                      {evt.title}
                    </p>
                    <p className="text-xs text-[#55586B] dark:text-[#989DB6] mt-0.5">
                      {evt.planTitle} · {evt.category} · {evt.kind}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPlanWorkspace(evt.planId)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#3563E9] dark:text-[#8BB0FF] hover:opacity-80 whitespace-nowrap self-start sm:self-auto"
                  >
                    <span>Open</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
