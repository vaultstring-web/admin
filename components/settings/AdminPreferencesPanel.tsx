'use client';

import { useState } from 'react';
import { useTheme } from 'next-themes';
import { Moon, Sun, Monitor, Bell, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

function readBoolStorage(key: string, fallback: boolean) {
  if (typeof window === 'undefined') return fallback;
  const saved = localStorage.getItem(key);
  return saved !== null ? JSON.parse(saved) : fallback;
}

export function AdminPreferencesPanel() {
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();

  const [emailAlerts, setEmailAlerts] = useState(() =>
    readBoolStorage('admin_prefs_email', true)
  );
  const [securityAlerts, setSecurityAlerts] = useState(() =>
    readBoolStorage('admin_prefs_security', true)
  );
  const [transactionAlerts, setTransactionAlerts] = useState(() =>
    readBoolStorage('admin_prefs_transactions', true)
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem('admin_prefs_email', JSON.stringify(emailAlerts));
      localStorage.setItem('admin_prefs_security', JSON.stringify(securityAlerts));
      localStorage.setItem('admin_prefs_transactions', JSON.stringify(transactionAlerts));
      await new Promise((r) => setTimeout(r, 400));
      toast({
        title: 'Preferences saved',
        description: 'Your admin display and notification preferences were updated locally.',
      });
    } catch {
      toast({
        variant: 'destructive',
        title: 'Save failed',
        description: 'Could not save preferences. Please try again.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <Monitor className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin Preferences</h1>
          <p className="text-sm text-muted-foreground">
            Personal console settings for theme and notification display.
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
            {theme === 'dark' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
          </div>
          <div>
            <h2 className="text-base font-semibold">Appearance</h2>
            <p className="text-sm text-muted-foreground">Choose how the admin console looks.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {(['light', 'dark', 'system'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={cn(
                'rounded-lg border p-4 text-left transition-colors',
                theme === mode
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:bg-muted/50'
              )}
            >
              <div className="text-sm font-medium capitalize">{mode}</div>
              <div className="mt-1 text-xs text-muted-foreground">
                {mode === 'light' && 'Light mode'}
                {mode === 'dark' && 'Dark mode'}
                {mode === 'system' && 'Follow system'}
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-muted">
            <Bell className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold">Notification preferences</h2>
            <p className="text-sm text-muted-foreground">
              Stored locally until an admin settings API is available. Feed filters on the notifications page remain active.
            </p>
          </div>
        </div>
        <div className="space-y-5">
          {[
            {
              id: 'email',
              title: 'Email digests',
              subtitle: 'Daily summary of admin alerts',
              checked: emailAlerts,
              onChange: setEmailAlerts,
            },
            {
              id: 'security',
              title: 'Security alerts',
              subtitle: 'Immediate alerts for sign-ins and policy changes',
              checked: securityAlerts,
              onChange: setSecurityAlerts,
            },
            {
              id: 'transactions',
              title: 'Transaction events',
              subtitle: 'High-value or failed customer transactions',
              checked: transactionAlerts,
              onChange: setTransactionAlerts,
            },
          ].map((row) => (
            <div key={row.id} className="flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <Label className="text-sm font-medium">{row.title}</Label>
                <p className="text-sm text-muted-foreground">{row.subtitle}</p>
              </div>
              <Switch checked={row.checked} onCheckedChange={row.onChange} />
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isSaving}>
          {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {isSaving ? 'Saving…' : 'Save preferences'}
        </Button>
      </div>
    </div>
  );
}
