import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { WalletCards, ArrowDownToLine, Send, Loader2, TrendingUp, TrendingDown } from "lucide-react";
import { formatUGX, formatDateTime } from "@/lib/utils";
import { usePlatformWallet, useAllTransactions, useAllBodas, withdrawFromWallet, payRider } from "@/lib/firebase-hooks";
import { useToast } from "@/hooks/use-toast";

const TYPE_LABEL: Record<string, string> = {
  ride_payment: "Ride Payment",
  withdrawal: "Withdrawal",
  rider_payout: "Rider Payout",
};

export default function Wallet() {
  const { balance, loading } = usePlatformWallet();
  const { transactions, loading: lTx } = useAllTransactions();
  const { bodas } = useAllBodas();
  const { toast } = useToast();

  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const totalIn = useMemo(() => transactions.filter((t) => t.type === "ride_payment").reduce((s, t) => s + (t.amount || 0), 0), [transactions]);
  const totalOut = useMemo(() => transactions.filter((t) => t.type === "withdrawal" || t.type === "rider_payout").reduce((s, t) => s + (t.amount || 0), 0), [transactions]);

  // Withdraw modal state
  const [wPhone, setWPhone] = useState("");
  const [wAmount, setWAmount] = useState("");
  const [wSubmitting, setWSubmitting] = useState(false);

  async function handleWithdraw() {
    const amount = Number(wAmount);
    if (!wPhone || !amount || amount <= 0) return;
    if (amount > balance) {
      toast({ title: "Insufficient balance", description: `Platform wallet only has ${formatUGX(balance)}.`, variant: "destructive" });
      return;
    }
    setWSubmitting(true);
    try {
      await withdrawFromWallet(wPhone, amount);
      toast({ title: "Withdrawal submitted", description: `${formatUGX(amount)} sent to ${wPhone}.` });
      setWithdrawOpen(false);
      setWPhone(""); setWAmount("");
    } catch (e: any) {
      toast({ title: "Withdrawal failed", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setWSubmitting(false);
    }
  }

  // Pay rider modal state
  const [pBodaId, setPBodaId] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pAmount, setPAmount] = useState("");
  const [pSubmitting, setPSubmitting] = useState(false);

  const selectedBoda = bodas.find((b) => b.bodaId === pBodaId);

  async function handlePayRider() {
    const amount = Number(pAmount);
    if (!selectedBoda || !pPhone || !amount || amount <= 0) return;
    if (amount > balance) {
      toast({ title: "Insufficient balance", description: `Platform wallet only has ${formatUGX(balance)}.`, variant: "destructive" });
      return;
    }
    setPSubmitting(true);
    try {
      await payRider(selectedBoda.bodaId, selectedBoda.name, pPhone, amount);
      toast({ title: "Rider paid", description: `${formatUGX(amount)} sent to ${selectedBoda.name}.` });
      setPayOpen(false);
      setPBodaId(""); setPPhone(""); setPAmount("");
    } catch (e: any) {
      toast({ title: "Payment failed", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setPSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <WalletCards className="w-6 h-6 text-primary" /> Wallet
          </h2>
          <p className="text-muted-foreground mt-0.5 text-sm">Platform float, transaction ledger, withdrawals and rider payouts.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="rounded-xl gap-2" onClick={() => setWithdrawOpen(true)}>
            <ArrowDownToLine className="w-4 h-4" /> Withdraw
          </Button>
          <Button className="gradient-purple-pink text-white border-0 rounded-xl shadow-md shadow-purple/25 gap-2" onClick={() => setPayOpen(true)}>
            <Send className="w-4 h-4" /> Pay Rider
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-transparent gradient-purple-pink card-float overflow-hidden">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-white/80">Platform Balance</p>
            {loading ? <Skeleton className="h-8 w-32 mt-2 bg-white/20" /> : (
              <p className="text-3xl font-extrabold text-white mt-1.5">{formatUGX(balance)}</p>
            )}
          </CardContent>
        </Card>
        <Card className="border-card-border card-float">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5 text-green-600" /> Total Collected</p>
            <p className="text-3xl font-extrabold text-foreground mt-1.5">{formatUGX(totalIn)}</p>
          </CardContent>
        </Card>
        <Card className="border-card-border card-float">
          <CardContent className="p-5">
            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5"><TrendingDown className="w-3.5 h-3.5 text-red-500" /> Paid Out / Withdrawn</p>
            <p className="text-3xl font-extrabold text-foreground mt-1.5">{formatUGX(totalOut)}</p>
          </CardContent>
        </Card>
      </div>

      <Card className="border-card-border card-float">
        <CardHeader><CardTitle className="text-base">All Transactions</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Party</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lTx ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
                ))
              ) : transactions.length === 0 ? (
                <TableRow><TableCell colSpan={5} className="text-center py-10 text-muted-foreground">No transactions yet.</TableCell></TableRow>
              ) : (
                transactions.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDateTime(t.createdAt)}</TableCell>
                    <TableCell><Badge variant="outline" className="text-[10px] uppercase font-mono">{TYPE_LABEL[t.type] || t.type}</Badge></TableCell>
                    <TableCell className="text-xs text-foreground">
                      {t.passengerName || t.passengerPhone || t.driverName || t.driverPhone || "—"}
                    </TableCell>
                    <TableCell className="text-xs capitalize">{t.payment || "—"}</TableCell>
                    <TableCell className={`text-right font-mono font-semibold ${t.type === "ride_payment" ? "text-green-600" : "text-red-500"}`}>
                      {t.type === "ride_payment" ? "+" : "-"}{formatUGX(t.amount)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Withdraw modal */}
      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Withdraw from Platform Wallet</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Phone Number</Label>
              <Input value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="+256 7XX XXX XXX" className="rounded-xl" />
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Amount (UGX)</Label>
              <Input type="number" value={wAmount} onChange={(e) => setWAmount(e.target.value)} placeholder="0" className="rounded-xl" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setWithdrawOpen(false)}>Cancel</Button>
            <Button className="gradient-purple-pink text-white border-0 rounded-xl" disabled={!wPhone || !wAmount || wSubmitting} onClick={handleWithdraw}>
              {wSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm Withdrawal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pay rider modal */}
      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Pay Rider</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Select Rider</Label>
              <Select value={pBodaId} onValueChange={(v) => { setPBodaId(v); const b = bodas.find((x) => x.bodaId === v); if (b) setPPhone(b.phone); }}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Choose a rider…" /></SelectTrigger>
                <SelectContent>
                  {bodas.map((b) => (
                    <SelectItem key={b.bodaId} value={b.bodaId}>{b.name} — {b.plate}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Rider Phone Number</Label>
              <Input value={pPhone} onChange={(e) => setPPhone(e.target.value)} placeholder="+256 7XX XXX XXX" className="rounded-xl" />
            </div>
            <div>
              <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Amount (UGX)</Label>
              <Input type="number" value={pAmount} onChange={(e) => setPAmount(e.target.value)} placeholder="0" className="rounded-xl" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button className="gradient-purple-pink text-white border-0 rounded-xl" disabled={!pBodaId || !pPhone || !pAmount || pSubmitting} onClick={handlePayRider}>
              {pSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Pay Rider"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
