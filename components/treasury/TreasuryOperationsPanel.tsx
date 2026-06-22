'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { TreasuryOverview } from '@/lib/api';
import { ArrowDownLeft, ArrowUpRight, Loader2 } from 'lucide-react';

type TreasuryOperationsPanelProps = {
  overview: TreasuryOverview | null;
  onDeposit: (input: { currency: string; amount: string; source: string; note?: string }) => Promise<void>;
  onWithdraw: (input: { currency: string; amount: string; destination: string; reason?: string }) => Promise<void>;
  busy?: boolean;
};

export function TreasuryOperationsPanel({
  overview,
  onDeposit,
  onWithdraw,
  busy = false,
}: TreasuryOperationsPanelProps) {
  const currencies = (overview?.wallets ?? []).map((w) => w.currency);
  const defaultCurrency = currencies[0] ?? 'MWK';

  const [depositCurrency, setDepositCurrency] = useState(defaultCurrency);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositSource, setDepositSource] = useState('bank_transfer');
  const [depositNote, setDepositNote] = useState('');

  const [withdrawCurrency, setWithdrawCurrency] = useState(defaultCurrency);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawDestination, setWithdrawDestination] = useState('');
  const [withdrawReason, setWithdrawReason] = useState('');

  const selectedWallet = overview?.wallets?.find((w) => w.currency === depositCurrency);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Treasury movements</CardTitle>
        <p className="text-xs text-muted-foreground">
          Record inbound capital or request an outbound treasury withdrawal for approval.
        </p>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="deposit">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="deposit" className="gap-1.5">
              <ArrowDownLeft className="h-3.5 w-3.5" />
              Add funds
            </TabsTrigger>
            <TabsTrigger value="withdraw" className="gap-1.5">
              <ArrowUpRight className="h-3.5 w-3.5" />
              Withdraw
            </TabsTrigger>
          </TabsList>

          <TabsContent value="deposit" className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="treasury-deposit-currency">Currency</Label>
                <Select value={depositCurrency} onValueChange={setDepositCurrency}>
                  <SelectTrigger id="treasury-deposit-currency">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent>
                    {(currencies.length ? currencies : ['MWK', 'USD', 'ZMW']).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="treasury-deposit-amount">Amount</Label>
                <Input
                  id="treasury-deposit-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="treasury-deposit-source">Funding source</Label>
                <Select value={depositSource} onValueChange={setDepositSource}>
                  <SelectTrigger id="treasury-deposit-source">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank_transfer">Bank transfer</SelectItem>
                    <SelectItem value="airtel_money">Mobile money</SelectItem>
                    <SelectItem value="treasury_ops">Internal treasury ops</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="treasury-deposit-note">Reference / note</Label>
                <Textarea
                  id="treasury-deposit-note"
                  rows={2}
                  placeholder="e.g. Settlement from partner bank"
                  value={depositNote}
                  onChange={(e) => setDepositNote(e.target.value)}
                />
              </div>
            </div>
            {selectedWallet ? (
              <p className="text-xs text-muted-foreground">
                Available balance:{' '}
                <span className="font-mono font-medium text-foreground">
                  {String(selectedWallet.available_balance)} {selectedWallet.currency}
                </span>
              </p>
            ) : null}
            <Button
              disabled={busy || !depositAmount || parseFloat(depositAmount) <= 0}
              onClick={() =>
                void onDeposit({
                  currency: depositCurrency,
                  amount: depositAmount,
                  source: depositSource,
                  note: depositNote || undefined,
                })
              }
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Record deposit
            </Button>
          </TabsContent>

          <TabsContent value="withdraw" className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="treasury-withdraw-currency">Currency</Label>
                <Select value={withdrawCurrency} onValueChange={setWithdrawCurrency}>
                  <SelectTrigger id="treasury-withdraw-currency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(currencies.length ? currencies : ['MWK', 'USD', 'ZMW']).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="treasury-withdraw-amount">Amount</Label>
                <Input
                  id="treasury-withdraw-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="treasury-withdraw-destination">Destination</Label>
                <Input
                  id="treasury-withdraw-destination"
                  placeholder="Bank account / wallet address"
                  value={withdrawDestination}
                  onChange={(e) => setWithdrawDestination(e.target.value)}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="treasury-withdraw-reason">Reason</Label>
                <Textarea
                  id="treasury-withdraw-reason"
                  rows={2}
                  placeholder="Purpose of withdrawal"
                  value={withdrawReason}
                  onChange={(e) => setWithdrawReason(e.target.value)}
                />
              </div>
            </div>
            <Button
              variant="secondary"
              disabled={busy || !withdrawAmount || !withdrawDestination || parseFloat(withdrawAmount) <= 0}
              onClick={() =>
                void onWithdraw({
                  currency: withdrawCurrency,
                  amount: withdrawAmount,
                  destination: withdrawDestination,
                  reason: withdrawReason || undefined,
                })
              }
            >
              {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Submit withdrawal request
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
