import { useMemo, useState } from "react";
import { Link } from "wouter";
import { MapContainer, TileLayer, Marker, Popup, Tooltip as LeafletTooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPinned, Bike, User as UserIcon } from "lucide-react";
import { useAllBodas, useAllUsers } from "@/lib/firebase-hooks";
import { formatRelativeTime, bodaStatusLabel } from "@/lib/utils";

// Default fallback center: Gulu, Uganda
const GULU_CENTER: [number, number] = [2.7746, 32.2988];

function makeIcon(color: string, glyph: string) {
  return L.divIcon({
    className: "",
    html: `<div style="
      width:34px;height:34px;border-radius:50% 50% 50% 0;
      background:${color};transform:rotate(-45deg);
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 4px 10px rgba(0,0,0,0.25);border:2px solid white;">
      <span style="transform:rotate(45deg);font-size:15px;">${glyph}</span>
    </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });
}

const ICON_ONLINE = makeIcon("#22c55e", "🏍️");
const ICON_ONRIDE = makeIcon("#2563eb", "🏍️");
const ICON_OFFLINE = makeIcon("#94a3b8", "🏍️");
const ICON_USER = makeIcon("#a855f7", "👤");

export default function LiveMap() {
  const { bodas } = useAllBodas();
  const { users } = useAllUsers();
  const [layer, setLayer] = useState<"all" | "riders" | "customers">("all");

  const ridersWithLocation = bodas.filter((b) => b.currentLat != null && b.currentLng != null);
  const usersWithLocation = users.filter((u) => u.lastLat != null && u.lastLng != null);

  const center = useMemo<[number, number]>(() => {
    if (ridersWithLocation[0]) return [ridersWithLocation[0].currentLat!, ridersWithLocation[0].currentLng!];
    if (usersWithLocation[0]) return [usersWithLocation[0].lastLat!, usersWithLocation[0].lastLng!];
    return GULU_CENTER;
  }, [ridersWithLocation, usersWithLocation]);

  const showRiders = layer === "all" || layer === "riders";
  const showUsers = layer === "all" || layer === "customers";

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground flex items-center gap-2">
            <MapPinned className="w-6 h-6 text-primary" /> Live Map
          </h2>
          <p className="text-muted-foreground mt-0.5 text-sm">
            Real-time rider and customer locations. Grey markers show last known position while offline.
          </p>
        </div>
        <Tabs value={layer} onValueChange={(v) => setLayer(v as any)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="riders">Riders ({ridersWithLocation.length})</TabsTrigger>
            <TabsTrigger value="customers">Customers ({usersWithLocation.length})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card className="border-card-border card-float flex-1 min-h-[520px] overflow-hidden p-0">
        <CardContent className="p-0 h-full">
          <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%", minHeight: 520 }}>
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {showRiders && ridersWithLocation.map((b) => (
              <Marker
                key={b.bodaId}
                position={[b.currentLat!, b.currentLng!]}
                icon={b.status === "available" ? ICON_ONLINE : b.status === "on_ride" ? ICON_ONRIDE : ICON_OFFLINE}
              >
                <LeafletTooltip direction="top" offset={[0, -30]}>{b.name}</LeafletTooltip>
                <Popup>
                  <div className="text-sm">
                    <Link href={`/bodas/${b.bodaId}`} className="font-semibold text-primary">{b.name}</Link>
                    <div className="text-xs text-muted-foreground">{b.plate}</div>
                    <div className="text-xs mt-1">
                      <Badge variant={b.status === "offline" ? "suspended" : "active"} className="text-[10px] uppercase">
                        {bodaStatusLabel(b.status)}
                      </Badge>
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      Updated {formatRelativeTime(b.lastUpdated)}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
            {showUsers && usersWithLocation.map((u) => (
              <Marker key={u.uid} position={[u.lastLat!, u.lastLng!]} icon={ICON_USER}>
                <LeafletTooltip direction="top" offset={[0, -30]}>{u.name}</LeafletTooltip>
                <Popup>
                  <div className="text-sm">
                    <Link href={`/users/${u.uid}`} className="font-semibold text-primary">{u.name}</Link>
                    <div className="text-xs text-muted-foreground">{u.phone}</div>
                    <div className="text-[10px] text-muted-foreground mt-1">
                      {u.online ? "Online now" : `Last seen ${formatRelativeTime(u.lastLocationAt ?? u.lastSeen)}`}
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <LegendCard icon={<Bike className="w-4 h-4 text-white" />} color="bg-green-500" label="Rider online / available" />
        <LegendCard icon={<Bike className="w-4 h-4 text-white" />} color="bg-blue-500" label="Rider on a ride" />
        <LegendCard icon={<UserIcon className="w-4 h-4 text-white" />} color="bg-purple" label="Customer (live in app)" />
      </div>
    </div>
  );
}

function LegendCard({ icon, color, label }: { icon: React.ReactNode; color: string; label: string }) {
  return (
    <Card className="border-card-border">
      <CardContent className="p-3.5 flex items-center gap-3">
        <div className={`w-8 h-8 rounded-full ${color} flex items-center justify-center shrink-0`}>{icon}</div>
        <p className="text-sm text-foreground">{label}</p>
      </CardContent>
    </Card>
  );
}
