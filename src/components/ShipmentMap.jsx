import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useThemeStore } from '../store/useThemeStore';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || '';

export default function ShipmentMap({ shipment }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    if (!mapContainerRef.current || !MAPBOX_TOKEN || !shipment) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const orderedEvents = [...(shipment.events || [])].reverse();
    const waypoints = [];

    const origin =
      shipment.origin_coords ||
      (typeof shipment.origin_lng === 'number' && typeof shipment.origin_lat === 'number'
        ? { lng: shipment.origin_lng, lat: shipment.origin_lat }
        : null);

    const destination =
      shipment.destination_coords ||
      (typeof shipment.destination_lng === 'number' && typeof shipment.destination_lat === 'number'
        ? { lng: shipment.destination_lng, lat: shipment.destination_lat }
        : null);

    if (origin) waypoints.push([origin.lng, origin.lat]);
    for (const ev of orderedEvents) {
      if (typeof ev.lng === 'number' && typeof ev.lat === 'number') {
        waypoints.push([ev.lng, ev.lat]);
      }
    }
    if (destination) {
      waypoints.push([destination.lng, destination.lat]);
    }

    if (waypoints.length === 0) return;

    const styleUrl =
      theme === 'dark'
        ? 'mapbox://styles/mapbox/dark-v11'
        : 'mapbox://styles/mapbox/light-v11';

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: styleUrl,
      center: waypoints[0],
      zoom: 4,
    });

    mapRef.current = map;

    map.on('load', async () => {
      const bounds = new mapboxgl.LngLatBounds();

      waypoints.forEach((coord, idx) => {
        bounds.extend(coord);
        const isOrigin = idx === 0;
        const isDest = idx === waypoints.length - 1 && waypoints.length > 1;

        const el = document.createElement('div');
        el.className = 'w-4 h-4 rounded-full border-2 border-white shadow';
        el.style.backgroundColor = isDest ? '#071B49' : isOrigin ? '#10B981' : '#FF6900';

        new mapboxgl.Marker(el).setLngLat(coord).addTo(map);
      });

      let routeCoords = waypoints;

      if (waypoints.length >= 2) {
        try {
          const sampled =
            waypoints.length > 10
              ? [waypoints[0], ...waypoints.slice(1, -1).slice(-8), waypoints[waypoints.length - 1]]
              : waypoints;
          const coordsParam = sampled.map((c) => `${c[0]},${c[1]}`).join(';');
          const res = await fetch(
            `https://api.mapbox.com/directions/v5/mapbox/driving/${coordsParam}?geometries=geojson&overview=full&access_token=${MAPBOX_TOKEN}`
          );
          const data = await res.json();
          const geometry = data.routes?.[0]?.geometry?.coordinates;
          if (geometry?.length) routeCoords = geometry;
        } catch {
          // Fallback to hub segment line
        }
      }

      if (routeCoords.length >= 2) {
        map.addSource('rovexn-route', {
          type: 'geojson',
          data: {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: routeCoords },
          },
        });

        map.addLayer({
          id: 'rovexn-route-line',
          type: 'line',
          source: 'rovexn-route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FF6900',
            'line-width': 4,
            'line-dasharray': [1.5, 1.5],
          },
        });
      }

      if (waypoints.length > 1) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 12 });
      } else {
        map.setZoom(9);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [shipment, theme]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="p-6 rounded-2xl bg-card border border-line text-sm text-secondary">
        Add <code className="font-mono">VITE_MAPBOX_TOKEN</code> to enable the interactive route map.
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-card border border-line overflow-hidden">
      <div className="px-5 py-3.5 border-b border-line flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-primary">Hub-to-Hub Route Map</span>
        <div className="flex items-center gap-4 text-secondary">
          <span className="flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />Origin
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-[#FF6900] inline-block" />Hub Scans
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-2.5 h-2.5 rounded-full bg-[#071B49] inline-block" />Destination
          </span>
        </div>
      </div>
      <div ref={mapContainerRef} className="w-full h-72 sm:h-80" />
    </div>
  );
}
