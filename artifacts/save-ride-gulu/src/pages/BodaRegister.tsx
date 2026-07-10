import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, LocateFixed, Loader2, UserPlus } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useVehicleTypes, addVehicleType, registerBoda } from "@/lib/firebase-hooks";
import { useToast } from "@/hooks/use-toast";

export default function BodaRegister() {
  const [, navigate] = useLocation();
  const { vehicleTypes } = useVehicleTypes();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: "", phone: "", nationalId: "", dateOfBirth: "",
    licenseNumber: "", homeAddress: "", vehicleType: "", vehicleNumber: "",
  });
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [addingType, setAddingType] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const canSubmit = form.name && form.phone && form.nationalId && form.dateOfBirth &&
    form.licenseNumber && form.homeAddress && form.vehicleType && form.vehicleNumber;

  async function handleLocate() {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleAddType() {
    if (!newTypeName.trim()) return;
    setAddingType(true);
    try {
      const id = await addVehicleType(newTypeName.trim());
      set("vehicleType", newTypeName.trim());
      setNewTypeName("");
      setTypeDialogOpen(false);
    } finally {
      setAddingType(false);
    }
  }

  async function handleSubmit() {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const bodaId = await registerBoda({
        ...form,
        currentLat: coords?.lat,
        currentLng: coords?.lng,
      });
      toast({ title: "Rider registered", description: `${form.name} has been added to the fleet.` });
      navigate(`/bodas/${bodaId}`);
    } catch (e: any) {
      toast({ title: "Failed to register rider", description: e?.message ?? "Unknown error", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center gap-4">
        <Link href="/bodas" className="p-2 -ml-2 rounded-full hover:bg-purple/10 text-muted-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-primary" /> Register New Rider
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5">Add a new boda / vehicle rider to the fleet.</p>
        </div>
      </div>

      <Card className="border-card-border card-float">
        <CardHeader><CardTitle className="text-base">Personal Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name"><Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Okello James" className="rounded-xl" /></Field>
          <Field label="Phone Number"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+256 7XX XXX XXX" className="rounded-xl" /></Field>
          <Field label="National ID Number"><Input value={form.nationalId} onChange={(e) => set("nationalId", e.target.value)} placeholder="CMxxxxxxxxxxxx" className="rounded-xl" /></Field>
          <Field label="Date of Birth"><Input type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} className="rounded-xl" /></Field>
          <Field label="Riding / Driving Permit No."><Input value={form.licenseNumber} onChange={(e) => set("licenseNumber", e.target.value)} placeholder="DL-XXXXXXX" className="rounded-xl" /></Field>
          <Field label="Home Address"><Input value={form.homeAddress} onChange={(e) => set("homeAddress", e.target.value)} placeholder="e.g. Layibi, Gulu" className="rounded-xl" /></Field>
        </CardContent>
      </Card>

      <Card className="border-card-border card-float">
        <CardHeader><CardTitle className="text-base">Vehicle Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Vehicle / Moto Type">
            <div className="flex gap-2">
              <Select value={form.vehicleType} onValueChange={(v) => set("vehicleType", v)}>
                <SelectTrigger className="rounded-xl"><SelectValue placeholder="Select type…" /></SelectTrigger>
                <SelectContent>
                  {vehicleTypes.map((t) => (
                    <SelectItem key={t.id} value={t.name}>{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" size="icon" className="rounded-xl shrink-0" onClick={() => setTypeDialogOpen(true)}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </Field>
          <Field label="Vehicle / Plate Number"><Input value={form.vehicleNumber} onChange={(e) => set("vehicleNumber", e.target.value)} placeholder="UBG 123X" className="rounded-xl font-mono" /></Field>
          <div className="sm:col-span-2">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">Starting Location</Label>
            <div className="flex items-center gap-3">
              <Button type="button" variant="outline" className="rounded-xl gap-2" onClick={handleLocate} disabled={locating}>
                {locating ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                Use Current Location
              </Button>
              {coords && (
                <span className="text-xs font-mono text-muted-foreground">{coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3">
        <Link href="/bodas"><Button variant="outline" className="rounded-xl">Cancel</Button></Link>
        <Button
          className="gradient-purple-pink text-white border-0 rounded-xl shadow-md shadow-purple/25"
          disabled={!canSubmit || submitting}
          onClick={handleSubmit}
        >
          {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Registering…</> : "Register Rider"}
        </Button>
      </div>

      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Vehicle / Moto Type</DialogTitle></DialogHeader>
          <Input
            value={newTypeName}
            onChange={(e) => setNewTypeName(e.target.value)}
            placeholder="e.g. Boda Boda, Tuk Tuk, Car"
            className="rounded-xl"
          />
          <DialogFooter>
            <Button variant="outline" className="rounded-xl" onClick={() => setTypeDialogOpen(false)}>Cancel</Button>
            <Button className="gradient-purple-pink text-white border-0 rounded-xl" disabled={!newTypeName.trim() || addingType} onClick={handleAddType}>
              {addingType ? <Loader2 className="w-4 h-4 animate-spin" /> : "Add Type"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">{label}</Label>
      {children}
    </div>
  );
}
