'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Building } from 'lucide-react';

export const TopMerchantsChart = () => {
  const merchants: Array<{ rank: number; name: string; volume: number; transactions: number }> = [];

  return (
    <Card className="vs-data-card border-none shadow-none">
      <CardHeader className="flex flex-row items-center justify-between pb-6">
        <div className="space-y-1">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <div className="p-2 rounded-md bg-secondary/10 text-secondary">
              <Building className="h-5 w-5" />
            </div>
            Top Merchants
          </CardTitle>
          <CardDescription>Performance by sales volume</CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <div className="rounded-xl border border-border bg-background/50 overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent border-border">
                <TableHead className="w-20 font-bold text-xs uppercase tracking-wider">Rank</TableHead>
                <TableHead className="font-bold text-xs uppercase tracking-wider">Merchant Name</TableHead>
                <TableHead className="text-right font-bold text-xs uppercase tracking-wider">Volume</TableHead>
                <TableHead className="text-right font-bold text-xs uppercase tracking-wider hidden md:table-cell">TXNS</TableHead>
                <TableHead className="text-right font-bold text-xs uppercase tracking-wider">Growth</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {merchants.length === 0 ? (
                <TableRow className="border-border">
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-6">
                    No live merchant ranking data available.
                  </TableCell>
                </TableRow>
              ) : (
                merchants.map((merchant) => (
                  <TableRow key={merchant.rank} className="border-border group transition-colors">
                    <TableCell>
                      <span className="flex items-center justify-center w-7 h-7 rounded-md bg-secondary/10 text-secondary text-xs font-bold ring-1 ring-secondary/20">
                        {merchant.rank}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-semibold text-sm group-hover:text-primary transition-colors">
                          {merchant.name}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-bold text-sm">
                      {merchant.volume.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-sm hidden md:table-cell">
                      {merchant.transactions.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground text-xs">
                      Live
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};
