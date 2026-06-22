'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  AlertTriangle, CheckCircle, XCircle, 
  Activity, RefreshCw, 
  Clock, ShieldAlert, Database, Server, Banknote
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getSystemStatus, updateMaintenanceMode, type ServiceStatus } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';

export const ServiceStatusSettings = () => {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [savingMaintenance, setSavingMaintenance] = useState(false);
  const { toast } = useToast();

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    const response = await getSystemStatus();
    if (response.data) {
      setServices(response.data.services);
    } else {
      toast({
        title: "Error",
        description: response.error || "Failed to fetch system status",
        variant: "destructive",
      });
    }
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    const id = setTimeout(() => {
      void fetchStatus();
    }, 0);
    return () => clearTimeout(id);
  }, [fetchStatus]);

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'operational': return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'degraded': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'maintenance': return 'text-blue-500 bg-blue-500/10 border-blue-500/20';
      case 'outage': return 'text-red-500 bg-red-500/10 border-red-500/20';
      default: return 'text-muted-foreground bg-muted/20 border-border';
    }
  };

  const getIcon = (id: string) => {
    if (id.includes('db') || id.includes('database')) return <Database className="h-4 w-4" />;
    if (id.includes('redis') || id.includes('cache')) return <Server className="h-4 w-4" />;
    if (id.includes('api') || id.includes('core')) return <Activity className="h-4 w-4" />;
    if (id.includes('forex')) return <Banknote className="h-4 w-4" />;
    return <Activity className="h-4 w-4" />;
  };

  // Calculate counts
  const operationalCount = services.filter(s => s.status === 'operational').length;
  const degradedCount = services.filter(s => s.status === 'degraded').length;
  const maintenanceCount = services.filter(s => s.status === 'maintenance').length;
  const outageCount = services.filter(s => s.status === 'outage').length;

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-700">
      
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-brand-blue">
            <Activity className="h-3 w-3" />
            System Health
          </div>
          <h2 className="text-xl font-bold tracking-tight">Infrastructure Monitor</h2>
          <p className="text-sm text-muted-foreground">Real-time status of core fintech services.</p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          className="rounded-xl gap-2 h-10 border-border/60"
          onClick={fetchStatus}
          disabled={loading}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Force Health Check
        </Button>
      </div>

      {/* High-Level Pulse Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Operational', count: operationalCount, color: 'text-green-500', icon: CheckCircle },
          { label: 'Degraded', count: degradedCount, color: 'text-amber-500', icon: AlertTriangle },
          { label: 'Maintenance', count: maintenanceCount, color: 'text-blue-500', icon: Clock },
          { label: 'Total Outage', count: outageCount, color: 'text-red-500', icon: XCircle },
        ].map((stat) => (
          <div key={stat.label} className="bg-muted/20 border border-border/40 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-tight">{stat.label}</p>
              <p className={`text-2xl font-semibold ${stat.color}`}>{stat.count}</p>
            </div>
            <stat.icon className={`h-8 w-8 ${stat.color} opacity-20`} />
          </div>
        ))}
      </div>

      {/* Detailed Service List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Service Registry</span>
          <span className="text-[10px] font-medium text-muted-foreground italic flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-green animate-pulse" />
            Live Monitoring Active
          </span>
        </div>

        <div className="space-y-3">
          {services.map((service) => (
            <div 
              key={service.id} 
              className="group bg-card border border-border/50 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-brand-blue/30 hover:shadow-sm transition-all duration-300"
            >
              <div className="flex items-center gap-4">
                <div className="h-10 w-10 rounded-xl bg-muted/50 flex items-center justify-center text-brand-blue group-hover:bg-brand-blue/10 transition-colors shrink-0">
                  {getIcon(service.id)}
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-sm tracking-tight">{service.name}</h4>
                    <Badge className={`border-none text-[9px] uppercase font-semibold px-1.5 py-0 ${getStatusStyles(service.status)}`}>
                      {service.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">{service.description}</p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-8">
                <div className="hidden sm:flex flex-col items-end gap-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-tighter">Availability</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div className="bg-brand-green h-full" style={{ width: `${service.uptime}%` }} />
                    </div>
                    <span className="text-xs font-mono font-bold">{service.uptime}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-4 border-l border-border/60 pl-6">
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Latency</div>
                    <div className="text-xs font-mono font-bold">{service.latency_ms}ms</div>
                  </div>
                </div>
              </div>
            </div>
          ))}
          {services.length === 0 && !loading && (
             <div className="text-center py-8 text-muted-foreground text-sm">No services found.</div>
          )}
        </div>
      </div>

      {/* Global Maintenance Lockdown */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-3xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="md:w-1/3 space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-lg tracking-tight">Maintenance Protocol</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Activating this mode triggers a global circuit breaker across all transactional gateways. Use only during scheduled windows or emergency patching.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <Switch checked={maintenanceEnabled} onCheckedChange={setMaintenanceEnabled} />
              <Label className="text-xs font-bold uppercase tracking-widest text-amber-600">Activate Mode</Label>
            </div>
          </div>

          <div className="md:w-2/3 space-y-3 bg-background/50 rounded-2xl p-5 border border-amber-500/10">
            <Label className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest">Broadcast Message to Users</Label>
            <Textarea 
              placeholder="Enter details..." 
              className="resize-none border-none bg-transparent focus-visible:ring-0 text-sm leading-relaxed p-0 h-24"
              value={maintenanceMessage}
              onChange={(e) => setMaintenanceMessage(e.target.value)}
            />
            <div className="pt-2 flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                className="text-[10px] font-bold uppercase border-amber-500/20 text-amber-600 hover:bg-amber-500/10"
                disabled={savingMaintenance}
                onClick={async () => {
                  setSavingMaintenance(true);
                  const res = await updateMaintenanceMode({
                    enabled: maintenanceEnabled,
                    message: maintenanceMessage,
                  });
                  setSavingMaintenance(false);
                  if (res.error) {
                    toast({ title: 'Error', description: res.error, variant: 'destructive' });
                  } else {
                    toast({ title: 'Maintenance updated', description: maintenanceEnabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled' });
                  }
                }}
              >
                Update Broadcast
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between pt-6 border-t border-border/40">
        <p className="text-xs text-muted-foreground italic flex items-center gap-2">
          <Clock className="h-3 w-3" />
          Last snapshot taken {services.length > 0 ? services[0].lastUpdated : 'N/A'}
        </p>
      </div>
    </div>
  );
};
