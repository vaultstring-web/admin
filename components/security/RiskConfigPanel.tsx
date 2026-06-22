'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { RiskConfig, RiskUsageMetrics } from './types';

type RiskConfigPanelProps = {
  config: RiskConfig;
  usage?: RiskUsageMetrics | null;
  canWrite?: boolean;
  saving?: boolean;
  onChange: (config: RiskConfig) => void;
  onSave: () => void;
};

export function RiskConfigPanel({
  config,
  usage,
  canWrite,
  saving,
  onChange,
  onSave,
}: RiskConfigPanelProps) {
  return (
    <div className="space-y-4">
      {usage ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Risk usage</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <div>
              Daily volume: <span className="font-mono">{usage.daily_volume}</span> /{' '}
              <span className="font-mono">{usage.max_daily_limit}</span>
            </div>
            <div>Usage: {((usage.daily_usage_ratio ?? 0) * 100).toFixed(1)}%</div>
            <div className="text-xs">Users in cool-off: {usage.cool_off_users}</div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Thresholds &amp; limits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="maxDailyLimit">Max daily limit</Label>
              <Input
                id="maxDailyLimit"
                type="number"
                value={config.max_daily_limit}
                onChange={(e) => onChange({ ...config, max_daily_limit: Number(e.target.value || 0) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="highValueThreshold">High value threshold</Label>
              <Input
                id="highValueThreshold"
                type="number"
                value={config.high_value_threshold}
                onChange={(e) => onChange({ ...config, high_value_threshold: Number(e.target.value || 0) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxVelocityPerHour">Max velocity / hour</Label>
              <Input
                id="maxVelocityPerHour"
                type="number"
                value={config.max_velocity_per_hour}
                onChange={(e) => onChange({ ...config, max_velocity_per_hour: Number(e.target.value || 0) })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxVelocityPerDay">Max velocity / day</Label>
              <Input
                id="maxVelocityPerDay"
                type="number"
                value={config.max_velocity_per_day}
                onChange={(e) => onChange({ ...config, max_velocity_per_day: Number(e.target.value || 0) })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="suspiciousLocationAlert">Suspicious location alert</Label>
            <Input
              id="suspiciousLocationAlert"
              value={config.suspicious_location_alert}
              onChange={(e) => onChange({ ...config, suspicious_location_alert: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="restrictedCountries">Restricted countries (comma separated)</Label>
            <Input
              id="restrictedCountries"
              value={config.restricted_countries.join(',')}
              onChange={(e) =>
                onChange({
                  ...config,
                  restricted_countries: e.target.value
                    .split(',')
                    .map((c) => c.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="enableDisputeResolution">Enable dispute resolution</Label>
            <Switch
              id="enableDisputeResolution"
              checked={config.enable_dispute_resolution}
              onCheckedChange={(checked) => onChange({ ...config, enable_dispute_resolution: checked })}
            />
          </div>

          <div className="flex justify-end">
            <Button size="sm" disabled={saving || !canWrite} onClick={onSave}>
              Save risk settings
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
