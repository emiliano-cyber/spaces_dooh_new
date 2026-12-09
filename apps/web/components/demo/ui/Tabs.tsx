'use client'

import * as RTabs from '@radix-ui/react-tabs'
import { cn } from '@/lib/cn'

// Tabs planas en el lenguaje SET: subrayado del activo, 1px, sentence case.
export function Tabs({
  tabs,
  defaultValue,
  children,
}: {
  tabs: { value: string; label: string }[]
  defaultValue: string
  children: React.ReactNode
}) {
  return (
    <RTabs.Root defaultValue={defaultValue}>
      <RTabs.List className="flex gap-1 overflow-x-auto border-b border-border max-sm:[mask-image:linear-gradient(to_right,#000_85%,transparent)]">
        {tabs.map((t) => (
          <RTabs.Trigger
            key={t.value}
            value={t.value}
            className={cn(
              '-mb-px min-h-[44px] shrink-0 whitespace-nowrap border-b-2 fino:min-h-0 border-transparent px-3 py-2 text-[13px] font-medium text-muted transition-colors duration-150',
              'hover:text-ink data-[state=active]:border-accent data-[state=active]:text-ink',
            )}
          >
            {t.label}
          </RTabs.Trigger>
        ))}
      </RTabs.List>
      {children}
    </RTabs.Root>
  )
}

export const TabPanel = RTabs.Content
