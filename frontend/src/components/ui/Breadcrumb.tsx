import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '../../utils';

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-1.5 text-sm', className)}>
      {items.map((item, i) => {
        const isLast = i === items.length - 1;
        return (
          <span key={i} className="flex items-center gap-1.5">
            {item.path && !isLast ? (
              <Link to={item.path} className="text-ink-500 hover:text-primary-600 dark:text-ink-400 transition">
                {item.label}
              </Link>
            ) : (
              <span className={cn('font-medium', isLast ? 'text-ink-900 dark:text-ink-100' : 'text-ink-500')}>
                {item.label}
              </span>
            )}
            {!isLast && <ChevronRight className="h-3.5 w-3.5 text-ink-300 dark:text-ink-600" />}
          </span>
        );
      })}
    </nav>
  );
}
