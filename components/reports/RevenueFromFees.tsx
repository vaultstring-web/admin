'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Wallet } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import type { EarningsReport } from '@/lib/api';

export const RevenueFromFees = ({ earnings }: { earnings?: EarningsReport[] }) => {
  const feeData = (earnings || []).map((item, index) => ({
    name: item.currency || `Currency ${index + 1}`,
    value: item.total_earnings || 0,
    color: `var(--color-chart-${(index % 5) + 1})`,
  })).filter((item) => item.value > 0);

  const totalRevenue = feeData.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="vs-data-card border-none shadow-none overflow-hidden">
      <CardHeader className="pb-0">
        <div className="space-y-1">
          <CardTitle className="text-xl font-bold flex items-center gap-2">
            <div className="p-2 rounded-md bg-brand-green/10 text-brand-green">
              <Wallet className="h-5 w-5" />
            </div>
            Fee Revenue
          </CardTitle>
          <CardDescription>Breakdown by service category</CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <div className="relative h-70 w-full">
          {/* Centered Total Label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-widest">Total</span>
            <span className="text-2xl font-bold tracking-tight">
              MK {totalRevenue.toLocaleString()}
            </span>
          </div>

          {feeData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
              No live fee revenue data available.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={feeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {feeData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.color}
                      className="hover:opacity-80 transition-opacity cursor-pointer"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: 'var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                  }}
                  itemStyle={{ color: 'var(--color-foreground)' }}
                  formatter={(value) => [`MK ${Number(value).toLocaleString()}`, 'Revenue']}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Sleek Legend Grid */}
        <div className="grid grid-cols-1 gap-2 mt-2">
          {feeData.map((item, index) => (
            <div key={index} className="flex items-center justify-between group">
              <div className="flex items-center gap-2">
                <div 
                  className="w-2 h-2 rounded-full" 
                  style={{ backgroundColor: item.color }} 
                />
                <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold">
                  {((item.value / totalRevenue) * 100).toFixed(0)}%
                </span>
                <span className="text-xs text-muted-foreground w-20 text-right">
                  MK {item.value.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
