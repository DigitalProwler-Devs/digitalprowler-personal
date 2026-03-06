import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  LayoutDashboard,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  HandCoins,
  Car,
  ClipboardCheck,
  Settings,
  User,
  Plus,
} from 'lucide-react';

const navigationItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard, description: 'Overview and analytics' },
  { label: 'Income', path: '/income', icon: TrendingUp, description: 'Track your income' },
  { label: 'Expenses', path: '/expenses', icon: TrendingDown, description: 'Track your expenses' },
  { label: 'Savings', path: '/savings', icon: PiggyBank, description: 'Manage savings goals' },
  { label: 'Debt Collection', path: '/debt', icon: HandCoins, description: 'Track debts owed to you' },
  { label: 'Car Installments', path: '/car-installments', icon: Car, description: 'Car payment tracking' },
  { label: 'Financial Audit', path: '/audit', icon: ClipboardCheck, description: 'Audit your finances' },
  { label: 'Settings', path: '/settings', icon: Settings, description: 'App settings' },
  { label: 'Profile', path: '/profile', icon: User, description: 'Your profile' },
];

const quickActions = [
  { label: 'Add Income', path: '/income', icon: Plus, description: 'Record new income' },
  { label: 'Add Expense', path: '/expenses', icon: Plus, description: 'Record new expense' },
  { label: 'Add Savings Goal', path: '/savings', icon: Plus, description: 'Create a savings goal' },
];

interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const CommandPalette = ({ open: controlledOpen, onOpenChange }: CommandPaletteProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const navigate = useNavigate();

  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(!isOpen);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setOpen]);

  const handleSelect = useCallback(
    (path: string) => {
      setOpen(false);
      navigate(path);
    },
    [navigate, setOpen]
  );

  return (
    <CommandDialog open={isOpen} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {navigationItems.map((item) => (
            <CommandItem
              key={item.path}
              value={item.label}
              onSelect={() => handleSelect(item.path)}
            >
              <item.icon className="mr-2 h-4 w-4" />
              <span>{item.label}</span>
              <span className="ml-auto text-xs text-muted-foreground">{item.description}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Quick Actions">
          {quickActions.map((item) => (
            <CommandItem
              key={item.label}
              value={item.label}
              onSelect={() => handleSelect(item.path)}
            >
              <item.icon className="mr-2 h-4 w-4" />
              <span>{item.label}</span>
              <span className="ml-auto text-xs text-muted-foreground">{item.description}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};
