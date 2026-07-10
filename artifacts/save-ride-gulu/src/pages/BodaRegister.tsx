import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, LocateFixed, Loader2, UserPlus, Upload, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useVehicleTypes, addVehicleType, registerBoda, fileToDataUrl, updateBodaDocument, type BodaDocKey } from "@/lib/firebase-hooks";
import { useToast } from "@/hooks/use-toast";

const DOC_FIELDS: { key: BodaDocKey; label: string; hint: string }[] = [
  { key: "photo", label: "Rider Photo", hint: "Clear headshot of the rider — used as their profile photo" },
  { key: "nationalIdFront", label: "National ID — Front", hint: "Front side of the national ID card" },
  { key: "nationalIdBack", label: "National ID — Back", hint: "Back side of the national ID card" },
  { key: "permitFront", label: "Riding Permit — Front", hint: "Front side of the riding/driving permit" },
  { key: "permitBack", label: "Riding Permit — Back", hint: "Back side of the riding/driving permit" },
];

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
  const [docs, setDocs] = useState<Partial<Record<BodaDocKey, File>>>({});
  const [docPreviews, setDocPreviews] = useState<Partial<Record<BodaDocKey, string>>>({});

  function setDoc(key: BodaDocKey, file: File | null) {
    setDocs((d) => {
      const next = { ...d };
      if (file) next[key] = file; else delete next[key];
      return next;
    });
    setDocPreviews((p) => {
      const next = { ...p };
      if (p[key]) URL.revokeObjectURL(p[key]!);
      if (file) next[key] = URL.createObjectURL(file); else delete next[key];
      return next;
    });
  }

  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [addingType, setAddingType] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  const canSubmit = form.name && form.phone && form.nationalId && form.dateOfBirth &&
    form.licenseNumber && form.homeAddress && form.vehicleType && form.vehicleNumber;

  async function handleLocate() {
    if (!navigator.geolocation) {
      toast({ title: "Location not supported", description: "This browser doesn't support geolocation.", variant: "destructive" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
        toast({ title: "Location captured", description: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}` });
      },
      (err) => {
        setLocating(false);
        const reason =
          err.code === err.PERMISSION_DENIED
            ? "Location permission was denied. Allow location access for this site in your browser settings and try again."
            : err.code === err.TIMEOUT
            ? "Getting your location timed out. Check your connection/GPS and try again."
            : err.code === err.POSITION_UNAVAILABLE
            ? "Your device could not determine a location right now. Check GPS/network and try again."
            : "Could not determine your location.";
        toast({ title: "Location unavailable", description: reason, variant: "destructive" });
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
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

      // Rider record is created at this point — treat document uploads as a
      // best-effort follow-up so a partial upload failure never surfaces as
      // "registration failed" or risks a duplicate rider on retry.
      if (bodaId && Object.keys(docs).length > 0) {
        const fieldByKey: Record<BodaDocKey, "photoUrl" | "nationalIdFrontUrl" | "nationalIdBackUrl" | "permitFrontUrl" | "permitBackUrl"> = {
          photo: "photoUrl",
          nationalIdFront: "nationalIdFrontUrl",
          nationalIdBack: "nationalIdBackUrl",
          permitFront: "permitFrontUrl",
          permitBack: "permitBackUrl",
        };
        const results = await Promise.allSettled(
          (Object.entries(docs) as [BodaDocKey, File][]).map(async ([key, file]) => {
            const dataUrl = await fileToDataUrl(file);
            await updateBodaDocument(bodaId, fieldByKey[key], dataUrl);
            return key;
          })
        );
        const failed = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
        if (failed.length > 0) {
          toast({
            title: "Rider registered, but some documents failed to upload",
            description: `${failed.length} of ${results.length} document(s) failed. You can re-upload them from the rider's profile.`,
            variant: "destructive",
          });
        }
      }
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

      <Card className="border-card-border card-float">
        <CardHeader><CardTitle className="text-base">Documents & Photos</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {DOC_FIELDS.map((d) => (
            <DocUploadField
              key={d.key}
              label={d.label}
              hint={d.hint}
              preview={docPreviews[d.key]}
              onChange={(file) => setDoc(d.key, file)}
            />
          ))}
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

function DocUploadField({
  label, hint, preview, onChange,
}: { label: string; hint: string; preview?: string; onChange: (file: File | null) => void }) {
  const inputId = `doc-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div>
      <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">{label}</Label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
      {preview ? (
        <div className="relative rounded-xl overflow-hidden border border-border h-32">
          <img src={preview} alt={label} className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => onChange(null)}
            className="absolute top-1.5 right-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full p-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="flex flex-col items-center justify-center h-32 rounded-xl border-2 border-dashed border-border hover:border-primary/50 hover:bg-purple/5 cursor-pointer transition-colors text-center px-2"
        >
          <Upload className="w-5 h-5 text-muted-foreground mb-1.5" />
          <span className="text-xs text-muted-foreground">{hint}</span>
        </label>
      )}
    </div>
  );
}
