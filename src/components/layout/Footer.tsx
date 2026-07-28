import { Link } from 'react-router-dom';
import { Github, Twitter, Linkedin, Cpu } from 'lucide-react';
import { APP_NAME } from '../../constants';

export function Footer() {
  return (
    <footer className="border-t border-ink-200/50 dark:border-ink-700/50 glass">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg gradient-bg flex items-center justify-center">
                <Cpu className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-ink-900 dark:text-ink-50">{APP_NAME}</span>
            </div>
            <p className="mt-3 text-sm text-ink-500 dark:text-ink-400 max-w-xs">
              The enterprise platform to build, train, evaluate, and deploy machine learning models.
            </p>
            <div className="mt-4 flex gap-3">
              {[Github, Twitter, Linkedin].map((Icon, i) => (
                <a key={i} href="#" className="rounded-lg p-2 text-ink-400 hover:text-primary-600 hover:bg-ink-100 dark:hover:bg-ink-800 transition" aria-label="Social link">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {[
            { title: 'Product', links: ['Features', 'Pricing', 'AutoML', 'Integrations', 'Changelog'] },
            { title: 'Resources', links: ['Documentation', 'Tutorials', 'API Reference', 'Blog', 'Community'] },
            { title: 'Company', links: ['About', 'Careers', 'Contact', 'Privacy', 'Terms'] },
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-sm font-bold text-ink-900 dark:text-ink-50">{col.title}</h4>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l}>
                    <Link to="#" className="text-sm text-ink-500 dark:text-ink-400 hover:text-primary-600 transition">{l}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-8 pt-6 border-t border-ink-200/50 dark:border-ink-700/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-ink-400">© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</p>
          <p className="text-xs text-ink-400">Built with React, Tailwind & Framer Motion.</p>
        </div>
      </div>
    </footer>
  );
}
