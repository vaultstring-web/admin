'use client';



import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { ShieldCheck, Key, Activity } from 'lucide-react';

import { SecuritySettings } from './SecuritySettings';

import { ApiKeysSettings } from './ApiKeysSettings';

import { ServiceStatusSettings } from './ServiceStatusSettings';



export const SettingsPanel = () => {

  return (

    <div className="space-y-4">

      <header className="border-b border-border pb-3">

        <h1 className="text-base font-semibold tracking-tight">System settings</h1>

        <p className="mt-0.5 text-sm text-muted-foreground">

          Security, API keys, and platform service configuration.

        </p>

      </header>



      <Tabs defaultValue="security" className="w-full">

        <TabsList className="inline-flex h-9 w-full justify-start gap-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-1 sm:w-auto">

          <TabsTrigger

            value="security"

            className="h-7 gap-1.5 px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"

          >

            <ShieldCheck className="h-3.5 w-3.5" />

            Security

          </TabsTrigger>

          <TabsTrigger

            value="api-keys"

            className="h-7 gap-1.5 px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"

          >

            <Key className="h-3.5 w-3.5" />

            API keys

          </TabsTrigger>

          <TabsTrigger

            value="services"

            className="h-7 gap-1.5 px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"

          >

            <Activity className="h-3.5 w-3.5" />

            Service status

          </TabsTrigger>

        </TabsList>



        <TabsContent value="security" className="mt-4 outline-none">

          <div className="rounded-lg border border-border bg-card p-4">

            <SecuritySettings />

          </div>

        </TabsContent>



        <TabsContent value="api-keys" className="mt-4 outline-none">

          <div className="rounded-lg border border-border bg-card p-4">

            <ApiKeysSettings />

          </div>

        </TabsContent>



        <TabsContent value="services" className="mt-4 outline-none">

          <div className="rounded-lg border border-border bg-card p-4">

            <ServiceStatusSettings />

          </div>

        </TabsContent>

      </Tabs>

    </div>

  );

};


